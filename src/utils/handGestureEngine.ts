/**
 * Pure MediaPipe 21-point hand landmark gesture decoder tuned for 5-6 year old kids:
 * - Mirrored X coordinate so moving hand left moves cursor left (natural mirror feel).
 * - Exponential Moving Average (EMA) smoothing + deadzone to suppress small child hand tremors.
 * - Full two-hand gestures:
 *   1. Two hands open -> spread/close palm distance zooms galaxy smoothly in/out (pinch locked out).
 *   2. Single hand open movement -> rotates/pans the 3D universe and guides the star reticle.
 *   3. Single hand thumb-index pinch -> hysteresis enter/release + brief dwell charge -> edge-triggered select!
 */

export interface HandLandmarkPoint {
  x: number; // normalized 0..1 in camera image space
  y: number; // normalized 0..1 in camera image space
  z?: number;
}

export type CosmicGestureMode = 'idle' | 'single-nav' | 'pinch' | 'two-hand-zoom';

export interface HandGestureOutput {
  mode: CosmicGestureMode;
  handCount: number;
  /** Mirrored cursor position in normalized device coordinates (-1..1, +Y up) for Three.js raycasting. */
  cursorNdc: { x: number; y: number } | null;
  /** Mirrored cursor position in screen percentage (0..100) for lightweight reticle rendering. */
  cursorScreenPct: { x: number; y: number } | null;
  /** Delta azimuth/elevation rotation (radians-equivalent per update) from hand travel. */
  rotateDelta: { yaw: number; pitch: number };
  /** Delta pan offset from edge-of-frame palm push. */
  panDelta: { x: number; y: number };
  /** Positive = zoom in (spread hands apart), negative = zoom out (bring hands together). */
  zoomDelta: number;
  /** 0..1 visual pinch charge progress around reticle. */
  pinchProgress: number;
  /** True only on the single frame a pinch completes its dwell threshold (edge-triggered). */
  justPinched: boolean;
  /** Human-readable Chinese status label for the gesture radar HUD. */
  statusLabel: string;
}

export interface HandGestureDecoderState {
  smoothCursorX: number;
  smoothCursorY: number;
  hasPrevCursor: boolean;
  prevPalmX: number;
  prevPalmY: number;
  prevTwoHandSpan: number | null;
  isPinchEngaged: boolean;
  pinchHoldSeconds: number;
  pinchFiredForCurrentHold: boolean;
}

export function createHandGestureDecoderState(): HandGestureDecoderState {
  return {
    smoothCursorX: 0.5,
    smoothCursorY: 0.5,
    hasPrevCursor: false,
    prevPalmX: 0.5,
    prevPalmY: 0.5,
    prevTwoHandSpan: null,
    isPinchEngaged: false,
    pinchHoldSeconds: 0,
    pinchFiredForCurrentHold: false,
  };
}

// MediaPipe landmark indices
const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;

function dist2D(a: HandLandmarkPoint, b: HandLandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Computes normalized thumb-index pinch ratio relative to hand palm scale (wrist -> middle MCP),
 * making pinch detection invariant to how close or far the child stands from the camera!
 */
export function computePinchRatio(landmarks: HandLandmarkPoint[]): number {
  if (landmarks.length <= MIDDLE_MCP) return 1;
  const palmScale = Math.max(0.06, dist2D(landmarks[WRIST], landmarks[MIDDLE_MCP]));
  const tipDistance = dist2D(landmarks[THUMB_TIP], landmarks[INDEX_TIP]);
  return tipDistance / palmScale;
}

/**
 * Pure step function: converts raw MediaPipe hand landmarks (0, 1, or 2 hands) + deltaTime
 * into smoothed 3D universe controls and next decoder state.
 */
export function decodeHandGestures(
  prevState: HandGestureDecoderState,
  hands: HandLandmarkPoint[][],
  dtSeconds: number
): { state: HandGestureDecoderState; output: HandGestureOutput } {
  const dt = Math.min(Math.max(dtSeconds, 0.001), 0.1);
  const validHands = hands.filter((h) => h.length > MIDDLE_MCP);

  // Case 0: No hands visible
  if (validHands.length === 0) {
    return {
      state: {
        ...prevState,
        hasPrevCursor: false,
        prevTwoHandSpan: null,
        isPinchEngaged: false,
        pinchHoldSeconds: 0,
        pinchFiredForCurrentHold: false,
      },
      output: {
        mode: 'idle',
        handCount: 0,
        cursorNdc: null,
        cursorScreenPct: null,
        rotateDelta: { yaw: 0, pitch: 0 },
        panDelta: { x: 0, y: 0 },
        zoomDelta: 0,
        pinchProgress: 0,
        justPinched: false,
        statusLabel: '请举起小手对准摄像头',
      },
    };
  }

  // Case 2+: Two hands -> Smooth Zoom (spread/close) + gentle two-hand pan/rotate, pinch locked out
  if (validHands.length >= 2) {
    const p1 = validHands[0][MIDDLE_MCP];
    const p2 = validHands[1][MIDDLE_MCP];
    const currentSpan = dist2D(p1, p2);

    // Midpoint (mirrored X)
    const midX = 1 - (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5;

    let zoomDelta = 0;
    if (prevState.prevTwoHandSpan !== null) {
      const rawDelta = currentSpan - prevState.prevTwoHandSpan;
      // Deadzone suppresses jitter when hands are held steady
      if (Math.abs(rawDelta) > 0.005) {
        zoomDelta = Math.max(-0.45, Math.min(0.45, rawDelta * 3.4));
      }
    }

    const alpha = 0.35;
    const smoothX = prevState.hasPrevCursor
      ? prevState.smoothCursorX + (midX - prevState.smoothCursorX) * alpha
      : midX;
    const smoothY = prevState.hasPrevCursor
      ? prevState.smoothCursorY + (midY - prevState.smoothCursorY) * alpha
      : midY;

    let panX = 0;
    let panY = 0;
    if (prevState.hasPrevCursor) {
      const dx = smoothX - prevState.smoothCursorX;
      const dy = smoothY - prevState.smoothCursorY;
      if (Math.abs(dx) > 0.004) panX = dx * 5.2;
      if (Math.abs(dy) > 0.004) panY = -dy * 4.2;
    }

    return {
      state: {
        smoothCursorX: smoothX,
        smoothCursorY: smoothY,
        hasPrevCursor: true,
        prevPalmX: smoothX,
        prevPalmY: smoothY,
        prevTwoHandSpan: currentSpan,
        isPinchEngaged: false,
        pinchHoldSeconds: 0,
        pinchFiredForCurrentHold: false,
      },
      output: {
        mode: 'two-hand-zoom',
        handCount: 2,
        cursorNdc: null,
        cursorScreenPct: null,
        rotateDelta: { yaw: 0, pitch: 0 },
        panDelta: { x: panX, y: panY },
        zoomDelta,
        pinchProgress: 0,
        justPinched: false,
        statusLabel:
          zoomDelta > 0.01
            ? '双手张开 · 放大星空'
            : zoomDelta < -0.01
              ? '双手合拢 · 缩小星空'
              : '双手缩放就绪 · 张开或合拢',
      },
    };
  }

  // Case 1: Single hand -> Cursor aim + smooth orbit/pan + thumb-index pinch selection
  const hand = validHands[0];
  const palm = hand[MIDDLE_MCP];
  const indexTip = hand[INDEX_TIP];

  // Mirror X for intuitive camera mirror experience; blend index tip + palm for steady aim
  const rawAimX = 1 - (indexTip.x * 0.65 + palm.x * 0.35);
  const rawAimY = indexTip.y * 0.65 + palm.y * 0.35;
  const rawPalmX = 1 - palm.x;
  const rawPalmY = palm.y;

  const emaAlpha = 0.32;
  const smoothX = prevState.hasPrevCursor
    ? prevState.smoothCursorX + (rawAimX - prevState.smoothCursorX) * emaAlpha
    : rawAimX;
  const smoothY = prevState.hasPrevCursor
    ? prevState.smoothCursorY + (rawAimY - prevState.smoothCursorY) * emaAlpha
    : rawAimY;

  const pinchRatio = computePinchRatio(hand);
  // Hysteresis thresholds prevent flicker around the pinch boundary
  const PINCH_ENTER_THRESHOLD = 0.42;
  const PINCH_EXIT_THRESHOLD = 0.56;
  const PINCH_DWELL_SECONDS = 0.16;

  let isPinchEngaged = prevState.isPinchEngaged;
  if (!isPinchEngaged && pinchRatio < PINCH_ENTER_THRESHOLD) {
    isPinchEngaged = true;
  } else if (isPinchEngaged && pinchRatio > PINCH_EXIT_THRESHOLD) {
    isPinchEngaged = false;
  }

  let pinchHoldSeconds = isPinchEngaged ? prevState.pinchHoldSeconds + dt : 0;
  let pinchFired = isPinchEngaged ? prevState.pinchFiredForCurrentHold : false;
  let justPinched = false;

  if (isPinchEngaged && !pinchFired && pinchHoldSeconds >= PINCH_DWELL_SECONDS) {
    justPinched = true;
    pinchFired = true;
  }

  const pinchProgress = isPinchEngaged
    ? Math.min(1, pinchHoldSeconds / PINCH_DWELL_SECONDS)
    : 0;

  // Orbit & pan only when NOT actively pinching (stabilizes aim during pinch!)
  let yaw = 0;
  let pitch = 0;
  let panX = 0;
  let panY = 0;

  if (!isPinchEngaged && prevState.hasPrevCursor) {
    const dx = rawPalmX - prevState.prevPalmX;
    const dy = rawPalmY - prevState.prevPalmY;
    // Deadzone 0.005 suppresses natural finger shake
    if (Math.abs(dx) > 0.005) {
      yaw = Math.max(-0.22, Math.min(0.22, dx * 3.1));
    }
    if (Math.abs(dy) > 0.005) {
      pitch = Math.max(-0.18, Math.min(0.18, dy * 2.2));
    }
    // Gentle edge-of-frame panning when child reaches near left/right edge
    if (smoothX < 0.16) panX = -0.05;
    else if (smoothX > 0.84) panX = 0.05;
    if (smoothY < 0.16) panY = 0.04;
    else if (smoothY > 0.84) panY = -0.04;
  }

  const clampedX = Math.max(0.02, Math.min(0.98, smoothX));
  const clampedY = Math.max(0.02, Math.min(0.98, smoothY));

  return {
    state: {
      smoothCursorX: clampedX,
      smoothCursorY: clampedY,
      hasPrevCursor: true,
      prevPalmX: prevState.hasPrevCursor
        ? prevState.prevPalmX + (rawPalmX - prevState.prevPalmX) * 0.35
        : rawPalmX,
      prevPalmY: prevState.hasPrevCursor
        ? prevState.prevPalmY + (rawPalmY - prevState.prevPalmY) * 0.35
        : rawPalmY,
      prevTwoHandSpan: null,
      isPinchEngaged,
      pinchHoldSeconds,
      pinchFiredForCurrentHold: pinchFired,
    },
    output: {
      mode: isPinchEngaged ? 'pinch' : 'single-nav',
      handCount: 1,
      cursorNdc: {
        x: clampedX * 2 - 1,
        y: -(clampedY * 2 - 1),
      },
      cursorScreenPct: {
        x: clampedX * 100,
        y: clampedY * 100,
      },
      rotateDelta: { yaw, pitch },
      panDelta: { x: panX, y: panY },
      zoomDelta: 0,
      pinchProgress,
      justPinched,
      statusLabel: isPinchEngaged ? '捏合摘星中！' : '单手巡航 · 挥动旋转 / 捏合摘星',
    },
  };
}
