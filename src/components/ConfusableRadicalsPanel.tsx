import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, Printer, Sparkles, Volume2, X } from 'lucide-react';
import {
  CONFUSABLE_RADICAL_PAIRS,
  type ConfusableRadicalPair,
} from '../data/confusableRadicals';
import {
  buildStandalonePrintDocument,
  collectActiveDocumentCss,
  downloadStandalonePrintFile,
  sanitizePrintFilename,
  triggerDirectPrint,
} from '../utils/printHelper';

interface ConfusableRadicalsPrintPagesProps {
  pairs?: ConfusableRadicalPair[];
}

/**
 * Reusable 2-page A4 Montessori contrast chart (6 confusable pairs per A4 page).
 * Used both inside the standalone print/PDF preview modal and inside the bulk 80-radical ZIP export.
 */
export const ConfusableRadicalsPrintPages: React.FC<ConfusableRadicalsPrintPagesProps> = ({
  pairs = CONFUSABLE_RADICAL_PAIRS,
}) => {
  const chunks: ConfusableRadicalPair[][] = [];
  for (let i = 0; i < pairs.length; i += 6) {
    chunks.push(pairs.slice(i, i + 6));
  }

  return (
    <>
      {chunks.map((pagePairs, pageIdx) => (
        <section
          key={`confusable-page-${pageIdx}`}
          className="print-page mx-auto bg-white text-slate-900 shadow-lg print:shadow-none flex flex-col justify-between"
          style={{
            width: '210mm',
            minHeight: '297mm',
            padding: '10mm 11mm',
            boxSizing: 'border-box',
          }}
        >
          <div>
            {/* Header */}
            <header className="flex items-end justify-between border-b-2 border-[#157A6E] pb-2 mb-3">
              <div>
                <h1 className="text-[16px] font-extrabold text-slate-900 tracking-wide">
                  字趣启蒙 · 幼升小易混偏旁对比辨析速查表（第 {pageIdx + 1}/{chunks.length} 页）
                </h1>
                <p className="text-[10.5px] text-slate-600 mt-0.5">
                  贴在书桌前每天读 2 组顺口溜，彻底分清最容易写错、认混的 12 对偏旁部首
                </p>
              </div>
              <div className="text-right text-[10px] font-semibold text-[#157A6E]">
                A4 实寸速查 · 建议塑封贴墙
              </div>
            </header>

            {/* 6 pairs in 2 columns × 3 rows */}
            <div className="grid grid-cols-2 gap-3">
              {pagePairs.map((pair, idx) => {
                const pairNo = pageIdx * 6 + idx + 1;
                return (
                  <article
                    key={pair.id}
                    className="rounded-xl border border-slate-300 bg-[#FFFDF9] p-2.5 flex flex-col justify-between gap-2"
                    style={{ minHeight: '78mm' }}
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                      <span className="text-[12px] font-extrabold text-slate-900">
                        {pairNo}. {pair.title}
                      </span>
                      <span className="text-[9.5px] font-bold text-[#B91C1C]">易混辨析</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {/* Left side */}
                      <div className="rounded-lg border border-teal-200 bg-teal-50/40 p-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-kai text-[28px] leading-none font-bold text-[#B91C1C]">
                            {pair.left.symbol}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-slate-900 truncate">
                              {pair.left.name}
                            </div>
                            <div className="text-[9px] text-slate-500">{pair.left.strokes}</div>
                          </div>
                        </div>
                        <div className="mt-1 text-[9.5px] font-semibold text-teal-900 leading-snug">
                          {pair.left.meaning}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] text-slate-800">
                          {pair.left.examples.map((ex) => (
                            <span
                              key={ex.char}
                              className="rounded bg-white border border-slate-200 px-1 py-0.5 font-kai"
                            >
                              <strong className="text-slate-950">{ex.char}</strong>({ex.word})
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Right side */}
                      <div className="rounded-lg border border-amber-200 bg-amber-50/45 p-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-kai text-[28px] leading-none font-bold text-[#0F766E]">
                            {pair.right.symbol}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-slate-900 truncate">
                              {pair.right.name}
                            </div>
                            <div className="text-[9px] text-slate-500">{pair.right.strokes}</div>
                          </div>
                        </div>
                        <div className="mt-1 text-[9.5px] font-semibold text-amber-950 leading-snug">
                          {pair.right.meaning}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] text-slate-800">
                          {pair.right.examples.map((ex) => (
                            <span
                              key={ex.char}
                              className="rounded bg-white border border-slate-200 px-1 py-0.5 font-kai"
                            >
                              <strong className="text-slate-950">{ex.char}</strong>({ex.word})
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1.5 space-y-0.5">
                      <div className="text-[9.5px] text-slate-700 leading-snug">
                        <strong>看形状：</strong>
                        {pair.visualDiff}
                      </div>
                      <div className="text-[10px] font-bold text-[#157A6E] leading-snug">
                        口诀：{pair.rhyme}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <footer className="mt-3 pt-1.5 border-t border-slate-200 flex items-center justify-between text-[9.5px] text-slate-500">
            <span>亲子小游戏：家长遮住口诀，报一个例字让孩子指出是左边还是右边偏旁！</span>
            <span>字趣启蒙 · 易混偏旁对比表 P{pageIdx + 1}/{chunks.length}</span>
          </footer>
        </section>
      ))}
    </>
  );
};

interface ConfusableRadicalsPanelProps {
  onSpeakText: (text: string) => void;
}

export const ConfusableRadicalsPanel: React.FC<ConfusableRadicalsPanelProps> = ({
  onSpeakText,
}) => {
  const [answers, setAnswers] = useState<Record<string, 'left' | 'right'>>({});
  const [printOpen, setPrintOpen] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const printAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!printOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrintOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [printOpen]);

  const solvedCount = CONFUSABLE_RADICAL_PAIRS.filter(
    (p) => answers[p.id] === p.microQuiz.correctSide
  ).length;

  const handleSelectQuiz = (pair: ConfusableRadicalPair, side: 'left' | 'right') => {
    setAnswers((prev) => ({ ...prev, [pair.id]: side }));
    if (side === pair.microQuiz.correctSide) {
      onSpeakText(`答对啦！${pair.microQuiz.explain}`);
    } else {
      onSpeakText(`再看仔细一点哦，${pair.rhyme}`);
    }
  };

  const handleTriggerPrint = async () => {
    const res = await triggerDirectPrint(printAreaRef.current, {
      title: '字趣启蒙-易混偏旁对比辨析速查表-2页',
    });
    if (res === 'blocked') {
      setPrintNotice('内嵌预览受沙盒限制，请点击右侧「下载离线打印版」或在浏览器新标签页打印另存 PDF。');
    } else {
      setPrintNotice('已调起打印面板：在目标打印机选择「另存为 PDF」即可直接得到高清矢量 PDF。');
    }
  };

  const handleDownloadHtml = () => {
    if (!printAreaRef.current) return;
    const html = buildStandalonePrintDocument({
      title: '字趣启蒙-易混偏旁对比辨析速查表',
      bodyHtml: printAreaRef.current.innerHTML,
      cssText: collectActiveDocumentCss(),
      origin: window.location.origin,
      pageCount: 2,
    });
    downloadStandalonePrintFile(
      sanitizePrintFilename('字趣启蒙-易混偏旁对比辨析速查表'),
      html
    );
    setPrintNotice('已下载离线打印版（2 页 A4），双击打开后按 Ctrl+P / Cmd+P 即可打印或另存 PDF。');
  };

  return (
    <div className="space-y-5" data-testid="confusable-radicals-panel">
      {/* Top Banner */}
      <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-r from-[#FFFDF8] via-white to-teal-50/45 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              12 组易混偏旁对比辨析
            </h2>
            <span className="inline-flex items-center rounded-md bg-amber-100/80 px-2 py-0.5 text-[11px] font-bold text-amber-900">
              火眼金睛已通关 {solvedCount} / {CONFUSABLE_RADICAL_PAIRS.length} 组
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            专为 6 岁幼升小整理：把最容易认错写混的「氵/冫、衤/礻、亻/彳、木/禾、日/目」放在一起对比形状与顺口溜，并配 1 秒小测。
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPrintNotice(null);
            setPrintOpen(true);
          }}
          data-testid="btn-print-confusable-chart"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#157A6E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F5E55] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          <span>打印 / 另存 PDF（2 页 A4 对比表）</span>
        </button>
      </div>

      {/* 12 Comparison Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {CONFUSABLE_RADICAL_PAIRS.map((pair, idx) => {
          const picked = answers[pair.id];
          const isCorrect = picked === pair.microQuiz.correctSide;

          return (
            <article
              key={pair.id}
              data-testid={`confusable-card-${pair.id}`}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs"
            >
              {/* Title + Read Rhyme */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700 shrink-0">
                    {idx + 1}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 truncate">
                    {pair.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSpeakText(`${pair.title}。${pair.rhyme} ${pair.visualDiff}`)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-900 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#157A6E]" />
                  <span>听口诀</span>
                </button>
              </div>

              {/* Left vs Right Side-by-Side Comparison */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-teal-200/80 bg-[#F7FCFB] p-3 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-kai text-4xl leading-none font-bold text-[#B91C1C]">
                      {pair.left.symbol}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-slate-900">
                        {pair.left.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{pair.left.strokes}</div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-teal-900">
                    {pair.left.meaning}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pair.left.examples.map((ex) => (
                      <button
                        key={ex.char}
                        type="button"
                        onClick={() => onSpeakText(`${ex.char}，${ex.word}`)}
                        className="inline-flex items-baseline gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs hover:border-teal-400 cursor-pointer"
                      >
                        <span className="font-kai text-base font-bold text-slate-900">
                          {ex.char}
                        </span>
                        <span className="text-[11px] text-slate-500">{ex.word}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200/90 bg-[#FFFBF2] p-3 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-kai text-4xl leading-none font-bold text-[#0F766E]">
                      {pair.right.symbol}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-slate-900">
                        {pair.right.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{pair.right.strokes}</div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-amber-950">
                    {pair.right.meaning}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pair.right.examples.map((ex) => (
                      <button
                        key={ex.char}
                        type="button"
                        onClick={() => onSpeakText(`${ex.char}，${ex.word}`)}
                        className="inline-flex items-baseline gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs hover:border-amber-400 cursor-pointer"
                      >
                        <span className="font-kai text-base font-bold text-slate-900">
                          {ex.char}
                        </span>
                        <span className="text-[11px] text-slate-500">{ex.word}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visual difference & Rhyme */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 space-y-1">
                <div className="text-xs text-slate-700">
                  <strong className="text-slate-900">看清差别：</strong>
                  {pair.visualDiff}
                </div>
                <div className="text-xs font-bold text-[#157A6E]">
                  记忆顺口溜：{pair.rhyme}
                </div>
              </div>

              {/* 1-Tap Inline Micro Quiz */}
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>
                      火眼金睛小测：「
                      <span className="font-kai text-base text-slate-950">
                        {pair.microQuiz.promptChar}
                      </span>
                      」（{pair.microQuiz.pinyin} · {pair.microQuiz.word}）用的是哪一个？
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(['left', 'right'] as const).map((side) => {
                    const spec = side === 'left' ? pair.left : pair.right;
                    const chosen = picked === side;
                    const rightChoice = side === pair.microQuiz.correctSide;
                    return (
                      <button
                        key={side}
                        type="button"
                        data-testid={`confusable-quiz-${pair.id}-${side}`}
                        onClick={() => handleSelectQuiz(pair, side)}
                        className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[44px] ${
                          chosen
                            ? rightChoice
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                              : 'border-rose-400 bg-rose-50 text-rose-900'
                            : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-teal-400'
                        }`}
                      >
                        <span className="font-kai text-xl leading-none">{spec.symbol}</span>
                        <span>{spec.name}</span>
                      </button>
                    );
                  })}
                </div>

                {picked && (
                  <div
                    data-testid={`confusable-feedback-${pair.id}`}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 ${
                      isCorrect
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                        : 'bg-amber-50 text-amber-950 border border-amber-200'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {isCorrect
                        ? `答对啦！${pair.microQuiz.explain}`
                        : `再试一次！提示：${pair.rhyme}`}
                    </span>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Print / Save as Vector PDF Preview Modal */}
      {printOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs overflow-y-auto print:static print:bg-white print:overflow-visible"
            role="dialog"
            aria-modal="true"
            aria-label="易混偏旁对比表 A4 打印预览"
            data-testid="confusable-print-modal"
          >
            <div className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
              <div className="mx-auto max-w-[960px] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    12 组易混偏旁对比辨析速查表（共 2 页 A4）
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    点击「打印 / 另存矢量 PDF」后在打印机栏选「另存为 PDF」即可输出高清矢量 PDF
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadHtml}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>下载离线打印版</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTriggerPrint}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5E55] cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>打印 / 另存矢量 PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintOpen(false)}
                    aria-label="关闭易混偏旁打印预览"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {printNotice && (
                <div className="mx-auto max-w-[960px] px-4 pb-2.5">
                  <div className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900">
                    {printNotice}
                  </div>
                </div>
              )}
            </div>

            <div className="py-5 px-3 print:p-0">
              <div ref={printAreaRef} className="space-y-6 print:space-y-0">
                <ConfusableRadicalsPrintPages />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
