import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Layers,
  Printer,
  Scissors,
  X,
} from 'lucide-react';
import type { LearningProgress } from '../types/literacy';
import { RADICALS_80, RADICAL_BY_ID } from '../data/radicals80';
import {
  buildRadicalCraftEntries,
  getAllStemWheelOptions,
  type CraftPrintPageSpec,
  type EpsonPrintBatch,
} from '../utils/radicalCraftEngine';
import {
  buildStandalonePrintDocument,
  collectActiveDocumentCss,
  downloadStandalonePrintFile,
  sanitizePrintFilename,
  serializeContainerWithEmbeddedImages,
  triggerDirectPrint,
} from '../utils/printHelper';
import {
  FlipPeekComponentPrintPage,
  MagnetStickerComponentPrintPage,
  PullStripComponentPrintPage,
  RotaryWheelComponentPrintPage,
} from './RadicalCraftArtwork';

interface RadicalCraftPrintModalProps {
  isOpen: boolean;
  batches: EpsonPrintBatch[];
  progress: LearningProgress;
  onClose: () => void;
}

export const RadicalCraftPrintModal: React.FC<RadicalCraftPrintModalProps> = ({
  isOpen,
  batches,
  progress,
  onClose,
}) => {
  const [selectedBatchIdx, setSelectedBatchIdx] = useState<'all' | number>(
    batches.length > 1 ? 1 : 'all'
  );
  const [inkSaver, setInkSaver] = useState(false);
  const [printNotice, setPrintNotice] = useState<{
    tone: 'info' | 'success';
    message: string;
  } | null>(null);
  const [printedBatchIds, setPrintedBatchIds] = useState<number[]>([]);
  const printableAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedBatchIdx(batches.length > 1 ? batches[0].batchIndex : 'all');
    setPrintNotice(null);
    setPrintedBatchIds([]);
  }, [isOpen, batches]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('craft-print-modal-open');
    return () => {
      document.body.classList.remove('craft-print-modal-open');
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const stemOptionsByMode = useMemo(
    () => ({
      unknownFirst: getAllStemWheelOptions(progress, true),
      defaultOrder: getAllStemWheelOptions(progress, false),
    }),
    [progress]
  );

  const visibleBatches = useMemo(() => {
    if (selectedBatchIdx === 'all') return batches;
    const hit = batches.find((b) => b.batchIndex === selectedBatchIdx);
    return hit ? [hit] : batches;
  }, [batches, selectedBatchIdx]);

  const activeSingleBatch = useMemo(() => {
    if (selectedBatchIdx === 'all') return batches.length === 1 ? batches[0] : null;
    return batches.find((b) => b.batchIndex === selectedBatchIdx) ?? null;
  }, [batches, selectedBatchIdx]);

  const flattenedPages = useMemo(() => {
    const out: Array<{
      spec: CraftPrintPageSpec;
      batch: EpsonPrintBatch;
      pageNumber: number;
    }> = [];
    let counter = 0;
    for (const batch of visibleBatches) {
      for (const spec of batch.pages) {
        counter += 1;
        out.push({ spec, batch, pageNumber: counter });
      }
    }
    return out;
  }, [visibleBatches]);

  const totalAllPages = useMemo(
    () => batches.reduce((sum, b) => sum + b.pages.length, 0),
    [batches]
  );

  if (!isOpen) return null;

  const currentTitle = activeSingleBatch
    ? `字趣启蒙-EpsonL4266-第${activeSingleBatch.batchIndex}批-${activeSingleBatch.material.shortName}`
    : `字趣启蒙-EpsonL4266-多组件偏旁教具-${totalAllPages}页`;

  const handleDownloadStandalone = async () => {
    const container = printableAreaRef.current;
    if (!container) return;
    const cssText = collectActiveDocumentCss();
    const embeddedBodyHtml = await serializeContainerWithEmbeddedImages(container);
    const html = buildStandalonePrintDocument({
      title: currentTitle,
      bodyHtml: embeddedBodyHtml,
      cssText,
      origin: window.location.origin,
      inkSaver,
      pageCount: flattenedPages.length,
    });
    const filename = sanitizePrintFilename(currentTitle);
    downloadStandalonePrintFile(filename, html);
    setPrintNotice({
      tone: 'success',
      message: `已导出独立 A4 打印文件「${filename}」（共 ${flattenedPages.length} 页）。请打开该文件并以 100% 实际大小打印至 Epson L4266，保证各组件毫米精准匹配。`,
    });
  };

  const handleTriggerPrint = async () => {
    const result = await triggerDirectPrint(printableAreaRef.current, {
      title: currentTitle,
      inkSaver,
    });
    if (result === 'blocked') {
      setPrintNotice({
        tone: 'info',
        message:
          '当前内嵌预览框受浏览器沙盒限制，无法直接弹起系统打印框。请点击右上角「在新标签页打开应用」即可直接弹出 Epson L4266 打印框；或按需点击上方「下载独立打印版」备用。',
      });
    } else {
      if (activeSingleBatch && !printedBatchIds.includes(activeSingleBatch.batchIndex)) {
        setPrintedBatchIds((prev) => [...prev, activeSingleBatch.batchIndex]);
      }
      setPrintNotice({
        tone: 'success',
        message: activeSingleBatch
          ? `已调起第 ${activeSingleBatch.batchIndex} 批打印框（${activeSingleBatch.material.shortName}，共 ${activeSingleBatch.pages.length} 页组件页，请选 100% 实际大小）。`
          : `已调起全部 ${flattenedPages.length} 页组件打印框（请选 100% 实际大小）。`,
      });
    }
  };

  const renderPage = (
    spec: CraftPrintPageSpec,
    batch: EpsonPrintBatch,
    pageIndex: number,
    totalPages: number
  ) => {
    const radical = RADICAL_BY_ID.get(spec.radicalId) ?? RADICALS_80[0];
    const batchLabel =
      batches.length > 1 ? `第 ${batch.batchIndex}/${batches.length} 批` : undefined;

    if (spec.craftType === 'stem-wheel') {
      const pool = spec.prioritizeUnknown
        ? stemOptionsByMode.unknownFirst
        : stemOptionsByMode.defaultOrder;
      const stemData = pool.find((s) => s.id === spec.stemId) ?? pool[0];
      return (
        <RotaryWheelComponentPrintPage
          key={spec.pageId}
          mode="stem-wheel"
          componentRole={spec.componentRole}
          stemData={stemData}
          themeId={spec.themeId}
          material={batch.material}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />
      );
    }

    const entries = buildRadicalCraftEntries(radical, progress, {
      maxCount: spec.craftType === 'magnet-sticker' ? 8 : 6,
      prioritizeUnknown: spec.prioritizeUnknown,
    });

    if (spec.craftType === 'pull-strip') {
      return (
        <PullStripComponentPrintPage
          key={spec.pageId}
          radical={radical}
          entries={entries}
          themeId={spec.themeId}
          material={batch.material}
          componentRole={spec.componentRole}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />
      );
    }

    if (spec.craftType === 'radical-wheel') {
      return (
        <RotaryWheelComponentPrintPage
          key={spec.pageId}
          mode="radical-wheel"
          componentRole={spec.componentRole}
          radical={radical}
          radicalEntries={entries}
          themeId={spec.themeId}
          material={batch.material}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />
      );
    }

    if (spec.craftType === 'flip-peek') {
      return (
        <FlipPeekComponentPrintPage
          key={spec.pageId}
          radical={radical}
          entries={entries}
          themeId={spec.themeId}
          material={batch.material}
          componentRole={spec.componentRole}
          pageIndex={pageIndex}
          totalPages={totalPages}
          batchLabel={batchLabel}
        />
      );
    }

    return (
      <MagnetStickerComponentPrintPage
        key={spec.pageId}
        radical={radical}
        entries={entries}
        themeId={spec.themeId}
        material={batch.material}
        componentRole={spec.componentRole}
        pageIndex={pageIndex}
        totalPages={totalPages}
        batchLabel={batchLabel}
      />
    );
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs overflow-y-auto print:static print:bg-white print:overflow-visible"
      role="dialog"
      aria-modal="true"
      aria-label="Epson L4266 多组件分材质打印台"
      data-testid="radical-craft-print-modal"
    >
      {/* Top Control Bar (hidden on paper) */}
      <div className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-[1040px] px-4 py-3 space-y-3">
          {/* Row 1: Title + Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
                <Printer className="h-5 w-5 text-[#157A6E]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  Epson L4266 多组件分材质打印台（{batches.length} 种材质 · {totalAllPages} 张独立组件 A4）
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  每个玩具的「组件①」与「组件②」已拆分为 1:1 实寸独立页面，请勾选「100% 实际大小」打印
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg px-2.5 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inkSaver}
                  onChange={(e) => setInkSaver(e.target.checked)}
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>省墨模式</span>
              </label>

              <button
                type="button"
                onClick={handleDownloadStandalone}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>下载独立打印文件</span>
              </button>

              <button
                type="button"
                onClick={handleTriggerPrint}
                data-testid="epson-batch-print-btn"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>
                  {activeSingleBatch
                    ? `打印第 ${activeSingleBatch.batchIndex} 批（${activeSingleBatch.pages.length}页）`
                    : `打印全部（${flattenedPages.length}页）`}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭打印预览"
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Row 2: Material Batch Switcher Tabs */}
          <div
            className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100"
            role="tablist"
            aria-label="按材质分批打印切换"
          >
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
              <Layers className="h-3.5 w-3.5" />
              <span>分批装纸：</span>
            </span>

            {batches.map((batch) => {
              const selected = selectedBatchIdx === batch.batchIndex;
              const isDone = printedBatchIds.includes(batch.batchIndex);
              return (
                <button
                  key={batch.material.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  data-testid={`epson-batch-tab-${batch.material.id}`}
                  onClick={() => setSelectedBatchIdx(batch.batchIndex)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    selected
                      ? `${batch.material.borderClass} ${batch.material.bgClass} ${batch.material.textClass} shadow-xs`
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: batch.material.accentHex }}
                  />
                  <span>
                    第 {batch.batchIndex} 批 · {batch.material.shortName}（{batch.pages.length}页）
                  </span>
                  {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                </button>
              );
            })}

            {batches.length > 1 && (
              <button
                type="button"
                role="tab"
                aria-selected={selectedBatchIdx === 'all'}
                data-testid="epson-batch-tab-all"
                onClick={() => setSelectedBatchIdx('all')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedBatchIdx === 'all'
                    ? 'border-slate-800 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                全部材质总览（{totalAllPages}页）
              </button>
            )}
          </div>

          {/* Row 3: Exact Epson L4266 Paper Loading & Driver Instructions */}
          {activeSingleBatch ? (
            <div
              className={`rounded-xl border-2 ${activeSingleBatch.material.borderClass} ${activeSingleBatch.material.bgClass} px-3.5 py-2.5 text-xs`}
              data-testid="epson-active-batch-guide"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <span
                    className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: activeSingleBatch.material.accentHex }}
                  >
                    当前请装纸：{activeSingleBatch.material.fullName}
                  </span>
                  <span className="text-slate-600 font-medium">
                    包含零件：{activeSingleBatch.pages.map((p) => `${p.componentCode}${p.componentName}`).join('、')}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-700">
                  务必选「100% 实际大小」+ 勾选「背景图形」
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] text-slate-700">
                <div className="rounded-lg bg-white/80 px-2.5 py-1.5 border border-slate-200/70">
                  <div className="font-bold text-slate-900">① 进纸托盘</div>
                  <div className="mt-0.5">{activeSingleBatch.material.feedTray}</div>
                </div>
                <div className="rounded-lg bg-white/80 px-2.5 py-1.5 border border-slate-200/70">
                  <div className="font-bold text-slate-900">② 驱动纸张类型</div>
                  <div className="mt-0.5">{activeSingleBatch.material.driverPaperType}</div>
                </div>
                <div className="rounded-lg bg-white/80 px-2.5 py-1.5 border border-slate-200/70">
                  <div className="font-bold text-slate-900">③ 打印质量与单双面</div>
                  <div className="mt-0.5">
                    质量：{activeSingleBatch.material.printQuality} ·{' '}
                    {activeSingleBatch.material.duplexAdvice}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 px-2.5 py-1.5 border border-slate-200/70">
                  <div className="font-bold text-slate-900 flex items-center gap-1">
                    <Scissors className="h-3 w-3 text-slate-600" />
                    <span>④ 晾干与裁剪提示</span>
                  </div>
                  <div className="mt-0.5">{activeSingleBatch.material.dryTip}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>多材质混排提示：</strong>
                当前总览包含 <strong>{batches.length} 种不同纸材</strong>（
                {batches.map((b) => `${b.material.shortName} ${b.pages.length}页`).join(' + ')}
                ）。因 Epson L4266 只有一个后进纸口，强烈建议点击上方<strong>「第 1 批」「第 2 批」</strong>标签，按纸材分批装纸打印！
              </div>
            </div>
          )}

          {printNotice && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 ${
                printNotice.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{printNotice.message}</span>
            </div>
          )}
        </div>
      </div>

      {/* Printable 1:1 Millimeter A4 Component Pages */}
      <div
        ref={printableAreaRef}
        className={`mx-auto max-w-[860px] px-4 py-6 space-y-6 print:max-w-none print:p-0 print:space-y-0 ${
          inkSaver ? 'ink-saver-mode' : ''
        }`}
      >
        {flattenedPages.map(({ spec, batch, pageNumber }) =>
          renderPage(spec, batch, pageNumber, flattenedPages.length)
        )}
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};
