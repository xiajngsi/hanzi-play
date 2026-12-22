import 'dotenv/config';
import express from 'express';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  computeScaledDimensions,
  createConcurrencyLimiter,
  detectImageFormatFromBytes,
  downscaleRgbaOnWhite,
  type DetectedImageMime,
} from './src/utils/imageNormalizeEngine.ts';
import { inferImageMimeType, validateRecognizeRequestPayload } from './src/utils/photoRecognitionEngine.ts';
import {
  buildIllustrationFileUrl,
  cacheKeyToSafeFilename,
  isSafeStoredFilename,
  mimeTypeFromStoredFilename,
  sanitizeIllustrationCacheKey,
  type StoredIllustrationManifest,
} from './src/utils/illustrationCacheEngine.ts';

const execFileAsync = promisify(execFile);
const serverRequire = createRequire(import.meta.url);
const runPhotoNormalizeLimited = createConcurrencyLimiter(2);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HANZI_DATA_DIR = path.resolve(__dirname, 'node_modules/hanzi-writer-data');
const hanziCache = new Map<string, Record<string, unknown> | null>();

const ILLUSTRATION_CACHE_DIR = path.resolve(__dirname, 'data/illustrations');
const ILLUSTRATION_MANIFEST_PATH = path.join(ILLUSTRATION_CACHE_DIR, 'manifest.json');
let illustrationManifestCache: StoredIllustrationManifest | null = null;
const inFlightIllustrationJobs = new Map<string, Promise<string>>();

function ensureIllustrationCacheDir(): void {
  if (!fs.existsSync(ILLUSTRATION_CACHE_DIR)) {
    fs.mkdirSync(ILLUSTRATION_CACHE_DIR, { recursive: true });
  }
}

function readIllustrationManifestFromDisk(): StoredIllustrationManifest {
  ensureIllustrationCacheDir();
  const clean: StoredIllustrationManifest = {};
  if (fs.existsSync(ILLUSTRATION_MANIFEST_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(ILLUSTRATION_MANIFEST_PATH, 'utf-8')) as unknown;
      if (parsed && typeof parsed === 'object') {
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
          const validKey = sanitizeIllustrationCacheKey(key);
          if (!validKey || !value || typeof value !== 'object') continue;
          const meta = value as { filename?: unknown; mimeType?: unknown; updatedAt?: unknown };
          if (!isSafeStoredFilename(meta.filename)) continue;
          const filePath = path.join(ILLUSTRATION_CACHE_DIR, meta.filename);
          if (!fs.existsSync(filePath)) continue;
          clean[validKey] = {
            filename: meta.filename,
            mimeType:
              typeof meta.mimeType === 'string' && meta.mimeType
                ? meta.mimeType
                : mimeTypeFromStoredFilename(meta.filename),
            updatedAt: typeof meta.updatedAt === 'number' ? meta.updatedAt : Date.now(),
          };
        }
      }
    } catch {
      // Ignore corrupt manifest and rebuild cleanly
    }
  }
  return clean;
}

function loadIllustrationManifest(): StoredIllustrationManifest {
  illustrationManifestCache = readIllustrationManifestFromDisk();
  return illustrationManifestCache;
}

function persistIllustrationManifest(
  manifest: StoredIllustrationManifest,
  deletedKey?: string
): void {
  ensureIllustrationCacheDir();
  const merged: StoredIllustrationManifest = {
    ...readIllustrationManifestFromDisk(),
    ...manifest,
  };
  if (deletedKey) {
    delete merged[deletedKey];
  }
  illustrationManifestCache = merged;
  const tmpPath = `${ILLUSTRATION_MANIFEST_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(merged, null, 2), 'utf-8');
  fs.renameSync(tmpPath, ILLUSTRATION_MANIFEST_PATH);
}

function getSavedIllustrationUrl(cacheKey: string): string | null {
  const manifest = loadIllustrationManifest();
  const entry = manifest[cacheKey];
  if (!entry || !isSafeStoredFilename(entry.filename)) return null;
  const fullPath = path.join(ILLUSTRATION_CACHE_DIR, entry.filename);
  if (!fs.existsSync(fullPath)) {
    delete manifest[cacheKey];
    try {
      persistIllustrationManifest(manifest, cacheKey);
    } catch {
      // ignore
    }
    return null;
  }
  return buildIllustrationFileUrl(entry.filename, entry.updatedAt);
}

function getAllSavedIllustrationUrls(): Record<string, string> {
  const manifest = loadIllustrationManifest();
  const items: Record<string, string> = {};
  for (const [key, entry] of Object.entries(manifest)) {
    if (!isSafeStoredFilename(entry.filename)) continue;
    const fullPath = path.join(ILLUSTRATION_CACHE_DIR, entry.filename);
    if (fs.existsSync(fullPath)) {
      items[key] = buildIllustrationFileUrl(entry.filename, entry.updatedAt);
    }
  }
  return items;
}

function saveIllustrationToDisk(cacheKey: string, base64Data: string, mimeType: string): string {
  ensureIllustrationCacheDir();
  const manifest = loadIllustrationManifest();
  const filename = cacheKeyToSafeFilename(cacheKey, mimeType);
  const fullPath = path.join(ILLUSTRATION_CACHE_DIR, filename);

  // If previous file had a different extension, clean it up
  const prev = manifest[cacheKey];
  if (prev && prev.filename !== filename && isSafeStoredFilename(prev.filename)) {
    const oldPath = path.join(ILLUSTRATION_CACHE_DIR, prev.filename);
    try {
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    } catch {
      // ignore cleanup error
    }
  }

  const buffer = Buffer.from(base64Data, 'base64');
  const tmpFile = `${fullPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, buffer);
  fs.renameSync(tmpFile, fullPath);

  const updatedAt = Date.now();
  manifest[cacheKey] = {
    filename,
    mimeType: mimeType || mimeTypeFromStoredFilename(filename),
    updatedAt,
  };
  persistIllustrationManifest(manifest);
  return buildIllustrationFileUrl(filename, updatedAt);
}

function deleteSavedIllustrationFromDisk(cacheKey: string): void {
  const manifest = loadIllustrationManifest();
  const prev = manifest[cacheKey];
  if (prev && isSafeStoredFilename(prev.filename)) {
    const oldPath = path.join(ILLUSTRATION_CACHE_DIR, prev.filename);
    try {
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    } catch {
      // ignore
    }
  }
  if (manifest[cacheKey]) {
    delete manifest[cacheKey];
    try {
      persistIllustrationManifest(manifest, cacheKey);
    } catch {
      // ignore
    }
  }
}

// Fallback glyph mappings for rare radical display forms whose Unicode codepoint differs from hanzi-writer-data
const RADICAL_FALLBACK_MAP: Record<string, string> = {
  '⺈': '⺈',
  '⺮': '⺮',
  '⺗': '⺗',
  '⻊': '足',
  '⺡': '氵',
  '⺣': '灬',
  '⺘': '扌',
  '⺖': '忄',
  '⺨': '犭',
  '⺾': '艹',
  '⻌': '辶',
  '⻖': '阝',
  '⻏': '阝',
  '⺙': '攵',
  '⺜': '日',
  '⺝': '月',
  '⻅': '见',
  '⻉': '贝',
  '⻋': '车',
  '⻐': '钅',
  '⻠': '饣',
  '⻤': '鬼',
  '⻥': '鱼',
  '⻦': '鸟',
  '⺪': '疋',
  '⺬': '礻',
  '⻂': '衤',
  '⺫': '罒',
  '⺷': '羊',
  '⺼': '月',
  '⺰': '纟',
};

function loadHanziData(rawChar: string): Record<string, unknown> | null {
  const char = Array.from(rawChar.trim())[0];
  if (!char) return null;

  if (hanziCache.has(char)) {
    return hanziCache.get(char) ?? null;
  }

  const candidates = [char];
  if (RADICAL_FALLBACK_MAP[char]) {
    candidates.push(RADICAL_FALLBACK_MAP[char]);
  }

  for (const candidate of candidates) {
    const filePath = path.join(HANZI_DATA_DIR, `${candidate}.json`);
    if (fs.existsSync(filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, unknown>;
        hanziCache.set(char, parsed);
        return parsed;
      } catch {
        // continue to fallback
      }
    }
  }

  hanziCache.set(char, null);
  return null;
}

let genaiModulePromise: Promise<typeof import('@google/genai')> | null = null;

function getGenAiModule() {
  if (!genaiModulePromise) {
    genaiModulePromise = import('@google/genai');
  }
  return genaiModulePromise;
}

async function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  const { GoogleGenAI } = await getGenAiModule();
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 90_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface LibheifImageHandle {
  get_width: () => number;
  get_height: () => number;
  is_primary?: () => boolean;
  display: (
    imageData: { data: Uint8ClampedArray; width: number; height: number },
    cb: (displayData: unknown) => void
  ) => void;
  free?: () => void;
}

interface LibheifModule {
  HeifDecoder: new () => { decode: (data: Uint8Array) => LibheifImageHandle[] };
}

let libheifPromise: Promise<LibheifModule> | null = null;
let jpegPromise: Promise<typeof import('jpeg-js')> | null = null;

function getJpegModule(): Promise<typeof import('jpeg-js')> {
  if (!jpegPromise) {
    jpegPromise = import('jpeg-js').then((mod) => (mod.default ?? mod) as typeof import('jpeg-js'));
  }
  return jpegPromise;
}

function getLibheifModule(): Promise<LibheifModule> {
  if (!libheifPromise) {
    libheifPromise = Promise.resolve().then(async () => {
      const mod = serverRequire('libheif-js/wasm-bundle');
      const resolved = typeof mod === 'function' ? await mod() : mod;
      return resolved as LibheifModule;
    });
  }
  return libheifPromise;
}

const MAX_NORMALIZED_DIMENSION = 1600;
const JPEG_OUTPUT_QUALITY = 84;

function getTempExtensionForMime(mimeType: string, fileName?: string): string {
  const normalized = inferImageMimeType(fileName || '', mimeType);
  if (normalized === 'image/heic') return '.heic';
  if (normalized === 'image/heif') return '.heif';
  if (normalized === 'image/avif') return '.avif';
  if (normalized === 'image/png') return '.png';
  if (normalized === 'image/webp') return '.webp';
  if (normalized === 'image/gif') return '.gif';
  return '.jpg';
}

interface NormalizedImageOutput {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data: string;
  byteLength: number;
}

/**
 * Decodes modern iOS HEIC/HEIF/AVIF images in-process using libheif-js (libheif 1.23+ WASM),
 * downscales to <=1600px on a clean white background, and encodes to compact JPEG via jpeg-js.
 * Works identically in local dev and Cloud Run without relying on OS ImageMagick libheif versions.
 */
async function decodeHeicWithLibheifWasm(inputBuffer: Buffer): Promise<NormalizedImageOutput | null> {
  let images: LibheifImageHandle[] = [];
  try {
    const libheif = await getLibheifModule();
    const decoder = new libheif.HeifDecoder();
    images = decoder.decode(inputBuffer) || [];
    if (!Array.isArray(images) || images.length === 0) {
      return null;
    }

    // Prefer the primary image; otherwise pick the largest valid image in the container
    const primary =
      images.find((img) => typeof img.is_primary === 'function' && img.is_primary()) ??
      images.reduce((best, cur) =>
        cur.get_width() * cur.get_height() > best.get_width() * best.get_height() ? cur : best
      );

    const width = primary.get_width();
    const height = primary.get_height();
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      return null;
    }
    if (width * height > 80_000_000) {
      return null;
    }

    const rgba = new Uint8ClampedArray(width * height * 4);
    await new Promise<void>((resolve, reject) => {
      primary.display({ data: rgba, width, height }, (displayData) => {
        if (!displayData) {
          reject(new Error('libheif display returned empty data'));
          return;
        }
        resolve();
      });
    });

    const target = computeScaledDimensions(width, height, MAX_NORMALIZED_DIMENSION);
    const scaled = downscaleRgbaOnWhite(rgba, width, height, target.width, target.height);
    const jpeg = await getJpegModule();
    const encoded = jpeg.encode(
      { data: Buffer.from(scaled.buffer, scaled.byteOffset, scaled.byteLength), width: target.width, height: target.height },
      JPEG_OUTPUT_QUALITY
    );

    if (!encoded?.data || encoded.data.length < 100) {
      return null;
    }

    return {
      mimeType: 'image/jpeg',
      base64Data: encoded.data.toString('base64'),
      byteLength: encoded.data.length,
    };
  } catch {
    return null;
  } finally {
    for (const img of images) {
      try {
        img.free?.();
      } catch {
        // ignore cleanup error
      }
    }
  }
}

/**
 * Pure-JS JPEG downscaler fallback using jpeg-js when ImageMagick is unavailable.
 */
async function downscaleJpegInJs(inputBuffer: Buffer): Promise<NormalizedImageOutput | null> {
  try {
    const jpeg = await getJpegModule();
    const decoded = jpeg.decode(inputBuffer, { useTArray: true, maxMemoryUsageInMB: 256 });
    if (!decoded?.data || decoded.width <= 0 || decoded.height <= 0) {
      return null;
    }
    const target = computeScaledDimensions(decoded.width, decoded.height, MAX_NORMALIZED_DIMENSION);
    const scaled = downscaleRgbaOnWhite(
      decoded.data,
      decoded.width,
      decoded.height,
      target.width,
      target.height
    );
    const encoded = jpeg.encode(
      { data: Buffer.from(scaled.buffer, scaled.byteOffset, scaled.byteLength), width: target.width, height: target.height },
      JPEG_OUTPUT_QUALITY
    );
    if (!encoded?.data || encoded.data.length < 100) {
      return null;
    }
    return {
      mimeType: 'image/jpeg',
      base64Data: encoded.data.toString('base64'),
      byteLength: encoded.data.length,
    };
  } catch {
    return null;
  }
}

/**
 * Silent ImageMagick fallback converter (never logs noisy stderr when another tier succeeds).
 */
async function convertWithImageMagickSilent(
  inputBuffer: Buffer,
  ext: string,
  useFrameZero: boolean
): Promise<NormalizedImageOutput | null> {
  const id = crypto.randomBytes(8).toString('hex');
  const inputPath = path.join(os.tmpdir(), `zq-in-${id}${ext}`);
  const outputPath = path.join(os.tmpdir(), `zq-out-${id}.jpg`);

  try {
    await fs.promises.writeFile(inputPath, inputBuffer);
    const inputArg = useFrameZero ? `${inputPath}[0]` : inputPath;
    await execFileAsync(
      'convert',
      [
        inputArg,
        '-auto-orient',
        '-background',
        'white',
        '-alpha',
        'remove',
        '-alpha',
        'off',
        '-resize',
        `${MAX_NORMALIZED_DIMENSION}x${MAX_NORMALIZED_DIMENSION}>`,
        '-strip',
        '-quality',
        String(JPEG_OUTPUT_QUALITY),
        outputPath,
      ],
      { timeout: 25_000 }
    );
    const outBuf = await fs.promises.readFile(outputPath);
    if (outBuf.length < 100) return null;
    return {
      mimeType: 'image/jpeg',
      base64Data: outBuf.toString('base64'),
      byteLength: outBuf.length,
    };
  } catch {
    return null;
  } finally {
    await fs.promises.unlink(inputPath).catch(() => {});
    await fs.promises.unlink(outputPath).catch(() => {});
  }
}

/**
 * Resilient multi-tier image normalization pipeline:
 * 1) Sniffs true format from magic bytes (never trusts misnamed .heic extensions).
 * 2) Uses modern libheif-js 1.23 WASM + jpeg-js for HEIC/HEIF/AVIF (no OS libheif 1.12 limitations).
 * 3) Falls back cleanly to ImageMagick (without [0], then with [0]) or passthrough for compact JPEG/PNG/WebP.
 * 4) Limits simultaneous decodes to 2 to prevent memory spikes under batch uploads.
 */
async function convertImageBufferToCompactJpeg(
  inputBuffer: Buffer,
  mimeType: string,
  fileName?: string
): Promise<NormalizedImageOutput | null> {
  if (!inputBuffer || inputBuffer.length < 32) return null;

  return runPhotoNormalizeLimited(async () => {
    const detectedMime: DetectedImageMime | null = detectImageFormatFromBytes(inputBuffer);
    const effectiveMime = detectedMime ?? inferImageMimeType(fileName || '', mimeType);
    const effectiveExt = getTempExtensionForMime(effectiveMime, fileName);

    // Fast path 1: already a compact JPEG (<= 1.2MB)
    if (detectedMime === 'image/jpeg' && inputBuffer.length <= 1.2 * 1024 * 1024) {
      return {
        mimeType: 'image/jpeg',
        base64Data: inputBuffer.toString('base64'),
        byteLength: inputBuffer.length,
      };
    }

    // Path 2: HEIC / HEIF / AVIF -> modern libheif-js WASM first, then silent ImageMagick fallbacks
    const isHeifContainer =
      effectiveMime === 'image/heic' ||
      effectiveMime === 'image/heif' ||
      effectiveMime === 'image/avif';
    if (isHeifContainer) {
      const wasmConverted = await decodeHeicWithLibheifWasm(inputBuffer);
      if (wasmConverted) {
        return wasmConverted;
      }

      const imPlain = await convertWithImageMagickSilent(inputBuffer, effectiveExt, false);
      if (imPlain) {
        return imPlain;
      }

      const imFrame0 = await convertWithImageMagickSilent(inputBuffer, effectiveExt, true);
      if (imFrame0) {
        return imFrame0;
      }

      return null;
    }

    // Path 3: Oversized JPEG -> ImageMagick (auto-orient) -> pure-JS jpeg-js -> passthrough if <= 5MB
    if (detectedMime === 'image/jpeg') {
      const imJpeg = await convertWithImageMagickSilent(inputBuffer, '.jpg', false);
      if (imJpeg) {
        return imJpeg;
      }
      const jsJpeg = await downscaleJpegInJs(inputBuffer);
      if (jsJpeg) {
        return jsJpeg;
      }
      if (inputBuffer.length <= 5 * 1024 * 1024) {
        return {
          mimeType: 'image/jpeg',
          base64Data: inputBuffer.toString('base64'),
          byteLength: inputBuffer.length,
        };
      }
      return null;
    }

    // Path 4: PNG / WebP / GIF -> ImageMagick to compact JPEG -> passthrough for compact PNG/WebP
    const useFrameZero = detectedMime === 'image/gif';
    const imRaster = await convertWithImageMagickSilent(inputBuffer, effectiveExt, useFrameZero);
    if (imRaster) {
      return imRaster;
    }

    if (
      (detectedMime === 'image/png' || detectedMime === 'image/webp') &&
      inputBuffer.length <= 4 * 1024 * 1024
    ) {
      return {
        mimeType: detectedMime,
        base64Data: inputBuffer.toString('base64'),
        byteLength: inputBuffer.length,
      };
    }

    // Last resort for unrecognized magic bytes: try libheif WASM in case of non-standard HEIF wrapper
    return decodeHeicWithLibheifWasm(inputBuffer);
  });
}

function formatErrorWithCause(err: unknown): { message: string; causeCode: string; isTransientNetwork: boolean } {
  const errObj = err instanceof Error ? err : null;
  const message = errObj ? errObj.message : String(err);
  const cause = errObj && 'cause' in errObj ? (errObj as Error & { cause?: unknown }).cause : undefined;
  const causeObj = cause && typeof cause === 'object' ? (cause as { code?: unknown; message?: unknown }) : null;
  const causeCode = typeof causeObj?.code === 'string' ? causeObj.code : '';
  const causeMsg = typeof causeObj?.message === 'string' ? causeObj.message : '';
  const combined = `${message} ${causeCode} ${causeMsg}`.toLowerCase();
  const isTransientNetwork =
    combined.includes('fetch failed') ||
    combined.includes('econnreset') ||
    combined.includes('etimedout') ||
    combined.includes('und_err_socket') ||
    combined.includes('und_err_connect_timeout') ||
    combined.includes('und_err_headers_timeout') ||
    combined.includes('und_err_body_timeout') ||
    combined.includes('socket hang up') ||
    combined.includes('network') ||
    combined.includes('502') ||
    combined.includes('503') ||
    combined.includes('504');
  return {
    message: causeCode ? `${message} (${causeCode})` : message,
    causeCode,
    isTransientNetwork,
  };
}

async function runWithTransientRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const info = formatErrorWithCause(err);
      if (!info.isTransientNetwork || attempt >= maxAttempts) {
        throw err;
      }
      const delayMs = attempt * 1200;
      console.warn(
        `[gemini-retry] Attempt ${attempt}/${maxAttempts} failed (${info.message}), retrying in ${delayMs}ms...`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function resolveBindOptions(isProduction: boolean): { port: number; host: string } {
  const args = process.argv.slice(2);
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;

  // In AI Studio dev/preview containers, Nginx occupies PORT=8080 (NGINX_PORT=8080)
  // and proxies traffic to DEFAULT_APP_PORT=3000. Never bind Express to NGINX_PORT
  // or PORT=8080 in dev mode unless explicitly passed via --port.
  let port =
    isProduction && Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort
      ? envPort
      : defaultAppPort;
  let host = '0.0.0.0';
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--port' && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) port = parsed;
      i += 1;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isFinite(parsed) && parsed > 0) port = parsed;
    } else if (arg === '--host' && args[i + 1]) {
      host = args[i + 1];
      i += 1;
    } else if (arg.startsWith('--host=')) {
      host = arg.slice('--host='.length);
    }
  }
  return { port, host };
}

async function startServer() {
  const app = express();
  const defaultJsonParser = express.json({ limit: '2mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/recognize-marked-sheet' || req.path === '/api/photos/normalize') {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.head('/api/health', (_req, res) => {
    res.status(200).end();
  });

  // Single character stroke-order JSON endpoint (for HanziWriter)
  app.get('/api/hanzi-data/:char', (req, res) => {
    const rawParam = decodeURIComponent(req.params.char).replace(/\.json$/i, '');
    const data = loadHanziData(rawParam);
    if (!data) {
      res.status(404).json({ error: `Stroke data not found for character: ${rawParam}` });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.json(data);
  });

  // Batch stroke-order JSON endpoint (for instant 图2 dual-color rendering & A4 printing)
  app.post('/api/hanzi-data/batch', (req, res) => {
    const body = req.body as { chars?: unknown };
    if (!Array.isArray(body?.chars)) {
      res.status(400).json({ error: 'chars must be an array of single Chinese characters' });
      return;
    }

    const uniqueChars = Array.from(
      new Set(
        body.chars
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => Array.from(item.trim())[0])
      )
    ).slice(0, 900);

    const result: Record<string, Record<string, unknown> | null> = {};
    for (const ch of uniqueChars) {
      result[ch] = loadHanziData(ch);
    }
    res.json({ data: result });
  });

  // Persistent server-side illustration cache endpoints (prevents loss across reloads/sessions)
  app.get('/api/illustrations/saved', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ items: getAllSavedIllustrationUrls() });
  });

  app.get('/api/illustrations/file/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!isSafeStoredFilename(filename)) {
      res.status(400).json({ error: '无效的插画文件名。' });
      return;
    }
    const fullPath = path.join(ILLUSTRATION_CACHE_DIR, filename);
    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ error: '插画文件不存在。' });
      return;
    }
    res.setHeader('Content-Type', mimeTypeFromStoredFilename(filename));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(fullPath);
  });

  app.post('/api/illustrations/delete', (req, res) => {
    const body = req.body as { cacheKey?: unknown };
    const cacheKey = sanitizeIllustrationCacheKey(body?.cacheKey);
    if (!cacheKey) {
      res.status(400).json({ error: '无效的插画缓存键。' });
      return;
    }
    deleteSavedIllustrationFromDisk(cacheKey);
    res.json({ ok: true });
  });

  // AI one-click illustration redraw endpoint (uses gemini-3.1-flash-lite-image + persistent disk cache)
  app.post('/api/illustrations/generate', async (req, res) => {
    const body = req.body as {
      radical?: string;
      name?: string;
      meaningTag?: string;
      story?: string;
      slot?: 'origin' | 'scene';
      customPrompt?: string;
      cacheKey?: string;
      force?: boolean;
    };

    const radical = typeof body.radical === 'string' ? body.radical.trim() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const meaningTag = typeof body.meaningTag === 'string' ? body.meaningTag.trim() : '';
    const story = typeof body.story === 'string' ? body.story.trim() : '';
    const slot = body.slot === 'scene' ? 'scene' : 'origin';
    const customPrompt = typeof body.customPrompt === 'string' ? body.customPrompt.trim() : '';
    const cacheKey = sanitizeIllustrationCacheKey(body.cacheKey);
    const force = body.force === true;

    if (!radical || !name) {
      res.status(400).json({ error: '缺少必要的偏旁名称或符号参数。' });
      return;
    }

    // Return cached server-persisted illustration immediately unless explicit regenerate (force=true)
    if (cacheKey && !force) {
      const existingUrl = getSavedIllustrationUrl(cacheKey);
      if (existingUrl) {
        res.json({ imageUrl: existingUrl, cached: true });
        return;
      }
      const inFlight = inFlightIllustrationJobs.get(cacheKey);
      if (inFlight) {
        try {
          const url = await inFlight;
          res.json({ imageUrl: url, cached: true });
          return;
        } catch {
          // Fall through to fresh attempt
        }
      }
    }

    const ai = await createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: '未检测到有效的 Gemini API Key，请在 AI Studio 的 Settings > Secrets 面板配置支持图像生成的 API Key。',
      });
      return;
    }

    const prompt =
      slot === 'origin'
        ? `Flat warm Chinese children's picture-book vector illustration on a pure clean white background explaining the pictographic origin of Chinese radical "${radical}" (${name}, ${meaningTag}). Visual story hint: ${story}. ${customPrompt ? `Extra style note: ${customPrompt}.` : ''} Cute rounded minimalist shapes, soft pastel gouache colors, friendly smiling character or nature motif, high print clarity, centered composition, NO text, NO Chinese characters, NO English letters, NO watermarks.`
        : `Warm Chinese preschool picture-book illustration showing a cheerful daily life scene connected to Chinese radical "${radical}" (${name}, ${meaningTag}). Story context: ${story}. ${customPrompt ? `Extra style note: ${customPrompt}.` : ''} Bright sky or cozy indoor scene, cute child-friendly flat vector art style with gentle shading, clear contours suitable for A4 color printing, NO text, NO Chinese characters, NO letters, NO watermarks.`;

    const runGenerate = async (): Promise<string> => {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: '3:4',
          },
        },
      });

      let rawBase64: string | null = null;
      let mime = 'image/png';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          mime = part.inlineData.mimeType ?? 'image/png';
          rawBase64 = part.inlineData.data;
          break;
        }
      }

      if (!rawBase64) {
        throw new Error('NO_IMAGE_DATA');
      }

      if (cacheKey) {
        return saveIllustrationToDisk(cacheKey, rawBase64, mime);
      }
      return `data:${mime};base64,${rawBase64}`;
    };

    try {
      const job = runGenerate();
      if (cacheKey) {
        inFlightIllustrationJobs.set(cacheKey, job);
      }
      const imageUrl = await job;
      res.json({ imageUrl, cached: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message === 'NO_IMAGE_DATA') {
        res.status(502).json({ error: '图像模型未返回插画数据，请稍后重试。' });
        return;
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: '当前 API Key 配额不足或受限，请在 Settings > Secrets 中确认已选择计费配额充足的 API Key。',
        });
        return;
      }
      if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API Key 权限无效，请检查 Settings > Secrets 中的 API Key 设置。',
        });
        return;
      }
      res.status(500).json({ error: `插画生成失败：${message}` });
    } finally {
      if (cacheKey) {
        inFlightIllustrationJobs.delete(cacheKey);
      }
    }
  });

  // AI Bedtime Micro-Reading Story Generation endpoint (uses gemini-4-hydrogen structured JSON)
  app.post('/api/stories/generate', async (req, res) => {
    const body = req.body as {
      targetChars?: Array<{ char?: string; pinyin?: string; word?: string; mnemonic?: string }>;
      knownChars?: unknown;
      theme?: unknown;
      focusRadical?: {
        id?: unknown;
        symbol?: unknown;
        name?: unknown;
        meaningTag?: unknown;
        story?: unknown;
      };
    };

    const rawTargets = Array.isArray(body?.targetChars) ? body.targetChars : [];
    const targetList = rawTargets
      .map((item) => ({
        char: typeof item?.char === 'string' ? Array.from(item.char.trim())[0] ?? '' : '',
        pinyin: typeof item?.pinyin === 'string' ? item.pinyin.trim() : '',
        word: typeof item?.word === 'string' ? item.word.trim() : '',
        mnemonic: typeof item?.mnemonic === 'string' ? item.mnemonic.trim() : '',
      }))
      .filter((item) => item.char.length > 0)
      .slice(0, 5);

    if (targetList.length === 0) {
      res.status(400).json({ error: '请至少提供 1 个今日待学生字。' });
      return;
    }

    const focusRadical =
      body?.focusRadical &&
      typeof body.focusRadical.symbol === 'string' &&
      typeof body.focusRadical.name === 'string'
        ? {
            symbol: body.focusRadical.symbol.trim(),
            name: body.focusRadical.name.trim(),
            meaningTag:
              typeof body.focusRadical.meaningTag === 'string'
                ? body.focusRadical.meaningTag.trim()
                : '',
            story:
              typeof body.focusRadical.story === 'string'
                ? body.focusRadical.story.trim()
                : '',
          }
        : null;

    const knownChars = Array.isArray(body?.knownChars)
      ? body.knownChars
          .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
          .map((c) => Array.from(c.trim())[0])
          .slice(0, 60)
      : [];

    const themeMap: Record<string, string> = {
      'warm-daily': '魔法海盗岛大冒险（勇敢小海盗、魔法船、藏宝图、闪亮宝箱与海上探险）',
      'forest-friends': '节奏盒子 DJ 魔法派对（萌酷节奏盒子角色、酷炫耳机打节拍、跳动音浪与音乐魔法冒险）',
      'nature-weather': '萌酷小骷髅寻宝探险（幽默爱笑的卡通小骷髅、发光宝石山洞、魔法机关与趣味闯关，可爱完全不吓人）',
      'bedtime-stars': '魔法星空奇遇（魔法门、星星魔法棒、飞天海盗船、小骷髅或节奏盒子伙伴一起星光冒险）',
    };
    const themeKey = typeof body?.theme === 'string' ? body.theme : 'warm-daily';
    const themeDesc = themeMap[themeKey] ?? themeMap['warm-daily'];

    const ai = await createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: '未检测到有效的 Gemini API Key，请在 AI Studio 的 Settings > Secrets 面板配置 API Key。',
      });
      return;
    }
    const { ThinkingLevel, Type } = await getGenAiModule();

    const targetSpec = targetList
      .map((t) => `${t.char}（${t.pinyin || '见语境'}，参考词：${t.word || t.char}）`)
      .join('、');

    const userPrompt = [
      focusRadical
        ? `请为 4-7 岁幼升小儿童创作一篇围绕核心偏旁「${focusRadical.symbol}（${focusRadical.name}，${focusRadical.meaningTag}）」展开的超有趣奇幻冒险微绘本故事。`
        : `请为 4-7 岁幼升小儿童创作一篇超有趣、让小孩一眼爱上的「今日生字奇幻冒险微绘本故事」。`,
      focusRadical
        ? `【本篇核心偏旁意象】：${focusRadical.symbol} ${focusRadical.name}（${focusRadical.meaningTag}）${focusRadical.story ? `。偏旁启蒙故事线索：${focusRadical.story}` : ''}。请让奇幻冒险情节自然贴合该偏旁的含义，帮助孩子在玩冒险中记住“偏旁表义”。`
        : '',
      `【今日必含的不认识生字（共 ${targetList.length} 个，严格控制在 5 字以内，每个字都要自然融入常用词组中并复现 1-2 次）】：${targetSpec}`,
      knownChars.length > 0
        ? `【孩子已认识的字库（请尽量使用这些已认字和最常见基础字组句，严格避免引入过多生僻字）】：${knownChars.join('、')}`
        : `【用字难度】：除今日必含生字和趣味角色名外，其余字尽量使用一年级高频简单字，读起来顺口轻快。`,
      `【故事主题与角色要求】：${themeDesc}。请尽量融入小孩子特别着迷的有趣角色与元素——例如：魔法、海盗、节奏盒子（戴耳机的音乐小子）、幽默爱笑的萌系小骷髅、藏宝图、魔法棒、宝箱探险等（画风萌酷有趣、绝对不恐怖）。`,
      `【严格字数与结构要求】：`,
      `1. 标题 4-7 个字，酷炫有画面感（如《海盗晴天寻宝》《骷髅敲开魔法门》《节奏盒子魔法汤》）。`,
      `2. 【铁律】正文总汉字数严格控制在 35-48 个汉字之间（绝对不能超过 50 个汉字！不含标点），共 3-4 个超短精炼的节奏感短句，方便大字配大图打印和孩子一口气指读！`,
      `3. sentences 数组中，每个句子必须把所有汉字和标点拆成单字符 tokens，每个汉字标注在当前句子语境下完全准确的带声调汉语拼音（特别注意多音字如“着/了/地/得/长/觉/乐/行”），标点符号的 pinyin 设为空字符串 ""。`,
      `4. vocabulary 数组中，为每一个今日必含生字列出它在本文用到的词组（word）和一句适合讲给孩子听的童趣字理/偏旁记忆小提示（note，16字以内，简短好懂）。`,
      `5. parentQuestions 数组给出 2 个充满想象力的亲子冒险聊一聊问题（简短口语化）。`,
      `6. illustrationPrompt 用英文写一段 35-60 词的彩色卡通冒险绘本插图画面描述（生动描绘故事里的魔法、海盗船、戴耳机的节奏盒子萌角色、爱笑的小骷髅或闪亮宝箱，色彩明快可爱不吓人，不含任何文字、字母或水印）。`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            '你是深受 4-7 岁小朋友喜爱的爆款儿童奇幻绘本作家兼幼升小识字专家。你擅长用 50 个汉字以内的超精炼短句写出魔法、海盗、节奏盒子音乐小子、幽默小骷髅和寻宝冒险故事，既好玩上头又能精准复现今日生字，并严格遵守 JSON Schema 输出准确的逐字语境带调拼音。',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: '短文标题（4-7字）' },
              sentences: {
                type: Type.ARRAY,
                description: '3到4个超短句，全文汉字总数严格控制在50字以内，每句包含纯文本和逐字带调拼音数组',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING, description: '完整句子文本' },
                    tokens: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          char: { type: Type.STRING, description: '单个汉字或单个标点符号' },
                          pinyin: {
                            type: Type.STRING,
                            description: '当前语境下准确的带调拼音；标点符号为空字符串',
                          },
                        },
                        required: ['char', 'pinyin'],
                      },
                    },
                  },
                  required: ['text', 'tokens'],
                },
              },
              vocabulary: {
                type: Type.ARRAY,
                description: '今日生字在文中的对应词语与童趣提示',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    char: { type: Type.STRING },
                    pinyin: { type: Type.STRING },
                    word: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['char', 'pinyin', 'word', 'note'],
                },
              },
              parentQuestions: {
                type: Type.ARRAY,
                description: '2个睡前亲子聊一聊互动问题',
                items: { type: Type.STRING },
              },
              illustrationPrompt: {
                type: Type.STRING,
                description:
                  'English prompt describing a gentle children picture-book watercolor illustration for the story, no text or letters',
              },
            },
            required: ['title', 'sentences', 'vocabulary', 'parentQuestions', 'illustrationPrompt'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: '语言模型未返回有效内容，请稍后重试。' });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: '短文结构解析失败，请点击重试重新生成。' });
        return;
      }

      res.json({ story: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: '当前 API Key 配额不足或请求过于频繁，请稍后重试或在 Settings > Secrets 检查配额。',
        });
        return;
      }
      if (
        message.includes('403') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID')
      ) {
        res.status(403).json({
          error: 'Gemini API Key 无效或无权限，请检查 Settings > Secrets 中的 API Key 设置。',
        });
        return;
      }
      res.status(500).json({ error: `短文生成失败：${message}` });
    }
  });

  // AI Bedtime Story Picture-Book Illustration endpoint (uses gemini-3.1-flash-lite-image + disk cache)
  app.post('/api/stories/illustrate', async (req, res) => {
    const body = req.body as {
      title?: unknown;
      illustrationPrompt?: unknown;
      storyExcerpt?: unknown;
      cacheKey?: unknown;
      force?: unknown;
    };

    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const scenePrompt =
      typeof body?.illustrationPrompt === 'string' ? body.illustrationPrompt.trim() : '';
    const storyExcerpt = typeof body?.storyExcerpt === 'string' ? body.storyExcerpt.trim() : '';
    const cacheKey = sanitizeIllustrationCacheKey(body?.cacheKey);
    const force = body?.force === true;

    if (!title && !scenePrompt) {
      res.status(400).json({ error: '缺少短文标题或插图画面描述。' });
      return;
    }

    if (cacheKey && !force) {
      const existingUrl = getSavedIllustrationUrl(cacheKey);
      if (existingUrl) {
        res.json({ imageUrl: existingUrl, cached: true });
        return;
      }
    }

    const ai = await createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: '未检测到有效的 Gemini API Key，请在 AI Studio 的 Settings > Secrets 面板配置支持图像生成的 API Key。',
      });
      return;
    }

    const fullPrompt = [
      `Warm hand-painted Chinese children's bedtime picture-book illustration in soft watercolor and gouache style.`,
      scenePrompt
        ? `Scene description: ${scenePrompt}.`
        : `Story theme: "${title}". Context: ${storyExcerpt.slice(0, 120)}.`,
      `Gentle storybook lighting, rounded endearing characters, soft paper texture, clean bright margins suitable for A4 color and grayscale printing, calm cozy bedtime mood. STRICTLY NO text, NO Chinese characters, NO English letters, NO captions, NO watermarks.`,
    ].join(' ');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: fullPrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: '16:9',
          },
        },
      });

      let rawBase64: string | null = null;
      let mime = 'image/png';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          mime = part.inlineData.mimeType ?? 'image/png';
          rawBase64 = part.inlineData.data;
          break;
        }
      }

      if (!rawBase64) {
        res.status(502).json({ error: '图像模型未返回绘本插图数据，请稍后重试。' });
        return;
      }

      const imageUrl = cacheKey
        ? saveIllustrationToDisk(cacheKey, rawBase64, mime)
        : `data:${mime};base64,${rawBase64}`;

      res.json({ imageUrl, cached: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: '当前 API Key 图像配额不足，请在 Settings > Secrets 中确认已选择计费配额充足的 API Key。',
        });
        return;
      }
      if (
        message.includes('403') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID')
      ) {
        res.status(403).json({
          error: 'Gemini API Key 权限无效，请检查 Settings > Secrets 中的 API Key 设置。',
        });
        return;
      }
      res.status(500).json({ error: `绘本插图生成失败：${message}` });
    }
  });

  // Server-side HEIC/HEIF & large-photo normalization endpoint (fallback when browser cannot decode HEIC)
  app.post(
    '/api/photos/normalize',
    express.raw({ type: '*/*', limit: '20mb' }),
    async (req, res) => {
      const rawBody = req.body;
      if (!Buffer.isBuffer(rawBody) || rawBody.length < 32) {
        res.status(400).json({ error: '未收到有效的图片文件数据。' });
        return;
      }

      const rawNameHeader = req.headers['x-file-name'];
      const fileName =
        typeof rawNameHeader === 'string'
          ? decodeURIComponent(rawNameHeader)
          : 'photo.heic';
      const rawMimeHeader = req.headers['x-file-mime'];
      const reportedMime =
        typeof rawMimeHeader === 'string' ? rawMimeHeader : req.headers['content-type'] || '';
      const inferredMime = inferImageMimeType(fileName, reportedMime);

      const converted = await convertImageBufferToCompactJpeg(rawBody, inferredMime, fileName);
      if (!converted) {
        res.status(422).json({
          error: '服务器暂无法解码此图片格式，建议在手机相册中截图或另存为 JPG/PNG 后重新上传。',
        });
        return;
      }

      res.json({
        mimeType: converted.mimeType,
        base64Data: converted.base64Data,
        dataUrl: `data:${converted.mimeType};base64,${converted.base64Data}`,
      });
    }
  );

  // AI Photo Recognition endpoint for printed character / radical sheets (uses gemini-4-hydrogen multimodal JSON)
  app.post(
    '/api/recognize-marked-sheet',
    express.json({ limit: '20mb' }),
    async (req, res) => {
      const validated = validateRecognizeRequestPayload(req.body);
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const ai = await createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            '未检测到有效的 Gemini API Key，请在 AI Studio 的 Settings > Secrets 面板配置 API Key 后再使用拍照识图功能。',
        });
        return;
      }

      let { mimeType, base64Data } = validated;
      const { markRule, sheetHint, referenceChars, referenceRadicals } = validated;

      // Always normalize raw HEIC/HEIF or oversized (>1.2MB) uploads into a compact <=1600px JPEG
      // so Gemini Vision responds quickly and never drops large proxy connections.
      const rawImageBuffer = Buffer.from(base64Data, 'base64');
      const detectedByteMime = detectImageFormatFromBytes(rawImageBuffer);
      const isRawHeif =
        mimeType === 'image/heic' ||
        mimeType === 'image/heif' ||
        detectedByteMime === 'image/heic' ||
        detectedByteMime === 'image/heif' ||
        detectedByteMime === 'image/avif';
      const needsServerNormalize = isRawHeif || rawImageBuffer.length > 1.2 * 1024 * 1024;

      if (needsServerNormalize) {
        const converted = await convertImageBufferToCompactJpeg(rawImageBuffer, mimeType);
        if (converted) {
          mimeType = converted.mimeType;
          base64Data = converted.base64Data;
        } else if (isRawHeif) {
          res.status(422).json({
            error:
              '该 HEIC 照片暂无法解码，请在手机相册中截图或将相机格式设为“兼容性最佳(JPG)”后重新上传。',
          });
          return;
        }
      } else if (
        detectedByteMime === 'image/jpeg' ||
        detectedByteMime === 'image/png' ||
        detectedByteMime === 'image/webp'
      ) {
        mimeType = detectedByteMime;
      }

      const ruleInstruction =
        markRule === 'marked-as-known'
          ? '规则：纸面上被打勾(✓/√)、画圈(○)、涂色、涂满星星/印章、贴贴纸、画五角星或写着“会/认得”的汉字或偏旁代表【孩子已认识】；未做标记或打叉(×)的不要放进 knownChars。'
          : markRule === 'marked-as-unknown'
            ? '规则：家长只在纸面上标出【孩子还不认识】的少数生字（如画圈、打叉×、下划线或高亮）。请将所有被标出“不认识”的字放入 markedUnknownChars，其余清晰可见且未标“不认识”的字放入 knownChars。'
            : '规则：请识别照片中所有清晰可见的印刷/手写核心汉字和偏旁，全部视为【孩子已认识】放入 knownChars（以及若为偏旁表则放入 knownRadicals）。忽略页眉说明文字、标题、页码和拼音。';

      const hintInstruction =
        sheetHint === 'radicals-80'
          ? `纸张提示：这是一张《80个常用偏旁》打卡海报或偏旁图卡。参考偏旁清单：${referenceRadicals.join('、')}。`
          : sheetHint.startsWith('group-')
            ? `纸张提示：这是一张《幼升小800高频字》${sheetHint} 的100字打卡表或字帖。参考该组100字清单：${referenceChars.join('')}。若某个被标记的字被贴纸或彩笔半遮挡，请结合行列位置与参考清单准确还原对应汉字。`
            : '纸张提示：可能是《幼升小800高频字》100字打卡海报、日常字表、描红字帖或《80个偏旁》打卡海报，请自动判断版面与分组。';

      const prompt = [
        '你是一位细心、精准的中文识字教研视觉识别助手。请仔细查看家长上传的已打印识字表/打卡海报照片。',
        ruleInstruction,
        hintInstruction,
        '重要要求：',
        '1. 只提取字表网格中的主汉字（单字）或偏旁符号/名称，不要把标题、组名、提示语、组词小字、拼音误当成已认汉字。',
        '2. 如果某个格子的标记非常浅、有反光或你不太确定是否被标记，请放入 uncertainChars 供家长核对，不要胡乱猜测。',
        '3. 如果图片里明显是第1~8组中的某一组，请在 detectedGroupIndex 填入 1~8 的整数，否则填 null。',
        '4. summary 用1句简短温和的中文总结识别情况（例如：“已识别第1组打卡表上打勾的28个汉字，另有2个标记较浅供核对。”）。',
      ].join('\n');

      try {
        const { ThinkingLevel, Type } = await getGenAiModule();
        const response = await runWithTransientRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    inlineData: {
                      mimeType,
                      data: base64Data,
                    },
                  },
                  { text: prompt },
                ],
              },
            ],
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  detectedSheetType: {
                    type: Type.STRING,
                    description: 'One of daily-800, radicals-80, mixed, or other',
                  },
                  detectedGroupIndex: {
                    type: Type.INTEGER,
                    nullable: true,
                  },
                  knownChars: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Single Chinese characters recognized as known by the child',
                  },
                  markedUnknownChars: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Single Chinese characters explicitly marked as unknown (for marked-as-unknown mode)',
                  },
                  uncertainChars: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Single Chinese characters with faint/ambiguous marks for parent review',
                  },
                  knownRadicals: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Recognized radical symbols or names (e.g. 氵 or 三点水)',
                  },
                  summary: {
                    type: Type.STRING,
                    description: 'One short friendly Chinese summary sentence',
                  },
                },
                required: ['detectedSheetType', 'knownChars', 'uncertainChars', 'knownRadicals', 'summary'],
              },
            },
          })
        );

        const rawText = response.text?.trim();
        if (!rawText) {
          res.status(502).json({ error: 'AI 识图未返回有效内容，请确保照片光线充足并重试。' });
          return;
        }

        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        res.json({ result: parsed });
      } catch (err: unknown) {
        const info = formatErrorWithCause(err);
        console.error('[recognize-marked-sheet] Gemini error:', info.message);
        if (info.message.includes('429') || info.message.includes('RESOURCE_EXHAUSTED')) {
          res.status(429).json({
            error: '当前 API 配额不足或请求过于频繁，请稍后再试。',
          });
          return;
        }
        if (
          info.message.includes('403') ||
          info.message.includes('PERMISSION_DENIED') ||
          info.message.includes('API_KEY_INVALID')
        ) {
          res.status(403).json({
            error: 'Gemini API Key 权限无效，请检查 Settings > Secrets 中的设置。',
          });
          return;
        }
        if (info.isTransientNetwork) {
          res.status(502).json({
            error: `AI 服务网络连接不稳定，自动重试后仍失败（${info.causeCode || '网络中断'}），请稍等 3 秒后再点一次开始识别。`,
          });
          return;
        }
        res.status(500).json({ error: `图片识别失败：${info.message}` });
      }
    }
  );

  // Return structured JSON if any API route exceeds body size limits
  app.use(
    (
      err: { status?: number; type?: string; message?: string },
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (req.path.startsWith('/api/') && (err?.status === 413 || err?.type === 'entity.too.large')) {
        res.status(413).json({
          error: '单张照片体积过大，请等待转换压缩完成或选择体积更小的照片后重试。',
        });
        return;
      }
      next(err);
    }
  );

  let viteServer: import('vite').ViteDevServer | null = null;
  let scheduleViteWarmup: (() => void) | null = null;
  let cancelViteWarmup: (() => void) | null = null;
  const distDir = path.resolve(__dirname, 'dist');
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' &&
      process.env.npm_lifecycle_event !== 'dev' &&
      fs.existsSync(path.join(distDir, 'index.html')));

  if (isProduction) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    // Vite 8 injects /@vite/client even when hmr:false & ws:false, which tries to open
    // a WebSocket to port 24678 and throws an unhandled rejection ("WebSocket closed without opened.").
    // Serve a clean no-WS client shim that preserves CSS injection & HMR API surface with zero WS errors.
    const NO_HMR_VITE_CLIENT_JS = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay extends HTMLElement {
  constructor() { super(); }
  close() { this.remove(); }
}
`;

    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(NO_HMR_VITE_CLIENT_JS);
    });

    let viteReadyPromise: Promise<import('vite').ViteDevServer> | null = null;
    const ensureViteServer = (): Promise<import('vite').ViteDevServer> => {
      if (viteServer) return Promise.resolve(viteServer);
      if (!viteReadyPromise) {
        viteReadyPromise = import('vite')
          .then(async ({ createServer: createViteServer }) => {
            const vite = await createViteServer({
              server: {
                middlewareMode: true,
                hmr: false,
                ws: false,
                watch: null,
              },
              appType: 'spa',
            });
            viteServer = vite;
            return vite;
          })
          .catch((err) => {
            viteReadyPromise = null;
            throw err;
          });
      }
      return viteReadyPromise;
    };

    app.head('/', (_req, res) => {
      res.status(200).end();
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await ensureViteServer();
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });

    let warmupTimer: ReturnType<typeof setTimeout> | null = null;
    scheduleViteWarmup = () => {
      if (warmupTimer) clearTimeout(warmupTimer);
      warmupTimer = setTimeout(() => {
        warmupTimer = null;
        void ensureViteServer().catch((err) => {
          console.error('Vite background warmup failed (will retry on request):', err);
        });
      }, 150);
      warmupTimer.unref();
    };
    cancelViteWarmup = () => {
      if (warmupTimer) {
        clearTimeout(warmupTimer);
        warmupTimer = null;
      }
    };
  }

  const { port, host } = resolveBindOptions(isProduction);
  const httpServer = http.createServer(app);
  let bindRetries = 0;
  const maxBindRetries = 25;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let isShuttingDown = false;

  const listenOnPort = () => {
    if (isShuttingDown) return;
    httpServer.listen(port, host, () => {
      bindRetries = 0;
      console.log(`Server running at http://localhost:${port}`);
      scheduleViteWarmup?.();
    });
  };

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && bindRetries < maxBindRetries && !isShuttingDown) {
      bindRetries += 1;
      console.warn(
        `Port ${port} is still releasing (attempt ${bindRetries}/${maxBindRetries}), retrying in 300ms...`
      );
      retryTimer = setTimeout(listenOnPort, 300);
      return;
    }
    console.error(`HTTP server error on ${host}:${port}:`, err);
    process.exit(1);
  });

  listenOnPort();

  const shutdown = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    cancelViteWarmup?.();
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    const forceTimer = setTimeout(() => process.exit(0), 300);
    forceTimer.unref();
    httpServer.closeIdleConnections?.();
    httpServer.closeAllConnections?.();
    httpServer.close(() => {
      if (viteServer) {
        viteServer.close().finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
  process.once('SIGHUP', shutdown);
}

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
