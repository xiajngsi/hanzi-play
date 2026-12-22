import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { LearningProgress } from '../types/literacy';
import {
  buildFishingSession,
  createInitialFishingGameState,
  escalateFishingHint,
  evaluateFishCatch,
  FISH_SPECIES_CATALOG,
  getOceanZoneConfig,
  getRarityLabel,
  loadFishCollectionBook,
  mergeHarvestIntoFishBook,
  OCEAN_ZONES,
  saveFishCollectionBook,
  type FishCollectionBook,
  type FishingGameState,
  type OceanZoneId,
  type SwimmingFishSlot,
} from '../utils/oceanFishingEngine';
import {
  getCachedFishSprite,
  preloadAllOceanAssets,
} from '../services/fishSpriteProcessor';
import {
  playFishCatchSplash,
  playGentleBubbleBoop,
  playHarvestFanfare,
  playSonarHintPing,
  playWaterHoverPlink,
  setOceanAudioMuted,
  unlockOceanAudio,
} from '../services/oceanAudio';
import { speakChinese, stopSpeaking } from '../services/speechService';
import {
  OceanFishingCanvas,
  type OceanCanvasEffectTrigger,
} from './OceanFishingCanvas';

interface OceanFishingGameProps {
  progress: LearningProgress;
  onExit: () => void;
  onSwitchToCosmic?: () => void;
  onCompleteSession: (cleanChars: string[], struggledChars: string[]) => void;
}

type ShellPhase = 'title' | 'playing' | 'paused' | 'gameover';

export const OceanFishingGame: React.FC<OceanFishingGameProps> = ({
  progress,
  onExit,
  onCompleteSession,
}) => {
  const [selectedZone, setSelectedZone] = useState<OceanZoneId>('reef');
  const [prioritizeUnknown, setPrioritizeUnknown] = useState<boolean>(true);
  const [showPinyin, setShowPinyin] = useState<boolean>(false);
  const [sessionSeed, setSessionSeed] = useState<number>(1);
  const [assetsReadyTick, setAssetsReadyTick] = useState<number>(0);

  const [phase, setPhase] = useState<ShellPhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [session, setSession] = useState(() =>
    buildFishingSession('reef', progress, 1, { prioritizeUnknown: true })
  );
  const [gameState, setGameState] = useState<FishingGameState>(() =>
    createInitialFishingGameState(session)
  );
  const [fishBook, setFishBook] = useState<FishCollectionBook>(() =>
    loadFishCollectionBook()
  );
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);
  const [encyclopediaOpen, setEncyclopediaOpen] = useState<boolean>(false);
  const [harvestTab, setHarvestTab] = useState<'harvest' | 'encyclopedia'>('harvest');

  const [muted, setMuted] = useState<boolean>(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [hoveredFish, setHoveredFish] = useState<SwimmingFishSlot | null>(null);
  const [effectTrigger, setEffectTrigger] = useState<OceanCanvasEffectTrigger | null>(null);
  const [syncedNotice, setSyncedNotice] = useState<boolean>(false);
  const [visualCaughtCount, setVisualCaughtCount] = useState<number>(0);

  const gameStateRef = useRef<FishingGameState>(gameState);
  gameStateRef.current = gameState;
  const fishBookRef = useRef<FishCollectionBook>(fishBook);
  fishBookRef.current = fishBook;
  const isCatchTransitionRef = useRef<boolean>(false);
  const victorySettledRef = useRef<boolean>(false);
  const effectSeqRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const waveTimerRef = useRef<number | null>(null);

  const zoneConfig = useMemo(() => getOceanZoneConfig(session.zoneId), [session.zoneId]);
  const currentRound = gameState.session.rounds[gameState.roundIndex];
  const unlockedSpeciesCount = useMemo(() => Object.keys(fishBook).length, [fishBook]);

  // Preload all 24 realistic fish sprites & sunlit coral reef backdrop once
  useEffect(() => {
    let active = true;
    preloadAllOceanAssets().then(() => {
      if (active) setAssetsReadyTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  // Clean up timers & speech on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (waveTimerRef.current) window.clearTimeout(waveTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string, ms = 2600) => {
    setFeedbackToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setFeedbackToast(null);
    }, ms);
  }, []);

  const speakPrompt = useCallback(
    (text: string) => {
      if (muted || !text) return;
      speakChinese(text, Math.min(progress.speechRate || 0.82, 0.86));
    },
    [muted, progress.speechRate]
  );

  // Speak initial prompt when ?autostart=1 boots directly into playing
  const initialAutoSpokenRef = useRef(false);
  useEffect(() => {
    if (phase === 'playing' && !initialAutoSpokenRef.current && currentRound) {
      initialAutoSpokenRef.current = true;
      const t = window.setTimeout(() => speakPrompt(currentRound.voicePrompts[0]), 260);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [phase, currentRound, speakPrompt]);

  const launchSession = useCallback(
    (
      nextZone: OceanZoneId,
      nextSeed: number,
      nextPrioritizeUnknown: boolean,
      enterPlaying: boolean
    ) => {
      if (waveTimerRef.current) {
        window.clearTimeout(waveTimerRef.current);
        waveTimerRef.current = null;
      }
      isCatchTransitionRef.current = false;
      victorySettledRef.current = false;
      initialAutoSpokenRef.current = enterPlaying;

      const nextSession = buildFishingSession(nextZone, progress, nextSeed, {
        prioritizeUnknown: nextPrioritizeUnknown,
      });
      const nextState = createInitialFishingGameState(nextSession);

      setSelectedZone(nextZone);
      setPrioritizeUnknown(nextPrioritizeUnknown);
      setSessionSeed(nextSeed);
      setSession(nextSession);
      setGameState(nextState);
      setVisualCaughtCount(0);
      setNewlyUnlockedIds([]);
      setHarvestTab('harvest');
      setSyncedNotice(false);
      setFeedbackToast(null);
      setEncyclopediaOpen(false);

      if (enterPlaying) {
        unlockOceanAudio();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        setPhase('playing');
        const firstPrompt = nextSession.rounds[0]?.voicePrompts[0];
        if (firstPrompt) {
          window.setTimeout(() => speakPrompt(firstPrompt), 220);
        }
      }
    },
    [progress, speakPrompt]
  );

  const handleStartFromTitle = useCallback(() => {
    launchSession(selectedZone, sessionSeed, prioritizeUnknown, true);
  }, [launchSession, selectedZone, sessionSeed, prioritizeUnknown]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setOceanAudioMuted(next);
      if (next) stopSpeaking();
      return next;
    });
  }, []);

  const handleRequestHint = useCallback(() => {
    if (phase !== 'playing' || gameState.isVictory || isCatchTransitionRef.current) return;
    unlockOceanAudio();
    const next = escalateFishingHint(gameStateRef.current);
    const round = next.session.rounds[next.roundIndex];
    setGameState(next);

    if (round) {
      if (next.hintTier >= 2) {
        playSonarHintPing();
        const target = round.waveFish.find((f) => f.isTarget);
        if (target) {
          effectSeqRef.current += 1;
          setEffectTrigger({
            id: effectSeqRef.current,
            kind: 'sonar',
            fishId: target.fishId,
          });
        }
        showToast(`金色声呐已锁定目标鱼「${round.targetWord.word}」，快点它抓起来！`, 3200);
      } else {
        showToast(`小提示：拼音 ${round.targetWord.pinyin} · ${round.targetWord.clue}`, 3200);
      }
      speakPrompt(round.voicePrompts[next.hintTier]);
    }
  }, [phase, gameState.isVictory, showToast, speakPrompt]);

  // Gentle 13-second auto-hint so 5-6yo kids never get stuck
  useEffect(() => {
    if (phase !== 'playing' || gameState.isVictory || gameState.hintTier >= 1) return;
    const timer = window.setTimeout(() => {
      if (isCatchTransitionRef.current) return;
      setGameState((prev) => {
        if (prev.isVictory || prev.hintTier >= 1) return prev;
        const escalated = escalateFishingHint(prev);
        const r = escalated.session.rounds[escalated.roundIndex];
        if (r) {
          speakPrompt(r.voicePrompts[escalated.hintTier]);
          showToast(`小提示：拼音 ${r.targetWord.pinyin} · ${r.targetWord.clue}`, 3000);
        }
        return escalated;
      });
    }, 13000);
    return () => window.clearTimeout(timer);
  }, [phase, gameState.roundIndex, gameState.hintTier, gameState.isVictory, speakPrompt, showToast]);

  // Handle clicking / tapping a swimming fish on the canvas
  const handleSelectFish = useCallback(
    (fishId: string) => {
      if (phase !== 'playing' || isCatchTransitionRef.current) return;
      unlockOceanAudio();

      const prev = gameStateRef.current;
      const outcome = evaluateFishCatch(prev, fishId);
      effectSeqRef.current += 1;
      const seqId = effectSeqRef.current;

      if (outcome.kind === 'wrong') {
        playGentleBubbleBoop();
        setGameState(outcome.nextState);
        setEffectTrigger({ id: seqId, kind: 'wrong', fishId });
        showToast(outcome.feedbackBanner, 2800);
        speakPrompt(outcome.speechText);
        return;
      }

      // Caught target fish (or final victory catch!) -> play hook & reel animation before swapping wave
      isCatchTransitionRef.current = true;
      setVisualCaughtCount(outcome.nextState.caughtHarvest.length);
      setEffectTrigger({ id: seqId, kind: 'catch', fishId });
      showToast(outcome.feedbackBanner, 2800);

      if (outcome.kind === 'victory') {
        playFishCatchSplash();
        speakPrompt(outcome.speechText);

        // Persist newly caught species into the 24-species encyclopedia & sync 800-char learning progress
        if (!victorySettledRef.current) {
          victorySettledRef.current = true;
          const merged = mergeHarvestIntoFishBook(
            fishBookRef.current,
            outcome.nextState.caughtHarvest
          );
          setFishBook(merged.nextBook);
          setNewlyUnlockedIds(merged.newlyUnlockedIds);
          saveFishCollectionBook(merged.nextBook);

          onCompleteSession(
            outcome.nextState.cleanChars,
            outcome.nextState.struggledChars
          );
          setSyncedNotice(true);
        }

        waveTimerRef.current = window.setTimeout(() => {
          setGameState(outcome.nextState);
          isCatchTransitionRef.current = false;
          playHarvestFanfare();
          setPhase('gameover');
        }, 720);
        return;
      }

      // Intermediate catch -> reel up caught fish, then swim in next wave & announce next 2-char word
      playFishCatchSplash();
      speakPrompt(outcome.speechText);

      waveTimerRef.current = window.setTimeout(() => {
        setGameState(outcome.nextState);
        isCatchTransitionRef.current = false;
        const nextRound = outcome.nextState.session.rounds[outcome.nextState.roundIndex];
        if (nextRound) {
          window.setTimeout(() => {
            speakPrompt(nextRound.voicePrompts[0]);
          }, 1050);
        }
      }, 640);
    },
    [phase, onCompleteSession, showToast, speakPrompt]
  );

  const handleHoverFishChange = useCallback(
    (fish: SwimmingFishSlot | null) => {
      setHoveredFish(fish);
      if (fish && phase === 'playing') {
        playWaterHoverPlink();
      }
    },
    [phase]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title' && !encyclopediaOpen && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStartFromTitle();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (encyclopediaOpen) {
          e.preventDefault();
          setEncyclopediaOpen(false);
          return;
        }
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
        if (e.code === 'KeyM') {
          handleToggleMute();
        } else if (e.code === 'KeyH') {
          handleRequestHint();
        } else if (e.code === 'KeyR' && currentRound) {
          unlockOceanAudio();
          speakPrompt(currentRound.voicePrompts[gameStateRef.current.hintTier]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    encyclopediaOpen,
    handleStartFromTitle,
    handleToggleMute,
    handleRequestHint,
    currentRound,
    speakPrompt,
  ]);

  const handleExitGame = useCallback(() => {
    stopSpeaking();
    onExit();
  }, [onExit]);

  const newlyUnlockedSet = useMemo(() => new Set(newlyUnlockedIds), [newlyUnlockedIds]);

  const renderEncyclopediaGrid = () => (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
      data-testid="ocean-encyclopedia-grid"
    >
      {FISH_SPECIES_CATALOG.map((sp) => {
        const record = fishBook[sp.id];
        const unlocked = Boolean(record);
        const sprite = getCachedFishSprite(sp.id);
        const zoneName = getOceanZoneConfig(sp.zone).title;
        return (
          <div
            key={sp.id}
            className={`rounded-xl border p-3 flex flex-col justify-between transition-colors ${
              unlocked
                ? 'border-sky-300/35 bg-[#0A2542]'
                : 'border-slate-600/35 bg-[#06182C]/80'
            }`}
          >
            <div className="relative h-20 flex items-center justify-center rounded-lg bg-gradient-to-b from-sky-900/50 to-cyan-950/60 overflow-hidden px-2">
              {sprite?.dataUrl ? (
                <img
                  src={sprite.dataUrl}
                  alt={unlocked ? sp.name : '未解锁鱼种'}
                  referrerPolicy="no-referrer"
                  className={`max-h-[68px] max-w-full object-contain transition-all ${
                    unlocked ? '' : 'brightness-0 opacity-35'
                  }`}
                />
              ) : (
                <span className="text-xs text-sky-300/60">{unlocked ? sp.name : '？'}</span>
              )}
              {newlyUnlockedSet.has(sp.id) && (
                <span className="absolute top-1.5 right-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                  新收获
                </span>
              )}
            </div>

            <div className="mt-2">
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-sm font-bold text-white truncate">
                  {unlocked ? sp.name : '？？？'}
                </span>
                <span className="text-[11px] text-cyan-300 whitespace-nowrap">
                  {getRarityLabel(sp.rarity)}
                </span>
              </div>
              {unlocked ? (
                <>
                  <p className="mt-1 text-[11px] text-slate-300 leading-relaxed line-clamp-2">
                    {sp.funFact}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-sky-200/80 tabular-nums">
                    <span>已抓 {record.catchCount} 次</span>
                    <span>最长 {record.bestLengthCm} cm</span>
                  </div>
                </>
              ) : (
                <p className="mt-1 text-[11px] text-slate-400">
                  尚未捕获 · 常出没于{zoneName}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-40 bg-[#041F38] text-slate-100 overflow-hidden select-none"
      data-testid="ocean-fishing-shell"
      data-caught-count={visualCaughtCount}
      data-target-word={currentRound?.targetWord.word ?? ''}
    >
      {/* Isolated 60 FPS Realistic Underwater Aquarium Canvas */}
      <div className="absolute inset-0">
        <OceanFishingCanvas
          waveFish={currentRound?.waveFish ?? []}
          isTitleMode={phase === 'title'}
          isPaused={phase === 'paused' || phase === 'gameover' || encyclopediaOpen}
          speedMultiplier={zoneConfig.speedMultiplier}
          showPinyin={showPinyin}
          hintTier={gameState.hintTier}
          assetsReadyTick={assetsReadyTick}
          effectTrigger={effectTrigger}
          onSelectFish={handleSelectFish}
          onHoverFishChange={handleHoverFishChange}
        />
      </div>

      {/* ==================== TITLE SCREEN OVERLAY ==================== */}
      {phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7">
          {/* Top Perimeter Row */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleExitGame}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-sky-200/30 px-3.5 py-2 text-xs font-semibold text-sky-50 hover:border-amber-300/70 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: 'rgba(5, 29, 54, 0.84)' }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回游戏列表</span>
            </button>

            <button
              type="button"
              onClick={() => setEncyclopediaOpen(true)}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-cyan-300/40 px-3.5 py-2 text-xs font-semibold text-cyan-100 hover:border-amber-300/70 hover:text-white transition-colors whitespace-nowrap tabular-nums cursor-pointer"
              style={{ backgroundColor: 'rgba(5, 29, 54, 0.84)' }}
              data-testid="btn-open-fish-encyclopedia"
            >
              <BookOpen className="h-4 w-4 text-amber-300" />
              <span>海洋鱼类图鉴 · 已收集 {unlockedSpeciesCount} / 24 种</span>
            </button>
          </div>

          {/* Bottom-Centered Calm Ocean Vignette with SVG Crest & Zone Picker */}
          <div className="mx-auto w-full max-w-3xl flex flex-col items-center text-center gap-3.5 pt-8 pb-3 px-5 rounded-t-3xl bg-gradient-to-t from-[#03162B]/96 via-[#052342]/84 to-transparent">
            <div className="flex flex-col items-center gap-1">
              <svg
                viewBox="0 0 380 86"
                className="w-[290px] sm:w-[360px] h-auto drop-shadow-[0_6px_20px_rgba(14,165,233,0.4)]"
                role="img"
                aria-label="海底抓鱼 双字听音海洋识字"
              >
                <defs>
                  <linearGradient id="oceanTitleGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FEF9C3" />
                    <stop offset="52%" stopColor="#FDE047" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
                <path
                  d="M36 66 Q110 52 190 66 T344 66"
                  fill="none"
                  stroke="#38BDF8"
                  strokeOpacity="0.65"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <circle cx="52" cy="30" r="4" fill="#BAE6FD" fillOpacity="0.85" />
                <circle cx="332" cy="28" r="5" fill="#FDE68A" fillOpacity="0.85" />
                <text
                  x="190"
                  y="52"
                  textAnchor="middle"
                  fill="url(#oceanTitleGold)"
                  stroke="#04223F"
                  strokeWidth="5.5"
                  paintOrder="stroke fill"
                  fontSize="46"
                  fontWeight="800"
                  fontFamily="Kaiti SC, STKaiti, KaiTi, Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif"
                  letterSpacing="8"
                >
                  海底抓鱼
                </text>
              </svg>
              <p className="text-sm sm:text-base font-medium text-sky-100 max-w-2xl text-balance">
                听清语音里的双字词，点击游过的真实海洋鱼儿收入鱼篓，集齐 24 种海洋生物！
              </p>
            </div>

            {/* 3 Ocean Zone Difficulty Selector Cards */}
            <div
              className="pointer-events-auto grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full"
              role="radiogroup"
              aria-label="选择出海海域"
            >
              {OCEAN_ZONES.map((z) => {
                const active = selectedZone === z.id;
                return (
                  <button
                    key={z.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedZone(z.id)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-amber-300 text-white shadow-[0_0_24px_rgba(251,191,36,0.28)]'
                        : 'border-sky-300/30 text-sky-100 hover:border-cyan-300/70'
                    }`}
                    style={{
                      backgroundColor: active
                        ? 'rgba(11, 56, 94, 0.94)'
                        : 'rgba(5, 29, 54, 0.86)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-amber-200">{z.title}</span>
                      <span className="text-[11px] font-semibold text-cyan-300 whitespace-nowrap">
                        {z.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-sky-100/85 leading-relaxed">
                      {z.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Clean inline preferences + Primary Start CTA */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-4 text-xs text-sky-100">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prioritizeUnknown}
                  onChange={(e) => setPrioritizeUnknown(e.target.checked)}
                  className="h-3.5 w-3.5 accent-amber-400 rounded cursor-pointer"
                />
                <span>优先出未认识的生字词</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPinyin}
                  onChange={(e) => setShowPinyin(e.target.checked)}
                  className="h-3.5 w-3.5 accent-amber-400 rounded cursor-pointer"
                />
                <span>鱼身同时显示拼音</span>
              </label>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStartFromTitle}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] px-7 py-3 text-base font-extrabold text-slate-950 shadow-[0_10px_28px_rgba(245,158,11,0.38)] transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>开始下海抓鱼</span>
              </button>
            </div>

            <p className="text-xs text-sky-200/75 tracking-wide">
              听语音选双字词 · 直接点击游动的鱼儿捕捞 · 空格开始 · P 暂停 · R 再听一遍
            </p>
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD OVERLAY ==================== */}
      {phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
          {/* Top Perimeter Row */}
          <div className="flex items-start justify-between gap-2.5">
            {/* Top-Left: Back + Live Harvest Fish Basket */}
            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExitGame}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200/30 px-3 py-2 text-xs font-semibold text-sky-50 hover:border-amber-300/70 whitespace-nowrap cursor-pointer"
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.88)' }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>退出</span>
              </button>

              <div
                className="flex items-center gap-2.5 rounded-xl border border-cyan-300/40 px-3 py-1.5"
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.88)' }}
                data-testid="ocean-harvest-counter"
              >
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold text-cyan-200/90 leading-none">
                    鱼篓收获
                  </span>
                  <span className="mt-0.5 text-sm font-extrabold text-amber-300 tabular-nums leading-none">
                    {visualCaughtCount} / {session.rounds.length} 条
                  </span>
                </div>

                {/* Live mini thumbnails of recently caught realistic fish */}
                {gameState.caughtHarvest.length > 0 && (
                  <div className="hidden sm:flex items-center -space-x-1.5 pl-1 border-l border-cyan-300/25">
                    {gameState.caughtHarvest.slice(-5).map((item) => {
                      const sp = getCachedFishSprite(item.species.id);
                      return (
                        <div
                          key={item.catchId}
                          title={`${item.species.name} · ${item.word}`}
                          className="h-7 w-9 rounded-md border border-cyan-200/30 bg-sky-950/90 flex items-center justify-center p-0.5"
                        >
                          {sp?.dataUrl ? (
                            <img
                              src={sp.dataUrl}
                              alt={item.species.name}
                              referrerPolicy="no-referrer"
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] text-amber-200">{item.word}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Top-Center: Compact Voice Command Banner */}
            {currentRound && (
              <div
                className="pointer-events-auto mx-auto max-w-xl rounded-xl border border-amber-300/50 px-3.5 py-2 text-center shadow-xl"
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.92)' }}
                data-testid="ocean-voice-banner"
              >
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      unlockOceanAudio();
                      speakPrompt(currentRound.voicePrompts[gameState.hintTier]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] px-3 py-1.5 text-xs sm:text-sm font-extrabold text-slate-950 whitespace-nowrap cursor-pointer"
                    data-testid="btn-replay-fish-voice"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>听语音抓鱼</span>
                  </button>

                  <span className="text-xs sm:text-sm font-bold text-sky-50">
                    {gameState.hintTier === 0 && '听一听，点出写着这个双字词的鱼！'}
                    {gameState.hintTier === 1 && (
                      <>
                        拼音提示：
                        <span className="text-amber-300 mx-1">{currentRound.targetWord.pinyin}</span>
                        <span className="text-cyan-200 font-normal hidden sm:inline">
                          · {currentRound.targetWord.clue}
                        </span>
                      </>
                    )}
                    {gameState.hintTier >= 2 && (
                      <>
                        声呐锁定：
                        <span className="font-kai text-base text-amber-300 mx-1">
                          「{currentRound.targetWord.word}」
                        </span>
                        <span className="text-cyan-200 text-xs">
                          ({currentRound.targetWord.pinyin})
                        </span>
                      </>
                    )}
                  </span>

                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleRequestHint();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300/45 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-400/15 whitespace-nowrap cursor-pointer"
                    data-testid="btn-fish-hint"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>提示</span>
                  </button>
                </div>
              </div>
            )}

            {/* Top-Right: Pinyin Toggle, Mute, Pause */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowPinyin((v) => !v);
                }}
                aria-label={showPinyin ? '隐藏鱼身拼音' : '显示鱼身拼音'}
                className={`h-9 px-2.5 inline-flex items-center justify-center rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer ${
                  showPinyin
                    ? 'border-amber-300/70 text-amber-200'
                    : 'border-sky-200/30 text-sky-100 hover:border-cyan-300/60'
                }`}
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.88)' }}
              >
                {showPinyin ? '拼音：开' : '拼音：关'}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMute();
                }}
                aria-label={muted ? '取消静音 [M]' : '静音 [M]'}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-sky-200/30 text-sky-100 hover:border-amber-300/70 cursor-pointer"
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.88)' }}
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
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-sky-200/30 text-sky-100 hover:border-amber-300/70 cursor-pointer"
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.88)' }}
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Bottom-Center Lightweight Toast / Species Preview */}
          <div className="flex flex-col items-center gap-1.5 pb-1">
            {feedbackToast && (
              <div
                className="rounded-xl border border-amber-300/60 px-4 py-2 text-sm font-bold text-amber-100 shadow-lg"
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.94)' }}
                data-testid="ocean-feedback-toast"
              >
                {feedbackToast}
              </div>
            )}

            {hoveredFish && !feedbackToast && (
              <div
                className="rounded-lg border border-cyan-300/35 px-3 py-1 text-xs font-medium text-cyan-100"
                style={{ backgroundColor: 'rgba(5, 29, 54, 0.84)' }}
              >
                瞄准鱼儿：{hoveredFish.species.name} · 点击即可收网捕捞
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(3, 18, 34, 0.78)' }}
          role="dialog"
          aria-modal="true"
          aria-label="海底抓鱼暂停中"
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-cyan-300/40 p-6 text-center space-y-4 shadow-2xl"
            style={{ backgroundColor: '#072441' }}
          >
            <h2 className="text-xl font-extrabold text-amber-200">海底潜水暂停中</h2>
            <p className="text-xs text-sky-200 tabular-nums">
              当前海域：{zoneConfig.title} · 已收获 {gameState.caughtHarvest.length} / {session.rounds.length} 条鱼
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="w-full rounded-xl bg-[#F59E0B] hover:bg-[#D97706] py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
              >
                继续抓鱼
              </button>
              <button
                type="button"
                onClick={() =>
                  launchSession(session.zoneId, sessionSeed + 1, prioritizeUnknown, true)
                }
                className="w-full rounded-xl border border-sky-300/40 py-2.5 text-sm font-semibold text-sky-50 hover:border-amber-300/70 cursor-pointer"
              >
                换一批新词重新出海
              </button>
              <button
                type="button"
                onClick={() => setPhase('title')}
                className="w-full rounded-xl border border-slate-500/50 py-2 text-xs font-semibold text-sky-200 hover:text-white cursor-pointer"
              >
                返回海域选择
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TITLE ENCYCLOPEDIA MODAL ==================== */}
      {encyclopediaOpen && phase !== 'gameover' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(3, 18, 34, 0.84)' }}
          role="dialog"
          aria-modal="true"
          aria-label="24种真实海洋鱼类图鉴"
          data-testid="ocean-encyclopedia-modal"
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-cyan-300/40 shadow-2xl overflow-hidden"
            style={{ backgroundColor: '#07223E' }}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-cyan-300/20">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-amber-200">
                  真实海洋生物图鉴（已解锁 {unlockedSpeciesCount} / 24 种）
                </h2>
                <p className="text-xs text-sky-200/80 mt-0.5">
                  每次听语音抓对双字鱼儿，都会把对应的真实海洋生物收录进图鉴永久珍藏
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEncyclopediaOpen(false)}
                aria-label="关闭图鉴"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-sky-300/35 text-sky-100 hover:border-amber-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">{renderEncyclopediaGrid()}</div>
          </div>
        </div>
      )}

      {/* ==================== HARVEST SHOWCASE / VICTORY MODAL ==================== */}
      {phase === 'gameover' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5"
          style={{ backgroundColor: 'rgba(3, 18, 34, 0.85)' }}
          role="dialog"
          aria-modal="true"
          aria-label="本次海底抓鱼大丰收"
          data-testid="ocean-harvest-modal"
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-amber-300/50 shadow-2xl overflow-hidden"
            style={{ backgroundColor: '#07223E' }}
          >
            {/* Header & KPI Strip */}
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-cyan-300/20 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-amber-200">
                    满载而归！海底捕鱼大丰收
                  </h2>
                  <p className="mt-0.5 text-xs text-sky-200/85">
                    海域：{zoneConfig.title}
                    {syncedNotice ? ' · 本次认出的生字已同步至全局识字档案' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 sm:gap-5 tabular-nums">
                  <div className="text-center">
                    <div className="text-xl font-extrabold text-amber-300">
                      {gameState.caughtHarvest.length} 条
                    </div>
                    <div className="text-[11px] text-sky-200/80">本局收获</div>
                  </div>
                  <div className="h-7 w-px bg-cyan-300/25" aria-hidden="true" />
                  <div className="text-center">
                    <div className="text-xl font-extrabold text-emerald-300">
                      +{newlyUnlockedIds.length}
                    </div>
                    <div className="text-[11px] text-sky-200/80">新解锁鱼种</div>
                  </div>
                  <div className="h-7 w-px bg-cyan-300/25" aria-hidden="true" />
                  <div className="text-center">
                    <div className="text-xl font-extrabold text-cyan-200">
                      {unlockedSpeciesCount} / 24
                    </div>
                    <div className="text-[11px] text-sky-200/80">海洋图鉴</div>
                  </div>
                </div>
              </div>

              {/* Clean Segmented Switch: This Run's Caught Fish vs Full 24-Species Encyclopedia */}
              <div
                className="inline-flex self-start items-center gap-1 rounded-lg bg-[#041629] p-1 border border-cyan-300/25"
                role="tablist"
                aria-label="鱼获与图鉴切换"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={harvestTab === 'harvest'}
                  onClick={() => setHarvestTab('harvest')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer ${
                    harvestTab === 'harvest'
                      ? 'bg-[#F59E0B] text-slate-950'
                      : 'bg-transparent text-sky-200 hover:text-white'
                  }`}
                  data-testid="tab-this-harvest"
                >
                  本次收获的鱼（{gameState.caughtHarvest.length} 条）
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={harvestTab === 'encyclopedia'}
                  onClick={() => setHarvestTab('encyclopedia')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer ${
                    harvestTab === 'encyclopedia'
                      ? 'bg-[#F59E0B] text-slate-950'
                      : 'bg-transparent text-sky-200 hover:text-white'
                  }`}
                  data-testid="tab-all-species-book"
                >
                  24种海洋鱼类图鉴（{unlockedSpeciesCount}/24）
                </button>
              </div>
            </div>

            {/* Scrollable Gallery Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {harvestTab === 'harvest' ? (
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
                  data-testid="ocean-harvest-gallery"
                >
                  {gameState.caughtHarvest.map((item) => {
                    const sprite = getCachedFishSprite(item.species.id);
                    const isNew = newlyUnlockedSet.has(item.species.id);
                    return (
                      <div
                        key={item.catchId}
                        className="rounded-xl border border-cyan-300/30 bg-[#0A2746] p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        {/* Realistic Fish Specimen Portrait */}
                        <div className="relative h-24 rounded-lg bg-gradient-to-b from-sky-800/45 via-cyan-900/45 to-slate-900/55 flex items-center justify-center px-3 overflow-hidden">
                          {sprite?.dataUrl ? (
                            <img
                              src={sprite.dataUrl}
                              alt={`${item.species.name}（${item.word}）`}
                              referrerPolicy="no-referrer"
                              className="max-h-[82px] max-w-full object-contain drop-shadow-[0_4px_10px_rgba(2,18,38,0.5)]"
                            />
                          ) : (
                            <span className="text-sm font-bold text-cyan-200">
                              {item.species.name}
                            </span>
                          )}
                          <span className="absolute top-1.5 left-2 text-[11px] font-semibold text-cyan-200/90 tabular-nums">
                            #{item.roundNumber} · {item.lengthCm} cm
                          </span>
                          {isNew && (
                            <span className="absolute top-1.5 right-2 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                              新鱼种
                            </span>
                          )}
                        </div>

                        {/* Species Info & Clickable 2-Char Word */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-base font-extrabold text-white">
                              {item.species.name}
                            </span>
                            <span className="text-[11px] font-semibold text-cyan-300">
                              {getRarityLabel(item.species.rarity)}
                            </span>
                          </div>
                          <p className="text-xs text-sky-100/80 leading-relaxed">
                            {item.species.funFact}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => speakPrompt(`${item.word}，${item.species.name}`)}
                          className="w-full inline-flex items-center justify-between rounded-lg border border-amber-300/35 bg-[#061B33] hover:bg-[#0D3055] px-3 py-1.5 transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-baseline gap-2">
                            <span className="font-kai text-lg font-extrabold text-amber-200">
                              {item.word}
                            </span>
                            <span className="text-xs text-cyan-200">{item.pinyin}</span>
                          </span>
                          <Volume2 className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                renderEncyclopediaGrid()
              )}
            </div>

            {/* Footer Action Bar */}
            <div className="px-5 py-3.5 border-t border-cyan-300/20 bg-[#051A30] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-sky-200/80">
                点击任意收获的鱼卡，可以再次听读它身上的双字词语！
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={() =>
                    launchSession(session.zoneId, sessionSeed + 1, prioritizeUnknown, true)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] px-5 py-2.5 text-sm font-extrabold text-slate-950 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>再下海抓一网</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('title')}
                  className="rounded-xl border border-cyan-300/45 px-4 py-2.5 text-sm font-bold text-cyan-100 hover:bg-cyan-400/15 whitespace-nowrap cursor-pointer"
                >
                  换个海域
                </button>
                <button
                  type="button"
                  onClick={handleExitGame}
                  className="rounded-xl border border-sky-200/35 px-4 py-2.5 text-sm font-semibold text-sky-100 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  返回游戏列表
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
