import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  FileArchive,
  GitCompareArrows,
  ListChecks,
  Printer,
  Scissors,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type {
  LearningProgress,
  RadicalCategory,
  RadicalItem,
  StartStroke,
} from '../types/literacy';
import { RADICALS_80, RADICALS_FEATURED_ORDER } from '../data/radicals80';
import { getCharactersForRadical } from '../data/characters300';
import { PATENT_CHANTS } from '../data/chants';
import { filterRadicals } from '../utils/literacyEngine';
import { prefetchHanziBatch } from '../services/hanziDataClient';
import { makeIllustrationKey } from '../services/illustrationStore';
import { RadicalCardFig1 } from './RadicalCardFig1';
import { CharacterRowFig2, Fig2HeaderBanner } from './CharacterRowFig2';
import { RadicalMicroReadingPanel } from './RadicalMicroReadingPanel';
import { RadicalCraftStudioView } from './RadicalCraftStudioView';
import { ConfusableRadicalsPanel } from './ConfusableRadicalsPanel';
import { RadicalQuizPanel } from './RadicalQuizPanel';

interface RadicalsViewProps {
  progress: LearningProgress;
  gridStyle: 'tianzige' | 'mizige';
  masteredRadicals: Set<number>;
  tracedChars: Set<string>;
  recognizedChars: Set<string>;
  customImages: Record<string, string>;
  generatingMap: Record<string, boolean>;
  imageErrorMap: Record<string, string>;
  focusRadicalId?: number | null;
  focusRadicalReading?: boolean;
  focusRadicalSignal?: number;
  generatingRadicalStory?: boolean;
  radicalStoryError?: string | null;
  lastGeneratedStoryTitle?: string | null;
  onToggleMastered: (radicalId: number) => void;
  onToggleRecognized: (char: string) => void;
  onOpenScreener: () => void;
  onOpenPhotoRecognize: () => void;
  onSpeakText: (text: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onPrintSingleRadical: (radicalId: number) => void;
  onOpenPrintCheckIn: () => void;
  onDownloadAllRadicals: () => void;
  onRegenerateImage: (radical: RadicalItem, slot: 'origin' | 'scene') => void;
  onResetImage: (radicalId: number, slot: 'origin' | 'scene') => void;
  onGenerateAiRadicalStory: (radical: RadicalItem) => void;
  onOpenBedtimeStory: () => void;
  onOpenPedagogyCenter: () => void;
}

const CATEGORIES: Array<RadicalCategory | 'all'> = [
  'all',
  '自然山水',
  '人体动作',
  '动物植物',
  '生活器物',
  '方位门户',
  '心理语言',
];

const START_STROKES: Array<StartStroke | 'all'> = ['all', '一', '丨', '丿', '丶', '乙'];
const STROKE_GROUPS: Array<'all' | '2' | '3' | '4' | '5+'> = ['all', '2', '3', '4', '5+'];

export const RadicalsView: React.FC<RadicalsViewProps> = ({
  progress,
  gridStyle,
  masteredRadicals,
  tracedChars,
  recognizedChars,
  customImages,
  generatingMap,
  imageErrorMap,
  focusRadicalId,
  focusRadicalReading,
  focusRadicalSignal = 0,
  generatingRadicalStory = false,
  radicalStoryError = null,
  lastGeneratedStoryTitle = null,
  onToggleMastered,
  onToggleRecognized,
  onOpenScreener,
  onOpenPhotoRecognize,
  onSpeakText,
  onPracticeChar,
  onPrintSingleRadical,
  onOpenPrintCheckIn,
  onDownloadAllRadicals,
  onRegenerateImage,
  onResetImage,
  onGenerateAiRadicalStory,
  onOpenBedtimeStory,
  onOpenPedagogyCenter,
}) => {
  const [subTab, setSubTab] = useState<'catalog' | 'confusable' | 'quiz' | 'crafts'>('catalog');
  const [craftRadicalId, setCraftRadicalId] = useState<number | null>(null);
  const [sortMode, setSortMode] = useState<'featured' | 'patent'>('featured');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<RadicalCategory | 'all'>('all');
  const [startStroke, setStartStroke] = useState<StartStroke | 'all'>('all');
  const [strokeGroup, setStrokeGroup] = useState<'all' | '2' | '3' | '4' | '5+'>('all');
  const [mastery, setMastery] = useState<'all' | 'mastered' | 'unmastered'>('all');
  const [onlyWithUnknown, setOnlyWithUnknown] = useState(false);
  const [hideKnownRows, setHideKnownRows] = useState(true);
  const [expandedRadicalId, setExpandedRadicalId] = useState<number | null>(null);
  const [drawerMode, setDrawerMode] = useState<'fig2' | 'reading'>('fig2');
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    if (!focusRadicalId || focusRadicalSignal <= 0) return;
    setSubTab('catalog');
    setSearch('');
    setCategory('all');
    setStartStroke('all');
    setStrokeGroup('all');
    setMastery('all');
    setOnlyWithUnknown(false);
    setExpandedRadicalId(focusRadicalId);
    setDrawerMode(focusRadicalReading ? 'reading' : 'fig2');
    const idx = (sortMode === 'featured' ? RADICALS_FEATURED_ORDER : RADICALS_80).findIndex(
      (r) => r.id === focusRadicalId
    );
    if (idx >= 0) {
      setVisibleCount((prev) => Math.max(prev, idx + 4));
    }
    window.setTimeout(() => {
      const targetEl = document.getElementById(`radical-card-wrap-${focusRadicalId}`);
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, [focusRadicalId, focusRadicalReading, focusRadicalSignal, sortMode]);

  const baseList = sortMode === 'featured' ? RADICALS_FEATURED_ORDER : RADICALS_80;

  const radicalsWithUnknownChars = useMemo(() => {
    const ids = new Set<number>();
    for (const r of RADICALS_80) {
      const rows = getCharactersForRadical(r.id);
      if (rows.some((row) => !recognizedChars.has(row.char))) {
        ids.add(r.id);
      }
    }
    return ids;
  }, [recognizedChars]);

  const filtered = useMemo(
    () =>
      filterRadicals(baseList, {
        search,
        category,
        startStroke,
        strokeGroup,
        mastery,
        masteredIds: masteredRadicals,
        onlyWithUnknownChars: onlyWithUnknown,
        radicalsWithUnknownChars,
      }),
    [
      baseList,
      search,
      category,
      startStroke,
      strokeGroup,
      mastery,
      masteredRadicals,
      onlyWithUnknown,
      radicalsWithUnknownChars,
    ]
  );

  const visibleList = filtered.slice(0, visibleCount);

  // Prefetch stroke JSON for visible radicals and any expanded radical's Fig-2 chars
  useEffect(() => {
    const chars: string[] = [];
    for (const r of visibleList) {
      chars.push(r.writerChar ?? r.symbol);
    }
    if (expandedRadicalId !== null) {
      const rows = getCharactersForRadical(expandedRadicalId);
      rows.forEach((row) => chars.push(row.char));
    }
    if (chars.length > 0) {
      prefetchHanziBatch(chars);
    }
  }, [visibleList, expandedRadicalId]);

  const hasActiveFilter =
    search.trim() !== '' ||
    category !== 'all' ||
    startStroke !== 'all' ||
    strokeGroup !== 'all' ||
    mastery !== 'all' ||
    onlyWithUnknown;

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setStartStroke('all');
    setStrokeGroup('all');
    setMastery('all');
    setOnlyWithUnknown(false);
  };

  return (
    <div className="space-y-5">
      {/* Compact Editorial Intro & Progress Strip */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-baseline lg:justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
              80个幼升小常用偏旁图解教程
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              依据专利 CN101441821A《汉字结构快速识字法》编排 · 点击偏旁卡展开图2双色拆解、听故事、练笔顺或单页打印
            </p>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-600 tabular-nums shrink-0">
            <span>
              已掌握偏旁 <strong className="text-teal-800">{masteredRadicals.size}</strong> / 80
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              当前筛选 <strong className="text-slate-900">{filtered.length}</strong> 个
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPhotoRecognize}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>拍照录已认</span>
          </button>
          <button
            type="button"
            onClick={onOpenScreener}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>筛查已认字 ({recognizedChars.size})</span>
          </button>
          <button
            type="button"
            onClick={onOpenPrintCheckIn}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/30 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>偏旁打卡海报</span>
          </button>
          <button
            type="button"
            onClick={onDownloadAllRadicals}
            data-testid="btn-download-all-radicals"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileArchive className="h-3.5 w-3.5" />
            <span>下载全部偏旁打印资料</span>
          </button>
        </div>
      </div>

      {/* Sub-tab Switcher inside 80偏旁: Catalog / Confusable / Quiz / Crafts */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div
          role="tablist"
          aria-label="80偏旁视图切换"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'catalog'}
            data-testid="radicals-subtab-catalog"
            onClick={() => setSubTab('catalog')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'catalog'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            80偏旁图解
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'confusable'}
            data-testid="radicals-subtab-confusable"
            onClick={() => setSubTab('confusable')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'confusable'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>易混偏旁辨析</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'quiz'}
            data-testid="radicals-subtab-quiz"
            onClick={() => setSubTab('quiz')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'quiz'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>偏旁小闯关</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'crafts'}
            data-testid="radicals-subtab-crafts"
            onClick={() => setSubTab('crafts')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'crafts'
                ? 'bg-white text-[#157A6E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scissors className="h-3.5 w-3.5" />
            <span>手工教具打印</span>
          </button>
        </div>

        <span className="text-xs text-slate-500">
          {subTab === 'crafts'
            ? '适配 Epson L4266 · 支持抽拉卡 1 页合打 / 4 条替换拉条 / 转盘 / 磁贴'
            : subTab === 'confusable'
              ? '12 组最易写错偏旁对比口诀 + 1 键打印 A4 速查表'
              : subTab === 'quiz'
                ? '看偏旁猜生字 + 听音找偏旁 · 2 分钟检验迁移识字力'
                : '点开任意偏旁可展开图 2 双色拆解或制作专属抽拉卡'}
        </span>
      </div>

      {subTab === 'crafts' ? (
        <RadicalCraftStudioView
          progress={progress}
          initialRadicalId={craftRadicalId}
          customImages={customImages}
          onSpeakText={onSpeakText}
          onDownloadAllRadicals={onDownloadAllRadicals}
        />
      ) : subTab === 'confusable' ? (
        <ConfusableRadicalsPanel onSpeakText={onSpeakText} />
      ) : subTab === 'quiz' ? (
        <RadicalQuizPanel
          masteredRadicals={Array.from(masteredRadicals)}
          onSpeakText={onSpeakText}
        />
      ) : (
        <>
          {/* Filter & Sort Toolbar */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(24);
              }}
              aria-label="搜索偏旁名称、拼音或例字"
              placeholder="搜偏旁、拼音或例字（如：三点水、门、问、山）…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="清空搜索"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Sort Mode + Mastery Segmented Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100">
              <button
                type="button"
                onClick={() => setSortMode('featured')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortMode === 'featured'
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                启蒙高频序
              </button>
              <button
                type="button"
                onClick={() => setSortMode('patent')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortMode === 'patent'
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                专利笔画序 (1-80)
              </button>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100">
              {(
                [
                  { id: 'all', label: '全部' },
                  { id: 'unmastered', label: '未学' },
                  { id: 'mastered', label: '已学会' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMastery(m.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mastery === m.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary Filter Rows: Semantic Family + Patent Stroke & Start Stroke */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-slate-500 font-medium mr-1">主题：</span>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat === 'all' ? '全部' : cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="text-slate-500 font-medium mr-1">笔画：</span>
            {STROKE_GROUPS.map((sg) => (
              <button
                key={sg}
                type="button"
                onClick={() => setStrokeGroup(sg)}
                className={`rounded px-2 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  strokeGroup === sg
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {sg === 'all' ? '不限' : sg === '5+' ? '5画+' : `${sg}画`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="text-slate-500 font-medium mr-1">专利起笔：</span>
            {START_STROKES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStartStroke(st)}
                className={`rounded px-2 py-1 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  startStroke === st
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st === 'all' ? '全部' : st}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={onlyWithUnknown}
              onChange={(e) => setOnlyWithUnknown(e.target.checked)}
              className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
            />
            <span>只看含生字偏旁</span>
          </label>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-teal-700 hover:text-teal-900 font-medium underline underline-offset-2 cursor-pointer ml-auto"
            >
              重置筛选
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-14 px-6 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">没有找到匹配的偏旁</p>
          <p className="mt-1 text-sm text-slate-500">试试更换关键词或清除筛选条件查看全部 80 个偏旁</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 cursor-pointer"
          >
            显示全部 80 个偏旁
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleList.map((radical) => {
            const originKey = makeIllustrationKey(radical.id, 'origin');
            const sceneKey = makeIllustrationKey(radical.id, 'scene');
            const isExpanded = expandedRadicalId === radical.id;
            const relatedRows = isExpanded ? getCharactersForRadical(radical.id) : [];
            const chant = isExpanded
              ? PATENT_CHANTS.find((c) => c.id === radical.chantId)
              : undefined;

            const generatingSlot = generatingMap[originKey]
              ? 'origin'
              : generatingMap[sceneKey]
                ? 'scene'
                : null;

            const errorSlot = imageErrorMap[originKey]
              ? { slot: 'origin' as const, message: imageErrorMap[originKey] }
              : imageErrorMap[sceneKey]
                ? { slot: 'scene' as const, message: imageErrorMap[sceneKey] }
                : null;

            return (
              <div
                key={radical.id}
                id={`radical-card-wrap-${radical.id}`}
                className="space-y-2.5 scroll-mt-20"
              >
                <RadicalCardFig1
                  radical={radical}
                  gridStyle={gridStyle}
                  isMastered={masteredRadicals.has(radical.id)}
                  isExpanded={isExpanded}
                  recognizedChars={recognizedChars}
                  customOriginImg={customImages[originKey]}
                  customSceneImg={customImages[sceneKey]}
                  generatingSlot={generatingSlot}
                  errorSlot={errorSlot}
                  onToggleExpand={() => {
                    setExpandedRadicalId((prev) => {
                      const next = prev === radical.id ? null : radical.id;
                      if (next !== null) setDrawerMode('fig2');
                      return next;
                    });
                  }}
                  onToggleMastered={() => onToggleMastered(radical.id)}
                  onToggleRecognized={onToggleRecognized}
                  onSpeakRadical={() =>
                    onSpeakText(
                      `${radical.name}，${radical.meaningTag}。${radical.story} 例字有：${radical.examples
                        .map((e) => `${e.char}，${e.word}`)
                        .join('；')}`
                    )
                  }
                  onPracticeChar={onPracticeChar}
                  onPrintRadical={() => onPrintSingleRadical(radical.id)}
                  onOpenCraftStudio={() => {
                    setCraftRadicalId(radical.id);
                    setSubTab('crafts');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onRegenerateImage={(slot) => onRegenerateImage(radical, slot)}
                  onResetImage={(slot) => onResetImage(radical.id, slot)}
                />

                {/* Inline Fig 2 Character Decomposition & Radical Micro-Reading Drawer */}
                {isExpanded && (
                  <div
                    className="rounded-xl border border-orange-200 bg-white p-4 space-y-3.5 shadow-xs"
                    aria-label={`${radical.name}偏旁拆解与识字阅读`}
                  >
                    {/* Drawer Sub-Mode Switcher */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        role="tablist"
                        aria-label="偏旁学习方式切换"
                        className="inline-flex items-center p-1 rounded-lg bg-slate-100"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={drawerMode === 'fig2'}
                          onClick={() => setDrawerMode('fig2')}
                          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            drawerMode === 'fig2'
                              ? 'bg-white text-orange-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          图2双色拆解（{relatedRows.length}字）
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={drawerMode === 'reading'}
                          onClick={() => setDrawerMode('reading')}
                          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            drawerMode === 'reading'
                              ? 'bg-white text-[#157A6E] shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          偏旁识字阅读（短文 + 口诀 + AI绘本）
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500">
                          偏旁：{radical.symbol} {radical.name} · {radical.meaningTag}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCraftRadicalId(radical.id);
                            setSubTab('crafts');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
                        >
                          <Scissors className="h-3 w-3" />
                          <span>做抽拉卡 / 转盘打印</span>
                        </button>
                      </div>
                    </div>

                    {drawerMode === 'reading' ? (
                      <RadicalMicroReadingPanel
                        radical={radical}
                        recognizedChars={recognizedChars}
                        generatingRadicalStory={generatingRadicalStory}
                        radicalStoryError={radicalStoryError}
                        lastGeneratedStoryTitle={lastGeneratedStoryTitle}
                        onToggleRecognized={onToggleRecognized}
                        onPracticeChar={onPracticeChar}
                        onGenerateAiRadicalStory={onGenerateAiRadicalStory}
                        onOpenBedtimeStory={onOpenBedtimeStory}
                        compact={true}
                      />
                    ) : (
                      <>
                        <Fig2HeaderBanner
                          radicalSymbol={radical.symbol}
                          shortMeaning={radical.shortMeaning}
                          onPracticeRadical={() =>
                            onPracticeChar(radical.writerChar ?? radical.symbol, radical.id)
                          }
                        />

                        {/* Patent 3-Char Rhyming Chant Strip for this Radical */}
                        {chant && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-teal-50/70 border border-teal-100 px-3.5 py-2 text-xs">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-teal-950">
                              <span className="font-semibold text-teal-800">
                                专利三字口诀（{chant.title}）：
                              </span>
                              <span className="inline-flex flex-wrap items-center gap-x-0.5 font-medium">
                                {chant.lines.map((line, lIdx) => (
                                  <React.Fragment key={lIdx}>
                                    {line.map((c, cIdx) => {
                                      const known = recognizedChars.has(c.char);
                                      return (
                                        <button
                                          key={`${lIdx}-${cIdx}`}
                                          type="button"
                                          onClick={() => onToggleRecognized(c.char)}
                                          title={`${c.char}（${c.pinyin}）· ${
                                            known ? '已认识，点击取消' : '还没认识，点击标记已认'
                                          }`}
                                          className={`font-kai text-sm px-0.5 rounded transition-colors cursor-pointer ${
                                            known
                                              ? 'text-emerald-800 bg-emerald-100/80 font-bold'
                                              : 'text-[#C2410C]'
                                          }`}
                                        >
                                          {c.char}
                                        </button>
                                      );
                                    })}
                                    <span className="text-slate-500 mr-1">
                                      {lIdx < chant.lines.length - 1 ? '，' : '。'}
                                    </span>
                                  </React.Fragment>
                                ))}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onSpeakText(
                                  chant.lines.map((l) => l.map((c) => c.char).join('')).join('，')
                                )
                              }
                              className="inline-flex items-center gap-1 text-teal-800 font-medium hover:underline cursor-pointer"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span>朗读口诀</span>
                            </button>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                          <span className="tabular-nums">
                            本偏旁共 {relatedRows.length} 个例字 · 其中不认识{' '}
                            <strong className="text-orange-700">
                              {relatedRows.filter((r) => !recognizedChars.has(r.char)).length}
                            </strong>{' '}
                            字
                          </span>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={hideKnownRows}
                              onChange={(e) => setHideKnownRows(e.target.checked)}
                              className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                            />
                            <span>自动跳过已认识的字</span>
                          </label>
                        </div>

                        <div className="space-y-2.5">
                          {(hideKnownRows
                            ? relatedRows.filter((r) => !recognizedChars.has(r.char))
                            : relatedRows
                          ).length === 0 ? (
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-4 text-center text-xs text-emerald-800">
                              这个偏旁下的例字孩子都已经认识啦！取消勾选“自动跳过已认识的字”可随时复习。
                            </div>
                          ) : (
                            (hideKnownRows
                              ? relatedRows.filter((r) => !recognizedChars.has(r.char))
                              : relatedRows
                            ).map((row) => (
                              <CharacterRowFig2
                                key={row.id}
                                item={row}
                                gridStyle={gridStyle}
                                isTraced={tracedChars.has(row.char)}
                                isRecognized={recognizedChars.has(row.char)}
                                onToggleRecognized={() => onToggleRecognized(row.char)}
                                onSpeak={() =>
                                  onSpeakText(`${row.char}，${row.word}。${row.mnemonic}`)
                                }
                                onPractice={() => onPracticeChar(row.char, radical.id)}
                              />
                            ))
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Load More / Show All 80 Controls */}
          {visibleCount < filtered.length && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => Math.min(n + 15, filtered.length))}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                继续展开更多偏旁（剩余 {filtered.length - visibleCount} 个）
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer"
              >
                一次展示全部 {filtered.length} 个偏旁
              </button>
            </div>
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
};
