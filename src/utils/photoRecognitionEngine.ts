import type { CharacterItem, RadicalItem } from '../types/literacy';

export type PhotoMarkRule =
  | 'marked-as-known'
  | 'marked-as-unknown'
  | 'all-visible-as-known';

export type PhotoSheetHint =
  | 'auto'
  | 'radicals-80'
  | 'group-1'
  | 'group-2'
  | 'group-3'
  | 'group-4'
  | 'group-5'
  | 'group-6'
  | 'group-7'
  | 'group-8';

export interface RawRecognitionApiResult {
  detectedSheetType?: string;
  detectedGroupIndex?: number | null;
  knownChars?: string[];
  markedUnknownChars?: string[];
  uncertainChars?: string[];
  knownRadicals?: string[];
  summary?: string;
}

export interface NormalizedPhotoRecognition {
  detectedSheetType: 'daily-800' | 'radicals-80' | 'mixed' | 'other';
  detectedGroupIndex: number | null;
  /** Valid Chinese characters matched in our 800-char catalog, sorted by rank */
  matchedChars: CharacterItem[];
  /** Valid Chinese characters recognized outside the 800-char catalog (still recordable) */
  extraChars: string[];
  /** Uncertain chars (marked faintly) shown separately for parent double-check */
  uncertainChars: string[];
  /** Matched radicals from the 80-radical catalog */
  matchedRadicals: RadicalItem[];
  summary: string;
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

export const MAX_BASE64_IMAGE_LENGTH = 12 * 1024 * 1024; // ~9MB binary image

const CJK_CHAR_REGEX = /^[\u4e00-\u9fff]$/;

/**
 * Infers the true image MIME type when browsers (especially Chrome on macOS/Windows)
 * report an empty file.type or application/octet-stream for iPhone .HEIC/.HEIF files.
 */
export function inferImageMimeType(
  fileName: string,
  reportedType?: string,
  dataUrlMime?: string
): string {
  const candidates = [reportedType, dataUrlMime]
    .map((m) => (typeof m === 'string' ? m.trim().toLowerCase() : ''))
    .filter((m) => m.length > 0 && m !== 'application/octet-stream');

  for (const candidate of candidates) {
    if (ALLOWED_IMAGE_MIME_TYPES.has(candidate)) {
      return candidate;
    }
    if (candidate === 'image/jpg') {
      return 'image/jpeg';
    }
  }

  const lowerName = fileName.trim().toLowerCase();
  if (lowerName.endsWith('.heic')) return 'image/heic';
  if (lowerName.endsWith('.heif')) return 'image/heif';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';

  return candidates[0] || 'image/jpeg';
}

/**
 * Extracts unique single CJK characters from free-form text or an array of strings.
 */
export function extractUniqueCjkChars(input: string | string[]): string[] {
  const source = Array.isArray(input) ? input.join('') : input;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const ch of Array.from(source)) {
    if (CJK_CHAR_REGEX.test(ch) && !seen.has(ch)) {
      seen.add(ch);
      out.push(ch);
    }
  }
  return out;
}

/**
 * Resolves AI-returned radical hints (symbol like "氵", name like "三点水", or "#17")
 * to exact RadicalItem records from the 80-radical catalog.
 */
export function matchRecognizedRadicals(
  rawRadicals: string[],
  catalog: RadicalItem[]
): RadicalItem[] {
  const matchedMap = new Map<number, RadicalItem>();
  const bySymbol = new Map<string, RadicalItem>();
  const byName = new Map<string, RadicalItem>();

  for (const r of catalog) {
    bySymbol.set(r.symbol, r);
    if (r.writerChar) {
      bySymbol.set(r.writerChar, r);
    }
    byName.set(r.name, r);
  }

  for (const raw of rawRadicals) {
    const cleaned = raw.trim();
    if (!cleaned) continue;

    // Direct symbol or exact name match
    const directSym = bySymbol.get(cleaned);
    if (directSym) {
      matchedMap.set(directSym.id, directSym);
      continue;
    }
    const directName = byName.get(cleaned);
    if (directName) {
      matchedMap.set(directName.id, directName);
      continue;
    }

    // Substring match (e.g., "氵 三点水" or "三点水（和水有关）")
    for (const r of catalog) {
      if (cleaned.includes(r.name) || cleaned.includes(r.symbol)) {
        matchedMap.set(r.id, r);
        break;
      }
    }
  }

  return Array.from(matchedMap.values()).sort((a, b) => a.id - b.id);
}

/**
 * Normalizes and reconciles raw AI recognition output against the 800-char & 80-radical catalogs.
 * If markRule is 'marked-as-unknown' and a specific 100-char group sheet is known,
 * automatically computes knownChars = (all 100 chars on that sheet) - (markedUnknownChars + uncertainChars)
 * when the model primarily returned markedUnknownChars.
 */
export function normalizeRecognitionResult(
  raw: RawRecognitionApiResult,
  options: {
    markRule: PhotoMarkRule;
    sheetHint: PhotoSheetHint;
    dailyChars: CharacterItem[];
    radicals: RadicalItem[];
  }
): NormalizedPhotoRecognition {
  const { markRule, sheetHint, dailyChars, radicals } = options;

  const charByGlyph = new Map<string, CharacterItem>();
  for (const item of dailyChars) {
    charByGlyph.set(item.char, item);
  }

  const hintGroupIndex = sheetHint.startsWith('group-')
    ? Number(sheetHint.replace('group-', ''))
    : null;
  const detectedGroupIndex =
    typeof raw.detectedGroupIndex === 'number' &&
    raw.detectedGroupIndex >= 1 &&
    raw.detectedGroupIndex <= 8
      ? raw.detectedGroupIndex
      : hintGroupIndex;

  let knownGlyphs = extractUniqueCjkChars(raw.knownChars ?? []);
  const uncertainGlyphs = extractUniqueCjkChars(raw.uncertainChars ?? []);
  const markedUnknownGlyphs = extractUniqueCjkChars(raw.markedUnknownChars ?? []);

  // When parent marks ONLY unknown chars on one of our 100-char check-in sheets,
  // derive knownChars reliably from that sheet's exact 100 characters if knownChars is empty.
  if (
    markRule === 'marked-as-unknown' &&
    detectedGroupIndex !== null &&
    knownGlyphs.length === 0 &&
    markedUnknownGlyphs.length > 0
  ) {
    const startRank = (detectedGroupIndex - 1) * 100 + 1;
    const endRank = detectedGroupIndex * 100;
    const excluded = new Set([...markedUnknownGlyphs, ...uncertainGlyphs]);
    knownGlyphs = dailyChars
      .filter((c) => c.rank >= startRank && c.rank <= endRank && !excluded.has(c.char))
      .map((c) => c.char);
  }

  const matchedChars: CharacterItem[] = [];
  const extraChars: string[] = [];
  for (const ch of knownGlyphs) {
    const found = charByGlyph.get(ch);
    if (found) {
      matchedChars.push(found);
    } else {
      extraChars.push(ch);
    }
  }
  matchedChars.sort((a, b) => a.rank - b.rank);

  const knownSet = new Set(knownGlyphs);
  const filteredUncertain = uncertainGlyphs.filter((ch) => !knownSet.has(ch));

  const matchedRadicals = matchRecognizedRadicals(raw.knownRadicals ?? [], radicals);

  const detectedSheetType =
    raw.detectedSheetType === 'daily-800' ||
    raw.detectedSheetType === 'radicals-80' ||
    raw.detectedSheetType === 'mixed' ||
    raw.detectedSheetType === 'other'
      ? raw.detectedSheetType
      : matchedRadicals.length > 0 && matchedChars.length === 0
        ? 'radicals-80'
        : matchedChars.length > 0
          ? 'daily-800'
          : 'other';

  const summary =
    typeof raw.summary === 'string' && raw.summary.trim().length > 0
      ? raw.summary.trim()
      : matchedChars.length > 0 || matchedRadicals.length > 0
        ? `识别到 ${matchedChars.length + extraChars.length} 个已认识汉字${
            matchedRadicals.length > 0 ? `和 ${matchedRadicals.length} 个已掌握偏旁` : ''
          }，请核对后一键标识到系统。`
        : '未在照片中检测到明确的已认识标记，请确认标记清晰或切换“纸面标记方式”后重试。';

  return {
    detectedSheetType,
    detectedGroupIndex,
    matchedChars,
    extraChars,
    uncertainChars: filteredUncertain,
    matchedRadicals,
    summary,
  };
}

/**
 * Merges multiple normalized photo recognition results into a single deduplicated summary
 * when a parent uploads multiple sheets at once.
 */
export function mergeRecognitionResults(
  results: NormalizedPhotoRecognition[]
): NormalizedPhotoRecognition {
  const charMap = new Map<string, CharacterItem>();
  const extraSet = new Set<string>();
  const uncertainSet = new Set<string>();
  const radicalMap = new Map<number, RadicalItem>();
  const summaries: string[] = [];
  let detectedGroupIndex: number | null = null;

  for (const res of results) {
    if (detectedGroupIndex === null && res.detectedGroupIndex !== null) {
      detectedGroupIndex = res.detectedGroupIndex;
    }
    for (const c of res.matchedChars) {
      charMap.set(c.char, c);
    }
    for (const ch of res.extraChars) {
      extraSet.add(ch);
    }
    for (const ch of res.uncertainChars) {
      uncertainSet.add(ch);
    }
    for (const r of res.matchedRadicals) {
      radicalMap.set(r.id, r);
    }
    if (res.summary) {
      summaries.push(res.summary);
    }
  }

  // Remove any uncertain char that was already confidently recognized in another photo
  for (const ch of charMap.keys()) {
    uncertainSet.delete(ch);
  }
  for (const ch of extraSet) {
    uncertainSet.delete(ch);
  }

  const matchedChars = Array.from(charMap.values()).sort((a, b) => a.rank - b.rank);
  const matchedRadicals = Array.from(radicalMap.values()).sort((a, b) => a.id - b.id);
  const detectedSheetType =
    matchedChars.length > 0 && matchedRadicals.length > 0
      ? 'mixed'
      : matchedRadicals.length > 0
        ? 'radicals-80'
        : matchedChars.length > 0
          ? 'daily-800'
          : 'other';

  return {
    detectedSheetType,
    detectedGroupIndex,
    matchedChars,
    extraChars: Array.from(extraSet),
    uncertainChars: Array.from(uncertainSet),
    matchedRadicals,
    summary:
      results.length === 1
        ? summaries[0] ?? ''
        : `共合并分析 ${results.length} 张照片，识别出 ${matchedChars.length + extraSet.size} 个已认识汉字${
            matchedRadicals.length > 0 ? `、${matchedRadicals.length} 个已掌握偏旁` : ''
          }。`,
  };
}

/**
 * Validates incoming server request payloads for /api/recognize-marked-sheet.
 */
export function validateRecognizeRequestPayload(body: unknown):
  | {
      ok: true;
      mimeType: string;
      base64Data: string;
      markRule: PhotoMarkRule;
      sheetHint: PhotoSheetHint;
      referenceChars: string[];
      referenceRadicals: string[];
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: '请求参数格式无效。' };
  }

  const record = body as Record<string, unknown>;
  const mimeType = typeof record.mimeType === 'string' ? record.mimeType.trim().toLowerCase() : '';
  const base64Data = typeof record.base64Data === 'string' ? record.base64Data.trim() : '';

  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return { ok: false, error: '仅支持 JPG、PNG、WEBP 或 HEIC 格式的图片。' };
  }

  if (!base64Data || base64Data.length < 64) {
    return { ok: false, error: '图片数据为空或已损坏，请重新选择清晰的照片。' };
  }

  if (base64Data.length > MAX_BASE64_IMAGE_LENGTH) {
    return { ok: false, error: '单张图片体积过大，请压缩或重新拍摄后上传（建议小于 6MB）。' };
  }

  const rawRule = typeof record.markRule === 'string' ? record.markRule : 'marked-as-known';
  const markRule: PhotoMarkRule =
    rawRule === 'marked-as-unknown' || rawRule === 'all-visible-as-known'
      ? rawRule
      : 'marked-as-known';

  const validHints = new Set<PhotoSheetHint>([
    'auto',
    'radicals-80',
    'group-1',
    'group-2',
    'group-3',
    'group-4',
    'group-5',
    'group-6',
    'group-7',
    'group-8',
  ]);
  const rawHint = typeof record.sheetHint === 'string' ? (record.sheetHint as PhotoSheetHint) : 'auto';
  const sheetHint: PhotoSheetHint = validHints.has(rawHint) ? rawHint : 'auto';

  const referenceChars = Array.isArray(record.referenceChars)
    ? extractUniqueCjkChars(
        record.referenceChars.filter((item): item is string => typeof item === 'string')
      ).slice(0, 200)
    : [];

  const referenceRadicals = Array.isArray(record.referenceRadicals)
    ? record.referenceRadicals
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 24))
        .slice(0, 90)
    : [];

  return {
    ok: true,
    mimeType,
    base64Data,
    markRule,
    sheetHint,
    referenceChars,
    referenceRadicals,
  };
}
