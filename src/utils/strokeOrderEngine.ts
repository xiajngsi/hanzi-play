import type { HanziStrokeData } from '../types/literacy';

export interface StrokeOrderStep {
  stepNumber: number;
  strokeIndex: number;
  name: string;
  isRadicalStroke: boolean;
}

type SegDir = 'R' | 'UR' | 'U' | 'UL' | 'L' | 'DL' | 'D' | 'DR';

interface Segment {
  dx: number;
  dy: number;
  len: number;
  angleDeg: number;
  dir: SegDir;
}

function dist(a: number[], b: number[]): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function pointToSegmentDist(p: number[], a: number[], b: number[]): number {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / lenSq));
  const projX = a[0] + t * vx;
  const projY = a[1] + t * vy;
  return Math.hypot(p[0] - projX, p[1] - projY);
}

/**
 * Ramer-Douglas-Peucker polyline simplification to remove micro-jitter from
 * HanziWriter calligraphy medians while preserving genuine stroke turns/hooks.
 */
function simplifyPolyline(pts: number[][], epsilon: number): number[][] {
  if (pts.length <= 2) return pts;
  let maxDist = -1;
  let maxIdx = 0;
  const first = pts[0];
  const last = pts[pts.length - 1];

  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointToSegmentDist(pts[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyPolyline(pts.slice(0, maxIdx + 1), epsilon);
    const right = simplifyPolyline(pts.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

function angleToDir(angleDeg: number): SegDir {
  // HanziWriter coordinate system: +x is right (0°), +y is up (+90°), -y is down (-90°)
  if (angleDeg >= -20 && angleDeg <= 24) return 'R';
  if (angleDeg > 24 && angleDeg <= 78) return 'UR';
  if (angleDeg > 78 && angleDeg <= 112) return 'U';
  if (angleDeg > 112 && angleDeg <= 165) return 'UL';
  if (angleDeg > 165 || angleDeg < -165) return 'L';
  if (angleDeg >= -165 && angleDeg < -112) return 'DL';
  if (angleDeg >= -112 && angleDeg <= -68) return 'D';
  return 'DR'; // -68..-20
}

function buildSegment(a: number[], b: number[]): Segment {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { dx, dy, len, angleDeg, dir: angleToDir(angleDeg) };
}

function angleDiffDeg(a: number, b: number): number {
  let diff = Math.abs(a - b);
  if (diff > 180) diff = 360 - diff;
  return diff;
}

/**
 * Merges consecutive segments that flow in almost the same direction (< 34° bend)
 * and trims tiny calligraphy entry artifacts at the very start of a stroke.
 */
function extractMajorSegments(median: number[][]): Segment[] {
  if (!Array.isArray(median) || median.length < 2) return [];

  // Trim tiny calligraphy brush-press lead-in jitter at stroke start (e.g. top serif on 竖/竖钩)
  let pts = median;
  const rawTotalLen = median.reduce(
    (sum, p, i) => (i === 0 ? 0 : sum + dist(median[i - 1], p)),
    0
  );
  if (pts.length >= 4 && rawTotalLen > 240) {
    // Drop up to 2 tiny initial press-in steps if cumulative distance < 95 and direction shifts sharply
    while (pts.length >= 4 && dist(median[0], pts[1]) < 95) {
      const seg0 = buildSegment(pts[0], pts[1]);
      const seg1 = buildSegment(pts[1], pts[2]);
      if (angleDiffDeg(seg0.angleDeg, seg1.angleDeg) > 32) {
        pts = pts.slice(1);
      } else {
        break;
      }
    }
  }

  const simplified = simplifyPolyline(pts, 24);
  const rawSegs: Segment[] = [];
  for (let i = 0; i < simplified.length - 1; i++) {
    const seg = buildSegment(simplified[i], simplified[i + 1]);
    if (seg.len >= 22) {
      rawSegs.push(seg);
    }
  }
  if (rawSegs.length === 0) {
    const fallback = buildSegment(pts[0], pts[pts.length - 1]);
    return fallback.len > 0 ? [fallback] : [];
  }

  // Merge adjacent segments with small angular difference
  const merged: Segment[] = [rawSegs[0]];
  for (let i = 1; i < rawSegs.length; i++) {
    const prev = merged[merged.length - 1];
    const cur = rawSegs[i];
    if (angleDiffDeg(prev.angleDeg, cur.angleDeg) < 30) {
      const dx = prev.dx + cur.dx;
      const dy = prev.dy + cur.dy;
      const len = Math.hypot(dx, dy);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      merged[merged.length - 1] = { dx, dy, len, angleDeg, dir: angleToDir(angleDeg) };
    } else {
      merged.push(cur);
    }
  }

  // Drop tiny calligraphy top-serif press-in segment (e.g. 水 #1 DR press before long D vertical)
  if (
    merged.length >= 2 &&
    merged[0].len < 105 &&
    merged[1].len > merged[0].len * 2.2 &&
    merged[1].dir === 'D' &&
    (merged[0].dir === 'DR' || merged[0].dir === 'DL' || merged[0].dir === 'R')
  ) {
    merged.shift();
  }

  return merged;
}

/**
 * Classifies a HanziWriter stroke median polyline into its standard Chinese
 * elementary-school stroke name (横、竖、撇、捺、点、提、横折、横折钩、竖弯钩等).
 */
export function classifyStrokeName(median: number[][]): string {
  if (!Array.isArray(median) || median.length < 2) return '笔画';

  const start = median[0];
  const end = median[median.length - 1];
  const totalDx = end[0] - start[0];
  const totalDy = end[1] - start[1];
  const chordLen = Math.hypot(totalDx, totalDy);
  const pathLen = median.reduce(
    (sum, p, i) => (i === 0 ? 0 : sum + dist(median[i - 1], p)),
    0
  );
  const overallAngle = (Math.atan2(totalDy, totalDx) * 180) / Math.PI;

  const segs = extractMajorSegments(median);
  if (segs.length === 0) return '点';

  // Single-segment strokes (no major turning corner)
  if (segs.length === 1) {
    const s = segs[0];
    if (s.dir === 'R') {
      if (pathLen < 120 && totalDy < -20) return '点';
      // 平捺 (e.g. 辶 bottom wave in 边/过/这): long rightward sweep that drops significantly downward
      if (totalDx > 300 && totalDy < -55) return '捺';
      return '横';
    }
    if (s.dir === 'UR') {
      return '提';
    }
    if (s.dir === 'DR') {
      if (pathLen < 215 && totalDx < 175) return '点';
      return '捺';
    }
    if (s.dir === 'D') {
      if (pathLen < 115) return '点';
      if (totalDx < -75 && median.length >= 4) {
        const mid = median[Math.floor(median.length / 2)];
        const upperDx = mid[0] - start[0];
        const lowerDx = end[0] - mid[0];
        if (lowerDx < -65 && Math.abs(upperDx) < 55) return '撇';
      }
      return '竖';
    }
    if (s.dir === 'DL' || s.dir === 'L') {
      return '撇';
    }
    if (s.dir === 'U' && totalDx > 35 && totalDy > 80) {
      return '提';
    }
    return '点';
  }

  // Detect tail hook (short final turn flicking UL / U / flat-L — never steeply downward)
  const last = segs[segs.length - 1];
  const hasLeftHook =
    segs.length >= 2 &&
    last.len < 230 &&
    last.dy >= -20 &&
    (last.dir === 'UL' || last.dir === 'L' || (last.dir === 'U' && last.dx < -15));
  const hasUpHook =
    segs.length >= 2 &&
    last.len < 240 &&
    (last.dir === 'U' || (last.dir === 'UR' && last.angleDeg > 55));

  // Smooth flat-to-down-right 捺 / 平捺 (e.g. 辶 bottom stroke: R -> DR -> R)
  if (
    segs.every((s) => s.dir === 'R' || s.dir === 'DR' || s.dir === 'UR') &&
    (segs.some((s) => s.dir === 'DR') || totalDy < -55) &&
    totalDx > 240 &&
    totalDy < -30 &&
    overallAngle > -48 &&
    overallAngle < -3
  ) {
    return '捺';
  }

  // Smooth curve 撇 (e.g. 竖撇 in 月/湖/波 where top is vertical D and bottom sweeps DL)
  if (
    segs.length === 2 &&
    segs[0].dir === 'D' &&
    segs[1].dir === 'DL' &&
    angleDiffDeg(segs[0].angleDeg, segs[1].angleDeg) < 62
  ) {
    return '撇';
  }

  // Smooth curve 提 (e.g. 氵 #3 in 池/波/湖 where brush dips/starts vertically then shoots UR)
  if (
    segs.every((s) => s.dir === 'U' || s.dir === 'UR') &&
    totalDx > 30 &&
    totalDy > 60
  ) {
    return '提';
  }

  const dirs = segs.map((s) => s.dir);
  const d0 = dirs[0];
  const d1 = dirs[1];

  // 2-segment strokes
  if (segs.length === 2) {
    // Starts horizontal (R / UR)
    if (d0 === 'R' || d0 === 'UR') {
      if (d1 === 'DL') {
        // Short downward-left flick = 横钩 (e.g. 皮/波 #4, 买/写); longer sweep = 横撇 (e.g. 水 #2, 又)
        return segs[1].len < 175 ? '横钩' : '横撇';
      }
      if (d1 === 'UL' || d1 === 'L') return '横钩';
      if (d1 === 'D' || d1 === 'DR') {
        // Check if the downward leg actually goes slightly left and is very short -> 横钩
        if (segs[1].dx < -35 && segs[1].len < 165) return '横钩';
        return '横折';
      }
    }

    // Starts vertical (D)
    if (d0 === 'D') {
      if (hasLeftHook) return '竖钩';
      if (d1 === 'UR') return '竖提';
      if (d1 === 'R') {
        return segs[1].angleDeg > 18 && segs[1].len < 260 ? '竖提' : '竖折';
      }
      if (d1 === 'DR') return '竖提';
    }

    // Starts left-falling (DL)
    if (d0 === 'DL') {
      if (d1 === 'R' || d1 === 'UR') return '撇折';
      if (d1 === 'DR') return '撇点';
    }

    // Starts down-right (DR)
    if (d0 === 'DR') {
      if (hasUpHook || d1 === 'UR') {
        return Math.abs(segs[0].dx) > Math.abs(segs[0].dy) * 1.15 ? '卧钩' : '斜钩';
      }
      if (d1 === 'R') return '捺';
    }
  }

  // 3+ segment strokes
  if (segs.length >= 3) {
    // Starts horizontal (R / UR)
    if (d0 === 'R' || d0 === 'UR') {
      // 横折钩: R -> D -> UL/L (e.g. 月 #2, 问 #3, 池 #4, 边 #1, 晴 #10)
      if ((d1 === 'D' || d1 === 'DL' || d1 === 'DR') && segs.length === 3 && hasLeftHook) {
        return '横折钩';
      }
      // Curved 横撇 / 横钩: R/UR followed by genuine leftward sweep (angleDeg < -120), not vertical 口 wall
      const tailSegs = segs.slice(1);
      const tailIsMonotonicLeftDown =
        !hasLeftHook &&
        tailSegs.every(
          (s) =>
            s.dir === 'D' ||
            s.dir === 'DL' ||
            s.dir === 'L' ||
            (s.dir === 'DR' && s.len < 65)
        ) &&
        (last.dir === 'DL' || last.dir === 'L') &&
        last.angleDeg < -120;
      if (tailIsMonotonicLeftDown) {
        const tailLen = tailSegs.reduce((sum, s) => sum + s.len, 0);
        const tailDrop = -tailSegs.reduce((sum, s) => sum + s.dy, 0);
        if (tailLen < 190 && tailDrop < 150) return '横钩';
        return '横撇';
      }
      // 横折提: R -> D -> UR (e.g. 讠 #2)
      if (d1 === 'D' && segs[2].dir === 'UR') {
        return '横折提';
      }
      // 横折弯钩 / 横斜钩: R -> D/DR -> R -> U (e.g. 九, 飞, 几)
      if (
        (d1 === 'D' || d1 === 'DR') &&
        dirs.slice(2).includes('R') &&
        (hasUpHook || dirs[dirs.length - 1] === 'UR')
      ) {
        return '横折弯钩';
      }
      // 横折折撇 (e.g. 辶 #4 in 边/过/这: R -> left-leaning down -> right-leaning down zig-zag)
      const hasZigZagBend =
        segs[1].dy < -40 &&
        segs[1].dx < -20 &&
        segs[2].dy < -40 &&
        segs[2].dx > 20;
      if (
        hasZigZagBend ||
        ((d1 === 'DL' || d1 === 'D') &&
          (dirs.slice(2).includes('DR') || (d1 === 'DL' && (dirs[2] === 'D' || dirs[2] === 'R'))))
      ) {
        if (hasLeftHook && segs.length >= 4) return '横撇弯钩';
        if (dirs[2] === 'R' && segs.length === 3) return '横折折';
        return '横折折撇';
      }
      // 横折弯: R -> D -> R
      if (d1 === 'D' && dirs[2] === 'R') {
        return hasUpHook ? '横折弯钩' : '横折弯';
      }
      if (hasLeftHook) return '横折钩';
      return '横折';
    }

    // Starts vertical (D)
    if (d0 === 'D') {
      // 竖弯钩: D -> (DR) -> R -> U/UR (e.g. 池 #6, 儿, 见, 也)
      if (
        (dirs.includes('R') || dirs.includes('DR')) &&
        (hasUpHook || dirs[dirs.length - 1] === 'UR')
      ) {
        return '竖弯钩';
      }
      // 竖折折钩: D -> R -> D -> UL (e.g. 马, 鸟, 与)
      if (d1 === 'R' && dirs.slice(2).includes('D')) {
        return '竖折折钩';
      }
      if (hasLeftHook) return '竖钩';
      if (d1 === 'DR' && dirs[2] === 'R') return '竖弯';
      return '竖折';
    }

    // Starts down-left (DL)
    if (d0 === 'DL') {
      if (dirs[1] === 'R' || dirs[1] === 'UR') return '撇折';
      if (dirs[1] === 'DR') return '撇点';
    }

    // Starts down-right (DR)
    if (d0 === 'DR') {
      if (hasUpHook || dirs[dirs.length - 1] === 'UR') {
        return Math.abs(totalDx) > Math.abs(totalDy) ? '卧钩' : '斜钩';
      }
      if (totalDx > 200 && totalDy < -40) return '捺';
    }
  }

  // Final geometric fallback based on overall vector
  if (chordLen < 140) return '点';
  if (overallAngle >= -20 && overallAngle <= 24) return '横';
  if (overallAngle > 24 && overallAngle <= 72) return '提';
  if (overallAngle >= -112 && overallAngle <= -68) return '竖';
  if (overallAngle < -112) return '撇';
  return '捺';
}

/**
 * Builds the full ordered stroke-by-stroke sequence (1..N) for any character
 * from local hanzi-writer-data.
 */
export function buildStrokeOrderSteps(data: HanziStrokeData): StrokeOrderStep[] {
  const strokeCount = data.strokes.length;
  const radSet = new Set<number>(data.radStrokes ?? []);
  const steps: StrokeOrderStep[] = [];

  for (let i = 0; i < strokeCount; i++) {
    const median = data.medians?.[i] ?? [];
    steps.push({
      stepNumber: i + 1,
      strokeIndex: i,
      name: classifyStrokeName(median),
      isRadicalStroke: radSet.has(i),
    });
  }
  return steps;
}

/**
 * Formats a concise human-readable Chinese stroke sequence string, e.g.:
 * "共6画：1点 · 2点 · 3提 · 4横折钩 · 5竖 · 6竖弯钩"
 */
export function formatStrokeOrderText(steps: StrokeOrderStep[]): string {
  if (steps.length === 0) return '';
  const body = steps.map((s) => `${s.stepNumber}${s.name}`).join(' ');
  return `共${steps.length}画：${body}`;
}
