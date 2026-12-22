import React from 'react';
import type { StoryQuizGameId } from '../types/literacy';
import {
  STORY_QUIZ_META_BY_ID,
  type StoryQuizSuite,
} from '../utils/storyQuizEngine';
import { CharPictographVisual } from './CharPictographVisual';

/** Small clean Tianzige fill-in-the-blank box for paper literacy tests */
export const PrintFillInBlankBox: React.FC<{ size?: number; className?: string }> = ({
  size = 38,
  className = '',
}) => (
  <span
    className={`relative inline-block align-middle rounded border-2 border-[#157A6E] bg-white shrink-0 ${className}`}
    style={{ width: size, height: size }}
    aria-label="填空田字格"
  >
    <span
      className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-teal-300"
      aria-hidden="true"
    />
    <span
      className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-teal-300"
      aria-hidden="true"
    />
  </span>
);

const PrintMaskedWordDisplay: React.FC<{ text: string; boxSize?: number }> = ({
  text,
  boxSize = 36,
}) => (
  <span className="inline-flex items-center gap-1 font-kai text-[22px] font-bold text-slate-900 leading-none">
    {Array.from(text).map((ch, idx) =>
      ch === '□' ? (
        <PrintFillInBlankBox key={idx} size={boxSize} />
      ) : (
        <span key={idx}>{ch}</span>
      )
    )}
  </span>
);

const STAGE_NUMBER_CN = ['一', '二', '三', '四', '五', '六', '七', '八'];

interface SinglePrintGameBlockProps {
  gameId: StoryQuizGameId;
  stageIndex: number; // 0-based overall stage number
  suite: StoryQuizSuite;
  pictographByChar: Map<string, string | null>;
  compact?: boolean;
  overflowEntryCount?: number;
}

export const SinglePrintGameBlock: React.FC<SinglePrintGameBlockProps> = ({
  gameId,
  stageIndex,
  suite,
  pictographByChar,
  compact = false,
  overflowEntryCount = 0,
}) => {
  const meta = STORY_QUIZ_META_BY_ID.get(gameId);
  const stagePrefix = `第${STAGE_NUMBER_CN[stageIndex] ?? stageIndex + 1}关 · ${meta?.title ?? ''}`;

  // 1) 看图连一连
  if (gameId === 'match') {
    const maxItems = overflowEntryCount >= 2 ? 2 : overflowEntryCount === 1 ? 3 : 4;
    const matchCount = Math.min(maxItems, suite.corePrintGame.matchLeft.length);
    const matchLeftSlice = suite.corePrintGame.matchLeft.slice(0, matchCount);
    const matchLeftSet = new Set(matchLeftSlice.map((m) => m.char));
    const matchRightSlice = suite.corePrintGame.matchRightChars.filter((ch) =>
      matchLeftSet.has(ch)
    );

    return (
      <div
        className={`avoid-break rounded-2xl border border-amber-200 bg-[#FFFDF8] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
        data-testid="print-game-stage-match"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-[#C2410C]">{stagePrefix}</p>
          <span className="text-[11px] text-slate-500">{meta?.printHint}</span>
        </div>

        <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
          {matchLeftSlice.map((item, idx) => {
            const rightChar = matchRightSlice[idx] ?? item.char;
            const pictoUrl = pictographByChar.get(item.char) ?? null;
            return (
              <div
                key={item.char}
                className="grid grid-cols-[minmax(0,1.25fr)_minmax(72px,0.7fr)_72px] items-center gap-2"
              >
                <div className="flex items-center justify-between gap-2.5 rounded-xl border border-amber-200/80 bg-white px-3 py-1.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`${
                        compact ? 'h-10 w-10' : 'h-[48px] w-[48px]'
                      } shrink-0 rounded-lg border border-amber-100 bg-white overflow-hidden`}
                    >
                      <CharPictographVisual
                        char={item.char}
                        radicalId={item.radicalId}
                        customImageUrl={pictoUrl}
                        alt="连线提示图"
                      />
                    </div>
                    <PrintMaskedWordDisplay text={item.maskedWord} boxSize={compact ? 32 : 36} />
                  </div>
                  <span className="h-3 w-3 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                </div>

                <div className="h-full" aria-hidden="true" />

                <div className="flex items-center justify-end gap-2">
                  <span className="h-3 w-3 rounded-full bg-teal-600 shrink-0" aria-hidden="true" />
                  <div
                    className={`${
                      compact ? 'h-11 w-11 text-[24px]' : 'h-[50px] w-[50px] text-[26px]'
                    } rounded-full border-2 border-dashed border-teal-400 bg-white flex items-center justify-center font-kai font-bold text-slate-900 shrink-0`}
                  >
                    {rightChar}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2) 故事选字填空
  if (gameId === 'blank') {
    const blanksSlice = suite.corePrintGame.blanks.slice(0, overflowEntryCount >= 2 ? 2 : 3);
    return (
      <div
        className={`avoid-break rounded-2xl border border-teal-200 bg-[#F8FFFD] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
        data-testid="print-game-stage-blank"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-[#157A6E]">{stagePrefix}</p>
          <div className="rounded-xl border border-teal-200/80 bg-white px-3 py-1 flex items-center gap-2">
            <span className="text-xs font-bold text-teal-800">选字宝箱：</span>
            {suite.corePrintGame.blankBank.map((ch) => (
              <span
                key={ch}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-teal-50/70 font-kai text-[20px] font-bold text-slate-900"
              >
                {ch}
              </span>
            ))}
          </div>
        </div>

        <ol className={compact ? 'space-y-2' : 'space-y-2.5'}>
          {blanksSlice.map((blank, idx) => (
            <li
              key={`${blank.char}-${idx}`}
              className={`rounded-xl border border-slate-200 bg-white px-4 ${
                compact ? 'py-2' : 'py-2.5'
              } text-slate-900 flex items-center gap-2.5`}
            >
              <span className="text-sm font-bold text-teal-700 shrink-0">{idx + 1}.</span>
              <span className="font-kai text-[20px] leading-relaxed">
                {blank.before}
                <PrintFillInBlankBox size={compact ? 34 : 38} className="mx-1.5" />
                {blank.after}
              </span>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  // 3) 汉字走迷宫
  if (gameId === 'maze') {
    const { maze } = suite;
    return (
      <div
        className={`avoid-break rounded-2xl border border-emerald-200 bg-[#F7FDF9] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
        data-testid="print-game-stage-maze"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-emerald-800">{stagePrefix}</p>
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <span>用彩笔只涂</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 border-orange-400 bg-orange-50 font-kai text-[21px] font-bold text-[#C2410C]">
              {maze.targetChar}
            </span>
            <span>字（{maze.targetPinyin}），从「出发」走到「宝箱」！</span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 max-w-[540px] mx-auto">
          {maze.cells.flat().map((cell) => (
            <div
              key={`${cell.row}-${cell.col}`}
              className={`relative rounded-xl border-2 flex items-center justify-center ${
                compact ? 'h-12' : 'h-14'
              } ${
                cell.isStart
                  ? 'border-emerald-500 bg-emerald-50/70'
                  : cell.isGoal
                    ? 'border-amber-500 bg-amber-50/70'
                    : 'border-slate-300 bg-white'
              }`}
            >
              {cell.isStart && (
                <span className="absolute top-0.5 left-1.5 text-[10px] font-bold text-emerald-800 leading-none">
                  出发▶
                </span>
              )}
              {cell.isGoal && (
                <span className="absolute top-0.5 right-1.5 text-[10px] font-bold text-amber-800 leading-none">
                  ★宝箱
                </span>
              )}
              <span className="font-kai text-[26px] font-bold text-slate-900 leading-none">
                {cell.char}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4) 故事找茬小侦探
  if (gameId === 'detective') {
    const items = suite.detective.items.slice(0, overflowEntryCount >= 2 ? 2 : 3);
    return (
      <div
        className={`avoid-break rounded-2xl border border-rose-200 bg-[#FFF9FA] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
        data-testid="print-game-stage-detective"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-rose-800">{stagePrefix}</p>
          <div className="rounded-xl border border-rose-200/80 bg-white px-3 py-1 flex items-center gap-2">
            <span className="text-xs font-bold text-rose-800">正确字提示：</span>
            {suite.detective.wordBank.map((ch) => (
              <span
                key={ch}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50/60 font-kai text-[20px] font-bold text-slate-900"
              >
                {ch}
              </span>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-slate-600">
          每句话里都混进了 1 个「捣蛋字」，请你用铅笔把它圈出来，再把正确的字写进右边田字格里！
        </p>

        <ol className={compact ? 'space-y-2' : 'space-y-2.5'}>
          {items.map((item, idx) => (
            <li
              key={item.id}
              className={`rounded-xl border border-slate-200 bg-white px-4 ${
                compact ? 'py-2' : 'py-2.5'
              } flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm font-bold text-rose-700 shrink-0">{idx + 1}.</span>
                <span className="font-kai text-[21px] tracking-[0.12em] text-slate-900">
                  {item.clauseChars.join('')}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-slate-500">改成：</span>
                <PrintFillInBlankBox size={compact ? 34 : 38} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  // 5) 汉字变魔术（偏旁拼字积木）
  if (gameId === 'radical-magic') {
    const maxItems = overflowEntryCount >= 2 ? 3 : 4;
    const items = suite.radicalMagic.items.slice(0, maxItems);
    const allowedSet = new Set(items.map((i) => i.resultChar));
    const rightSlice = suite.radicalMagic.shuffledResults.filter((ch) => allowedSet.has(ch));

    return (
      <div
        className={`avoid-break rounded-2xl border border-indigo-200 bg-[#F8FAFF] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
        data-testid="print-game-stage-radical-magic"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-indigo-800">{stagePrefix}</p>
          <span className="text-[11px] text-slate-500">{meta?.printHint}</span>
        </div>

        <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
          {items.map((item, idx) => {
            const rightChar = rightSlice[idx] ?? item.resultChar;
            return (
              <div
                key={item.resultChar}
                className="grid grid-cols-[minmax(0,1.25fr)_minmax(72px,0.7fr)_72px] items-center gap-2"
              >
                <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-white px-3 py-1.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-10 min-w-[40px] px-1.5 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 font-kai text-[22px] font-bold text-[#C62828]">
                      {item.leftPart}
                    </span>
                    <span className="text-sm font-bold text-slate-400">+</span>
                    <span className="inline-flex h-10 min-w-[40px] px-1.5 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 font-kai text-[22px] font-bold text-sky-900">
                      {item.rightPart}
                    </span>
                    {item.radicalMeaning && (
                      <span className="text-[11px] text-slate-500 hidden sm:inline">
                        （{item.radicalMeaning}）
                      </span>
                    )}
                  </div>
                  <span className="h-3 w-3 rounded-full bg-indigo-500 shrink-0" aria-hidden="true" />
                </div>

                <div className="h-full" aria-hidden="true" />

                <div className="flex items-center justify-end gap-2">
                  <span className="h-3 w-3 rounded-full bg-teal-600 shrink-0" aria-hidden="true" />
                  <div
                    className={`${
                      compact ? 'h-11 w-11 text-[24px]' : 'h-[48px] w-[48px] text-[26px]'
                    } rounded-full border-2 border-dashed border-indigo-400 bg-white flex items-center justify-center font-kai font-bold text-slate-900 shrink-0`}
                  >
                    {rightChar}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 6) 词语小火车（找朋友组词）
  if (gameId === 'word-train') {
    const maxItems = overflowEntryCount >= 2 ? 3 : 4;
    const pairs = suite.wordTrain.pairs.slice(0, maxItems);
    const allowedRight = new Set(pairs.map((p) => p.rightChar));
    const rightSlice = suite.wordTrain.shuffledRightChars.filter((ch) => allowedRight.has(ch));

    return (
      <div
        className={`avoid-break rounded-2xl border border-sky-200 bg-[#F7FBFF] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
        data-testid="print-game-stage-word-train"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-sky-800">{stagePrefix}</p>
          <span className="text-[11px] text-slate-500">{meta?.printHint}</span>
        </div>

        <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
          {pairs.map((pair, idx) => {
            const rightChar = rightSlice[idx] ?? pair.rightChar;
            return (
              <div
                key={pair.word}
                className="grid grid-cols-[120px_minmax(96px,1fr)_120px] items-center gap-2 max-w-[460px] mx-auto"
              >
                <div className="flex items-center justify-between rounded-xl border-2 border-sky-300 bg-white px-3 py-1.5">
                  <span className="font-kai text-[26px] font-bold text-slate-900 leading-none">
                    {pair.leftChar}
                  </span>
                  <span className="h-3 w-3 rounded-full bg-sky-500 shrink-0" aria-hidden="true" />
                </div>

                <div className="border-b border-dashed border-sky-200" aria-hidden="true" />

                <div className="flex items-center justify-between rounded-xl border-2 border-dashed border-teal-400 bg-white px-3 py-1.5">
                  <span className="h-3 w-3 rounded-full bg-teal-600 shrink-0" aria-hidden="true" />
                  <span className="font-kai text-[26px] font-bold text-slate-900 leading-none">
                    {rightChar}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 7) 火眼金睛寻宝（泡泡数一数 + 线索圈一圈）
  if (gameId === 'treasure-hunt') {
    const { treasureHunt } = suite;
    const spotSlice = treasureHunt.spotItems.slice(0, compact ? 2 : 3);
    return (
      <div
        className={`avoid-break rounded-2xl border border-orange-200 bg-[#FFFBF5] ${
          compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
        }`}
        data-testid="print-game-stage-treasure-hunt"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-[#C2410C]">{stagePrefix}</p>
          <span className="text-[11px] text-slate-500">{meta?.printHint}</span>
        </div>

        <div className="grid grid-cols-[1fr_1.15fr] gap-3.5 items-stretch">
          {/* Left: 16-Bubble Counting Box */}
          <div className="rounded-xl border border-orange-200/80 bg-white p-3 flex flex-col justify-between gap-2">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>圈出泡泡里的</span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-orange-300 bg-orange-50 font-kai text-[19px] font-bold text-[#C2410C]">
                {treasureHunt.targetChar}
              </span>
              <span className="text-slate-500 font-normal">({treasureHunt.targetPinyin})</span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {treasureHunt.bubbles.map((b) => (
                <div
                  key={b.id}
                  className={`${
                    compact ? 'h-9 text-[20px]' : 'h-10 text-[22px]'
                  } rounded-full border border-orange-200 bg-orange-50/35 flex items-center justify-center font-kai font-bold text-slate-900`}
                >
                  {b.char}
                </div>
              ))}
            </div>

            <div className="text-xs font-semibold text-slate-700 pt-1 border-t border-orange-100">
              一共找到（　　）个「{treasureHunt.targetChar}」
            </div>
          </div>

          {/* Right: Clue Circle Quiz */}
          <div className="rounded-xl border border-teal-200/80 bg-white p-3 flex flex-col justify-between gap-2">
            <div className="text-xs font-bold text-teal-800">听家长读线索，圈出正确的汉字：</div>
            <div className="space-y-2">
              {spotSlice.map((spot, idx) => (
                <div key={`${spot.targetChar}-${idx}`} className="space-y-1">
                  <div className="text-[11.5px] font-semibold text-slate-700">
                    {idx + 1}. {spot.prompt}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {spot.options.map((opt) => (
                      <div
                        key={opt}
                        className={`${
                          compact ? 'h-9 text-[20px]' : 'h-10 text-[22px]'
                        } rounded-full border-2 border-dashed border-slate-300 bg-slate-50/40 flex items-center justify-center font-kai font-bold text-slate-900`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 8) 句子小火车（词组排排队）
  const trainItems = suite.sentenceTrain.items.slice(0, compact ? 1 : 2);
  return (
    <div
      className={`avoid-break rounded-2xl border border-violet-200 bg-[#FAF8FF] ${
        compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
      }`}
      data-testid="print-game-stage-sentence-train"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[14px] font-bold text-violet-800">{stagePrefix}</p>
        <span className="text-[11px] text-slate-500">{meta?.printHint}</span>
      </div>

      <div className="space-y-3">
        {trainItems.map((item, idx) => (
          <div
            key={item.id}
            className="rounded-xl border border-violet-200/80 bg-white px-4 py-3 space-y-2.5"
          >
            <div className="text-xs font-bold text-violet-700">
              小火车 {idx + 1} · 在每节车厢上面的圆圈里填上 1、2、3
              {item.shuffledChunks.length === 4 ? '、4' : ''}，连成一句通顺的话：
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {item.shuffledChunks.map((car) => (
                <div key={car.id} className="flex flex-col items-center gap-1.5">
                  <span
                    className="h-6 w-6 rounded-full border-2 border-violet-400 bg-white inline-block"
                    aria-label="填顺序编号圆圈"
                  />
                  <div className="rounded-xl border-2 border-violet-300 bg-violet-50/50 px-4 py-2 font-kai text-[22px] font-bold text-slate-900 leading-none">
                    {car.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
