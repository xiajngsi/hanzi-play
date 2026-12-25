import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  evaluateQuizRound,
  generateListenRadicalRound,
  generateTransferQuizRound,
  type RadicalQuizMode,
  type RadicalQuizOption,
} from '../utils/radicalQuizEngine';

interface RadicalQuizPanelProps {
  masteredRadicals: number[];
  onSpeakText: (text: string) => void;
}

export const RadicalQuizPanel: React.FC<RadicalQuizPanelProps> = ({
  masteredRadicals,
  onSpeakText,
}) => {
  const [mode, setMode] = useState<RadicalQuizMode>('transfer-guess');
  const [roundSeed, setRoundSeed] = useState<number>(1);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [finished, setFinished] = useState<boolean>(false);

  const questions = useMemo(() => {
    return mode === 'transfer-guess'
      ? generateTransferQuizRound(masteredRadicals, 6, roundSeed)
      : generateListenRadicalRound(masteredRadicals, 6, roundSeed);
  }, [mode, masteredRadicals, roundSeed]);

  const currentQ = questions[questionIndex] ?? questions[0];
  const selectedOption = currentQ?.options.find((o) => o.id === selectedOptionId) ?? null;

  const resetRound = (nextMode: RadicalQuizMode = mode, nextSeed: number = roundSeed) => {
    setMode(nextMode);
    setRoundSeed(nextSeed);
    setQuestionIndex(0);
    setSelectedOptionId(null);
    setResults([]);
    setFinished(false);
  };

  const handleChoose = (opt: RadicalQuizOption) => {
    if (selectedOptionId || !currentQ) return;
    setSelectedOptionId(opt.id);
    setResults((prev) => [...prev, opt.isCorrect]);
    if (opt.isCorrect) {
      onSpeakText(`答对啦！${currentQ.explain}`);
    } else {
      onSpeakText(`差一点点，${currentQ.explain}`);
    }
  };

  const handleNext = () => {
    if (questionIndex + 1 >= questions.length) {
      setFinished(true);
    } else {
      const nextIdx = questionIndex + 1;
      setQuestionIndex(nextIdx);
      setSelectedOptionId(null);
      const nextQ = questions[nextIdx];
      if (nextQ) {
        onSpeakText(nextQ.speakText);
      }
    }
  };

  const summary = useMemo(() => evaluateQuizRound(results), [results]);

  return (
    <div className="space-y-5" data-testid="radical-quiz-panel">
      {/* Header + 2-Mode Switch */}
      <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-r from-[#FFFDF8] via-white to-teal-50/45 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            2 分钟偏旁小闯关（学以致用）
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            学偏旁的真正目的不是死背名称，而是看到陌生字能靠偏旁猜出大概意思！每轮 6 题，轻松通关。
          </p>
        </div>

        <div
          className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 shrink-0"
          role="tablist"
          aria-label="选择偏旁闯关模式"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'transfer-guess'}
            data-testid="quiz-mode-transfer"
            onClick={() => resetRound('transfer-guess', roundSeed + 1)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              mode === 'transfer-guess'
                ? 'bg-[#157A6E] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            看偏旁猜生字（迁移挑战）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'listen-find'}
            data-testid="quiz-mode-listen"
            onClick={() => resetRound('listen-find', roundSeed + 1)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              mode === 'listen-find'
                ? 'bg-[#157A6E] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            听音找偏旁
          </button>
        </div>
      </div>

      {/* Main Quiz Stage */}
      {finished ? (
        <div
          data-testid="radical-quiz-summary"
          className="mx-auto max-w-2xl rounded-3xl border border-teal-200 bg-white p-6 sm:p-8 text-center space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((starNo) => (
              <Star
                key={starNo}
                className={`h-10 w-10 ${
                  starNo <= summary.stars
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-slate-200'
                }`}
              />
            ))}
          </div>

          <div className="space-y-1.5">
            <h3 className="text-2xl font-extrabold text-slate-900">
              本轮答对 {summary.correct} / {summary.total} 题！
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">{summary.praise}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => resetRound(mode, roundSeed + 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#157A6E] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F5E55] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>换 6 道新题再来一轮</span>
            </button>
            <button
              type="button"
              onClick={() =>
                resetRound(
                  mode === 'transfer-guess' ? 'listen-find' : 'transfer-guess',
                  roundSeed + 1
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>
                切换「{mode === 'transfer-guess' ? '听音找偏旁' : '看偏旁猜生字'}」
              </span>
            </button>
          </div>
        </div>
      ) : currentQ ? (
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
          {/* Progress Dots + Audio Prompt */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-slate-700">
                第 {questionIndex + 1} / {questions.length} 题
              </span>
              <div className="flex items-center gap-1.5">
                {questions.map((q, idx) => {
                  const answered = idx < results.length;
                  const right = results[idx];
                  const active = idx === questionIndex;
                  return (
                    <span
                      key={q.id}
                      className={`h-2.5 rounded-full transition-all ${
                        active
                          ? 'w-7 bg-[#157A6E]'
                          : answered
                            ? right
                              ? 'w-2.5 bg-emerald-500'
                              : 'w-2.5 bg-rose-400'
                            : 'w-2.5 bg-slate-200'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSpeakText(currentQ.speakText)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-900 hover:bg-teal-100 cursor-pointer"
            >
              <Volume2 className="h-4 w-4 text-[#157A6E]" />
              <span>读一遍题目</span>
            </button>
          </div>

          {/* Question Visual Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-[#FFFDF8] px-4 py-4 text-center space-y-2">
            <div className="text-base font-extrabold text-slate-900">
              {currentQ.promptTitle}
            </div>

            {currentQ.mode === 'transfer-guess' && currentQ.displayChar ? (
              <div className="flex flex-col items-center justify-center gap-1.5 py-1">
                <div className="text-xs font-bold text-amber-700 tracking-wide">
                  {currentQ.displayPinyin}
                </div>
                <div className="inline-flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-teal-200 bg-white shadow-2xs">
                  <span className="font-kai text-6xl leading-none font-bold text-slate-900">
                    {currentQ.displayChar}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-600">
                  小提示：它身上藏着{' '}
                  <span className="font-kai text-lg font-bold text-[#B91C1C] mx-0.5">
                    {currentQ.highlightRadical}
                  </span>
                  （{currentQ.radicalName}）
                </div>
              </div>
            ) : (
              <div className="py-2 space-y-1.5">
                <div className="text-sm font-semibold text-teal-900 bg-teal-50/80 border border-teal-200/80 inline-block rounded-xl px-4 py-2">
                  {currentQ.promptHint}
                </div>
              </div>
            )}
          </div>

          {/* 3 Kid-Friendly Large Choice Cards */}
          <div
            className={`grid gap-3 ${
              currentQ.mode === 'listen-find' ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {currentQ.options.map((opt, idx) => {
              const isPicked = selectedOptionId === opt.id;
              const revealed = selectedOptionId !== null;
              let cardClass =
                'border-slate-200 bg-white text-slate-900 hover:border-[#157A6E] hover:bg-teal-50/35';

              if (revealed) {
                if (opt.isCorrect) {
                  cardClass = 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200';
                } else if (isPicked) {
                  cardClass = 'border-rose-500 bg-rose-50 text-rose-950 ring-2 ring-rose-200';
                } else {
                  cardClass = 'border-slate-200 bg-slate-50 text-slate-400 opacity-65';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={revealed}
                  data-testid={`quiz-option-${idx}`}
                  onClick={() => handleChoose(opt)}
                  className={`rounded-2xl border-2 px-3.5 py-3 min-h-[64px] transition-colors cursor-pointer disabled:cursor-default flex flex-col items-center justify-center gap-1 text-center ${cardClass}`}
                >
                  {opt.symbol ? (
                    <>
                      <span className="font-kai text-5xl leading-none font-bold text-[#B91C1C]">
                        {opt.symbol}
                      </span>
                      <span className="text-xs font-bold text-slate-700">
                        {revealed ? `${opt.label} · ${opt.sublabel}` : '点我选择'}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm sm:text-[15px] font-bold leading-snug">
                      {opt.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Warm Feedback & Next Button */}
          {selectedOption && (
            <div
              data-testid="quiz-feedback-box"
              className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                selectedOption.isCorrect
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : 'border-amber-300 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-2.5 text-sm font-semibold">
                {selectedOption.isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div>{selectedOption.isCorrect ? '太棒啦，猜中了！' : '差一点点，记住这个秘密：'}</div>
                  <div className="text-xs font-medium mt-0.5 opacity-90">{currentQ.explain}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                data-testid="quiz-next-btn"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#157A6E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0F5E55] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{questionIndex + 1 >= questions.length ? '查看闯关成绩' : '下一题'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
