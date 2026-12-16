import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  ChevronDown,
  ChevronUp,
  Compass,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LearningProgress } from '../types/literacy';
import {
  buildCosmicSession,
  createInitialCosmicGameState,
  escalateHintTier,
  evaluatePlanetSelection,
  getActiveTargetPlanetIds,
  getCosmicModeMeta,
  type CosmicGameMode,
  type CosmicGameState,
  type CosmicPlanetNode,
} from '../utils/cosmicGameEngine';
import {
  createHandGestureDecoderState,
  decodeHandGestures,
  type HandGestureDecoderState,
  type HandGestureOutput,
} from '../utils/handGestureEngine';
import {
  playConstellationLinkChime,
  playGalaxyVictoryFanfare,
  playGentleRetryBoop,
  playNebulaAbsorbChime,
  playStarCollectChime,
  playStarHoverChime,
  setCosmicAudioMuted,
  unlockCosmicAudio,
} from '../services/cosmicAudio';
import { speakChinese, stopSpeaking } from '../services/speechService';
import {
  startHandTrackingSession,
  type CameraTrackerStatus,
  type HandTrackerSession,
} from '../services/handTrackerService';
import {
  CosmicGalaxyStage,
  type CosmicStageEffectTrigger,
} from './CosmicGalaxyStage';

interface CosmicLiteracyGameProps {
  progress: LearningProgress;
  onExit: () => void;
  onCompleteSession: (cleanChars: string[], struggledChars: string[]) => void;
}

type ShellPhase = 'title' | 'playing' | 'paused' | 'gameover';

const MODES: CosmicGameMode[] = ['voice-hunt', 'word-link', 'radical-nebula'];

const StarSocketSvg: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5 shrink-0"
    aria-hidden="true"
  >
    <path
      d="M12 2.4l2.85 5.77 6.37.93-4.61 4.49 1.09 6.34L12 16.93l-5.7 3 1.09-6.34-4.61-4.49 6.37-.93L12 2.4z"
      fill={filled ? '#FBBF24' : 'rgba(255, 255, 255, 0.08)'}
      stroke={filled ? '#FEF3C7' : 'rgba(251, 191, 36, 0.45)'}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const CosmicLiteracyGame: React.FC<CosmicLiteracyGameProps> = ({
  progress,
  onExit,
  onCompleteSession,
}) => {
  const [selectedMode, setSelectedMode] = useState<CosmicGameMode>('voice-hunt');
  const [sessionSeed, setSessionSeed] = useState<number>(0);

  // Determine initial phase (supports ?autostart=1)
  const [phase, setPhase] = useState<ShellPhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  // Build deterministic 3D session synced with current LearningProgress
  const [session, setSession] = useState(() =>
    buildCosmicSession('voice-hunt', progress, 0)
  );
  const [gameState, setGameState] = useState<CosmicGameState>(() =>
    createInitialCosmicGameState(session)
  );

  // Audio, HUD, dock & feedback state
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [resetViewSignal, setResetViewSignal] = useState(0);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<CosmicPlanetNode | null>(null);
  const [spotlightPlanetId, setSpotlightPlanetId] = useState<string | null>(null);
  const [effectTrigger, setEffectTrigger] = useState<CosmicStageEffectTrigger | null>(null);
  const [syncedNotice, setSyncedNotice] = useState(false);

  // Camera & Hand Gesture Tracking state
  const [cameraStatus, setCameraStatus] = useState<CameraTrackerStatus>('off');
  const [cameraMessage, setCameraMessage] = useState<string>(
    '鼠标拖拽旋转 · 滚轮缩放 · 点击摘星（可开启摄像头体感手势）'
  );
  const [gestureHud, setGestureHud] = useState<{
    statusLabel: string;
    cursorPct: { x: number; y: number } | null;
    pinchProgress: number;
    mode: HandGestureOutput['mode'];
  }>({
    statusLabel: '等待手势',
    cursorPct: null,
    pinchProgress: 0,
    mode: 'idle',
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackerRef = useRef<HandTrackerSession | null>(null);
  const decoderStateRef = useRef<HandGestureDecoderState>(createHandGestureDecoderState());
  const gestureOutputRef = useRef<HandGestureOutput | null>(null);
  const lastGestureHudPushRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(performance.now());
  const victorySettledRef = useRef<boolean>(false);
  const effectSeqRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const gameStateRef = useRef<CosmicGameState>(gameState);
  gameStateRef.current = gameState;

  const currentRound = gameState.session.rounds[gameState.roundIndex];
  const totalStarsTarget = useMemo(() => {
    if (session.mode === 'radical-nebula') {
      return session.rounds[0]?.targetChars.length ?? 4;
    }
    return session.rounds.length;
  }, [session]);

  const showToast = useCallback((msg: string, ms = 2600) => {
    setFeedbackToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setFeedbackToast(null);
    }, ms);
  }, []);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  // Speak helper respecting mute state
  const speakPrompt = useCallback(
    (text: string) => {
      if (muted || !text) return;
      speakChinese(text, Math.min(progress.speechRate || 0.82, 0.85));
    },
    [muted, progress.speechRate]
  );

  // Stop webcam & speech on unmount
  useEffect(() => {
    return () => {
      trackerRef.current?.stop();
      trackerRef.current = null;
      stopSpeaking();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Start or restart a game session for a given mode
  const launchModeSession = useCallback(
    (mode: CosmicGameMode, nextSeed: number, enterPlaying: boolean) => {
      const nextSession = buildCosmicSession(mode, progress, nextSeed);
      const nextState = createInitialCosmicGameState(nextSession);
      setSelectedMode(mode);
      setSessionSeed(nextSeed);
      setSession(nextSession);
      setGameState(nextState);
      setSpotlightPlanetId(null);
      setSyncedNotice(false);
      victorySettledRef.current = false;
      setResetViewSignal((n) => n + 1);

      if (enterPlaying) {
        unlockCosmicAudio();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        setPhase('playing');
        const firstPrompt = nextSession.rounds[0]?.voicePrompts[0];
        if (firstPrompt) {
          window.setTimeout(() => speakPrompt(firstPrompt), 180);
        }
      }
    },
    [progress, speakPrompt]
  );

  const handleStartFromTitle = useCallback(() => {
    unlockCosmicAudio();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setPhase('playing');
    const firstPrompt = session.rounds[0]?.voicePrompts[0];
    if (firstPrompt) {
      window.setTimeout(() => speakPrompt(firstPrompt), 180);
    }
  }, [session, speakPrompt]);

  // Gentle 12-second auto-hint timer while playing so 5-6yo kids never get stuck
  useEffect(() => {
    if (phase !== 'playing' || gameState.isVictory || gameState.hintTier >= 1) return;
    const timer = window.setTimeout(() => {
      setGameState((prev) => {
        if (prev.isVictory || prev.hintTier >= 1) return prev;
        const escalated = escalateHintTier(prev);
        const r = escalated.session.rounds[escalated.roundIndex];
        if (r) {
          speakPrompt(r.voicePrompts[escalated.hintTier]);
          showToast('小提示：目标生字星已亮起金色光环！', 3000);
        }
        return escalated;
      });
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [phase, gameState.roundIndex, gameState.linkStepIndex, gameState.collectedPlanetIds.length, gameState.hintTier, gameState.isVictory, speakPrompt, showToast]);

  // Trigger manual hint button
  const handleRequestHint = useCallback(() => {
    if (phase !== 'playing' || gameState.isVictory) return;
    unlockCosmicAudio();
    const next = escalateHintTier(gameState);
    const r = next.session.rounds[next.roundIndex];
    const targets = getActiveTargetPlanetIds(next);
    setGameState(next);
    if (next.hintTier >= 2 && targets[0]) {
      setSpotlightPlanetId(targets[0]);
      showToast('星光导航已对准目标字星，快点击或捏合摘下它吧！');
    } else {
      showToast('已点亮星光提示，顺着金色光圈找一找！');
    }
    if (r) {
      speakPrompt(r.voicePrompts[next.hintTier]);
    }
  }, [phase, gameState, speakPrompt, showToast]);

  // Handle planet selection (from either mouse click or hand pinch!)
  const handleSelectPlanet = useCallback(
    (planetId: string) => {
      if (phase !== 'playing') return;
      unlockCosmicAudio();

      const prev = gameStateRef.current;
      const outcome = evaluatePlanetSelection(prev, planetId);
      effectSeqRef.current += 1;
      const seqId = effectSeqRef.current;

      if (outcome.kind === 'already-collected') {
        showToast(outcome.feedbackBanner, 1800);
        return;
      }

      if (outcome.kind === 'wrong') {
        playGentleRetryBoop();
        setGameState(outcome.nextState);
        setEffectTrigger({ id: seqId, kind: 'wrong', planetId });
        if (outcome.spotlightPlanetId) {
          setSpotlightPlanetId(outcome.spotlightPlanetId);
        }
        showToast(outcome.feedbackBanner, 2600);
        speakPrompt(outcome.speechText);
        return;
      }

      // Correct step, round, or victory!
      setGameState(outcome.nextState);
      setSpotlightPlanetId(null);
      showToast(outcome.feedbackBanner, 2600);

      if (outcome.kind === 'victory') {
        playGalaxyVictoryFanfare();
        setEffectTrigger({
          id: seqId,
          kind:
            prev.session.mode === 'radical-nebula' ? 'absorb' : 'victory',
          planetId,
        });
        speakPrompt(outcome.speechText);

        // Settle progress back to App once (cleanly outside any state updater)
        if (!victorySettledRef.current) {
          victorySettledRef.current = true;
          onCompleteSession(
            outcome.nextState.cleanChars,
            outcome.nextState.struggledChars
          );
          setSyncedNotice(true);
        }
        window.setTimeout(() => {
          setPhase('gameover');
        }, 680);
        return;
      }

      if (prev.session.mode === 'radical-nebula') {
        playNebulaAbsorbChime();
        setEffectTrigger({ id: seqId, kind: 'absorb', planetId });
        speakPrompt(outcome.speechText);
      } else if (prev.session.mode === 'word-link') {
        if (outcome.kind === 'correct-round') {
          playConstellationLinkChime();
          setEffectTrigger({ id: seqId, kind: 'link', planetId });
          const nextRound = outcome.nextState.session.rounds[outcome.nextState.roundIndex];
          speakPrompt(outcome.speechText);
          if (nextRound) {
            window.setTimeout(() => speakPrompt(nextRound.voicePrompts[0]), 2400);
          }
        } else {
          playStarCollectChime();
          setEffectTrigger({ id: seqId, kind: 'collect', planetId });
          speakPrompt(outcome.speechText);
        }
      } else {
        playStarCollectChime();
        setEffectTrigger({ id: seqId, kind: 'collect', planetId });
        const nextRound = outcome.nextState.session.rounds[outcome.nextState.roundIndex];
        speakPrompt(outcome.speechText);
        if (nextRound) {
          window.setTimeout(() => speakPrompt(nextRound.voicePrompts[0]), 2300);
        }
      }
    },
    [phase, onCompleteSession, showToast, speakPrompt]
  );

  const handleHoverPlanetChange = useCallback(
    (planet: CosmicPlanetNode | null) => {
      setHoveredPlanet(planet);
      if (planet && phase === 'playing') {
        playStarHoverChime();
      }
    },
    [phase]
  );

  // Toggle webcam hand tracking
  const handleToggleCamera = useCallback(async () => {
    if (cameraStatus === 'active' || cameraStatus === 'loading') {
      trackerRef.current?.stop();
      trackerRef.current = null;
      gestureOutputRef.current = null;
      setCameraStatus('off');
      setCameraMessage('已关闭摄像头，继续用鼠标 / 触屏操控');
      setGestureHud({
        statusLabel: '体感未开启',
        cursorPct: null,
        pinchProgress: 0,
        mode: 'idle',
      });
      return;
    }

    const videoEl = videoRef.current;
    if (!videoEl) return;

    decoderStateRef.current = createHandGestureDecoderState();
    lastFrameTimeRef.current = performance.now();

    const tracker = await startHandTrackingSession({
      videoEl,
      overlayCanvas: overlayCanvasRef.current,
      onStatus: (status, msg) => {
        setCameraStatus(status);
        if (msg) setCameraMessage(msg);
      },
      onHands: (hands, timestampMs) => {
        const dt = (timestampMs - lastFrameTimeRef.current) / 1000;
        lastFrameTimeRef.current = timestampMs;
        const decoded = decodeHandGestures(decoderStateRef.current, hands, dt);
        decoderStateRef.current = decoded.state;
        gestureOutputRef.current = decoded.output;

        // Throttle React reticle HUD updates to ~15Hz for zero lag
        if (timestampMs - lastGestureHudPushRef.current >= 65 || decoded.output.justPinched) {
          lastGestureHudPushRef.current = timestampMs;
          setGestureHud({
            statusLabel: decoded.output.statusLabel,
            cursorPct: decoded.output.cursorScreenPct,
            pinchProgress: decoded.output.pinchProgress,
            mode: decoded.output.mode,
          });
        }
      },
    });

    trackerRef.current = tracker;
  }, [cameraStatus]);

  // Toggle audio mute
  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setCosmicAudioMuted(next);
      if (next) stopSpeaking();
      return next;
    });
  }, []);

  // Keyboard shortcuts: Enter/Space to start on title, Esc/P pause, H hide dock, R reset view, M mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStartFromTitle();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phase === 'playing') {
          e.preventDefault();
          stopSpeaking();
          setPhase('paused');
        } else if (phase === 'paused') {
          e.preventDefault();
          setPhase('playing');
        }
        return;
      }
      if (phase === 'playing') {
        if (e.code === 'KeyH') {
          setDockCollapsed((v) => !v);
        } else if (e.code === 'KeyR') {
          setResetViewSignal((n) => n + 1);
        } else if (e.code === 'KeyM') {
          handleToggleMute();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleStartFromTitle, handleToggleMute]);

  const handleExitGame = useCallback(() => {
    trackerRef.current?.stop();
    trackerRef.current = null;
    stopSpeaking();
    onExit();
  }, [onExit]);

  const reviewSyncCount = useMemo(
    () =>
      session.planets.filter(
        (p) => p.role === 'review-stuck' || p.role === 'review-due'
      ).length,
    [session]
  );

  return (
    <div
      className="fixed inset-0 z-40 bg-[#070D1F] text-slate-100 overflow-hidden select-none"
      data-testid="cosmic-game-shell"
    >
      {/* Isolated WebGL 3D Particle Universe Canvas */}
      <div className="absolute inset-0">
        <CosmicGalaxyStage
          session={session}
          gameState={gameState}
          isTitleMode={phase === 'title'}
          isPaused={phase === 'paused' || phase === 'gameover'}
          spotlightPlanetId={spotlightPlanetId}
          resetViewSignal={resetViewSignal}
          effectTrigger={effectTrigger}
          gestureRef={gestureOutputRef}
          onSelectPlanet={handleSelectPlanet}
          onHoverPlanetChange={handleHoverPlanetChange}
        />
      </div>

      {/* Hidden video element kept mounted so MediaPipe stream binds cleanly */}
      <video
        ref={videoRef}
        className={
          cameraStatus === 'active'
            ? 'pointer-events-none fixed top-16 right-4 z-20 w-40 h-30 rounded-xl object-cover border border-amber-300/40 shadow-lg -scale-x-100 opacity-85'
            : 'hidden'
        }
        playsInline
        muted
        aria-hidden="true"
      />
      <canvas
        ref={overlayCanvasRef}
        width={320}
        height={240}
        className={
          cameraStatus === 'active'
            ? 'pointer-events-none fixed top-16 right-4 z-20 w-40 h-30 rounded-xl'
            : 'hidden'
        }
        aria-hidden="true"
      />
      {cameraStatus === 'active' && phase === 'playing' && (
        <div
          className="pointer-events-none fixed top-[190px] right-4 z-20 w-40 rounded-lg px-2 py-1 text-center text-[11px] font-semibold text-amber-200 border border-amber-300/30"
          style={{ backgroundColor: 'rgba(8, 16, 38, 0.88)' }}
          data-testid="gesture-radar-label"
        >
          {gestureHud.statusLabel}
        </div>
      )}

      {/* Floating Starlight Hand Reticle (when single hand detected) */}
      {phase === 'playing' && cameraStatus === 'active' && gestureHud.cursorPct && (
        <div
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${gestureHud.cursorPct.x}%`,
            top: `${gestureHud.cursorPct.y}%`,
          }}
          aria-hidden="true"
        >
          <svg width="58" height="58" viewBox="0 0 58 58">
            <circle
              cx="29"
              cy="29"
              r="22"
              fill="none"
              stroke="rgba(45, 212, 191, 0.4)"
              strokeWidth="2.5"
            />
            <circle
              cx="29"
              cy="29"
              r="22"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={138.2}
              strokeDashoffset={138.2 * (1 - gestureHud.pinchProgress)}
              transform="rotate(-90 29 29)"
            />
            <circle cx="29" cy="29" r="5" fill="#FEF3C7" />
          </svg>
        </div>
      )}

      {/* ==================== TITLE SCREEN OVERLAY ==================== */}
      {phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
          {/* Top-left quiet return button */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleExitGame}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-400/30 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-300/60 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: 'rgba(10, 18, 40, 0.86)' }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回字趣启蒙</span>
            </button>

            <div className="text-xs font-medium text-amber-200/90 tabular-nums">
              已同步生字宇宙 · {session.planets.length} 颗字星
              {reviewSyncCount > 0 ? `（含 ${reviewSyncCount} 颗待复习字）` : ''}
            </div>
          </div>

          {/* Center-bottom focal title lockup & mode selector with clean dark-indigo vignette */}
          <div className="mx-auto w-full max-w-3xl flex flex-col items-center text-center gap-4 pt-8 pb-3 px-4 rounded-t-3xl bg-gradient-to-t from-[#050816]/95 via-[#070D1F]/80 to-transparent">
            {/* Custom inline SVG cosmic emblem */}
            <div className="flex flex-col items-center gap-1.5">
              <svg
                viewBox="0 0 360 88"
                className="w-[290px] sm:w-[350px] h-auto drop-shadow-[0_6px_22px_rgba(245,158,11,0.35)]"
                role="img"
                aria-label="星际识字 3D 体感汉字宇宙"
              >
                <defs>
                  <linearGradient id="cosmicGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FEF3C7" />
                    <stop offset="55%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>
                <ellipse
                  cx="180"
                  cy="48"
                  rx="156"
                  ry="22"
                  fill="none"
                  stroke="#2DD4BF"
                  strokeOpacity="0.45"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
                <circle cx="38" cy="40" r="4" fill="#FDE68A" />
                <circle cx="322" cy="54" r="3.5" fill="#5EEAD4" />
                <text
                  x="180"
                  y="56"
                  textAnchor="middle"
                  fill="url(#cosmicGold)"
                  stroke="#091128"
                  strokeWidth="5"
                  paintOrder="stroke fill"
                  fontSize="46"
                  fontWeight="800"
                  fontFamily="Kaiti SC, STKaiti, KaiTi, Noto Sans SC, Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif"
                  letterSpacing="8"
                >
                  星际识字
                </text>
              </svg>
              <p className="text-sm sm:text-base font-medium text-slate-200 max-w-lg">
                在 3D 粒子汉字宇宙里挥手旋转、双手缩放、听语音隔空摘星
              </p>
            </div>

            {/* 3 Kid-Friendly Mode Cards */}
            <div
              className="pointer-events-auto grid grid-cols-1 sm:grid-cols-3 gap-3 w-full"
              role="radiogroup"
              aria-label="选择星际识字玩法"
            >
              {MODES.map((m) => {
                const meta = getCosmicModeMeta(m);
                const active = selectedMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => launchModeSession(m, sessionSeed, false)}
                    className={`rounded-xl border px-3.5 py-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-amber-400 text-white shadow-[0_0_24px_rgba(245,158,11,0.28)]'
                        : 'border-slate-500/35 text-slate-200 hover:border-teal-300/60'
                    }`}
                    style={{
                      backgroundColor: active
                        ? 'rgba(20, 35, 72, 0.94)'
                        : 'rgba(10, 18, 40, 0.86)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-amber-200">
                        {meta.title}
                      </span>
                      <span className="text-[11px] text-teal-300 font-medium">
                        {meta.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {meta.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Primary Start CTA */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStartFromTitle}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] px-7 py-3.5 text-base font-extrabold text-slate-950 shadow-[0_10px_28px_rgba(245,158,11,0.35)] transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>开启星空冒险</span>
              </button>
            </div>

            {/* Flat borderless control hint line */}
            <p className="text-xs text-slate-400 tracking-wide">
              单手挥动旋转 · 双手开合缩放 · 拇指食指捏合摘星 · 无摄像头时直接鼠标拖拽或点击
            </p>
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD OVERLAY ==================== */}
      {phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
          {/* Top Perimeter Row: Left Back+Stars | Center Voice Prompt | Right Mute+Pause */}
          <div className="flex items-start justify-between gap-3">
            {/* Top-Left Cluster */}
            <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleExitGame}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-400/30 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-300/60 hover:text-white whitespace-nowrap cursor-pointer"
                style={{ backgroundColor: 'rgba(10, 18, 40, 0.88)' }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>返回学习</span>
              </button>

              <div
                className="flex items-center gap-2 rounded-lg border border-amber-300/30 px-3 py-1.5"
                style={{ backgroundColor: 'rgba(10, 18, 40, 0.88)' }}
                aria-label={`已收集 ${gameState.starsEarned} 颗星，共 ${totalStarsTarget} 颗`}
              >
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: totalStarsTarget }).map((_, idx) => (
                    <StarSocketSvg key={idx} filled={idx < gameState.starsEarned} />
                  ))}
                </div>
                <span
                  className="text-xs font-bold text-amber-200 tabular-nums whitespace-nowrap"
                  data-testid="cosmic-star-count"
                >
                  {gameState.starsEarned} / {totalStarsTarget}
                </span>
                {gameState.streak >= 2 && (
                  <span className="text-[11px] font-bold text-teal-300 tabular-nums whitespace-nowrap">
                    · 连击 {gameState.streak}
                  </span>
                )}
              </div>
            </div>

            {/* Top-Center Compact Voice Task Banner */}
            {currentRound && (
              <div
                className="pointer-events-auto mx-auto max-w-xl rounded-xl border border-amber-400/40 px-4 py-2 text-center shadow-lg"
                style={{ backgroundColor: 'rgba(10, 18, 42, 0.9)' }}
                data-testid="cosmic-task-banner"
              >
                <div className="flex items-center justify-center gap-2.5">
                  <span className="text-xs font-semibold text-teal-300 whitespace-nowrap">
                    {getCosmicModeMeta(session.mode).title}
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <h2 className="text-base sm:text-lg font-extrabold text-amber-200 tracking-wide">
                    {currentRound.promptTitle}
                  </h2>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      unlockCosmicAudio();
                      speakPrompt(currentRound.voicePrompts[gameState.hintTier]);
                    }}
                    aria-label="再听一遍题目语音"
                    className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 px-2 py-1 text-xs font-semibold text-amber-100 whitespace-nowrap cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>再听一遍</span>
                  </button>
                </div>
                <p className="mt-0.5 text-xs text-slate-300">
                  {currentRound.promptSubtitle}
                </p>
              </div>
            )}

            {/* Top-Right Compact Utility Buttons */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMute();
                }}
                aria-label={muted ? '取消静音 [M]' : '静音 [M]'}
                title={muted ? '取消静音 (M)' : '静音 (M)'}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-400/30 text-slate-200 hover:border-amber-300/60 hover:text-white cursor-pointer"
                style={{ backgroundColor: 'rgba(10, 18, 40, 0.88)' }}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  stopSpeaking();
                  setPhase('paused');
                }}
                aria-label="暂停游戏 [P]"
                title="暂停 (P / Esc)"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-400/30 text-slate-200 hover:border-amber-300/60 hover:text-white cursor-pointer"
                style={{ backgroundColor: 'rgba(10, 18, 40, 0.88)' }}
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Subtle center-bottom feedback toast & hover star preview */}
          <div className="flex flex-col items-center gap-2">
            {feedbackToast && (
              <div
                className="rounded-lg border border-amber-300/50 px-4 py-1.5 text-sm font-bold text-amber-100 shadow-md"
                style={{ backgroundColor: 'rgba(15, 29, 64, 0.94)' }}
                data-testid="cosmic-feedback-toast"
              >
                {feedbackToast}
              </div>
            )}

            {hoveredPlanet && !feedbackToast && (
              <div
                className="rounded-lg border border-teal-300/35 px-3 py-1 text-xs font-medium text-teal-100"
                style={{ backgroundColor: 'rgba(10, 18, 40, 0.86)' }}
              >
                瞄准星辰：{hoveredPlanet.char}（{hoveredPlanet.pinyin}）· 点击或隔空捏合即可摘下
              </div>
            )}

            {/* Collapsible Unified Bottom Control Dock */}
            <div className="pointer-events-auto flex flex-col items-center">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDockCollapsed((v) => !v);
                }}
                className="inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-slate-400/30 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                style={{ backgroundColor: 'rgba(10, 18, 40, 0.9)' }}
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>展开控制栏 (H)</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>收起控制栏 (H)</span>
                  </>
                )}
              </button>

              {!dockCollapsed && (
                <div
                  className="rounded-xl border border-slate-400/30 px-3 py-2 flex flex-wrap items-center justify-center gap-2 max-w-[min(940px,95vw)] shadow-xl"
                  style={{ backgroundColor: 'rgba(10, 18, 40, 0.92)' }}
                  data-testid="cosmic-bottom-dock"
                >
                  {/* Camera Gesture Toggle */}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleToggleCamera();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      cameraStatus === 'active'
                        ? 'bg-teal-500 text-slate-950 hover:bg-teal-400'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                    data-testid="toggle-camera-btn"
                  >
                    {cameraStatus === 'active' ? (
                      <>
                        <CameraOff className="h-3.5 w-3.5" />
                        <span>关闭体感手势</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" />
                        <span>
                          {cameraStatus === 'loading' ? '启动摄像头中…' : '开启体感手势'}
                        </span>
                      </>
                    )}
                  </button>

                  {/* Gentle Hint */}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleRequestHint();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300/40 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/15 whitespace-nowrap cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>给我提示</span>
                  </button>

                  {/* Reset Camera View */}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setResetViewSignal((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-500/40 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-300/60 whitespace-nowrap cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>视角归位</span>
                  </button>

                  <span className="h-4 w-px bg-slate-600/60 hidden sm:inline-block" aria-hidden="true" />

                  {/* Mode Switcher Tabs */}
                  <div className="flex items-center gap-1 rounded-lg bg-slate-900/80 p-0.5 border border-slate-600/40">
                    {MODES.map((m) => {
                      const active = session.mode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            launchModeSession(m, sessionSeed + 1, true);
                          }}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            active
                              ? 'bg-teal-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {getCosmicModeMeta(m).title}
                        </button>
                      );
                    })}
                  </div>

                  {/* Quiet inline control status */}
                  <span
                    className="w-full text-center text-[11px] text-slate-400"
                    data-testid="camera-status-text"
                  >
                    {cameraMessage}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(5, 10, 24, 0.78)' }}
          role="dialog"
          aria-modal="true"
          aria-label="游戏已暂停"
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-amber-300/35 p-6 text-center space-y-4 shadow-2xl"
            style={{ backgroundColor: '#0E1A38' }}
          >
            <h2 className="text-xl font-extrabold text-amber-200">太空漫游暂停中</h2>
            <p className="text-xs text-slate-300">
              当前玩法：{getCosmicModeMeta(session.mode).title} · 已摘星 {gameState.starsEarned} / {totalStarsTarget}
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="w-full rounded-xl bg-[#F59E0B] hover:bg-[#D97706] py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
              >
                继续冒险
              </button>
              <button
                type="button"
                onClick={() => launchModeSession(session.mode, sessionSeed + 1, true)}
                className="w-full rounded-xl border border-slate-500/50 py-2.5 text-sm font-semibold text-slate-100 hover:border-amber-300/60 cursor-pointer"
              >
                换一组生字重新开始
              </button>
              <button
                type="button"
                onClick={() => setPhase('title')}
                className="w-full rounded-xl border border-slate-600/50 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                返回玩法选择
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VICTORY / STAGE CLEAR MODAL ==================== */}
      {phase === 'gameover' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(5, 10, 24, 0.8)' }}
          role="dialog"
          aria-modal="true"
          aria-label="星际识字通关奖励"
          data-testid="cosmic-victory-modal"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-amber-400/50 p-6 text-center space-y-4 shadow-2xl"
            style={{ backgroundColor: '#0E1A38' }}
          >
            <div className="flex justify-center gap-1.5">
              {Array.from({ length: Math.min(5, Math.max(3, totalStarsTarget)) }).map((_, i) => (
                <StarSocketSvg key={i} filled={true} />
              ))}
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-amber-200">
                太棒啦！小宇航员通关成功
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                已完成「{getCosmicModeMeta(session.mode).title}」
                {syncedNotice ? ' · 识字成果已自动同步到学习档案与艾宾浩斯复习表' : ''}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-xl border border-slate-600/50 bg-slate-900/70 py-2.5 px-2">
                <div className="text-xl font-extrabold text-amber-300 tabular-nums">
                  {gameState.starsEarned}
                </div>
                <div className="text-[11px] text-slate-400">收获星辰</div>
              </div>
              <div className="rounded-xl border border-slate-600/50 bg-slate-900/70 py-2.5 px-2">
                <div className="text-xl font-extrabold text-teal-300 tabular-nums">
                  {gameState.maxStreak}
                </div>
                <div className="text-[11px] text-slate-400">最高连击</div>
              </div>
              <div className="rounded-xl border border-slate-600/50 bg-slate-900/70 py-2.5 px-2">
                <div className="text-xl font-extrabold text-white tabular-nums">
                  {gameState.cleanChars.length}
                </div>
                <div className="text-[11px] text-slate-400">巩固汉字</div>
              </div>
            </div>

            {gameState.cleanChars.length > 0 && (
              <div className="text-xs text-slate-300">
                本局认出的生字：
                <span className="font-kai text-base font-bold text-amber-200 tracking-widest ml-1">
                  {gameState.cleanChars.join(' ')}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                data-start="true"
                onClick={() => launchModeSession(session.mode, sessionSeed + 1, true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] px-5 py-2.5 text-sm font-extrabold text-slate-950 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>再来一局新字</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = (MODES.indexOf(session.mode) + 1) % MODES.length;
                  launchModeSession(MODES[nextIdx], sessionSeed + 1, true);
                }}
                className="rounded-xl border border-teal-400/50 px-4 py-2.5 text-sm font-bold text-teal-200 hover:bg-teal-400/15 whitespace-nowrap cursor-pointer"
              >
                换个玩法
              </button>
              <button
                type="button"
                onClick={handleExitGame}
                className="rounded-xl border border-slate-500/50 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
              >
                返回学习总览
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
