import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, Volume2, XCircle } from 'lucide-react';
import type { BedtimeStory } from '../types/literacy';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { buildWordTransferQuiz } from '../utils/storyTransferQuizEngine';
import { speakChinese } from '../services/speechService';

interface StoryWordTransferQuizProps {
  story: BedtimeStory;
  coreChars: string[];
  readingRate: number;
  onCompleteQuiz: (missedChars: string[]) => void;
}

export const StoryWordTransferQuiz: React.FC<StoryWordTransferQuizProps> = ({
  story,
  coreChars,
  readingRate,
  onCompleteQuiz,
}) => {
  const questions = useMemo(
    () => buildWordTransferQuiz(story, coreChars, DAILY_800_CHARACTERS),
    [story, coreChars]
  );

  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [missedChars, setMissedChars] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  // Reset cleanly whenever story changes
  useEffect(() => {
    setStarted(false);
    setCurrentIndex(0);
    setSelectedOption(null);
    setMissedChars([]);
    setFinished(false);
  }, [story.id]);

  if (questions.length === 0) return null;

  const currentQuestion = questions[currentIndex];

  const handleStart = () => {
    setStarted(true);
    setCurrentIndex(0);
    setSelectedOption(null);
    setMissedChars([]);
    setFinished(false);
    if (questions[0]) {
      speakChinese(questions[0].spokenPrompt, readingRate);
    }
  };

  const handlePickOption = (option: string) => {
    if (!currentQuestion || selectedOption !== null) return;
    setSelectedOption(option);

    const isCorrect = option === currentQuestion.targetChar;
    const nextMissed = isCorrect
      ? missedChars
      : missedChars.includes(currentQuestion.targetChar)
        ? missedChars
        : [...missedChars, currentQuestion.targetChar];

    if (!isCorrect) {
      setMissedChars(nextMissed);
      speakChinese(`这个是${option}，答案是${currentQuestion.transferWord}的${currentQuestion.targetChar}`, readingRate);
    } else {
      speakChinese(`答对啦，${currentQuestion.transferWord}`, readingRate);
    }

    window.setTimeout(() => {
      if (currentIndex + 1 < questions.length) {
        const nextIdx = currentIndex + 1;
        setCurrentIndex(nextIdx);
        setSelectedOption(null);
        speakChinese(questions[nextIdx].spokenPrompt, readingRate);
      } else {
        setFinished(true);
        setSelectedOption(null);
        onCompleteQuiz(nextMissed);
      }
    }, isCorrect ? 650 : 1100);
  };

  return (
    <div
      className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5 sm:p-4 space-y-3"
      data-testid="story-word-transfer-quiz"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            <span>读后 30 秒换词抽查（防背诵、验真会）</span>
          </h4>
          <p className="text-[11px] text-slate-600">
            把本篇 {questions.length} 个核心字放进新词里考一考，答错的字会自动标为「还不熟」排进下篇复习
          </p>
        </div>

        {!started && (
          <button
            type="button"
            onClick={handleStart}
            data-testid="start-transfer-quiz-btn"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>开始 30 秒抽查</span>
          </button>
        )}

        {started && finished && (
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>再测一次</span>
          </button>
        )}
      </div>

      {started && !finished && currentQuestion && (
        <div className="rounded-xl border border-indigo-200/70 bg-white p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold text-indigo-700 tabular-nums">
              第 {currentIndex + 1} / {questions.length} 题
            </span>
            <button
              type="button"
              onClick={() => speakChinese(currentQuestion.spokenPrompt, readingRate)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5 text-indigo-600" />
              <span>再听一遍</span>
            </button>
          </div>

          <div className="text-center space-y-1">
            <p className="text-xs text-slate-500">请听读音，帮下面这个新词找出正确的汉字：</p>
            <div className="font-kai text-3xl font-bold text-slate-900 tracking-widest">
              {selectedOption !== null ? currentQuestion.transferWord : currentQuestion.maskedWord}
            </div>
            <p className="text-xs text-indigo-700 font-medium">
              {selectedOption !== null
                ? `完整新词：「${currentQuestion.transferWord}」（${currentQuestion.pinyin}）`
                : `目标字拼音提示：${currentQuestion.pinyin || '点击右上角听读音'}`}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2.5" data-testid="transfer-quiz-options">
            {currentQuestion.options.map((opt) => {
              const isPicked = selectedOption === opt;
              const isAnswer = opt === currentQuestion.targetChar;
              const showFeedback = selectedOption !== null;
              let btnStyle =
                'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-indigo-400 hover:bg-indigo-50/60';
              if (showFeedback && isAnswer) {
                btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200';
              } else if (showFeedback && isPicked && !isAnswer) {
                btnStyle = 'border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-200';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selectedOption !== null}
                  data-testid={`transfer-opt-${opt}`}
                  onClick={() => handlePickOption(opt)}
                  className={`rounded-xl border py-3 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span className="font-kai text-3xl font-bold leading-none">{opt}</span>
                  {showFeedback && isAnswer && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  {showFeedback && isPicked && !isAnswer && (
                    <XCircle className="h-3.5 w-3.5 text-amber-600" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {started && finished && (
        <div
          role="status"
          data-testid="transfer-quiz-summary"
          className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-1 ${
            missedChars.length === 0
              ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
              : 'border-amber-200 bg-amber-50/80 text-amber-950'
          }`}
        >
          <p className="font-bold">
            换词抽查完成：答对 {questions.length - missedChars.length} / {questions.length} 题！
          </p>
          <p>
            {missedChars.length === 0
              ? '太棒了！换了新词也能全部认出，可以直接点击下方「一键结算本篇」。'
              : `已自动将答错的「${missedChars.join('、')}」标为下方「还不熟」，结算后会优先排入下篇复习！`}
          </p>
        </div>
      )}
    </div>
  );
};
