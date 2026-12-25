import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Grid2x2,
  History,
  List,
  ListChecks,
  Printer,
  Search,
  X,
} from 'lucide-react';
import type {
  CharacterLearningMethod,
  DailyTheme,
  LearningProgress,
} from '../types/literacy';
import type { PhotoSheetHint } from '../utils/photoRecognitionEngine';
import { DAILY_800_CHARACTERS, DAILY_800_GROUPS } from '../data/characters300';
import { RADICALS_80, RADICAL_BY_ID } from '../data/radicals80';
import {
  filterDailyCharacters,
  type DailyCharMasteryFilter,
} from '../utils/literacyEngine';
import {
  getCharMemoryStatus,
  summarizeMemoryProgress,
} from '../utils/memoryEngine';
import {
  CHARACTER_METHOD_META,
  CHARACTER_METHOD_ORDER,
  countCharactersByMethod,
} from '../utils/characterMethodEngine';
import { prefetchHanziBatch } from '../services/hanziDataClient';
import { CharacterRowFig2, Fig2HeaderBanner } from './CharacterRowFig2';
import { HanziSvgGlyph } from './HanziSvgGlyph';

interface Daily300ViewProps {
  gridStyle: 'tianzige' | 'mizige';
  tracedChars: Set<string>;
  recognizedChars: Set<string>;
  progress: LearningProgress;
  focusUnknownSignal: number;
  initialMethod?: CharacterLearningMethod | 'all';
  methodSignal?: number;
  onToggleRecognized: (char: string) => void;
  onOpenScreener: () => void;
  onOpenPhotoRecognize: (hint?: PhotoSheetHint) => void;
  onSpeakText: (text: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onJumpToRadical: (radicalId: number) => void;
  onOpenPrintDaily300: (theme: DailyTheme | 'all' | 'unknown' | 'unmastered', skipRecognized?: boolean) => void;
  onOpenPrintCheckIn: () => void;
  onOpenLearnedHistory?: () => void;
  onOpenPedagogyCenter: () => void;
}

export const Daily300View: React.FC<Daily300ViewProps> = ({
  gridStyle,
  tracedChars,
  recognizedChars,
  progress,
  focusUnknownSignal,
  initialMethod = 'all',
  methodSignal = 0,
  onToggleRecognized,
  onOpenScreener,
  onOpenPhotoRecognize,
  onSpeakText,
  onPracticeChar,
  onJumpToRadical,
  onOpenPrintDaily300,
  onOpenPrintCheckIn,
  onOpenLearnedHistory,
  onOpenPedagogyCenter,
}) => {
  const [viewMode, setViewMode] = useState<'fig2' | 'wall'>('fig2');
  const [wallMarkMode, setWallMarkMode] = useState(false);
  const [theme, setTheme] = useState<DailyTheme | 'all'>('all');
  const [radicalId, setRadicalId] = useState<number | 'all'>('all');
  const [learningMethod, setLearningMethod] = useState<CharacterLearningMethod | 'all'>(initialMethod);
  const [mastery, setMastery] = useState<DailyCharMasteryFilter>('unknown');
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(18);
  const [wallPageSize, setWallPageSize] = useState(100);

  useEffect(() => {
    if (focusUnknownSignal > 0) {
      setMastery('unknown');
    }
  }, [focusUnknownSignal]);

  useEffect(() => {
    if (methodSignal > 0) {
      setLearningMethod(initialMethod);
      setTheme('all');
      setRadicalId('all');
      const hasUnknownInMethod = filterDailyCharacters(DAILY_800_CHARACTERS, {
        search: '',
        theme: 'all',
        radicalId: 'all',
        learningMethod: initialMethod,
        mastery: 'unknown',
        tracedChars,
        recognizedChars,
        charMemory: progress.charMemory,
      }).length > 0;
      setMastery(hasUnknownInMethod ? 'unknown' : 'all');
    }
  }, [initialMethod, methodSignal]);

  // Reset pagination smoothly when switching group or filter
  useEffect(() => {
    setPageSize(18);
    setWallPageSize(100);
  }, [theme, radicalId, learningMethod, mastery, search]);

  const methodCounts = useMemo(() => countCharactersByMethod(DAILY_800_CHARACTERS), []);

  const filtered = useMemo(
    () =>
      filterDailyCharacters(DAILY_800_CHARACTERS, {
        search,
        theme,
        radicalId,
        learningMethod,
        mastery,
        tracedChars,
        recognizedChars,
        charMemory: progress.charMemory,
      }),
    [search, theme, radicalId, learningMethod, mastery, tracedChars, recognizedChars, progress.charMemory]
  );

  const memorySummary = useMemo(
    () => summarizeMemoryProgress(DAILY_800_CHARACTERS, progress),
    [progress]
  );

  const visibleChars = useMemo(
    () => (viewMode === 'wall' ? filtered.slice(0, wallPageSize) : filtered.slice(0, pageSize)),
    [viewMode, filtered, wallPageSize, pageSize]
  );

  useEffect(() => {
    const batch = visibleChars.map((c) => c.char);
    if (batch.length > 0) {
      prefetchHanziBatch(batch);
    }
  }, [visibleChars]);

  const activeRadical = radicalId === 'all' ? null : RADICAL_BY_ID.get(radicalId) ?? null;
  const activeGroupMeta = useMemo(
    () => (theme === 'all' ? null : DAILY_800_GROUPS.find((g) => g.theme === theme) ?? null),
    [theme]
  );

  // Dynamically match the Fig 2 banner to the first 1-2 distinct radicals currently shown
  const [bannerRad1, bannerRad2] = useMemo(() => {
    if (activeRadical) {
      return [activeRadical, undefined] as const;
    }
    const seen: number[] = [];
    for (const item of visibleChars) {
      if (!seen.includes(item.radicalId)) {
        seen.push(item.radicalId);
        if (seen.length >= 2) break;
      }
    }
    const first = (seen[0] ? RADICAL_BY_ID.get(seen[0]) : undefined) ?? RADICAL_BY_ID.get(19)!;
    const second = seen[1] ? RADICAL_BY_ID.get(seen[1]) : undefined;
    return [first, second] as const;
  }, [activeRadical, visibleChars]);

  const recognizedInDailyCount = useMemo(
    () => DAILY_800_CHARACTERS.filter((c) => recognizedChars.has(c.char)).length,
    [recognizedChars]
  );
  const unknownInDailyCount = DAILY_800_CHARACTERS.length - recognizedInDailyCount;

  const tracedInDailyCount = useMemo(
    () => DAILY_800_CHARACTERS.filter((c) => tracedChars.has(c.char)).length,
    [tracedChars]
  );

  const handlePrintCurrent = () => {
    if (mastery === 'unknown') {
      if (theme === 'all') {
        onOpenPrintDaily300('unknown', true);
      } else {
        onOpenPrintDaily300(theme, true);
      }
    } else if (mastery === 'untraced') {
      onOpenPrintDaily300('unmastered', false);
    } else {
      onOpenPrintDaily300(theme, false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Progress */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
              幼升小日常 800 高频字（偏旁双色标识）
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              8 组 × 100 字完整字表 · 先筛出或拍照录入孩子已认识的字，下面自动只保留不认识的生字用于学习与打印
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-slate-600 tabular-nums shrink-0">
            <span>
              待学生字 <strong className="text-orange-700">{unknownInDailyCount}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              站内新学(艾宾浩斯) <strong className="text-teal-700">{memorySummary.appLearnedCount}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              筛查已认(免复习) <strong className="text-emerald-700">{memorySummary.screenedKnownCount}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenPhotoRecognize(
                activeGroupMeta
                  ? (`group-${activeGroupMeta.index}` as PhotoSheetHint)
                  : 'auto'
              )
            }
            data-testid="daily-open-photo-recognize-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>拍照识图录已认</span>
          </button>
          <button
            type="button"
            onClick={onOpenScreener}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3.5 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>快速筛查已认字</span>
          </button>
          {onOpenLearnedHistory && (
            <button
              type="button"
              onClick={onOpenLearnedHistory}
              data-testid="daily-open-learned-history-btn"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#157A6E] hover:text-[#157A6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="h-3.5 w-3.5" />
              <span>往期学过的字</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPrintCheckIn}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/30 bg-teal-50/70 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>800字打卡海报</span>
          </button>
          <button
            type="button"
            onClick={handlePrintCurrent}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{mastery === 'unknown' ? '打印不认识的字' : '打印识字卡'}</span>
          </button>
        </div>
      </div>

      {/* Filters & View Mode Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search + Radical Select */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="搜索800日常高频字"
                placeholder="搜汉字、拼音、词语或偏旁…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="清空汉字搜索"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              aria-label="按偏旁筛选日常800字"
              value={radicalId === 'all' ? 'all' : String(radicalId)}
              onChange={(e) =>
                setRadicalId(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
            >
              <option value="all">全部 80 个偏旁</option>
              {RADICALS_80.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.symbol} {r.name}（{r.meaningTag}）
                </option>
              ))}
            </select>
          </div>

          {/* Mastery & View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap items-center p-1 rounded-lg bg-slate-100">
              {(
                [
                  { id: 'unknown', label: `不认识 (${unknownInDailyCount})` },
                  {
                    id: 'consolidating',
                    label: `站内学·待复习 (${memorySummary.consolidatingCount})`,
                  },
                  {
                    id: 'app-learned',
                    label: `站内新学 (${memorySummary.appLearnedCount})`,
                  },
                  {
                    id: 'screened',
                    label: `筛查已认·免复习 (${memorySummary.screenedKnownCount})`,
                  },
                  { id: 'known', label: `全部已认 (${recognizedInDailyCount})` },
                  { id: 'all', label: '全部' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`daily-filter-${m.id}`}
                  onClick={() => setMastery(m.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mastery === m.id
                      ? m.id === 'unknown'
                        ? 'bg-white text-orange-700 font-semibold shadow-xs'
                        : m.id === 'consolidating' || m.id === 'app-learned'
                          ? 'bg-white text-[#157A6E] font-semibold shadow-xs'
                          : m.id === 'screened'
                            ? 'bg-white text-emerald-700 font-semibold shadow-xs'
                            : 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100">
              <button
                type="button"
                onClick={() => setViewMode('fig2')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'fig2'
                    ? 'bg-white text-orange-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>图2字帖拆解</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('wall')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'wall'
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                <span>800字总览墙</span>
              </button>
            </div>
          </div>
        </div>

        {/* 8 Curriculum Group Tabs (100 chars each) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTheme('all')}
              className={`rounded px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                theme === 'all'
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              全部 8 组 (800)
            </button>
            {DAILY_800_GROUPS.map((g) => (
              <button
                key={g.index}
                type="button"
                onClick={() => setTheme(g.theme)}
                className={`rounded px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  theme === g.theme
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                第{g.index}组·{g.theme}
              </button>
            ))}
          </div>

          {viewMode === 'wall' && (
            <button
              type="button"
              onClick={() => setWallMarkMode((v) => !v)}
              aria-pressed={wallMarkMode}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                wallMarkMode
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{wallMarkMode ? '勾画已认字模式：开启（点击字块切换）' : '在总览墙直接勾画已认字'}</span>
            </button>
          )}
        </div>

        {/* 6 Character Learning Method Filters */}
        <div
          className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs"
          aria-label="按六大字理学习方式筛选"
        >
          <span className="text-slate-500 font-medium mr-1">学法：</span>
          <button
            type="button"
            onClick={() => setLearningMethod('all')}
            className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              learningMethod === 'all'
                ? 'bg-[#157A6E] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            全部学法
          </button>
          {CHARACTER_METHOD_ORDER.map((mId) => {
            const meta = CHARACTER_METHOD_META[mId];
            return (
              <button
                key={mId}
                type="button"
                onClick={() => setLearningMethod(mId)}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  learningMethod === mId
                    ? 'bg-[#157A6E] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {meta.shortLabel} ({methodCounts[mId]})
              </button>
            );
          })}
        </div>

        {learningMethod !== 'all' && (
          <p className="text-xs text-teal-900 bg-teal-50/60 border border-teal-100 rounded-lg px-3 py-2">
            <strong className="font-semibold">
              {CHARACTER_METHOD_META[learningMethod].fullName}：
            </strong>
            {CHARACTER_METHOD_META[learningMethod].tagline}（当前命中{' '}
            <span className="tabular-nums font-bold">{filtered.length}</span> 字）
          </p>
        )}

        {activeGroupMeta && (
          <p className="text-xs text-slate-500 pt-1">
            当前分组：<strong className="text-slate-800">{activeGroupMeta.fullTitle}</strong>（筛选命中{' '}
            <span className="tabular-nums font-semibold text-orange-700">{filtered.length}</span> 字）
          </p>
        )}
      </div>

      {/* Fig 2 Banner */}
      {filtered.length > 0 && (
        <Fig2HeaderBanner
          radicalSymbol={bannerRad1.symbol}
          shortMeaning={bannerRad1.shortMeaning}
          secondaryRadicalSymbol={bannerRad2?.symbol}
          secondaryShortMeaning={bannerRad2?.shortMeaning}
        />
      )}

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-14 px-6 text-center">
          <p className="text-base font-semibold text-slate-800">
            {mastery === 'unknown' && recognizedInDailyCount === DAILY_800_CHARACTERS.length
              ? '太棒啦！日常 800 高频字孩子都已经认识了！'
              : mastery === 'known' && recognizedInDailyCount === 0
                ? '还没有标记孩子认识的字'
                : '当前筛选条件下暂无待学汉字'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {mastery === 'known' && recognizedInDailyCount === 0
              ? '点击“快速筛查已认字”勾选或用 80 字快速摸底测一测孩子认识的字'
              : '您可以切换查看全部 800 字或调整筛选条件'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {mastery === 'known' && recognizedInDailyCount === 0 && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenPhotoRecognize('auto')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  <span>拍照识图录入</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenScreener}
                  className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 cursor-pointer"
                >
                  去快速筛查已认字
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTheme('all');
                setRadicalId('all');
                setLearningMethod('all');
                setMastery('all');
              }}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 cursor-pointer"
            >
              查看全部 800 字
            </button>
          </div>
        </div>
      ) : viewMode === 'fig2' ? (
        <div className="space-y-3">
          {visibleChars.map((item) => (
            <CharacterRowFig2
              key={item.id}
              item={item}
              gridStyle={gridStyle}
              showRank={true}
              isTraced={tracedChars.has(item.char)}
              isRecognized={recognizedChars.has(item.char)}
              memoryStatus={getCharMemoryStatus(item.char, progress)}
              onToggleRecognized={() => onToggleRecognized(item.char)}
              onSpeak={() => onSpeakText(`${item.char}，${item.word}。${item.mnemonic}`)}
              onPractice={() => onPracticeChar(item.char, item.radicalId)}
              onJumpToRadical={onJumpToRadical}
            />
          ))}

          {pageSize < filtered.length && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPageSize((n) => Math.min(n + 30, filtered.length))}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                继续展开 30 字（剩余 {filtered.length - pageSize} 字）
              </button>
              <button
                type="button"
                onClick={() => setPageSize((n) => Math.min(n + 100, filtered.length))}
                className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 cursor-pointer"
              >
                再展开 100 字（当前已展 {pageSize} / {filtered.length}）
              </button>
            </div>
          )}
        </div>
      ) : (
        /* 800-Character Wall View (paginated in 100-char groups for crisp SVG speed) */
        <div className="space-y-4">
          <div
            className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-10 gap-2.5"
            data-testid="daily-300-wall"
          >
            {visibleChars.map((item) => {
              const done = tracedChars.has(item.char);
              const known = recognizedChars.has(item.char);
              const memStatus = getCharMemoryStatus(item.char, progress);
              const isNeedsReview = memStatus.kind === 'needs-review';
              const isConsolidating = memStatus.kind === 'consolidating';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    wallMarkMode
                      ? onToggleRecognized(item.char)
                      : onPracticeChar(item.char, item.radicalId)
                  }
                  aria-label={
                    wallMarkMode
                      ? `${item.char}，点击切换${known ? '不认识' : '已认识'}`
                      : `日常第${item.rank}字：${item.char}，偏旁${item.radicalSymbol}，词语${item.word}，${memStatus.label}`
                  }
                  className={`group relative flex flex-col items-center rounded-xl border p-2 transition-all hover:border-orange-500 hover:shadow-xs cursor-pointer ${
                    isNeedsReview
                      ? 'border-amber-400 bg-amber-50/70'
                      : isConsolidating
                        ? 'border-teal-300 bg-teal-50/45'
                        : done || known
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : 'border-slate-200 bg-[#FFFBF2]'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                    <span>{item.rank}</span>
                    <span className="font-semibold text-[#C62828]">{item.radicalSymbol}</span>
                  </div>
                  <span className="text-[11px] font-bold text-[#EA580C] mt-0.5 leading-none">
                    {item.pinyin}
                  </span>
                  <div className="my-1">
                    <HanziSvgGlyph
                      char={item.char}
                      size={46}
                      mode="solid"
                      dualColor={true}
                      gridStyle="none"
                    />
                  </div>
                  <span className="text-[11px] text-slate-700 truncate max-w-full">
                    {item.word}
                  </span>
                  {isNeedsReview ? (
                    <span className="mt-0.5 rounded bg-amber-200/90 px-1 text-[9px] font-bold text-amber-950 leading-tight">
                      待复现
                    </span>
                  ) : isConsolidating ? (
                    <span className="mt-0.5 rounded bg-teal-100 px-1 text-[9px] font-bold text-teal-900 leading-tight">
                      学Lv{memStatus.stage}
                    </span>
                  ) : memStatus.kind === 'mastered' && memStatus.origin === 'app-learned' ? (
                    <span className="mt-0.5 rounded bg-emerald-100 px-1 text-[9px] font-bold text-emerald-900 leading-tight">
                      学成
                    </span>
                  ) : known ? (
                    <span className="mt-0.5 rounded bg-slate-100 px-1 text-[9px] font-semibold text-slate-600 leading-tight">
                      筛查
                    </span>
                  ) : null}
                  {(done || known) && !isConsolidating && !isNeedsReview && (
                    <CheckCircle2 className="absolute -top-1.5 -right-1.5 h-4 w-4 text-emerald-600 bg-white rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          {wallPageSize < filtered.length && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setWallPageSize((n) => Math.min(n + 100, filtered.length))}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                继续展开 100 字（已显示 {wallPageSize} / {filtered.length} 字）
              </button>
              <button
                type="button"
                onClick={() => setWallPageSize(filtered.length)}
                className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                展开全部 {filtered.length} 字
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
