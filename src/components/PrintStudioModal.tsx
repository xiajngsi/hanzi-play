import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, FileArchive, Info, Loader2, Printer, RefreshCw, X } from 'lucide-react';
import type {
  BedtimeStory,
  CharMemoryRecord,
  CheckInPosterPack,
  CheckInPosterTheme,
  DailyTheme,
  PrintConfig,
  PrintScope,
  StoryPrintGameMode,
  StoryPrintLayout,
  StoryQuizGameId,
  WordBuilderPrintRange,
  WordBuilderPrintStyle,
} from '../types/literacy';
import { RADICALS_80, RADICALS_FEATURED_ORDER, RADICAL_BY_ID } from '../data/radicals80';
import {
  DAILY_800_CHARACTERS,
  DAILY_800_GROUPS,
  getCharactersForRadical,
} from '../data/characters300';
import { PATENT_CHANTS } from '../data/chants';
import { WORD_BUILDER_FAMILIES } from '../data/wordBuilderFamilies';
import { chunkForPrintPages, filterPrintDailyCharacters } from '../utils/literacyEngine';
import {
  MAX_STORY_LEARN_CHARS,
  estimateStoryPrintVisualLines,
  getStoryCoreStudyChars,
  planStoryPrintPages,
} from '../utils/storyEngine';
import {
  ALL_STORY_QUIZ_META,
  resolveStoryPrintGames,
  splitGamesAcrossPrintPages,
} from '../utils/storyQuizEngine';
import { countCheckInPages } from '../utils/checkInPosterEngine';
import {
  buildStandalonePrintDocument,
  collectActiveDocumentCss,
  downloadStandalonePrintFile,
  sanitizePrintFilename,
  serializeContainerWithEmbeddedImages,
  triggerDirectPrint,
} from '../utils/printHelper';
import {
  buildPrintableCutoutCards,
  buildPrintableWorksheetBlock,
  selectWordBuilderPrintFamilies,
} from '../utils/wordBuilderEngine';
import { prefetchHanziBatch } from '../services/hanziDataClient';
import { makeIllustrationKey } from '../services/illustrationStore';
import { makeStoryIllustrationKey } from '../services/storyStore';
import { RadicalCardFig1 } from './RadicalCardFig1';
import { CharacterRowFig2, Fig2HeaderBanner } from './CharacterRowFig2';
import { getRadicalVectorDonorChar } from './RadicalVectorGlyph';
import { WordBuilderPrintSheets } from './WordBuilderPrintSheets';
import { BedtimeStoryPrintSheet } from './BedtimeStoryPrintSheet';
import { CheckInPosterSheets } from './CheckInPosterSheets';

interface PrintStudioModalProps {
  isOpen: boolean;
  initialConfig: PrintConfig;
  masteredRadicals: Set<number>;
  tracedChars: Set<string>;
  recognizedChars: Set<string>;
  charMemory?: Record<string, CharMemoryRecord>;
  customImages: Record<string, string>;
  stories: BedtimeStory[];
  onDownloadAllRadicals?: () => void;
  onClose: () => void;
}

export const PrintStudioModal: React.FC<PrintStudioModalProps> = ({
  isOpen,
  initialConfig,
  masteredRadicals,
  tracedChars,
  recognizedChars,
  charMemory,
  customImages,
  stories,
  onDownloadAllRadicals,
  onClose,
}) => {
  const [config, setConfig] = useState<PrintConfig>(initialConfig);
  const [sortRadicals, setSortRadicals] = useState<'featured' | 'patent'>('featured');
  const [preparingStrokes, setPreparingStrokes] = useState(false);
  const [showAllPreview, setShowAllPreview] = useState(false);
  const [pendingAction, setPendingAction] = useState<'print' | 'download' | null>(null);
  const [printNotice, setPrintNotice] = useState<{
    kind: 'iframe-blocked' | 'downloaded';
    filename?: string;
  } | null>(null);
  const printContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setConfig(initialConfig);
    setShowAllPreview(false);
    setPendingAction(null);
    setPrintNotice(null);
  }, [initialConfig]);

  const selectedRadical = RADICAL_BY_ID.get(config.radicalId) ?? RADICALS_80[0];

  const singleRadicalRows = useMemo(() => {
    const rows = getCharactersForRadical(selectedRadical.id);
    return config.skipRecognized ? rows.filter((r) => !recognizedChars.has(r.char)) : rows;
  }, [selectedRadical.id, config.skipRecognized, recognizedChars]);

  const orderedRadicals = sortRadicals === 'featured' ? RADICALS_FEATURED_ORDER : RADICALS_80;
  const radicalPages = useMemo(() => chunkForPrintPages(orderedRadicals, 3), [orderedRadicals]);

  const unknownDailyCount = useMemo(
    () => DAILY_800_CHARACTERS.filter((c) => !recognizedChars.has(c.char)).length,
    [recognizedChars]
  );

  const dailyList = useMemo(
    () =>
      filterPrintDailyCharacters(
        DAILY_800_CHARACTERS,
        config.dailyTheme,
        recognizedChars,
        tracedChars,
        Boolean(config.skipRecognized)
      ),
    [config.dailyTheme, recognizedChars, tracedChars, config.skipRecognized]
  );

  const dailyPages = useMemo(() => chunkForPrintPages(dailyList, 5), [dailyList]);
  const chantPages = useMemo(() => chunkForPrintPages(PATENT_CHANTS, 4), []);

  const wbRange: WordBuilderPrintRange = config.wordBuilderRange ?? 'single-family';
  const wbStyle: WordBuilderPrintStyle = config.wordBuilderStyle ?? 'both';
  const wbFamilyId = config.wordBuilderFamilyId ?? WORD_BUILDER_FAMILIES[0].id;

  const wbSelectedFamilies = useMemo(
    () =>
      selectWordBuilderPrintFamilies(
        WORD_BUILDER_FAMILIES,
        wbRange,
        wbFamilyId,
        recognizedChars
      ),
    [wbRange, wbFamilyId, recognizedChars]
  );

  const wbPageCount = useMemo(() => {
    const skip = Boolean(config.skipRecognized);
    const cutouts =
      wbStyle === 'both' || wbStyle === 'cutout-cards'
        ? Math.ceil(
            buildPrintableCutoutCards(wbSelectedFamilies, {
              recognizedChars,
              skipRecognized: skip,
              includeDistractors: true,
            }).length / 12
          )
        : 0;
    const worksheets =
      wbStyle === 'both' || wbStyle === 'worksheet'
        ? Math.ceil(
            wbSelectedFamilies
              .map((fam) => buildPrintableWorksheetBlock(fam, recognizedChars, skip))
              .filter(Boolean).length / 2
          )
        : 0;
    return Math.max(1, cutouts + worksheets);
  }, [wbSelectedFamilies, wbStyle, recognizedChars, config.skipRecognized]);

  const selectedStory = useMemo(
    () => stories.find((s) => s.id === config.storyId) ?? stories[0],
    [stories, config.storyId]
  );
  const includeTracing = Boolean(config.includeTracing);
  const storyPrintLayout: StoryPrintLayout = includeTracing
    ? 'read-and-trace'
    : (config.storyPrintLayout ?? 'storybook');
  const storyPrintGameMode: StoryPrintGameMode = config.storyPrintGameMode ?? 'smart';
  const storyPrintSelectedGames: StoryQuizGameId[] = config.storyPrintSelectedGames ?? [
    'match',
    'maze',
    'detective',
    'radical-magic',
  ];
  const storyPrintGameSeed = config.storyPrintGameSeed ?? 0;

  const storyPrintUnknownChars = useMemo(
    () =>
      selectedStory
        ? getStoryCoreStudyChars(
            selectedStory,
            recognizedChars,
            MAX_STORY_LEARN_CHARS,
            charMemory
          ).chars
        : [],
    [selectedStory, recognizedChars, charMemory]
  );
  const storyPrintPageCount = useMemo(() => {
    if (!selectedStory) return 1;
    const baseCount = planStoryPrintPages(
      storyPrintUnknownChars,
      estimateStoryPrintVisualLines(selectedStory.sentences),
      storyPrintLayout
    ).length;
    const activeGames = resolveStoryPrintGames(
      selectedStory,
      storyPrintGameMode,
      storyPrintSelectedGames,
      storyPrintGameSeed
    );
    const { extraGamePages } = splitGamesAcrossPrintPages(activeGames, 2);
    return baseCount + extraGamePages.length;
  }, [
    selectedStory,
    storyPrintUnknownChars,
    storyPrintLayout,
    storyPrintGameMode,
    storyPrintSelectedGames,
    storyPrintGameSeed,
  ]);
  const checkInPack: CheckInPosterPack = config.checkInPack ?? 'all';
  const checkInTheme: CheckInPosterTheme = config.checkInTheme ?? 'storybook-color';
  const checkInShowPinyin = config.checkInShowPinyin ?? true;
  const checkInSyncProgress = config.checkInSyncProgress ?? true;

  const mountAllPages = showAllPreview || pendingAction !== null;

  // Preload Hanzi stroke data for currently mounted preview pages (capped at 4s so print never hangs)
  useEffect(() => {
    if (!isOpen) return;
    const neededChars: string[] = [];
    if (config.scope === 'single-radical') {
      neededChars.push(selectedRadical.writerChar ?? selectedRadical.symbol);
      singleRadicalRows.forEach((r) => neededChars.push(r.char));
    } else if (config.scope === 'all-radicals') {
      const targetRadicals = mountAllPages ? orderedRadicals : orderedRadicals.slice(0, 9);
      targetRadicals.forEach((r) => neededChars.push(r.writerChar ?? r.symbol));
    } else if (config.scope === 'daily-300') {
      const targetDaily = mountAllPages ? dailyList : dailyList.slice(0, 18);
      targetDaily.forEach((c) => neededChars.push(c.char));
    } else if (config.scope === 'bedtime-story' && selectedStory) {
      storyPrintUnknownChars.forEach((ch) => neededChars.push(ch));
    } else if (config.scope === 'word-builder-game') {
      wbSelectedFamilies.forEach((fam) => {
        neededChars.push(fam.stem);
        fam.combinations.forEach((c) => {
          neededChars.push(c.resultChar);
          neededChars.push(getRadicalVectorDonorChar(c.radicalSymbol));
        });
        fam.distractors.forEach((d) => {
          neededChars.push(getRadicalVectorDonorChar(d.radicalSymbol));
        });
      });
    }

    if (neededChars.length === 0) {
      setPreparingStrokes(false);
      return;
    }

    let cancelled = false;
    setPreparingStrokes(true);
    const safetyTimeout = new Promise<void>((resolve) => window.setTimeout(resolve, 4000));
    Promise.race([prefetchHanziBatch(neededChars), safetyTimeout]).finally(() => {
      if (!cancelled) {
        setPreparingStrokes(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    mountAllPages,
    config.scope,
    selectedRadical,
    singleRadicalRows,
    orderedRadicals,
    dailyList,
    wbSelectedFamilies,
    selectedStory,
    storyPrintUnknownChars,
  ]);

  const totalPages =
    (config.includeCover ? 1 : 0) +
    (config.scope === 'single-radical'
      ? Math.max(1, Math.ceil(singleRadicalRows.length / 5))
      : config.scope === 'all-radicals'
        ? radicalPages.length
        : config.scope === 'daily-300'
          ? Math.max(1, dailyPages.length)
          : config.scope === 'checkin-posters'
            ? countCheckInPages(checkInPack)
            : config.scope === 'bedtime-story'
              ? storyPrintPageCount
              : config.scope === 'word-builder-game'
                ? wbPageCount
                : chantPages.length);

  const exportDocumentTitle = useMemo(() => {
    switch (config.scope) {
      case 'single-radical':
        return `字趣启蒙-偏旁${selectedRadical.name}`;
      case 'all-radicals':
        return '字趣启蒙-80偏旁图解全集';
      case 'daily-300':
        return config.dailyTheme === 'unknown'
          ? includeTracing
            ? '字趣启蒙-专属生字描红本'
            : '字趣启蒙-专属生字识字卡'
          : includeTracing
            ? '字趣启蒙-日常800字描红字帖'
            : '字趣启蒙-日常800字识字卡';
      case 'checkin-posters':
        return checkInPack === 'radicals-80'
          ? '字趣启蒙-80偏旁寻宝打卡墙'
          : checkInPack === 'daily-800'
            ? '字趣启蒙-800字八大关卡打卡册'
            : checkInPack === 'certificate'
              ? '字趣启蒙-识字小博士荣誉奖状'
              : '字趣启蒙-800字与80偏旁全套打卡海报';
      case 'bedtime-story':
        return `字趣启蒙-睡前微阅读-${selectedStory?.title ?? '短文'}`;
      case 'word-builder-game':
        return '字趣启蒙-偏旁拼字乐游戏包';
      case 'chants':
      default:
        return '字趣启蒙-三字押韵识字经';
    }
  }, [config.scope, config.dailyTheme, selectedRadical.name, checkInPack, selectedStory?.title]);

  const exportStandaloneFile = useCallback(async () => {
    const container = printContainerRef.current;
    if (!container) return;
    const cssText = collectActiveDocumentCss();
    const embeddedBodyHtml = await serializeContainerWithEmbeddedImages(container);
    const html = buildStandalonePrintDocument({
      title: exportDocumentTitle,
      bodyHtml: embeddedBodyHtml,
      cssText,
      origin: window.location.origin,
      inkSaver: config.colorMode === 'ink-saver',
      pageCount: totalPages,
    });
    const filename = sanitizePrintFilename(exportDocumentTitle);
    downloadStandalonePrintFile(filename, html);
    setPrintNotice({ kind: 'downloaded', filename });
  }, [exportDocumentTitle, config.colorMode, totalPages]);

  const executeDirectPrint = useCallback(async () => {
    const result = await triggerDirectPrint(printContainerRef.current, {
      title: exportDocumentTitle,
      inkSaver: config.colorMode === 'ink-saver',
    });
    if (result === 'blocked') {
      setPrintNotice({ kind: 'iframe-blocked' });
    }
  }, [exportDocumentTitle, config.colorMode]);

  // Execute deferred print or download once all pages mount & strokes finish loading
  useEffect(() => {
    if (!pendingAction || preparingStrokes) return;
    const action = pendingAction;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        if (action === 'print') {
          await executeDirectPrint();
        } else {
          await exportStandaloneFile();
        }
        if (!cancelled) {
          setPendingAction(null);
        }
      })();
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pendingAction, preparingStrokes, executeDirectPrint, exportStandaloneFile]);

  if (!isOpen) return null;

  const needsFullMount =
    !mountAllPages &&
    ((config.scope === 'daily-300' && dailyPages.length > 3) ||
      (config.scope === 'all-radicals' && radicalPages.length > 3));

  const handleTriggerPrint = () => {
    setPrintNotice(null);
    if (needsFullMount) {
      setShowAllPreview(true);
      setPendingAction('print');
      return;
    }
    void executeDirectPrint();
  };

  const handleTriggerDownload = () => {
    setPrintNotice(null);
    if (needsFullMount) {
      setShowAllPreview(true);
      setPendingAction('download');
      return;
    }
    void exportStandaloneFile();
  };

  const isBusy = preparingStrokes || pendingAction !== null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-[2px] print:static print:inset-auto print:bg-white print:overflow-visible"
      role="dialog"
      aria-modal="true"
      aria-label="A4高清打印中心"
    >
      {/* Screen-only Sticky Control Header */}
      <div className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white px-4 sm:px-6 py-3.5 shadow-xs">
        <div className="mx-auto max-w-[1200px] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">A4 高清打印中心（所见即所得）</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              已自动按 A4 竖版分页（共预计 {totalPages} 页） · 打印时请在浏览器勾选“背景图形”以保留彩色偏旁与打卡底色
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTriggerPrint}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F5E55] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              <span>
                {pendingAction === 'print'
                  ? '正在加载全部页面…'
                  : preparingStrokes
                    ? '准备笔画矢量中…'
                    : '立即打印 / 另存 PDF'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleTriggerDownload}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/30 bg-teal-50/70 px-3.5 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100/80 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>{pendingAction === 'download' ? '正在打包…' : '下载当前打印文件'}</span>
            </button>
            {onDownloadAllRadicals && (
              <button
                type="button"
                onClick={onDownloadAllRadicals}
                data-testid="btn-print-modal-download-all-radicals"
                className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-orange-50 px-3.5 py-2 text-sm font-semibold text-orange-900 hover:bg-orange-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileArchive className="h-4 w-4 text-orange-700" />
                <span>下载全部偏旁资料</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭打印中心"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span>返回</span>
            </button>
          </div>
        </div>

        {/* Helpful Inline Feedback Banner (no forced download when sandboxed preview blocks print) */}
        {printNotice && (
          <div
            role="status"
            className={`mx-auto max-w-[1200px] mt-2.5 rounded-lg border px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
              printNotice.kind === 'iframe-blocked'
                ? 'border-amber-300 bg-amber-50 text-amber-950'
                : 'border-emerald-300 bg-emerald-50 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {printNotice.kind === 'iframe-blocked' ? (
                <Info className="h-4 w-4 text-amber-700 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              )}
              <span>
                {printNotice.kind === 'iframe-blocked' ? (
                  <>
                    当前内嵌预览框受浏览器沙盒限制，无法直接弹起系统打印框。请点击右上角「在新标签页打开应用」即可直接弹出打印框，或按需点击右侧
                    <button
                      type="button"
                      onClick={handleTriggerDownload}
                      className="mx-1 font-bold underline text-amber-900 hover:text-amber-700 cursor-pointer"
                    >
                      下载 HTML 备用
                    </button>
                    。
                  </>
                ) : (
                  <>
                    已生成并下载独立高清 A4 打印文件{' '}
                    <strong className="font-semibold">{printNotice.filename}</strong>
                    ，双击用浏览器打开即可直接打印或另存 PDF（也可发到微信/电脑打印）。
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPrintNotice(null)}
              aria-label="关闭打印提示"
              className="text-slate-500 hover:text-slate-800 px-1.5 py-0.5 cursor-pointer"
            >
              知道了
            </button>
          </div>
        )}

        {/* Print Scope & Style Options */}
        <div className="mx-auto max-w-[1200px] mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
          {/* Scope Selector */}
          <div className="inline-flex flex-wrap items-center p-1 rounded-lg bg-slate-100">
            {(
              [
                { id: 'checkin-posters', label: '打卡海报(800字/80偏旁)' },
                { id: 'single-radical', label: '单偏旁套装' },
                { id: 'all-radicals', label: '80偏旁全集' },
                { id: 'daily-300', label: '日常800识字卡' },
                { id: 'bedtime-story', label: '睡前微阅读单' },
                { id: 'word-builder-game', label: '偏旁拼字游戏包' },
                { id: 'chants', label: '三字识字经' },
              ] as Array<{ id: PrintScope; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setShowAllPreview(false);
                  setPrintNotice(null);
                  setConfig((prev) => ({ ...prev, scope: s.id }));
                }}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.scope === s.id
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Contextual Sub-Selector */}
          {config.scope === 'checkin-posters' && (
            <>
              <select
                aria-label="选择打卡海报内容"
                value={checkInPack}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    checkInPack: e.target.value as CheckInPosterPack,
                  }))
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="all">完整打卡大礼包（80偏旁 + 800字 + 奖状，11页）</option>
                <option value="radicals-80">仅 80个偏旁寻宝打卡墙（2页）</option>
                <option value="daily-800">仅 800字八大关卡打卡册（8页）</option>
                <option value="certificate">仅 识字小博士荣誉奖状（1页）</option>
              </select>

              <select
                aria-label="选择打卡海报风格"
                value={checkInTheme}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    checkInTheme: e.target.value as CheckInPosterTheme,
                  }))
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="storybook-color">绘本彩色打卡版（贴墙好看）</option>
                <option value="coloring-line">省墨涂色打卡版（学一字涂一格）</option>
              </select>

              <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkInShowPinyin}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, checkInShowPinyin: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>显示拼音</span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkInSyncProgress}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, checkInSyncProgress: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                />
                <span>标出已掌握进度</span>
              </label>
            </>
          )}

          {config.scope === 'single-radical' && (
            <select
              aria-label="选择要打印的偏旁"
              value={config.radicalId}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, radicalId: Number(e.target.value) }))
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              {RADICALS_80.map((r) => (
                <option key={r.id} value={r.id}>
                  #{String(r.id).padStart(2, '0')} {r.symbol} {r.name}（{r.meaningTag}）
                </option>
              ))}
            </select>
          )}

          {config.scope === 'all-radicals' && (
            <select
              aria-label="选择80偏旁排序方式"
              value={sortRadicals}
              onChange={(e) => setSortRadicals(e.target.value as 'featured' | 'patent')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="featured">启蒙高频序（氵/灬/山/门优先）</option>
              <option value="patent">专利 CN101441821A 笔画序号 (1-80)</option>
            </select>
          )}

          {config.scope === 'daily-300' && (
            <select
              aria-label="选择日常800字打印范围"
              value={config.dailyTheme}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  dailyTheme: e.target.value as DailyTheme | 'all' | 'unknown' | 'unmastered',
                }))
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="unknown">仅打印不认识的生字（共 {unknownDailyCount} 字）</option>
              <option value="all">整本日常 800 字（约 160 页）</option>
              <option value="unmastered">仅打印尚未描红通关的字</option>
              {DAILY_800_GROUPS.map((g) => (
                <option key={g.index} value={g.theme}>
                  第 {g.index} 组·{g.theme}（{g.rangeLabel}，约 20 页）
                </option>
              ))}
            </select>
          )}

          {config.scope === 'bedtime-story' && selectedStory && (
            <>
              <select
                aria-label="选择要打印的睡前短文"
                value={selectedStory.id}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, storyId: e.target.value }))
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                {stories.map((st) => {
                  const core = getStoryCoreStudyChars(
                    st,
                    recognizedChars,
                    MAX_STORY_LEARN_CHARS,
                    charMemory
                  );
                  const suffix = core.isReviewFallback
                    ? '全篇已会·温习'
                    : `待学 ${core.chars.slice(0, 5).join(' ')}`;
                  return (
                    <option key={st.id} value={st.id}>
                      《{st.title}》（{suffix}）
                    </option>
                  );
                })}
              </select>

              <select
                aria-label="选择绘本闯关题型组合"
                value={storyPrintGameMode}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    storyPrintGameMode: e.target.value as StoryPrintGameMode,
                  }))
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="smart">闯关题：智能轮换（2关 · 大字不拥挤）</option>
                <option value="all">闯关题：全套 8 关大礼包（自动加页）</option>
                <option value="custom">闯关题：自选喜欢的题型</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    storyPrintGameSeed: (prev.storyPrintGameSeed ?? 0) + 1,
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>换一套题</span>
              </button>
            </>
          )}

          {config.scope === 'word-builder-game' && (
            <>
              <select
                aria-label="选择拼字游戏打印范围"
                value={wbRange}
                onChange={(e) => {
                  setShowAllPreview(false);
                  setConfig((prev) => ({
                    ...prev,
                    wordBuilderRange: e.target.value as WordBuilderPrintRange,
                  }));
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="single-family">当前单个母字家族（推荐当日玩）</option>
                <option value="unknown-families">仅含不认识生字的母字家族</option>
                <option value="all-families">全部 18 组母字家族全集</option>
              </select>

              {wbRange === 'single-family' && (
                <select
                  aria-label="选择要打印的母字家族"
                  value={wbFamilyId}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, wordBuilderFamilyId: e.target.value }))
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  {WORD_BUILDER_FAMILIES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title}（{f.combinations.map((c) => c.resultChar).join('/')}）
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="选择拼字游戏资料形式"
                value={wbStyle}
                onChange={(e) => {
                  setShowAllPreview(false);
                  setConfig((prev) => ({
                    ...prev,
                    wordBuilderStyle: e.target.value as WordBuilderPrintStyle,
                  }));
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="both">完整游戏包（剪裁卡牌 + 连线闯关纸）</option>
                <option value="cutout-cards">仅打印可剪裁桌面卡牌</option>
                <option value="worksheet">仅打印纸面连线写字闯关单</option>
              </select>

              <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config.hideCardAnswers)}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, hideCardAnswers: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>隐藏答案（防剧透盲测）</span>
              </label>
            </>
          )}

          {(config.scope === 'single-radical' ||
            config.scope === 'word-builder-game' ||
            (config.scope === 'daily-300' && config.dailyTheme !== 'unknown')) && (
            <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(config.skipRecognized)}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, skipRecognized: e.target.checked }))
                }
                className="rounded border-slate-300 text-orange-600 focus:ring-orange-600"
              />
              <span>跳过已认识的字</span>
            </label>
          )}

          {(config.scope === 'bedtime-story' ||
            config.scope === 'daily-300' ||
            config.scope === 'single-radical') && (
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-slate-700 font-medium cursor-pointer hover:bg-slate-100">
              <input
                type="checkbox"
                data-testid="print-include-tracing-checkbox"
                checked={includeTracing}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    includeTracing: e.target.checked,
                    storyPrintLayout: e.target.checked ? 'read-and-trace' : 'storybook',
                  }))
                }
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>附带基础描红格（选勾）</span>
            </label>
          )}

          {/* Color & Grid toggles */}
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {config.scope !== 'checkin-posters' && (
              <>
                <select
                  aria-label="打印色彩模式"
                  value={config.colorMode}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      colorMode: e.target.value as 'color' | 'ink-saver',
                    }))
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value="color">标准彩色版（还原图1/图2）</option>
                  <option value="ink-saver">省墨简洁版</option>
                </select>

                <select
                  aria-label="字帖格线样式"
                  value={config.gridStyle}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      gridStyle: e.target.value as 'tianzige' | 'mizige',
                    }))
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value="tianzige">田字格</option>
                  <option value="mizige">米字格</option>
                </select>
              </>
            )}

            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeCover}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, includeCover: e.target.checked }))
                }
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>附带封面页</span>
            </label>
          </div>
        </div>

        {/* Custom 8-Game Toggle Bar (shown when bedtime-story + custom game mode) */}
        {config.scope === 'bedtime-story' && storyPrintGameMode === 'custom' && (
          <div
            className="mx-auto max-w-[1200px] mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs"
            data-testid="print-custom-games-bar"
          >
            <span className="font-semibold text-slate-600 shrink-0">
              勾选题型（每 2 关自动排 1 页）：
            </span>
            {ALL_STORY_QUIZ_META.map((meta) => {
              const checked = storyPrintSelectedGames.includes(meta.id);
              return (
                <button
                  key={meta.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => {
                    setConfig((prev) => {
                      const cur = prev.storyPrintSelectedGames ?? storyPrintSelectedGames;
                      const exists = cur.includes(meta.id);
                      if (exists && cur.length <= 1) return prev; // Keep at least 1 game selected
                      const next = exists
                        ? cur.filter((id) => id !== meta.id)
                        : [...cur, meta.id];
                      return { ...prev, storyPrintSelectedGames: next };
                    });
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    checked
                      ? 'border-[#157A6E] bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {checked ? '✓ ' : ''}
                  {meta.shortTitle}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Printable A4 Pages Container */}
      <div
        ref={printContainerRef}
        className={`mx-auto max-w-[920px] py-6 px-4 space-y-6 print:max-w-none print:p-0 print:space-y-0 ${
          config.colorMode === 'ink-saver' ? 'ink-saver-mode' : ''
        }`}
      >
        {/* Optional Printable Cover Page */}
        {config.includeCover && (
          <section className="print-page rounded-lg border border-slate-300 bg-white p-10 shadow-sm min-h-[1080px] flex flex-col items-center justify-between text-center">
            <div className="w-full flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-3">
              <span>幼升小汉字结构快速识字法 · CN101441821A</span>
              <span>A4 描红启蒙教程</span>
            </div>

            <div className="space-y-6 my-auto">
              <p className="text-sm font-semibold tracking-widest text-[#157A6E]">
                字趣启蒙 · 学前至小学一年级衔接字帖
              </p>
              <h1 className="text-4xl font-bold text-slate-900 leading-snug">
                {config.scope === 'single-radical'
                  ? `偏旁精讲：${selectedRadical.symbol} ${selectedRadical.name}`
                  : config.scope === 'all-radicals'
                    ? '80个小学常用偏旁图解全集'
                    : config.scope === 'daily-300'
                      ? config.dailyTheme === 'unknown'
                        ? `幼升小专属生字描红本（共 ${dailyList.length} 字）`
                        : '幼升小日常 800 字偏旁拆解描红本'
                      : config.scope === 'checkin-posters'
                        ? '80个偏旁 + 800个高频字 · 小朋友专属打卡冒险册'
                        : config.scope === 'bedtime-story'
                          ? `睡前微阅读单 · 《${selectedStory?.title ?? '今日生字小短文'}》`
                          : config.scope === 'word-builder-game'
                            ? '偏旁拼字乐 · 桌面卡牌与闯关游戏包'
                            : '汉字结构三字押韵识字经'}
              </h1>
              <p className="text-base text-slate-600 max-w-lg mx-auto">
                生字熟旁 · 象形记忆 · 朱红偏旁双色标识 · 规范笔顺田字格描红
              </p>

              <div className="pt-8 grid grid-cols-2 gap-6 max-w-sm mx-auto text-left text-sm text-slate-700">
                <div className="border-b border-slate-400 pb-1">姓名：</div>
                <div className="border-b border-slate-400 pb-1">日期：</div>
              </div>
            </div>

            <div className="text-xs text-slate-400">
              建议每日学习 1–2 个偏旁与 5–6 个关联字，先看笔顺动画，再于纸面田字格工整描红
            </div>
          </section>
        )}

        {/* Scope 1: Single Radical Kit (1 Fig 1 Card + Its Fig 2 Character Rows) */}
        {config.scope === 'single-radical' && (
          <section className="print-page rounded-lg border border-slate-300 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-2">
              <span>
                字趣启蒙 · 偏旁第 {selectedRadical.id} 课：{selectedRadical.symbol}{' '}
                {selectedRadical.name}
              </span>
              <span>姓名：__________  日期：__________</span>
            </div>

            <RadicalCardFig1
              radical={selectedRadical}
              gridStyle={config.gridStyle}
              printMode={true}
              customOriginImg={customImages[makeIllustrationKey(selectedRadical.id, 'origin')]}
              customSceneImg={customImages[makeIllustrationKey(selectedRadical.id, 'scene')]}
            />

            <Fig2HeaderBanner
              radicalSymbol={selectedRadical.symbol}
              shortMeaning={selectedRadical.shortMeaning}
              printMode={true}
            />

            <div className="space-y-2.5">
              {singleRadicalRows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-xs text-slate-600">
                  该偏旁的关联字孩子都已经认识啦！可取消勾选上方「跳过已认识的字」以打印全部关联字。
                </div>
              ) : (
                singleRadicalRows.map((row) => (
                  <CharacterRowFig2
                    key={row.id}
                    item={row}
                    gridStyle={config.gridStyle}
                    printMode={true}
                    showTracing={includeTracing}
                  />
                ))
              )}
            </div>
          </section>
        )}

        {/* Scope 2: All 80 Radicals (3 Fig-1 Cards per A4 Page!) */}
        {config.scope === 'all-radicals' && (
          <>
            {(mountAllPages ? radicalPages : radicalPages.slice(0, 3)).map((pageCards, pageIdx) => (
              <section
                key={pageIdx}
                className="print-page rounded-lg border border-slate-300 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500 pb-1">
                  <span>幼升小 80 偏旁图解教程（图1标准版）</span>
                  <span className="tabular-nums">
                    第 {pageIdx + 1} / {radicalPages.length} 页
                  </span>
                </div>

                <div className="space-y-3">
                  {pageCards.map((radical) => (
                    <RadicalCardFig1
                      key={radical.id}
                      radical={radical}
                      gridStyle={config.gridStyle}
                      printMode={true}
                      customOriginImg={customImages[makeIllustrationKey(radical.id, 'origin')]}
                      customSceneImg={customImages[makeIllustrationKey(radical.id, 'scene')]}
                    />
                  ))}
                </div>
              </section>
            ))}
            {!mountAllPages && radicalPages.length > 3 && (
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs sm:text-sm text-slate-600 shadow-xs">
                <span className="tabular-nums">
                  为保证屏幕预览流畅，当前仅展示前 3 页；点击「立即打印 / 另存 PDF」将自动输出全部{' '}
                  <strong className="text-slate-900">{radicalPages.length}</strong> 页（80 个偏旁）
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllPreview(true)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  展开预览全部 {radicalPages.length} 页
                </button>
              </div>
            )}
          </>
        )}

        {/* Scope 3: Daily 300 Characters (Fig 2 rows, 6 per A4 Page) */}
        {config.scope === 'daily-300' &&
          (dailyPages.length === 0 ? (
            <section className="print-page rounded-lg border border-slate-300 bg-white p-10 text-center text-slate-600">
              当前所选范围没有待打印的生字（这些字孩子都已经掌握啦！）
            </section>
          ) : (
            <>
              {(mountAllPages ? dailyPages : dailyPages.slice(0, 3)).map((pageRows, pageIdx) => {
                const firstRad = RADICAL_BY_ID.get(pageRows[0].radicalId);
                const secondRad = pageRows.find((r) => r.radicalId !== pageRows[0].radicalId)
                  ? RADICAL_BY_ID.get(
                      pageRows.find((r) => r.radicalId !== pageRows[0].radicalId)!.radicalId
                    )
                  : undefined;

                return (
                  <section
                    key={pageIdx}
                    className="print-page rounded-lg border border-slate-300 bg-white p-5 shadow-sm space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {includeTracing
                          ? '幼升小日常 800 字偏旁拆解描红字帖 · '
                          : '幼升小日常 800 字偏旁拆解识字卡 · '}
                        {config.dailyTheme === 'unknown'
                          ? `仅打印不认识的生字（共 ${dailyList.length} 字）`
                          : config.dailyTheme === 'all'
                            ? config.skipRecognized
                              ? `已跳过认识的字（共 ${dailyList.length} 字）`
                              : '全集'
                            : config.dailyTheme === 'unmastered'
                              ? '待巩固生字'
                              : config.skipRecognized
                                ? `${config.dailyTheme}（仅生字）`
                                : config.dailyTheme}
                      </span>
                      <span className="tabular-nums">
                        第 {pageIdx + 1} / {dailyPages.length} 页
                      </span>
                    </div>

                    {firstRad && (
                      <Fig2HeaderBanner
                        radicalSymbol={firstRad.symbol}
                        shortMeaning={firstRad.shortMeaning}
                        secondaryRadicalSymbol={secondRad?.symbol}
                        secondaryShortMeaning={secondRad?.shortMeaning}
                        printMode={true}
                      />
                    )}

                    <div className="space-y-2.5">
                      {pageRows.map((row) => (
                        <CharacterRowFig2
                          key={row.id}
                          item={row}
                          gridStyle={config.gridStyle}
                          printMode={true}
                          showTracing={includeTracing}
                          showRank={true}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
              {!mountAllPages && dailyPages.length > 3 && (
                <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs sm:text-sm text-slate-600 shadow-xs">
                  <span className="tabular-nums">
                    为保证屏幕预览流畅，当前仅渲染前 3 页；点击「立即打印 / 另存 PDF」将自动加载全部{' '}
                    <strong className="text-slate-900">{dailyPages.length}</strong> 页（共{' '}
                    <strong className="text-orange-700">{dailyList.length}</strong> 字，推荐按单个分组打印每次约 17 页）
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllPreview(true)}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    展开预览全部 {dailyPages.length} 页
                  </button>
                </div>
              )}
            </>
          ))}

        {/* Scope 4: Patent Three-Character Rhyming Chants */}
        {config.scope === 'chants' &&
          chantPages.map((pageSections, pageIdx) => (
            <section
              key={pageIdx}
              className="print-page rounded-lg border border-slate-300 bg-white p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-2">
                <span>专利 CN101441821A · 三字押韵识字经（晨读注音版）</span>
                <span className="tabular-nums">
                  第 {pageIdx + 1} / {chantPages.length} 页
                </span>
              </div>

              <div className="space-y-4">
                {pageSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="avoid-break rounded-xl border border-teal-700/40 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-slate-900">{sec.title}</h3>
                      <span className="text-xs text-slate-500">
                        偏旁：
                        {sec.radicalIds
                          .map((id) => RADICAL_BY_ID.get(id)?.symbol)
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-3">
                      {sec.lines.map((l, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg bg-[#FFFBF2] border border-orange-200 py-2.5 flex items-center justify-center gap-2"
                        >
                          {l.map((ch, cIdx) => (
                            <div key={cIdx} className="flex flex-col items-center">
                              <span className="text-xs font-medium text-orange-700 leading-none mb-1">
                                {ch.pinyin}
                              </span>
                              <span className="font-kai text-2xl font-bold text-slate-900 leading-none">
                                {ch.char}
                              </span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-600">{sec.explanation}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}

        {/* Scope 5: Printable Word Builder Tabletop Cards & Paper Matching Worksheets */}
        {config.scope === 'word-builder-game' && (
          <WordBuilderPrintSheets
            families={wbSelectedFamilies}
            style={wbStyle}
            recognizedChars={recognizedChars}
            skipRecognized={Boolean(config.skipRecognized)}
            hideCardAnswers={Boolean(config.hideCardAnswers)}
            gridStyle={config.gridStyle}
            showAllPreview={showAllPreview}
            onExpandPreview={() => setShowAllPreview(true)}
          />
        )}

        {/* Scope 6: Printable Bedtime Micro-Reading Sheet (Storybook / Read-and-Trace) */}
        {config.scope === 'bedtime-story' && selectedStory && (
          <BedtimeStoryPrintSheet
            story={selectedStory}
            layout={storyPrintLayout}
            gridStyle={config.gridStyle}
            imageUrl={
              customImages[makeStoryIllustrationKey(selectedStory.id)] ||
              selectedStory.defaultImageUrl
            }
            recognizedChars={recognizedChars}
            charMemory={charMemory}
            customImages={customImages}
            gameMode={storyPrintGameMode}
            selectedGames={storyPrintSelectedGames}
            gameSeed={storyPrintGameSeed}
            includeTracing={includeTracing}
          />
        )}

        {/* Scope 7: Kids Check-In Wall Posters (80 Radicals + 800 Characters + Honor Certificate) */}
        {config.scope === 'checkin-posters' && (
          <CheckInPosterSheets
            pack={checkInPack}
            theme={checkInTheme}
            showPinyin={checkInShowPinyin}
            syncProgress={checkInSyncProgress}
            recognizedChars={recognizedChars}
            masteredRadicals={masteredRadicals}
          />
        )}
      </div>
    </div>
  );
};
