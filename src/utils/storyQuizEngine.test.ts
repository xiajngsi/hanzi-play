import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import type { BedtimeStory } from '../types/literacy';
import {
  ALL_STORY_QUIZ_META,
  buildStoryQuizSuite,
  resolveStoryPrintGames,
  segmentClauseIntoChunks,
  selectSmartPrintGames,
  splitGamesAcrossPrintPages,
} from './storyQuizEngine';
import { MAX_STORY_LEARN_CHARS, getOrderedStoryUnknownChars } from './storyEngine';

test('ALL_STORY_QUIZ_META contains all 8 rule-based story literacy games', () => {
  const ids = ALL_STORY_QUIZ_META.map((m) => m.id);
  assert.deepEqual(ids, [
    'match',
    'blank',
    'maze',
    'detective',
    'radical-magic',
    'word-train',
    'treasure-hunt',
    'sentence-train',
  ]);
});

test('buildStoryQuizSuite produces deterministic, valid, solvable games across ALL curated stories', () => {
  for (const story of CURATED_BEDTIME_STORIES) {
    const learnChars = getOrderedStoryUnknownChars(
      story.sentences,
      new Set(),
      story.targetChars,
      MAX_STORY_LEARN_CHARS
    ).chars;

    const suiteA = buildStoryQuizSuite(story, learnChars, story.reviewChars, 0);
    const suiteB = buildStoryQuizSuite(story, learnChars, story.reviewChars, 0);
    assert.deepEqual(suiteA, suiteB, `Suite must be deterministic for "${story.title}"`);

    // 1. Maze: 4x5 grid, unique 4-neighbor path from (0,0) to (3,4) with zero non-path target chars
    const { maze } = suiteA;
    assert.equal(maze.rows, 4);
    assert.equal(maze.cols, 5);
    assert.equal(maze.cells.length, 4);
    assert.equal(maze.cells[0][0].isStart, true);
    assert.equal(maze.cells[0][0].isPath, true);
    assert.equal(maze.cells[3][4].isGoal, true);
    assert.equal(maze.cells[3][4].isPath, true);

    const pathCells: Array<{ row: number; col: number; stepIndex: number }> = [];
    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        const cell = maze.cells[r][c];
        if (cell.isPath) {
          assert.equal(cell.char, maze.targetChar, `Path cell must hold targetChar in "${story.title}"`);
          pathCells.push({ row: r, col: c, stepIndex: cell.stepIndex });
        } else {
          assert.notEqual(
            cell.char,
            maze.targetChar,
            `Non-path cell must NOT hold targetChar in "${story.title}"`
          );
        }
      }
    }
    pathCells.sort((a, b) => a.stepIndex - b.stepIndex);
    assert.equal(pathCells.length, maze.pathLength);
    for (let i = 1; i < pathCells.length; i++) {
      const dist =
        Math.abs(pathCells[i].row - pathCells[i - 1].row) +
        Math.abs(pathCells[i].col - pathCells[i - 1].col);
      assert.equal(dist, 1, `Adjacent path cells must be 4-connected in "${story.title}"`);
    }

    // 2. Detective: impostor != correctChar, choices contain correctChar without duplicates
    const { detective } = suiteA;
    assert.ok(detective.items.length >= 2, `Detective should have >= 2 items in "${story.title}"`);
    for (const item of detective.items) {
      assert.notEqual(item.impostorChar, item.correctChar);
      assert.equal(item.clauseChars[item.impostorIndex], item.impostorChar);
      assert.ok(item.choices.includes(item.correctChar));
      assert.equal(new Set(item.choices).size, item.choices.length);
      assert.ok(detective.wordBank.includes(item.correctChar));
    }

    // 3. Radical Magic: real 2-part decompositions + deranged result column
    const { radicalMagic } = suiteA;
    assert.ok(radicalMagic.items.length >= 3, `Radical Magic should have >= 3 items in "${story.title}"`);
    assert.equal(radicalMagic.shuffledResults.length, radicalMagic.items.length);
    assert.deepEqual(
      [...radicalMagic.shuffledResults].sort(),
      [...radicalMagic.items.map((i) => i.resultChar)].sort()
    );
    for (const item of radicalMagic.items) {
      assert.ok(item.leftPart.length >= 1 && item.rightPart.length >= 1);
      assert.notEqual(item.leftPart, item.resultChar);
      assert.notEqual(item.rightPart, item.resultChar);
    }

    // 4. Word Train: 2-char words, unique left and right chars (1-to-1 bijection), deranged right
    const { wordTrain } = suiteA;
    assert.ok(wordTrain.pairs.length >= 3, `Word Train should have >= 3 pairs in "${story.title}"`);
    assert.equal(new Set(wordTrain.pairs.map((p) => p.leftChar)).size, wordTrain.pairs.length);
    assert.equal(new Set(wordTrain.pairs.map((p) => p.rightChar)).size, wordTrain.pairs.length);
    assert.deepEqual(
      [...wordTrain.shuffledRightChars].sort(),
      [...wordTrain.pairs.map((p) => p.rightChar)].sort()
    );
    if (wordTrain.pairs.length >= 2) {
      assert.ok(
        wordTrain.pairs.some((p, i) => p.rightChar !== wordTrain.shuffledRightChars[i]),
        'Word Train right chars must be shuffled'
      );
    }

    // 5. Treasure Hunt: 16 bubbles, exact target count matches expectedCount, spot items valid
    const { treasureHunt } = suiteA;
    assert.equal(treasureHunt.bubbles.length, 16);
    const actualCount = treasureHunt.bubbles.filter((b) => b.char === treasureHunt.targetChar).length;
    assert.equal(actualCount, treasureHunt.expectedCount);
    assert.ok(treasureHunt.expectedCount >= 4 && treasureHunt.expectedCount <= 6);
    assert.ok(treasureHunt.spotItems.length >= 2);

    // 6. Sentence Train: 1-2 items, chunks reassemble cleanly to exact originalClause, shuffled != identity
    const { sentenceTrain } = suiteA;
    assert.ok(sentenceTrain.items.length >= 1, `Sentence Train should have >= 1 item in "${story.title}"`);
    for (const item of sentenceTrain.items) {
      assert.ok(item.orderedChunks.length >= 3 && item.orderedChunks.length <= 4);
      assert.equal(item.orderedChunks.join(''), item.originalClause);
      const isIdentity = item.shuffledChunks.every((c, idx) => c.correctOrder === idx + 1);
      assert.equal(isIdentity, false, `Sentence train chunks must be shuffled for "${story.title}"`);
    }
  }
});

test('seedOffset rotates maze targets and generates distinct quiz variations', () => {
  const story = CURATED_BEDTIME_STORIES[0];
  const learnChars = story.targetChars;
  const v0 = buildStoryQuizSuite(story, learnChars, [], 0);
  const v1 = buildStoryQuizSuite(story, learnChars, [], 1);

  assert.notEqual(v0.maze.targetChar, v1.maze.targetChar);
});

test('segmentClauseIntoChunks keeps natural Chinese words intact and returns 3-4 chunks', () => {
  const chunks = segmentClauseIntoChunks('小海盗开魔法船出海', new Set(['海盗', '魔法', '出海']));
  assert.ok(chunks.length >= 3 && chunks.length <= 4);
  assert.equal(chunks.join(''), '小海盗开魔法船出海');
  assert.ok(
    chunks.some((c) => c.includes('海盗')),
    `Expected 海盗 not to be split across chunks, got: ${JSON.stringify(chunks)}`
  );
  assert.ok(
    chunks.some((c) => c.includes('魔法')),
    `Expected 魔法 not to be split across chunks, got: ${JSON.stringify(chunks)}`
  );
});

test('resolveStoryPrintGames and splitGamesAcrossPrintPages handle smart, all, and custom modes cleanly', () => {
  const story = CURATED_BEDTIME_STORIES[0];

  const smart = resolveStoryPrintGames(story, 'smart', undefined, 0);
  assert.equal(smart.length, 2);
  const smartSplit = splitGamesAcrossPrintPages(smart, 2);
  assert.equal(smartSplit.primaryPageGames.length, 2);
  assert.equal(smartSplit.extraGamePages.length, 0);

  const all = resolveStoryPrintGames(story, 'all', undefined, 0);
  assert.equal(all.length, 8);
  const allSplit = splitGamesAcrossPrintPages(all, 2);
  assert.equal(allSplit.primaryPageGames.length, 2);
  assert.equal(allSplit.extraGamePages.length, 3);
  assert.deepEqual(
    allSplit.extraGamePages.map((p) => p.length),
    [2, 2, 2]
  );

  const custom = resolveStoryPrintGames(story, 'custom', ['maze', 'detective', 'sentence-train'], 0);
  assert.deepEqual(custom, ['maze', 'detective', 'sentence-train']);
  const customSplit = splitGamesAcrossPrintPages(custom, 2);
  assert.deepEqual(customSplit.primaryPageGames, ['maze', 'detective']);
  assert.deepEqual(customSplit.extraGamePages, [['sentence-train']]);

  // Smart pairs rotate across seed offsets
  const smartNext = selectSmartPrintGames(story, 1, 2);
  assert.notDeepEqual(smart, smartNext);
});

test('buildStoryQuizSuite handles minimal 1-sentence, 1-char edge-case stories without crashing', () => {
  const miniStory: BedtimeStory = {
    id: 'mini-edge',
    createdAt: '2026-01-01',
    source: 'ai',
    title: '小星星',
    theme: 'bedtime-stars',
    targetChars: ['星'],
    knownSupportCount: 4,
    sentences: [
      {
        text: '天上有大星星。',
        tokens: [
          { char: '天', pinyin: 'tiān', isTarget: false, isPunctuation: false },
          { char: '上', pinyin: 'shàng', isTarget: false, isPunctuation: false },
          { char: '有', pinyin: 'yǒu', isTarget: false, isPunctuation: false },
          { char: '大', pinyin: 'dà', isTarget: false, isPunctuation: false },
          { char: '星', pinyin: 'xīng', isTarget: true, isPunctuation: false },
          { char: '星', pinyin: 'xīng', isTarget: true, isPunctuation: false },
          { char: '。', pinyin: '', isTarget: false, isPunctuation: true },
        ],
      },
    ],
    vocabulary: [{ char: '星', pinyin: 'xīng', word: '星星', note: '夜空闪亮的星星' }],
    parentQuestions: ['你看到过几颗星星？'],
    illustrationPrompt: 'starry sky',
    completedChecks: { fingerRead: false, spottedChars: false, retold: false },
  };

  const suite = buildStoryQuizSuite(miniStory, ['星'], [], 0);
  assert.equal(suite.maze.targetChar, '星');
  assert.ok(suite.detective.items.length >= 1);
  assert.ok(suite.radicalMagic.items.length >= 3);
  assert.ok(suite.wordTrain.pairs.length >= 3);
  assert.equal(suite.treasureHunt.bubbles.length, 16);
  assert.ok(suite.sentenceTrain.items.length >= 1);
});
