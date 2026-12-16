import { mergeIllustrationMaps } from '../utils/illustrationCacheEngine';

const DB_NAME = 'ziqu_illustrations_db';
const STORE_NAME = 'custom_illustrations';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function makeIllustrationKey(radicalId: number, slot: 'origin' | 'scene'): string {
  return `radical-${radicalId}-${slot}`;
}

export function makeCharPictographKey(char: string): string {
  return `char-picto-${char}`;
}

async function loadLocalIdbIllustrations(): Promise<Record<string, string>> {
  try {
    const db = await openDb();
    return await new Promise<Record<string, string>>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const map: Record<string, string> = {};
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          // Only trust self-contained data URLs as offline/fallback local backups;
          // live server URLs always come from /api/illustrations/saved so deleted
          // or ephemeral server paths never cause stale 404s.
          if (
            typeof cursor.key === 'string' &&
            typeof cursor.value === 'string' &&
            cursor.value.startsWith('data:')
          ) {
            map[cursor.key] = cursor.value;
          }
          cursor.continue();
        } else {
          resolve(map);
        }
      };
      cursorReq.onerror = () => resolve(map);
    });
  } catch {
    return {};
  }
}

async function loadServerIllustrations(): Promise<Record<string, string>> {
  if (typeof fetch === 'undefined') return {};
  try {
    const res = await fetch('/api/illustrations/saved', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return {};
    const data = (await res.json().catch(() => ({}))) as {
      items?: Record<string, string>;
    };
    if (!data.items || typeof data.items !== 'object') return {};
    const valid: Record<string, string> = {};
    for (const [k, v] of Object.entries(data.items)) {
      if (typeof k === 'string' && typeof v === 'string' && v.length > 0) {
        valid[k] = v;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

/**
 * Loads all previously generated illustrations from both the persistent server
 * disk cache (/api/illustrations/saved) and browser IndexedDB fallback backups.
 */
export async function loadAllCustomIllustrations(): Promise<Record<string, string>> {
  const [localMap, serverMap] = await Promise.all([
    loadLocalIdbIllustrations(),
    loadServerIllustrations(),
  ]);
  return mergeIllustrationMaps(localMap, serverMap);
}

export async function saveCustomIllustration(key: string, dataUrl: string): Promise<void> {
  if (!dataUrl || !dataUrl.startsWith('data:')) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota issues gracefully
  }
}

/**
 * Stores a compact JPEG backup (~15KB) of any generated illustration in browser
 * IndexedDB so images still display even if the server filesystem is later reset,
 * while keeping IndexedDB footprint tiny.
 */
export async function cacheIllustrationBackup(key: string, imageUrl: string): Promise<void> {
  if (!imageUrl || typeof window === 'undefined') return;
  if (imageUrl.startsWith('data:')) {
    await saveCustomIllustration(key, imageUrl);
    return;
  }
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = imageUrl;
    });

    const maxDim = 360;
    const natW = img.naturalWidth || maxDim;
    const natH = img.naturalHeight || maxDim;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const compactDataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (compactDataUrl.startsWith('data:image/')) {
      await saveCustomIllustration(key, compactDataUrl);
    }
  } catch {
    // Non-blocking best-effort local backup; server disk copy remains primary
  }
}

export async function deleteCustomIllustration(key: string): Promise<void> {
  const idbTask = (async () => {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore IndexedDB error
    }
  })();

  const serverTask = (async () => {
    if (typeof fetch === 'undefined') return;
    try {
      await fetch('/api/illustrations/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cacheKey: key }),
      });
    } catch {
      // Ignore network error
    }
  })();

  await Promise.all([idbTask, serverTask]);
}

export async function loadCustomIllustrationByKey(key: string): Promise<string | null> {
  try {
    const db = await openDb();
    return await new Promise<string | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export interface GenerateIllustrationParams {
  radical: string;
  name: string;
  meaningTag: string;
  story: string;
  slot: 'origin' | 'scene';
  customPrompt?: string;
  cacheKey?: string;
  force?: boolean;
}

export async function requestAiIllustration(
  params: GenerateIllustrationParams
): Promise<string> {
  const res = await fetch('/api/illustrations/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json().catch(() => ({}))) as {
    imageUrl?: string;
    error?: string;
  };

  if (!res.ok || !data.imageUrl) {
    throw new Error(data.error || '插画重绘失败，请稍后重试。');
  }
  return data.imageUrl;
}

export async function requestAiCharPictograph(params: {
  char: string;
  word: string;
  radicalSymbol?: string;
  radicalName?: string;
  meaningTag?: string;
  visualCue: string;
  cacheKey?: string;
  force?: boolean;
}): Promise<string> {
  return requestAiIllustration({
    radical: params.char,
    name: `${params.char}（${params.word}）`,
    meaningTag: params.meaningTag || params.word,
    story: params.visualCue,
    slot: 'origin',
    cacheKey: params.cacheKey ?? makeCharPictographKey(params.char),
    force: Boolean(params.force),
    customPrompt: `Single cute iconic picture-book illustration for young children visualizing the meaning of "${params.word}". Warm flat gouache storybook artwork on pure clean white background, centered single subject, strictly NO Chinese characters, NO hanzi, NO text, NO letters, NO arrows, NO labels.`,
  });
}
