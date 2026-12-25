import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  FileArchive,
  Layers,
  Plus,
  Printer,
  Scissors,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LearningProgress } from '../types/literacy';
import { RADICALS_80, RADICAL_BY_ID } from '../data/radicals80';
import { WORD_BUILDER_FAMILIES } from '../data/wordBuilderFamilies';
import {
  CRAFT_THEME_OPTIONS,
  resolveCraftVisualTheme,
  type CraftToyThemeId,
} from '../utils/craftThemeEngine';
import {
  buildRadicalCraftEntries,
  buildRecommendedMultiMaterialPack,
  canCombineCraftOnSinglePage,
  countUnlearnedInRadicalForCraft,
  createDefaultCraftQueueItem,
  EPSON_L4266_MATERIALS,
  EPSON_MATERIAL_ORDER,
  getAllStemWheelOptions,
  getFeaturedCraftRadicals,
  planEpsonPrintBatches,
  RADICAL_CRAFT_META,
  RADICAL_CRAFT_ORDER,
  type CraftPrintQueueItem,
  type EpsonMaterialId,
  type RadicalCraftType,
} from '../utils/radicalCraftEngine';
import {
  FlipPeekInteractivePreview,
  MagnetStickerInteractivePreview,
  PullStripInteractivePreview,
  RotaryWheelInteractivePreview,
} from './RadicalCraftArtwork';
import { RadicalCraftPrintModal } from './RadicalCraftPrintModal';

const MONTESSORI_PALETTE_LABELS: Record<CraftToyThemeId, { title: string; desc: string }> = {
  'auto-animal': { title: '青瓷雅致', desc: '随偏旁意象自动配色' },
  'beatbox': { title: '紫藤书卷', desc: '沉静绛紫高对比楷体' },
  'dino-adventure': { title: '松烟森绿', desc: '柔和护眼自然森绿风' },
  'magic-train': { title: '暖杏晨光', desc: '亲切米杏橘暖启蒙风' },
};

interface RadicalCraftStudioViewProps {
  progress: LearningProgress;
  initialRadicalId?: number | null;
  customImages?: Record<string, string>;
  onSpeakText: (text: string) => void;
  onDownloadAllRadicals?: () => void;
}

export const RadicalCraftStudioView: React.FC<RadicalCraftStudioViewProps> = ({
  progress,
  initialRadicalId,
  customImages = {},
  onSpeakText,
  onDownloadAllRadicals,
}) => {
  const featuredRadicals = useMemo(() => getFeaturedCraftRadicals(), []);
  const [craftType, setCraftType] = useState<RadicalCraftType>('pull-strip');
  const [selectedRadicalId, setSelectedRadicalId] = useState<number>(() => {
    if (initialRadicalId && RADICAL_BY_ID.has(initialRadicalId)) return initialRadicalId;
    const water = RADICALS_80.find((r) => r.symbol === '氵');
    return water?.id ?? featuredRadicals[0].id;
  });
  const [selectedStemId, setSelectedStemId] = useState<string>('stem-gong');
  const [selectedThemeId, setSelectedThemeId] = useState<CraftToyThemeId>('auto-animal');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [prioritizeUnknown, setPrioritizeUnknown] = useState<boolean>(true);
  const [showAllRadicals, setShowAllRadicals] = useState<boolean>(false);
  const [customSelectedChars, setCustomSelectedChars] = useState<string[]>([]);

  // Per-component Epson L4266 paper materials & inclusion toggles (for ALL 5 toys!)
  const [includePartA, setIncludePartA] = useState<boolean>(true);
  const [includePartB, setIncludePartB] = useState<boolean>(true);
  const [combineOnSinglePage, setCombineOnSinglePage] = useState<boolean>(true);
  const [partAMaterialId, setPartAMaterialId] = useState<EpsonMaterialId>(
    RADICAL_CRAFT_META['pull-strip'].components[0].defaultMaterial
  );
  const [partBMaterialId, setPartBMaterialId] = useState<EpsonMaterialId>(
    RADICAL_CRAFT_META['pull-strip'].components[1].defaultMaterial
  );

  // Multi-component, multi-material print queue (seeded with 3 distinct cartoon themes)
  const [printQueue, setPrintQueue] = useState<CraftPrintQueueItem[]>(() => {
    const waterId = RADICALS_80.find((r) => r.symbol === '氵')?.id ?? RADICALS_80[0].id;
    const doorId = RADICALS_80.find((r) => r.symbol === '门')?.id ?? RADICALS_80[0].id;
    return [
      createDefaultCraftQueueItem('pull-strip', doorId, {
        id: `init-pull-${doorId}`,
        themeId: 'auto-animal',
      }),
      createDefaultCraftQueueItem('radical-wheel', waterId, {
        id: `init-rwheel-${waterId}`,
        themeId: 'beatbox',
      }),
      createDefaultCraftQueueItem('stem-wheel', waterId, {
        id: 'init-swheel-gong',
        stemId: 'stem-gong',
        themeId: 'magic-train',
      }),
    ];
  });

  // Print Modal state
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [singlePrintOverride, setSinglePrintOverride] = useState<CraftPrintQueueItem[] | null>(null);
  const [justAddedNotice, setJustAddedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialRadicalId && RADICAL_BY_ID.has(initialRadicalId)) {
      setSelectedRadicalId(initialRadicalId);
    }
  }, [initialRadicalId]);

  useEffect(() => {
    setCustomSelectedChars([]);
  }, [selectedRadicalId]);

  const activeRadical = useMemo(
    () => RADICAL_BY_ID.get(selectedRadicalId) ?? RADICALS_80[0],
    [selectedRadicalId]
  );

  const craftMeta = RADICAL_CRAFT_META[craftType];
  const [compA, compB] = craftMeta.components;
  const partAMaterial = EPSON_L4266_MATERIALS[partAMaterialId];
  const partBMaterial = EPSON_L4266_MATERIALS[partBMaterialId];

  const availablePullStripPool = useMemo(
    () =>
      buildRadicalCraftEntries(activeRadical, progress, {
        maxCount: 24,
        prioritizeUnknown,
      }),
    [activeRadical, progress, prioritizeUnknown]
  );

  const radicalEntries = useMemo(
    () =>
      buildRadicalCraftEntries(activeRadical, progress, {
        maxCount: craftType === 'magnet-sticker' ? 8 : 6,
        prioritizeUnknown,
        selectedChars:
          craftType === 'pull-strip' && customSelectedChars.length > 0
            ? customSelectedChars
            : undefined,
      }),
    [activeRadical, progress, craftType, prioritizeUnknown, customSelectedChars]
  );

  const handleToggleCustomChar = (ch: string) => {
    setCustomSelectedChars((prev) => {
      if (prev.includes(ch)) {
        return prev.filter((item) => item !== ch);
      }
      if (prev.length >= 6) return prev;
      return [...prev, ch];
    });
  };

  const stemOptions = useMemo(
    () => getAllStemWheelOptions(progress, prioritizeUnknown),
    [progress, prioritizeUnknown]
  );

  const activeStem = useMemo(
    () => stemOptions.find((s) => s.id === selectedStemId) ?? stemOptions[0],
    [stemOptions, selectedStemId]
  );

  const queueBatches = useMemo(() => planEpsonPrintBatches(printQueue), [printQueue]);
  const modalBatches = useMemo(
    () => planEpsonPrintBatches(singlePrintOverride ?? printQueue),
    [singlePrintOverride, printQueue]
  );

  const totalQueuePages = useMemo(
    () => queueBatches.reduce((sum, b) => sum + b.pages.length, 0),
    [queueBatches]
  );

  const handleSelectCraftType = (nextType: RadicalCraftType) => {
    setCraftType(nextType);
    const [nextA, nextB] = RADICAL_CRAFT_META[nextType].components;
    setIncludePartA(true);
    setIncludePartB(true);
    setCombineOnSinglePage(canCombineCraftOnSinglePage(nextType));
    setPartAMaterialId(nextA.defaultMaterial);
    setPartBMaterialId(nextB.defaultMaterial);
  };

  const supportsCombine = canCombineCraftOnSinglePage(craftType);
  const effectiveCombined =
    supportsCombine && includePartA && includePartB && combineOnSinglePage && partAMaterialId === partBMaterialId;

  const buildCurrentItem = (): CraftPrintQueueItem =>
    createDefaultCraftQueueItem(craftType, selectedRadicalId, {
      themeId: selectedThemeId,
      stemId: craftType === 'stem-wheel' ? selectedStemId : undefined,
      partAMaterialId,
      partBMaterialId: effectiveCombined ? partAMaterialId : partBMaterialId,
      includePartA,
      includePartB,
      combineOnSinglePage: supportsCombine ? combineOnSinglePage : false,
      selectedChars:
        craftType === 'pull-strip' && customSelectedChars.length > 0
          ? customSelectedChars
          : undefined,
      prioritizeUnknown,
    });

  const canQueueCurrent = includePartA || includePartB;

  const handleAddToQueue = () => {
    if (!canQueueCurrent) return;
    const item = buildCurrentItem();
    setPrintQueue((prev) => [...prev, item]);
    const themeLabel = MONTESSORI_PALETTE_LABELS[selectedThemeId]?.title ?? '蒙氏配色';
    const label =
      craftType === 'stem-wheel'
        ? activeStem.title
        : `${activeRadical.symbol} ${activeRadical.name} ${craftMeta.shortTitle}`;
    const partsLabel = [
      includePartA ? `${compA.code}(${partAMaterial.shortName})` : '',
      includePartB ? `${compB.code}(${partBMaterial.shortName})` : '',
    ]
      .filter(Boolean)
      .join(' + ');
    setJustAddedNotice(`已加入：${label}（${themeLabel}）· ${partsLabel}`);
    window.setTimeout(() => setJustAddedNotice(null), 2800);
  };

  const handlePrintCurrentNow = () => {
    if (!canQueueCurrent) return;
    setSinglePrintOverride([buildCurrentItem()]);
    setPrintModalOpen(true);
  };

  const handlePrintPullStripRefillSheet = () => {
    const refillItem = createDefaultCraftQueueItem('pull-strip', selectedRadicalId, {
      id: `refill-${selectedRadicalId}-${Date.now()}`,
      themeId: selectedThemeId,
      partAMaterialId: partBMaterialId,
      partBMaterialId,
      refillStripsMode: true,
      selectedChars: customSelectedChars.length > 0 ? customSelectedChars : undefined,
      prioritizeUnknown,
    });
    setSinglePrintOverride([refillItem]);
    setPrintModalOpen(true);
  };

  const handleOpenBatchPrint = () => {
    if (totalQueuePages === 0) return;
    setSinglePrintOverride(null);
    setPrintModalOpen(true);
  };

  const handleLoadRecommendedMultiMaterialPack = () => {
    const pack = buildRecommendedMultiMaterialPack(
      selectedRadicalId,
      selectedStemId,
      selectedThemeId
    );
    setPrintQueue(pack);
    const totalPages = planEpsonPrintBatches(pack).reduce((s, b) => s + b.pages.length, 0);
    setJustAddedNotice(
      `已生成「${activeRadical.symbol} ${activeRadical.name}」5款蒙氏教具套装（抽拉卡同页合打 · 共 ${totalPages} 页 A4）`
    );
    window.setTimeout(() => setJustAddedNotice(null), 3200);
  };

  const handleUpdateQueueItem = (
    itemId: string,
    patch: Partial<
      Pick<
        CraftPrintQueueItem,
        'partAMaterialId' | 'partBMaterialId' | 'includePartA' | 'includePartB' | 'combineOnSinglePage'
      >
    >
  ) => {
    setPrintQueue((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
    );
  };

  const activeModalItems = singlePrintOverride ?? printQueue;
  const modalHasPullStrip = activeModalItems.some(
    (item) =>
      item.craftType === 'pull-strip' &&
      !item.refillStripsMode &&
      item.includePartA &&
      item.includePartB
  );
  const modalPullStripCombined = activeModalItems
    .filter(
      (item) =>
        item.craftType === 'pull-strip' &&
        !item.refillStripsMode &&
        item.includePartA &&
        item.includePartB
    )
    .every((item) => (item.combineOnSinglePage ?? true) && item.partAMaterialId === item.partBMaterialId);

  const handleToggleModalPullStripCombined = (combine: boolean) => {
    const applyPatch = (items: CraftPrintQueueItem[]) =>
      items.map((item) => {
        if (item.craftType !== 'pull-strip') return item;
        return combine
          ? {
              ...item,
              combineOnSinglePage: true,
              partBMaterialId: item.partAMaterialId,
            }
          : {
              ...item,
              combineOnSinglePage: false,
              partBMaterialId: item.partAMaterialId === 'cardstock-250' ? 'cardstock-180' : item.partBMaterialId,
            };
      });

    if (singlePrintOverride) {
      setSinglePrintOverride((prev) => (prev ? applyPatch(prev) : prev));
    } else {
      setPrintQueue((prev) => applyPatch(prev));
    }
    if (craftType === 'pull-strip') {
      setCombineOnSinglePage(combine);
      if (combine) {
        setPartBMaterialId(partAMaterialId);
      } else if (partAMaterialId === 'cardstock-250') {
        setPartBMaterialId('cardstock-180');
      }
    }
  };

  const handleRemoveQueueItem = (itemId: string) => {
    setPrintQueue((prev) => prev.filter((item) => item.id !== itemId));
  };

  const visibleRadicalChips = useMemo(() => {
    if (showAllRadicals) return featuredRadicals;
    const top12 = featuredRadicals.slice(0, 12);
    if (top12.some((r) => r.id === selectedRadicalId)) return top12;
    return [activeRadical, ...top12.slice(0, 11)];
  }, [showAllRadicals, featuredRadicals, selectedRadicalId, activeRadical]);

  return (
    <div className="space-y-5" data-testid="radical-craft-studio">
      {/* Studio Hero Strip */}
      <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-r from-[#FFFDF8] via-white to-teal-50/50 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              偏旁手工识字教具工坊 · 双组件 1:1 拆分打印
            </h2>
            <span className="inline-flex items-center rounded-md bg-teal-100/80 px-2 py-0.5 text-[11px] font-bold text-teal-900">
              适配 Epson L4266 · 每款拆成 2 个独立零件
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            每款玩具均拆分成精确毫米配合的「组件① + 组件②」（如：有洞底卡 + 可拖动长条、上层镂空罩盘 + 下层花瓣转盘），可分别为每个零件挑选不同纸材并按纸材分批打印。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onDownloadAllRadicals && (
            <button
              type="button"
              onClick={onDownloadAllRadicals}
              data-testid="btn-craft-download-all-radicals"
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-700/30 bg-teal-50/70 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100/80 cursor-pointer"
            >
              <FileArchive className="h-3.5 w-3.5 text-[#157A6E]" />
              <span>下载全部 80 偏旁打印资料</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLoadRecommendedMultiMaterialPack}
            data-testid="btn-recommended-multi-pack"
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-3.5 py-2 text-xs font-semibold text-orange-900 hover:bg-orange-100 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-orange-600" />
            <span>一键添加多材质推荐组合</span>
          </button>
          <button
            type="button"
            onClick={handleOpenBatchPrint}
            disabled={totalQueuePages === 0}
            data-testid="btn-open-epson-print-top"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] disabled:opacity-45 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>
              Epson L4266 分材质打印（{totalQueuePages}页 · {queueBatches.length}种材质）
            </span>
          </button>
        </div>
      </div>

      {/* 5 Craft Type Selector Cards */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5"
        role="tablist"
        aria-label="选择偏旁手工教具类型"
      >
        {RADICAL_CRAFT_ORDER.map((typeId) => {
          const meta = RADICAL_CRAFT_META[typeId];
          const [cA, cB] = meta.components;
          const active = craftType === typeId;
          return (
            <button
              key={typeId}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`craft-type-tab-${typeId}`}
              onClick={() => handleSelectCraftType(typeId)}
              className={`rounded-xl border-2 p-3 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                active
                  ? 'border-[#157A6E] bg-teal-50/50 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-teal-300'
              }`}
            >
              <div>
                <div className="text-sm font-bold text-slate-900">{meta.shortTitle}</div>
                <p className="mt-1 text-[11px] text-slate-600 leading-snug line-clamp-2">
                  {meta.subtitle}
                </p>
              </div>
              <div className="text-[10px] font-semibold text-teal-800 bg-teal-50/80 rounded px-1.5 py-0.5 truncate">
                拆件：{cA.name} + {cB.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Interactive Studio & Multi-Component Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Content Picker + Live Physical Toy Preview + Dual-Component Paper Picker */}
        <div className="lg:col-span-7 space-y-4">
          {/* Radical or Stem Selector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                {craftType === 'stem-wheel'
                  ? '选择母字声旁家族（换偏旁识字转盘）'
                  : '选择偏旁（数字代表全局待学新字数）'}
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prioritizeUnknown}
                  onChange={(e) => setPrioritizeUnknown(e.target.checked)}
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>优先放孩子还没学会的生字</span>
              </label>
            </div>

            {craftType === 'stem-wheel' ? (
              <div className="flex flex-wrap gap-1.5">
                {stemOptions.map((opt) => {
                  const selected = opt.id === selectedStemId;
                  const unknownCnt = opt.petals.filter((p) => !p.isKnown).length;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedStemId(opt.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#157A6E] bg-[#157A6E] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400'
                      }`}
                    >
                      <span className="font-kai text-base leading-none">{opt.stem}</span>
                      <span>({opt.stemPinyin})</span>
                      {unknownCnt > 0 && (
                        <span
                          className={`text-[10px] font-bold ${
                            selected ? 'text-amber-200' : 'text-[#C2410C]'
                          }`}
                        >
                          {unknownCnt}生字
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {visibleRadicalChips.map((rad) => {
                    const selected = rad.id === selectedRadicalId;
                    const unknownCnt = countUnlearnedInRadicalForCraft(rad, progress);
                    return (
                      <button
                        key={rad.id}
                        type="button"
                        onClick={() => setSelectedRadicalId(rad.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#157A6E] bg-[#157A6E] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400'
                        }`}
                      >
                        <span className="font-kai text-base leading-none">{rad.symbol}</span>
                        <span>{rad.name}</span>
                        {unknownCnt > 0 && (
                          <span
                            className={`text-[10px] font-bold ${
                              selected ? 'text-amber-200' : 'text-[#C2410C]'
                            }`}
                          >
                            {unknownCnt}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllRadicals((v) => !v)}
                  className="text-xs font-semibold text-[#157A6E] hover:underline cursor-pointer"
                >
                  {showAllRadicals
                    ? '收起，仅看 12 个热门图示偏旁'
                    : `展开全部 80 个偏旁（当前已选：${activeRadical.symbol} ${activeRadical.name}）`}
                </button>
              </div>
            )}
          </div>

          {/* Montessori Palette Switcher + Interactive Sound Toggle */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                蒙氏教具配色风格（同步应用到试玩与 A4 打印纸模）
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                data-testid="btn-toggle-craft-sound"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  soundEnabled
                    ? 'border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100'
                    : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#157A6E]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{soundEnabled ? '玩具音效已开' : '玩具音效已关'}</span>
              </button>
            </div>

            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
              role="radiogroup"
              aria-label="选择蒙氏教具配色风格"
            >
              {CRAFT_THEME_OPTIONS.map((opt) => {
                const active = selectedThemeId === opt.id;
                const previewResolved = resolveCraftVisualTheme(
                  opt.id,
                  craftType === 'stem-wheel' ? undefined : activeRadical,
                  craftType === 'stem-wheel' ? activeStem.stem : undefined
                );
                const paletteMeta = MONTESSORI_PALETTE_LABELS[opt.id];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`craft-theme-btn-${opt.id}`}
                    onClick={() => setSelectedThemeId(opt.id)}
                    className={`rounded-xl border-2 px-3 py-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      active ? 'shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                    style={
                      active
                        ? {
                            borderColor: previewResolved.palette.cardStroke,
                            backgroundColor: previewResolved.palette.cardFill,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="h-6 w-6 rounded-full border-2 border-white shadow-xs shrink-0"
                      style={{ backgroundColor: previewResolved.palette.cardStroke }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {paletteMeta.title}
                      </div>
                      <div className="text-[10px] text-slate-600 line-clamp-1">
                        {paletteMeta.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pull-Strip Custom 6-Char Picker */}
          {craftType === 'pull-strip' && availablePullStripPool.length > 0 && (
            <div
              className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2"
              data-testid="pull-strip-custom-char-picker"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">
                  自选抽拉条 6 个生字（当前「{activeRadical.symbol} {activeRadical.name}」共 {availablePullStripPool.length} 个候选字
                  {customSelectedChars.length > 0 ? ` · 已手动选 ${customSelectedChars.length}/6` : ' · 默认自动优选 6 字'}）
                </div>
                {customSelectedChars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCustomSelectedChars([])}
                    className="text-xs font-semibold text-[#157A6E] hover:underline cursor-pointer"
                  >
                    恢复自动选 6 字
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {availablePullStripPool.map((item) => {
                  const isPicked = customSelectedChars.includes(item.char);
                  const isActiveInStrip = radicalEntries.some((e) => e.char === item.char);
                  const disabled = !isPicked && customSelectedChars.length >= 6;
                  return (
                    <button
                      key={item.char}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleToggleCustomChar(item.char)}
                      data-testid={`pull-strip-pick-char-${item.char}`}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                        isPicked
                          ? 'border-[#157A6E] bg-[#157A6E] text-white'
                          : isActiveInStrip && customSelectedChars.length === 0
                            ? 'border-teal-300 bg-teal-50/70 text-teal-950 hover:border-teal-500'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400'
                      }`}
                    >
                      <span className="font-kai text-sm leading-none">{item.char}</span>
                      <span className={`text-[10px] ${isPicked ? 'text-teal-100' : 'text-slate-500'}`}>
                        {item.words[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Physical Toy Preview Stage (Assembled Draggable/Spinnable + Exploded 2-Part View) */}
          <div>
            {craftType === 'pull-strip' && (
              <PullStripInteractivePreview
                key={`pull-${activeRadical.id}-${selectedThemeId}-${customSelectedChars.join('')}`}
                radical={activeRadical}
                entries={radicalEntries}
                themeId={selectedThemeId}
                soundEnabled={soundEnabled}
                customImages={customImages}
                onSpeakText={onSpeakText}
              />
            )}

            {craftType === 'radical-wheel' && (
              <RotaryWheelInteractivePreview
                key={`rwheel-${activeRadical.id}-${selectedThemeId}`}
                mode="radical-wheel"
                radical={activeRadical}
                radicalEntries={radicalEntries}
                themeId={selectedThemeId}
                soundEnabled={soundEnabled}
                customImages={customImages}
                onSpeakText={onSpeakText}
              />
            )}

            {craftType === 'stem-wheel' && (
              <RotaryWheelInteractivePreview
                key={`swheel-${activeStem.id}-${selectedThemeId}`}
                mode="stem-wheel"
                stemData={activeStem}
                themeId={selectedThemeId}
                soundEnabled={soundEnabled}
                onSpeakText={onSpeakText}
              />
            )}

            {craftType === 'flip-peek' && (
              <FlipPeekInteractivePreview
                key={`flip-${activeRadical.id}-${selectedThemeId}`}
                radical={activeRadical}
                entries={radicalEntries}
                themeId={selectedThemeId}
                soundEnabled={soundEnabled}
                onSpeakText={onSpeakText}
              />
            )}

            {craftType === 'magnet-sticker' && (
              <MagnetStickerInteractivePreview
                key={`mag-${activeRadical.id}-${selectedThemeId}`}
                radical={activeRadical}
                entries={radicalEntries}
                themeId={selectedThemeId}
                soundEnabled={soundEnabled}
                partAMaterial={partAMaterial}
                partBMaterial={partBMaterial}
                onSpeakText={onSpeakText}
              />
            )}
          </div>

          {/* Per-Component Epson L4266 Material Configuration (Component ① + Component ②) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Scissors className="h-4 w-4 text-[#157A6E]" />
                <span>组件打印与材质设置（Epson L4266）</span>
              </div>
              {supportsCombine ? (
                <label
                  data-testid="studio-toggle-pullstrip-combine"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                    effectiveCombined
                      ? 'border-teal-300 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={combineOnSinglePage}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setCombineOnSinglePage(next);
                      if (next) {
                        setIncludePartA(true);
                        setIncludePartB(true);
                        setPartBMaterialId(partAMaterialId);
                      } else if (partAMaterialId === 'cardstock-250') {
                        setPartBMaterialId('cardstock-180');
                      }
                    }}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>同页合打（底卡+长条印在 1 张 A4，省一半纸）</span>
                </label>
              ) : (
                <span className="text-[11px] text-slate-500">{craftMeta.hardwareTip}</span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Component ① Card */}
              <div
                className={`rounded-xl border-2 p-3 space-y-2 transition-colors ${
                  includePartA
                    ? `${partAMaterial.borderClass} ${partAMaterial.bgClass}`
                    : 'border-slate-200 bg-slate-50 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePartA}
                      onChange={(e) => setIncludePartA(e.target.checked)}
                      data-testid="toggle-component-a"
                      className="rounded border-slate-400 text-teal-700 focus:ring-teal-600"
                    />
                    <span>
                      {compA.code}：{compA.name}
                    </span>
                  </label>
                  <span className="text-[10px] font-bold text-teal-800 shrink-0">
                    {effectiveCombined ? '同页合打 · 共 1 页 A4' : '独立 1 页 A4'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{compA.description}</p>
                <div className="text-[10px] font-semibold text-slate-500">{compA.dimensionSpec}</div>

                <div className="space-y-1 pt-1">
                  <label className="block text-[10px] font-bold text-slate-700">
                    {effectiveCombined ? '合打用纸材质（组件①+②同纸）：' : `${compA.code} 用纸材质：`}
                  </label>
                  <select
                    aria-label={`${compA.code}打印纸材质`}
                    value={partAMaterialId}
                    disabled={!includePartA}
                    onChange={(e) => {
                      const nextMat = e.target.value as EpsonMaterialId;
                      setPartAMaterialId(nextMat);
                      if (supportsCombine && combineOnSinglePage) {
                        setPartBMaterialId(nextMat);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {EPSON_MATERIAL_ORDER.map((mKey) => (
                      <option key={mKey} value={mKey}>
                        {EPSON_L4266_MATERIALS[mKey].shortName}
                        {compA.defaultMaterial === mKey ? '（推荐）' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Component ② Card */}
              <div
                className={`rounded-xl border-2 p-3 space-y-2 transition-colors ${
                  includePartB
                    ? `${partBMaterial.borderClass} ${partBMaterial.bgClass}`
                    : 'border-slate-200 bg-slate-50 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePartB}
                      onChange={(e) => setIncludePartB(e.target.checked)}
                      data-testid="toggle-component-b"
                      className="rounded border-slate-400 text-teal-700 focus:ring-teal-600"
                    />
                    <span>
                      {compB.code}：{compB.name}
                    </span>
                  </label>
                  <span className="text-[10px] font-bold text-teal-800 shrink-0">
                    {effectiveCombined ? '同页合打 · 共 1 页 A4' : '独立 1 页 A4'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{compB.description}</p>
                <div className="text-[10px] font-semibold text-slate-500">{compB.dimensionSpec}</div>

                <div className="space-y-1 pt-1">
                  <label className="block text-[10px] font-bold text-slate-700">
                    {effectiveCombined ? '与组件①同页用纸（改不同纸材自动拆分 2 页）：' : `${compB.code} 用纸材质：`}
                  </label>
                  <select
                    aria-label={`${compB.code}打印纸材质`}
                    value={partBMaterialId}
                    disabled={!includePartB}
                    onChange={(e) => {
                      const nextMat = e.target.value as EpsonMaterialId;
                      setPartBMaterialId(nextMat);
                      if (supportsCombine && nextMat !== partAMaterialId) {
                        setCombineOnSinglePage(false);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {EPSON_MATERIAL_ORDER.map((mKey) => (
                      <option key={mKey} value={mKey}>
                        {EPSON_L4266_MATERIALS[mKey].shortName}
                        {compB.defaultMaterial === mKey ? '（推荐）' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddToQueue}
                  disabled={!canQueueCurrent}
                  data-testid="btn-add-craft-to-queue"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] disabled:opacity-45 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>加入打印清单（{[includePartA, includePartB].filter(Boolean).length}个组件）</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintCurrentNow}
                  disabled={!canQueueCurrent}
                  data-testid="btn-print-current-craft"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>直接打印当前这款组件</span>
                </button>
                {craftType === 'pull-strip' && (
                  <button
                    type="button"
                    onClick={handlePrintPullStripRefillSheet}
                    data-testid="btn-print-pullstrip-refill"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5 text-amber-700" />
                    <span>1 页印 4 条替换拉条</span>
                  </button>
                )}
              </div>

              {justAddedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <Check className="h-3.5 w-3.5" />
                  <span>{justAddedNotice}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Multi-Component, Multi-Material Epson L4266 Print Queue */}
        <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#157A6E]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Epson L4266 分组件打印清单（{printQueue.length} 款 · {totalQueuePages} 页）
                </h3>
              </div>
              {printQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPrintQueue([])}
                  className="text-xs text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  清空
                </button>
              )}
            </div>

            {printQueue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-8 px-4 text-center space-y-2.5">
                <p className="text-xs text-slate-600">
                  打印清单还是空的。可以在左侧自由挑选教具和两个组件的纸材，或一键加载推荐套装。
                </p>
                <button
                  type="button"
                  onClick={handleLoadRecommendedMultiMaterialPack}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>一键加载 5 款双组件体验套装</span>
                </button>
              </div>
            ) : (
              <>
                {/* Queued Craft Items with Independent Component ① & Component ② Controls */}
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {printQueue.map((item) => {
                    const rad = RADICAL_BY_ID.get(item.radicalId) ?? RADICALS_80[0];
                    const meta = RADICAL_CRAFT_META[item.craftType];
                    const [cA, cB] = meta.components;
                    const stemChar =
                      item.craftType === 'stem-wheel'
                        ? item.stemId === 'stem-gong'
                          ? '工'
                          : WORD_BUILDER_FAMILIES.find((f) => f.id === item.stemId)?.stem ?? '青'
                        : null;

                    const themeShortName =
                      MONTESSORI_PALETTE_LABELS[item.themeId]?.title ?? '青瓷雅致';

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {item.craftType === 'stem-wheel'
                                ? `「${stemChar}」字家族 · ${meta.shortTitle}`
                                : `${rad.symbol} ${rad.name} · ${meta.shortTitle}`}
                            </div>
                            <div className="text-[10.5px] font-semibold text-slate-500">
                              配色：{themeShortName}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveQueueItem(item.id)}
                            aria-label="移除该教具"
                            className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Component ① Row */}
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <input
                            type="checkbox"
                            checked={item.includePartA}
                            onChange={(e) =>
                              handleUpdateQueueItem(item.id, { includePartA: e.target.checked })
                            }
                            className="rounded border-slate-300 text-teal-700"
                          />
                          <span className="font-semibold text-slate-700 w-[108px] truncate shrink-0">
                            ① {cA.name}
                          </span>
                          <select
                            aria-label={`${cA.name}纸材`}
                            disabled={!item.includePartA}
                            value={item.partAMaterialId}
                            onChange={(e) =>
                              handleUpdateQueueItem(item.id, {
                                partAMaterialId: e.target.value as EpsonMaterialId,
                              })
                            }
                            className="flex-1 min-w-0 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-semibold text-slate-800 disabled:opacity-45"
                          >
                            {EPSON_MATERIAL_ORDER.map((mKey) => (
                              <option key={mKey} value={mKey}>
                                {EPSON_L4266_MATERIALS[mKey].shortName}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Component ② Row */}
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <input
                            type="checkbox"
                            checked={item.includePartB}
                            onChange={(e) =>
                              handleUpdateQueueItem(item.id, { includePartB: e.target.checked })
                            }
                            className="rounded border-slate-300 text-teal-700"
                          />
                          <span className="font-semibold text-slate-700 w-[108px] truncate shrink-0">
                            ② {cB.name}
                          </span>
                          <select
                            aria-label={`${cB.name}纸材`}
                            disabled={!item.includePartB}
                            value={item.partBMaterialId}
                            onChange={(e) =>
                              handleUpdateQueueItem(item.id, {
                                partBMaterialId: e.target.value as EpsonMaterialId,
                              })
                            }
                            className="flex-1 min-w-0 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-semibold text-slate-800 disabled:opacity-45"
                          >
                            {EPSON_MATERIAL_ORDER.map((mKey) => (
                              <option key={mKey} value={mKey}>
                                {EPSON_L4266_MATERIALS[mKey].shortName}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Auto-Grouped Epson L4266 Material Batches */}
                <div className="rounded-xl border border-teal-200 bg-teal-50/45 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-teal-950">
                    <span>自动按纸材分批（换纸只需 {queueBatches.length} 次）</span>
                    <span className="tabular-nums text-teal-800">共 {totalQueuePages} 页组件 A4</span>
                  </div>

                  <div className="space-y-1.5">
                    {queueBatches.map((batch) => (
                      <div
                        key={batch.material.id}
                        className="rounded-lg bg-white border border-slate-200/80 px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white shrink-0"
                            style={{ backgroundColor: batch.material.accentHex }}
                          >
                            第 {batch.batchIndex} 批
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {batch.material.shortName}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {batch.pages.map((p) => `${p.componentCode}${p.componentName}`).slice(0, 2).join('、')}
                              {batch.pages.length > 2 ? ` 等${batch.pages.length}页` : ''}
                            </div>
                          </div>
                        </div>
                        <span className="font-bold text-slate-800 tabular-nums shrink-0">
                          {batch.pages.length} 张 A4
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Primary Print Button */}
                <button
                  type="button"
                  onClick={handleOpenBatchPrint}
                  disabled={totalQueuePages === 0}
                  data-testid="btn-open-epson-print-sidebar"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#157A6E] px-4 py-3 text-sm font-bold text-white hover:bg-[#0F5E55] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>进入 Epson L4266 分组件打印预览</span>
                </button>
              </>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 space-y-1">
              <div className="font-bold text-slate-800">
                Epson L4266 拆件拼装必看：
              </div>
              <p>
                • <strong>100% 实际大小：</strong>打印组件①与组件②时切勿选「缩放适应页面」，才能保证洞口与拉条、两层圆盘中心精准套合。
              </p>
              <p>
                • <strong>可单独补打零件：</strong>比如只勾选「② 可拖动部件长条」，随时为旧底卡加印新一批生字纸条！
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Dedicated Epson L4266 Multi-Component, Multi-Material Print Modal */}
      <RadicalCraftPrintModal
        isOpen={printModalOpen}
        batches={modalBatches}
        progress={progress}
        customImages={customImages}
        hasPullStripItems={modalHasPullStrip}
        pullStripCombined={modalPullStripCombined}
        onTogglePullStripCombined={handleToggleModalPullStripCombined}
        onClose={() => {
          setPrintModalOpen(false);
          setSinglePrintOverride(null);
        }}
      />
    </div>
  );
};
