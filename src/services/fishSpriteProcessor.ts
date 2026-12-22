import {
  FISH_SPECIES_CATALOG,
  type FishPlateId,
  type FishSpecies,
} from '../utils/oceanFishingEngine';

export const OCEAN_BACKDROP_URL =
  '/src/assets/images/ocean_reef_backdrop_1797427648785.jpg';

const FISH_PLATE_URLS: Record<FishPlateId, string> = {
  reef: '/src/assets/images/fish_plate_reef_1797427652299.jpg',
  pelagic: '/src/assets/images/fish_plate_pelagic_1797427652895.jpg',
  deep: '/src/assets/images/fish_plate_deep_1797427654654.jpg',
  coastal: '/src/assets/images/fish_plate_coastal_1797427654797.jpg',
};

export interface ExtractedFishSprite {
  speciesId: string;
  canvas: HTMLCanvasElement;
  dataUrl: string;
  width: number;
  height: number;
}

const spriteCache = new Map<string, ExtractedFishSprite>();
const plateLoadPromises = new Map<FishPlateId, Promise<void>>();
let backdropImageCache: HTMLImageElement | null = null;
let backdropPromise: Promise<HTMLImageElement | null> | null = null;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

export function loadOceanBackdrop(): Promise<HTMLImageElement | null> {
  if (backdropImageCache) return Promise.resolve(backdropImageCache);
  if (!backdropPromise) {
    backdropPromise = loadImage(OCEAN_BACKDROP_URL)
      .then((img) => {
        backdropImageCache = img;
        return img;
      })
      .catch(() => null);
  }
  return backdropPromise;
}

export function getCachedOceanBackdrop(): HTMLImageElement | null {
  return backdropImageCache;
}

export function getCachedFishSprite(speciesId: string): ExtractedFishSprite | null {
  return spriteCache.get(speciesId) ?? null;
}

/**
 * Checks whether an RGB pixel belongs to the pure-white/near-white natural-history plate background.
 */
function isBackgroundWhite(r: number, g: number, b: number): boolean {
  const minC = Math.min(r, g, b);
  const maxC = Math.max(r, g, b);
  // High luminance and very low chroma saturation => background paper
  return minC >= 224 && maxC - minC <= 26;
}

/**
 * Finds the horizontal row with minimal ink between 38% and 62% of plate height
 * so top & bottom rows separate cleanly without ever clipping dorsal or ventral fins.
 */
function findHorizontalSplit(
  data: Uint8ClampedArray,
  width: number,
  height: number
): number {
  const startY = Math.floor(height * 0.38);
  const endY = Math.floor(height * 0.62);
  let bestY = Math.floor(height * 0.5);
  let bestInk = Number.POSITIVE_INFINITY;

  for (let y = startY; y <= endY; y += 1) {
    let ink = 0;
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x += 2) {
      const i = rowOff + x * 4;
      if (!isBackgroundWhite(data[i], data[i + 1], data[i + 2])) {
        ink += 1;
      }
    }
    // Prefer closer to center when tied (e.g., multiple zero-ink white rows)
    const centerBias = Math.abs(y - height * 0.5) * 0.002;
    const score = ink + centerBias;
    if (score < bestInk) {
      bestInk = score;
      bestY = y;
    }
  }
  return bestY;
}

/**
 * Finds a vertical minimum-ink gutter within [minRatio, maxRatio] of plate width for a given row band.
 */
function findVerticalSplit(
  data: Uint8ClampedArray,
  width: number,
  yStart: number,
  yEnd: number,
  minRatio: number,
  maxRatio: number
): number {
  const startX = Math.floor(width * minRatio);
  const endX = Math.floor(width * maxRatio);
  const idealX = (startX + endX) * 0.5;
  let bestX = Math.floor(idealX);
  let bestScore = Number.POSITIVE_INFINITY;

  for (let x = startX; x <= endX; x += 1) {
    let ink = 0;
    for (let y = yStart; y < yEnd; y += 2) {
      const i = (y * width + x) * 4;
      if (!isBackgroundWhite(data[i], data[i + 1], data[i + 2])) {
        ink += 1;
      }
    }
    const score = ink + Math.abs(x - idealX) * 0.002;
    if (score < bestScore) {
      bestScore = score;
      bestX = x;
    }
  }
  return bestX;
}

/**
 * Extracts one specimen from its cell rectangle:
 * 1) Runs a fast iterative BFS flood-fill starting from all cell perimeter pixels to remove
 *    ONLY exterior connected white paper (preserving interior white stripes on Clownfish, Orca, Lionfish!).
 * 2) Applies 1-pass soft edge feathering on foreground pixels touching transparent background to eliminate white halos.
 * 3) Crops tightly to non-transparent pixels and flips horizontally if nativeFacing === 'left'.
 */
function extractCellSpecimen(
  plateCanvas: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  species: FishSpecies
): ExtractedFishSprite | null {
  const cw = Math.max(1, x1 - x0);
  const ch = Math.max(1, y1 - y0);

  const work = document.createElement('canvas');
  work.width = cw;
  work.height = ch;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(plateCanvas, x0, y0, cw, ch, 0, 0, cw, ch);
  const imgData = ctx.getImageData(0, 0, cw, ch);
  const d = imgData.data;
  const total = cw * ch;

  // 0 = unvisited, 1 = background (transparent)
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (px: number, py: number) => {
    const idx = py * cw + px;
    if (visited[idx]) return;
    const off = idx * 4;
    if (isBackgroundWhite(d[off], d[off + 1], d[off + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cw; x += 1) {
    tryEnqueue(x, 0);
    tryEnqueue(x, ch - 1);
  }
  for (let y = 0; y < ch; y += 1) {
    tryEnqueue(0, y);
    tryEnqueue(cw - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const px = idx % cw;
    const py = (idx - px) / cw;

    if (px > 0) tryEnqueue(px - 1, py);
    if (px + 1 < cw) tryEnqueue(px + 1, py);
    if (py > 0) tryEnqueue(px, py - 1);
    if (py + 1 < ch) tryEnqueue(px, py + 1);
  }

  // Zero out alpha for flood-filled background
  for (let idx = 0; idx < total; idx += 1) {
    if (visited[idx]) {
      d[idx * 4 + 3] = 0;
    }
  }

  // Soft anti-alias fringe pass: smooth near-white boundary pixels directly touching background
  for (let py = 1; py < ch - 1; py += 1) {
    for (let px = 1; px < cw - 1; px += 1) {
      const idx = py * cw + px;
      if (visited[idx]) continue;
      const touchesBg =
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - cw] ||
        visited[idx + cw];
      if (!touchesBg) continue;

      const off = idx * 4;
      const r = d[off];
      const g = d[off + 1];
      const b = d[off + 2];
      const lum = (r + g + b) / 3;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 205 && chroma < 38) {
        const keep = Math.max(0, Math.min(1, (238 - lum) / 40));
        d[off + 3] = Math.round(keep * 255);
      }
    }
  }

  // Find tight non-transparent bounding box
  let minX = cw;
  let minY = ch;
  let maxX = 0;
  let maxY = 0;
  for (let py = 0; py < ch; py += 1) {
    for (let px = 0; px < cw; px += 1) {
      const a = d[(py * cw + px) * 4 + 3];
      if (a > 24) {
        if (px < minX) minX = px;
        if (py < minY) minY = py;
        if (px > maxX) maxX = px;
        if (py > maxY) maxY = py;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  ctx.putImageData(imgData, 0, 0);

  const pad = 4;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(cw - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(ch - cropY, maxY - minY + 1 + pad * 2);

  // Normalize sprite resolution to max 340px wide for snappy 60 FPS rendering & compact memory
  const maxDim = 340;
  const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
  const outW = Math.max(16, Math.round(cropW * scale));
  const outH = Math.max(16, Math.round(cropH * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';

  if (species.nativeFacing === 'left') {
    outCtx.translate(outW, 0);
    outCtx.scale(-1, 1);
  }
  outCtx.drawImage(work, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

  let dataUrl = '';
  try {
    dataUrl = outCanvas.toDataURL('image/png');
  } catch {
    dataUrl = '';
  }

  return {
    speciesId: species.id,
    canvas: outCanvas,
    dataUrl,
    width: outW,
    height: outH,
  };
}

async function processPlate(plateId: FishPlateId): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const img = await loadImage(FISH_PLATE_URLS[plateId]);
    // Downscale plate slightly to ~1152px wide before BFS flood-fill so extraction takes < 35ms per plate
    const maxW = 1152;
    const scale = Math.min(1, maxW / img.naturalWidth);
    const pw = Math.round(img.naturalWidth * scale);
    const ph = Math.round(img.naturalHeight * scale);

    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = pw;
    plateCanvas.height = ph;
    const pCtx = plateCanvas.getContext('2d', { willReadFrequently: true });
    if (!pCtx) return;

    pCtx.drawImage(img, 0, 0, pw, ph);
    const plateData = pCtx.getImageData(0, 0, pw, ph).data;

    const splitY = findHorizontalSplit(plateData, pw, ph);
    const rowBands: Array<[number, number]> = [
      [0, splitY],
      [splitY, ph],
    ];

    const colSplitsByRow = rowBands.map(([y0, y1]) => {
      const x1 = findVerticalSplit(plateData, pw, y0, y1, 0.27, 0.41);
      const x2 = findVerticalSplit(plateData, pw, y0, y1, 0.59, 0.73);
      return [0, x1, x2, pw] as const;
    });

    const plateSpecies = FISH_SPECIES_CATALOG.filter((sp) => sp.plateId === plateId);
    for (const sp of plateSpecies) {
      const [y0, y1] = rowBands[sp.row];
      const cols = colSplitsByRow[sp.row];
      const x0 = cols[sp.col];
      const x1 = cols[sp.col + 1];
      const extracted = extractCellSpecimen(plateCanvas, x0, y0, x1, y1, sp);
      if (extracted) {
        spriteCache.set(sp.id, extracted);
      }
    }
  } catch {
    // Graceful fallback handled by Canvas2D & UI fallback renderer
  }
}

/**
 * Loads & extracts all 24 realistic marine species sprites + sunlit ocean backdrop in parallel.
 * Safe to call repeatedly (deduplicated & cached).
 */
export async function preloadAllOceanAssets(): Promise<Map<string, ExtractedFishSprite>> {
  const plateIds: FishPlateId[] = ['reef', 'pelagic', 'deep', 'coastal'];
  const jobs: Array<Promise<unknown>> = [loadOceanBackdrop()];

  for (const pid of plateIds) {
    if (!plateLoadPromises.has(pid)) {
      plateLoadPromises.set(pid, processPlate(pid));
    }
    jobs.push(plateLoadPromises.get(pid)!);
  }

  await Promise.all(jobs);
  return spriteCache;
}
