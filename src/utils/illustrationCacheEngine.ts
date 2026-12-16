export interface StoredIllustrationMeta {
  filename: string;
  mimeType: string;
  updatedAt: number;
}

export type StoredIllustrationManifest = Record<string, StoredIllustrationMeta>;

const ALLOWED_EXT_BY_MIME: Record<string, 'png' | 'jpg' | 'webp'> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

const SAFE_FILENAME_RE = /^pic-[a-f0-9]{24}\.(png|jpg|webp)$/;

function hashSegment32(input: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0).toString(16).padStart(8, '0');
}

/**
 * Validates and normalizes an illustration cache key (e.g., "char-picto-晴",
 * "radical-17-origin", "story-story-qing-family"). Returns null for invalid keys.
 */
export function sanitizeIllustrationCacheKey(rawKey: unknown): string | null {
  if (typeof rawKey !== 'string') return null;
  const trimmed = rawKey.trim();
  if (!trimmed || trimmed.length > 120) return null;
  // Reject path separators or control characters
  if (/[/\\:\0\r\n]/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Maps a logical cache key + MIME type to a deterministic, ASCII-safe filename
 * so CJK characters never cause OS filesystem or URL-encoding mismatches.
 */
export function cacheKeyToSafeFilename(cacheKey: string, mimeType: string): string {
  const normalizedMime = (mimeType || '').toLowerCase().split(';')[0].trim();
  const ext = ALLOWED_EXT_BY_MIME[normalizedMime] ?? 'png';
  const digest =
    hashSegment32(cacheKey, 0x811c9dc5) +
    hashSegment32(cacheKey + '#s2', 0x9e3779b9) +
    hashSegment32(cacheKey + '#s3', 0x243f6a88);
  return `pic-${digest}.${ext}`;
}

/**
 * Strictly validates filenames served from /api/illustrations/file/:filename to
 * prevent path traversal or arbitrary file reads.
 */
export function isSafeStoredFilename(filename: unknown): filename is string {
  return typeof filename === 'string' && SAFE_FILENAME_RE.test(filename);
}

/**
 * Resolves the HTTP Content-Type header for a validated stored illustration filename.
 */
export function mimeTypeFromStoredFilename(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? 'png';
  return MIME_BY_EXT[ext] ?? 'image/png';
}

/**
 * Builds the cache-busted server URL for a persisted illustration.
 */
export function buildIllustrationFileUrl(filename: string, updatedAt: number): string {
  const v = Number.isFinite(updatedAt) && updatedAt > 0 ? Math.floor(updatedAt) : 1;
  return `/api/illustrations/file/${filename}?v=${v}`;
}

/**
 * Merges browser IndexedDB illustrations with server-persisted illustration URLs.
 * Server-persisted URLs take priority so newly regenerated or cross-session files
 * are always fresh, while local IndexedDB entries survive ephemeral disk resets.
 */
export function mergeIllustrationMaps(
  localMap: Record<string, string>,
  serverMap: Record<string, string>
): Record<string, string> {
  return {
    ...localMap,
    ...serverMap,
  };
}
