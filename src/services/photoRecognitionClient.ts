import { DAILY_800_CHARACTERS } from '../data/characters300';
import { RADICALS_80 } from '../data/radicals80';
import {
  inferImageMimeType,
  normalizeRecognitionResult,
  type NormalizedPhotoRecognition,
  type PhotoMarkRule,
  type PhotoSheetHint,
  type RawRecognitionApiResult,
} from '../utils/photoRecognitionEngine';

const MAX_UPLOAD_DIMENSION = 1600;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('无法读取所选图片文件。'));
      }
    };
    reader.onerror = () => reject(new Error('读取图片失败，请重试。'));
    reader.readAsDataURL(blob);
  });
}

function isHeicOrHeif(file: File): boolean {
  const mime = inferImageMimeType(file.name, file.type);
  return mime === 'image/heic' || mime === 'image/heif';
}

/**
 * Fast native browser decode via createImageBitmap:
 * - On Safari/iOS/macOS, decodes HEIC natively in ~30ms without uploading raw bytes.
 * - If a `.HEIC` file is actually a misnamed JPEG/PNG, decodes immediately in Chrome too.
 * - On Chrome/Windows/Linux with real HEIC, rejects in <5ms so we move straight to server WASM.
 */
async function tryNativeBrowserDecodeToJpeg(file: File): Promise<{
  mimeType: 'image/jpeg';
  base64Data: string;
  previewUrl: string;
} | null> {
  if (typeof window === 'undefined' || typeof window.createImageBitmap !== 'function') {
    return null;
  }
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await withTimeout(window.createImageBitmap(file), 6_000);
    const { width: w, height: h } = bitmap;
    if (w <= 0 || h <= 0) return null;

    const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const commaIdx = jpegDataUrl.indexOf(',');
    if (commaIdx <= 0) return null;
    return {
      mimeType: 'image/jpeg',
      base64Data: jpegDataUrl.slice(commaIdx + 1),
      previewUrl: jpegDataUrl,
    };
  } catch {
    return null;
  } finally {
    try {
      bitmap?.close();
    } catch {
      // ignore
    }
  }
}

/**
 * Tier 1 (server-side modern libheif-js 1.23 WASM + jpeg-js):
 * Decodes iOS 16/17/18/19 HEIC/HEIF into a compact <=1600px JPEG with crisp preview thumbnail.
 */
async function normalizeHeicOnServer(file: File): Promise<{
  mimeType: string;
  base64Data: string;
  previewUrl: string;
} | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch('/api/photos/normalize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'X-File-Name': encodeURIComponent(file.name || 'photo.heic'),
          'X-File-Mime': file.type || 'image/heic',
        },
        body: file,
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const payload = (await response.json().catch(() => null)) as {
        mimeType?: string;
        base64Data?: string;
        dataUrl?: string;
      } | null;
      if (payload?.mimeType && payload?.base64Data && payload?.dataUrl) {
        return {
          mimeType: payload.mimeType,
          base64Data: payload.base64Data,
          previewUrl: payload.dataUrl,
        };
      }
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/**
 * Tier 2 & 3 fallback (strictly bounded by timeouts so browser never stalls):
 * modern libheif WASM (`heic-to`) -> legacy `heic2any`.
 */
async function convertHeicInBrowser(file: File): Promise<Blob | null> {
  try {
    const { heicTo } = await withTimeout(import('heic-to'), 12_000);
    if (typeof heicTo === 'function') {
      const converted = await withTimeout(
        heicTo({
          blob: file,
          type: 'image/jpeg',
          quality: 0.86,
        }),
        25_000
      );
      if (converted instanceof Blob && converted.size > 100) {
        return converted;
      }
    }
  } catch {
    // Fall through to Tier 3
  }

  try {
    const mod = (await withTimeout(import('heic2any'), 8_000)) as {
      default?: (options: {
        blob: Blob;
        toType?: string;
        quality?: number;
      }) => Promise<Blob | Blob[]>;
    };
    const heic2any = mod.default;
    if (typeof heic2any === 'function') {
      const converted = await withTimeout(
        heic2any({
          blob: file,
          toType: 'image/jpeg',
          quality: 0.86,
        }),
        15_000
      );
      const blob = Array.isArray(converted) ? converted[0] ?? null : converted;
      if (blob instanceof Blob && blob.size > 100) {
        return blob;
      }
    }
  } catch {
    // Fall through to raw bytes fallback
  }

  return null;
}

/**
 * Converts iPhone HEIC/HEIF photos into standard JPEG (native browser decode if supported ->
 * server modern libheif-js WASM -> timeout-bounded browser WASM fallback) and downscales
 * large camera photos to max 1600px JPEG.
 */
export async function preparePhotoForUpload(file: File): Promise<{
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  previewUnsupported?: boolean;
}> {
  let workingBlob: Blob = file;
  let convertedFromHeic = false;

  if (isHeicOrHeif(file)) {
    const nativeConverted = await tryNativeBrowserDecodeToJpeg(file);
    if (nativeConverted) {
      return {
        ...nativeConverted,
        previewUnsupported: false,
      };
    }

    const serverConverted = await normalizeHeicOnServer(file);
    if (serverConverted) {
      return {
        ...serverConverted,
        previewUnsupported: false,
      };
    }

    const browserConverted = await convertHeicInBrowser(file);
    if (browserConverted) {
      workingBlob = browserConverted;
      convertedFromHeic = true;
    }
  }

  const rawDataUrl = await readBlobAsDataUrl(workingBlob);

  // Downscale JPEG/PNG/WEBP (and browser-converted HEIC) via canvas
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('image decode fallback'));
      el.src = rawDataUrl;
    });

    const { naturalWidth: w, naturalHeight: h } = img;
    if (w > 0 && h > 0) {
      const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const commaIdx = jpegDataUrl.indexOf(',');
        if (commaIdx > 0) {
          return {
            mimeType: 'image/jpeg',
            base64Data: jpegDataUrl.slice(commaIdx + 1),
            previewUrl: jpegDataUrl,
            previewUnsupported: false,
          };
        }
      }
    }
  } catch {
    // Fallback to raw bytes
  }

  const commaIdx = rawDataUrl.indexOf(',');
  const mimeMatch = /^data:([^;]+);base64,/i.exec(rawDataUrl);
  const mimeType = convertedFromHeic
    ? 'image/jpeg'
    : inferImageMimeType(file.name, file.type, mimeMatch?.[1]);
  const base64Data = commaIdx > 0 ? rawDataUrl.slice(commaIdx + 1) : '';
  const previewUnsupported = mimeType === 'image/heic' || mimeType === 'image/heif';

  return {
    mimeType,
    base64Data,
    previewUrl: previewUnsupported ? '' : rawDataUrl,
    previewUnsupported,
  };
}

function buildReferenceHints(sheetHint: PhotoSheetHint): {
  referenceChars: string[];
  referenceRadicals: string[];
} {
  if (sheetHint === 'radicals-80') {
    return {
      referenceChars: [],
      referenceRadicals: RADICALS_80.map((r) => `${r.symbol}(${r.name})`),
    };
  }
  if (sheetHint.startsWith('group-')) {
    const groupIdx = Number(sheetHint.replace('group-', ''));
    if (Number.isInteger(groupIdx) && groupIdx >= 1 && groupIdx <= 8) {
      const startRank = (groupIdx - 1) * 100 + 1;
      const endRank = groupIdx * 100;
      const chars = DAILY_800_CHARACTERS.filter(
        (c) => c.rank >= startRank && c.rank <= endRank
      )
        .sort((a, b) => a.rank - b.rank)
        .map((c) => c.char);
      return { referenceChars: chars, referenceRadicals: [] };
    }
  }
  return { referenceChars: [], referenceRadicals: [] };
}

export async function requestPhotoSheetRecognition(params: {
  mimeType: string;
  base64Data: string;
  markRule: PhotoMarkRule;
  sheetHint: PhotoSheetHint;
}): Promise<NormalizedPhotoRecognition> {
  const { referenceChars, referenceRadicals } = buildReferenceHints(params.sheetHint);
  const requestBody = JSON.stringify({
    mimeType: params.mimeType,
    base64Data: params.base64Data,
    markRule: params.markRule,
    sheetHint: params.sheetHint,
    referenceChars,
    referenceRadicals,
  });

  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch('/api/recognize-marked-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        result?: RawRecognitionApiResult;
        error?: string;
      };

      if (response.ok && payload.result) {
        return normalizeRecognitionResult(payload.result, {
          markRule: params.markRule,
          sheetHint: params.sheetHint,
          dailyChars: DAILY_800_CHARACTERS,
          radicals: RADICALS_80,
        });
      }

      if (response.status === 413) {
        throw new Error(payload.error || '照片体积过大，请重新选择或拍清晰近照后再试。');
      }

      const retryableStatus = response.status === 502 || response.status === 503 || response.status === 504;
      const err = new Error(
        payload.error || `图片识别失败（状态码 ${response.status}），请稍后重试。`
      );
      if (retryableStatus && attempt < 2) {
        lastError = err;
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }
      throw err;
    } catch (err: unknown) {
      const normalizedErr =
        err instanceof Error ? err : new Error('网络连接中断，请稍后重试。');
      const isNetworkDrop =
        normalizedErr.message.includes('Failed to fetch') ||
        normalizedErr.message.includes('NetworkError') ||
        normalizedErr.message.includes('Load failed');
      if (isNetworkDrop && attempt < 2) {
        lastError = normalizedErr;
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }
      throw normalizedErr;
    }
  }

  throw lastError ?? new Error('图片识别失败，请稍后重试。');
}
