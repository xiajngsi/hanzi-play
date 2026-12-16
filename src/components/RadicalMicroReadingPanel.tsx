import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Loader2,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { RadicalItem, StoryToken } from '../types/literacy';
import { DAILY_CHAR_BY_CHAR, getCharactersForRadical } from '../data/characters300';
import { PATENT_CHANTS } from '../data/chants';
import { getMicroReadingForRadical } from '../utils/radicalReadingEngine';
import { analyzeSentencesRecognition } from '../utils/storyEngine';
import { speakChinese, speakLinesSequentially, stopSpeaking } from '../services/speechService';
import { StoryCharFourDimCard } from './StoryCharFourDimCard';
import {
  StoryRecognitionBreakdown,
  StoryRecognitionLegendBar,
} from './StoryRecognitionBreakdown';

interface RadicalMicroReadingPanelProps {
  radical: RadicalItem;
  recognizedChars: Set<string>;
  generatingRadicalStory?: boolean;
  radicalStoryError?: string | null;
  lastGeneratedStoryTitle?: string | null;
  onToggleRecognized: (char: string) => void;
  onPracticeChar: (char: string, radicalId: number) => void;
  onGenerateAiRadicalStory?: (radical: RadicalItem) => void;
  onOpenBedtimeStory?: () => void;
  onJumpToRadical?: (radicalId: number) => void;
  compact?: boolean;
}

export const RadicalMicroReadingPanel: React.FC<RadicalMicroReadingPanelProps> = ({
  radical,
  recognizedChars,
  generatingRadicalStory = false,
  radicalStoryError = null,
  lastGeneratedStoryTitle = null,
  onToggleRecognized,
  onPracticeChar,
  onGenerateAiRadicalStory,
  onOpenBedtimeStory,
  onJumpToRadical,
  compact = false,
}) => {
  const [readingRate, setReadingRate] = useState<number>(0.74);
  const [pinyinMode, setPinyinMode] = useState<'all' | 'unknown-only' | 'targets-only'>('all');
  const [showRecognitionMarks, setShowRecognitionMarks] = useState<boolean>(true);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(null);
  const [inspectedToken, setInspectedToken] = useState<{
    char: string;
    pinyin: string;
  } | null>(null);
  const stopAudioRef = useRef<(() => void) | null>(null);

  const microReading = useMemo(
    () => getMicroReadingForRadical(radical.id),
    [radical.id]
  );

  const microAnalysis = useMemo(
    () =>
      analyzeSentencesRecognition(
        microReading.sentences,
        recognizedChars,
        microReading.targetChars
      ),
    [microReading, recognizedChars]
  );

  const chant = useMemo(
    () => PATENT_CHANTS.find((c) => c.id === radical.chantId),
    [radical.chantId]
  );

  const radicalRows = useMemo(
    () => getCharactersForRadical(radical.id),
    [radical.id]
  );

  useEffect(() => {
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    stopSpeaking();
    setIsPlayingAll(false);
    setActiveSentenceIdx(null);
    setInspectedToken(null);
  }, [radical.id]);

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
      stopSpeaking();
    };
  }, []);

  const handleTogglePlayAll = () => {
    if (isPlayingAll) {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
      stopSpeaking();
      setIsPlayingAll(false);
      setActiveSentenceIdx(null);
      return;
    }
    stopAudioRef.current?.();
    setIsPlayingAll(true);
    const lines = microReading.sentences.map((s) => s.text);
    stopAudioRef.current = speakLinesSequentially(
      lines,
      readingRate,
      (idx) => setActiveSentenceIdx(idx),
      () => {
        setIsPlayingAll(false);
        setActiveSentenceIdx(null);
        stopAudioRef.current = null;
      }
    );
  };

  const handleTapToken = (token: StoryToken) => {
    if (token.isPunctuation) return;
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    setIsPlayingAll(false);
    setActiveSentenceIdx(null);

    const cat = DAILY_CHAR_BY_CHAR.get(token.char) ?? radicalRows.find((r) => r.char === token.char);
    const spoken = cat?.word ? `${token.char}，${cat.word}` : token.char;
    speakChinese(spoken, readingRate);
    setInspectedToken({
      char: token.char,
      pinyin: token.pinyin || cat?.pinyin || '',
    });
  };

  const orderedMicroStudyChars = useMemo(() => {
    const targetSet = new Set(microReading.targetChars);
    const unknownTargets = microAnalysis.unknownUniqueChars.filter((c) => targetSet.has(c));
    const otherUnknown = microAnalysis.unknownUniqueChars.filter((c) => !targetSet.has(c));
    const combined = [...unknownTargets, ...otherUnknown];
    return combined.length > 0 ? combined : microReading.targetChars;
  }, [microReading.targetChars, microAnalysis.unknownUniqueChars]);

  const activeInspectToken = useMemo(() => {
    if (inspectedToken) {
      return {
        char: inspectedToken.char,
        pinyin: inspectedToken.pinyin,
        isTarget: microReading.targetChars.includes(inspectedToken.char),
      };
    }
    if (compact) return null;
    const defaultChar = orderedMicroStudyChars[0];
    if (!defaultChar) return null;
    const cat =
      DAILY_CHAR_BY_CHAR.get(defaultChar) ?? radicalRows.find((r) => r.char === defaultChar);
    return {
      char: defaultChar,
      pinyin: microAnalysis.pinyinByChar[defaultChar] || cat?.pinyin || '',
      isTarget: microReading.targetChars.includes(defaultChar),
    };
  }, [
    inspectedToken,
    compact,
    orderedMicroStudyChars,
    microAnalysis.pinyinByChar,
    microReading.targetChars,
    radicalRows,
  ]);

  return (
    <div className="space-y-4" data-testid={`radical-micro-reading-${radical.id}`}>
      {/* Patent 3-Char Rhyming Chant Strip */}
      {chant && (() => {
        const flatChantChars = chant.lines.flatMap((l) => l.map((c) => c.char));
        const chantKnownCount = flatChantChars.filter((ch) => recognizedChars.has(ch)).length;
        return (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-teal-50/70 border border-teal-100 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-teal-950">
              <span className="font-semibold text-teal-800">
                专利三字识字经（{chant.title} · 已认 {chantKnownCount}/{flatChantChars.length}）：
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
                          onClick={() =>
                            handleTapToken({
                              char: c.char,
                              pinyin: c.pinyin,
                              isTarget: false,
                              isPunctuation: false,
                            })
                          }
                          title={`${c.char}（${c.pinyin}）· ${known ? '已认识' : '还没认识'}`}
                          className={`font-kai text-sm px-0.5 rounded transition-colors cursor-pointer ${
                            known
                              ? 'text-emerald-800 bg-emerald-100/80 font-bold'
                              : 'text-[#C2410C] underline decoration-amber-400 decoration-dotted underline-offset-2'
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
                speakChinese(
                  chant.lines.map((l) => l.map((c) => c.char).join('')).join('，'),
                  readingRate
                )
              }
              className="inline-flex items-center gap-1 text-teal-800 font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>朗读口诀</span>
            </button>
          </div>
        );
      })()}

      {/* Full-Pinyin Radical Micro-Story Box */}
      <div className="rounded-xl border border-amber-200 bg-[#FFFDFA] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-amber-100">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span className="font-semibold text-[#C2410C]">偏旁主题微短文</span>
              <span aria-hidden="true">·</span>
              <span>{microReading.subtitle}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              《{microReading.title}》
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlayAll}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isPlayingAll
                  ? 'bg-orange-600 text-white hover:bg-orange-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isPlayingAll ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              <span>{isPlayingAll ? '停止伴读' : '整篇伴读'}</span>
            </button>

            <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setReadingRate(0.74)}
                className={`px-2 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  readingRate <= 0.8 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                慢速
              </button>
              <button
                type="button"
                onClick={() => setReadingRate(0.95)}
                className={`px-2 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  readingRate > 0.8 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                常速
              </button>
            </div>

            <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPinyinMode('all')}
                className={`px-2 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  pinyinMode === 'all' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                全注音
              </button>
              <button
                type="button"
                onClick={() => setPinyinMode('unknown-only')}
                className={`px-2 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  pinyinMode === 'unknown-only'
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                仅未认字注音
              </button>
              <button
                type="button"
                onClick={() => setPinyinMode('targets-only')}
                className={`px-2 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  pinyinMode === 'targets-only'
                    ? 'bg-white text-teal-800 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                仅例字注音
              </button>
            </div>
          </div>
        </div>

        {/* Known vs Unknown Recognition Summary & Legend */}
        <StoryRecognitionLegendBar
          analysis={microAnalysis}
          showRecognitionMarks={showRecognitionMarks}
          onToggleRecognitionMarks={() => setShowRecognitionMarks((prev) => !prev)}
          targetLabel="本偏旁例字"
        />

        {/* Sentences with Tap-to-Speak & Tap-to-Inspect Pedagogy */}
        <div className="space-y-2.5">
          {microReading.sentences.map((sentence, sIdx) => {
            const isActive = activeSentenceIdx === sIdx;
            return (
              <div
                key={sIdx}
                className={`flex items-start justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                  isActive ? 'bg-amber-50 ring-1 ring-amber-300' : 'hover:bg-white'
                }`}
              >
                <p className="flex flex-wrap items-end gap-x-1 gap-y-2 leading-none">
                  {sentence.tokens.map((token, tIdx) => {
                    if (token.isPunctuation) {
                      return (
                        <span
                          key={tIdx}
                          className={`font-kai ${
                            compact ? 'text-[22px] sm:text-[26px]' : 'text-[25px] sm:text-[28px]'
                          } text-slate-700 self-end pb-0.5 select-none`}
                        >
                          {token.char}
                        </span>
                      );
                    }
                    const isKnown = recognizedChars.has(token.char);
                    const showPinyin =
                      pinyinMode === 'all' ||
                      (pinyinMode === 'unknown-only' && !isKnown) ||
                      (pinyinMode === 'targets-only' && token.isTarget);
                    const isSelected = activeInspectToken?.char === token.char;

                    const surfaceCls = isSelected
                      ? 'bg-teal-100/80 ring-1 ring-teal-500'
                      : showRecognitionMarks
                        ? isKnown
                          ? 'bg-emerald-50/75 hover:bg-emerald-100/70'
                          : token.isTarget
                            ? 'bg-orange-50/90 hover:bg-orange-100/80'
                            : 'bg-amber-50/55 hover:bg-amber-100/60'
                        : token.isTarget
                          ? 'bg-orange-50/90 hover:bg-orange-100/80'
                          : 'hover:bg-slate-100';

                    const pinyinCls = !showPinyin
                      ? 'text-transparent select-none'
                      : showRecognitionMarks && isKnown
                        ? 'text-emerald-700/80'
                        : token.isTarget
                          ? 'text-[#C2410C]'
                          : 'text-slate-500';

                    const charCls = showRecognitionMarks
                      ? isKnown
                        ? token.isTarget
                          ? 'font-bold text-emerald-800 underline decoration-emerald-500 decoration-2 underline-offset-4'
                          : 'text-emerald-800'
                        : token.isTarget
                          ? 'font-bold text-[#C2410C] underline decoration-amber-500 decoration-2 underline-offset-4'
                          : 'text-slate-900 underline decoration-amber-400/90 decoration-dotted decoration-2 underline-offset-4'
                      : token.isTarget
                        ? isKnown
                          ? 'font-bold text-teal-800 underline decoration-teal-500 decoration-2 underline-offset-4'
                          : 'font-bold text-[#C2410C] underline decoration-amber-400 decoration-2 underline-offset-4'
                        : 'text-slate-900';

                    return (
                      <button
                        key={tIdx}
                        type="button"
                        onClick={() => handleTapToken(token)}
                        data-recognized={isKnown ? 'true' : 'false'}
                        aria-label={`${token.char}，拼音 ${token.pinyin || '点按发声'}，${
                          isKnown ? '已认识' : '还没认识'
                        }`}
                        className={`inline-flex flex-col items-center rounded-lg px-1 py-0.5 transition-transform active:scale-95 cursor-pointer ${surfaceCls}`}
                      >
                        <span
                          className={`text-[10px] sm:text-[11px] font-medium leading-none mb-1 min-h-[12px] ${pinyinCls}`}
                        >
                          {token.pinyin || '\u00A0'}
                        </span>
                        <span
                          className={`font-kai leading-none ${
                            compact ? 'text-[23px] sm:text-[26px]' : 'text-[26px] sm:text-[30px]'
                          } ${charCls}`}
                        >
                          {token.char}
                        </span>
                      </button>
                    );
                  })}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    stopAudioRef.current?.();
                    setIsPlayingAll(false);
                    setActiveSentenceIdx(sIdx);
                    speakChinese(sentence.text, readingRate, () => {
                      setActiveSentenceIdx((cur) => (cur === sIdx ? null : cur));
                    });
                  }}
                  aria-label={`朗读第 ${sIdx + 1} 句`}
                  className="mt-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-teal-300 hover:text-teal-700 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Four-Dimensional Character Study Card: 拼音 · 字形 · 读音 · 语义 */}
        {activeInspectToken && (
          <StoryCharFourDimCard
            char={activeInspectToken.char}
            pinyin={activeInspectToken.pinyin}
            isTarget={activeInspectToken.isTarget}
            isRecognized={recognizedChars.has(activeInspectToken.char)}
            sentences={microReading.sentences}
            readingRate={readingRate}
            navChars={orderedMicroStudyChars}
            onSelectChar={(ch) => {
              const cat =
                DAILY_CHAR_BY_CHAR.get(ch) ?? radicalRows.find((r) => r.char === ch);
              handleTapToken({
                char: ch,
                pinyin: microAnalysis.pinyinByChar[ch] || cat?.pinyin || '',
                isTarget: microReading.targetChars.includes(ch),
                isPunctuation: false,
              });
            }}
            onToggleRecognized={onToggleRecognized}
            onPracticeChar={onPracticeChar}
            onJumpToRadical={onJumpToRadical}
            currentRadicalId={radical.id}
          />
        )}

        {/* Dedicated Known vs Unknown Breakdown for Radical Micro-Story */}
        <StoryRecognitionBreakdown
          analysis={microAnalysis}
          recognizedChars={recognizedChars}
          selectedChar={activeInspectToken?.char}
          defaultOpen={!compact}
          onInspectChar={(char, pinyin, isTarget) =>
            handleTapToken({
              char,
              pinyin,
              isTarget,
              isPunctuation: false,
            })
          }
          onToggleRecognized={onToggleRecognized}
        />

        {/* Parent Discussion Prompt + One-Click AI Radical Storybook CTA */}
        <div className="pt-3 border-t border-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-700 leading-relaxed">
            <strong className="font-semibold text-slate-900">亲子聊一聊：</strong>
            {microReading.parentQuestion}
          </div>

          {onGenerateAiRadicalStory && (
            <button
              type="button"
              disabled={generatingRadicalStory}
              onClick={() => onGenerateAiRadicalStory(radical)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B45309] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {generatingRadicalStory ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {generatingRadicalStory
                  ? '正在定制该偏旁绘本故事…'
                  : `一键 AI 生成「${radical.symbol}」绘本故事`}
              </span>
            </button>
          )}
        </div>

        {radicalStoryError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {radicalStoryError}
          </div>
        )}

        {lastGeneratedStoryTitle && onOpenBedtimeStory && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <BookOpen className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>已为您定制《{lastGeneratedStoryTitle}》并存入绘本书架！</span>
            </span>
            <button
              type="button"
              onClick={onOpenBedtimeStory}
              className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>前往识字阅读伴读 / 打印</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
