import React, { useEffect, useMemo, useState } from 'react';
import { Check, Printer, RefreshCw, RotateCcw, Sparkles, Star, Volume2 } from 'lucide-react';
import type { BedtimeStory, StoryQuizGameId } from '../types/literacy';
import {
  ALL_STORY_QUIZ_META,
  STORY_QUIZ_META_BY_ID,
  buildStoryQuizSuite,
} from '../utils/storyQuizEngine';
import { speakChinese } from '../services/speechService';
import { makeCharPictographKey, makeIllustrationKey } from '../services/illustrationStore';
import { buildStoryCharFourDimGuide } from '../utils/storyEngine';
import { CharPictographVisual } from './CharPictographVisual';

interface StoryInteractiveQuizPanelProps {
  story: BedtimeStory;
  learnChars: string[];
  customImages: Record<string, string>;
  readingRate: number;
  onOpenPrintStory?: () => void;
}

export const StoryInteractiveQuizPanel: React.FC<StoryInteractiveQuizPanelProps> = ({
  story,
  learnChars,
  customImages,
  readingRate,
  onOpenPrintStory,
}) => {
  const [activeGameId, setActiveGameId] = useState<StoryQuizGameId>('maze');
  const [seedOffset, setSeedOffset] = useState(0);
  const [completedGames, setCompletedGames] = useState<Set<StoryQuizGameId>>(() => new Set());
  const [feedbackMsg, setFeedbackMsg] = useState<{ kind: 'ok' | 'hint'; text: string } | null>(
    null
  );

  // Per-game interactive states
  // 1) match
  const [matchSelectedLeft, setMatchSelectedLeft] = useState<string | null>(null);
  const [matchSolved, setMatchSolved] = useState<Record<string, boolean>>({});
  // 2) blank
  const [blankSelectedSlot, setBlankSelectedSlot] = useState<number>(0);
  const [blankFilled, setBlankFilled] = useState<Record<number, string>>({});
  // 3) maze
  const [mazeVisited, setMazeVisited] = useState<string[]>(['0,0']);
  // 4) detective
  const [detFoundImpostor, setDetFoundImpostor] = useState<Record<string, boolean>>({});
  const [detFixed, setDetFixed] = useState<Record<string, boolean>>({});
  // 5) radical-magic
  const [radActiveIdx, setRadActiveIdx] = useState<number>(0);
  const [radSolved, setRadSolved] = useState<Record<string, boolean>>({});
  // 6) word-train
  const [wtSelectedLeft, setWtSelectedLeft] = useState<string | null>(null);
  const [wtSolved, setWtSolved] = useState<Record<string, boolean>>({});
  // 7) treasure-hunt
  const [thFoundBubbles, setThFoundBubbles] = useState<string[]>([]);
  const [thSpotSolved, setThSpotSolved] = useState<Record<number, string>>({});
  // 8) sentence-train
  const [stOrderByItem, setStOrderByItem] = useState<Record<string, string[]>>({});
  const [stSolved, setStSolved] = useState<Record<string, boolean>>({});

  const suite = useMemo(
    () => buildStoryQuizSuite(story, learnChars, story.reviewChars, seedOffset),
    [story, learnChars, seedOffset]
  );

  const pictographByChar = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const item of suite.corePrintGame.matchLeft) {
      const charImg = customImages[makeCharPictographKey(item.char)];
      const guide = buildStoryCharFourDimGuide(item.char, {
        sentences: story.sentences,
        vocabulary: story.vocabulary,
      });
      const radImg = guide.visual.radicalId
        ? customImages[makeIllustrationKey(guide.visual.radicalId, 'origin')]
        : undefined;
      map.set(item.char, charImg ?? radImg ?? null);
    }
    return map;
  }, [suite.corePrintGame.matchLeft, customImages, story.sentences, story.vocabulary]);

  const resetAllGameStates = () => {
    setFeedbackMsg(null);
    setMatchSelectedLeft(null);
    setMatchSolved({});
    setBlankSelectedSlot(0);
    setBlankFilled({});
    setMazeVisited(['0,0']);
    setDetFoundImpostor({});
    setDetFixed({});
    setRadActiveIdx(0);
    setRadSolved({});
    setWtSelectedLeft(null);
    setWtSolved({});
    setThFoundBubbles([]);
    setThSpotSolved({});
    setStOrderByItem({});
    setStSolved({});
  };

  // Reset when switching story or seedOffset
  useEffect(() => {
    resetAllGameStates();
  }, [story.id, seedOffset]);

  useEffect(() => {
    setSeedOffset(0);
    setCompletedGames(new Set());
  }, [story.id]);

  useEffect(() => {
    setFeedbackMsg(null);
  }, [activeGameId]);

  const markGameCompleted = (id: StoryQuizGameId, celebrationSpeech: string) => {
    setCompletedGames((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setFeedbackMsg({ kind: 'ok', text: `太棒啦！${STORY_QUIZ_META_BY_ID.get(id)?.title} 通关成功！` });
    speakChinese(celebrationSpeech, readingRate);
  };

  const activeMeta = STORY_QUIZ_META_BY_ID.get(activeGameId) ?? ALL_STORY_QUIZ_META[0];
  const isCurrentCompleted = completedGames.has(activeGameId);

  // --- Handlers ---
  const handleMatchPickRight = (rightChar: string) => {
    const leftChar = matchSelectedLeft;
    if (!leftChar) {
      setFeedbackMsg({ kind: 'hint', text: '先点左边的一张图画词卡，再点右边的汉字哦' });
      return;
    }
    if (leftChar === rightChar) {
      const next = { ...matchSolved, [leftChar]: true };
      setMatchSolved(next);
      setMatchSelectedLeft(null);
      const item = suite.corePrintGame.matchLeft.find((m) => m.char === leftChar);
      if (Object.keys(next).length >= suite.corePrintGame.matchLeft.length) {
        markGameCompleted('match', `${item?.word ?? leftChar}，太棒啦，连线全部答对！`);
      } else {
        setFeedbackMsg({ kind: 'ok', text: `配对成功：${item?.word ?? leftChar}` });
        speakChinese(item?.word ?? leftChar, readingRate);
      }
    } else {
      setFeedbackMsg({ kind: 'hint', text: '再仔细看看左边的图画提示，换一个字试试' });
      speakChinese(rightChar, readingRate);
    }
  };

  const handleBlankPickBank = (ch: string) => {
    const blanks = suite.corePrintGame.blanks;
    if (blanks.length === 0) return;
    const slotIdx = blankFilled[blankSelectedSlot]
      ? blanks.findIndex((_, i) => !blankFilled[i])
      : blankSelectedSlot;
    if (slotIdx < 0) return;
    const target = blanks[slotIdx];
    if (ch === target.char) {
      const next = { ...blankFilled, [slotIdx]: ch };
      setBlankFilled(next);
      const nextOpen = blanks.findIndex((_, i) => !next[i]);
      if (nextOpen >= 0) setBlankSelectedSlot(nextOpen);
      const sentence = `${target.before}${ch}${target.after}`;
      if (Object.keys(next).length >= blanks.length) {
        markGameCompleted('blank', `${sentence}，太厉害啦，填空全部通关！`);
      } else {
        setFeedbackMsg({ kind: 'ok', text: `填对啦：${sentence}` });
        speakChinese(sentence, readingRate);
      }
    } else {
      setFeedbackMsg({ kind: 'hint', text: `「${ch}」放到这里不太通顺，再读一读句子吧` });
      speakChinese(ch, readingRate);
    }
  };

  const handleMazeStep = (row: number, col: number) => {
    const cell = suite.maze.cells[row][col];
    const key = `${row},${col}`;
    if (mazeVisited.includes(key)) {
      speakChinese(cell.char, readingRate);
      return;
    }
    const lastKey = mazeVisited[mazeVisited.length - 1];
    const [lastR, lastC] = lastKey.split(',').map(Number);
    const manhattan = Math.abs(row - lastR) + Math.abs(col - lastC);

    if (cell.char !== suite.maze.targetChar) {
      setFeedbackMsg({
        kind: 'hint',
        text: `这是「${cell.char}」，要找「${suite.maze.targetChar}」才能走通迷宫哦！`,
      });
      speakChinese(cell.char, readingRate);
      return;
    }
    if (manhattan !== 1) {
      setFeedbackMsg({
        kind: 'hint',
        text: `点紧挨着当前亮格上下左右的「${suite.maze.targetChar}」往前走一步哦！`,
      });
      return;
    }
    const nextVisited = [...mazeVisited, key];
    setMazeVisited(nextVisited);
    if (cell.isGoal) {
      markGameCompleted(
        'maze',
        `${suite.maze.targetChar}，${suite.maze.targetWord}，恭喜走出汉字迷宫拿到宝箱！`
      );
    } else {
      setFeedbackMsg({
        kind: 'ok',
        text: `前进一格！已走 ${nextVisited.length}/${suite.maze.pathLength} 步`,
      });
      speakChinese(suite.maze.targetChar, readingRate);
    }
  };

  const handleDetectiveTapChar = (itemId: string, charIdx: number) => {
    if (detFixed[itemId] || detFoundImpostor[itemId]) return;
    const item = suite.detective.items.find((it) => it.id === itemId);
    if (!item) return;
    if (charIdx === item.impostorIndex) {
      setDetFoundImpostor((prev) => ({ ...prev, [itemId]: true }));
      setFeedbackMsg({
        kind: 'ok',
        text: `火眼金睛！抓到捣蛋字「${item.impostorChar}」，快选出正确的字换回去吧`,
      });
      speakChinese('抓到捣蛋字啦，选出正确的字换回去吧', readingRate);
    } else {
      const tapped = item.clauseChars[charIdx];
      setFeedbackMsg({
        kind: 'hint',
        text: `「${tapped}」是好字宝宝，再读一读找出奇怪的捣蛋字`,
      });
      speakChinese(tapped, readingRate);
    }
  };

  const handleDetectivePickFix = (itemId: string, pickedChar: string) => {
    const item = suite.detective.items.find((it) => it.id === itemId);
    if (!item || detFixed[itemId]) return;
    if (pickedChar === item.correctChar) {
      const next = { ...detFixed, [itemId]: true };
      setDetFixed(next);
      if (Object.keys(next).length >= suite.detective.items.length) {
        markGameCompleted('detective', `${item.originalClause}，太棒啦，小侦探全部破案！`);
      } else {
        setFeedbackMsg({ kind: 'ok', text: `修好啦：${item.originalClause}` });
        speakChinese(item.originalClause, readingRate);
      }
    } else {
      setFeedbackMsg({ kind: 'hint', text: `换成「${pickedChar}」还不对哦，再试一个` });
      speakChinese(pickedChar, readingRate);
    }
  };

  const handleRadicalPickResult = (pickedChar: string) => {
    const items = suite.radicalMagic.items;
    const activeItem = items[radActiveIdx] ?? items.find((it) => !radSolved[it.resultChar]);
    if (!activeItem) return;
    if (pickedChar === activeItem.resultChar) {
      const next = { ...radSolved, [activeItem.resultChar]: true };
      setRadSolved(next);
      const nextIdx = items.findIndex((it) => !next[it.resultChar]);
      if (nextIdx >= 0) setRadActiveIdx(nextIdx);
      const spoken = `${activeItem.resultChar}，${activeItem.word}`;
      if (Object.keys(next).length >= items.length) {
        markGameCompleted('radical-magic', `${spoken}，汉字变魔术全部成功！`);
      } else {
        setFeedbackMsg({
          kind: 'ok',
          text: `变身成功：${activeItem.leftPart} + ${activeItem.rightPart} = ${activeItem.resultChar}（${activeItem.word}）`,
        });
        speakChinese(spoken, readingRate);
      }
    } else {
      setFeedbackMsg({
        kind: 'hint',
        text: `看看左边是「${activeItem.leftPart}」加「${activeItem.rightPart}」，再找找变出来的字`,
      });
      speakChinese(pickedChar, readingRate);
    }
  };

  const handleWordTrainPickRight = (rightChar: string) => {
    if (!wtSelectedLeft) {
      setFeedbackMsg({ kind: 'hint', text: '先点左边一节火车头，再点右边好朋友车厢哦' });
      return;
    }
    const pair = suite.wordTrain.pairs.find((p) => p.leftChar === wtSelectedLeft);
    if (!pair) return;
    if (pair.rightChar === rightChar) {
      const next = { ...wtSolved, [pair.word]: true };
      setWtSolved(next);
      setWtSelectedLeft(null);
      if (Object.keys(next).length >= suite.wordTrain.pairs.length) {
        markGameCompleted('word-train', `${pair.word}，词语小火车全部连好出发啦！`);
      } else {
        setFeedbackMsg({ kind: 'ok', text: `连好一节车厢：${pair.word}` });
        speakChinese(pair.word, readingRate);
      }
    } else {
      setFeedbackMsg({
        kind: 'hint',
        text: `「${wtSelectedLeft}${rightChar}」不太对哦，换一节车厢试试`,
      });
      speakChinese(rightChar, readingRate);
    }
  };

  const checkTreasureCompletion = (
    nextBubbles: string[],
    nextSpots: Record<number, string>,
    lastSpoken: string
  ) => {
    const bubblesDone = nextBubbles.length >= suite.treasureHunt.expectedCount;
    const spotsDone = Object.keys(nextSpots).length >= suite.treasureHunt.spotItems.length;
    if (bubblesDone && spotsDone) {
      markGameCompleted('treasure-hunt', `${lastSpoken}，火眼金睛寻宝全部通关！`);
      return true;
    }
    return false;
  };

  const handleTreasureBubbleTap = (bubbleId: string, char: string, isTarget: boolean) => {
    if (thFoundBubbles.includes(bubbleId)) return;
    if (isTarget) {
      const next = [...thFoundBubbles, bubbleId];
      setThFoundBubbles(next);
      const doneAll = checkTreasureCompletion(next, thSpotSolved, suite.treasureHunt.targetWord);
      if (!doneAll) {
        const remaining = suite.treasureHunt.expectedCount - next.length;
        setFeedbackMsg({
          kind: 'ok',
          text:
            remaining > 0
              ? `找到第 ${next.length} 个「${char}」，还差 ${remaining} 个！`
              : `泡泡框里的 ${suite.treasureHunt.expectedCount} 个「${char}」全部找齐啦！`,
        });
        speakChinese(char, readingRate);
      }
    } else {
      setFeedbackMsg({
        kind: 'hint',
        text: `这是「${char}」，我们要找的是「${suite.treasureHunt.targetChar}」哦`,
      });
      speakChinese(char, readingRate);
    }
  };

  const handleTreasureSpotPick = (spotIdx: number, chosen: string) => {
    const item = suite.treasureHunt.spotItems[spotIdx];
    if (!item || thSpotSolved[spotIdx]) return;
    if (chosen === item.targetChar) {
      const next = { ...thSpotSolved, [spotIdx]: chosen };
      setThSpotSolved(next);
      const doneAll = checkTreasureCompletion(thFoundBubbles, next, chosen);
      if (!doneAll) {
        setFeedbackMsg({ kind: 'ok', text: `圈对啦：${chosen}` });
        speakChinese(chosen, readingRate);
      }
    } else {
      setFeedbackMsg({ kind: 'hint', text: `这是「${chosen}」，再看看提示或点小喇叭听一听` });
      speakChinese(chosen, readingRate);
    }
  };

  const handleSentenceTrainTapCar = (itemId: string, carId: string) => {
    if (stSolved[itemId]) return;
    const item = suite.sentenceTrain.items.find((it) => it.id === itemId);
    if (!item) return;
    const current = stOrderByItem[itemId] ?? [];
    if (current.includes(carId)) {
      setStOrderByItem((prev) => ({
        ...prev,
        [itemId]: current.filter((id) => id !== carId),
      }));
      return;
    }
    const nextOrder = [...current, carId];
    setStOrderByItem((prev) => ({ ...prev, [itemId]: nextOrder }));
    const car = item.shuffledChunks.find((c) => c.id === carId);
    if (car) speakChinese(car.text, readingRate);

    if (nextOrder.length === item.shuffledChunks.length) {
      const builtText = nextOrder
        .map((id) => item.shuffledChunks.find((c) => c.id === id)?.text ?? '')
        .join('');
      if (builtText === item.originalClause) {
        const nextSolved = { ...stSolved, [itemId]: true };
        setStSolved(nextSolved);
        if (Object.keys(nextSolved).length >= suite.sentenceTrain.items.length) {
          markGameCompleted('sentence-train', `${item.originalClause}，句子小火车排得真整齐！`);
        } else {
          setFeedbackMsg({ kind: 'ok', text: `排对啦：${item.originalClause}` });
          speakChinese(item.originalClause, readingRate);
        }
      } else {
        setFeedbackMsg({
          kind: 'hint',
          text: `「${builtText}」顺序有点乱，点一下车厢可以撤回重排哦`,
        });
      }
    }
  };

  return (
    <section
      className="no-print scroll-mt-28 pt-5 border-t border-slate-100 space-y-4"
      data-testid="story-interactive-quiz-panel"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">绘本趣味闯关小游戏</h3>
            <span className="text-xs font-semibold text-teal-700 tabular-nums">
              已通关 {completedGames.size} / {ALL_STORY_QUIZ_META.length} 关
            </span>
          </div>
          <p className="text-xs text-slate-500">
            纯规则自动出题 · 紧扣《{story.title}》本篇生字与故事原句，点一点就能玩
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSeedOffset((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>换一组题</span>
          </button>
          <button
            type="button"
            onClick={resetAllGameStates}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重做本组</span>
          </button>
          {onOpenPrintStory && (
            <button
              type="button"
              onClick={onOpenPrintStory}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#157A6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F5E55] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>去打印这些题</span>
            </button>
          )}
        </div>
      </div>

      {/* 8-Game Segmented Selector Bar */}
      <div
        role="tablist"
        aria-label="选择绘本趣味识字小游戏"
        className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-100/90"
      >
        {ALL_STORY_QUIZ_META.map((meta) => {
          const active = activeGameId === meta.id;
          const done = completedGames.has(meta.id);
          return (
            <button
              key={meta.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveGameId(meta.id)}
              data-testid={`quiz-tab-${meta.id}`}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#157A6E] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <span>{meta.shortTitle}</span>
              {done && <Check className="h-3.5 w-3.5 text-emerald-600" aria-label="已通关" />}
            </button>
          );
        })}
      </div>

      {/* Active Game Stage */}
      <div
        className="rounded-2xl border border-slate-200 bg-[#FAFBF9] p-4 sm:p-5 space-y-4"
        data-testid={`quiz-stage-${activeGameId}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span>{activeMeta.title}</span>
              {isCurrentCompleted && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  已通关
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">{activeMeta.subtitle}</p>
          </div>
          <span className="text-xs text-slate-500">{activeMeta.badgeText}</span>
        </div>

        {/* Feedback Banner */}
        {feedbackMsg && (
          <div
            role="status"
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold flex items-center gap-2 ${
              feedbackMsg.kind === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            {feedbackMsg.kind === 'ok' ? (
              <Sparkles className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            ) : (
              <span aria-hidden="true">💡</span>
            )}
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        {/* GAME 1: 看图连一连 */}
        {activeGameId === 'match' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">1. 点左边图画词卡</div>
              {suite.corePrintGame.matchLeft.map((item) => {
                const solved = Boolean(matchSolved[item.char]);
                const selected = matchSelectedLeft === item.char;
                const pictoUrl = pictographByChar.get(item.char) ?? null;
                return (
                  <button
                    key={item.char}
                    type="button"
                    disabled={solved}
                    onClick={() => {
                      setMatchSelectedLeft(item.char);
                      speakChinese(item.word, readingRate);
                    }}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                      solved
                        ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900'
                        : selected
                          ? 'border-[#157A6E] bg-teal-50/80 ring-2 ring-teal-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-12 w-12 shrink-0 rounded-lg border border-slate-100 bg-white overflow-hidden">
                        <CharPictographVisual
                          char={item.char}
                          radicalId={item.radicalId}
                          customImageUrl={pictoUrl}
                          alt="识字提示图"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-kai text-xl font-bold text-slate-900">
                          {solved ? item.word : item.maskedWord}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{item.clueText}</div>
                      </div>
                    </div>
                    {solved && <Check className="h-4 w-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">2. 再点右边对应的汉字</div>
              <div className="grid grid-cols-2 gap-2.5">
                {suite.corePrintGame.matchRightChars.map((ch) => {
                  const solved = Boolean(matchSolved[ch]);
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={solved}
                      onClick={() => handleMatchPickRight(ch)}
                      className={`h-20 rounded-xl border-2 font-kai text-4xl font-bold flex items-center justify-center transition-colors cursor-pointer ${
                        solved
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-dashed border-teal-400 bg-white text-slate-900 hover:bg-teal-50/60'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* GAME 2: 故事选字填空 */}
        {activeGameId === 'blank' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-teal-200 bg-white px-3.5 py-2.5">
              <span className="text-xs font-bold text-teal-800 mr-1">点选字宝箱：</span>
              {suite.corePrintGame.blankBank.map((ch) => {
                const usedCount = Object.values(blankFilled).filter((v) => v === ch).length;
                const totalNeeded = suite.corePrintGame.blanks.filter((b) => b.char === ch).length;
                const exhausted = totalNeeded > 0 && usedCount >= totalNeeded;
                return (
                  <button
                    key={ch}
                    type="button"
                    disabled={exhausted}
                    onClick={() => handleBlankPickBank(ch)}
                    className={`h-12 w-12 rounded-xl border font-kai text-2xl font-bold transition-colors cursor-pointer ${
                      exhausted
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-600 opacity-60'
                        : 'border-teal-300 bg-teal-50/60 text-slate-900 hover:bg-teal-100'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>

            <ol className="space-y-2.5">
              {suite.corePrintGame.blanks.map((blank, idx) => {
                const filled = blankFilled[idx];
                const isSelected = blankSelectedSlot === idx && !filled;
                return (
                  <li key={`${blank.char}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setBlankSelectedSlot(idx);
                        speakChinese(blank.fullSentence, readingRate);
                      }}
                      className={`w-full rounded-xl border px-4 py-3 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        filled
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : isSelected
                            ? 'border-[#157A6E] bg-white ring-2 ring-teal-500/20'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-kai text-xl sm:text-2xl text-slate-900 leading-relaxed">
                        <span className="font-sans text-xs font-bold text-teal-700 mr-2">
                          {idx + 1}.
                        </span>
                        {blank.before}
                        <span
                          className={`inline-flex items-center justify-center w-10 h-10 mx-1 rounded-lg border-2 align-middle font-kai text-2xl font-bold ${
                            filled
                              ? 'border-emerald-400 bg-emerald-100 text-emerald-800'
                              : isSelected
                                ? 'border-[#C2410C] bg-orange-50 text-[#C2410C]'
                                : 'border-dashed border-slate-300 bg-slate-50 text-slate-400'
                          }`}
                        >
                          {filled ?? '?'}
                        </span>
                        {blank.after}
                      </span>
                      <Volume2 className="h-4 w-4 text-slate-400 shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* GAME 3: 汉字走迷宫 */}
        {activeGameId === 'maze' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-600">通关口令：只走</span>
                <button
                  type="button"
                  onClick={() =>
                    speakChinese(`${suite.maze.targetChar}，${suite.maze.targetWord}`, readingRate)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 cursor-pointer"
                >
                  <span className="font-kai text-2xl font-bold text-[#C2410C] leading-none">
                    {suite.maze.targetChar}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {suite.maze.targetPinyin} · {suite.maze.targetWord}
                  </span>
                  <Volume2 className="h-3.5 w-3.5 text-orange-600" />
                </button>
              </div>
              <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                已走 {mazeVisited.length} / {suite.maze.pathLength} 步
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 max-w-[460px] mx-auto">
              {suite.maze.cells.flat().map((cell) => {
                const key = `${cell.row},${cell.col}`;
                const visited = mazeVisited.includes(key);
                const isCurrent = mazeVisited[mazeVisited.length - 1] === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleMazeStep(cell.row, cell.col)}
                    data-testid={`maze-cell-${cell.row}-${cell.col}`}
                    data-is-path={cell.isPath ? 'true' : 'false'}
                    aria-label={`迷宫第${cell.row + 1}行第${cell.col + 1}列 ${cell.char}${
                      cell.isStart ? ' 起点' : cell.isGoal ? ' 宝箱终点' : ''
                    }`}
                    className={`relative h-16 sm:h-[68px] rounded-xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                      visited
                        ? cell.isGoal
                          ? 'border-amber-500 bg-amber-100 text-amber-950 shadow-xs'
                          : isCurrent
                            ? 'border-emerald-600 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-500/30'
                            : 'border-emerald-400 bg-emerald-50 text-emerald-900'
                        : cell.isGoal
                          ? 'border-dashed border-amber-400 bg-amber-50/60 text-slate-900 hover:bg-amber-50'
                          : 'border-slate-200 bg-white text-slate-900 hover:border-teal-300 hover:bg-teal-50/40'
                    }`}
                  >
                    {cell.isStart && (
                      <span className="absolute top-1 left-1.5 text-[10px] font-bold text-emerald-700 leading-none">
                        出发
                      </span>
                    )}
                    {cell.isGoal && (
                      <span className="absolute top-1 right-1.5 text-[10px] font-bold text-amber-700 leading-none">
                        宝箱
                      </span>
                    )}
                    <span className="font-kai text-2xl sm:text-3xl font-bold leading-none">
                      {cell.char}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* GAME 4: 故事找茬小侦探 */}
        {activeGameId === 'detective' && (
          <div className="space-y-3">
            {suite.detective.items.map((item, idx) => {
              const found = Boolean(detFoundImpostor[item.id]);
              const fixed = Boolean(detFixed[item.id]);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    fixed ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-bold text-rose-700">
                      第 {idx + 1} 句 ·{' '}
                      {fixed
                        ? '已破案 ✓'
                        : found
                          ? `已抓到捣蛋字「${item.impostorChar}」，请选正确的字：`
                          : '点一点句子里混进来的「捣蛋字」'}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakChinese(item.originalClause, readingRate)}
                      className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>听原句提示</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.clauseChars.map((ch, cIdx) => {
                      const isImp = cIdx === item.impostorIndex;
                      const displayChar = fixed && isImp ? item.correctChar : ch;
                      return (
                        <button
                          key={`${item.id}-${cIdx}`}
                          type="button"
                          onClick={() => handleDetectiveTapChar(item.id, cIdx)}
                          data-testid={`detective-char-${idx}-${cIdx}`}
                          data-is-impostor={isImp ? 'true' : 'false'}
                          className={`relative h-11 min-w-[44px] px-1.5 rounded-lg font-kai text-2xl font-bold cursor-pointer ${
                            fixed && isImp
                              ? 'border-2 border-emerald-500 bg-emerald-100 text-emerald-900'
                              : found && isImp
                                ? 'border-2 border-rose-500 bg-rose-100 text-rose-800 line-through'
                                : 'border border-slate-200 bg-slate-50/70 text-slate-900 hover:border-rose-300 hover:bg-rose-50/60 transition-colors'
                          }`}
                        >
                          {displayChar}
                          {found && !fixed && isImp && (
                            <span
                              aria-hidden="true"
                              className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-rose-600 text-white font-sans text-[10px] font-bold flex items-center justify-center leading-none"
                            >
                              ×
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {found && !fixed && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-slate-600">换成哪个字？</span>
                      {item.choices.map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          onClick={() => handleDetectivePickFix(item.id, choice)}
                          data-testid={`detective-fix-${idx}-${choice}`}
                          className="h-11 w-11 rounded-lg border border-teal-300 bg-teal-50/70 font-kai text-2xl font-bold text-slate-900 hover:bg-teal-100 transition-colors cursor-pointer"
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* GAME 5: 汉字变魔术 */}
        {activeGameId === 'radical-magic' && (
          <div className="grid grid-cols-1 md:grid-cols-[1.3fr_0.9fr] gap-4 items-start">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">1. 看偏旁加部件（点选要拼的题）</div>
              {suite.radicalMagic.items.map((item, idx) => {
                const solved = Boolean(radSolved[item.resultChar]);
                const active = radActiveIdx === idx && !solved;
                return (
                  <button
                    key={item.resultChar}
                    type="button"
                    onClick={() => {
                      if (!solved) setRadActiveIdx(idx);
                      else speakChinese(`${item.resultChar}，${item.word}`, readingRate);
                    }}
                    className={`w-full rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      solved
                        ? 'border-emerald-300 bg-emerald-50/60'
                        : active
                          ? 'border-indigo-400 bg-indigo-50/60 ring-2 ring-indigo-400/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-11 min-w-[44px] px-2 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 font-kai text-2xl font-bold text-[#C62828]">
                        {item.leftPart}
                      </span>
                      <span className="text-base font-bold text-slate-400">+</span>
                      <span className="inline-flex h-11 min-w-[44px] px-2 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 font-kai text-2xl font-bold text-sky-900">
                        {item.rightPart}
                      </span>
                      <span className="text-base font-bold text-slate-400">=</span>
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border-2 font-kai text-2xl font-bold ${
                          solved
                            ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                            : 'border-dashed border-indigo-300 bg-white text-indigo-400'
                        }`}
                      >
                        {solved ? item.resultChar : '?'}
                      </span>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      {solved ? (
                        <span className="font-semibold text-emerald-700">{item.word}</span>
                      ) : (
                        <span>{item.radicalMeaning || item.radicalName || '合体新字'}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">2. 点选变出来的新汉字</div>
              <div className="grid grid-cols-2 gap-2.5">
                {suite.radicalMagic.shuffledResults.map((ch) => {
                  const solved = Boolean(radSolved[ch]);
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={solved}
                      onClick={() => handleRadicalPickResult(ch)}
                      data-testid={`radical-magic-opt-${ch}`}
                      className={`h-20 rounded-xl border-2 font-kai text-4xl font-bold flex items-center justify-center transition-colors cursor-pointer ${
                        solved
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-600 opacity-65'
                          : 'border-indigo-300 bg-white text-slate-900 hover:bg-indigo-50'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* GAME 6: 词语小火车 */}
        {activeGameId === 'word-train' && (
          <div className="grid grid-cols-2 gap-4 max-w-[540px] mx-auto">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">1. 点左边火车头</div>
              {suite.wordTrain.pairs.map((pair) => {
                const solved = Boolean(wtSolved[pair.word]);
                const selected = wtSelectedLeft === pair.leftChar;
                return (
                  <button
                    key={pair.word}
                    type="button"
                    disabled={solved}
                    onClick={() => {
                      setWtSelectedLeft(pair.leftChar);
                      speakChinese(pair.leftChar, readingRate);
                    }}
                    className={`w-full h-14 rounded-xl border-2 px-3 flex items-center justify-between transition-colors cursor-pointer ${
                      solved
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : selected
                          ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-500/20'
                          : 'border-slate-200 bg-white hover:border-sky-300'
                    }`}
                  >
                    <span className="font-kai text-3xl font-bold text-slate-900">
                      {pair.leftChar}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {solved ? `→ ${pair.word} ✓` : '点选配对 →'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-500">2. 点右边好朋友车厢</div>
              {suite.wordTrain.shuffledRightChars.map((ch) => {
                const matchedPair = suite.wordTrain.pairs.find((p) => p.rightChar === ch);
                const solved = Boolean(matchedPair && wtSolved[matchedPair.word]);
                return (
                  <button
                    key={ch}
                    type="button"
                    disabled={solved}
                    onClick={() => handleWordTrainPickRight(ch)}
                    className={`w-full h-14 rounded-xl border-2 px-3 flex items-center justify-center font-kai text-3xl font-bold transition-colors cursor-pointer ${
                      solved
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 opacity-70'
                        : 'border-dashed border-sky-400 bg-white text-slate-900 hover:bg-sky-50'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* GAME 7: 火眼金睛寻宝 */}
        {activeGameId === 'treasure-hunt' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Part A: Bubble Counting */}
            <div className="rounded-xl border border-orange-200 bg-white p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-orange-800">
                    第一关 · 找出所有「
                    <strong className="font-kai text-lg text-[#C2410C]">
                      {suite.treasureHunt.targetChar}
                    </strong>
                    」
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakChinese(
                        `${suite.treasureHunt.targetChar}，${suite.treasureHunt.targetWord}`,
                        readingRate
                      )
                    }
                    aria-label="听目标字读音"
                    className="p-1 rounded-md text-orange-700 hover:bg-orange-50 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="text-xs font-bold text-teal-700 tabular-nums">
                  {thFoundBubbles.length} / {suite.treasureHunt.expectedCount} 个
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {suite.treasureHunt.bubbles.map((b) => {
                  const found = thFoundBubbles.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleTreasureBubbleTap(b.id, b.char, b.isTarget)}
                      className={`h-12 rounded-full border-2 font-kai text-2xl font-bold transition-colors cursor-pointer ${
                        found
                          ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                          : 'border-orange-200 bg-orange-50/40 text-slate-900 hover:bg-orange-100/70'
                      }`}
                    >
                      {b.char}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Part B: Clue / Audio Spot Quiz */}
            <div className="rounded-xl border border-teal-200 bg-white p-3.5 space-y-3">
              <div className="text-xs font-bold text-teal-800">第二关 · 听线索圈出正确生字</div>
              <div className="space-y-2.5">
                {suite.treasureHunt.spotItems.map((spot, sIdx) => {
                  const solvedChar = thSpotSolved[sIdx];
                  return (
                    <div
                      key={`${spot.targetChar}-${sIdx}`}
                      className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-700">
                          {sIdx + 1}. {spot.prompt}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakChinese(spot.targetChar, readingRate)}
                          className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline cursor-pointer shrink-0"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>听读音</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {spot.options.map((opt) => {
                          const isDoneOpt = solvedChar === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={Boolean(solvedChar)}
                              onClick={() => handleTreasureSpotPick(sIdx, opt)}
                              className={`h-11 rounded-lg border font-kai text-2xl font-bold transition-colors cursor-pointer ${
                                isDoneOpt
                                  ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                                  : 'border-slate-200 bg-white text-slate-900 hover:border-teal-400'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* GAME 8: 句子小火车 */}
        {activeGameId === 'sentence-train' && (
          <div className="space-y-4">
            {suite.sentenceTrain.items.map((item, idx) => {
              const selectedIds = stOrderByItem[item.id] ?? [];
              const solved = Boolean(stSolved[item.id]);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 space-y-3 ${
                    solved ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-violet-800">
                      小火车 {idx + 1} · 按顺序点下面车厢，拼回绘本句子
                      {solved ? ' ✓' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakChinese(item.originalClause, readingRate)}
                      className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>听完整句子</span>
                    </button>
                  </div>

                  {/* Track slots */}
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-violet-200 bg-violet-50/40 p-2.5 min-h-[56px]">
                    {item.orderedChunks.map((_, slotIdx) => {
                      const chosenId = selectedIds[slotIdx];
                      const chosenCar = chosenId
                        ? item.shuffledChunks.find((c) => c.id === chosenId)
                        : null;
                      return (
                        <button
                          key={slotIdx}
                          type="button"
                          disabled={!chosenCar || solved}
                          onClick={() => chosenId && handleSentenceTrainTapCar(item.id, chosenId)}
                          className={`min-w-[64px] h-11 px-3 rounded-lg border-2 flex items-center justify-center gap-1.5 font-kai text-xl font-bold transition-colors ${
                            chosenCar
                              ? solved
                                ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                                : 'border-violet-400 bg-white text-slate-900 cursor-pointer hover:bg-rose-50'
                              : 'border-dashed border-violet-300 bg-white/70 text-violet-400 text-xs font-sans'
                          }`}
                        >
                          {chosenCar ? chosenCar.text : `第 ${slotIdx + 1} 节`}
                        </button>
                      );
                    })}
                  </div>

                  {/* Shuffled train cars */}
                  <div className="flex flex-wrap items-center gap-2">
                    {item.shuffledChunks.map((car) => {
                      const pickedIdx = selectedIds.indexOf(car.id);
                      const isPicked = pickedIdx >= 0;
                      return (
                        <button
                          key={car.id}
                          type="button"
                          disabled={solved}
                          onClick={() => handleSentenceTrainTapCar(item.id, car.id)}
                          data-testid={`sentence-car-${idx}-${car.correctOrder}`}
                          className={`h-11 px-4 rounded-xl border-2 font-kai text-xl font-bold transition-colors cursor-pointer ${
                            isPicked
                              ? 'border-slate-200 bg-slate-100 text-slate-400'
                              : 'border-violet-300 bg-violet-50/60 text-slate-900 hover:bg-violet-100'
                          }`}
                        >
                          {car.text}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
