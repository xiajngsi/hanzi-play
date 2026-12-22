import type { HandLandmarker as HandLandmarkerType } from '@mediapipe/tasks-vision';
import type { HandLandmarkPoint } from '../utils/handGestureEngine';

export type CameraTrackerStatus =
  | 'off'
  | 'loading'
  | 'active'
  | 'denied'
  | 'not-found'
  | 'error';

export interface HandTrackerSession {
  stop: () => void;
  getLatestHands: () => HandLandmarkPoint[][];
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

let cachedLandmarkerPromise: Promise<HandLandmarkerType> | null = null;

async function getOrCreateHandLandmarker(): Promise<HandLandmarkerType> {
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = (async () => {
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
      try {
        return await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: HAND_MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch {
        // Fallback to CPU delegate when GPU delegate is unavailable
        return await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: HAND_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      }
    })();
    cachedLandmarkerPromise.catch(() => {
      cachedLandmarkerPromise = null;
    });
  }
  return cachedLandmarkerPromise;
}

function drawHandSkeletonOverlay(
  canvas: HTMLCanvasElement | null,
  hands: HandLandmarkPoint[][]
): void {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  hands.forEach((landmarks, handIdx) => {
    const strokeColor = handIdx === 0 ? '#F59E0B' : '#14B8A6';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';

    for (const [a, b] of HAND_CONNECTIONS) {
      const pa = landmarks[a];
      const pb = landmarks[b];
      if (!pa || !pb) continue;
      // Mirrored X to match flipped preview video
      ctx.beginPath();
      ctx.moveTo((1 - pa.x) * w, pa.y * h);
      ctx.lineTo((1 - pb.x) * w, pb.y * h);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const p = landmarks[i];
      const isPinchTip = i === 4 || i === 8;
      ctx.fillStyle = isPinchTip ? '#FFFBEB' : strokeColor;
      ctx.beginPath();
      ctx.arc((1 - p.x) * w, p.y * h, isPinchTip ? 4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export async function startHandTrackingSession(options: {
  videoEl: HTMLVideoElement;
  overlayCanvas: HTMLCanvasElement | null;
  onStatus: (status: CameraTrackerStatus, message?: string) => void;
  onHands: (hands: HandLandmarkPoint[][], timestampMs: number) => void;
}): Promise<HandTrackerSession | null> {
  const { videoEl, overlayCanvas, onStatus, onHands } = options;

  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    onStatus('not-found', '当前浏览器不支持摄像头，已自动切换鼠标 / 触屏操控');
    return null;
  }

  onStatus('loading', '正在启动摄像头与手势识别引擎…');

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      onStatus('denied', '摄像头权限未开启，已自动使用鼠标 / 触屏畅玩');
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      onStatus('not-found', '未检测到可用摄像头，已自动使用鼠标 / 触屏畅玩');
    } else {
      onStatus('error', '摄像头暂不可用，已自动切换为鼠标 / 触屏操控');
    }
    return null;
  }

  let landmarker: HandLandmarkerType;
  try {
    landmarker = await getOrCreateHandLandmarker();
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    onStatus('error', '手势模型加载失败，已自动使用鼠标 / 触屏操控');
    return null;
  }

  videoEl.srcObject = stream;
  videoEl.playsInline = true;
  videoEl.muted = true;
  try {
    await videoEl.play();
  } catch {
    // ignore autoplay quirks once stream is bound
  }

  let stopped = false;
  let rafId = 0;
  let lastVideoTime = -1;
  let lastDetectMs = 0;
  let latestHands: HandLandmarkPoint[][] = [];

  onStatus('active', '体感已就绪：单手移动旋转 · 捏合摘星 · 双手开合缩放');

  const loop = () => {
    if (stopped) return;
    const now = performance.now();
    // Run hand inference up to ~24 Hz to keep 3D rendering silky smooth
    if (
      videoEl.readyState >= 2 &&
      videoEl.currentTime !== lastVideoTime &&
      now - lastDetectMs >= 40
    ) {
      lastVideoTime = videoEl.currentTime;
      lastDetectMs = now;
      try {
        const result = landmarker.detectForVideo(videoEl, now);
        latestHands = (result.landmarks ?? []).map((hand) =>
          hand.map((lm) => ({ x: lm.x, y: lm.y, z: lm.z }))
        );
        drawHandSkeletonOverlay(overlayCanvas, latestHands);
        onHands(latestHands, now);
      } catch {
        // Skip single-frame inference hiccups cleanly
      }
    }
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return {
    getLatestHands: () => latestHands,
    stop: () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((track) => track.stop());
      videoEl.srcObject = null;
      drawHandSkeletonOverlay(overlayCanvas, []);
    },
  };
}
