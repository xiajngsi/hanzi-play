import type { HanziStrokeData } from '../types/literacy';

const memoryCache = new Map<string, HanziStrokeData | null>();
const inflightSingle = new Map<string, Promise<HanziStrokeData | null>>();
let batchQueue = new Set<string>();
let batchTimer: ReturnType<typeof setTimeout> | null = null;
let batchResolvers: Array<() => void> = [];

export function getCachedHanziData(char: string): HanziStrokeData | null | undefined {
  return memoryCache.get(char);
}

export async function fetchHanziDataSingle(char: string): Promise<HanziStrokeData | null> {
  const key = Array.from(char.trim())[0];
  if (!key) return null;
  if (memoryCache.has(key)) {
    return memoryCache.get(key) ?? null;
  }
  const existing = inflightSingle.get(key);
  if (existing) return existing;

  const promise = fetch(`/api/hanzi-data/${encodeURIComponent(key)}`)
    .then(async (res) => {
      if (!res.ok) return null;
      return (await res.json()) as HanziStrokeData;
    })
    .catch(() => null)
    .then((data) => {
      memoryCache.set(key, data);
      inflightSingle.delete(key);
      return data;
    });

  inflightSingle.set(key, promise);
  return promise;
}

/**
 * Coalesces multiple character stroke requests into a single POST /api/hanzi-data/batch call.
 */
export function prefetchHanziBatch(chars: string[]): Promise<void> {
  const missing: string[] = [];
  for (const raw of chars) {
    const ch = Array.from(raw.trim())[0];
    if (ch && !memoryCache.has(ch)) {
      missing.push(ch);
      batchQueue.add(ch);
    }
  }
  if (missing.length === 0) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    batchResolvers.push(resolve);
    if (!batchTimer) {
      batchTimer = setTimeout(async () => {
        const toFetch = Array.from(batchQueue);
        const resolvers = batchResolvers;
        batchQueue = new Set();
        batchResolvers = [];
        batchTimer = null;

        try {
          // Chunk into batches of 400 to respect server limit
          for (let i = 0; i < toFetch.length; i += 400) {
            const chunk = toFetch.slice(i, i + 400);
            let res: Response | null = null;
            for (let attempt = 0; attempt < 2; attempt++) {
              try {
                const candidate = await fetch('/api/hanzi-data/batch', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ chars: chunk }),
                });
                if (candidate.ok) {
                  res = candidate;
                  break;
                }
              } catch {
                // Retry once after brief backoff
              }
              if (attempt === 0) {
                await new Promise((r) => setTimeout(r, 250));
              }
            }
            if (res && res.ok) {
              const payload = (await res.json()) as {
                data?: Record<string, HanziStrokeData | null>;
              };
              const map = payload.data ?? {};
              for (const ch of chunk) {
                memoryCache.set(ch, map[ch] ?? null);
              }
            }
          }
        } catch {
          // Graceful fallback to font rendering if offline
        } finally {
          resolvers.forEach((fn) => fn());
        }
      }, 24);
    }
  });
}
