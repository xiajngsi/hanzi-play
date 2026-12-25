import React, { useState } from 'react';
import { Check, CheckCircle2, ChevronDown, ChevronUp, PenTool, Volume2 } from 'lucide-react';
import type { CharacterItem } from '../types/literacy';
import type { CharMemoryStatus } from '../utils/memoryEngine';
import { getCharacterMethodProfile } from '../utils/characterMethodEngine';
import { HanziSvgGlyph } from './HanziSvgGlyph';
import { StrokeOrderStrip } from './StrokeOrderStrip';

interface CharacterRowFig2Props {
  item: CharacterItem;
  gridStyle: 'tianzige' | 'mizige';
  isTraced?: boolean;
  isRecognized?: boolean;
  memoryStatus?: CharMemoryStatus;
  printMode?: boolean;
  showTracing?: boolean;
  showRank?: boolean;
  onSpeak?: () => void;
  onPractice?: () => void;
  onToggleRecognized?: () => void;
  onJumpToRadical?: (radicalId: number) => void;
}

/**
 * Faithfully implements Fig 2 ("问 / 闪 / 闯" warm cream decomposition & tracing row):
 * - Left: Orange Pinyin + Orange rounded square with dual-color character (red radical + dark ink body)
 * - Middle: Red formula ("门 + 口 = 问") + Kid-friendly mnemonic sentence
 * - Middle-Right: Blue word ("词：请问") + interactive speech & animation buttons
 * - Right: 4 Tianzigé tracing boxes (1 solid dual-color, 2 faint dual-color, 1 blank)
 * - Bottom: Full-width progressive numbered stroke-order strip
 */
export const CharacterRowFig2: React.FC<CharacterRowFig2Props> = ({
  item,
  gridStyle,
  isTraced = false,
  isRecognized = false,
  memoryStatus,
  printMode = false,
  showTracing = false,
  showRank = false,
  onSpeak,
  onPractice,
  onToggleRecognized,
  onJumpToRadical,
}) => {
  const [expandedTracing, setExpandedTracing] = useState(false);
  const tracingVisible = printMode ? showTracing : showTracing || expandedTracing;
  const boxSize = printMode ? 44 : 52;
  const heroSize = printMode ? 46 : 58;
  const methodProfile = getCharacterMethodProfile(item.char, item);

  return (
    <div
      className={`fig2-row-card avoid-break rounded-2xl border border-[#CBD5E1] bg-[#FFFBF2] ${
        printMode ? 'px-3 py-1.5 space-y-1.5' : 'px-4 py-3 space-y-2.5'
      }`}
    >
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5">
        {/* Left: Pinyin + Orange-Bordered Dual-Color Character Box */}
        <div className="flex items-center gap-3.5 min-w-0 flex-1 w-full">
          <div className="flex flex-col items-center shrink-0">
            <span className="text-sm sm:text-[15px] font-bold text-[#EA580C] leading-none mb-1">
              {item.pinyin}
            </span>
            {printMode ? (
              <div className="rounded-xl border-2 border-[#EA580C] bg-white p-1">
                <HanziSvgGlyph
                  char={item.char}
                  size={heroSize}
                  mode="solid"
                  dualColor={true}
                  gridStyle="none"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={onSpeak ?? onPractice}
                aria-label={`点击朗读「${item.char}」和词语${item.word}`}
                className="rounded-xl border-2 border-[#EA580C] bg-white p-1 cursor-pointer transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-orange-600"
              >
                <HanziSvgGlyph
                  char={item.char}
                  size={heroSize}
                  mode="solid"
                  dualColor={true}
                  gridStyle="none"
                />
              </button>
            )}
          </div>

          {/* Center: Formula + 6-Method Metadata + Mnemonic */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-base sm:text-lg font-bold text-[#DC2626] tracking-wide">
                {item.formula}
              </span>
              <span className="text-xs font-semibold text-[#157A6E]">
                {methodProfile.methodLabel}
              </span>
              {showRank && item.isDaily300 && (
                <span className="text-xs text-slate-500 tabular-nums">
                  · 第 {item.rank} 字 · {item.theme}
                </span>
              )}
              {!printMode && onJumpToRadical && (
                <button
                  type="button"
                  onClick={() => onJumpToRadical(item.radicalId)}
                  className="text-xs font-medium text-orange-700 hover:underline cursor-pointer"
                >
                  · 学偏旁「{item.radicalSymbol}」
                </button>
              )}
              {!printMode && memoryStatus?.kind === 'needs-review' && (
                <span
                  data-testid={`char-memory-badge-${item.char}`}
                  className="inline-flex items-center rounded border border-amber-400 bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-950"
                >
                  还不熟 · 待复现
                </span>
              )}
              {!printMode && memoryStatus?.kind === 'consolidating' && (
                <span
                  data-testid={`char-memory-badge-${item.char}`}
                  className="inline-flex items-center rounded border border-teal-300 bg-teal-50 px-1.5 py-0.5 text-[11px] font-bold text-teal-900"
                >
                  站内新学 · {memoryStatus.shortTag}
                </span>
              )}
              {!printMode &&
                isRecognized &&
                memoryStatus?.kind !== 'consolidating' &&
                memoryStatus?.kind !== 'needs-review' && (
                  <span
                    data-testid={`char-memory-badge-${item.char}`}
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      memoryStatus?.origin === 'app-learned'
                        ? 'text-emerald-700'
                        : 'text-slate-600'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>
                      {memoryStatus?.origin === 'app-learned'
                        ? '站内学成 · 已稳固'
                        : '筛查已认 · 免复习'}
                    </span>
                  </span>
                )}
              {!printMode && isTraced && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>已描红</span>
                </span>
              )}
            </div>
            <p className="mt-1 text-sm sm:text-[15px] text-slate-800 leading-relaxed">
              {item.mnemonic}
            </p>
          </div>
        </div>

        {/* Right Zone: Word + Screen Action Buttons + 4 Tianzigé Boxes */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-3 w-full lg:w-auto shrink-0">
          <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
            <span className="text-sm sm:text-base font-semibold text-[#0284C7] whitespace-nowrap">
              词：{item.word}
            </span>

            {!printMode && (
              <div className="no-print flex items-center gap-1.5">
                {onToggleRecognized && (
                  <button
                    type="button"
                    onClick={onToggleRecognized}
                    aria-pressed={isRecognized}
                    aria-label={
                      isRecognized
                        ? `取消「${item.char}」已认识标记`
                        : `标记「${item.char}」为已认识并跳过`
                    }
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isRecognized
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200/70'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-400 hover:text-emerald-800'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                    <span>{isRecognized ? '已认识' : '认识了'}</span>
                  </button>
                )}
                {onSpeak && (
                  <button
                    type="button"
                    onClick={onSpeak}
                    aria-label={`朗读汉字${item.char}和词语${item.word}`}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>朗读</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-expanded={expandedTracing}
                  data-testid={`fig2-toggle-stroke-${item.char}`}
                  onClick={() => setExpandedTracing((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    expandedTracing
                      ? 'border-teal-300 bg-teal-50 text-teal-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{expandedTracing ? '收起笔顺' : '看笔顺'}</span>
                  {expandedTracing ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Print Mode: recognition check box when tracing is off, OR 4 Tianzigé tracing boxes when showTracing is on */}
          {printMode && !tracingVisible && (
            <div className="shrink-0 pl-3 border-l border-amber-200/80">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                <span className="inline-block h-4 w-4 rounded border-2 border-slate-400 bg-white" />
                已认识
              </span>
            </div>
          )}

          {printMode && tracingVisible && (
            <div
              className="flex items-center gap-1.5 shrink-0"
              aria-label={`${item.char}田字格描红格`}
              data-testid={`fig2-print-tracing-boxes-${item.char}`}
            >
              {(
                [
                  { mode: 'solid', dual: true },
                  { mode: 'trace', dual: true },
                  { mode: 'trace', dual: true },
                  { mode: 'blank', dual: false },
                ] as const
              ).map((cfg, idx) => (
                <HanziSvgGlyph
                  key={idx}
                  char={item.char}
                  size={boxSize}
                  mode={cfg.mode}
                  dualColor={cfg.dual}
                  gridStyle={gridStyle}
                  borderColor="#94A3B8"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Optional Stroke Order & Tracing Area (hidden by default; shown on demand or when print tracing is checked) */}
      {tracingVisible && (
        <div
          className={printMode ? '' : 'pt-2 border-t border-amber-200/70 space-y-2.5'}
          data-testid={`fig2-stroke-drawer-${item.char}`}
        >
          {!printMode && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 shrink-0" aria-label={`${item.char}田字格描红格`}>
                {(
                  [
                    { mode: 'solid', dual: true },
                    { mode: 'trace', dual: true },
                    { mode: 'trace', dual: true },
                    { mode: 'blank', dual: false },
                  ] as const
                ).map((cfg, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={onPractice}
                    aria-label={`在描红台练习「${item.char}」第${idx + 1}格`}
                    className="cursor-pointer transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-teal-700"
                  >
                    <HanziSvgGlyph
                      char={item.char}
                      size={boxSize}
                      mode={cfg.mode}
                      dualColor={cfg.dual}
                      gridStyle={gridStyle}
                      borderColor="#94A3B8"
                    />
                  </button>
                ))}
              </div>
              {onPractice && (
                <button
                  type="button"
                  onClick={onPractice}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#157A6E] hover:text-[#157A6E] transition-colors cursor-pointer"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>去描红台练习（选修）</span>
                </button>
              )}
            </div>
          )}
          <StrokeOrderStrip
            char={item.char}
            printMode={printMode}
            interactive={!printMode}
            compact={printMode}
          />
        </div>
      )}
    </div>
  );
};

interface Fig2HeaderBannerProps {
  radicalSymbol: string;
  shortMeaning: string;
  secondaryRadicalSymbol?: string;
  secondaryShortMeaning?: string;
  onPracticeRadical?: () => void;
  printMode?: boolean;
}

export const Fig2HeaderBanner: React.FC<Fig2HeaderBannerProps> = ({
  radicalSymbol,
  shortMeaning,
  secondaryRadicalSymbol,
  secondaryShortMeaning,
  onPracticeRadical,
  printMode = false,
}) => {
  return (
    <div className="fig2-header-bar avoid-break rounded-xl border-2 border-[#EA580C] bg-[#FFFBF2] px-4 py-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
      <span className="text-sm sm:text-[15px] font-semibold text-slate-900">
        <span className="text-[#C62828] font-bold">{radicalSymbol}</span> = {shortMeaning}
      </span>
      {secondaryRadicalSymbol && secondaryShortMeaning && (
        <>
          <span aria-hidden="true" className="text-slate-400">
            |
          </span>
          <span className="text-sm sm:text-[15px] font-semibold text-slate-900">
            <span className="text-[#C62828] font-bold">{secondaryRadicalSymbol}</span> ={' '}
            {secondaryShortMeaning}
          </span>
        </>
      )}
      {!printMode && onPracticeRadical && (
        <button
          type="button"
          onClick={onPracticeRadical}
          className="no-print inline-flex items-center gap-1 text-xs font-medium text-orange-700 hover:text-orange-900 underline underline-offset-2 cursor-pointer"
        >
          <PenTool className="h-3 w-3" />
          <span>先练偏旁“{radicalSymbol}”</span>
        </button>
      )}
    </div>
  );
};
