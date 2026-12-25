import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Download,
  FileArchive,
  FileText,
  Loader2,
  PackageCheck,
  Printer,
  X,
} from 'lucide-react';
import type { LearningProgress } from '../types/literacy';
import { RADICALS_80, RADICAL_BY_ID } from '../data/radicals80';
import { getCharactersForRadical } from '../data/characters300';
import { PATENT_CHANTS } from '../data/chants';
import { chunkForPrintPages } from '../utils/literacyEngine';
import {
  buildRadicalCraftEntries,
  EPSON_L4266_MATERIALS,
  getAllStemWheelOptions,
} from '../utils/radicalCraftEngine';
import {
  buildStandalonePrintDocument,
  collectActiveDocumentCss,
  serializeContainerWithEmbeddedImages,
  triggerDirectPrint,
} from '../utils/printHelper';
import {
  buildAllRadicalsExportPlan,
  buildBulkExportReadme,
  packUtf8FilesToZip,
  type RadicalBulkBookletTask,
} from '../utils/radicalBulkExportEngine';
import { prefetchHanziBatch } from '../services/hanziDataClient';
import { makeIllustrationKey } from '../services/illustrationStore';
import { RadicalCardFig1 } from './RadicalCardFig1';
import { CharacterRowFig2, Fig2HeaderBanner } from './CharacterRowFig2';
import { CheckInPosterSheets } from './CheckInPosterSheets';
import { ConfusableRadicalsPrintPages } from './ConfusableRadicalsPanel';
import {
  FlipPeekComponentPrintPage,
  MagnetStickerComponentPrintPage,
  PullStripComponentPrintPage,
  RotaryWheelComponentPrintPage,
} from './RadicalCraftArtwork';

interface RadicalBulkDownloadModalProps {
  isOpen: boolean;
  progress: LearningProgress;
  gridStyle: 'tianzige' | 'mizige';
  masteredRadicals: Set<number>;
  recognizedChars: Set<string>;
  customImages: Record<string, string>;
  onClose: () => void;
}

function waitForPaint(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.setTimeout(resolve, 25);
      });
    });
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const RadicalBulkDownloadModal: React.FC<RadicalBulkDownloadModalProps> = ({
  isOpen,
  progress,
  gridStyle,
  masteredRadicals,
  recognizedChars,
  customImages,
  onClose,
}) => {
  const chantPages = useMemo(() => chunkForPrintPages(PATENT_CHANTS, 4), []);
  const stemOptions = useMemo(() => getAllStemWheelOptions(progress, false), [progress]);
  const plan = useMemo(
    () => buildAllRadicalsExportPlan(RADICALS_80, stemOptions.length, chantPages.length),
    [stemOptions.length, chantPages.length]
  );

  const [phase, setPhase] = useState<'idle' | 'preparing' | 'packing' | 'zipping' | 'done' | 'error'>('idle');
  const [completedCount, setCompletedCount] = useState(0);
  const [currentLabel, setCurrentLabel] = useState('');
  const [activeTask, setActiveTask] = useState<RadicalBulkBookletTask | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [quickPdfBusyId, setQuickPdfBusyId] = useState<string | null>(null);
  const [quickPdfNotice, setQuickPdfNotice] = useState<string | null>(null);
  const [downloadMeta, setDownloadMeta] = useState<{
    blobUrl: string;
    filename: string;
    sizeBytes: number;
    fileCount: number;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cancelledRef = useRef(false);
  const activeRunIdRef = useRef(0);
  const blobUrlRef = useRef<string | null>(null);

  const revokeBlobUrl = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  const triggerZipDownload = useCallback((blobUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  const startExport = useCallback(async () => {
    const runId = ++activeRunIdRef.current;
    cancelledRef.current = false;
    revokeBlobUrl();
    setDownloadMeta(null);
    setErrorMessage(null);
    setCompletedCount(0);
    setPhase('preparing');
    setCurrentLabel('正在预加载全部 80 个偏旁与关联字的规范笔顺矢量数据…');

    try {
      // 1. Prefetch all stroke-order JSONs in one fast batch (capped at 4.5s)
      const allChars: string[] = [];
      for (const r of RADICALS_80) {
        allChars.push(r.writerChar ?? r.symbol);
        for (const row of getCharactersForRadical(r.id)) {
          allChars.push(row.char);
        }
      }
      await Promise.race([
        prefetchHanziBatch(allChars),
        new Promise<void>((resolve) => window.setTimeout(resolve, 4500)),
      ]);

      if (cancelledRef.current || activeRunIdRef.current !== runId) return;

      const cssText = collectActiveDocumentCss();
      const files: Record<string, string> = {};
      setPhase('packing');

      // 2. Render & serialize each booklet sequentially (keeps peak DOM tiny and responsive)
      for (let i = 0; i < plan.tasks.length; i++) {
        if (cancelledRef.current || activeRunIdRef.current !== runId) return;
        const task = plan.tasks[i];
        setCurrentLabel(`正在打包（${i + 1}/${plan.tasks.length}）：${task.label}`);
        setActiveTask(task);
        await waitForPaint();

        if (cancelledRef.current || activeRunIdRef.current !== runId) return;
        const container = stageRef.current;
        if (!container) {
          throw new Error('渲染容器不可用，请重试。');
        }

        const embeddedBodyHtml = await serializeContainerWithEmbeddedImages(container);
        const html = buildStandalonePrintDocument({
          title: task.title,
          bodyHtml: embeddedBodyHtml,
          cssText,
          origin: window.location.origin,
          inkSaver: false,
          pageCount: task.estimatedPages,
        });
        files[task.zipPath] = html;
        setCompletedCount(i + 1);
      }

      if (cancelledRef.current || activeRunIdRef.current !== runId) return;

      // 3. Add README guide & DEFLATE-compress into a single ZIP file
      setActiveTask(null);
      setPhase('zipping');
      setCurrentLabel(`正在压缩打包全部 ${plan.totalFiles} 份高清 A4 打印文件（.zip）…`);
      await waitForPaint();

      const now = new Date();
      const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      files['00-打印清单与用纸指南.txt'] = buildBulkExportReadme(plan, stamp);

      const zipBytes = packUtf8FilesToZip(files);
      const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      blobUrlRef.current = blobUrl;

      if (cancelledRef.current || activeRunIdRef.current !== runId) {
        revokeBlobUrl();
        return;
      }

      setDownloadMeta({
        blobUrl,
        filename: plan.zipFilename,
        sizeBytes: zipBytes.byteLength,
        fileCount: Object.keys(files).length,
      });
      setPhase('done');
      setCurrentLabel('全部 80 个偏旁打印资料已打包完成！');
      triggerZipDownload(blobUrl, plan.zipFilename);
    } catch (err: unknown) {
      if (cancelledRef.current || activeRunIdRef.current !== runId) return;
      const msg = err instanceof Error ? err.message : '打包失败，请稍后重试。';
      setErrorMessage(msg);
      setPhase('error');
      setActiveTask(null);
    }
  }, [plan, revokeBlobUrl, triggerZipDownload]);

  // Auto-start export immediately whenever modal opens
  useEffect(() => {
    if (!isOpen) {
      cancelledRef.current = true;
      setActiveTask(null);
      setPhase('idle');
      revokeBlobUrl();
      return;
    }
    void startExport();
    return () => {
      cancelledRef.current = true;
      revokeBlobUrl();
    };
  }, [isOpen, startExport, revokeBlobUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelledRef.current = true;
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleQuickVectorPdf = async (taskId: string) => {
    const task = plan.tasks.find((t) => t.id === taskId);
    if (!task || quickPdfBusyId) return;
    setQuickPdfBusyId(taskId);
    setQuickPdfNotice(null);
    try {
      setActiveTask(task);
      await waitForPaint();
      const container = stageRef.current;
      if (!container) return;
      const res = await triggerDirectPrint(container, { title: task.title });
      setQuickPdfNotice(
        res === 'blocked'
          ? '当前预览框受沙盒限制无法直接弹起系统打印，请先解压上方 ZIP 后双击对应文件再选「另存为 PDF」。'
          : `已打开「${task.label}」高清矢量打印框，在打印机栏选择「另存为 PDF」即可直接保存矢量 PDF。`
      );
    } finally {
      setActiveTask(null);
      setQuickPdfBusyId(null);
    }
  };

  if (!isOpen) return null;

  const percent =
    phase === 'done'
      ? 100
      : phase === 'zipping'
        ? 96
        : phase === 'preparing'
          ? 4
          : Math.min(94, Math.round((completedCount / Math.max(1, plan.tasks.length)) * 90) + 4);

  const renderActiveBooklet = (task: RadicalBulkBookletTask) => {
    if (task.kind === 'fig1-catalog') {
      const pages = chunkForPrintPages(RADICALS_80, 3);
      return (
        <>
          {pages.map((pageCards, pageIdx) => (
            <section
              key={pageIdx}
              className="print-page rounded-lg border border-slate-300 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500 pb-1">
                <span>幼升小 80 偏旁图解教程（图1标准版）</span>
                <span className="tabular-nums">
                  第 {pageIdx + 1} / {pages.length} 页
                </span>
              </div>
              <div className="space-y-3">
                {pageCards.map((radical) => (
                  <RadicalCardFig1
                    key={radical.id}
                    radical={radical}
                    gridStyle={gridStyle}
                    printMode={true}
                    customOriginImg={customImages[makeIllustrationKey(radical.id, 'origin')]}
                    customSceneImg={customImages[makeIllustrationKey(radical.id, 'scene')]}
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      );
    }

    if (task.kind === 'checkin-poster') {
      return (
        <CheckInPosterSheets
          pack="radicals-80"
          theme="storybook-color"
          showPinyin={true}
          syncProgress={false}
          recognizedChars={recognizedChars}
          masteredRadicals={masteredRadicals}
        />
      );
    }

    if (task.kind === 'chants') {
      return (
        <>
          {chantPages.map((pageSections, pageIdx) => (
            <section
              key={pageIdx}
              className="print-page rounded-lg border border-slate-300 bg-white p-6 space-y-4"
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
                      {sec.lines.map((line, lIdx) => (
                        <div
                          key={lIdx}
                          className="rounded-lg bg-[#FFFBF2] border border-orange-200 py-2.5 flex items-center justify-center gap-2"
                        >
                          {line.map((ch, cIdx) => (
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
        </>
      );
    }

    if (task.kind === 'confusable-pairs') {
      return <ConfusableRadicalsPrintPages />;
    }

    if (task.kind === 'single-lessons') {
      const ids = task.radicalIds ?? [];
      return (
        <>
          {ids.map((radId) => {
            const radical = RADICAL_BY_ID.get(radId);
            if (!radical) return null;
            const rows = getCharactersForRadical(radical.id);
            return (
              <section
                key={radical.id}
                className="print-page rounded-lg border border-slate-300 bg-white p-6 space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-2">
                  <span>
                    字趣启蒙 · 偏旁第 {radical.id} 课：{radical.symbol} {radical.name}
                  </span>
                  <span>姓名：__________  日期：__________</span>
                </div>
                <RadicalCardFig1
                  radical={radical}
                  gridStyle={gridStyle}
                  printMode={true}
                  customOriginImg={customImages[makeIllustrationKey(radical.id, 'origin')]}
                  customSceneImg={customImages[makeIllustrationKey(radical.id, 'scene')]}
                />
                <Fig2HeaderBanner
                  radicalSymbol={radical.symbol}
                  shortMeaning={radical.shortMeaning}
                  printMode={true}
                />
                <div className="space-y-2.5">
                  {rows.map((row) => (
                    <CharacterRowFig2
                      key={row.id}
                      item={row}
                      gridStyle={gridStyle}
                      printMode={true}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </>
      );
    }

    if (task.kind === 'craft-radical' && task.craftType && task.componentRole && task.materialId) {
      const ids = task.radicalIds ?? [];
      const material = EPSON_L4266_MATERIALS[task.materialId];
      const componentRole = task.componentRole;
      return (
        <>
          {ids.map((radId, idx) => {
            const radical = RADICAL_BY_ID.get(radId);
            if (!radical) return null;
            const entries = buildRadicalCraftEntries(radical, progress, {
              maxCount: task.craftType === 'magnet-sticker' ? 8 : 6,
              prioritizeUnknown: false,
            });
            const pageIndex = idx + 1;
            const totalPages = ids.length;
            const batchLabel = `第${radical.id}课 · ${material.shortName}`;

            if (task.craftType === 'pull-strip') {
              return (
                <PullStripComponentPrintPage
                  key={`${task.id}-${radical.id}`}
                  radical={radical}
                  entries={entries}
                  themeId="auto-animal"
                  material={material}
                  componentRole={componentRole}
                  customImages={customImages}
                  pageIndex={pageIndex}
                  totalPages={totalPages}
                  batchLabel={batchLabel}
                />
              );
            }
            if (task.craftType === 'radical-wheel') {
              return (
                <RotaryWheelComponentPrintPage
                  key={`${task.id}-${radical.id}`}
                  mode="radical-wheel"
                  componentRole={componentRole}
                  radical={radical}
                  radicalEntries={entries}
                  themeId="auto-animal"
                  material={material}
                  customImages={customImages}
                  pageIndex={pageIndex}
                  totalPages={totalPages}
                  batchLabel={batchLabel}
                />
              );
            }
            if (task.craftType === 'flip-peek') {
              return (
                <FlipPeekComponentPrintPage
                  key={`${task.id}-${radical.id}`}
                  radical={radical}
                  entries={entries}
                  themeId="auto-animal"
                  material={material}
                  componentRole={componentRole}
                  pageIndex={pageIndex}
                  totalPages={totalPages}
                  batchLabel={batchLabel}
                />
              );
            }
            return (
              <MagnetStickerComponentPrintPage
                key={`${task.id}-${radical.id}`}
                radical={radical}
                entries={entries}
                themeId="auto-animal"
                material={material}
                componentRole={componentRole}
                pageIndex={pageIndex}
                totalPages={totalPages}
                batchLabel={batchLabel}
              />
            );
          })}
        </>
      );
    }

    if (task.kind === 'craft-stem' && task.componentRole && task.materialId) {
      const material = EPSON_L4266_MATERIALS[task.materialId];
      const componentRole = task.componentRole;
      return (
        <>
          {stemOptions.map((stemData, idx) => (
            <RotaryWheelComponentPrintPage
              key={`${task.id}-${stemData.id}`}
              mode="stem-wheel"
              componentRole={componentRole}
              stemData={stemData}
              themeId="auto-animal"
              material={material}
              pageIndex={idx + 1}
              totalPages={stemOptions.length}
              batchLabel={`换偏旁字族 · ${material.shortName}`}
            />
          ))}
        </>
      );
    }

    return null;
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="下载全部 80 偏旁打印资料"
      data-testid="radical-bulk-download-modal"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
              <FileArchive className="h-5 w-5 text-[#157A6E]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                全部 80 个偏旁打印资料大全（ZIP）
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                共 {plan.totalFiles} 个文件 · 合计约 {plan.totalEstimatedPages} 页 A4 · 已按纸材分册
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              cancelledRef.current = true;
              onClose();
            }}
            aria-label="关闭打包窗口"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Included contents summary */}
          <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 space-y-1.5 text-xs text-slate-700">
            <div className="font-bold text-slate-900 mb-1">本次一键打包包含全部偏旁打印资料：</div>
            <div>1. 80 偏旁图解全集（图1彩图版，27 页 A4）</div>
            <div>2. 80 偏旁寻宝打卡墙（2 页）+ 三字押韵识字经 + 12 组易混偏旁对比表（2 页）</div>
            <div>3. 80 偏旁单课精讲套装（图1 + 图2 双色描红，分 4 册）</div>
            <div>
              4. 80 偏旁全部手工教具 + {stemOptions.length} 组换偏旁转盘（抽拉卡已同页 1 张 A4 合打 · 按 Epson L4266 纸材分{' '}
              {plan.tasks.filter((t) => t.kind === 'craft-radical' || t.kind === 'craft-stem').length} 册）
            </div>
          </div>

          {/* Why HTML in bulk ZIP + Direct Save-as-Vector-PDF shortcuts */}
          <div className="rounded-xl border border-teal-200/80 bg-teal-50/45 p-3 space-y-2">
            <div className="flex items-start gap-2 text-[11.5px] text-teal-950 leading-relaxed">
              <FileText className="h-4 w-4 text-[#157A6E] shrink-0 mt-0.5" />
              <div>
                <strong>为什么全套打包用高清 HTML？</strong>
                全套超 600 页若在浏览器转纯位图 PDF 会达几百 MB 且易发糊；独立 HTML 保留 100% 矢量楷体与水彩原图，双击后按「打印 → 另存为 PDF」即可秒得清晰矢量 PDF。
              </div>
            </div>
            {phase === 'done' && (
              <div className="space-y-1.5 pt-1 border-t border-teal-200/60">
                <div className="text-[11px] font-bold text-teal-900">
                  常用分册一键直接打印 / 另存矢量 PDF：
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'fig1-catalog', label: '80偏旁图解全集' },
                    { id: 'confusable-pairs', label: '易混偏旁对比表' },
                    { id: 'checkin-poster', label: '打卡墙' },
                    { id: 'chants', label: '三字识字经' },
                  ].map((shortcut) => (
                    <button
                      key={shortcut.id}
                      type="button"
                      disabled={Boolean(quickPdfBusyId)}
                      data-testid={`btn-quick-pdf-${shortcut.id}`}
                      onClick={() => void handleQuickVectorPdf(shortcut.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-teal-900 hover:bg-teal-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Printer className="h-3 w-3 text-[#157A6E]" />
                      <span>{quickPdfBusyId === shortcut.id ? '准备中…' : shortcut.label}</span>
                    </button>
                  ))}
                </div>
                {quickPdfNotice && (
                  <p className="text-[11px] text-teal-800">{quickPdfNotice}</p>
                )}
              </div>
            )}
          </div>

          {/* Progress or Result */}
          {phase !== 'done' && phase !== 'error' && (
            <div className="space-y-2" data-testid="bulk-export-progress">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5 truncate pr-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#157A6E] shrink-0" />
                  <span className="truncate">{currentLabel}</span>
                </span>
                <span className="tabular-nums text-[#157A6E] shrink-0">{percent}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#157A6E] transition-all duration-200"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                分册逐一渲染高清笔画与插画，完成后会自动弹出浏览器下载，请稍候几秒。
              </p>
            </div>
          )}

          {phase === 'done' && downloadMeta && (
            <div
              className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4 space-y-2"
              data-testid="bulk-export-done"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <PackageCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                <span>打包完成并已开始下载！</span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">
                文件名：<strong>{downloadMeta.filename}</strong>（{formatBytes(downloadMeta.sizeBytes)} · 共{' '}
                {downloadMeta.fileCount} 个文件）。解压后双击任意 HTML 即可高清打印或另存 PDF。
              </p>
            </div>
          )}

          {phase === 'error' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              {errorMessage || '打包过程中发生异常，请重试。'}
            </div>
          )}

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            {phase === 'done' && downloadMeta ? (
              <>
                <button
                  type="button"
                  onClick={() => triggerZipDownload(downloadMeta.blobUrl, downloadMeta.filename)}
                  data-testid="btn-redownload-all-radicals-zip"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>再次下载 ZIP</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  完成
                </button>
              </>
            ) : phase === 'error' ? (
              <>
                <button
                  type="button"
                  onClick={() => void startExport()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>重新打包</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  关闭
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  cancelledRef.current = true;
                  onClose();
                }}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                取消打包
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Offscreen temporary booklet render stage (mounts only while rendering a booklet) */}
      {activeTask && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-20000px',
            top: 0,
            width: '900px',
            pointerEvents: 'none',
            opacity: 0,
            zIndex: -1,
          }}
        >
          <div ref={stageRef} className="space-y-6 bg-white">
            {renderActiveBooklet(activeTask)}
          </div>
        </div>
      )}
    </div>
  );

  return createPortal(modalNode, document.body);
};
