import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Play,
  Printer,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  BedtimeStory,
  CharacterItem,
  LearningProgress,
  StoryChecklist,
  StorySentence,
  StoryTheme,
  StoryTier,
  StoryToken,
  StoryVocabularyItem,
} from '../types/literacy';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { STORY_THEME_META, STORY_TIER_META } from '../data/curatedStories';
import {
  MAX_STORY_LEARN_CHARS,
  analyzeSentencesRecognition,
  computeStoryStats,
  getStoryCoreStudyChars,
} from '../utils/storyEngine';
import {
  getCharMemoryStatus,
  planNextStoryRecipe,
  summarizeMemoryProgress,
  type StorySettlementSummary,
} from '../utils/memoryEngine';
import { extractStoryRadicals } from '../utils/radicalReadingEngine';
import { speakChinese, speakLinesSequentially, stopSpeaking } from '../services/speechService';
import { makeCharPictographKey } from '../services/illustrationStore';
import { makeStoryIllustrationKey } from '../services/storyStore';
import { prefetchHanziBatch } from '../services/hanziDataClient';
import {
  buildStandalonePrintDocument,
  collectActiveDocumentCss,
  downloadStandalonePrintFile,
  sanitizePrintFilename,
  serializeContainerWithEmbeddedImages,
  triggerDirectPrint,
} from '../utils/printHelper';
import { StorySceneArtwork } from './StorySceneArtwork';
import { StoryCharFourDimCard, StoryCharPictographRow } from './StoryCharFourDimCard';
import {
  StoryRecognitionBreakdown,
  StoryRecognitionLegendBar,
} from './StoryRecognitionBreakdown';
import { StoryInteractiveQuizPanel } from './StoryInteractiveQuizPanel';
import { StoryWordTransferQuiz } from './StoryWordTransferQuiz';
import {
  filterStoriesByTier,
  partitionStoriesByCompletion,
} from '../utils/storyTransferQuizEngine';

interface BedtimeReadingViewProps {
  progress: LearningProgress;
  stories: BedtimeStory[];
  activeStoryId: string;
  recognizedChars: Set<string>;
  masteredRadicals: Set<number>;
  customImages: Record<string, string>;
  customImagesLoaded: boolean;
  generatingStory: boolean;
  storyError: string | null;
  generatingIllustMap: Record<string, boolean>;
  illustErrorMap: Record<string, string>;
  onSelectStory: (storyId: string) => void;
  onGenerateStory: (params: {
    targetChars: CharacterItem[];
    knownChars: string[];
    theme: StoryTheme;
    reviewChars?: string[];
    newChars?: string[];
    issueNumber?: number;
    openPrintAfter?: boolean;
  }) => void;
  onSettleStory: (
    storyId: string,
    coreChars: string[],
    stuckChars: string[]
  ) => StorySettlementSummary;
  onGenerateIllustration: (story: BedtimeStory) => void;
  onResetIllustration: (storyId: string) => void;
  onEnsureCharPictograph: (
    char: string,
    options?: {
      force?: boolean;
      pinyin?: string;
      sentences?: StorySentence[];
      vocabulary?: StoryVocabularyItem[];
    }
  ) => Promise<{ ok: boolean; fatal?: boolean }>;
  onToggleChecklist: (storyId: string, key: keyof StoryChecklist) => void;
  onDeleteStory: (storyId: string) => void;
  onToggleRecognized: (char: string) => void;
  onMarkRecognized: (char: string) => void;
  onToggleMasteredRadical: (radicalId: number) => void;
  onJumpToRadical: (radicalId: number, openReading?: boolean) => void;
  onOpenScreener: () => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onOpenPrintStory: (storyId: string) => void;
}

const CHAR_MAP = new Map(DAILY_800_CHARACTERS.map((item) => [item.char, item]));

const CHECKLIST_ITEMS: Array<{ key: keyof StoryChecklist; label: string; sub: string }> = [
  { key: 'fingerRead', label: '指读一遍', sub: '小手指点着字慢慢读完' },
  { key: 'spottedChars', label: '认出生字', sub: '找到并念出标红的今日生字' },
  { key: 'retold', label: '复述故事', sub: '用自己的话讲讲故事内容' },
];

export const BedtimeReadingView: React.FC<BedtimeReadingViewProps> = ({
  progress,
  stories,
  activeStoryId,
  recognizedChars,
  masteredRadicals,
  customImages,
  customImagesLoaded,
  generatingStory,
  storyError,
  generatingIllustMap,
  illustErrorMap,
  onSelectStory,
  onGenerateStory,
  onSettleStory,
  onGenerateIllustration,
  onResetIllustration,
  onEnsureCharPictograph,
  onToggleChecklist,
  onDeleteStory,
  onToggleRecognized,
  onMarkRecognized,
  onToggleMasteredRadical,
  onJumpToRadical,
  onOpenScreener,
  onPracticeChar,
  onOpenPrintStory,
}) => {
  const [batchIndex, setBatchIndex] = useState(0);
  const [targetCount, setTargetCount] = useState<3 | 4 | 5>(5);
  const [selectedTheme, setSelectedTheme] = useState<StoryTheme>('warm-daily');
  const [readingRate, setReadingRate] = useState<number>(0.72);
  const [pinyinDisplay, setPinyinDisplay] = useState<'all' | 'unknown-only' | 'targets-only'>('all');
  const [pureTextMode, setPureTextMode] = useState<boolean>(false);
  const [showRecognitionMarks, setShowRecognitionMarks] = useState<boolean>(true);
  const [shelfTierFilter, setShelfTierFilter] = useState<'all' | StoryTier>('all');
  const [archiveOpen, setArchiveOpen] = useState<boolean>(false);
  const [showCustomizerOptions, setShowCustomizerOptions] = useState<boolean>(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [inspectedToken, setInspectedToken] = useState<{
    char: string;
    pinyin: string;
    isTarget: boolean;
  } | null>(null);
  const [stuckCharsDraft, setStuckCharsDraft] = useState<string[]>([]);
  const [lastSettlement, setLastSettlement] = useState<{
    storyId: string;
    summary: StorySettlementSummary;
  } | null>(null);
  const [isDirectPrinting, setIsDirectPrinting] = useState(false);
  const [directPrintBlocked, setDirectPrintBlocked] = useState(false);

  const stopAudioRef = useRef<(() => void) | null>(null);
  const storyPrintRef = useRef<HTMLDivElement | null>(null);

  const activeStory = useMemo(
    () => stories.find((s) => s.id === activeStoryId) ?? stories[0],
    [stories, activeStoryId]
  );

  // Stop speech & reset settlement draft when switching story
  useEffect(() => {
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    stopSpeaking();
    setIsPlayingAll(false);
    setActiveSentenceIdx(null);
    setInspectedToken(null);
    setPureTextMode(false);
    setStuckCharsDraft(activeStory?.stuckChars ?? []);
    setDirectPrintBlocked(false);
  }, [activeStory?.id]);

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
      stopSpeaking();
    };
  }, []);

  const nextStoryRecipe = useMemo(
    () =>
      planNextStoryRecipe(DAILY_800_CHARACTERS, progress, {
        targetCount,
        batchIndex,
        stories,
      }),
    [progress, targetCount, batchIndex, stories]
  );

  const memorySummary = useMemo(
    () => summarizeMemoryProgress(DAILY_800_CHARACTERS, progress),
    [progress]
  );

  const nextUnreadStory = useMemo(
    () => stories.find((s) => s.id !== activeStory?.id && !s.settledAt) ?? null,
    [stories, activeStory?.id]
  );

  const { activeStories, archivedStories } = useMemo(
    () => partitionStoriesByCompletion(stories),
    [stories]
  );

  const filteredActiveStories = useMemo(
    () => filterStoriesByTier(activeStories, shelfTierFilter),
    [activeStories, shelfTierFilter]
  );

  const filteredArchivedStories = useMemo(
    () => filterStoriesByTier(archivedStories, shelfTierFilter),
    [archivedStories, shelfTierFilter]
  );

  const storyStats = useMemo(
    () => (activeStory ? computeStoryStats(activeStory, recognizedChars) : null),
    [activeStory, recognizedChars]
  );

  const storyRecognition = useMemo(
    () =>
      activeStory
        ? analyzeSentencesRecognition(
            activeStory.sentences,
            recognizedChars,
            activeStory.targetChars
          )
        : null,
    [activeStory, recognizedChars]
  );

  const storyRadicals = useMemo(
    () => (activeStory ? extractStoryRadicals(activeStory).slice(0, 6) : []),
    [activeStory]
  );

  const illustKey = activeStory ? makeStoryIllustrationKey(activeStory.id) : '';
  const activeImageUrl =
    (illustKey ? customImages[illustKey] : undefined) || activeStory?.defaultImageUrl;
  const isGeneratingIllust = illustKey ? Boolean(generatingIllustMap[illustKey]) : false;
  const activeIllustError = illustKey ? illustErrorMap[illustKey] : undefined;

  const handleTogglePlayAll = () => {
    if (!activeStory) return;
    if (isPlayingAll) {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
      stopSpeaking();
      setIsPlayingAll(false);
      setActiveSentenceIdx(null);
      return;
    }

    stopAudioRef.current?.();
    setIsPlayingAll(true);
    const lines = activeStory.sentences.map((s) => s.text);
    stopAudioRef.current = speakLinesSequentially(
      lines,
      readingRate,
      (idx) => setActiveSentenceIdx(idx),
      () => {
        setIsPlayingAll(false);
        setActiveSentenceIdx(null);
        stopAudioRef.current = null;
      }
    );
  };

  const handleSpeakSingleSentence = (sentenceIdx: number, text: string) => {
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    setIsPlayingAll(false);
    setActiveSentenceIdx(sentenceIdx);
    speakChinese(text, readingRate, () => {
      setActiveSentenceIdx((current) => (current === sentenceIdx ? null : current));
    });
  };

  const handleTapToken = (token: StoryToken) => {
    if (token.isPunctuation) return;
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    setIsPlayingAll(false);
    setActiveSentenceIdx(null);

    const vocabHit = activeStory?.vocabulary.find((v) => v.char === token.char);
    const catalogHit = CHAR_MAP.get(token.char);
    const spokenText = vocabHit?.word
      ? `${token.char}，${vocabHit.word}`
      : catalogHit?.word
        ? `${token.char}，${catalogHit.word}`
        : token.char;

    speakChinese(spokenText, readingRate);
    setInspectedToken({
      char: token.char,
      pinyin: token.pinyin || vocabHit?.pinyin || catalogHit?.pinyin || '',
      isTarget: token.isTarget,
    });
  };

  const orderedUnknown = useMemo(
    () =>
      activeStory
        ? getStoryCoreStudyChars(
            activeStory,
            recognizedChars,
            MAX_STORY_LEARN_CHARS,
            progress.charMemory
          )
        : {
            chars: [],
            unknownCount: 0,
            totalUnknownCount: 0,
            isReviewFallback: false,
            pinyinByChar: {},
          },
    [activeStory, recognizedChars, progress.charMemory]
  );

  const toggleStuckChar = (ch: string) => {
    setStuckCharsDraft((prev) =>
      prev.includes(ch) ? prev.filter((item) => item !== ch) : [...prev, ch]
    );
  };

  const handleConfirmSettle = () => {
    if (!activeStory) return;
    const coreChars = orderedUnknown.chars.length > 0 ? orderedUnknown.chars : activeStory.targetChars;
    const summary = onSettleStory(activeStory.id, coreChars, stuckCharsDraft);
    setLastSettlement({ storyId: activeStory.id, summary });
    setBatchIndex(0);
  };

  const handleTriggerNextStory = (openPrintAfter: boolean) => {
    if (nextStoryRecipe.allTargetItems.length === 0) return;
    onGenerateStory({
      targetChars: nextStoryRecipe.allTargetItems,
      knownChars: nextStoryRecipe.knownSupportChars,
      theme: selectedTheme,
      reviewChars: nextStoryRecipe.reviewChars,
      newChars: nextStoryRecipe.newChars,
      issueNumber: nextStoryRecipe.nextIssueNumber,
      openPrintAfter,
    });
  };

  const unknownCharsSignature = orderedUnknown.chars.join('');

  // Batch-prefetch local Hanzi stroke-order data for active story characters
  useEffect(() => {
    if (orderedUnknown.chars.length > 0) {
      void prefetchHanziBatch(orderedUnknown.chars);
    }
  }, [unknownCharsSignature]);

  const activeInspectToken = inspectedToken;
  const inspectedIsInUnknownList = Boolean(
    activeInspectToken && orderedUnknown.chars.includes(activeInspectToken.char)
  );

  const handleDirectPrintThisPage = async () => {
    if (!activeStory || !storyPrintRef.current || isDirectPrinting) return;
    setIsDirectPrinting(true);
    setDirectPrintBlocked(false);
    try {
      const result = await triggerDirectPrint(storyPrintRef.current, {
        title: `《${activeStory.title}》- 识字阅读单`,
      });
      if (result === 'blocked') {
        setDirectPrintBlocked(true);
      }
    } finally {
      setIsDirectPrinting(false);
    }
  };

  const handleDownloadExactPageHtml = async () => {
    if (!activeStory || !storyPrintRef.current) return;
    const title = `《${activeStory.title}》- 识字阅读单`;
    const bodyHtml = await serializeContainerWithEmbeddedImages(storyPrintRef.current);
    const html = buildStandalonePrintDocument({
      title,
      bodyHtml,
      cssText: collectActiveDocumentCss(),
      origin: window.location.origin,
    });
    downloadStandalonePrintFile(sanitizePrintFilename(title), html);
    setDirectPrintBlocked(false);
  };

  if (!activeStory) return null;

  const themeInfo = STORY_THEME_META[activeStory.theme] ?? STORY_THEME_META['warm-daily'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)] gap-6 items-start print:block">
      {/* LEFT ZONE: Picture-Book Interactive Reading Stage (prints directly as-is minus buttons) */}
      <div ref={storyPrintRef} data-testid="bedtime-story-direct-print-root">
      <article className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden print:border-0 print:shadow-none print:rounded-none">
        {/* Story Header & Playback Controls */}
        <div className="px-5 sm:px-7 pt-6 pb-4 border-b border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                {typeof activeStory.issueNumber === 'number' && (
                  <>
                    <span className="font-bold text-[#157A6E] whitespace-nowrap">
                      第 {activeStory.issueNumber} 篇
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span className="whitespace-nowrap">
                  {activeStory.source === 'ai' ? 'AI 定制短文' : '预置绘本'}
                </span>
                {activeStory.tier && STORY_TIER_META[activeStory.tier] && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#157A6E] whitespace-nowrap">
                      {STORY_TIER_META[activeStory.tier].label}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">{themeInfo.label}</span>
                {activeStory.settledAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-emerald-700 whitespace-nowrap">
                      已读完结算（{activeStory.settledAt}）
                    </span>
                  </>
                )}
                {storyStats && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">全篇 {storyStats.totalChars} 字</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap font-semibold text-emerald-700">
                      已认 {storyStats.recognizedUniqueChars.length}/{storyStats.uniqueChars.length} 字
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap font-semibold text-[#C2410C]">
                      未认 {storyStats.unknownUniqueChars.length} 字
                    </span>
                  </>
                )}
              </div>
              <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
                《{activeStory.title}》
              </h2>
            </div>

            <button
              type="button"
              disabled={isDirectPrinting}
              onClick={() => void handleDirectPrintThisPage()}
              data-testid="direct-print-story-page-btn"
              className="no-print inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F5E55] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDirectPrinting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              <span>{isDirectPrinting ? '正在打开打印…' : '打印本篇阅读单'}</span>
            </button>
          </div>

          {directPrintBlocked && (
            <div
              role="status"
              className="no-print rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2"
            >
              <span>当前预览窗口限制了系统打印弹窗，可下载本页独立打印文件或按 Ctrl+P / ⌘+P 打印。</span>
              <button
                type="button"
                onClick={() => void handleDownloadExactPageHtml()}
                className="inline-flex items-center gap-1 rounded-md bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>下载本页打印文件</span>
              </button>
            </div>
          )}

          {/* Reading Audio & Pinyin Toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlayAll}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isPlayingAll
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isPlayingAll ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                <span>{isPlayingAll ? '停止伴读' : '整篇伴读'}</span>
              </button>

              {/* Speech Pace Segmented Control */}
              <div
                className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-xs"
                role="group"
                aria-label="朗读语速"
              >
                <button
                  type="button"
                  onClick={() => setReadingRate(0.72)}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    readingRate <= 0.75
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  慢速伴读
                </button>
                <button
                  type="button"
                  onClick={() => setReadingRate(0.92)}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    readingRate > 0.75
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  常速朗读
                </button>
              </div>
            </div>

            {/* Pinyin Display Mode + Pure-Text Mastery Challenge Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-xs"
                role="group"
                aria-label="拼音显示方式"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPureTextMode(false);
                    setPinyinDisplay('all');
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !pureTextMode && pinyinDisplay === 'all'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  全篇注音
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPureTextMode(false);
                    setPinyinDisplay('unknown-only');
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !pureTextMode && pinyinDisplay === 'unknown-only'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  仅未认字注音
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPureTextMode(false);
                    setPinyinDisplay('targets-only');
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !pureTextMode && pinyinDisplay === 'targets-only'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  仅重点字注音
                </button>
              </div>

              <button
                type="button"
                aria-pressed={pureTextMode}
                data-testid="toggle-pure-text-btn"
                onClick={() => setPureTextMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pureTextMode
                    ? 'border-amber-500 bg-amber-600 text-white hover:bg-amber-700'
                    : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                {pureTextMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>{pureTextMode ? '恢复图文拼音' : '脱图脱拼音'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Picture-Book Illustration Stage (hidden during pure-text mastery challenge) */}
        <div className="px-5 sm:px-7 pt-5">
          {pureTextMode ? (
            <div
              data-testid="pure-text-mode-banner"
              className="no-print rounded-xl border border-amber-300 bg-amber-50/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950"
            >
              <span className="font-semibold">
                脱图脱拼音挑战中 · 已隐藏绘本插图与全部拼音，检验孩子纯汉字独立认读能力
              </span>
              <button
                type="button"
                onClick={() => setPureTextMode(false)}
                className="inline-flex items-center gap-1 rounded-md bg-white border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>恢复图文拼音</span>
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <StorySceneArtwork
                  theme={activeStory.theme}
                  title={activeStory.title}
                  imageUrl={activeImageUrl}
                  stageMode={true}
                />
              </div>

              <div className="no-print mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">
                  {activeImageUrl
                    ? activeStory.source === 'curated'
                      ? '已预置高清绘本插图，打开即读，打印阅读单时同步带入'
                      : '绘本插图已持久保存，下次自动显示，打印阅读单时同步带入'
                    : '当前为简约绘本画框，可一键生成专属 AI 绘本插图'}
                </span>

            <div className="flex items-center gap-2">
              {activeImageUrl && activeStory.source === 'ai' && (
                <button
                  type="button"
                  onClick={() => onResetIllustration(activeStory.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>恢复简约画框</span>
                </button>
              )}

              <button
                type="button"
                disabled={isGeneratingIllust}
                onClick={() => onGenerateIllustration(activeStory)}
                className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100/80 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGeneratingIllust ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5" />
                )}
                <span>
                  {isGeneratingIllust
                    ? '正在绘制绘本插图…'
                    : activeImageUrl
                      ? '重新绘制绘本插图'
                      : '一键生成绘本插图'}
                </span>
              </button>
            </div>
          </div>

          {activeIllustError && (
            <div
              role="alert"
              className="no-print mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700 flex items-center justify-between gap-2"
            >
              <span>{activeIllustError}</span>
              <button
                type="button"
                onClick={() => onGenerateIllustration(activeStory)}
                className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                重试
              </button>
            </div>
          )}
            </>
          )}
        </div>

        {/* Full-Pinyin Finger-Reading Body */}
        <div className="px-5 sm:px-7 py-6 space-y-5">
          {storyRecognition && (
            <StoryRecognitionLegendBar
              analysis={storyRecognition}
              showRecognitionMarks={showRecognitionMarks}
              onToggleRecognitionMarks={() => setShowRecognitionMarks((prev) => !prev)}
              targetLabel="本篇重点生字"
            />
          )}

          <div className="no-print flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>点击故事中任意汉字可立即发声，不认识的生字已自动在下方配上形象画</span>
            <span>点击每句右侧小喇叭可单句慢读</span>
          </div>

          <div
            className="avoid-break space-y-3.5 rounded-xl bg-[#FFFDFA] border border-amber-100 px-4 sm:px-6 py-5"
            data-testid="bedtime-story-body"
          >
            {activeStory.sentences.map((sentence, sIdx) => {
              const isActive = activeSentenceIdx === sIdx;
              return (
                <div
                  key={sIdx}
                  className={`group flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                    isActive
                      ? 'bg-amber-50 ring-1 ring-amber-300'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  <p className="flex flex-wrap items-end gap-x-1 gap-y-2.5 leading-none">
                    {sentence.tokens.map((token, tIdx) => {
                      if (token.isPunctuation) {
                        return (
                          <span
                            key={tIdx}
                            className="font-kai text-[26px] sm:text-[30px] text-slate-700 self-end pb-0.5 select-none"
                          >
                            {token.char}
                          </span>
                        );
                      }

                      const isRecognized = recognizedChars.has(token.char);
                      const showPinyin =
                        !pureTextMode &&
                        (pinyinDisplay === 'all' ||
                          (pinyinDisplay === 'unknown-only' && !isRecognized) ||
                          (pinyinDisplay === 'targets-only' && token.isTarget));
                      const isSelected = activeInspectToken?.char === token.char;

                      const buttonSurfaceClass = isSelected
                        ? 'bg-teal-100/80 ring-1 ring-teal-500'
                        : showRecognitionMarks
                          ? isRecognized
                            ? 'bg-emerald-50/75 hover:bg-emerald-100/70'
                            : token.isTarget
                              ? 'bg-orange-50/90 hover:bg-orange-100/80'
                              : 'bg-amber-50/55 hover:bg-amber-100/60'
                          : token.isTarget
                            ? 'bg-orange-50/90 hover:bg-orange-100/80'
                            : 'hover:bg-slate-100';

                      const pinyinColorClass = !showPinyin
                        ? 'text-transparent select-none'
                        : showRecognitionMarks && isRecognized
                          ? 'text-emerald-700/80'
                          : token.isTarget
                            ? 'text-[#C2410C]'
                            : 'text-slate-500';

                      const charColorClass = showRecognitionMarks
                        ? isRecognized
                          ? token.isTarget
                            ? 'font-bold text-emerald-800 underline decoration-emerald-500 decoration-2 underline-offset-4'
                            : 'text-emerald-800'
                          : token.isTarget
                            ? 'font-bold text-[#C2410C] underline decoration-amber-500 decoration-2 underline-offset-4'
                            : 'text-slate-900 underline decoration-amber-400/90 decoration-dotted decoration-2 underline-offset-4'
                        : token.isTarget
                          ? isRecognized
                            ? 'font-bold text-teal-800 underline decoration-teal-500 decoration-2 underline-offset-4'
                            : 'font-bold text-[#C2410C] underline decoration-amber-400 decoration-2 underline-offset-4'
                          : 'text-slate-900';

                      return (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => handleTapToken(token)}
                          data-recognized={isRecognized ? 'true' : 'false'}
                          aria-label={`${token.char}，拼音 ${token.pinyin || '点按发声'}，${
                            isRecognized ? '已认识' : '还没认识'
                          }${token.isTarget ? '，本篇重点生字' : ''}`}
                          className={`inline-flex flex-col items-center rounded-lg px-1 py-0.5 transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600 ${buttonSurfaceClass}`}
                        >
                          <span
                            className={`text-[11px] sm:text-xs font-medium tracking-tight leading-none mb-1 min-h-[14px] ${pinyinColorClass}`}
                          >
                            {token.pinyin || '\u00A0'}
                          </span>
                          <span
                            className={`font-kai text-[27px] sm:text-[32px] leading-none ${charColorClass}`}
                          >
                            {token.char}
                          </span>
                        </button>
                      );
                    })}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleSpeakSingleSentence(sIdx, sentence.text)}
                    aria-label={`慢读第 ${sIdx + 1} 句`}
                    title="单句慢读"
                    className={`no-print mt-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-amber-300 bg-amber-100 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-teal-300 hover:text-teal-700'
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* If user tapped an already-recognized char in the story, show its quick pictograph card */}
          {activeInspectToken && !inspectedIsInUnknownList && (
            <div className="no-print">
            <StoryCharFourDimCard
              char={activeInspectToken.char}
              pinyin={activeInspectToken.pinyin}
              isTarget={activeInspectToken.isTarget}
              isRecognized={recognizedChars.has(activeInspectToken.char)}
              sentences={activeStory.sentences}
              vocabulary={activeStory.vocabulary}
              customImages={customImages}
              isGeneratingImage={Boolean(
                generatingIllustMap[makeCharPictographKey(activeInspectToken.char)]
              )}
              imageError={illustErrorMap[makeCharPictographKey(activeInspectToken.char)]}
              readingRate={readingRate}
              onToggleRecognized={onToggleRecognized}
              onPracticeChar={onPracticeChar}
              onJumpToRadical={(radId) => onJumpToRadical(radId, false)}
              onRegeneratePictograph={(ch) =>
                void onEnsureCharPictograph(ch, {
                  force: true,
                  pinyin: activeInspectToken.pinyin,
                  sentences: activeStory.sentences,
                  vocabulary: activeStory.vocabulary,
                })
              }
            />
            </div>
          )}

          {/* All Unknown Story Characters with Auto-Illustrated Pictograph Cards */}
          {orderedUnknown.chars.length > 0 && (
            <section
              className="space-y-3"
              data-testid="story-unknown-pictograph-list"
              aria-label="本篇生字形象画精学"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    {orderedUnknown.isReviewFallback
                      ? `本篇熟字形象画温习（全篇所有字宝宝都已会 · 共 ${orderedUnknown.chars.length} 字）`
                      : orderedUnknown.totalUnknownCount > orderedUnknown.chars.length
                        ? `本篇核心生字形象画精学（精选 ${orderedUnknown.chars.length} 个未认字 · 全篇共 ${orderedUnknown.totalUnknownCount} 个未认字）`
                        : `本篇核心生字形象画精学（仅含未认与待复习字 · 共 ${orderedUnknown.chars.length} 字）`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {orderedUnknown.isReviewFallback
                      ? '本篇所有汉字均已在全局字库标为「已会」，下方仅作温习回顾，可直接去下方生成下一篇新绘本'
                      : '已自动过滤全局字库中已经会了的字，仅保留本篇不会的生字与待复习巩固字；点字卡「标已认」全站实时同步'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5" data-testid="four-dim-pictograph-stage">
                {orderedUnknown.chars.map((ch) => {
                  const py =
                    orderedUnknown.pinyinByChar[ch] ||
                    activeStory.vocabulary.find((v) => v.char === ch)?.pinyin ||
                    CHAR_MAP.get(ch)?.pinyin ||
                    '';
                  const key = makeCharPictographKey(ch);
                  return (
                    <StoryCharPictographRow
                      key={ch}
                      char={ch}
                      pinyin={py}
                      isTarget={activeStory.targetChars.includes(ch)}
                      isRecognized={recognizedChars.has(ch)}
                      isSelected={activeInspectToken?.char === ch}
                      sentences={activeStory.sentences}
                      vocabulary={activeStory.vocabulary}
                      customImages={customImages}
                      isGeneratingImage={Boolean(generatingIllustMap[key])}
                      imageError={illustErrorMap[key]}
                      readingRate={readingRate}
                      onToggleRecognized={onToggleRecognized}
                      onPracticeChar={onPracticeChar}
                      onJumpToRadical={(radId) => onJumpToRadical(radId, false)}
                      onRegeneratePictograph={(targetChar) =>
                        void onEnsureCharPictograph(targetChar, {
                          force: true,
                          pinyin: py,
                          sentences: activeStory.sentences,
                          vocabulary: activeStory.vocabulary,
                        })
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* PHASE 1: Offline Paper-Reading One-Click Settlement & Spaced-Repetition Next-Story Loop */}
          <section
            className="no-print rounded-2xl border-2 border-teal-200/90 bg-gradient-to-b from-teal-50/50 to-white p-4 sm:p-5 space-y-4"
            data-testid="story-settlement-panel"
            aria-label="纸质版读完结算与下一篇记忆排期"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#157A6E]" />
                    <span>纸质版读完结算 · 默认认识并排期复习</span>
                  </h3>
                  {activeStory.settledAt && (
                    <span
                      className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800"
                      data-testid="story-settled-badge"
                    >
                      已读完 · 第 {activeStory.issueNumber ?? memorySummary.completedStoryCount} 篇
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  纸质打印单读完后，本篇核心字<strong>默认全认识</strong>并进入艾宾浩斯记忆巩固（初识 Lv1 → 下篇复现 → 隔2篇巩固 → 隔4篇稳固）。
                  如果孩子在纸上读卡壳了，点一下那个字标为<strong>「还不熟」</strong>，下篇优先复现！
                </p>
              </div>
            </div>

            {/* 30-Second New-Word Transfer Quiz: missed chars auto-flag as stuck */}
            <StoryWordTransferQuiz
              story={activeStory}
              coreChars={
                orderedUnknown.chars.length > 0 ? orderedUnknown.chars : activeStory.targetChars
              }
              readingRate={readingRate}
              onCompleteQuiz={(missed) => {
                if (missed.length > 0) {
                  setStuckCharsDraft((prev) => Array.from(new Set([...prev, ...missed])));
                }
              }}
            />

            {/* Interactive Default-Recognized Core Character Chips */}
            {orderedUnknown.chars.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    本篇核心字（共 {orderedUnknown.chars.length} 字 · 已默认认识{' '}
                    <strong className="text-emerald-700">
                      {orderedUnknown.chars.length -
                        stuckCharsDraft.filter((ch) => orderedUnknown.chars.includes(ch)).length}
                    </strong>{' '}
                    字，标为还不熟{' '}
                    <strong className="text-amber-700">
                      {stuckCharsDraft.filter((ch) => orderedUnknown.chars.includes(ch)).length}
                    </strong>{' '}
                    字）
                  </span>
                  <span>点字切换：绿=默认认识 / 橙=还不熟</span>
                </div>

                <div
                  className="flex flex-wrap gap-2"
                  data-testid="settlement-char-chips"
                >
                  {orderedUnknown.chars.map((ch) => {
                    const isStuck = stuckCharsDraft.includes(ch);
                    const memStatus = getCharMemoryStatus(ch, progress);
                    const alreadySettledClean =
                      Boolean(activeStory.settledAt) &&
                      Boolean(activeStory.settledChars?.includes(ch)) &&
                      !isStuck;
                    const nextStageHint = isStuck
                      ? '下篇重点复现'
                      : alreadySettledClean
                        ? memStatus.stage >= 4
                          ? '已稳固'
                          : `已计入 Lv${Math.max(1, memStatus.stage)}`
                        : memStatus.stage === 0
                          ? '→ 初识 Lv1'
                          : memStatus.stage < 4
                            ? `→ Lv${memStatus.stage + 1}`
                            : '已稳固';
                    return (
                      <button
                        key={ch}
                        type="button"
                        aria-pressed={isStuck}
                        aria-label={`${ch}，当前${isStuck ? '还不熟，点击恢复默认认识' : '默认认识，点击标为还不熟'}`}
                        data-testid={`settle-chip-${ch}`}
                        onClick={() => toggleStuckChar(ch)}
                        className={`rounded-xl border px-3 py-1.5 flex items-center gap-2 transition-colors cursor-pointer ${
                          isStuck
                            ? 'border-amber-400 bg-amber-50 text-amber-900'
                            : 'border-emerald-300 bg-emerald-50/70 text-emerald-950 hover:bg-emerald-100/70'
                        }`}
                      >
                        <span className="font-kai text-xl font-bold leading-none">{ch}</span>
                        <span className="flex flex-col items-start text-left leading-tight">
                          <span className="text-[11px] font-bold flex items-center gap-0.5">
                            {isStuck ? (
                              <>
                                <AlertCircle className="h-3 w-3 text-amber-600" />
                                <span>还不熟</span>
                              </>
                            ) : (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span>默认认识</span>
                              </>
                            )}
                          </span>
                          <span className="text-[10px] opacity-80">{nextStageHint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* One-Click Settle Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleConfirmSettle}
                data-testid="settle-story-btn"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#157A6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {activeStory.settledAt
                    ? '更新本篇读完结算记录'
                    : '纸质版已读完 · 一键结算本篇'}
                </span>
              </button>

              <span className="text-xs text-slate-500 tabular-nums">
                累计读完 <strong className="text-slate-800">{memorySummary.completedStoryCount}</strong> 篇 · 站内巩固中{' '}
                <strong className="text-amber-700">{memorySummary.totalConsolidatingCount}</strong> 字 · 站内学成{' '}
                <strong className="text-emerald-700">{memorySummary.totalAppLearnedMasteredCount}</strong> 字 · 筛查已认{' '}
                <strong className="text-slate-700">{memorySummary.totalScreenedKnownCount}</strong> 字（免复习）
              </span>
            </div>

            {/* Instant Settlement Receipt Banner */}
            {lastSettlement && lastSettlement.storyId === activeStory.id && (
              <div
                role="status"
                data-testid="settlement-receipt"
                className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-950 space-y-1"
              >
                <p className="font-bold">
                  已完成第 {lastSettlement.summary.issueNumber} 篇阅读结算！
                </p>
                <p className="leading-relaxed">
                  默认认识{' '}
                  <strong>{lastSettlement.summary.defaultRecognizedChars.length}</strong> 字（新进入初识 Lv1：
                  {lastSettlement.summary.newlyLearnedChars.length} 字，巩固升级：
                  {lastSettlement.summary.reinforcedChars.length +
                    lastSettlement.summary.masteredNowChars.length}{' '}
                  字）
                  {lastSettlement.summary.stuckChars.length > 0
                    ? `；已标记「${lastSettlement.summary.stuckChars.join('、')}」为还不熟，已自动排入下一篇重点复现！`
                    : '，系统已按记忆曲线自动排好下一篇的复习字与新学字。'}
                </p>
              </div>
            )}

            {/* Auto-Computed Next Printable Story Card */}
            <div
              className="rounded-xl border border-amber-200/90 bg-[#FFFDF7] p-3.5 sm:p-4 space-y-3"
              data-testid="next-story-planner-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                    下一篇待打印绘本（第 {nextStoryRecipe.nextIssueNumber} 篇 · 艾宾浩斯智能配字）
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                    {nextStoryRecipe.reviewItems.length > 0
                      ? `自动带入 ${nextStoryRecipe.reviewItems.length} 个到期复习巩固字 + ${nextStoryRecipe.newItems.length} 个全新高频生字，保持 75%+ 熟字语境`
                      : `已挑选 ${nextStoryRecipe.newItems.length} 个全新高频生字，搭配已熟字编写下一篇待打印绘本`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-expanded={showCustomizerOptions}
                    data-testid="toggle-story-options-btn"
                    onClick={() => setShowCustomizerOptions((prev) => !prev)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      showCustomizerOptions
                        ? 'border-[#157A6E] bg-teal-50 text-[#157A6E]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>主题与字数</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBatchIndex((n) => n + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>换一组新学字</span>
                  </button>
                </div>
              </div>

              {/* Optional Compact Story Theme & Count Selector (unified, replacing duplicate sidebar card) */}
              {showCustomizerOptions && (
                <div
                  data-testid="story-options-drawer"
                  className="rounded-lg border border-amber-200/80 bg-white p-3 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <span className="font-medium">每篇新字数：</span>
                      <div className="inline-flex rounded-md bg-slate-100 p-0.5" role="group" aria-label="选择本篇新字数量">
                        {([3, 4, 5] as const).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setTargetCount(n)}
                            className={`px-2 py-0.5 rounded text-xs font-semibold cursor-pointer ${
                              targetCount === n
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {n}字
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenScreener}
                      className="text-[#157A6E] font-semibold hover:underline cursor-pointer tabular-nums"
                    >
                      已熟 {recognizedChars.size} 字 · 去筛查
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(Object.keys(STORY_THEME_META) as StoryTheme[]).map((themeKey) => {
                      const info = STORY_THEME_META[themeKey];
                      const active = selectedTheme === themeKey;
                      return (
                        <button
                          key={themeKey}
                          type="button"
                          onClick={() => setSelectedTheme(themeKey)}
                          className={`rounded-lg border px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#157A6E] bg-teal-50/70 text-teal-900'
                              : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="block text-[11px] font-semibold">{info.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2" data-testid="next-story-recipe-chips">
                {nextStoryRecipe.reviewItems.map((rev) => (
                  <span
                    key={`rev-${rev.item.char}`}
                    data-testid={`next-recipe-review-${rev.item.char}`}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                      rev.reason === 'stuck'
                        ? 'border-amber-400 bg-amber-100/80 text-amber-950'
                        : 'border-teal-300 bg-teal-50 text-teal-950'
                    }`}
                  >
                    <span className="font-kai text-base font-bold leading-none">
                      {rev.item.char}
                    </span>
                    <span className="text-[10px] font-bold">{rev.badgeLabel}</span>
                  </span>
                ))}
                {nextStoryRecipe.newItems.map((item) => (
                  <span
                    key={`new-${item.char}`}
                    data-testid={`next-recipe-new-${item.char}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-2.5 py-1 text-xs text-slate-900"
                  >
                    <span className="font-kai text-base font-bold leading-none text-[#C2410C]">
                      {item.char}
                    </span>
                    <span className="text-[10px] font-semibold text-orange-700">
                      {nextStoryRecipe.isAllMasteredReview ? '温故复习' : '新学'}
                    </span>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={generatingStory || nextStoryRecipe.allTargetItems.length === 0}
                  onClick={() => handleTriggerNextStory(true)}
                  data-testid="generate-next-and-print-btn"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {generatingStory ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Printer className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {generatingStory
                      ? '正在生成下一篇绘本…'
                      : `一键生成第 ${nextStoryRecipe.nextIssueNumber} 篇并去打印`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={generatingStory || nextStoryRecipe.allTargetItems.length === 0}
                  onClick={() => handleTriggerNextStory(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-white px-3.5 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-50 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>先生成预览</span>
                </button>

                {nextUnreadStory && (
                  <button
                    type="button"
                    onClick={() => onSelectStory(nextUnreadStory.id)}
                    data-testid="switch-next-curated-btn"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span>直接读下篇绘本《{nextUnreadStory.title}》</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {storyError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {storyError}
                </div>
              )}
            </div>
          </section>

          {/* Bedtime Parent-Child Questions & 3-Step Star Checklist (placed directly below new characters) */}
          <div
            className="avoid-break pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-5"
            data-testid="bedtime-chat-section"
          >
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">睡前亲子聊一聊</h3>
              <ol className="space-y-2 text-sm text-slate-700 leading-relaxed">
                {activeStory.parentQuestions.map((q, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-xs font-bold text-teal-700 pt-1 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{q}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">今晚微阅读打卡</h3>
              <div className="space-y-2">
                {CHECKLIST_ITEMS.map((item) => {
                  const checked = activeStory.completedChecks[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => onToggleChecklist(activeStory.id, item.key)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-colors cursor-pointer ${
                        checked
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <span className="block text-xs font-semibold">{item.label}</span>
                        <span className="block text-[11px] text-slate-500">{item.sub}</span>
                      </div>
                      <span
                        className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive 8-Game Rule-Based Literacy Quiz Panel */}
          <StoryInteractiveQuizPanel
            story={activeStory}
            learnChars={orderedUnknown.chars}
            customImages={customImages}
            readingRate={readingRate}
            onOpenPrintStory={() => onOpenPrintStory(activeStory.id)}
          />

          {/* Collapsible Story Character Recognition Breakdown (Known vs Unknown) */}
          {storyRecognition && (
            <div className="no-print">
              <StoryRecognitionBreakdown
                analysis={storyRecognition}
                recognizedChars={recognizedChars}
                selectedChar={activeInspectToken?.char}
                defaultOpen={false}
                onInspectChar={(char, pinyin, isTarget) => {
                  handleTapToken({
                    char,
                    pinyin,
                    isTarget,
                    isPunctuation: false,
                  });
                  const el = document.getElementById(`story-char-picto-${char}`);
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                onToggleRecognized={onToggleRecognized}
              />
            </div>
          )}

          {/* Story Radicals Quick-Learn Strip (Reading → Radical Bridge) */}
          {storyRadicals.length > 0 && (
            <div
              className="pt-2 space-y-2.5"
              data-testid="story-radicals-strip"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  本篇涉及偏旁速览（边读边认偏旁）
                </h3>
                <span className="text-xs text-slate-500">
                  从故事里反推偏旁含义，把零散生字串成偏旁家族
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {storyRadicals.map(({ radical, charsInStory }) => {
                  const isMastered = masteredRadicals.has(radical.id);
                  return (
                    <div
                      key={radical.id}
                      className="avoid-break rounded-xl border border-slate-200 bg-[#FFFBF2]/70 px-3.5 py-3 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="font-kai text-2xl font-bold text-[#C62828] leading-none pt-0.5 shrink-0">
                          {radical.symbol}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-bold text-slate-900">
                            {radical.name}
                          </div>
                          <div className="text-[11px] text-slate-500 leading-snug">
                            {radical.meaningTag}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-600 pt-0.5">
                            <span>本篇：</span>
                            {charsInStory.map((ch) => {
                              const chKnown = recognizedChars.has(ch);
                              return (
                                <button
                                  key={ch}
                                  type="button"
                                  onClick={() => onToggleRecognized(ch)}
                                  title={`${ch}（${chKnown ? '已认识，点击取消' : '还没认识，点击标记已认'}）`}
                                  className={`font-kai text-sm font-bold px-1 rounded transition-colors cursor-pointer ${
                                    chKnown
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'bg-orange-50 text-[#C2410C]'
                                  }`}
                                >
                                  {ch}
                                  <span className="font-sans text-[10px] ml-0.5">
                                    {chKnown ? '✓' : ''}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="no-print flex items-center justify-between gap-2 pt-2 border-t border-amber-100/90">
                        <button
                          type="button"
                          onClick={() => onToggleMasteredRadical(radical.id)}
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            isMastered
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'text-slate-600 hover:bg-white hover:text-slate-900'
                          }`}
                        >
                          {isMastered ? '已掌握偏旁' : '标为已掌握'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onJumpToRadical(radical.id, true)}
                          className="text-[11px] font-semibold text-[#157A6E] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          读偏旁短文 →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </article>
      </div>

      {/* RIGHT ZONE: Tiered Pre-Generated & Saved Story Shelf with Completed Archive */}
      <aside className="no-print space-y-4 lg:sticky lg:top-20">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-teal-700" />
              <span>分级绘本书架</span>
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              待读 {activeStories.length} 篇 · 已归档 {archivedStories.length} 篇
            </span>
          </div>

          {/* Tier Filter Pills */}
          <div
            className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-0.5 text-xs"
            role="tablist"
            aria-label="绘本难度分级筛选"
          >
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'starter', label: '入门' },
                { id: 'intermediate', label: '进阶' },
                { id: 'fluent', label: '流畅' },
              ] as const
            ).map((item) => {
              const active = shelfTierFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`shelf-tier-filter-${item.id}`}
                  onClick={() => setShelfTierFilter(item.id)}
                  className={`py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#157A6E] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Active (Unread) Stories */}
          <div
            className="space-y-2 max-h-[580px] overflow-y-auto pr-0.5"
            data-testid="bedtime-story-shelf"
          >
            {filteredActiveStories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-5 text-center space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">
                  当前分组的绘本都读完啦！
                </p>
                <p className="text-[11px] text-slate-500">
                  可切换其他难度分组、展开下方「已读完归档」温习，或在左侧底部按艾宾浩斯记忆曲线生成下一篇。
                </p>
              </div>
            ) : (
              filteredActiveStories.map((story) => {
                const selected = story.id === activeStory.id;
                const doneCount = [
                  story.completedChecks.fingerRead,
                  story.completedChecks.spottedChars,
                  story.completedChecks.retold,
                ].filter(Boolean).length;
                const thumbUrl =
                  customImages[makeStoryIllustrationKey(story.id)] || story.defaultImageUrl;
                const shelfAnalysis = analyzeSentencesRecognition(
                  story.sentences,
                  recognizedChars,
                  story.targetChars
                );
                const tierMeta = story.tier ? STORY_TIER_META[story.tier] : null;

                return (
                  <div
                    key={story.id}
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                      selected
                        ? 'border-[#157A6E] bg-teal-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`story-shelf-item-${story.id}`}
                      onClick={() => onSelectStory(story.id)}
                      className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      {thumbUrl && (
                        <img
                          src={thumbUrl}
                          alt={`《${story.title}》插图预览`}
                          referrerPolicy="no-referrer"
                          className="h-11 w-16 rounded-lg object-cover border border-slate-200/90 shrink-0 bg-slate-100"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {typeof story.issueNumber === 'number' ? `第${story.issueNumber}篇 ` : ''}
                            《{story.title}》
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0 tabular-nums">
                            已认 {shelfAnalysis.recognizedUniqueChars.length}/
                            {shelfAnalysis.uniqueChars.length}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                          {tierMeta ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              {tierMeta.shortLabel}
                            </span>
                          ) : (
                            <span>{story.source === 'ai' ? 'AI定制' : '预置'}</span>
                          )}
                          {shelfAnalysis.unknownUniqueChars.length > 0 ? (
                            <span className="text-[#C2410C] font-medium truncate">
                              待学：{shelfAnalysis.unknownUniqueChars.slice(0, 4).join(' ')}
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-medium">全篇已会 ✓</span>
                          )}
                          {doneCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>打卡 {doneCount}/3</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>

                    {story.source === 'ai' && (
                      <button
                        type="button"
                        onClick={() => onDeleteStory(story.id)}
                        aria-label={`删除《${story.title}》`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Collapsible Archived (Completed/Settled) Stories Folder */}
          {archivedStories.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <button
                type="button"
                aria-expanded={archiveOpen}
                data-testid="toggle-archived-stories-btn"
                onClick={() => setArchiveOpen((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Archive className="h-3.5 w-3.5 text-emerald-700" />
                  <span>
                    已读完归档（{filteredArchivedStories.length}
                    {shelfTierFilter !== 'all' ? `/${archivedStories.length}` : ''} 篇）
                  </span>
                </span>
                {archiveOpen ? (
                  <ChevronUp className="h-4 w-4 text-emerald-700" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-emerald-700" />
                )}
              </button>

              {archiveOpen && (
                <div
                  className="space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5"
                  data-testid="archived-story-list"
                >
                  {filteredArchivedStories.length === 0 ? (
                    <p className="text-[11px] text-slate-500 px-2 py-2 text-center">
                      当前难度分组下暂无已归档绘本
                    </p>
                  ) : (
                    filteredArchivedStories.map((story) => {
                      const selected = story.id === activeStory.id;
                      const thumbUrl =
                        customImages[makeStoryIllustrationKey(story.id)] || story.defaultImageUrl;
                      return (
                        <div
                          key={story.id}
                          className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
                            selected
                              ? 'border-[#157A6E] bg-teal-50/50'
                              : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`archived-story-item-${story.id}`}
                            onClick={() => onSelectStory(story.id)}
                            className="flex-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                          >
                            {thumbUrl && (
                              <img
                                src={thumbUrl}
                                alt={`《${story.title}》插图预览`}
                                referrerPolicy="no-referrer"
                                className="h-9 w-13 rounded-md object-cover border border-slate-200 shrink-0 bg-slate-100"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-xs font-semibold text-slate-800 truncate">
                                  《{story.title}》
                                </span>
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 whitespace-nowrap shrink-0">
                                  已读完
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                                结算于 {story.settledAt}
                              </div>
                            </div>
                          </button>

                          {story.source === 'ai' && (
                            <button
                              type="button"
                              onClick={() => onDeleteStory(story.id)}
                              aria-label={`删除《${story.title}》`}
                              className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </aside>
    </div>
  );
};
