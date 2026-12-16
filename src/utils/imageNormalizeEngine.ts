export type DetectedImageMime =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/gif'
  | 'image/heic'
  | 'image/heif'
  | 'image/avif';

const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs']);
const HEIF_GENERIC_BRANDS = new Set(['mif1', 'msf1']);
const AVIF_BRANDS = new Set(['avif', 'avis']);

function readAscii4(bytes: Uint8Array, offset: number): string {
  if (offset < 0 || offset + 4 > bytes.length) return '';
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3]
  );
}

/**
 * Inspects actual magic bytes of an image buffer rather than trusting file extensions
 * or browser-reported MIME headers (iOS/WeChat frequently misname JPEG/HEIC files).
 */
export function detectImageFormatFromBytes(bytes: Uint8Array): DetectedImageMime | null {
  if (!bytes || bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (readAscii4(bytes, 0) === 'RIFF' && readAscii4(bytes, 8) === 'WEBP') {
    return 'image/webp';
  }

  // GIF: GIF87a / GIF89a
  if (readAscii4(bytes, 0) === 'GIF8' && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) {
    return 'image/gif';
  }

  // ISO Base Media File Format (HEIC / HEIF / AVIF): [size:4][ftyp:4][majorBrand:4][minorVersion:4][compatibleBrands...]
  if (readAscii4(bytes, 4) === 'ftyp') {
    const boxSize =
      ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
    const scanEnd = Math.min(bytes.length, boxSize >= 16 && boxSize <= 256 ? boxSize : 64);

    const brands: string[] = [];
    const majorBrand = readAscii4(bytes, 8).toLowerCase();
    if (majorBrand) brands.push(majorBrand);
    for (let pos = 16; pos + 4 <= scanEnd; pos += 4) {
      brands.push(readAscii4(bytes, pos).toLowerCase());
    }

    if (brands.some((b) => HEIC_BRANDS.has(b))) {
      return 'image/heic';
    }
    if (brands.some((b) => AVIF_BRANDS.has(b))) {
      return 'image/avif';
    }
    if (brands.some((b) => HEIF_GENERIC_BRANDS.has(b))) {
      return 'image/heif';
    }
  }

  return null;
}

/**
 * Computes aspect-preserving target dimensions capped at maxDimension without upscaling.
 */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension = 1600
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const longest = Math.max(safeW, safeH);
  if (longest <= maxDimension) {
    return { width: safeW, height: safeH };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

/**
 * Composites RGBA onto a clean white background and downscales using bilinear interpolation.
 * Pure JS/TS with zero native dependencies so it works identically across dev and Cloud Run.
 */
export function downscaleRgbaOnWhite(
  src: Uint8Array | Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): Uint8Array {
  const out = new Uint8Array(dstW * dstH * 4);

  // Fast path: same dimensions (only composite alpha onto white)
  if (srcW === dstW && srcH === dstH) {
    const pixelCount = srcW * srcH;
    for (let i = 0; i < pixelCount; i++) {
      const idx = i * 4;
      const a = src[idx + 3];
      if (a === 255) {
        out[idx] = src[idx];
        out[idx + 1] = src[idx + 1];
        out[idx + 2] = src[idx + 2];
        out[idx + 3] = 255;
      } else {
        const inv = 255 - a;
        out[idx] = Math.round((src[idx] * a + 255 * inv) / 255);
        out[idx + 1] = Math.round((src[idx + 1] * a + 255 * inv) / 255);
        out[idx + 2] = Math.round((src[idx + 2] * a + 255 * inv) / 255);
        out[idx + 3] = 255;
      }
    }
    return out;
  }

  const xRatio = srcW / dstW;
  const yRatio = srcH / dstH;

  for (let dy = 0; dy < dstH; dy++) {
    const sy = (dy + 0.5) * yRatio - 0.5;
    const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(sy)));
    const y1 = Math.max(0, Math.min(srcH - 1, y0 + 1));
    const fy = Math.max(0, Math.min(1, sy - y0));
    const fyInv = 1 - fy;

    const row0 = y0 * srcW * 4;
    const row1 = y1 * srcW * 4;

    for (let dx = 0; dx < dstW; dx++) {
      const sx = (dx + 0.5) * xRatio - 0.5;
      const x0 = Math.max(0, Math.min(srcW - 1, Math.floor(sx)));
      const x1 = Math.max(0, Math.min(srcW - 1, x0 + 1));
      const fx = Math.max(0, Math.min(1, sx - x0));
      const fxInv = 1 - fx;

      const i00 = row0 + x0 * 4;
      const i10 = row0 + x1 * 4;
      const i01 = row1 + x0 * 4;
      const i11 = row1 + x1 * 4;

      const w00 = fxInv * fyInv;
      const w10 = fx * fyInv;
      const w01 = fxInv * fy;
      const w11 = fx * fy;

      const r = src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11;
      const g = src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11;
      const b = src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11;
      const a = src[i00 + 3] * w00 + src[i10 + 3] * w10 + src[i01 + 3] * w01 + src[i11 + 3] * w11;

      const dstIdx = (dy * dstW + dx) * 4;
      if (a >= 254.5) {
        out[dstIdx] = Math.round(r);
        out[dstIdx + 1] = Math.round(g);
        out[dstIdx + 2] = Math.round(b);
      } else {
        const alpha = a / 255;
        const inv = 1 - alpha;
        out[dstIdx] = Math.round(r * alpha + 255 * inv);
        out[dstIdx + 1] = Math.round(g * alpha + 255 * inv);
        out[dstIdx + 2] = Math.round(b * alpha + 255 * inv);
      }
      out[dstIdx + 3] = 255;
    }
  }

  return out;
}

/**
 * Lightweight FIFO async concurrency limiter to prevent parallel bursts of 48MP HEIC decodes
 * from spiking memory in constrained server containers.
 */
export function createConcurrencyLimiter(maxConcurrent = 2) {
  const limit = Math.max(1, Math.floor(maxConcurrent));
  let active = 0;
  const queue: Array<() => void> = [];

  const next = () => {
    if (active >= limit || queue.length === 0) return;
    const job = queue.shift();
    if (job) job();
  };

  return function runLimited<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const execute = () => {
        active += 1;
        task()
          .then(resolve, reject)
          .finally(() => {
            active -= 1;
            next();
          });
      };

      if (active < limit) {
        execute();
      } else {
        queue.push(execute);
      }
    });
  };
}
