import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScaledDimensions,
  createConcurrencyLimiter,
  detectImageFormatFromBytes,
  downscaleRgbaOnWhite,
} from './imageNormalizeEngine';

function makeFtypHeader(major: string, compat: string[] = []): Uint8Array {
  const totalSize = 16 + compat.length * 4;
  const buf = new Uint8Array(totalSize);
  buf[0] = (totalSize >>> 24) & 0xff;
  buf[1] = (totalSize >>> 16) & 0xff;
  buf[2] = (totalSize >>> 8) & 0xff;
  buf[3] = totalSize & 0xff;
  const writeStr = (str: string, offset: number) => {
    for (let i = 0; i < 4; i++) buf[offset + i] = str.charCodeAt(i);
  };
  writeStr('ftyp', 4);
  writeStr(major, 8);
  compat.forEach((b, idx) => writeStr(b, 16 + idx * 4));
  return buf;
}

test('detectImageFormatFromBytes accurately detects JPEG, PNG, WebP, GIF, HEIC, HEIF, AVIF', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(detectImageFormatFromBytes(jpeg), 'image/jpeg');

  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(detectImageFormatFromBytes(png), 'image/png');

  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x20, 0x00, 0x00, 0x00, 0x57, 0x45, 0x50, 0x50,
  ]);
  // Fix exact "WEBP" ASCII: W=0x57, E=0x45, B=0x42, P=0x50
  webp[10] = 0x42;
  assert.equal(detectImageFormatFromBytes(webp), 'image/webp');

  const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
  assert.equal(detectImageFormatFromBytes(gif), 'image/gif');

  // Direct iPhone HEIC major brand
  assert.equal(detectImageFormatFromBytes(makeFtypHeader('heic', ['mif1', 'heic'])), 'image/heic');

  // iOS mif1 major brand with heic in compatible brands (very common on iPhone iOS 17/18!)
  assert.equal(detectImageFormatFromBytes(makeFtypHeader('mif1', ['miaf', 'heic'])), 'image/heic');

  // Generic HEIF without heic brand
  assert.equal(detectImageFormatFromBytes(makeFtypHeader('mif1', ['miaf'])), 'image/heif');

  // AVIF
  assert.equal(detectImageFormatFromBytes(makeFtypHeader('avif', ['mif1'])), 'image/avif');

  // Corrupt/random bytes
  assert.equal(detectImageFormatFromBytes(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])), null);
});

test('computeScaledDimensions caps longest side while preserving aspect ratio', () => {
  assert.deepEqual(computeScaledDimensions(4032, 3024, 1600), { width: 1600, height: 1200 });
  assert.deepEqual(computeScaledDimensions(3024, 4032, 1600), { width: 1200, height: 1600 });
  assert.deepEqual(computeScaledDimensions(800, 600, 1600), { width: 800, height: 600 });
});

test('downscaleRgbaOnWhite composites transparency onto white and downscales cleanly', () => {
  // 2x2 image: semi-transparent red (200, 0, 0, 128) -> composited on white ~ (228, 127, 127, 255)
  const src = new Uint8Array(2 * 2 * 4);
  for (let i = 0; i < 4; i++) {
    src[i * 4] = 200;
    src[i * 4 + 1] = 0;
    src[i * 4 + 2] = 0;
    src[i * 4 + 3] = 128;
  }
  const outSame = downscaleRgbaOnWhite(src, 2, 2, 2, 2);
  assert.equal(outSame[3], 255);
  assert.ok(outSame[0] >= 225 && outSame[0] <= 230);
  assert.ok(outSame[1] >= 125 && outSame[1] <= 129);

  const outScaled = downscaleRgbaOnWhite(src, 2, 2, 1, 1);
  assert.equal(outScaled.length, 4);
  assert.equal(outScaled[3], 255);
  assert.ok(outScaled[0] >= 225 && outScaled[0] <= 230);
});

test('createConcurrencyLimiter enforces max parallel active tasks', async () => {
  const limit = createConcurrencyLimiter(2);
  let active = 0;
  let peak = 0;

  const jobs = Array.from({ length: 6 }, (_, idx) =>
    limit(async () => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 15));
      active -= 1;
      return idx * 2;
    })
  );

  const results = await Promise.all(jobs);
  assert.deepEqual(results, [0, 2, 4, 6, 8, 10]);
  assert.equal(peak, 2);
});
