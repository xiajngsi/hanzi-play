import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Gamepad2,
  History,
  Layers,
  ListChecks,
  Printer,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  AppTab,
  BedtimeStory,
  CharacterLearningMethod,
  LearningProgress,
  OverviewSubTab,
  ReadingSubTab,
  WorkshopSubTab,
} from '../types/literacy';
import { RADICALS_80, RADICALS_FEATURED_ORDER } from '../data/radicals80';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { ALL_WORD_BUILDER_CHARS } from '../data/wordBuilderFamilies';
import { PATENT_OVERVIEW, PEDAGOGY_PRINCIPLES } from '../data/pedagogyData';
import {
  CHARACTER_METHOD_META,
  CHARACTER_METHOD_ORDER,
  getCharacterMethodProfile,
} from '../utils/characterMethodEngine';
import { planNextStoryRecipe, summarizeMemoryProgress } from '../utils/memoryEngine';
import {
  buildGlobalVocabSnapshot,
  buildMethodVocabBreakdown,
  pickGlobalRecommendedRadical,
  pickGlobalTodayTargets,
  pickRecommendedPrintableStory,
} from '../utils/globalVocabEngine';
import { HanziSvgGlyph } from './HanziSvgGlyph';
import { LearnedHistoryPanel } from './LearnedHistoryPanel';
import { buildLearnedCharHistory, summarizeLearnedHistory } from '../utils/learnedHistoryEngine';

interface OverviewHubViewProps {
  subTab: OverviewSubTab;
  onChangeSubTab: (next: OverviewSubTab) => void;
  progress: LearningProgress;
  stories: BedtimeStory[];
  activeStoryId?: string;
  onNavigateTab: (tab: AppTab, subTab?: string) => void;
  onJumpToRadical: (radicalId: number, openReading?: boolean) => void;
  onJumpToDailyMethod: (method: CharacterLearningMethod) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onToggleRecognized: (char: string) => void;
  onMarkRecognized: (char: string) => void;
  onReinforceChar: (char: string, source: 'story' | 'cosmic' | 'practice') => void;
  onFlagNeedsReview: (char: string) => void;
  onOpenStory: (storyId: string) => void;
  onSpeakText: (text: string) => void;
  onOpenScreener: () => void;
  onOpenPhotoRecognize: () => void;
  onOpenPrintCheckIn: () => void;
  onOpenPrintStory?: (storyId: string) => void;
}

export const OverviewHubView: React.FC<OverviewHubViewProps> = ({
  subTab,
  onChangeSubTab,
  progress,
  stories,
  activeStoryId,
  onNavigateTab,
  onJumpToRadical,
  onJumpToDailyMethod,
  onPracticeChar,
  onToggleRecognized,
  onMarkRecognized,
  onReinforceChar,
  onFlagNeedsReview,
  onOpenStory,
  onSpeakText,
  onOpenScreener,
  onOpenPhotoRecognize,
  onOpenPrintCheckIn,
  onOpenPrintStory,
}) => {
  const recognizedSet = useMemo(
    () => new Set(progress.recognizedChars),
    [progress.recognizedChars]
  );

  // Single Source of Truth global vocab snapshot shared across all Overview widgets
  const globalVocab = useMemo(
    () => buildGlobalVocabSnapshot(DAILY_800_CHARACTERS, progress),
    [progress]
  );

  const completedStoriesCount = useMemo(
    () =>
      stories.filter(
        (s) =>
          s.completedChecks.fingerRead ||
          s.completedChecks.spottedChars ||
          s.completedChecks.retold
      ).length,
    [stories]
  );

  const radicalRec = useMemo(
    () => pickGlobalRecommendedRadical(progress, RADICALS_FEATURED_ORDER),
    [progress]
  );
  const todayRadical = radicalRec.radical;

  const todayTargets = useMemo(
    () => pickGlobalTodayTargets(DAILY_800_CHARACTERS, progress, 5),
    [progress]
  );

  const memorySummary = useMemo(
    () => summarizeMemoryProgress(DAILY_800_CHARACTERS, progress),
    [progress]
  );

  const historySummary = useMemo(() => {
    const items = buildLearnedCharHistory(DAILY_800_CHARACTERS, progress, stories);
    return summarizeLearnedHistory(items, progress, stories);
  }, [progress, stories]);

  const nextStoryRecipe = useMemo(
    () => planNextStoryRecipe(DAILY_800_CHARACTERS, progress, { targetCount: 5, stories }),
    [progress, stories]
  );

  const printableStoryRec = useMemo(
    () => pickRecommendedPrintableStory(stories, activeStoryId, progress),
    [stories, activeStoryId, progress]
  );
  const activePrintableStory = printableStoryRec.story;
  const tonightStory = useMemo(
    () => stories.find((s) => !s.settledAt) ?? activePrintableStory ?? stories[0] ?? null,
    [stories, activePrintableStory]
  );

  const methodBreakdown = useMemo(
    () => buildMethodVocabBreakdown(DAILY_800_CHARACTERS, progress, 3),
    [progress]
  );

  return (
    <div className="space-y-6">
      {/* Unified Header with Clean 3-Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
            {subTab === 'roadmap'
              ? '幼升小结构识字 · 学习总览'
              : subTab === 'history'
                ? '往期学过的字 · 复习回看档案'
                : '教学理念、发明专利与六大字理体系'}
          </h1>
          <p className="text-sm text-slate-600">
            {subTab === 'roadmap'
              ? '偏旁懂造字 → 800字按法学 → 语境真阅读 → 拼字固记忆，科学四步闭环一目了然'
              : subTab === 'history'
                ? '按学习日期、往期绘本与艾宾浩斯记忆阶段回看学过的汉字，支持一键遮住拼音亲子抽查'
                : '系统依据发明专利 CN101441821A 与六大儿童识字教育科学理论构建，让每一次陪伴都有据可循'}
          </p>
        </div>

        {subTab === 'pedagogy' ? (
          <button
            type="button"
            data-testid="pedagogy-back-to-overview-btn"
            onClick={() => onChangeSubTab('roadmap')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#157A6E] hover:text-[#157A6E] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回学习总览</span>
          </button>
        ) : (
          <div
            className="inline-flex flex-wrap items-center p-1 rounded-xl bg-slate-200/70 self-start sm:self-auto"
            role="tablist"
            aria-label="总览模式切换"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'roadmap'}
              data-testid="overview-subtab-roadmap"
              onClick={() => onChangeSubTab('roadmap')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'roadmap'
                  ? 'bg-white text-[#157A6E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>今日学习路线</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'history'}
              data-testid="overview-subtab-history"
              onClick={() => onChangeSubTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'history'
                  ? 'bg-white text-[#157A6E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>
                往期学过的字
                {historySummary.appLearnedCount > 0 && (
                  <span className="ml-1 tabular-nums opacity-80">
                    ({historySummary.appLearnedCount})
                  </span>
                )}
              </span>
            </button>
          </div>
        )}
      </div>

      {subTab === 'history' ? (
        <LearnedHistoryPanel
          progress={progress}
          stories={stories}
          onSpeakText={onSpeakText}
          onPracticeChar={onPracticeChar}
          onReinforceChar={onReinforceChar}
          onFlagNeedsReview={onFlagNeedsReview}
          onOpenStory={onOpenStory}
          onNavigateTab={onNavigateTab}
          onOpenScreener={onOpenScreener}
        />
      ) : subTab === 'roadmap' ? (
        <div className="space-y-6">
          {/* Tonight 10-Minute Actionable Learning Loop */}
          <section
            aria-label="今晚 10 分钟学习闭环"
            data-testid="tonight-10min-loop"
            className="rounded-2xl border border-teal-200 bg-white p-4 sm:p-5 shadow-xs space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#157A6E]" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  今晚 10 分钟亲子识字闭环
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                不用挑菜单，每天按这 3 步陪读最省心
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Step 1: 2 Min Warmup */}
              <button
                type="button"
                data-testid="tonight-step-1-btn"
                onClick={() =>
                  memorySummary.totalDueReviewCount > 0
                    ? onChangeSubTab('history')
                    : onJumpToRadical(todayRadical.id, false)
                }
                className="group rounded-xl border border-amber-200/90 bg-[#FFFDF7] px-4 py-3 text-left hover:border-[#157A6E] transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-bold text-amber-800">
                    ① 温故热身 · 2 分钟
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {memorySummary.totalDueReviewCount > 0
                      ? `抽查 ${memorySummary.totalDueReviewCount} 个到期复习字`
                      : `认 1 个偏旁「${todayRadical.symbol} ${todayRadical.name}」`}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {memorySummary.totalDueReviewCount > 0
                      ? '去往期档案快速过一遍卡壳字'
                      : `${todayRadical.meaningTag} · 看图记住一串字`}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#157A6E] shrink-0" />
              </button>

              {/* Step 2: 5 Min Story Reading */}
              <button
                type="button"
                data-testid="tonight-step-2-btn"
                onClick={() =>
                  tonightStory
                    ? onOpenStory(tonightStory.id)
                    : onNavigateTab('reading', 'bedtime')
                }
                className="group rounded-xl border-2 border-[#157A6E]/40 bg-teal-50/45 px-4 py-3 text-left hover:border-[#157A6E] transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-bold text-[#157A6E]">
                    ② 语境读绘本 · 5 分钟
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {tonightStory ? `读《${tonightStory.title}》` : '读 1 篇分级绘本'}
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    指读 + 30秒换词抽查 + 一键结算
                  </div>
                </div>
                <BookOpen className="h-4 w-4 text-[#157A6E] shrink-0" />
              </button>

              {/* Step 3: 3 Min Game Consolidation */}
              <button
                type="button"
                data-testid="tonight-step-3-btn"
                onClick={() => onNavigateTab('cosmic')}
                className="group rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-left hover:border-[#157A6E] hover:bg-white transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-bold text-slate-600">
                    ③ 游戏收尾 · 3 分钟
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate">
                    玩 1 局深海钓鱼 / 偏旁消消乐
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    脱离图文听音辨字，开心收尾
                  </div>
                </div>
                <Gamepad2 className="h-4 w-4 text-slate-400 group-hover:text-[#157A6E] shrink-0" />
              </button>
            </div>
          </section>

          {/* 4-Stage Learning Loop KPI Strip */}
          <section
            aria-label="四步识字闭环进度"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {[
              {
                step: '01 · 识偏旁懂造字',
                title: '80个核心偏旁',
                metric: `${radicalRec.radicalsEffectivelyMasteredCount} / ${RADICALS_80.length}`,
                sub:
                  radicalRec.radicalsRemainingCount > 0
                    ? `还剩 ${radicalRec.radicalsRemainingCount} 个偏旁有生字待学 · 已打卡 ${progress.masteredRadicals.length} 个`
                    : '全部 80 个偏旁旗下生字已掌握！',
                pct: Math.round(
                  (radicalRec.radicalsEffectivelyMasteredCount / RADICALS_80.length) * 100
                ),
                tab: 'radicals' as AppTab,
              },
              {
                step: '02 · 筛熟字按法学',
                title: '日常 800 高频字',
                metric: `已会 ${globalVocab.knownCount} / 800`,
                sub:
                  globalVocab.unknownCount > 0
                    ? `筛查已认 ${globalVocab.screenedKnownCount}（免复习）· 站内新学 ${globalVocab.appLearnedCount} · 待学 ${globalVocab.unknownCount}`
                    : `全部 800 字已认识（筛查 ${globalVocab.screenedKnownCount} · 站内学 ${globalVocab.appLearnedCount}）`,
                pct: Math.round((globalVocab.knownCount / 800) * 100),
                tab: 'daily300' as AppTab,
              },
              {
                step: '03 · 进语境真阅读',
                title: '识字微阅读',
                metric: `已读完 ${Math.max(memorySummary.completedStoryCount, completedStoriesCount)} 篇`,
                sub:
                  memorySummary.totalDueReviewCount > 0
                    ? `${memorySummary.totalDueReviewCount} 字到期复习 · 书架共 ${stories.length} 篇`
                    : `打印阅读 + 默认结算 · 书架共 ${stories.length} 篇`,
                pct: Math.min(
                  100,
                  Math.round(
                    (Math.max(memorySummary.completedStoryCount, completedStoriesCount) /
                      Math.max(1, stories.length)) *
                      100
                  )
                ),
                tab: 'reading' as AppTab,
              },
              {
                step: '04 · 动手拼字游戏',
                title: '拼字工坊',
                metric: `已拼 ${progress.builtWordChars.length} / ${ALL_WORD_BUILDER_CHARS.length}`,
                sub: '18组字族魔方 · 拼出新字记住一串字',
                pct: Math.min(
                  100,
                  Math.round((progress.builtWordChars.length / ALL_WORD_BUILDER_CHARS.length) * 100)
                ),
                tab: 'workshop' as AppTab,
              },
            ].map((card) => (
              <button
                key={card.step}
                type="button"
                onClick={() => onNavigateTab(card.tab)}
                className="group rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-[#157A6E] transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium">{card.step}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#157A6E] transition-colors" />
                  </div>
                  <div className="text-base font-bold text-slate-900">{card.title}</div>
                  <div className="text-xl font-extrabold text-[#157A6E] tabular-nums">
                    {card.metric}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#157A6E] transition-all"
                      style={{ width: `${Math.max(card.pct, 4)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">{card.sub}</p>
                </div>
              </button>
            ))}
          </section>

          {/* PHASE 3: Today's Printable Story Plan (Ebbinghaus Spaced-Repetition Dashboard) */}
          <section
            aria-label="今日待打印绘本计划"
            data-testid="overview-print-plan-card"
            className="rounded-2xl border-2 border-teal-200/90 bg-gradient-to-r from-teal-50/55 via-white to-amber-50/45 p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#157A6E]">
                  <span>纸质打印阅读闭环 · 艾宾浩斯记忆引擎（仅复现站内新学字）</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="tabular-nums text-slate-600">
                    已读完 <strong className="text-slate-900">{memorySummary.completedStoryCount}</strong> 篇 · 站内巩固中{' '}
                    <strong className="text-amber-700">{memorySummary.totalConsolidatingCount}</strong> 字
                    {memorySummary.totalDueReviewCount > 0 && (
                      <span>（{memorySummary.totalDueReviewCount} 字到期复习）</span>
                    )}{' '}
                    · 站内学成 <strong className="text-emerald-700">{memorySummary.totalAppLearnedMasteredCount}</strong> 字 · 筛查已认{' '}
                    <strong className="text-slate-700">{memorySummary.totalScreenedKnownCount}</strong> 字（免复习）
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  下一篇待打印绘本推荐：第 {nextStoryRecipe.nextIssueNumber} 篇
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  {nextStoryRecipe.isAllMasteredReview
                    ? '太棒了！800 高频字已全部认识，以下为巩固温习配字，可继续生成绘本保持语感。'
                    : nextStoryRecipe.reviewItems.length > 0
                      ? `已从站内新学字中编入 ${nextStoryRecipe.reviewItems.length} 个艾宾浩斯到期复习字 + ${nextStoryRecipe.newItems.length} 个不会的新生字（快速筛查的 ${memorySummary.totalScreenedKnownCount} 字不进复习）。`
                      : `已从全局剩余 ${globalVocab.unknownCount} 个不会的生字中选好 ${nextStoryRecipe.newItems.length} 字；读完结算后自动进入艾宾浩斯复习（筛查已认字免复习）。`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigateTab('reading', 'bedtime')}
                  data-testid="overview-go-generate-next-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#157A6E] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>去生成第 {nextStoryRecipe.nextIssueNumber} 篇并打印</span>
                </button>
                {activePrintableStory && onOpenPrintStory && !printableStoryRec.isReviewOnly && (
                  <button
                    type="button"
                    onClick={() => onOpenPrintStory(activePrintableStory.id)}
                    data-testid="overview-print-current-story-btn"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-orange-800 hover:bg-orange-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    <span>
                      打印《{activePrintableStory.title}》（含 {printableStoryRec.unlearnedTargetCount}{' '}
                      生字）
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div
              className="flex flex-wrap items-center gap-2 pt-2 border-t border-teal-100/80"
              data-testid="overview-next-recipe-chips"
            >
              <span className="text-xs font-semibold text-slate-600 mr-1">下篇配字预览：</span>
              {nextStoryRecipe.reviewItems.map((rev) => (
                <span
                  key={`ov-rev-${rev.item.char}`}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                    rev.reason === 'stuck'
                      ? 'border-amber-400 bg-amber-100/80 text-amber-950'
                      : 'border-teal-300 bg-teal-50 text-teal-950'
                  }`}
                >
                  <span className="font-kai text-base font-bold leading-none">{rev.item.char}</span>
                  <span className="text-[10px] font-bold">{rev.badgeLabel}</span>
                </span>
              ))}
              {nextStoryRecipe.newItems.map((item) => (
                <span
                  key={`ov-new-${item.char}`}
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
          </section>

          {/* Main 2-Column Workspace: Left Today's Plan + Right Quick Tools & 6-Method Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Zone (7 cols): Today's Recommended Radical & 5 Target Characters */}
            <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col gap-6">
              {/* Today's Featured Radical (auto-skips radicals whose chars are all known!) */}
              <div className="space-y-3" data-testid="overview-today-radical-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    今日推荐精学偏旁
                  </h2>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {radicalRec.allKnown
                      ? '全部偏旁生字已会 · 温故复习'
                      : `已自动跳过全会偏旁 · 本偏旁还剩 ${radicalRec.unlearnedChars.length}/${radicalRec.totalCount} 字未认`}
                  </span>
                </div>

                <div className="rounded-xl border border-orange-200 bg-[#FFFBF2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="min-w-[76px] min-h-[76px] px-2 py-2 rounded-xl border-2 border-[#EA580C] bg-white flex flex-col items-center justify-center shrink-0">
                      <span className="font-kai text-3xl font-bold text-[#C62828] leading-none">
                        {todayRadical.symbol}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1.5 leading-tight text-center">
                        {todayRadical.pinyin}
                      </span>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-bold text-slate-900">
                        <span>{todayRadical.name}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-[#C2410C]">{todayRadical.meaningTag}</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">
                        {todayRadical.story}
                      </p>
                      <div
                        className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 pt-0.5"
                        data-testid="overview-radical-unlearned-chips"
                      >
                        <span className="font-medium text-orange-800">
                          {radicalRec.allKnown ? '温习字：' : '待学生字：'}
                        </span>
                        {(radicalRec.allKnown
                          ? radicalRec.allChars.slice(0, 4)
                          : radicalRec.unlearnedChars.slice(0, 5)
                        ).map((item) => {
                          const known = recognizedSet.has(item.char);
                          return (
                            <button
                              key={item.char}
                              type="button"
                              onClick={() => onToggleRecognized(item.char)}
                              title={`${item.char}(${item.word}) · ${
                                known ? '已认识，点击取消' : '还没认识，点击标记已会'
                              }`}
                              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-medium transition-colors cursor-pointer ${
                                known
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-white text-slate-900 border border-orange-300 hover:border-emerald-400 hover:bg-emerald-50/40'
                              }`}
                            >
                              <span className="font-kai text-xs font-bold">{item.char}</span>
                              <span className="text-[10px] opacity-80">({item.word})</span>
                              {known && <Check className="h-2.5 w-2.5 text-emerald-700" />}
                            </button>
                          );
                        })}
                        {!radicalRec.allKnown && radicalRec.unlearnedChars.length > 5 && (
                          <span className="text-[10px] text-slate-500">
                            等 {radicalRec.unlearnedChars.length} 字
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onJumpToRadical(todayRadical.id, true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#157A6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>读该偏旁短文</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToRadical(todayRadical.id, false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-orange-300 bg-white px-3.5 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>展开偏旁拆解</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Today's 5 Target Characters — strictly sourced from global unknown / due-review pool */}
              <div className="space-y-3 pt-4 border-t border-slate-100" data-testid="overview-today-targets">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {todayTargets.mode === 'all-mastered'
                        ? '今日温故复习 5 字（800 字已全部认识）'
                        : '今日建议攻克 5 个生字（仅显示不会的生字）'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      与全站生字库实时同步：已会 {globalVocab.knownCount} 字 · 不会待学{' '}
                      {globalVocab.unknownCount} 字；点「标已会」立刻换下一个不会的字
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('reading', 'bedtime')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#157A6E] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>去生成睡前故事</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  {todayTargets.targets.map(({ item, bucket, badgeLabel }) => {
                    const profile = getCharacterMethodProfile(item.char, item);
                    const isReview = bucket === 'needs-review' || bucket === 'due-review';
                    return (
                      <div
                        key={item.id}
                        data-testid={`overview-target-card-${item.char}`}
                        className={`rounded-xl border p-2.5 flex flex-col items-center text-center justify-between gap-1.5 transition-colors ${
                          bucket === 'needs-review'
                            ? 'border-amber-300 bg-amber-50/40'
                            : bucket === 'due-review'
                              ? 'border-teal-300 bg-teal-50/35'
                              : 'border-slate-200 bg-[#FFFDFA]'
                        }`}
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span
                            className={`text-[10px] font-bold ${
                              bucket === 'needs-review'
                                ? 'text-amber-800'
                                : bucket === 'due-review'
                                  ? 'text-teal-800'
                                  : 'text-[#C2410C]'
                            }`}
                          >
                            {badgeLabel}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            {profile.methodLabel}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSpeakText(`${item.char}，${item.word}。${profile.focusTip}`)
                          }
                          aria-label={`朗读今日生字 ${item.char}，${item.word}`}
                          className="flex flex-col items-center cursor-pointer group"
                        >
                          <span className="text-[11px] font-bold text-orange-700 leading-none mb-1">
                            {item.pinyin}
                          </span>
                          <HanziSvgGlyph
                            char={item.char}
                            size={48}
                            mode="solid"
                            dualColor={true}
                            gridStyle="none"
                          />
                          <span className="mt-1 text-xs font-semibold text-slate-800 group-hover:text-[#157A6E]">
                            {item.word}
                          </span>
                        </button>
                        <div className="w-full pt-1 border-t border-slate-100 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => onMarkRecognized(item.char)}
                            title={
                              isReview
                                ? '已经很熟了，点击标为已会并换下一个生字'
                                : '孩子已经会了，点击标为已会并换下一个生字'
                            }
                            className="text-[11px] font-semibold inline-flex items-center gap-0.5 text-[#C2410C] hover:text-emerald-700 cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                            <span>标已会</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSpeakText(`${item.char}，${item.word}。${profile.focusTip}`)
                            }
                            className="text-[11px] text-slate-500 hover:text-[#157A6E] inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <Volume2 className="h-3 w-3" />
                            <span>读一遍</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Right Zone (5 cols): Quick Actions + 6-Method 800-Char Distribution */}
            <aside className="lg:col-span-5 flex flex-col gap-5">
              {/* Parent Quick Entry Deck */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <h2 className="text-base font-bold text-slate-900">家长高频快捷工具</h2>
                <p className="text-xs text-slate-500">
                  先同步孩子已认识的字，系统会自动减负并精准推荐每日生字与打印字帖
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenPhotoRecognize}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700/30 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    <span>拍照识图录已认</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenScreener}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition-colors cursor-pointer"
                  >
                    <ListChecks className="h-4 w-4" />
                    <span>快速筛查已认字</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('history')}
                    data-testid="overview-shortcut-history-btn"
                    className="sm:col-span-2 inline-flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/45 px-3.5 py-2.5 text-xs font-semibold text-[#157A6E] hover:bg-teal-50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <History className="h-4 w-4" />
                      <span>查看往期学过的字（按日期 / 绘本 / 记忆阶段抽查）</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPrintCheckIn}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-700/30 bg-teal-50/70 px-3 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100/80 transition-colors cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    <span>800字与偏旁打卡海报</span>
                  </button>
                </div>
              </section>

              {/* 6-Method Distribution across 800 Chars — shows dynamic UNLEARNED examples */}
              <section
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 flex-1"
                data-testid="overview-method-distribution"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">800字 · 六大字理学习法分布</h2>
                  <span className="text-xs text-slate-500">点击直达该学法不会的字</span>
                </div>
                <div className="space-y-2">
                  {CHARACTER_METHOD_ORDER.map((methodId) => {
                    const meta = CHARACTER_METHOD_META[methodId];
                    const stats = methodBreakdown[methodId];
                    const knownPct =
                      stats.totalCount > 0
                        ? Math.round((stats.knownCount / stats.totalCount) * 100)
                        : 0;
                    return (
                      <button
                        key={methodId}
                        type="button"
                        onClick={() => onJumpToDailyMethod(methodId)}
                        className="w-full rounded-xl border border-slate-100 bg-slate-50/60 hover:border-[#157A6E] hover:bg-teal-50/40 px-3 py-2 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-800">{meta.shortLabel}</span>
                          <span className="text-slate-500 tabular-nums">
                            {stats.unknownCount > 0 ? (
                              <>
                                <strong className="text-[#C2410C]">待学 {stats.unknownCount}</strong>{' '}
                                / {stats.totalCount} 字 · 待学：
                                <span className="font-kai text-slate-800 font-semibold">
                                  {stats.unlearnedPreviewChars.join(' ')}
                                </span>
                              </>
                            ) : (
                              <strong className="text-emerald-700">
                                全部 {stats.totalCount} 字已会 ✓
                              </strong>
                            )}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${knownPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </aside>
          </div>
        </div>
      ) : (
        /* SUB-TAB 2: Dedicated Pedagogy, Patent CN101441821A & 6-Method System Center */
        <div className="space-y-6" data-testid="pedagogy-center-view">
          {/* Core Patent Spotlight */}
          <section className="rounded-2xl border border-teal-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#157A6E]">
                  <span>核心发明专利依据</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono">{PATENT_OVERVIEW.code}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {PATENT_OVERVIEW.title}
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">{PATENT_OVERVIEW.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('radicals')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
              >
                <span>去体验 80 偏旁体系</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2 border-t border-slate-100">
              {PATENT_OVERVIEW.pillars.map((pillar) => (
                <div
                  key={pillar.index}
                  className="rounded-xl border border-slate-200 bg-[#FFFDFA] p-4 space-y-1.5"
                >
                  <div className="text-xs font-bold text-[#157A6E] tabular-nums">
                    {pillar.index}.
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{pillar.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{pillar.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 6 Character Learning Methods Reference */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  六大单字字理学习法（全站 800 字已逐一归类）
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  遵循汉字造字本源与儿童认知规律，每个汉字都能用最自然、最省力的方法记住
                </p>
              </div>
              <span className="text-xs text-slate-500">点击示例汉字可发声 · 点击卡片按该法进入字库</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CHARACTER_METHOD_ORDER.map((methodId, idx) => {
                const meta = CHARACTER_METHOD_META[methodId];
                const count = methodBreakdown[methodId].totalCount;
                return (
                  <div
                    key={methodId}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                        <span className="font-semibold text-[#157A6E]">0{idx + 1}. {meta.shortLabel}</span>
                        <span>覆盖 {count} / 800 字</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{meta.fullName}</h3>
                      <p className="text-xs font-medium text-slate-700 leading-relaxed">
                        {meta.tagline}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <strong className="text-slate-800">家长怎么讲：</strong>
                        {meta.howToTeach}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/70 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-slate-500">代表字：</span>
                        {meta.exampleChars.map((ch) => {
                          const known = recognizedSet.has(ch);
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => onSpeakText(ch)}
                              aria-label={`朗读示例汉字 ${ch}，${known ? '已认识' : '还没认识'}`}
                              title={`${ch}（${known ? '已认识' : '还没认识'}）`}
                              className={`inline-flex items-center gap-0.5 rounded-md border px-2 py-0.5 font-kai text-sm font-bold transition-colors cursor-pointer ${
                                known
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:border-emerald-400'
                                  : 'border-slate-200 bg-white text-slate-900 hover:border-[#157A6E] hover:text-[#157A6E]'
                              }`}
                            >
                              <span>{ch}</span>
                              {known ? (
                                <Check className="h-2.5 w-2.5 text-emerald-700" />
                              ) : (
                                <Volume2 className="h-2.5 w-2.5 text-slate-400" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => onJumpToDailyMethod(methodId)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#157A6E] hover:underline cursor-pointer"
                      >
                        <span>在 800 字库中按「{meta.shortLabel}」学习</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 6 Pedagogical & Cognitive Theories -> Module Mapping */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#157A6E]" />
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  系统应用的教育与认知科学理论（模块对照图谱）
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  每一项功能设计均对应成熟的语言学、儿童心理学或识字教研原理
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PEDAGOGY_PRINCIPLES.map((principle) => (
                <div
                  key={principle.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-teal-800">{principle.badgeLabel}</span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {principle.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {principle.coreIdea}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <strong className="text-slate-800">落地做法：</strong>
                      {principle.parentAction}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      已内嵌至对应学习模块
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateTab(
                          principle.targetTab,
                          principle.targetSubTab as ReadingSubTab | WorkshopSubTab | undefined
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#157A6E] hover:text-[#0F5E55] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <span>{principle.moduleLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
