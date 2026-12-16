import type {
  BedtimeStory,
  CharacterItem,
  StoryChecklist,
  StorySentence,
  StoryTheme,
  StoryToken,
  StoryVocabularyItem,
} from '../types/literacy';
import { DAILY_CHAR_BY_CHAR } from '../data/characters300';
import { RADICAL_BY_ID } from '../data/radicals80';
import {
  getCharacterMethodProfile,
  getWordFamilyRadicalForChar,
} from './characterMethodEngine';

export const BASIC_GLUE_CHARS = new Set(
  Array.from(
    '我你他她们的了是在有和也都不就这那一个只条朵把小大上下中里外前后左右来去说看听走跑飞笑哭好真很太要能会给把让从到对向为得着过吧吗呢呀啊'
  )
);

const PUNCTUATION_REGEX = /^[，。！？、：；“”‘’《》（）…—,.!?;:"'()\-·\s]$/;

export interface TargetPickResult {
  targets: CharacterItem[];
  mode: 'unknown' | 'review';
  unknownTotal: number;
  batchCount: number;
}

/**
 * Deterministically picks 5-6 today's target characters from the unknown pool
 * (characters not yet in recognizedChars). Falls back gracefully to review mode
 * when the child already recognizes every character in the catalog.
 */
export function pickTodayTargetCharacters(
  catalog: CharacterItem[],
  recognizedChars: Set<string>,
  batchIndex = 0,
  count = 5
): TargetPickResult {
  const safeCount = Math.max(3, Math.min(8, count));
  const unknownPool = catalog.filter((item) => !recognizedChars.has(item.char));
  const mode: 'unknown' | 'review' = unknownPool.length > 0 ? 'unknown' : 'review';
  const sourcePool = unknownPool.length > 0 ? unknownPool : catalog;

  if (sourcePool.length === 0) {
    return { targets: [], mode, unknownTotal: 0, batchCount: 0 };
  }

  const batchCount = Math.max(1, Math.ceil(sourcePool.length / safeCount));
  const normalizedBatch = ((batchIndex % batchCount) + batchCount) % batchCount;
  const startIdx = (normalizedBatch * safeCount) % sourcePool.length;

  const picked: CharacterItem[] = [];
  const seen = new Set<string>();
  const takeTotal = Math.min(safeCount, sourcePool.length);

  for (let i = 0; i < sourcePool.length && picked.length < takeTotal; i++) {
    const candidate = sourcePool[(startIdx + i) % sourcePool.length];
    if (!seen.has(candidate.char)) {
      seen.add(candidate.char);
      picked.push(candidate);
    }
  }

  return {
    targets: picked,
    mode,
    unknownTotal: unknownPool.length,
    batchCount,
  };
}

/**
 * Selects up to `limit` already-recognized characters to pass to the AI story
 * generator so sentences stay within the child's i+1 comprehensible input zone.
 */
export function pickKnownSupportVocabulary(
  catalog: CharacterItem[],
  recognizedChars: Set<string>,
  limit = 50
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const item of catalog) {
    if (recognizedChars.has(item.char) && !seen.has(item.char)) {
      seen.add(item.char);
      result.push(item.char);
      if (result.length >= limit) return result;
    }
  }

  for (const ch of recognizedChars) {
    if (!seen.has(ch)) {
      seen.add(ch);
      result.push(ch);
      if (result.length >= limit) break;
    }
  }

  return result;
}

export interface RawAiStoryPayload {
  title?: unknown;
  sentences?: unknown;
  vocabulary?: unknown;
  parentQuestions?: unknown;
  illustrationPrompt?: unknown;
}

/**
 * Normalizes and validates raw structured JSON from Gemini into a clean BedtimeStory.
 * Re-computes `isTarget` and `isPunctuation` deterministically so highlighting is always accurate.
 */
export function normalizeAiStoryResponse(
  raw: RawAiStoryPayload,
  options: {
    id: string;
    createdAt: string;
    theme: StoryTheme;
    focusRadicalId?: number;
    targetChars: string[];
    knownChars: Set<string>;
  }
): BedtimeStory {
  const targetSet = new Set(options.targetChars);
  const title =
    typeof raw.title === 'string' && raw.title.trim().length > 0
      ? raw.title.trim().slice(0, 24)
      : '今日睡前小故事';

  const sentences: StorySentence[] = [];
  if (Array.isArray(raw.sentences)) {
    for (const rawSentence of raw.sentences) {
      if (!rawSentence || typeof rawSentence !== 'object') continue;
      const obj = rawSentence as { text?: unknown; tokens?: unknown };
      const rawTokens = Array.isArray(obj.tokens) ? obj.tokens : [];

      const tokens: StoryToken[] = [];
      for (const rt of rawTokens) {
        if (!rt || typeof rt !== 'object') continue;
        const t = rt as { char?: unknown; pinyin?: unknown };
        if (typeof t.char !== 'string' || !t.char) continue;
        // Split accidentally grouped multi-char chunks safely
        const chars = Array.from(t.char);
        const pinyinParts =
          typeof t.pinyin === 'string' ? t.pinyin.trim().split(/\s+/).filter(Boolean) : [];
        chars.forEach((ch, idx) => {
          const isPunctuation = PUNCTUATION_REGEX.test(ch);
          tokens.push({
            char: ch,
            pinyin: isPunctuation ? '' : pinyinParts[idx] ?? pinyinParts[0] ?? '',
            isTarget: !isPunctuation && targetSet.has(ch),
            isPunctuation,
          });
        });
      }

      if (tokens.length === 0 && typeof obj.text === 'string' && obj.text.trim()) {
        for (const ch of Array.from(obj.text.trim())) {
          const isPunctuation = PUNCTUATION_REGEX.test(ch);
          tokens.push({
            char: ch,
            pinyin: '',
            isTarget: !isPunctuation && targetSet.has(ch),
            isPunctuation,
          });
        }
      }

      if (tokens.length > 0) {
        sentences.push({
          text: tokens.map((tk) => tk.char).join(''),
          tokens,
        });
      }
    }
  }

  if (sentences.length === 0) {
    throw new Error('生成的短文格式缺少有效句子，请重试。');
  }

  const vocabulary: StoryVocabularyItem[] = [];
  const vocabSeen = new Set<string>();
  if (Array.isArray(raw.vocabulary)) {
    for (const item of raw.vocabulary) {
      if (!item || typeof item !== 'object') continue;
      const v = item as { char?: unknown; pinyin?: unknown; word?: unknown; note?: unknown };
      const ch = typeof v.char === 'string' ? Array.from(v.char.trim())[0] : '';
      if (!ch || vocabSeen.has(ch)) continue;
      vocabSeen.add(ch);
      vocabulary.push({
        char: ch,
        pinyin: typeof v.pinyin === 'string' ? v.pinyin.trim() : '',
        word: typeof v.word === 'string' && v.word.trim() ? v.word.trim() : ch,
        note: typeof v.note === 'string' ? v.note.trim() : '',
      });
    }
  }

  const parentQuestions = Array.isArray(raw.parentQuestions)
    ? raw.parentQuestions
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .map((q) => q.trim())
        .slice(0, 3)
    : [];

  if (parentQuestions.length === 0) {
    parentQuestions.push(
      '故事里你最喜欢哪一个小片段？能用自己的话说一说吗？',
      '刚才标出来的今日生字里，哪一个你已经记住它的模样啦？'
    );
  }

  const illustrationPrompt =
    typeof raw.illustrationPrompt === 'string' && raw.illustrationPrompt.trim().length > 10
      ? raw.illustrationPrompt.trim()
      : `Warm gentle Chinese children's picture book watercolor illustration for a bedtime story titled "${title}", cozy pastel lighting, friendly characters, no text or letters.`;

  const knownUsed = new Set<string>();
  for (const s of sentences) {
    for (const tk of s.tokens) {
      if (
        !tk.isPunctuation &&
        !tk.isTarget &&
        (options.knownChars.has(tk.char) || BASIC_GLUE_CHARS.has(tk.char))
      ) {
        knownUsed.add(tk.char);
      }
    }
  }

  return {
    id: options.id,
    createdAt: options.createdAt,
    source: 'ai',
    title,
    theme: options.theme,
    ...(options.focusRadicalId ? { focusRadicalId: options.focusRadicalId } : {}),
    targetChars: Array.from(targetSet),
    knownSupportCount: knownUsed.size,
    sentences,
    vocabulary,
    parentQuestions,
    illustrationPrompt,
    completedChecks: {
      fingerRead: false,
      spottedChars: false,
      retold: false,
    },
  };
}

export interface SentenceRecognitionAnalysis {
  totalOccurrences: number;
  recognizedOccurrences: number;
  unknownOccurrences: number;
  uniqueChars: string[];
  recognizedUniqueChars: string[];
  unknownUniqueChars: string[];
  recognizedUniqueRatio: number;
  recognizedOccurrenceRatio: number;
  pinyinByChar: Record<string, string>;
  targetCharSet: string[];
}

/**
 * Analyzes all non-punctuation characters in a list of story sentences against
 * the child's recognized character set, preserving first-appearance reading order.
 */
export function analyzeSentencesRecognition(
  sentences: StorySentence[],
  recognizedChars: Set<string>,
  explicitTargetChars: string[] = []
): SentenceRecognitionAnalysis {
  let totalOccurrences = 0;
  let recognizedOccurrences = 0;
  let unknownOccurrences = 0;

  const uniqueChars: string[] = [];
  const seen = new Set<string>();
  const recognizedUniqueChars: string[] = [];
  const unknownUniqueChars: string[] = [];
  const pinyinByChar: Record<string, string> = {};
  const targetSeen = new Set<string>(explicitTargetChars);

  for (const sentence of sentences) {
    for (const token of sentence.tokens) {
      if (token.isPunctuation || !token.char) continue;
      totalOccurrences += 1;
      const isKnown = recognizedChars.has(token.char);
      if (isKnown) {
        recognizedOccurrences += 1;
      } else {
        unknownOccurrences += 1;
      }

      if (token.isTarget) {
        targetSeen.add(token.char);
      }

      if (!pinyinByChar[token.char] && token.pinyin) {
        pinyinByChar[token.char] = token.pinyin;
      }

      if (!seen.has(token.char)) {
        seen.add(token.char);
        uniqueChars.push(token.char);
        if (isKnown) {
          recognizedUniqueChars.push(token.char);
        } else {
          unknownUniqueChars.push(token.char);
        }
      }
    }
  }

  const recognizedUniqueRatio =
    uniqueChars.length > 0
      ? Math.round((recognizedUniqueChars.length / uniqueChars.length) * 100)
      : 0;
  const recognizedOccurrenceRatio =
    totalOccurrences > 0
      ? Math.round((recognizedOccurrences / totalOccurrences) * 100)
      : 0;

  return {
    totalOccurrences,
    recognizedOccurrences,
    unknownOccurrences,
    uniqueChars,
    recognizedUniqueChars,
    unknownUniqueChars,
    recognizedUniqueRatio,
    recognizedOccurrenceRatio,
    pinyinByChar,
    targetCharSet: Array.from(targetSeen),
  };
}

export interface StoryStats {
  totalChars: number;
  targetHits: number;
  coveredTargetChars: string[];
  recognizedTargetsCount: number;
  familiarRatio: number;
  uniqueChars: string[];
  recognizedUniqueChars: string[];
  unknownUniqueChars: string[];
  recognizedUniqueRatio: number;
  recognizedOccurrences: number;
  unknownOccurrences: number;
}

export function computeStoryStats(
  story: BedtimeStory,
  recognizedChars: Set<string>
): StoryStats {
  let totalChars = 0;
  let targetHits = 0;
  let familiarHits = 0;
  const targetSet = new Set(story.targetChars);
  const coveredSet = new Set<string>();

  for (const sentence of story.sentences) {
    for (const token of sentence.tokens) {
      if (token.isPunctuation) continue;
      totalChars += 1;
      if (targetSet.has(token.char)) {
        targetHits += 1;
        coveredSet.add(token.char);
      } else if (recognizedChars.has(token.char) || BASIC_GLUE_CHARS.has(token.char)) {
        familiarHits += 1;
      }
    }
  }

  const nonTargetChars = Math.max(1, totalChars - targetHits);
  const recognizedTargetsCount = story.targetChars.filter((ch) => recognizedChars.has(ch)).length;
  const recognition = analyzeSentencesRecognition(
    story.sentences,
    recognizedChars,
    story.targetChars
  );

  return {
    totalChars,
    targetHits,
    coveredTargetChars: Array.from(coveredSet),
    recognizedTargetsCount,
    familiarRatio: Math.round((familiarHits / nonTargetChars) * 100),
    uniqueChars: recognition.uniqueChars,
    recognizedUniqueChars: recognition.recognizedUniqueChars,
    unknownUniqueChars: recognition.unknownUniqueChars,
    recognizedUniqueRatio: recognition.recognizedUniqueRatio,
    recognizedOccurrences: recognition.recognizedOccurrences,
    unknownOccurrences: recognition.unknownOccurrences,
  };
}

export function toggleStoryChecklistItem(
  story: BedtimeStory,
  key: keyof StoryChecklist
): BedtimeStory {
  return {
    ...story,
    completedChecks: {
      ...story.completedChecks,
      [key]: !story.completedChecks[key],
    },
  };
}

export function mergeStoryLibrary(
  savedStories: BedtimeStory[],
  curatedStories: BedtimeStory[]
): BedtimeStory[] {
  const savedById = new Map(savedStories.map((s) => [s.id, s]));
  const aiStories = savedStories.filter((s) => s.source === 'ai');
  const mergedCurated = curatedStories.map((curated) => {
    const saved = savedById.get(curated.id);
    return saved
      ? {
          ...curated,
          completedChecks: {
            ...curated.completedChecks,
            ...saved.completedChecks,
          },
          ...(saved.reviewChars ? { reviewChars: saved.reviewChars } : {}),
          ...(saved.newChars ? { newChars: saved.newChars } : {}),
          ...(typeof saved.issueNumber === 'number' ? { issueNumber: saved.issueNumber } : {}),
          ...(saved.settledAt ? { settledAt: saved.settledAt } : {}),
          ...(saved.settledChars ? { settledChars: saved.settledChars } : {}),
          ...(saved.stuckChars ? { stuckChars: saved.stuckChars } : {}),
        }
      : curated;
  });

  return [...aiStories, ...mergedCurated];
}

export interface PinyinStructureInfo {
  pinyin: string;
  toneNumber: 0 | 1 | 2 | 3 | 4;
  toneLabel: string;
  initial: string;
  final: string;
  breakdownText: string;
}

export interface StoryCharFourDimGuide {
  char: string;
  isTarget: boolean;
  pinyin: PinyinStructureInfo;
  shape: {
    radicalId?: number;
    radicalSymbol?: string;
    radicalName?: string;
    formula: string;
    shapeTip: string;
  };
  sound: {
    toneLabel: string;
    phoneticTip: string;
    singleSpeakText: string;
    wordSpeakText: string;
    sentenceSpeakText?: string;
  };
  meaning: {
    word: string;
    radicalMeaning?: string;
    explanation: string;
    contextSentence?: string;
  };
  visual: {
    kind: 'pictograph' | 'radical-origin' | 'scene-memory';
    badgeLabel: string;
    caption: string;
    aiPromptHint: string;
    radicalId?: number;
  };
}

const TONE_MAP: Record<string, { base: string; tone: 1 | 2 | 3 | 4 }> = {
  ā: { base: 'a', tone: 1 },
  á: { base: 'a', tone: 2 },
  ǎ: { base: 'a', tone: 3 },
  à: { base: 'a', tone: 4 },
  ē: { base: 'e', tone: 1 },
  é: { base: 'e', tone: 2 },
  ě: { base: 'e', tone: 3 },
  è: { base: 'e', tone: 4 },
  ī: { base: 'i', tone: 1 },
  í: { base: 'i', tone: 2 },
  ǐ: { base: 'i', tone: 3 },
  ì: { base: 'i', tone: 4 },
  ō: { base: 'o', tone: 1 },
  ó: { base: 'o', tone: 2 },
  ǒ: { base: 'o', tone: 3 },
  ò: { base: 'o', tone: 4 },
  ū: { base: 'u', tone: 1 },
  ú: { base: 'u', tone: 2 },
  ǔ: { base: 'u', tone: 3 },
  ù: { base: 'u', tone: 4 },
  ǖ: { base: 'ü', tone: 1 },
  ǘ: { base: 'ü', tone: 2 },
  ǚ: { base: 'ü', tone: 3 },
  ǜ: { base: 'ü', tone: 4 },
};

const TONE_LABELS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '轻声（读得又轻又短）',
  1: '第一声（阴平 · 高平）',
  2: '第二声（阳平 · 上扬）',
  3: '第三声（上声 · 先降后升）',
  4: '第四声（去声 · 干脆下降）',
};

const WHOLE_SYLLABLES = new Set([
  'zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si',
  'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying',
]);

const PINYIN_INITIALS = [
  'zh', 'ch', 'sh',
  'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x',
  'r', 'z', 'c', 's', 'y', 'w',
];

/**
 * Parses a tone-marked Chinese pinyin syllable into tone number, readable tone label,
 * and initial/final breakdown for early-literacy teaching.
 */
export function parsePinyinStructure(rawPinyin: string): PinyinStructureInfo {
  const pinyin = (rawPinyin || '').trim();
  if (!pinyin) {
    return {
      pinyin: '',
      toneNumber: 0,
      toneLabel: '点按听标准读音',
      initial: '',
      final: '',
      breakdownText: '暂无注音',
    };
  }

  // Handle multi-syllable or slash-separated pinyin by inspecting the primary syllable
  const primary = pinyin.split(/[\s/]+/)[0].toLowerCase();
  let toneNumber: 0 | 1 | 2 | 3 | 4 = 0;
  let plain = '';

  for (const ch of primary) {
    const mapped = TONE_MAP[ch];
    if (mapped) {
      toneNumber = mapped.tone;
      plain += mapped.base;
    } else {
      plain += ch;
    }
  }

  const toneLabel = TONE_LABELS[toneNumber];

  if (WHOLE_SYLLABLES.has(plain)) {
    return {
      pinyin: primary,
      toneNumber,
      toneLabel,
      initial: '',
      final: primary,
      breakdownText: `整体认读音节「${primary}」`,
    };
  }

  const matchedInitial = PINYIN_INITIALS.find((ini) => plain.startsWith(ini));
  if (matchedInitial && primary.length > matchedInitial.length) {
    const finalPart = primary.slice(matchedInitial.length);
    return {
      pinyin: primary,
      toneNumber,
      toneLabel,
      initial: matchedInitial,
      final: finalPart,
      breakdownText: `声母 ${matchedInitial} + 韵母 ${finalPart}`,
    };
  }

  return {
    pinyin: primary,
    toneNumber,
    toneLabel,
    initial: '',
    final: primary,
    breakdownText: `零声母音节「${primary}」`,
  };
}

/**
 * Builds the 4-dimensional early-literacy guide (拼音 · 字形 · 读音 · 语义)
 * for any character inside a bedtime story or radical micro-reading passage.
 */
export function buildStoryCharFourDimGuide(
  char: string,
  options: {
    pinyin?: string;
    isTarget?: boolean;
    sentences?: StorySentence[];
    vocabulary?: StoryVocabularyItem[];
  } = {}
): StoryCharFourDimGuide {
  const vocabHit = options.vocabulary?.find((v) => v.char === char);
  const cat = DAILY_CHAR_BY_CHAR.get(char);
  const rad =
    (cat ? RADICAL_BY_ID.get(cat.radicalId) : undefined) ?? getWordFamilyRadicalForChar(char);
  const profile = getCharacterMethodProfile(char, cat, rad);

  const rawPinyin = options.pinyin || vocabHit?.pinyin || cat?.pinyin || '';
  const pinyinInfo = parsePinyinStructure(rawPinyin);
  const word = vocabHit?.word || cat?.word || char;

  const contextSentence = options.sentences?.find((s) => s.text.includes(char))?.text;

  // Shape (字形): radical + decomposition/evolution + shape guidance
  const formula =
    profile.evolutionChain && profile.evolutionChain.length > 0
      ? profile.evolutionChain.join(' → ')
      : cat?.formula ||
        profile.decompositionHint ||
        (rad ? `${rad.symbol}（${rad.name}）构字` : `独体/组合字「${char}」`);

  const shapeTip = rad
    ? `偏旁「${rad.symbol}（${rad.name}）」为标红部件，先认清偏旁位置，再看清另一半笔画。`
    : profile.method === 'pictograph'
      ? `经典象形字，把笔画轮廓想象成实物小图画来记字形。`
      : `注意观察「${char}」的整体间架结构和主笔位置，可去描红看规范笔顺。`;

  // Sound (读音): tone cue + phonetic hint + spoken phrases
  const phoneticTip = profile.phoneticHint
    ? `${pinyinInfo.toneLabel} · ${profile.phoneticHint}`
    : `${pinyinInfo.toneLabel} · 跟着语音先慢读单字，再连读词语「${word}」`;

  // Meaning (语义): core word + radical semantic cue + child-friendly explanation
  const radicalMeaning = rad ? `偏旁「${rad.symbol}」表示${rad.meaningTag}` : undefined;
  const explanation =
    vocabHit?.note ||
    cat?.mnemonic ||
    (rad
      ? `常用词「${word}」，「${rad.symbol}（${rad.name}）」提示这个字${rad.meaningTag}。`
      : `常用词「${word}」，结合故事句子一起理解它在生活中的意思。`);

  // Visual pictograph / memory illustration metadata
  const isPurePictograph =
    profile.method === 'pictograph' &&
    Boolean(profile.evolutionChain && profile.evolutionChain.length > 0);
  const visualKind: 'pictograph' | 'radical-origin' | 'scene-memory' = isPurePictograph
    ? 'pictograph'
    : rad
      ? 'radical-origin'
      : 'scene-memory';
  const badgeLabel =
    visualKind === 'pictograph'
      ? '象形图解'
      : visualKind === 'radical-origin'
        ? `偏旁「${rad!.symbol}」象形图解`
        : '看图联想记字';
  const caption =
    visualKind === 'pictograph'
      ? `象形演变：${profile.evolutionChain!.join(' → ')}`
      : visualKind === 'radical-origin'
        ? `看图记偏旁「${rad!.symbol}（${rad!.name}）」${rad!.meaningTag}，再记住「${word}」`
        : `把「${word}」想象成一幅生动的小图画，看图就能想起字形和意思`;
  const aiPromptHint =
    visualKind === 'pictograph'
      ? `Pictographic origin illustration for Chinese character "${char}" (${word}): ${profile.evolutionChain!.join(', ')}. Make the real-world object silhouette subtly echo the shape of the character.`
      : visualKind === 'radical-origin'
        ? `Child-friendly pictographic visual mnemonic for Chinese character "${char}" (${word}), highlighting the visual meaning of radical "${rad!.symbol}" (${rad!.name}, ${rad!.meaningTag}): ${explanation}`
        : `Warm preschool picture-book icon illustrating the meaning of Chinese word "${word}" (character "${char}"): ${explanation}`;

  return {
    char,
    isTarget: Boolean(options.isTarget),
    pinyin: pinyinInfo,
    shape: {
      radicalId: rad?.id ?? cat?.radicalId,
      radicalSymbol: rad?.symbol ?? cat?.radicalSymbol,
      radicalName: rad?.name,
      formula,
      shapeTip,
    },
    sound: {
      toneLabel: pinyinInfo.toneLabel,
      phoneticTip,
      singleSpeakText: char,
      wordSpeakText: word && word !== char ? `${char}，${word}` : char,
      sentenceSpeakText: contextSentence,
    },
    meaning: {
      word,
      radicalMeaning,
      explanation,
      contextSentence,
    },
    visual: {
      kind: visualKind,
      badgeLabel,
      caption,
      aiPromptHint,
      radicalId: rad?.id ?? cat?.radicalId,
    },
  };
}

export const MAX_STORY_LEARN_CHARS = 5;

export interface OrderedStoryUnknownResult {
  chars: string[];
  unknownCount: number;
  totalUnknownCount: number;
  isReviewFallback: boolean;
  pinyinByChar: Record<string, string>;
}

/**
 * Returns deduplicated characters to study/print for a story:
 * prioritizes unrecognized target characters first, then remaining unrecognized
 * characters in reading order. Optionally caps the study set (e.g. max 10) so
 * early readers focus on 5-10 core characters rather than 20+ at once.
 * Falls back to target characters for review when every character is already recognized.
 */
export function getOrderedStoryUnknownChars(
  sentences: StorySentence[],
  recognizedChars: Set<string>,
  targetChars: string[] = [],
  maxCount?: number
): OrderedStoryUnknownResult {
  const analysis = analyzeSentencesRecognition(sentences, recognizedChars, targetChars);
  const targetSet = new Set(targetChars);
  const unknownTargets = analysis.unknownUniqueChars.filter((ch) => targetSet.has(ch));
  const otherUnknown = analysis.unknownUniqueChars.filter((ch) => !targetSet.has(ch));
  const orderedUnknown = [...unknownTargets, ...otherUnknown];

  if (orderedUnknown.length > 0) {
    const capped =
      typeof maxCount === 'number' && maxCount > 0
        ? orderedUnknown.slice(0, maxCount)
        : orderedUnknown;
    return {
      chars: capped,
      unknownCount: capped.length,
      totalUnknownCount: orderedUnknown.length,
      isReviewFallback: false,
      pinyinByChar: analysis.pinyinByChar,
    };
  }

  const fallbackTargets = Array.from(new Set(targetChars)).filter(Boolean);
  const cappedFallback =
    typeof maxCount === 'number' && maxCount > 0
      ? fallbackTargets.slice(0, maxCount)
      : fallbackTargets;
  return {
    chars: cappedFallback,
    unknownCount: 0,
    totalUnknownCount: 0,
    isReviewFallback: true,
    pinyinByChar: analysis.pinyinByChar,
  };
}

/**
 * Returns the 5–10 core study/print characters for a story while respecting
 * spaced-repetition metadata:
 * 1) Explicit `story.reviewChars` (already default-recognized at Lv1–Lv3, must still appear!)
 * 2) Explicit `story.newChars` / unrecognized `story.targetChars`
 * 3) If the story is already settled, preserves its `story.settledChars` & `story.stuckChars`
 *    so parents can still inspect or re-print the exact sheet they just studied.
 * 4) Remaining unrecognized characters in reading order up to `maxCount`.
 */
export function getStoryCoreStudyChars(
  story: BedtimeStory,
  recognizedChars: Set<string>,
  maxCount: number = MAX_STORY_LEARN_CHARS,
  charMemory?: Record<string, import('../types/literacy').CharMemoryRecord>
): OrderedStoryUnknownResult {
  const base = getOrderedStoryUnknownChars(
    story.sentences,
    recognizedChars,
    story.targetChars,
    maxCount
  );

  const isCharMastered = (ch: string): boolean => {
    const rec = charMemory?.[ch];
    if (rec?.needsExtraReview) return false;
    if (rec && rec.stage >= 1 && rec.stage < 4) return false;
    return recognizedChars.has(ch);
  };

  const isCharUnknownOrStuck = (ch: string): boolean => {
    const rec = charMemory?.[ch];
    if (rec?.needsExtraReview) return true;
    return !recognizedChars.has(ch);
  };

  const hasExplicitRecipe = Boolean(
    (story.reviewChars && story.reviewChars.length > 0) ||
      (story.settledChars && story.settledChars.length > 0) ||
      (story.stuckChars && story.stuckChars.length > 0)
  );
  if (!hasExplicitRecipe) {
    // Also check if any character in the story was flagged needsExtraReview in global charMemory
    if (charMemory) {
      const stuckInStory: string[] = [];
      const storyAllChars = Array.from(
        new Set(
          story.sentences
            .flatMap((s) => s.tokens)
            .filter((t) => !t.isPunctuation && t.char)
            .map((t) => t.char)
        )
      );
      for (const ch of storyAllChars) {
        if (charMemory[ch]?.needsExtraReview && !base.chars.includes(ch)) {
          stuckInStory.push(ch);
        }
      }
      if (stuckInStory.length > 0) {
        const merged = [...stuckInStory, ...(base.isReviewFallback ? [] : base.chars)].slice(
          0,
          maxCount
        );
        return {
          chars: merged,
          unknownCount: merged.length,
          totalUnknownCount: Math.max(base.totalUnknownCount, merged.length),
          isReviewFallback: false,
          pinyinByChar: base.pinyinByChar,
        };
      }
    }
    return base;
  }

  const ordered: string[] = [];
  const seen = new Set<string>();
  const pushFiltered = (list: string[] | undefined, predicate: (ch: string) => boolean) => {
    if (!list) return;
    for (const ch of list) {
      if (ch && ch.length === 1 && !seen.has(ch) && predicate(ch)) {
        seen.add(ch);
        ordered.push(ch);
      }
    }
  };

  // 1) Stuck chars that still need practice (skip if the parent later marked them mastered!)
  pushFiltered(story.stuckChars, isCharUnknownOrStuck);

  // 2) Explicit spaced-repetition reviewChars:
  //    - When charMemory is provided: include while consolidating (Lv1-Lv3) / stuck / unknown;
  //      skip if already Lv4 mastered or manually marked mastered without active memory.
  //    - When charMemory is omitted (legacy call): preserve explicit reviewChars.
  pushFiltered(story.reviewChars, (ch) => (charMemory ? !isCharMastered(ch) : true));

  // 3) New / target / story chars that are genuinely NOT yet recognized (or flagged stuck)
  pushFiltered(story.newChars, isCharUnknownOrStuck);
  pushFiltered(story.targetChars, isCharUnknownOrStuck);
  if (!base.isReviewFallback) {
    pushFiltered(base.chars, isCharUnknownOrStuck);
  }

  // Only if the entire story has 0 unknown & 0 active review chars, fall back cleanly to review mode
  if (ordered.length === 0) {
    const fallbackPool: string[] = [];
    const fbSeen = new Set<string>();
    for (const src of [story.targetChars, story.settledChars]) {
      if (!src) continue;
      for (const ch of src) {
        if (ch && ch.length === 1 && !fbSeen.has(ch)) {
          fbSeen.add(ch);
          fallbackPool.push(ch);
        }
      }
    }
    const cappedFallback = fallbackPool.slice(0, maxCount);
    return {
      chars: cappedFallback,
      unknownCount: 0,
      totalUnknownCount: 0,
      isReviewFallback: true,
      pinyinByChar: base.pinyinByChar,
    };
  }

  const capped = ordered.slice(0, maxCount);
  const unknownInCapped = capped.filter((ch) => isCharUnknownOrStuck(ch)).length;
  const activeReviewInCapped = capped.filter(
    (ch) => !isCharUnknownOrStuck(ch) && Boolean(story.reviewChars?.includes(ch))
  ).length;

  return {
    chars: capped,
    unknownCount: unknownInCapped,
    totalUnknownCount: Math.max(base.totalUnknownCount, unknownInCapped),
    isReviewFallback: unknownInCapped === 0 && activeReviewInCapped === 0,
    pinyinByChar: base.pinyinByChar,
  };
}

/**
 * Estimates how many visual lines the large-print full-pinyin story body occupies on an A4 portrait page
 * (~21 characters including punctuation fit on one full-width A4 line at 24px–26px Kai font).
 */
export function estimateStoryPrintVisualLines(sentences: StorySentence[]): number {
  if (sentences.length === 0) return 1;
  return sentences.reduce((sum, s) => {
    const tokenCount = s.tokens.length || Array.from(s.text).length;
    return sum + Math.max(1, Math.ceil(tokenCount / 21));
  }, 0);
}

/**
 * Dynamically calculates how many large-print single-row character cards fit
 * cleanly on A4 Page 1 beneath the enlarged story block with generous whitespace
 * and zero overflow past 1060px.
 */
export function computeStoryPrintFirstPageCapacity(
  visualLineCount: number,
  layout: 'storybook' | 'read-and-trace'
): number {
  const clampedLines = Math.max(1, Math.min(10, visualLineCount));
  if (layout === 'read-and-trace') {
    // Larger trace rows (~112px each with 48px boxes + stroke order): 2-3 fit cleanly on Page 1
    if (clampedLines <= 5) return 3;
    return 2;
  }
  // Large-print storybook rows (~82px each, clean & calm without dense stroke strips): 3-5 fit on Page 1
  if (clampedLines <= 5) return 5;
  if (clampedLines <= 7) return 4;
  return 3;
}

/**
 * Splits story new-character pictograph cards across A4 print pages cleanly so
 * page 1 holds the story plus as many single-row cards as naturally fit and
 * overflow pages hold the remaining cards, bedtime Q&A, and literacy game test.
 */
export function paginateStoryPrintChars<T>(
  items: T[],
  firstPageCapacity = 5,
  extraPageCapacity = 6
): T[][] {
  if (items.length === 0) return [[]];
  if (items.length <= firstPageCapacity) return [items];

  const pages: T[][] = [items.slice(0, firstPageCapacity)];
  let cursor = firstPageCapacity;
  const step = Math.max(1, extraPageCapacity);
  while (cursor < items.length) {
    pages.push(items.slice(cursor, cursor + step));
    cursor += step;
  }
  return pages;
}

export interface StoryPrintPagePlan<T> {
  pageNumber: number;
  totalPages: number;
  showStoryHeader: boolean;
  entries: T[];
  showBedtimeChat: boolean;
  showLiteracyGame: boolean;
}

/**
 * Plans balanced, spacious large-print A4 pages for a bedtime story print sheet (<= 5 core chars),
 * keeping strict pedagogical order: Story -> Core Characters -> Bedtime Chat -> 2-Stage Literacy Game.
 */
export function planStoryPrintPages<T>(
  items: T[],
  visualLineCount: number,
  layout: 'storybook' | 'read-and-trace'
): StoryPrintPagePlan<T>[] {
  const firstCap = computeStoryPrintFirstPageCapacity(visualLineCount, layout);
  const chatFitsWithAllOnPage1 = items.length <= Math.max(1, firstCap - 2);

  const rawPages: Array<{
    showStoryHeader: boolean;
    entries: T[];
    showBedtimeChat: boolean;
    showLiteracyGame: boolean;
  }> = [];

  if (items.length <= firstCap) {
    if (items.length <= 1) {
      // Very few chars (0-1): everything fits cleanly on 1 spacious A4 page
      rawPages.push({
        showStoryHeader: true,
        entries: items,
        showBedtimeChat: true,
        showLiteracyGame: true,
      });
    } else if (chatFitsWithAllOnPage1) {
      // 2..firstCap-2 chars: Story + rows + Chat fill Page 1; Page 2 is a spacious full-height Game page
      rawPages.push({
        showStoryHeader: true,
        entries: items,
        showBedtimeChat: true,
        showLiteracyGame: false,
      });
      rawPages.push({
        showStoryHeader: false,
        entries: [],
        showBedtimeChat: false,
        showLiteracyGame: true,
      });
    } else {
      // 3..firstCap chars fill Page 1 cleanly with large print -> Page 2 holds spacious Chat + Game
      rawPages.push({
        showStoryHeader: true,
        entries: items,
        showBedtimeChat: false,
        showLiteracyGame: false,
      });
      rawPages.push({
        showStoryHeader: false,
        entries: [],
        showBedtimeChat: true,
        showLiteracyGame: true,
      });
    }
  } else {
    // Overflow (e.g. read-and-trace with 4-5 chars or longer story): Page 1 gets firstCap large rows;
    // Page 2 holds the remaining 1-3 rows + spacious Chat + 2-Stage Game cleanly.
    const page1Entries = items.slice(0, firstCap);
    const remaining = items.slice(firstCap);
    rawPages.push({
      showStoryHeader: true,
      entries: page1Entries,
      showBedtimeChat: false,
      showLiteracyGame: false,
    });

    if (remaining.length <= 3) {
      rawPages.push({
        showStoryHeader: false,
        entries: remaining,
        showBedtimeChat: true,
        showLiteracyGame: true,
      });
    } else {
      let cursor = 0;
      while (remaining.length - cursor > 5) {
        const take = Math.min(8, remaining.length - cursor);
        if (remaining.length - cursor <= 8) {
          rawPages.push({
            showStoryHeader: false,
            entries: remaining.slice(cursor),
            showBedtimeChat: false,
            showLiteracyGame: false,
          });
          rawPages.push({
            showStoryHeader: false,
            entries: [],
            showBedtimeChat: true,
            showLiteracyGame: true,
          });
          cursor = remaining.length;
          break;
        }
        rawPages.push({
          showStoryHeader: false,
          entries: remaining.slice(cursor, cursor + take),
          showBedtimeChat: false,
          showLiteracyGame: false,
        });
        cursor += take;
      }

      if (cursor < remaining.length) {
        rawPages.push({
          showStoryHeader: false,
          entries: remaining.slice(cursor),
          showBedtimeChat: true,
          showLiteracyGame: true,
        });
      }
    }
  }

  const totalPages = rawPages.length;
  return rawPages.map((p, idx) => ({
    ...p,
    pageNumber: idx + 1,
    totalPages,
  }));
}

export interface StoryPrintMatchItem {
  char: string;
  word: string;
  maskedWord: string;
  clueText: string;
  radicalId?: number;
}

export interface StoryPrintBlankItem {
  char: string;
  before: string;
  after: string;
  fullSentence: string;
  pinyinHint: string;
}

export interface StoryPrintSpotItem {
  targetChar: string;
  prompt: string;
  options: string[];
}

export interface StoryPrintGameData {
  matchLeft: StoryPrintMatchItem[];
  matchRightChars: string[];
  blankBank: string[];
  blanks: StoryPrintBlankItem[];
  spotItems: StoryPrintSpotItem[];
}

function deterministicSeedHash(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let state = deterministicSeedHash(seed) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Builds a deterministic, paper-and-pencil 3-stage literacy game test for the
 * final page of a printed bedtime story sheet:
 * 1) 看图找字连一连 (Pictograph/word-clue line matching)
 * 2) 故事句子填一填 (Story-context fill-in-the-blank with word bank)
 * 3) 火眼金睛圈一圈 (Listen/clue spot-the-character bubble quiz)
 */
export function buildStoryPrintGame(
  story: BedtimeStory,
  learnChars: string[],
  reviewChars: string[] = story.reviewChars ?? []
): StoryPrintGameData {
  const rawBaseChars = Array.from(
    new Set((learnChars.length > 0 ? learnChars : story.targetChars).filter(Boolean))
  ).slice(0, MAX_STORY_LEARN_CHARS);

  // Interleave review/stuck chars and new chars so all 3 paper game stages actively test
  // spaced-repetition recall alongside freshly introduced characters.
  const reviewSet = new Set([
    ...(story.stuckChars ?? []),
    ...reviewChars,
  ]);
  const reviewBucket = rawBaseChars.filter((ch) => reviewSet.has(ch));
  const newBucket = rawBaseChars.filter((ch) => !reviewSet.has(ch));
  const baseChars: string[] = [];
  const maxLen = Math.max(reviewBucket.length, newBucket.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < reviewBucket.length) baseChars.push(reviewBucket[i]);
    if (i < newBucket.length) baseChars.push(newBucket[i]);
  }

  const guidesByChar = new Map(
    baseChars.map((ch) => [
      ch,
      buildStoryCharFourDimGuide(ch, {
        isTarget: story.targetChars.includes(ch),
        sentences: story.sentences,
        vocabulary: story.vocabulary,
      }),
    ])
  );

  // Stage 1: 看图找字连一连 (up to 4 items)
  const matchChars = baseChars.slice(0, 4);
  const matchLeft: StoryPrintMatchItem[] = matchChars.map((ch) => {
    const guide = guidesByChar.get(ch)!;
    const word = guide.meaning.word || ch;
    const maskedWord =
      word.length > 1 && word.includes(ch) ? word.replace(ch, '□') : `□（${guide.visual.badgeLabel}）`;
    const clueText =
      guide.shape.radicalSymbol && guide.shape.radicalName
        ? `${guide.shape.radicalSymbol} ${guide.shape.radicalName}`
        : guide.visual.badgeLabel;
    return {
      char: ch,
      word,
      maskedWord,
      clueText,
      radicalId: guide.visual.radicalId,
    };
  });

  let matchRightChars = deterministicShuffle(matchChars, `${story.id}:match`);
  // Guarantee a true derangement (no item directly across from itself) when >= 2 items
  if (matchRightChars.length >= 2) {
    for (let i = 0; i < matchRightChars.length; i++) {
      if (matchRightChars[i] === matchChars[i]) {
        const swapIdx = (i + 1) % matchRightChars.length;
        const tmp = matchRightChars[i];
        matchRightChars[i] = matchRightChars[swapIdx];
        matchRightChars[swapIdx] = tmp;
      }
    }
  }

  // Stage 2: 故事句子填一填 (up to 3 sentences from the story)
  const blanks: StoryPrintBlankItem[] = [];
  const usedSentenceIdx = new Set<number>();
  const usedBlankChars = new Set<string>();

  const extractCleanBlankClause = (sentenceText: string, ch: string) => {
    // Prefer a complete sub-clause split by Chinese punctuation so words never get chopped mid-word
    const clauses = sentenceText
      .split(/(?<=[，。！？；：])/)
      .map((s) => s.trim())
      .filter(Boolean);
    const chosen =
      clauses.find((c) => c.includes(ch) && c.length <= 16) ??
      (sentenceText.length <= 18 ? sentenceText : clauses.find((c) => c.includes(ch)) ?? sentenceText);
    const pos = chosen.indexOf(ch);
    if (pos < 0) return null;
    return {
      before: chosen.slice(0, pos),
      after: chosen.slice(pos + 1),
    };
  };

  for (const ch of baseChars) {
    if (blanks.length >= 3) break;
    const sIdx = story.sentences.findIndex(
      (s, idx) => !usedSentenceIdx.has(idx) && s.text.includes(ch)
    );
    if (sIdx < 0) continue;
    const sentenceText = story.sentences[sIdx].text;
    const parts = extractCleanBlankClause(sentenceText, ch);
    if (!parts) continue;

    const guide = guidesByChar.get(ch)!;
    usedSentenceIdx.add(sIdx);
    usedBlankChars.add(ch);
    blanks.push({
      char: ch,
      before: parts.before,
      after: parts.after,
      fullSentence: sentenceText,
      pinyinHint: guide.pinyin.pinyin || '',
    });
  }

  // Fallback if fewer than 3 unique sentences matched: allow reusing a sentence for another char
  if (blanks.length < 3) {
    for (const ch of baseChars) {
      if (blanks.length >= 3) break;
      if (usedBlankChars.has(ch)) continue;
      const sentence = story.sentences.find((s) => s.text.includes(ch));
      if (!sentence) continue;
      const parts = extractCleanBlankClause(sentence.text, ch);
      if (!parts) continue;
      const guide = guidesByChar.get(ch)!;
      usedBlankChars.add(ch);
      blanks.push({
        char: ch,
        before: parts.before,
        after: parts.after,
        fullSentence: sentence.text,
        pinyinHint: guide.pinyin.pinyin || '',
      });
    }
  }

  // Word bank contains all blank answers + up to 1-2 extra learned chars as gentle distractors
  const extraBank = baseChars.filter((ch) => !usedBlankChars.has(ch)).slice(0, 2);
  const blankBank = deterministicShuffle(
    [...blanks.map((b) => b.char), ...extraBank],
    `${story.id}:bank`
  );

  // Stage 3: 火眼金睛圈一圈 (3 quick sound/clue bubble questions)
  const storyUniqueChars = Array.from(
    new Set(
      story.sentences
        .flatMap((s) => s.tokens)
        .filter((t) => !t.isPunctuation && t.char)
        .map((t) => t.char)
    )
  );
  const fallbackPool = ['日', '月', '水', '火', '山', '木', '口', '手', '人', '天'];
  const spotSource =
    baseChars.length > 4
      ? [...baseChars.slice(4), ...baseChars.slice(0, 4)].slice(0, 3)
      : baseChars.slice(0, 3);

  const spotItems: StoryPrintSpotItem[] = spotSource.map((targetChar, idx) => {
    const guide = guidesByChar.get(targetChar)!;
    const distractorCandidates = [
      ...baseChars.filter((c) => c !== targetChar),
      ...storyUniqueChars.filter((c) => c !== targetChar),
      ...fallbackPool.filter((c) => c !== targetChar),
    ];
    const uniqueDistractors = Array.from(new Set(distractorCandidates)).slice(0, 3);
    const options = deterministicShuffle(
      [targetChar, ...uniqueDistractors],
      `${story.id}:spot:${idx}:${targetChar}`
    );

    const promptParts: string[] = [];
    if (guide.pinyin.pinyin) {
      promptParts.push(`读音「${guide.pinyin.pinyin}」`);
    }
    if (guide.shape.radicalSymbol && guide.shape.radicalName) {
      promptParts.push(`带「${guide.shape.radicalSymbol}」偏旁`);
    } else if (guide.meaning.word && guide.meaning.word !== targetChar) {
      promptParts.push(`组词「${guide.meaning.word.replace(targetChar, '□')}」`);
    }

    return {
      targetChar,
      prompt: promptParts.join(' · ') || `找到目标生字`,
      options,
    };
  });

  return {
    matchLeft,
    matchRightChars,
    blankBank,
    blanks,
    spotItems,
  };
}



