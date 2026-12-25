import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Loader2,
  PenTool,
  RefreshCw,
  Volume2,
} from 'lucide-react';
import type { StorySentence, StoryVocabularyItem } from '../types/literacy';
import { buildStoryCharFourDimGuide } from '../utils/storyEngine';
import { speakChinese } from '../services/speechService';
import { makeCharPictographKey, makeIllustrationKey } from '../services/illustrationStore';
import { HanziSvgGlyph } from './HanziSvgGlyph';
import { CharPictographVisual } from './CharPictographVisual';
import { StrokeOrderStrip } from './StrokeOrderStrip';

export interface StoryCharPictographRowProps {
  char: string;
  pinyin?: string;
  isTarget?: boolean;
  isRecognized: boolean;
  isSelected?: boolean;
  sentences: StorySentence[];
  vocabulary?: StoryVocabularyItem[];
  customImages?: Record<string, string>;
  isGeneratingImage?: boolean;
  imageError?: string;
  readingRate?: number;
  onToggleRecognized: (char: string) => void;
  onPracticeChar?: (char: string, radicalId: number) => void;
  onJumpToRadical?: (radicalId: number) => void;
  onRegeneratePictograph?: (char: string) => void;
  currentRadicalId?: number;
}

/**
 * Single clean horizontal pictograph-learning strip for a story character:
 * [形象画] → [拼音 + 双色田字格汉字] + [字形 · 语义 · 读音按钮] + [已认/偏旁/描红]
 * + full-width progressive stroke-order strip (笔顺共N画 + 分步图示) underneath.
 */
export const StoryCharPictographRow: React.FC<StoryCharPictographRowProps> = ({
  char,
  pinyin,
  isTarget = false,
  isRecognized,
  isSelected = false,
  sentences,
  vocabulary,
  customImages,
  isGeneratingImage = false,
  imageError,
  readingRate = 0.74,
  onToggleRecognized,
  onPracticeChar,
  onJumpToRadical,
  onRegeneratePictograph,
  currentRadicalId,
}) => {
  const [showStrokeOrder, setShowStrokeOrder] = useState(false);

  const guide = useMemo(
    () =>
      buildStoryCharFourDimGuide(char, {
        pinyin,
        isTarget,
        sentences,
        vocabulary,
      }),
    [char, pinyin, isTarget, sentences, vocabulary]
  );

  const charCustomImg = customImages?.[makeCharPictographKey(guide.char)];
  const radicalOriginCustomImg =
    guide.visual.radicalId && customImages
      ? customImages[makeIllustrationKey(guide.visual.radicalId, 'origin')]
      : undefined;
  const activePictographUrl = charCustomImg ?? radicalOriginCustomImg ?? null;

  return (
    <div
      id={`story-char-picto-${guide.char}`}
      data-testid={`story-char-picto-row-${guide.char}`}
      className={`avoid-break rounded-xl border p-3.5 transition-colors flex flex-col gap-2.5 ${
        isSelected
          ? 'border-teal-400 bg-teal-50/45 ring-1 ring-teal-300/70'
          : isRecognized
            ? 'border-emerald-200 bg-emerald-50/30'
            : 'border-amber-200/85 bg-[#FFFDF7]'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Left + Center: Pictograph → Tianzige Dual-Color Glyph + Shape/Meaning/Audio */}
        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
          {/* Pictograph Illustration Box */}
          <div className="relative h-[88px] w-[88px] sm:h-[96px] sm:w-[96px] shrink-0 rounded-xl border border-amber-200/90 bg-white overflow-hidden">
            <CharPictographVisual
              key={`${guide.char}-${activePictographUrl ?? 'svg'}`}
              char={guide.char}
              radicalId={guide.visual.radicalId}
              customImageUrl={activePictographUrl}
              alt={`${guide.char}（${guide.meaning.word}）形象画`}
            />
            {isGeneratingImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 text-teal-800 backdrop-blur-[1px]">
                <Loader2 className="h-4 w-4 animate-spin mb-1" />
                <span className="text-[10px] font-semibold">绘制中…</span>
              </div>
            )}
          </div>

          <ArrowRight
            className="h-4 w-4 text-amber-500 shrink-0 hidden sm:block"
            aria-hidden="true"
          />

          {/* Pinyin + Dual-Color Tianzige Character */}
          <div className="shrink-0 flex flex-col items-center">
            <span className="text-xs font-bold text-[#157A6E] leading-none mb-1">
              {guide.pinyin.pinyin || '\u00A0'}
            </span>
            <HanziSvgGlyph
              char={guide.char}
              size={64}
              mode="solid"
              dualColor={true}
              gridStyle="tianzige"
              borderColor="#CBD5E1"
            />
          </div>

          {/* Shape (字形) + Meaning (语义) + Audio (读音) */}
          <div className="min-w-0 flex-1 space-y-1.5">
            {/* Line 1: Pictograph Badge + Shape Formula + Common Word */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold text-[#C2410C]">{guide.visual.badgeLabel}</span>
              <span className="text-xs font-bold text-slate-900">{guide.shape.formula}</span>
              {guide.meaning.word && guide.meaning.word !== guide.char && (
                <span className="text-xs font-semibold text-teal-800">
                  · 常用词「{guide.meaning.word}」
                </span>
              )}
              {guide.isTarget && (
                <span className="text-[11px] font-semibold text-orange-700">（本篇重点）</span>
              )}
            </div>

            {/* Line 2: Visual & Semantic Explanation */}
            <p className="text-xs text-slate-600 leading-relaxed">
              {guide.visual.caption}
              {guide.meaning.explanation &&
              !guide.visual.caption.includes(guide.meaning.explanation) &&
              guide.meaning.explanation.length <= 42
                ? `；${guide.meaning.explanation}`
                : ''}
            </p>

            {/* Line 3: Audio Pronunciation Controls (读音) */}
            <div className="no-print flex flex-wrap items-center gap-1.5 pt-0.5" data-testid="picto-row-audio">
              <button
                type="button"
                onClick={() => speakChinese(guide.sound.singleSpeakText, 0.62)}
                className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50/80 px-2 py-0.5 text-[11px] font-semibold text-[#C2410C] hover:bg-orange-100/80 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="h-3 w-3 shrink-0" />
                <span>单字慢读</span>
              </button>
              {guide.meaning.word && guide.meaning.word !== guide.char && (
                <button
                  type="button"
                  onClick={() => speakChinese(guide.sound.wordSpeakText, readingRate)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="h-3 w-3 text-teal-700 shrink-0" />
                  <span>读词：{guide.meaning.word}</span>
                </button>
              )}
              {guide.sound.sentenceSpeakText && (
                <button
                  type="button"
                  onClick={() => speakChinese(guide.sound.sentenceSpeakText!, readingRate)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="h-3 w-3 text-slate-500 shrink-0" />
                  <span>读原句</span>
                </button>
              )}
            </div>

            {imageError && (
              <p role="alert" className="no-print text-[11px] text-red-600 leading-snug">
                {imageError}
              </p>
            )}
          </div>
        </div>

        {/* Right: Compact Recognition-First Actions */}
        <div className="no-print flex flex-wrap md:flex-col items-center md:items-end justify-end gap-1.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-amber-100">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleRecognized(guide.char)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isRecognized
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              <Check className="h-3 w-3" />
              <span>{isRecognized ? '已认识' : '标为已认识'}</span>
            </button>

            <button
              type="button"
              aria-expanded={showStrokeOrder}
              data-testid={`toggle-stroke-${guide.char}`}
              onClick={() => setShowStrokeOrder((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showStrokeOrder
                  ? 'border-teal-300 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{showStrokeOrder ? '收起笔顺' : '看笔顺'}</span>
              {showStrokeOrder ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {onJumpToRadical &&
              guide.shape.radicalId &&
              guide.shape.radicalSymbol &&
              guide.shape.radicalId !== currentRadicalId && (
                <button
                  type="button"
                  onClick={() => onJumpToRadical(guide.shape.radicalId!)}
                  className="text-[11px] font-semibold text-amber-900 hover:underline whitespace-nowrap cursor-pointer"
                >
                  学「{guide.shape.radicalSymbol}」偏旁
                </button>
              )}

            {onRegeneratePictograph && (
              <button
                type="button"
                disabled={isGeneratingImage}
                onClick={() => onRegeneratePictograph(guide.char)}
                data-testid={`regenerate-picto-${guide.char}`}
                title="重新生成该字形象画并覆盖保存"
                className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${isGeneratingImage ? 'animate-spin' : ''}`} />
                <span>{isGeneratingImage ? '生成中…' : '重新生成'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Optional Collapsible Stroke-Order & Tracing Drawer (hidden by default) */}
      {showStrokeOrder && (
        <div
          className="pt-2 border-t border-amber-100/90 space-y-2"
          data-testid={`stroke-drawer-${guide.char}`}
        >
          <StrokeOrderStrip char={guide.char} interactive={true} />
          {onPracticeChar && (
            <div className="no-print flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onPracticeChar(guide.char, guide.shape.radicalId ?? currentRadicalId ?? 1)
                }
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#157A6E] hover:text-[#157A6E] transition-colors cursor-pointer"
              >
                <PenTool className="h-3 w-3" />
                <span>去描红台练习（选修）</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface StoryCharFourDimCardProps {
  char: string;
  pinyin?: string;
  isTarget?: boolean;
  isRecognized: boolean;
  sentences: StorySentence[];
  vocabulary?: StoryVocabularyItem[];
  customImages?: Record<string, string>;
  isGeneratingImage?: boolean;
  imageError?: string;
  readingRate?: number;
  navChars?: string[];
  onSelectChar?: (char: string) => void;
  onToggleRecognized: (char: string) => void;
  onPracticeChar?: (char: string, radicalId: number) => void;
  onJumpToRadical?: (radicalId: number) => void;
  onRegeneratePictograph?: (char: string) => void;
  currentRadicalId?: number;
}

/**
 * Single-character wrapper around StoryCharPictographRow (used in RadicalMicroReadingPanel
 * or when tapping a recognized character inside a story). Clean header + single pictograph strip.
 */
export const StoryCharFourDimCard: React.FC<StoryCharFourDimCardProps> = ({
  char,
  pinyin,
  isTarget = false,
  isRecognized,
  sentences,
  vocabulary,
  customImages,
  isGeneratingImage = false,
  imageError,
  readingRate = 0.74,
  navChars,
  onSelectChar,
  onToggleRecognized,
  onPracticeChar,
  onJumpToRadical,
  onRegeneratePictograph,
  currentRadicalId,
}) => {
  const navIndex = navChars ? navChars.indexOf(char) : -1;
  const canStep = Boolean(navChars && navChars.length > 1 && onSelectChar);

  const handleStep = (delta: -1 | 1) => {
    if (!navChars || navChars.length <= 1 || !onSelectChar) return;
    const baseIdx = navIndex >= 0 ? navIndex : 0;
    const nextIdx = (baseIdx + delta + navChars.length) % navChars.length;
    onSelectChar(navChars[nextIdx]);
  };

  return (
    <section
      className="rounded-xl border border-teal-200/90 bg-gradient-to-b from-teal-50/40 to-white overflow-hidden"
      data-testid="inspected-char-bar"
      aria-label={`生字「${char}」形象画精学卡`}
    >
      <div className="px-4 py-2.5 border-b border-teal-100 flex flex-wrap items-center justify-between gap-2 bg-teal-50/45">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900">
            <BookOpen className="h-4 w-4 text-[#157A6E] shrink-0" />
            <span>点选汉字精学：</span>
            <span className="font-kai text-xl text-[#C2410C] leading-none">{char}</span>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className={`text-xs font-bold ${isRecognized ? 'text-emerald-700' : 'text-[#C2410C]'}`}>
            {isRecognized ? '✓ 已认识' : '还没认识'}
          </span>
        </div>

        {canStep && (
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="上一个生字"
              className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center gap-0.5 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">上一个</span>
            </button>
            <span className="px-1.5 text-[11px] text-slate-400 border-x border-slate-100 tabular-nums">
              {navIndex >= 0 ? `${navIndex + 1}/${navChars!.length}` : `${navChars!.length}字`}
            </span>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="下一个生字"
              className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span className="hidden sm:inline">下一个</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="p-3" data-testid="four-dim-pictograph-stage">
        <StoryCharPictographRow
          char={char}
          pinyin={pinyin}
          isTarget={isTarget}
          isRecognized={isRecognized}
          sentences={sentences}
          vocabulary={vocabulary}
          customImages={customImages}
          isGeneratingImage={isGeneratingImage}
          imageError={imageError}
          readingRate={readingRate}
          onToggleRecognized={onToggleRecognized}
          onPracticeChar={onPracticeChar}
          onJumpToRadical={onJumpToRadical}
          onRegeneratePictograph={onRegeneratePictograph}
          currentRadicalId={currentRadicalId}
        />
      </div>
    </section>
  );
};
