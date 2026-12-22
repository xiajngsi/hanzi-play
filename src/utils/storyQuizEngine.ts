import type { BedtimeStory, StoryQuizGameId, StoryPrintGameMode } from '../types/literacy';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { RADICAL_BY_ID } from '../data/radicals80';
import { WORD_BUILDER_FAMILIES } from '../data/wordBuilderFamilies';
import {
  MAX_STORY_LEARN_CHARS,
  buildStoryCharFourDimGuide,
  buildStoryPrintGame,
  type StoryPrintGameData,
} from './storyEngine';

export interface StoryQuizGameMeta {
  id: StoryQuizGameId;
  title: string;
  shortTitle: string;
  subtitle: string;
  printHint: string;
  badgeText: string;
  accent: 'amber' | 'teal' | 'emerald' | 'rose' | 'indigo' | 'sky' | 'orange' | 'violet';
}

export const ALL_STORY_QUIZ_META: StoryQuizGameMeta[] = [
  {
    id: 'match',
    title: '看图连一连',
    shortTitle: '看图连线',
    subtitle: '把形象画和对应的汉字宝宝连起来',
    printHint: '用铅笔连线，把左边图词和右边汉字配对',
    badgeText: '图字配对',
    accent: 'amber',
  },
  {
    id: 'blank',
    title: '故事选字填空',
    shortTitle: '选字填空',
    subtitle: '从宝箱选出正确的字，送回故事原句里',
    printHint: '从上方选字宝箱挑出正确的字填进田字格',
    badgeText: '语境运用',
    accent: 'teal',
  },
  {
    id: 'maze',
    title: '汉字走迷宫',
    shortTitle: '汉字迷宫',
    subtitle: '沿着目标生字一路点亮，帮小探险家拿到宝箱',
    printHint: '用彩笔把藏着目标生字的格子涂色连成一条路',
    badgeText: '涂色闯关',
    accent: 'emerald',
  },
  {
    id: 'detective',
    title: '故事找茬小侦探',
    shortTitle: '故事找茬',
    subtitle: '找出混进绘本句子里的「捣蛋字」并改回正确汉字',
    printHint: '圈出每句里的捣蛋字，把正确的字写进田字格',
    badgeText: '火眼挑错',
    accent: 'rose',
  },
  {
    id: 'radical-magic',
    title: '汉字变魔术',
    shortTitle: '偏旁拼字',
    subtitle: '把偏旁和部件积木合体，变出今天的新汉字',
    printHint: '看左边偏旁加部件，连线找到变出来的正确新字',
    badgeText: '偏旁造字',
    accent: 'indigo',
  },
  {
    id: 'word-train',
    title: '词语小火车',
    shortTitle: '组词火车',
    subtitle: '把能组成好朋友词语的两节车厢连在一起',
    printHint: '把左右两列能组成双字词语的好朋友连起来',
    badgeText: '双字组词',
    accent: 'sky',
  },
  {
    id: 'treasure-hunt',
    title: '火眼金睛寻宝',
    shortTitle: '寻宝数数',
    subtitle: '在泡泡箱里数一数藏着几个生字，再听线索圈出正确字',
    printHint: '先圈出泡泡框里的目标字并写总数，再按线索圈字',
    badgeText: '辨形听音',
    accent: 'orange',
  },
  {
    id: 'sentence-train',
    title: '句子小火车',
    shortTitle: '句子排序',
    subtitle: '把打乱的词组车厢按顺序标号，拼回通顺的故事句子',
    printHint: '在每节车厢圆圈里标上 1、2、3… 排成通顺句子',
    badgeText: '语感排序',
    accent: 'violet',
  },
];

export const STORY_QUIZ_META_BY_ID = new Map<StoryQuizGameId, StoryQuizGameMeta>(
  ALL_STORY_QUIZ_META.map((m) => [m.id, m])
);

export interface MazeCell {
  row: number;
  col: number;
  char: string;
  isPath: boolean;
  isStart: boolean;
  isGoal: boolean;
  stepIndex: number; // -1 if not on path, 0..N-1 along path
}

export interface StoryMazeGameData {
  targetChar: string;
  targetPinyin: string;
  targetWord: string;
  rows: number;
  cols: number;
  cells: MazeCell[][];
  pathLength: number;
}

export interface StoryDetectiveItem {
  id: string;
  correctChar: string;
  correctPinyin: string;
  impostorChar: string;
  clauseChars: string[];
  impostorIndex: number;
  originalClause: string;
  choices: string[];
}

export interface StoryDetectiveGameData {
  items: StoryDetectiveItem[];
  wordBank: string[];
}

export interface StoryRadicalMagicItem {
  resultChar: string;
  resultPinyin: string;
  word: string;
  leftPart: string;
  rightPart: string;
  radicalSymbol?: string;
  radicalName?: string;
  radicalMeaning?: string;
}

export interface StoryRadicalMagicGameData {
  items: StoryRadicalMagicItem[];
  shuffledResults: string[];
}

export interface StoryWordTrainPair {
  word: string;
  leftChar: string;
  rightChar: string;
  targetChar: string;
  targetPinyin: string;
}

export interface StoryWordTrainGameData {
  pairs: StoryWordTrainPair[];
  shuffledRightChars: string[];
}

export interface StoryTreasureHuntGameData {
  targetChar: string;
  targetPinyin: string;
  targetWord: string;
  bubbles: Array<{ id: string; char: string; isTarget: boolean }>;
  expectedCount: number;
  spotItems: StoryPrintGameData['spotItems'];
}

export interface StorySentenceTrainItem {
  id: string;
  originalClause: string;
  orderedChunks: string[];
  shuffledChunks: Array<{ id: string; text: string; correctOrder: number }>;
}

export interface StorySentenceTrainGameData {
  items: StorySentenceTrainItem[];
}

export interface StoryQuizSuite {
  storyId: string;
  seedOffset: number;
  baseChars: string[];
  corePrintGame: StoryPrintGameData;
  maze: StoryMazeGameData;
  detective: StoryDetectiveGameData;
  radicalMagic: StoryRadicalMagicGameData;
  wordTrain: StoryWordTrainGameData;
  treasureHunt: StoryTreasureHuntGameData;
  sentenceTrain: StorySentenceTrainGameData;
}

const DAILY_CHAR_BY_CHAR = new Map(DAILY_800_CHARACTERS.map((c) => [c.char, c]));

// Lookup real two-character words from catalog for smart clause chunking & word-train
const KNOWN_TWO_CHAR_WORDS = new Set<string>();
const WORDS_BY_CHAR = new Map<string, string[]>();

for (const item of DAILY_800_CHARACTERS) {
  const w = (item.word || '').trim();
  if (w.length === 2 && /^[\u4e00-\u9fff]{2}$/.test(w)) {
    KNOWN_TWO_CHAR_WORDS.add(w);
    for (const ch of w) {
      const list = WORDS_BY_CHAR.get(ch) ?? [];
      if (!list.includes(w)) list.push(w);
      WORDS_BY_CHAR.set(ch, list);
    }
  }
}

for (const fam of WORD_BUILDER_FAMILIES) {
  for (const combo of fam.combinations) {
    const w = (combo.word || '').trim();
    if (w.length === 2 && /^[\u4e00-\u9fff]{2}$/.test(w)) {
      KNOWN_TWO_CHAR_WORDS.add(w);
      for (const ch of w) {
        const list = WORDS_BY_CHAR.get(ch) ?? [];
        if (!list.includes(w)) list.push(w);
        WORDS_BY_CHAR.set(ch, list);
      }
    }
  }
}

// Fast lookup for formula decomposition from WordBuilderFamilies as well
const WORD_BUILDER_FORMULA_BY_CHAR = new Map<
  string,
  { leftPart: string; rightPart: string; radicalSymbol: string; radicalMeaning: string; word: string; pinyin: string }
>();
for (const fam of WORD_BUILDER_FAMILIES) {
  for (const combo of fam.combinations) {
    if (!WORD_BUILDER_FORMULA_BY_CHAR.has(combo.resultChar)) {
      WORD_BUILDER_FORMULA_BY_CHAR.set(combo.resultChar, {
        leftPart: combo.radicalSymbol,
        rightPart: fam.stem,
        radicalSymbol: combo.radicalSymbol,
        radicalMeaning: combo.radicalMeaning,
        word: combo.word,
        pinyin: combo.pinyin,
      });
    }
  }
}

const FALLBACK_DISTRACTOR_POOL = [
  '日', '月', '水', '火', '山', '木', '口', '手', '人', '天',
  '大', '小', '云', '风', '花', '鸟', '鱼', '门', '星', '光',
];

function seedHash(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function makeRng(seed: string): () => number {
  let state = seedHash(seed) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function seededShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  const rand = makeRng(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function seededDerange<T>(items: T[], seed: string): T[] {
  if (items.length <= 1) return [...items];
  const shuffled = seededShuffle(items, seed);
  for (let i = 0; i < shuffled.length; i++) {
    if (shuffled[i] === items[i]) {
      const swapIdx = (i + 1) % shuffled.length;
      const tmp = shuffled[i];
      shuffled[i] = shuffled[swapIdx];
      shuffled[swapIdx] = tmp;
    }
  }
  return shuffled;
}

function extractStoryUniqueChars(story: BedtimeStory): string[] {
  return Array.from(
    new Set(
      story.sentences
        .flatMap((s) => s.tokens)
        .filter((t) => !t.isPunctuation && t.char && /^[\u4e00-\u9fff]$/.test(t.char))
        .map((t) => t.char)
    )
  );
}

function splitStoryClauses(story: BedtimeStory): string[] {
  const clauses: string[] = [];
  for (const s of story.sentences) {
    const parts = s.text
      .split(/[，。！？；：、]/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 4);
    if (parts.length > 0) {
      clauses.push(...parts);
    } else if (s.text.trim().length >= 4) {
      clauses.push(s.text.replace(/[，。！？；：、]+$/g, '').trim());
    }
  }
  return clauses;
}

/**
 * Parses a formula like "氵 + 青 = 清" or "日+青=晴" into two clean building blocks.
 */
function parseTwoPartFormula(formula: string, expectedChar: string): [string, string] | null {
  if (!formula) return null;
  const cleaned = formula.trim();
  const match = cleaned.match(/^([^\s+＋→]+)\s*[+＋]\s*([^\s=＝→]+)\s*[=＝]\s*(.+)$/);
  if (!match) return null;
  const left = match[1].trim();
  const right = match[2].trim();
  const result = match[3].trim();
  if (!left || !right || left.length > 2 || right.length > 2) return null;
  if (result !== expectedChar && !result.startsWith(expectedChar)) return null;
  if (left === expectedChar || right === expectedChar) return null;
  return [left, right];
}

/**
 * 1) 汉字走迷宫 (4x5 grid with a guaranteed unique 4-neighbor path from (0,0) to (3,4))
 */
export function buildMazeGame(
  story: BedtimeStory,
  baseChars: string[],
  storyUniqueChars: string[],
  seedOffset = 0
): StoryMazeGameData {
  const rows = 4;
  const cols = 5;
  const targetIdx = baseChars.length > 0 ? Math.abs(seedOffset) % baseChars.length : 0;
  const targetChar = baseChars[targetIdx] ?? story.targetChars[0] ?? storyUniqueChars[0] ?? '日';
  const guide = buildStoryCharFourDimGuide(targetChar, {
    isTarget: true,
    sentences: story.sentences,
    vocabulary: story.vocabulary,
  });

  // Curated set of crisp, 100% loop-free winding paths from (0,0) to (3,4) on a 4x5 grid.
  // Every path has zero unintended 4-neighbor shortcuts (chordless induced path!).
  const PATH_TEMPLATES: Array<Array<[number, number]>> = [
    [
      [0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3], [3, 4],
    ],
    [
      [0, 0], [1, 0], [1, 1], [1, 2], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4],
    ],
    [
      [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 3], [3, 4],
    ],
    [
      [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4],
    ],
    [
      [0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 4], [3, 4],
    ],
    [
      [0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [2, 3], [2, 4], [3, 4],
    ],
  ];

  const pathSeed = seedHash(`${story.id}:maze:${seedOffset}:${targetChar}`);
  const chosenPath = PATH_TEMPLATES[pathSeed % PATH_TEMPLATES.length];
  const pathStepMap = new Map<string, number>();
  chosenPath.forEach(([r, c], idx) => pathStepMap.set(`${r},${c}`, idx));

  const distractorPool = Array.from(
    new Set([
      ...baseChars.filter((c) => c !== targetChar),
      ...storyUniqueChars.filter((c) => c !== targetChar),
      ...FALLBACK_DISTRACTOR_POOL.filter((c) => c !== targetChar),
    ])
  );
  const shuffledDistractors = seededShuffle(
    distractorPool,
    `${story.id}:maze-dist:${seedOffset}`
  );

  let dCursor = 0;
  const cells: MazeCell[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowArr: MazeCell[] = [];
    for (let c = 0; c < cols; c++) {
      const stepIndex = pathStepMap.get(`${r},${c}`) ?? -1;
      const isPath = stepIndex >= 0;
      const char = isPath
        ? targetChar
        : shuffledDistractors[dCursor++ % shuffledDistractors.length] ?? '木';
      rowArr.push({
        row: r,
        col: c,
        char,
        isPath,
        isStart: r === 0 && c === 0,
        isGoal: r === rows - 1 && c === cols - 1,
        stepIndex,
      });
    }
    cells.push(rowArr);
  }

  return {
    targetChar,
    targetPinyin: guide.pinyin.pinyin || '',
    targetWord: guide.meaning.word || targetChar,
    rows,
    cols,
    cells,
    pathLength: chosenPath.length,
  };
}

/**
 * 2) 故事找茬小侦探 (Swap 1 target char inside a story clause with a playful imposter char)
 */
export function buildDetectiveGame(
  story: BedtimeStory,
  baseChars: string[],
  storyUniqueChars: string[],
  seedOffset = 0
): StoryDetectiveGameData {
  const clauses = splitStoryClauses(story);
  const orderedChars =
    seedOffset > 0
      ? seededShuffle(baseChars, `${story.id}:det-chars:${seedOffset}`)
      : [...baseChars];

  const items: StoryDetectiveItem[] = [];
  const usedClauseIdx = new Set<number>();
  const usedCorrectChars = new Set<string>();

  const distractorCandidates = Array.from(
    new Set([
      ...FALLBACK_DISTRACTOR_POOL,
      ...storyUniqueChars,
    ])
  );

  const pickImpostor = (correctChar: string, clause: string, idx: number): string => {
    const pool = seededShuffle(
      distractorCandidates.filter((c) => c !== correctChar && !clause.includes(c)),
      `${story.id}:det-imp:${seedOffset}:${idx}:${correctChar}`
    );
    if (pool.length > 0) return pool[0];
    const fallback = distractorCandidates.find((c) => c !== correctChar);
    return fallback ?? (correctChar === '木' ? '水' : '木');
  };

  for (const ch of orderedChars) {
    if (items.length >= 3) break;
    // Prefer medium-length clauses (5..14 chars) where ch occurs exactly once for maximum clarity
    let clauseIdx = clauses.findIndex(
      (c, i) => !usedClauseIdx.has(i) && c.length >= 4 && c.length <= 14 && c.split(ch).length === 2
    );
    if (clauseIdx < 0) {
      clauseIdx = clauses.findIndex((c, i) => !usedClauseIdx.has(i) && c.includes(ch));
    }
    if (clauseIdx < 0) continue;

    const clause = clauses[clauseIdx];
    const clauseChars = Array.from(clause);
    const pos = clauseChars.indexOf(ch);
    if (pos < 0) continue;

    const impostorChar = pickImpostor(ch, clause, items.length);
    const mutatedChars = [...clauseChars];
    mutatedChars[pos] = impostorChar;

    const guide = buildStoryCharFourDimGuide(ch, {
      isTarget: true,
      sentences: story.sentences,
      vocabulary: story.vocabulary,
    });

    const choiceDistractors = Array.from(
      new Set([
        ...baseChars.filter((c) => c !== ch && c !== impostorChar),
        ...storyUniqueChars.filter((c) => c !== ch && c !== impostorChar),
        ...FALLBACK_DISTRACTOR_POOL.filter((c) => c !== ch && c !== impostorChar),
      ])
    ).slice(0, 3);

    const choices = seededShuffle(
      [ch, ...choiceDistractors],
      `${story.id}:det-choices:${seedOffset}:${items.length}:${ch}`
    );

    usedClauseIdx.add(clauseIdx);
    usedCorrectChars.add(ch);

    items.push({
      id: `det-${items.length}-${ch}`,
      correctChar: ch,
      correctPinyin: guide.pinyin.pinyin || '',
      impostorChar,
      clauseChars: mutatedChars,
      impostorIndex: pos,
      originalClause: clause,
      choices,
    });
  }

  // Fallback if story had very few clauses
  if (items.length === 0 && clauses.length > 0) {
    const clause = clauses[0];
    const chars = Array.from(clause);
    const ch = chars.find((c) => /^[\u4e00-\u9fff]$/.test(c)) ?? '日';
    const pos = Math.max(0, chars.indexOf(ch));
    const impostorChar = pickImpostor(ch, clause, 0);
    const mutated = [...chars];
    mutated[pos] = impostorChar;
    const guide = buildStoryCharFourDimGuide(ch, { sentences: story.sentences, vocabulary: story.vocabulary });
    items.push({
      id: `det-0-${ch}`,
      correctChar: ch,
      correctPinyin: guide.pinyin.pinyin || '',
      impostorChar,
      clauseChars: mutated,
      impostorIndex: pos,
      originalClause: clause,
      choices: seededShuffle([ch, '日', '月', '山'].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4), `${story.id}:det-fb`),
    });
    usedCorrectChars.add(ch);
  }

  const extraBank = baseChars.filter((c) => !usedCorrectChars.has(c)).slice(0, 1);
  const wordBank = seededShuffle(
    [...items.map((it) => it.correctChar), ...extraBank],
    `${story.id}:det-bank:${seedOffset}`
  );

  return { items, wordBank };
}

/**
 * 3) 汉字变魔术 (Radical + Component -> Compound Target Character)
 */
export function buildRadicalMagicGame(
  story: BedtimeStory,
  baseChars: string[],
  storyUniqueChars: string[],
  seedOffset = 0
): StoryRadicalMagicGameData {
  const items: StoryRadicalMagicItem[] = [];
  const seenChars = new Set<string>();

  const tryAddChar = (ch: string) => {
    if (seenChars.has(ch) || items.length >= 4) return;
    const wb = WORD_BUILDER_FORMULA_BY_CHAR.get(ch);
    const cat = DAILY_CHAR_BY_CHAR.get(ch);
    const rad = cat ? RADICAL_BY_ID.get(cat.radicalId) : undefined;
    const vocabHit = story.vocabulary.find((v) => v.char === ch);

    if (wb) {
      seenChars.add(ch);
      items.push({
        resultChar: ch,
        resultPinyin: vocabHit?.pinyin || cat?.pinyin || wb.pinyin,
        word: vocabHit?.word || cat?.word || wb.word,
        leftPart: wb.leftPart,
        rightPart: wb.rightPart,
        radicalSymbol: wb.radicalSymbol,
        radicalName: rad?.name,
        radicalMeaning: wb.radicalMeaning,
      });
      return;
    }

    if (cat?.formula) {
      const parts = parseTwoPartFormula(cat.formula, ch);
      if (parts) {
        seenChars.add(ch);
        items.push({
          resultChar: ch,
          resultPinyin: vocabHit?.pinyin || cat.pinyin,
          word: vocabHit?.word || cat.word,
          leftPart: parts[0],
          rightPart: parts[1],
          radicalSymbol: rad?.symbol ?? cat.radicalSymbol,
          radicalName: rad?.name,
          radicalMeaning: rad?.meaningTag,
        });
      }
    }
  };

  // Priority 1: Story's core target/learn characters
  const orderedBase =
    seedOffset > 0
      ? seededShuffle(baseChars, `${story.id}:rad-base:${seedOffset}`)
      : baseChars;
  for (const ch of orderedBase) tryAddChar(ch);

  // Priority 2: Other compound characters that appear in the story
  const orderedStoryChars =
    seedOffset > 0
      ? seededShuffle(storyUniqueChars, `${story.id}:rad-story:${seedOffset}`)
      : storyUniqueChars;
  for (const ch of orderedStoryChars) tryAddChar(ch);

  // Priority 3: Sibling characters from radicals appearing in this story (guarantee >= 3 blocks)
  if (items.length < 3) {
    const storyRadicalIds = new Set<number>();
    for (const ch of [...baseChars, ...storyUniqueChars]) {
      const cat = DAILY_CHAR_BY_CHAR.get(ch);
      if (cat?.radicalId) storyRadicalIds.add(cat.radicalId);
    }
    for (const item of DAILY_800_CHARACTERS) {
      if (items.length >= 3) break;
      if (storyRadicalIds.has(item.radicalId)) {
        tryAddChar(item.char);
      }
    }
  }

  // Ultimate fallback from WordBuilderFamilies (guaranteed rich)
  if (items.length < 3) {
    for (const fam of WORD_BUILDER_FAMILIES) {
      for (const combo of fam.combinations) {
        if (items.length >= 3) break;
        tryAddChar(combo.resultChar);
      }
    }
  }

  const shuffledResults = seededDerange(
    items.map((it) => it.resultChar),
    `${story.id}:rad-results:${seedOffset}`
  );

  return { items, shuffledResults };
}

/**
 * 4) 词语小火车 (Authentic 2-character word coupling with 1-to-1 bijection)
 */
export function buildWordTrainGame(
  story: BedtimeStory,
  baseChars: string[],
  storyUniqueChars: string[],
  seedOffset = 0
): StoryWordTrainGameData {
  const fullText = story.sentences.map((s) => s.text).join('');
  const candidates: Array<{ word: string; targetChar: string; priority: number }> = [];
  const seenWords = new Set<string>();

  const pushCandidate = (word: string, targetChar: string, priority: number) => {
    const clean = (word || '').trim();
    if (clean.length !== 2 || !/^[\u4e00-\u9fff]{2}$/.test(clean)) return;
    if (clean[0] === clean[1]) return; // avoid AA reduplication so matching is clearer
    if (seenWords.has(clean)) return;
    seenWords.add(clean);
    candidates.push({ word: clean, targetChar, priority });
  };

  // Source A: Story vocabulary 2-char words
  for (const v of story.vocabulary) {
    pushCandidate(v.word, v.char, fullText.includes(v.word) ? 1 : 2);
  }

  // Source B: 2-char catalog words that actually appear in the story containing target chars
  for (const ch of baseChars) {
    const catalogWord = DAILY_CHAR_BY_CHAR.get(ch)?.word;
    if (catalogWord) {
      pushCandidate(catalogWord, ch, fullText.includes(catalogWord) ? 1 : 3);
    }
    const extraWords = WORDS_BY_CHAR.get(ch) ?? [];
    for (const w of extraWords) {
      if (fullText.includes(w)) {
        pushCandidate(w, ch, 2);
      }
    }
  }

  // Source C: Other 2-char catalog words appearing in the story
  for (let i = 0; i < fullText.length - 1; i++) {
    const pair = fullText.slice(i, i + 2);
    if (KNOWN_TWO_CHAR_WORDS.has(pair)) {
      pushCandidate(pair, pair[0], 4);
    }
  }

  // Source D: Catalog words for remaining storyUniqueChars
  for (const ch of storyUniqueChars) {
    const catalogWord = DAILY_CHAR_BY_CHAR.get(ch)?.word;
    if (catalogWord) pushCandidate(catalogWord, ch, 5);
  }

  // Sort by priority, with deterministic tie-breaking influenced by seedOffset
  const shuffledWithinTier = seededShuffle(candidates, `${story.id}:wt:${seedOffset}`).sort(
    (a, b) => a.priority - b.priority
  );

  // Pick up to 4 pairs ensuring unique leftChar AND unique rightChar (clean 1-to-1 matching!)
  const pairs: StoryWordTrainPair[] = [];
  const usedLeft = new Set<string>();
  const usedRight = new Set<string>();

  for (const cand of shuffledWithinTier) {
    if (pairs.length >= 4) break;
    const leftChar = cand.word[0];
    const rightChar = cand.word[1];
    if (usedLeft.has(leftChar) || usedRight.has(rightChar)) continue;
    // Also ensure no unintended cross-pair is a super common known word if avoidable
    const guide = buildStoryCharFourDimGuide(cand.targetChar, {
      sentences: story.sentences,
      vocabulary: story.vocabulary,
    });
    usedLeft.add(leftChar);
    usedRight.add(rightChar);
    pairs.push({
      word: cand.word,
      leftChar,
      rightChar,
      targetChar: cand.targetChar,
      targetPinyin: guide.pinyin.pinyin || '',
    });
  }

  // Fallback words if story is ultra-short
  const fallbackWords = ['大海', '星空', '太阳', '白云'];
  for (const fw of fallbackWords) {
    if (pairs.length >= 3) break;
    if (usedLeft.has(fw[0]) || usedRight.has(fw[1])) continue;
    usedLeft.add(fw[0]);
    usedRight.add(fw[1]);
    pairs.push({
      word: fw,
      leftChar: fw[0],
      rightChar: fw[1],
      targetChar: fw[0],
      targetPinyin: DAILY_CHAR_BY_CHAR.get(fw[0])?.pinyin || '',
    });
  }

  const shuffledRightChars = seededDerange(
    pairs.map((p) => p.rightChar),
    `${story.id}:wt-right:${seedOffset}`
  );

  return { pairs, shuffledRightChars };
}

/**
 * 5) 火眼金睛 · 寻宝数一数 & 听音线索圈字
 */
export function buildTreasureHuntGame(
  story: BedtimeStory,
  baseChars: string[],
  storyUniqueChars: string[],
  corePrintGame: StoryPrintGameData,
  seedOffset = 0
): StoryTreasureHuntGameData {
  // Pick a different target char from maze when possible
  const idx =
    baseChars.length > 1 ? (Math.abs(seedOffset) + 1) % baseChars.length : 0;
  const targetChar = baseChars[idx] ?? story.targetChars[0] ?? storyUniqueChars[0] ?? '水';
  const guide = buildStoryCharFourDimGuide(targetChar, {
    isTarget: true,
    sentences: story.sentences,
    vocabulary: story.vocabulary,
  });

  const totalBubbles = 16; // 4x4 or 2x8 bubble grid
  const rand = makeRng(`${story.id}:th-count:${seedOffset}:${targetChar}`);
  const expectedCount = 4 + Math.floor(rand() * 3); // 4, 5, or 6 hidden target chars

  const distractorPool = Array.from(
    new Set([
      ...baseChars.filter((c) => c !== targetChar),
      ...storyUniqueChars.filter((c) => c !== targetChar),
      ...FALLBACK_DISTRACTOR_POOL.filter((c) => c !== targetChar),
    ])
  );
  const shuffledDistractors = seededShuffle(
    distractorPool,
    `${story.id}:th-dist:${seedOffset}`
  );

  const rawBubbles: Array<{ char: string; isTarget: boolean }> = [];
  for (let i = 0; i < expectedCount; i++) {
    rawBubbles.push({ char: targetChar, isTarget: true });
  }
  for (let i = expectedCount; i < totalBubbles; i++) {
    const ch = shuffledDistractors[(i - expectedCount) % shuffledDistractors.length] ?? '山';
    rawBubbles.push({ char: ch, isTarget: false });
  }

  const shuffledBubbles = seededShuffle(
    rawBubbles,
    `${story.id}:th-grid:${seedOffset}:${targetChar}`
  ).map((b, i) => ({
    id: `bubble-${i}`,
    char: b.char,
    isTarget: b.isTarget,
  }));

  return {
    targetChar,
    targetPinyin: guide.pinyin.pinyin || '',
    targetWord: guide.meaning.word || targetChar,
    bubbles: shuffledBubbles,
    expectedCount,
    spotItems: corePrintGame.spotItems,
  };
}

/**
 * Segments a short Chinese clause into 3 or 4 natural kid-friendly chunks without splitting
 * real Chinese words (uses native ICU Intl.Segmenter when available, with dictionary fallback).
 */
export function segmentClauseIntoChunks(
  clause: string,
  extraKnownWords: Set<string>
): string[] {
  const cleanText = clause.replace(/[，。！？；：、\s]/g, '');
  const chars = Array.from(cleanText);
  const len = chars.length;
  if (len <= 3) return chars;

  // Step 1: Lexical word segmentation (prefer native ICU zh-CN word segmenter)
  let atoms: string[] = [];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
    atoms = Array.from(segmenter.segment(cleanText))
      .map((seg) => seg.segment.trim())
      .filter(Boolean);
  }

  if (atoms.length === 0) {
    let i = 0;
    while (i < len) {
      if (i + 1 < len) {
        const two = chars[i] + chars[i + 1];
        if (extraKnownWords.has(two) || KNOWN_TWO_CHAR_WORDS.has(two)) {
          atoms.push(two);
          i += 2;
          continue;
        }
      }
      atoms.push(chars[i]);
      i += 1;
    }
  }

  // Step 2: Merge adjacent shortest atoms smoothly until we have 3..4 balanced chunks
  const targetChunkCount = len >= 9 ? 4 : 3;
  const chunks = [...atoms];
  while (chunks.length > targetChunkCount) {
    let bestIdx = 0;
    let bestLen = Infinity;
    for (let k = 0; k < chunks.length - 1; k++) {
      const combined = chunks[k].length + chunks[k + 1].length;
      if (combined < bestLen) {
        bestLen = combined;
        bestIdx = k;
      }
    }
    chunks.splice(bestIdx, 2, chunks[bestIdx] + chunks[bestIdx + 1]);
  }

  // If fewer than 3 chunks (e.g., 2 long words), split the longest chunk cleanly
  while (chunks.length < 3 && chunks.some((c) => c.length >= 2)) {
    let longestIdx = 0;
    for (let k = 1; k < chunks.length; k++) {
      if (chunks[k].length > chunks[longestIdx].length) longestIdx = k;
    }
    const target = chunks[longestIdx];
    const mid = Math.ceil(target.length / 2);
    chunks.splice(longestIdx, 1, target.slice(0, mid), target.slice(mid));
  }

  return chunks;
}

/**
 * 6) 句子小火车 (Shuffle 3-4 meaningful chunks of 1-2 story clauses for ordering)
 */
export function buildSentenceTrainGame(
  story: BedtimeStory,
  seedOffset = 0
): StorySentenceTrainGameData {
  const storyKnownWords = new Set<string>();
  for (const v of story.vocabulary) {
    if (v.word && v.word.length === 2) storyKnownWords.add(v.word);
  }

  const allClauses = splitStoryClauses(story).filter((c) => c.length >= 5 && c.length <= 14);
  const pool =
    allClauses.length > 0
      ? allClauses
      : story.sentences
          .map((s) => s.text.replace(/[，。！？；：、]+$/g, '').trim())
          .filter((c) => c.length >= 4);

  const orderedPool =
    seedOffset > 0 ? seededShuffle(pool, `${story.id}:st-pool:${seedOffset}`) : pool;

  const chosenClauses = orderedPool.slice(0, 2);
  const items: StorySentenceTrainItem[] = chosenClauses.map((clause, idx) => {
    const orderedChunks = segmentClauseIntoChunks(clause, storyKnownWords);
    const indexed = orderedChunks.map((text, orderIdx) => ({
      id: `car-${idx}-${orderIdx}`,
      text,
      correctOrder: orderIdx + 1,
    }));

    let shuffled = seededShuffle(indexed, `${story.id}:st-cars:${seedOffset}:${idx}`);
    // Guarantee the shuffled sequence is NOT identical to original order
    const isIdentity = shuffled.every((item, i) => item.correctOrder === i + 1);
    if (isIdentity && shuffled.length >= 2) {
      shuffled = [...shuffled.slice(1), shuffled[0]];
    }

    return {
      id: `train-${idx}`,
      originalClause: clause,
      orderedChunks,
      shuffledChunks: shuffled,
    };
  });

  return { items };
}

/**
 * Builds the complete deterministic 8-game suite (2 existing + 6 new rule-based games)
 * for any bedtime story. Zero AI calls, 100% deterministic for a given (story, learnChars, seedOffset).
 */
export function buildStoryQuizSuite(
  story: BedtimeStory,
  learnChars: string[],
  reviewChars: string[] = story.reviewChars ?? [],
  seedOffset = 0
): StoryQuizSuite {
  const corePrintGame = buildStoryPrintGame(story, learnChars, reviewChars);
  const baseChars = Array.from(
    new Set((learnChars.length > 0 ? learnChars : story.targetChars).filter(Boolean))
  ).slice(0, MAX_STORY_LEARN_CHARS);
  const storyUniqueChars = extractStoryUniqueChars(story);

  return {
    storyId: story.id,
    seedOffset,
    baseChars,
    corePrintGame,
    maze: buildMazeGame(story, baseChars, storyUniqueChars, seedOffset),
    detective: buildDetectiveGame(story, baseChars, storyUniqueChars, seedOffset),
    radicalMagic: buildRadicalMagicGame(story, baseChars, storyUniqueChars, seedOffset),
    wordTrain: buildWordTrainGame(story, baseChars, storyUniqueChars, seedOffset),
    treasureHunt: buildTreasureHuntGame(
      story,
      baseChars,
      storyUniqueChars,
      corePrintGame,
      seedOffset
    ),
    sentenceTrain: buildSentenceTrainGame(story, seedOffset),
  };
}

/**
 * Smartly picks 2 varied, engaging games for a single compact A4 page based on the story ID & seedOffset,
 * rotating across all 8 game types so every story feels fresh and exciting!
 */
export function selectSmartPrintGames(
  story: BedtimeStory,
  seedOffset = 0,
  count: 2 | 3 = 2
): StoryQuizGameId[] {
  // Curated balanced pairings: always pairs a visual/hands-on game with a sentence/word game
  const PAIRS: Array<[StoryQuizGameId, StoryQuizGameId, StoryQuizGameId]> = [
    ['match', 'maze', 'detective'],
    ['radical-magic', 'blank', 'sentence-train'],
    ['word-train', 'detective', 'treasure-hunt'],
    ['maze', 'sentence-train', 'radical-magic'],
    ['treasure-hunt', 'word-train', 'blank'],
    ['match', 'radical-magic', 'maze'],
  ];
  const idx = (seedHash(story.id) + Math.abs(seedOffset)) % PAIRS.length;
  return PAIRS[idx].slice(0, count);
}

/**
 * Resolves the active list of printable game IDs based on print mode ('smart' | 'all' | 'custom').
 */
export function resolveStoryPrintGames(
  story: BedtimeStory,
  mode: StoryPrintGameMode = 'smart',
  selectedGames?: StoryQuizGameId[],
  seedOffset = 0
): StoryQuizGameId[] {
  if (mode === 'all') {
    return ALL_STORY_QUIZ_META.map((m) => m.id);
  }
  if (mode === 'custom' && selectedGames && selectedGames.length > 0) {
    const valid = selectedGames.filter((id) => STORY_QUIZ_META_BY_ID.has(id));
    if (valid.length > 0) return valid;
  }
  return selectSmartPrintGames(story, seedOffset, 2);
}

/**
 * Splits a list of print games into A4 worksheet pages:
 * - The first `firstPageSlots` (usually 2) ride on the existing story game page
 * - Every remaining pair of 2 games gets its own dedicated spacious A4 bonus worksheet page
 */
export function splitGamesAcrossPrintPages(
  gameIds: StoryQuizGameId[],
  firstPageSlots = 2
): {
  primaryPageGames: StoryQuizGameId[];
  extraGamePages: StoryQuizGameId[][];
} {
  const safeFirst = Math.max(1, firstPageSlots);
  const primaryPageGames = gameIds.slice(0, safeFirst);
  const rest = gameIds.slice(safeFirst);
  const extraGamePages: StoryQuizGameId[][] = [];
  for (let i = 0; i < rest.length; i += 2) {
    extraGamePages.push(rest.slice(i, i + 2));
  }
  return { primaryPageGames, extraGamePages };
}
