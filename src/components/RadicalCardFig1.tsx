import React from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  PenTool,
  Printer,
  Scissors,
  Volume2,
} from 'lucide-react';
import type { RadicalItem } from '../types/literacy';
import { DAILY_CHAR_BY_CHAR } from '../data/characters300';
import { RadicalIllustrationBox } from './RadicalIllustrationBox';
import { HanziSvgGlyph } from './HanziSvgGlyph';
import { StrokeOrderTextLine } from './StrokeOrderStrip';

function extractCompactSplitCue(char: string): string | null {
  const formula = DAILY_CHAR_BY_CHAR.get(char)?.formula;
  if (!formula || !formula.includes('+')) return null;
  const lhs = formula.split('=')[0]?.trim();
  if (!lhs || lhs.length > 14) return null;
  return lhs;
}

interface RadicalCardFig1Props {
  radical: RadicalItem;
  gridStyle: 'tianzige' | 'mizige';
  isMastered?: boolean;
  isExpanded?: boolean;
  recognizedChars?: Set<string>;
  customOriginImg?: string;
  customSceneImg?: string;
  generatingSlot?: 'origin' | 'scene' | null;
  errorSlot?: { slot: 'origin' | 'scene'; message: string } | null;
  printMode?: boolean;
  onToggleExpand?: () => void;
  onToggleMastered?: () => void;
  onToggleRecognized?: (char: string) => void;
  onSpeakRadical?: () => void;
  onPracticeChar?: (char: string, radicalId: number) => void;
  onPrintRadical?: () => void;
  onOpenCraftStudio?: () => void;
  onRegenerateImage?: (slot: 'origin' | 'scene') => void;
  onResetImage?: (slot: 'origin' | 'scene') => void;
}

export const RadicalCardFig1: React.FC<RadicalCardFig1Props> = ({
  radical,
  gridStyle,
  isMastered = false,
  isExpanded = false,
  recognizedChars,
  customOriginImg,
  customSceneImg,
  generatingSlot = null,
  errorSlot = null,
  printMode = false,
  onToggleExpand,
  onToggleMastered,
  onToggleRecognized,
  onSpeakRadical,
  onPracticeChar,
  onPrintRadical,
  onOpenCraftStudio,
  onRegenerateImage,
  onResetImage,
}) => {
  const writerTarget = radical.writerChar ?? radical.symbol;

  return (
    <article
      className={`radical-card-frame avoid-break rounded-sm border-2 border-[#157A6E] bg-white ${
        printMode ? 'p-2.5' : 'p-3.5 sm:p-4 shadow-xs'
      }`}
    >
      <div
        className={`grid gap-3.5 items-stretch ${
          printMode
            ? 'grid-cols-[118px_1fr_118px]'
            : 'grid-cols-1 md:grid-cols-[136px_1fr_136px]'
        }`}
      >
        {/* Mobile-only compact 2-column illustration header strip */}
        {!printMode && (
          <div className="grid grid-cols-2 gap-3 md:hidden">
            <div className="max-w-[144px] w-full mx-auto">
              <RadicalIllustrationBox
                radical={radical}
                slot="origin"
                caption="象形来历"
                compact={true}
                customImageUrl={customOriginImg}
                isGenerating={generatingSlot === 'origin'}
                errorMessage={errorSlot?.slot === 'origin' ? errorSlot.message : null}
                onRegenerate={
                  onRegenerateImage ? () => onRegenerateImage('origin') : undefined
                }
                onResetDefault={
                  onResetImage ? () => onResetImage('origin') : undefined
                }
              />
            </div>
            <div className="max-w-[144px] w-full mx-auto">
              <RadicalIllustrationBox
                radical={radical}
                slot="scene"
                caption="生活场景"
                compact={true}
                customImageUrl={customSceneImg}
                isGenerating={generatingSlot === 'scene'}
                errorMessage={errorSlot?.slot === 'scene' ? errorSlot.message : null}
                onRegenerate={
                  onRegenerateImage ? () => onRegenerateImage('scene') : undefined
                }
                onResetDefault={
                  onResetImage ? () => onResetImage('scene') : undefined
                }
              />
            </div>
          </div>
        )}

        {/* Left Panel: 象形来历 (Desktop & Print) */}
        <div className={printMode ? 'block' : 'hidden md:block'}>
          <RadicalIllustrationBox
            radical={radical}
            slot="origin"
            caption="象形来历"
            compact={printMode}
            customImageUrl={customOriginImg}
            isGenerating={generatingSlot === 'origin'}
            errorMessage={errorSlot?.slot === 'origin' ? errorSlot.message : null}
            onRegenerate={
              printMode || !onRegenerateImage
                ? undefined
                : () => onRegenerateImage('origin')
            }
            onResetDefault={
              printMode || !onResetImage ? undefined : () => onResetImage('origin')
            }
          />
        </div>

        {/* Center Main Content — faithfully matching Fig 1 */}
        <div className="flex flex-col justify-between min-w-0 gap-2">
          {/* Top Row: Radical + Name + Pinyin & Meaning Banner */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="inline-flex items-center justify-center shrink-0"
                  aria-label={`偏旁符号 ${radical.symbol}`}
                >
                  <HanziSvgGlyph
                    char={writerTarget}
                    size={printMode ? 26 : 30}
                    mode="solid"
                    gridStyle="none"
                    strokeHex="#1E3A5F"
                  />
                </span>
                <h3 className="text-[19px] sm:text-[21px] font-bold text-[#1E3A5F] leading-tight">
                  {radical.name}
                </h3>
                <span className="text-[15px] sm:text-[16px] text-slate-600 font-medium">
                  ({radical.pinyin})
                </span>
                <span className="text-xs text-slate-400 tabular-nums">
                  #{String(radical.id).padStart(2, '0')} · {radical.strokes}画 · 起笔{radical.startStroke}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <p className="text-xs sm:text-[13px] font-medium text-[#0F766E]">
                  【图示演变】{radical.evolution.join('  →  ')}
                </p>
                <StrokeOrderTextLine char={writerTarget} compact={printMode} />
              </div>
            </div>

            <div className="radical-meaning-badge bg-[#157A6E] text-white px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap shrink-0">
              ★ {radical.meaningTag}
            </div>
          </div>

          {/* Middle Row: 趣味小故事 + 3 Radical Tracing Tianzige Boxes */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <p className="text-[13px] sm:text-sm leading-relaxed text-slate-800 flex-1">
              <span className="font-semibold text-slate-900">【趣味小故事】</span>
              {radical.story}
            </p>

            <div className="flex items-center gap-1.5 shrink-0">
              {[
                { mode: 'solid' as const, border: '#157A6E', label: '范字' },
                { mode: 'trace' as const, border: '#94A3B8', label: '描红一' },
                { mode: 'trace' as const, border: '#94A3B8', label: '描红二' },
              ].map((box, idx) =>
                printMode ? (
                  <HanziSvgGlyph
                    key={idx}
                    char={writerTarget}
                    size={48}
                    mode={box.mode}
                    gridStyle={gridStyle}
                    borderColor={box.border}
                  />
                ) : (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onPracticeChar?.(writerTarget, radical.id)}
                    aria-label={`练习偏旁${radical.name}笔顺与描红（${box.label}）`}
                    title={`点击进入「${radical.name}」笔顺动画与描红`}
                    className="cursor-pointer rounded-[2px] transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-teal-700"
                  >
                    <HanziSvgGlyph
                      char={writerTarget}
                      size={52}
                      mode={box.mode}
                      gridStyle={gridStyle}
                      borderColor={box.border}
                    />
                  </button>
                )
              )}
            </div>
          </div>

          {/* Lower Row: 4 Representative Example Characters */}
          <div className="grid grid-cols-4 border border-[#CBD5E1] divide-x divide-[#CBD5E1] bg-white">
            {radical.examples.map((ex) => {
              const isKnown = !printMode && Boolean(recognizedChars?.has(ex.char));
              const splitCue = !printMode ? extractCompactSplitCue(ex.char) : null;
              return printMode ? (
                <div
                  key={ex.char}
                  className="flex flex-col items-center justify-center py-1.5 px-1 text-center"
                >
                  <span className="text-[11px] text-slate-500 leading-tight">{ex.pinyin}</span>
                  <span className="font-kai text-xl font-bold text-[#1E3A5F] leading-tight my-0.5">
                    {ex.char}
                  </span>
                  <span className="text-[11px] text-slate-700 leading-tight">{ex.word}</span>
                </div>
              ) : (
                <div
                  key={ex.char}
                  className={`relative flex flex-col items-center justify-center transition-colors ${
                    recognizedChars
                      ? isKnown
                        ? 'bg-emerald-50/60 hover:bg-emerald-50'
                        : 'bg-amber-50/25 hover:bg-teal-50/50'
                      : 'hover:bg-teal-50/70'
                  }`}
                >
                  {recognizedChars && onToggleRecognized && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleRecognized(ex.char);
                      }}
                      aria-label={isKnown ? `取消已认识 ${ex.char}` : `标为已认识 ${ex.char}`}
                      title={isKnown ? '已认识（点击取消）' : '还没认识（点击标为已认识）'}
                      className={`absolute top-1 right-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold leading-none transition-colors cursor-pointer ${
                        isKnown
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-orange-50 text-[#C2410C] hover:bg-orange-100'
                      }`}
                    >
                      {isKnown && <Check className="h-2.5 w-2.5" />}
                      <span>{isKnown ? '已认' : '未认'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onPracticeChar?.(ex.char, radical.id)}
                    aria-label={`练字与笔顺：${ex.char}（${ex.word}）${
                      recognizedChars ? (isKnown ? '，已认识' : '，还没认识') : ''
                    }`}
                    className="w-full flex flex-col items-center justify-center pt-4 pb-1.5 px-1 text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-700"
                  >
                    <span className="text-xs text-slate-500 leading-tight">{ex.pinyin}</span>
                    <span
                      className={`font-kai text-2xl font-bold leading-tight my-0.5 ${
                        isKnown ? 'text-emerald-900' : 'text-[#1E3A5F]'
                      }`}
                    >
                      {ex.char}
                    </span>
                    <span className="text-xs text-slate-700 leading-tight">{ex.word}</span>
                    {splitCue && (
                      <span className="mt-0.5 text-[10px] font-medium text-teal-800/80 leading-tight">
                        {splitCue}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Bottom Row: 家族小火车 Banner */}
          <div className="radical-train-banner flex flex-wrap items-center gap-x-2 gap-y-0.5 bg-[#FEF3C7] border border-[#EAB308] px-3 py-1.5 text-xs text-slate-800">
            <span className="font-semibold text-amber-950">家族小火车（更多关联字）：</span>
            {radical.train.map((tc, i) => {
              const tcKnown = !printMode && Boolean(recognizedChars?.has(tc.char));
              return (
                <React.Fragment key={tc.char}>
                  {printMode ? (
                    <span>
                      {tc.char}({tc.pinyin})
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPracticeChar?.(tc.char, radical.id)}
                      title={`${tc.char}(${tc.pinyin}) · ${
                        recognizedChars ? (tcKnown ? '已认识' : '还没认识') : '点击练字'
                      }`}
                      className={`hover:underline cursor-pointer ${
                        recognizedChars
                          ? tcKnown
                            ? 'text-emerald-800 font-semibold'
                            : 'text-[#C2410C]'
                          : 'hover:text-teal-800'
                      }`}
                    >
                      {tc.char}({tc.pinyin})
                      {recognizedChars && tcKnown ? '✓' : ''}
                    </button>
                  )}
                  {i < radical.train.length - 1 && (
                    <span aria-hidden="true" className="text-amber-600">
                      ·
                    </span>
                  )}
                </React.Fragment>
              );
            })}
            {!printMode && recognizedChars && (
              <span className="ml-auto text-[11px] font-semibold text-amber-900/80 tabular-nums">
                本卡已认{' '}
                {[...radical.examples.map((e) => e.char), ...radical.train.map((t) => t.char)].filter(
                  (ch) => recognizedChars.has(ch)
                ).length}
                /{radical.examples.length + radical.train.length}
              </span>
            )}
          </div>
        </div>

        {/* Right Panel: 生活场景 (Desktop & Print) */}
        <div className={printMode ? 'block' : 'hidden md:block'}>
          <RadicalIllustrationBox
            radical={radical}
            slot="scene"
            caption="生活场景"
            compact={printMode}
            customImageUrl={customSceneImg}
            isGenerating={generatingSlot === 'scene'}
            errorMessage={errorSlot?.slot === 'scene' ? errorSlot.message : null}
            onRegenerate={
              printMode || !onRegenerateImage
                ? undefined
                : () => onRegenerateImage('scene')
            }
            onResetDefault={
              printMode || !onResetImage ? undefined : () => onResetImage('scene')
            }
          />
        </div>
      </div>

      {/* Screen-only Interactive Footer Bar */}
      {!printMode && (
        <div className="no-print mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {onToggleExpand && (
              <button
                type="button"
                onClick={onToggleExpand}
                aria-expanded={isExpanded}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isExpanded
                    ? 'bg-orange-600 text-white hover:bg-orange-700'
                    : 'bg-orange-50 text-orange-800 border border-orange-200 hover:bg-orange-100'
                }`}
              >
                {isExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                <span>{isExpanded ? '收起图2相关字拆解' : '展开图2相关字拆解'}</span>
              </button>
            )}

            {onSpeakRadical && (
              <button
                type="button"
                onClick={onSpeakRadical}
                aria-label={`朗读${radical.name}故事和例字`}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>听故事发音</span>
              </button>
            )}

            {onPracticeChar && (
              <button
                type="button"
                onClick={() => onPracticeChar(writerTarget, radical.id)}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>偏旁笔顺描红</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenCraftStudio && (
              <button
                type="button"
                onClick={onOpenCraftStudio}
                data-testid={`btn-radical-craft-${radical.id}`}
                aria-label={`手工教具打印：${radical.name}`}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Scissors className="h-3.5 w-3.5 text-amber-700" />
                <span>手工教具打印</span>
              </button>
            )}

            {onPrintRadical && (
              <button
                type="button"
                onClick={onPrintRadical}
                aria-label={`打印${radical.name}单页教程`}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>打印本偏旁</span>
              </button>
            )}

            {onToggleMastered && (
              <button
                type="button"
                onClick={onToggleMastered}
                aria-pressed={isMastered}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isMastered
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {isMastered ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Circle className="h-3.5 w-3.5" />
                )}
                <span>{isMastered ? '已学会' : '标记已学'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
};
