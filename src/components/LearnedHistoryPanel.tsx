import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  Eye,
  EyeOff,
  Gamepad2,
  History,
  Layers,
  ListChecks,
  PenTool,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { AppTab, BedtimeStory, LearningProgress } from '../types/literacy';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import {
  buildLearnedCharHistory,
  filterLearnedHistory,
  groupHistoryByDate,
  groupHistoryByStage,
  groupHistoryByStory,
  summarizeLearnedHistory,
  type LearnedCharHistoryItem,
  type LearnedHistoryFilter,
  type LearnedHistoryGroupMode,
  type LearnedStageBucketId,
} from '../utils/learnedHistoryEngine';
import { HanziSvgGlyph } from './HanziSvgGlyph';

interface LearnedHistoryPanelProps {
  progress: LearningProgress;
  stories: BedtimeStory[];
  onSpeakText: (text: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onReinforceChar: (char: string, source: 'story' | 'cosmic' | 'practice') => void;
  onFlagNeedsReview: (char: string) => void;
  onOpenStory: (storyId: string) => void;
  onNavigateTab: (tab: AppTab, subTab?: string) => void;
  onOpenScreener: () => void;
}

const STAGE_BADGE_STYLES: Record<
  LearnedStageBucketId,
  { border: string; bg: string; badge: string; accent: string }
> = {
  'needs-review': {
    border: 'border-amber-300',
    bg: 'bg-amber-50/60',
    badge: 'bg-amber-200/90 text-amber-950',
    accent: 'text-amber-800',
  },
  lv1: {
    border: 'border-teal-200',
    bg: 'bg-teal-50/35',
    badge: 'bg-teal-100 text-teal-900',
    accent: 'text-teal-800',
  },
  lv2: {
    border: 'border-cyan-200',
    bg: 'bg-cyan-50/30',
    badge: 'bg-cyan-100 text-cyan-900',
    accent: 'text-cyan-800',
  },
  lv3: {
    border: 'border-sky-200',
    bg: 'bg-sky-50/30',
    badge: 'bg-sky-100 text-sky-900',
    accent: 'text-sky-800',
  },
  lv4: {
    border: 'border-emerald-200',
    bg: 'bg-emerald-50/35',
    badge: 'bg-emerald-100 text-emerald-900',
    accent: 'text-emerald-800',
  },
  screened: {
    border: 'border-slate-200',
    bg: 'bg-white',
    badge: 'bg-slate-100 text-slate-700',
    accent: 'text-slate-600',
  },
};

function getItemBucketId(item: LearnedCharHistoryItem): LearnedStageBucketId {
  if (item.origin === 'screened') return 'screened';
  if (item.needsExtraReview) return 'needs-review';
  if (item.stage === 1) return 'lv1';
  if (item.stage === 2) return 'lv2';
  if (item.stage === 3) return 'lv3';
  return 'lv4';
}

interface HistoryCharCardProps {
  item: LearnedCharHistoryItem;
  quizMaskMode: boolean;
  isRevealed: boolean;
  onRevealAndSpeak: (item: LearnedCharHistoryItem) => void;
  onReinforceChar: (char: string, source: 'story' | 'cosmic' | 'practice') => void;
  onFlagNeedsReview: (char: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
}

const HistoryCharCard: React.FC<HistoryCharCardProps> = ({
  item,
  quizMaskMode,
  isRevealed,
  onRevealAndSpeak,
  onReinforceChar,
  onFlagNeedsReview,
  onPracticeChar,
}) => {
  const bucketId = getItemBucketId(item);
  const style = STAGE_BADGE_STYLES[bucketId];
  const hideClues = quizMaskMode && !isRevealed;
  const reinforceSource: 'story' | 'cosmic' | 'practice' =
    item.source === 'cosmic'
      ? 'cosmic'
      : item.source === 'practice' || item.source === 'wordbuilder'
        ? 'practice'
        : 'story';

  return (
    <div
      data-testid={`history-char-card-${item.char}`}
      className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all hover:shadow-xs ${style.border} ${style.bg}`}
    >
      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-1 text-[10px]">
        <span className="font-medium text-slate-500 truncate">{item.sourceLabel}</span>
        <span className={`rounded px-1.5 py-0.5 font-bold leading-none shrink-0 ${style.badge}`}>
          {item.stageLabel}
        </span>
      </div>

      {/* Main Tappable Character Area */}
      <button
        type="button"
        onClick={() => onRevealAndSpeak(item)}
        aria-label={
          hideClues
            ? `抽查汉字 ${item.char}，点击揭晓拼音并朗读`
            : `朗读往期学过的字 ${item.char}，${item.pinyin}，${item.word}`
        }
        className="group flex flex-col items-center text-center py-0.5 cursor-pointer"
      >
        <span className="h-4 text-[11px] font-bold text-[#EA580C] leading-none flex items-center gap-1">
          {hideClues ? (
            <span className="text-[10px] font-medium text-slate-400">点字揭晓</span>
          ) : (
            <>
              <span>{item.pinyin || '—'}</span>
              <Volume2 className="h-3 w-3 text-slate-300 group-hover:text-[#157A6E] transition-colors" />
            </>
          )}
        </span>

        <div className="my-1">
          <HanziSvgGlyph
            char={item.char}
            size={50}
            mode="solid"
            dualColor={true}
            gridStyle="none"
          />
        </div>

        <span className="h-4 text-xs font-semibold text-slate-800 truncate max-w-full">
          {hideClues ? '••••' : item.word}
        </span>
      </button>

      {/* Subtle Exposures / Related Story Hint */}
      {item.exposures > 0 && item.origin === 'app-learned' && (
        <div className="text-[10px] text-slate-500 text-center tabular-nums truncate">
          已复现 {item.exposures} 次
          {item.relatedStories[0] ? ` · 《${item.relatedStories[0].title}》` : ''}
        </div>
      )}

      {/* Quick Parent Review Actions */}
      <div className="pt-1.5 border-t border-slate-200/70 flex items-center justify-between gap-1">
        {item.needsExtraReview || (item.origin === 'app-learned' && item.stage < 4) ? (
          <button
            type="button"
            onClick={() => onReinforceChar(item.char, reinforceSource)}
            data-testid={`history-reinforce-${item.char}`}
            title={
              item.needsExtraReview
                ? '孩子已经记住了，解除重点复现并进入正常巩固'
                : '本次抽查记住啦，记忆阶段向上巩固一级'
            }
            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="h-3 w-3 shrink-0" />
            <span>记住了</span>
          </button>
        ) : (
          <span className="text-[11px] font-medium text-emerald-700 px-1 whitespace-nowrap shrink-0">
            已掌握
          </span>
        )}

        <div className="flex items-center gap-1 shrink-0">
          {!item.needsExtraReview && (
            <button
              type="button"
              onClick={() => onFlagNeedsReview(item.char)}
              data-testid={`history-flag-review-${item.char}`}
              title="孩子抽查忘了？标为还不熟，下篇绘本与游戏优先复现"
              className="rounded px-1.5 py-0.5 text-[11px] font-medium text-amber-800 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              忘了
            </button>
          )}
          <button
            type="button"
            onClick={() => onPracticeChar(item.char, item.radicalId)}
            aria-label={`去描红 ${item.char}`}
            title="去笔顺描红练习"
            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] text-slate-600 hover:text-[#157A6E] hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PenTool className="h-3 w-3 shrink-0" />
            <span>描红</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const LearnedHistoryPanel: React.FC<LearnedHistoryPanelProps> = ({
  progress,
  stories,
  onSpeakText,
  onPracticeChar,
  onReinforceChar,
  onFlagNeedsReview,
  onOpenStory,
  onNavigateTab,
  onOpenScreener,
}) => {
  const allItems = useMemo(
    () => buildLearnedCharHistory(DAILY_800_CHARACTERS, progress, stories),
    [progress, stories]
  );

  const summary = useMemo(
    () => summarizeLearnedHistory(allItems, progress, stories),
    [allItems, progress, stories]
  );

  const [groupMode, setGroupMode] = useState<LearnedHistoryGroupMode>('by-date');
  const [filter, setFilter] = useState<LearnedHistoryFilter>(() =>
    summary.appLearnedCount > 0 ? 'app-learned' : 'all'
  );
  const [search, setSearch] = useState('');
  const [quizMaskMode, setQuizMaskMode] = useState(false);
  const [revealedChars, setRevealedChars] = useState<Set<string>>(() => new Set());
  const [showAllUndated, setShowAllUndated] = useState(false);

  // If user starts with only screened chars and later learns app chars (or vice versa), avoid empty default mismatch
  const effectiveFilter: LearnedHistoryFilter =
    filter === 'app-learned' && summary.appLearnedCount === 0 && summary.screenedKnownCount > 0
      ? 'all'
      : filter;

  const filteredItems = useMemo(
    () => filterLearnedHistory(allItems, { filter: effectiveFilter, search }),
    [allItems, effectiveFilter, search]
  );

  const dateGroups = useMemo(
    () => groupHistoryByDate(filteredItems, stories),
    [filteredItems, stories]
  );

  const storyGroups = useMemo(
    () => groupHistoryByStory(allItems, stories),
    [allItems, stories]
  );

  const stageGroups = useMemo(() => groupHistoryByStage(filteredItems), [filteredItems]);

  const handleRevealAndSpeak = (item: LearnedCharHistoryItem) => {
    if (quizMaskMode) {
      setRevealedChars((prev) => {
        const next = new Set(prev);
        next.add(item.char);
        return next;
      });
    }
    onSpeakText(`${item.char}，${item.word}。${item.mnemonic}`);
  };

  const handleToggleQuizMask = () => {
    setQuizMaskMode((prev) => {
      const next = !prev;
      setRevealedChars(new Set());
      return next;
    });
  };

  const renderCard = (item: LearnedCharHistoryItem) => (
    <HistoryCharCard
      key={`${item.char}-${item.source}`}
      item={item}
      quizMaskMode={quizMaskMode}
      isRevealed={revealedChars.has(item.char)}
      onRevealAndSpeak={handleRevealAndSpeak}
      onReinforceChar={onReinforceChar}
      onFlagNeedsReview={onFlagNeedsReview}
      onPracticeChar={onPracticeChar}
    />
  );

  if (summary.totalLearnedCount === 0) {
    return (
      <section
        data-testid="learned-history-empty"
        className="rounded-2xl border border-slate-200 bg-white py-14 px-6 text-center space-y-4"
      >
        <div className="mx-auto h-12 w-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#157A6E]">
          <History className="h-6 w-6" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="text-lg font-bold text-slate-900">还没有往期学过的字记录</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            孩子每读完一篇绘本结算、玩完一局识字游戏、完成一次笔顺描红，或家长完成快速筛查后，所有学过的字都会自动按日期与记忆阶段沉淀在这里，方便随时回看抽查。
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onNavigateTab('reading', 'bedtime')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#157A6E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
            <span>去读第一篇识字绘本</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('cosmic')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-900 hover:bg-teal-100 transition-colors cursor-pointer"
          >
            <Gamepad2 className="h-4 w-4" />
            <span>去玩识字游戏</span>
          </button>
          <button
            type="button"
            onClick={onOpenScreener}
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-900 hover:bg-orange-100 transition-colors cursor-pointer"
          >
            <ListChecks className="h-4 w-4" />
            <span>快速筛查已认字</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5" data-testid="learned-history-view">
      {/* KPI Overview Strip */}
      <section
        aria-label="往期识字统计"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="rounded-2xl border border-teal-200/80 bg-white p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">站内累计学过</div>
          <div
            data-testid="history-kpi-app-learned"
            className="text-2xl font-extrabold text-[#157A6E] tabular-nums"
          >
            {summary.appLearnedCount} <span className="text-xs font-semibold text-slate-500">字</span>
          </div>
          <p className="text-[11px] text-slate-500 tabular-nums">
            绘本 {summary.storySourceCount} · 游戏 {summary.cosmicSourceCount} · 描红拼字 {summary.practiceSourceCount}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/90 bg-white p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">到期 / 重点复现</div>
          <div
            data-testid="history-kpi-due-review"
            className="text-2xl font-extrabold text-amber-700 tabular-nums"
          >
            {summary.dueReviewCount} <span className="text-xs font-semibold text-slate-500">字</span>
          </div>
          <p className="text-[11px] text-slate-500 tabular-nums">
            其中还不熟 {summary.needsReviewCount} 字 · 巩固中 {summary.consolidatingCount} 字
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">站内学成 · 已稳固</div>
          <div
            data-testid="history-kpi-mastered"
            className="text-2xl font-extrabold text-emerald-700 tabular-nums"
          >
            {summary.appMasteredCount} <span className="text-xs font-semibold text-slate-500">字</span>
          </div>
          <p className="text-[11px] text-slate-500 tabular-nums">
            累计读完 {summary.settledStoriesCount} 篇绘本 · 打卡 {summary.studyDaysCount} 天
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500">筛查已认（免复习）</div>
          <div
            data-testid="history-kpi-screened"
            className="text-2xl font-extrabold text-slate-800 tabular-nums"
          >
            {summary.screenedKnownCount} <span className="text-xs font-semibold text-slate-500">字</span>
          </div>
          <p className="text-[11px] text-slate-500 tabular-nums">
            总已认字库 {summary.totalLearnedCount} 字（随时可点「忘了」回炉）
          </p>
        </div>
      </section>

      {/* Toolbar: Group Mode + Quiz Flashcard Toggle + Search + Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Group Mode Switcher */}
          <div
            className="inline-flex flex-wrap items-center p-1 rounded-xl bg-slate-100 self-start"
            role="tablist"
            aria-label="往期学字查看方式"
          >
            {(
              [
                { id: 'by-date', label: '按日期回看', icon: Calendar },
                { id: 'by-story', label: '按往期绘本', icon: BookOpen },
                { id: 'by-stage', label: '按记忆阶段', icon: Layers },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = groupMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`history-mode-${tab.id}`}
                  onClick={() => setGroupMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#157A6E] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search + Parent Flashcard Quiz Toggle */}
          <div className="flex flex-wrap items-center gap-2.5">
            {groupMode !== 'by-story' && (
              <div className="relative flex-1 sm:flex-initial sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="搜索往期学过的字"
                  placeholder="搜汉字、拼音、词语…"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-7 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#157A6E] focus:bg-white focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="清空搜索"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleQuizMask}
              aria-pressed={quizMaskMode}
              data-testid="history-quiz-mask-toggle"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                quizMaskMode
                  ? 'bg-orange-600 text-white hover:bg-orange-700'
                  : 'border border-orange-300 bg-orange-50 text-orange-900 hover:bg-orange-100'
              }`}
            >
              {quizMaskMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{quizMaskMode ? '抽查模式：已遮拼音' : '遮住拼音抽查'}</span>
            </button>

            {quizMaskMode && revealedChars.size > 0 && (
              <button
                type="button"
                onClick={() => setRevealedChars(new Set())}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>重新遮住</span>
              </button>
            )}
          </div>
        </div>

        {quizMaskMode && (
          <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-3.5 py-2 text-xs text-orange-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>亲子抽查模式已开启：</strong>
              已隐藏卡片上的拼音与词语。指着汉字考考宝贝，点字即可揭晓并朗读；记不住就点「忘了」，记住就点「记住了」升级巩固！
            </span>
          </div>
        )}

        {/* Source & Status Filter Chips (for Date & Stage modes) */}
        {groupMode !== 'by-story' && (
          <div
            className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs"
            aria-label="按来源或状态筛选往期汉字"
          >
            {(
              [
                { id: 'app-learned', label: `站内学过 (${summary.appLearnedCount})` },
                { id: 'needs-review', label: `到期 / 重点复现 (${summary.dueReviewCount})` },
                { id: 'story', label: `绘本阅读 (${summary.storySourceCount})` },
                { id: 'cosmic', label: `识字游戏 (${summary.cosmicSourceCount})` },
                { id: 'practice', label: `描红拼字 (${summary.practiceSourceCount})` },
                { id: 'screened', label: `筛查已认 (${summary.screenedKnownCount})` },
                { id: 'all', label: `全部 (${summary.totalLearnedCount})` },
              ] as const
            ).map((chip) => {
              const active = effectiveFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  data-testid={`history-filter-${chip.id}`}
                  onClick={() => setFilter(chip.id)}
                  className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                    active
                      ? chip.id === 'needs-review'
                        ? 'bg-amber-600 text-white font-semibold'
                        : 'bg-[#157A6E] text-white font-semibold'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* VIEW 1: Chronological Date Timeline */}
      {groupMode === 'by-date' && (
        <div className="space-y-4" data-testid="history-date-timeline">
          {dateGroups.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-12 px-6 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">当前筛选条件下暂无符合的往期汉字</p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                className="rounded-lg bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
              >
                查看全部 {summary.totalLearnedCount} 个已学字
              </button>
            </div>
          ) : (
            dateGroups.map((group) => {
              const isUndated = group.dateKey === 'undated';
              const visibleItems =
                isUndated && !showAllUndated && group.items.length > 36
                  ? group.items.slice(0, 36)
                  : group.items;

              return (
                <section
                  key={group.dateKey}
                  data-testid={`history-date-group-${group.dateKey}`}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-slate-900">
                        <Calendar className="h-4 w-4 text-[#157A6E]" />
                        <span>{group.label}</span>
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">{group.subLabel}</span>
                      <span className="rounded-md bg-teal-50 border border-teal-200/80 px-2 py-0.5 text-[11px] font-semibold text-teal-900 tabular-nums">
                        共 {group.items.length} 字
                      </span>
                      {group.needsReviewCount > 0 && (
                        <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800 tabular-nums">
                          {group.needsReviewCount} 字待复现
                        </span>
                      )}
                    </div>

                    {group.settledStories.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {group.settledStories.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => onOpenStory(st.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50/70 px-2.5 py-1 text-[11px] font-semibold text-orange-900 hover:bg-orange-100 transition-colors cursor-pointer"
                          >
                            <BookOpen className="h-3 w-3" />
                            <span>
                              {st.issueNumber ? `第${st.issueNumber}篇 · ` : ''}《{st.title}》
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {visibleItems.map(renderCard)}
                  </div>

                  {isUndated && !showAllUndated && group.items.length > 36 && (
                    <div className="pt-1 text-center">
                      <button
                        type="button"
                        onClick={() => setShowAllUndated(true)}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        展开剩余 {group.items.length - 36} 个筛查已认字
                      </button>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 2: Settled Story Archive */}
      {groupMode === 'by-story' && (
        <div className="space-y-4" data-testid="history-story-archive">
          {storyGroups.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-12 px-6 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">还没有结算打卡的往期绘本故事</p>
              <p className="text-xs text-slate-500">
                在「识字阅读」中读完故事并点击「完成阅读并结算」后，每篇绘本的已掌握字与卡壳字都会按期存档在这里。
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('reading', 'bedtime')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>去阅读绘本</span>
              </button>
            </div>
          ) : (
            storyGroups.map((sg) => (
              <section
                key={sg.storyId}
                data-testid={`history-story-group-${sg.storyId}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {sg.issueNumber && (
                        <span className="rounded-md bg-[#157A6E] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                          第 {sg.issueNumber} 篇
                        </span>
                      )}
                      <h3 className="text-base font-bold text-slate-900">《{sg.title}》</h3>
                      <span className="text-xs text-slate-500">{sg.settledLabel}</span>
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      共涉及 {sg.totalCount} 个核心字 · 已认 {sg.masteredItems.length} 字
                      {sg.stuckItems.length > 0 ? ` · 当时卡壳 ${sg.stuckItems.length} 字` : ' · 全篇顺畅通过'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenStory(sg.storyId)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>重读本篇绘本</span>
                  </button>
                </div>

                {sg.stuckItems.length > 0 && (
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>本篇卡壳 / 重点复现字（{sg.stuckItems.length} 字）</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      {sg.stuckItems.map(renderCard)}
                    </div>
                  </div>
                )}

                {sg.masteredItems.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">
                      本篇学会的核心字（{sg.masteredItems.length} 字）
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      {sg.masteredItems.map(renderCard)}
                    </div>
                  </div>
                )}
              </section>
            ))
          )}
        </div>
      )}

      {/* VIEW 3: Ebbinghaus Memory Stage Grouping */}
      {groupMode === 'by-stage' && (
        <div className="space-y-4" data-testid="history-stage-groups">
          {stageGroups.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-12 px-6 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">当前筛选条件下暂无汉字</p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                className="rounded-lg bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
              >
                显示全部往期字
              </button>
            </div>
          ) : (
            stageGroups.map((stageGroup) => {
              const style = STAGE_BADGE_STYLES[stageGroup.id];
              const isScreenedBucket = stageGroup.id === 'screened';
              const visibleItems =
                isScreenedBucket && !showAllUndated && stageGroup.items.length > 36
                  ? stageGroup.items.slice(0, 36)
                  : stageGroup.items;

              return (
                <section
                  key={stageGroup.id}
                  data-testid={`history-stage-group-${stageGroup.id}`}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className={`text-sm sm:text-base font-bold ${style.accent}`}>
                          {stageGroup.title}
                        </h3>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${style.badge}`}
                        >
                          {stageGroup.items.length} 字
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{stageGroup.subtitle}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {visibleItems.map(renderCard)}
                  </div>

                  {isScreenedBucket && !showAllUndated && stageGroup.items.length > 36 && (
                    <div className="pt-1 text-center">
                      <button
                        type="button"
                        onClick={() => setShowAllUndated(true)}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        展开剩余 {stageGroup.items.length - 36} 个筛查已认字
                      </button>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
