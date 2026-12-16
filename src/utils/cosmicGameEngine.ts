import type {
  CharacterItem,
  CharMemoryRecord,
  CharMemoryStage,
  LearningProgress,
  RadicalItem,
} from '../types/literacy';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { RADICAL_BY_ID, RADICALS_FEATURED_ORDER } from '../data/radicals80';
import { addDaysToDateKey, getCharMemoryStatus, MEMORY_STAGE_META } from './memoryEngine';
import { getTodayDateKey, recordActivityDate } from './literacyEngine';

export type CosmicGameMode = 'voice-hunt' | 'word-link' | 'radical-nebula';

export type CosmicCharRole = 'review-stuck' | 'review-due' | 'new' | 'mastered';

export interface CosmicCharCandidate {
  char: string;
  pinyin: string;
  word: string;
  radicalId: number;
  radicalSymbol: string;
  radicalName: string;
  radicalMeaning: string;
  formula: string;
  mnemonic: string;
  rank: number;
  role: CosmicCharRole;
}

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CosmicPlanetNode extends CosmicCharCandidate {
  id: string;
  position: Vec3Tuple;
  hue: number;
  scale: number;
  ringTiltX: number;
  ringTiltZ: number;
  orbitSpeed: number;
  phase: number;
  isRadicalTarget?: boolean;
}

export interface CosmicRound {
  id: string;
  mode: CosmicGameMode;
  /** Ordered sequence of target characters (1 char for voice-hunt / single step, 2 chars for word-link, N chars for radical-nebula). */
  targetChars: string[];
  /** Display word or radical title for the prompt banner. */
  promptTitle: string;
  /** Short readable helper caption for parent/child HUD. */
  promptSubtitle: string;
  /** 3 escalating voice prompts: [0] primary question, [1] gentle clue, [2] spotlight reveal. */
  voicePrompts: [string, string, string];
  /** For word-link mode, the 2-char everyday word being built. */
  linkWord?: string;
  /** For radical-nebula mode, the central radical metadata. */
  radicalCore?: {
    radicalId: number;
    symbol: string;
    name: string;
    pinyin: string;
    meaningTag: string;
    shortMeaning: string;
  };
}

export interface CosmicSession {
  id: string;
  mode: CosmicGameMode;
  planets: CosmicPlanetNode[];
  rounds: CosmicRound[];
  radicalCore?: CosmicRound['radicalCore'];
}

export interface CosmicGameState {
  session: CosmicSession;
  roundIndex: number;
  /** For word-link: 0 = waiting for first char, 1 = waiting for second char. */
  linkStepIndex: number;
  /** Planets collected in current round (for radical-nebula) or completed across session. */
  collectedPlanetIds: string[];
  /** Completed constellation links as pairs of planet IDs [fromId, toId]. */
  completedLinks: Array<[string, string]>;
  /** Currently anchored planet ID when word-link step 1 is picked. */
  activeAnchorPlanetId: string | null;
  /** Wrong attempts on the current target step (drives 3-tier gentle hints). */
  wrongAttemptsInStep: number;
  /** Current hint tier: 0 = base question, 1 = gentle clue + pulse, 2 = spotlight focus. */
  hintTier: 0 | 1 | 2;
  starsEarned: number;
  streak: number;
  maxStreak: number;
  cleanChars: string[];
  struggledChars: string[];
  isVictory: boolean;
}

export interface CosmicSelectionOutcome {
  nextState: CosmicGameState;
  kind: 'correct-step' | 'correct-round' | 'victory' | 'wrong' | 'already-collected';
  pickedPlanet: CosmicPlanetNode;
  speechText: string;
  feedbackBanner: string;
  /** Target planet ID to spotlight when hint escalates to tier 2. */
  spotlightPlanetId?: string;
}

const CHAR_MAP = new Map<string, CharacterItem>(
  DAILY_800_CHARACTERS.map((item) => [item.char, item])
);

const MODE_LABELS: Record<CosmicGameMode, { title: string; subtitle: string; badge: string }> = {
  'voice-hunt': {
    title: '语音寻星',
    subtitle: '听读音与趣味小线索，在 3D 星空里摘下对应的生字星',
    badge: '最适合起步',
  },
  'word-link': {
    title: '词语连星',
    subtitle: '听日常双字词语，依次摘下两颗生字星点亮璀璨星座',
    badge: '语境组词',
  },
  'radical-nebula': {
    title: '偏旁星云',
    subtitle: '把相同偏旁的生字星送回中央能量星云，举一反三记一串',
    badge: '偏旁字族',
  },
};

export function getCosmicModeMeta(mode: CosmicGameMode) {
  return MODE_LABELS[mode];
}

/** Curated kid-friendly 2-char everyday words whose characters are in DAILY_800_CHARACTERS. */
const KID_FRIENDLY_WORD_PAIRS: Array<{ word: string; clue: string }> = [
  { word: '太阳', clue: '白天挂在天上暖洋洋的' },
  { word: '月亮', clue: '晚上弯弯的挂在夜空里' },
  { word: '小河', clue: '哗啦啦流淌的小溪水' },
  { word: '白云', clue: '蓝天上软绵绵飘着像棉花糖的' },
  { word: '大树', clue: '长着绿叶、可以乘凉的' },
  { word: '开花', clue: '春天里花园里五颜六色的' },
  { word: '开心', clue: '哈哈大笑、心情好极了就是' },
  { word: '火山', clue: '会冒出热腾腾岩浆的' },
  { word: '下雨', clue: '乌云飘来、滴滴答答落水珠就是' },
  { word: '山水', clue: '高山和流淌的小河合起来叫' },
  { word: '大人', clue: '爸爸妈妈都是高高的' },
  { word: '小鸟', clue: '长着翅膀在天空叽叽喳喳飞的' },
  { word: '蓝天', clue: '晴天抬头看见蓝蓝的' },
  { word: '明天', clue: '睡一觉醒来就是崭新的' },
  { word: '开门', clue: '回家拿钥匙把门打开叫' },
  { word: '喝水', clue: '口渴了端起杯子咕咚咕咚' },
  { word: '洗手', clue: '吃饭前用肥皂把小手洗干净叫' },
  { word: '同学', clue: '在幼儿园一起上课玩耍的小伙伴叫' },
  { word: '星空', clue: '夜晚满天一闪一闪亮晶晶的' },
  { word: '阳光', clue: '太阳照在脸上暖暖的光芒叫' },
  { word: '清风', clue: '吹在脸上凉爽温柔的风叫' },
  { word: '青草', clue: '春天地面上长出的嫩绿嫩绿的' },
  { word: '红日', clue: '早上红彤彤升起来的太阳叫' },
  { word: '木门', clue: '用木头做成的门叫' },
];

function makeCandidate(item: CharacterItem, role: CosmicCharRole): CosmicCharCandidate {
  const rad: RadicalItem | undefined = RADICAL_BY_ID.get(item.radicalId);
  return {
    char: item.char,
    pinyin: item.pinyin,
    word: item.word || item.char,
    radicalId: item.radicalId,
    radicalSymbol: rad?.symbol ?? item.radicalSymbol,
    radicalName: rad?.name ?? `${item.radicalSymbol}字旁`,
    radicalMeaning: rad?.meaningTag ?? '和字形有关',
    formula: item.formula || `${item.radicalSymbol} → ${item.char}`,
    mnemonic: item.mnemonic || `记住常用词「${item.word || item.char}」`,
    rank: item.rank,
    role,
  };
}

/**
 * Synchronizes directly with the child's LearningProgress (Ebbinghaus memory records + recognizedChars):
 * Priority: 1. needsExtraReview / mistakeChars -> 2. Ebbinghaus due-review -> 3. unseen high-freq chars -> 4. mastered fallback.
 */
export function buildCosmicCharPool(
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  todayKey: string = getTodayDateKey()
): CosmicCharCandidate[] {
  const mistakeSet = new Set(progress.mistakeChars ?? []);
  const stuck: CosmicCharCandidate[] = [];
  const due: CosmicCharCandidate[] = [];
  const unseen: CosmicCharCandidate[] = [];
  const mastered: CosmicCharCandidate[] = [];

  for (const item of DAILY_800_CHARACTERS) {
    const status = getCharMemoryStatus(item.char, progress, todayKey);
    if (status.kind === 'needs-review' || mistakeSet.has(item.char)) {
      stuck.push(makeCandidate(item, 'review-stuck'));
    } else if (status.isDue && status.kind === 'consolidating') {
      due.push(makeCandidate(item, 'review-due'));
    } else if (status.kind === 'unseen') {
      unseen.push(makeCandidate(item, 'new'));
    } else {
      mastered.push(makeCandidate(item, 'mastered'));
    }
  }

  return [...stuck, ...due, ...unseen, ...mastered];
}

/**
 * Deterministic golden-angle Fibonacci sphere distribution guaranteeing well-separated
 * 3D planet positions that never overlap.
 */
export function generatePlanetPositions(
  count: number,
  baseRadius = 6.8,
  seedOffset = 0
): Vec3Tuple[] {
  if (count <= 0) return [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const positions: Vec3Tuple[] = [];

  for (let i = 0; i < count; i++) {
    // Spread vertically between -0.76 and +0.76 so planets stay framed nicely in 16:9 viewports
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const yNorm = t * 0.72;
    const ringRadius = Math.sqrt(Math.max(0.08, 1 - yNorm * yNorm));
    const theta = goldenAngle * i + seedOffset * 1.37;
    const radialJitter = baseRadius + ((i % 3) - 1) * 0.55;

    positions.push({
      x: Number((Math.cos(theta) * ringRadius * radialJitter).toFixed(3)),
      y: Number((yNorm * radialJitter * 0.85).toFixed(3)),
      z: Number((Math.sin(theta) * ringRadius * radialJitter).toFixed(3)),
    });
  }

  return positions;
}

function getPlanetHue(role: CosmicCharRole, radicalId: number, idx: number): number {
  if (role === 'review-stuck') return 36; // warm amber gold
  if (role === 'review-due') return 46; // bright starlight gold
  // Diverse cool/warm jewel hues avoiding harsh neon magenta
  const palette = [174, 198, 32, 160, 212, 24, 186, 44, 152, 205];
  return palette[(radicalId + idx) % palette.length];
}

function createPlanetNodes(
  candidates: CosmicCharCandidate[],
  baseRadius: number,
  seed: number,
  targetRadicalId?: number
): CosmicPlanetNode[] {
  const positions = generatePlanetPositions(candidates.length, baseRadius, seed);
  return candidates.map((cand, idx) => ({
    ...cand,
    id: `planet-${cand.char}-${idx}`,
    position: positions[idx],
    hue: getPlanetHue(cand.role, cand.radicalId, idx),
    scale: 1 + ((idx % 3) - 1) * 0.06,
    ringTiltX: 0.35 + (idx % 4) * 0.14,
    ringTiltZ: ((idx % 2 === 0 ? 1 : -1) * (0.22 + (idx % 3) * 0.11)),
    orbitSpeed: 0.14 + (idx % 4) * 0.04,
    phase: idx * 0.9,
    isRadicalTarget: targetRadicalId !== undefined ? cand.radicalId === targetRadicalId : undefined,
  }));
}

function pickSeeded<T>(items: T[], count: number, seed: number): T[] {
  if (items.length <= count) return [...items];
  const shift = ((seed % items.length) + items.length) % items.length;
  const rotated = [...items.slice(shift), ...items.slice(0, shift)];
  return rotated.slice(0, count);
}

/**
 * Selects up to `count` characters with good radical variety while strictly honoring priority order.
 */
function pickBalancedPool(
  pool: CosmicCharCandidate[],
  count: number,
  seed: number
): CosmicCharCandidate[] {
  // Take from top 24 highest-priority candidates so kids always practice relevant words
  const windowSize = Math.min(pool.length, Math.max(count * 2, 18));
  const prioritySlice = pool.slice(0, windowSize);
  const rotated = pickSeeded(prioritySlice, prioritySlice.length, seed * 3);

  const chosen: CosmicCharCandidate[] = [];
  const usedChars = new Set<string>();
  const radicalCounts = new Map<number, number>();

  // Pass 1: maximize radical diversity (at most 2 per radical)
  for (const cand of rotated) {
    if (chosen.length >= count) break;
    if (usedChars.has(cand.char)) continue;
    const rc = radicalCounts.get(cand.radicalId) ?? 0;
    if (rc >= 2) continue;
    chosen.push(cand);
    usedChars.add(cand.char);
    radicalCounts.set(cand.radicalId, rc + 1);
  }

  // Pass 2: fill any remainder
  for (const cand of pool) {
    if (chosen.length >= count) break;
    if (usedChars.has(cand.char)) continue;
    chosen.push(cand);
    usedChars.add(cand.char);
  }

  return chosen;
}

function buildVoiceHuntSession(pool: CosmicCharCandidate[], seed: number): CosmicSession {
  const selected = pickBalancedPool(pool, 9, seed);
  const planets = createPlanetNodes(selected, 6.7, seed);
  const roundPlanets = planets.slice(0, Math.min(5, planets.length));

  const rounds: CosmicRound[] = roundPlanets.map((planet, idx) => {
    const cleanWord = planet.word && planet.word !== planet.char ? planet.word : `${planet.char}字`;
    const primarySpeech =
      planet.word && planet.word !== planet.char
        ? `小宇航员，请找找「${cleanWord}」的「${planet.char}」字星！`
        : `小宇航员，请找找「${planet.char}」字星，读音是 ${planet.pinyin}！`;

    const gentleClue = `悄悄提示你：它和「${planet.radicalMeaning}」有关，带着「${planet.radicalName}」，记住「${cleanWord}」哦！`;
    const spotlightClue = `快看亮起金色光圈的那颗星球！${planet.formula}，就是「${cleanWord}」的「${planet.char}」，快来摘下它吧！`;

    return {
      id: `vh-${idx}-${planet.char}`,
      mode: 'voice-hunt',
      targetChars: [planet.char],
      promptTitle: `找到「${cleanWord}」里的「？」`,
      promptSubtitle: `读音 ${planet.pinyin} · 提示：${planet.radicalMeaning}`,
      voicePrompts: [primarySpeech, gentleClue, spotlightClue],
    };
  });

  return {
    id: `cosmic-vh-${seed}`,
    mode: 'voice-hunt',
    planets,
    rounds,
  };
}

function buildWordLinkSession(pool: CosmicCharCandidate[], seed: number): CosmicSession {
  const poolByChar = new Map(pool.map((c) => [c.char, c]));
  const priorityChars = new Set(pool.slice(0, 40).map((c) => c.char));

  // Build valid 2-char everyday words whose both chars exist in DAILY_800_CHARACTERS
  const validWords: Array<{ word: string; a: CosmicCharCandidate; b: CosmicCharCandidate; clue: string; score: number }> = [];
  const seenWords = new Set<string>();

  for (const entry of KID_FRIENDLY_WORD_PAIRS) {
    const chars = Array.from(entry.word);
    if (chars.length !== 2 || chars[0] === chars[1]) continue;
    const a = poolByChar.get(chars[0]);
    const b = poolByChar.get(chars[1]);
    if (!a || !b) continue;
    seenWords.add(entry.word);
    const bothMastered = a.role === 'mastered' && b.role === 'mastered';
    const score =
      (bothMastered ? -6 : 0) +
      (a.role !== 'mastered' ? 3 : 0) +
      (b.role !== 'mastered' ? 3 : 0) +
      (priorityChars.has(a.char) ? 2 : 0) +
      (priorityChars.has(b.char) ? 2 : 0) +
      (a.role === 'review-stuck' || b.role === 'review-stuck' ? 3 : 0) +
      (a.role === 'review-due' || b.role === 'review-due' ? 2 : 0);
    validWords.push({ word: entry.word, a, b, clue: entry.clue, score });
  }

  // Also mine 2-char words directly from DAILY_800_CHARACTERS if needed
  for (const cand of pool.slice(0, 120)) {
    if (seenWords.has(cand.word)) continue;
    const chars = Array.from(cand.word);
    if (chars.length !== 2 || chars[0] === chars[1]) continue;
    const a = poolByChar.get(chars[0]);
    const b = poolByChar.get(chars[1]);
    if (!a || !b) continue;
    seenWords.add(cand.word);
    validWords.push({
      word: cand.word,
      a,
      b,
      clue: `我们常说的词语`,
      score: (priorityChars.has(a.char) ? 1 : 0) + (priorityChars.has(b.char) ? 1 : 0),
    });
  }

  validWords.sort((x, y) => y.score - x.score);
  const topSlice = validWords.slice(0, Math.min(14, validWords.length));
  const rotated = pickSeeded(topSlice, topSlice.length, seed * 2);

  // Pick 4 words whose combined unique characters <= 10 (keeps galaxy clean & spacious)
  const chosenWords: typeof validWords = [];
  const uniqueMap = new Map<string, CosmicCharCandidate>();

  for (const w of rotated) {
    if (chosenWords.length >= 4) break;
    const extraCount = (uniqueMap.has(w.a.char) ? 0 : 1) + (uniqueMap.has(w.b.char) ? 0 : 1);
    if (uniqueMap.size + extraCount > 10) continue;
    chosenWords.push(w);
    uniqueMap.set(w.a.char, w.a);
    uniqueMap.set(w.b.char, w.b);
  }

  // Ensure at least 8 planets in the universe for rich 3D feel
  for (const cand of pool) {
    if (uniqueMap.size >= 8) break;
    if (!uniqueMap.has(cand.char)) {
      uniqueMap.set(cand.char, cand);
    }
  }

  const planets = createPlanetNodes(Array.from(uniqueMap.values()), 6.9, seed + 5);
  const rounds: CosmicRound[] = chosenWords.map((item, idx) => ({
    id: `wl-${idx}-${item.word}`,
    mode: 'word-link',
    targetChars: [item.a.char, item.b.char],
    linkWord: item.word,
    promptTitle: `连出词语「${item.word}」`,
    promptSubtitle: `先摘「${item.a.pinyin}」，再摘「${item.b.pinyin}」 · ${item.clue}`,
    voicePrompts: [
      `词语连星！${item.clue}「${item.word}」，请先摘下「${item.a.char}」，再摘下「${item.b.char}」！`,
      `提示一下：先找读音「${item.a.pinyin}」的「${item.a.char}」字星，再找「${item.b.char}」连成「${item.word}」！`,
      `跟着金色闪烁的光圈走，就能顺利连出「${item.word}」星座啦！`,
    ],
  }));

  return {
    id: `cosmic-wl-${seed}`,
    mode: 'word-link',
    planets,
    rounds,
  };
}

const VISUAL_NEBULA_RADICAL_SYMBOLS = new Set([
  '氵', '木', '口', '讠', '亻', '艹', '扌', '女', '日', '月', '火', '山',
  '心', '足', '目', '雨', '虫', '鸟', '鱼', '米', '石', '土', '钅', '王',
  '竹', '贝', '门', '辶', '宀', '禾', '马', '车', '衤', '饣', '犭', '阝',
]);

function buildRadicalNebulaSession(pool: CosmicCharCandidate[], seed: number): CosmicSession {
  // Group candidates by radicalId
  const byRadical = new Map<number, CosmicCharCandidate[]>();
  for (const cand of pool) {
    const list = byRadical.get(cand.radicalId) ?? [];
    list.push(cand);
    byRadical.set(cand.radicalId, list);
  }

  // Prefer concrete, visually recognizable radicals with >= 4 characters for 5-6yo kids
  const visualEligible = RADICALS_FEATURED_ORDER.filter(
    (rad) =>
      VISUAL_NEBULA_RADICAL_SYMBOLS.has(rad.symbol) &&
      (byRadical.get(rad.id)?.length ?? 0) >= 4
  );
  const eligibleRadicals =
    visualEligible.length > 0
      ? visualEligible
      : RADICALS_FEATURED_ORDER.filter(
          (rad) => (byRadical.get(rad.id)?.length ?? 0) >= 4
        );
  const scoredRadicals = eligibleRadicals.map((rad, idx) => {
    const chars = byRadical.get(rad.id) ?? [];
    const activeCount = chars.filter((c) => c.role !== 'mastered').length;
    return { rad, chars, priority: activeCount * 10 - idx };
  });
  scoredRadicals.sort((a, b) => b.priority - a.priority);

  const topRadicals = scoredRadicals.slice(0, Math.min(8, scoredRadicals.length));
  const pickedEntry = topRadicals[Math.abs(seed) % Math.max(1, topRadicals.length)] ?? {
    rad: RADICALS_FEATURED_ORDER[0],
    chars: pool.slice(0, 4),
  };

  const targetRadical = pickedEntry.rad;
  const targetChars = pickedEntry.chars.slice(0, 4);
  const targetSet = new Set(targetChars.map((c) => c.char));

  // Add 5 contrasting non-matching distractors
  const distractors: CosmicCharCandidate[] = [];
  for (const cand of pool) {
    if (distractors.length >= 5) break;
    if (cand.radicalId === targetRadical.id || targetSet.has(cand.char)) continue;
    distractors.push(cand);
  }

  // Interleave target and distractor planets around the central radical nebula
  const combined: CosmicCharCandidate[] = [];
  const maxLen = Math.max(targetChars.length, distractors.length);
  for (let i = 0; i < maxLen; i++) {
    if (targetChars[i]) combined.push(targetChars[i]);
    if (distractors[i]) combined.push(distractors[i]);
  }

  const radicalCore: CosmicRound['radicalCore'] = {
    radicalId: targetRadical.id,
    symbol: targetRadical.symbol,
    name: targetRadical.name,
    pinyin: targetRadical.pinyin,
    meaningTag: targetRadical.meaningTag,
    shortMeaning: targetRadical.shortMeaning,
  };

  const planets = createPlanetNodes(combined, 7.6, seed + 11, targetRadical.id);
  const round: CosmicRound = {
    id: `rn-${targetRadical.id}-${seed}`,
    mode: 'radical-nebula',
    targetChars: targetChars.map((c) => c.char),
    promptTitle: `收集 ${targetChars.length} 颗「${targetRadical.symbol} ${targetRadical.name}」字星`,
    promptSubtitle: `${targetRadical.meaningTag} · 把带有「${targetRadical.symbol}」的生字送进中央星云`,
    voicePrompts: [
      `「${targetRadical.name}」星云饿啦！快在宇宙里找出 ${targetChars.length} 颗和「${targetRadical.meaningTag}」有关、带着「${targetRadical.symbol}」偏旁的字星送给它！`,
      `仔细看看每个汉字的左边或上边，找找藏着「${targetRadical.symbol}」的小星球哦！`,
      `看，亮起金色指引光环的就是「${targetRadical.name}」的家族字星，快摘下它吧！`,
    ],
    radicalCore,
  };

  return {
    id: `cosmic-rn-${targetRadical.id}-${seed}`,
    mode: 'radical-nebula',
    planets,
    rounds: [round],
    radicalCore,
  };
}

/**
 * Builds a complete, deterministic 3D literacy universe session for the chosen mode,
 * synced directly with the child's LearningProgress.
 */
export function buildCosmicSession(
  mode: CosmicGameMode,
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  seed = 0,
  todayKey: string = getTodayDateKey()
): CosmicSession {
  const pool = buildCosmicCharPool(progress, todayKey);
  if (mode === 'word-link') return buildWordLinkSession(pool, seed);
  if (mode === 'radical-nebula') return buildRadicalNebulaSession(pool, seed);
  return buildVoiceHuntSession(pool, seed);
}

export function createInitialCosmicGameState(session: CosmicSession): CosmicGameState {
  return {
    session,
    roundIndex: 0,
    linkStepIndex: 0,
    collectedPlanetIds: [],
    completedLinks: [],
    activeAnchorPlanetId: null,
    wrongAttemptsInStep: 0,
    hintTier: 0,
    starsEarned: 0,
    streak: 0,
    maxStreak: 0,
    cleanChars: [],
    struggledChars: [],
    isVictory: false,
  };
}

export function getActiveTargetPlanetIds(state: CosmicGameState): string[] {
  if (state.isVictory) return [];
  const round = state.session.rounds[state.roundIndex];
  if (!round) return [];

  if (round.mode === 'voice-hunt') {
    const targetChar = round.targetChars[0];
    return state.session.planets.filter((p) => p.char === targetChar).map((p) => p.id);
  }

  if (round.mode === 'word-link') {
    const targetChar = round.targetChars[state.linkStepIndex];
    return state.session.planets.filter((p) => p.char === targetChar).map((p) => p.id);
  }

  // radical-nebula: any remaining uncollected target planet
  const collectedSet = new Set(state.collectedPlanetIds);
  const targetSet = new Set(round.targetChars);
  return state.session.planets
    .filter((p) => targetSet.has(p.char) && !collectedSet.has(p.id))
    .map((p) => p.id);
}

export function escalateHintTier(state: CosmicGameState): CosmicGameState {
  if (state.isVictory || state.hintTier >= 2) return state;
  return {
    ...state,
    hintTier: (state.hintTier + 1) as 1 | 2,
  };
}

/**
 * Pure state transition when the child selects (pinches or clicks) a 3D character planet.
 */
export function evaluatePlanetSelection(
  state: CosmicGameState,
  planetId: string
): CosmicSelectionOutcome {
  const planet = state.session.planets.find((p) => p.id === planetId);
  if (!planet) {
    throw new Error(`Unknown planet id: ${planetId}`);
  }

  const round = state.session.rounds[state.roundIndex];
  if (!round || state.isVictory) {
    return {
      nextState: state,
      kind: 'already-collected',
      pickedPlanet: planet,
      speechText: `这颗「${planet.char}」字星已经点亮啦！`,
      feedbackBanner: `「${planet.char}」已收集`,
    };
  }

  // Already collected in radical-nebula or voice-hunt
  if (
    round.mode !== 'word-link' &&
    state.collectedPlanetIds.includes(planet.id)
  ) {
    return {
      nextState: state,
      kind: 'already-collected',
      pickedPlanet: planet,
      speechText: `「${planet.char}」已经收进宝箱啦，看看别的星球吧！`,
      feedbackBanner: `「${planet.char}」已经摘过啦`,
    };
  }

  const validTargetIds = getActiveTargetPlanetIds(state);
  const isCorrect = validTargetIds.includes(planet.id);

  if (!isCorrect) {
    const nextWrong = state.wrongAttemptsInStep + 1;
    const nextHintTier = Math.min(2, Math.max(state.hintTier, nextWrong)) as 0 | 1 | 2;
    const targetChar =
      round.mode === 'word-link'
        ? round.targetChars[state.linkStepIndex]
        : round.targetChars.find(
            (ch) =>
              !state.session.planets.some(
                (p) => p.char === ch && state.collectedPlanetIds.includes(p.id)
              )
          ) ?? round.targetChars[0];
    const struggledChars =
      nextWrong >= 2 && targetChar && !state.struggledChars.includes(targetChar)
        ? [...state.struggledChars, targetChar]
        : state.struggledChars;

    const spotlightPlanetId = nextHintTier >= 2 ? validTargetIds[0] : undefined;
    const gentleSpeech = `这是「${planet.word}」的「${planet.char}」哦，再试试！${round.voicePrompts[nextHintTier]}`;

    return {
      nextState: {
        ...state,
        wrongAttemptsInStep: nextWrong,
        hintTier: nextHintTier,
        streak: 0,
        struggledChars,
      },
      kind: 'wrong',
      pickedPlanet: planet,
      speechText: gentleSpeech,
      feedbackBanner: `刚才点到的是「${planet.char}（${planet.word}）」，再来一次！`,
      spotlightPlanetId,
    };
  }

  // Correct hit!
  const nextStreak = state.streak + 1;
  const nextMaxStreak = Math.max(state.maxStreak, nextStreak);
  const wasClean = state.wrongAttemptsInStep === 0;
  const cleanChars =
    wasClean && !state.cleanChars.includes(planet.char)
      ? [...state.cleanChars, planet.char]
      : state.cleanChars;

  // Mode 1: voice-hunt
  if (round.mode === 'voice-hunt') {
    const collectedPlanetIds = [...state.collectedPlanetIds, planet.id];
    const isLastRound = state.roundIndex + 1 >= state.session.rounds.length;
    const nextState: CosmicGameState = {
      ...state,
      roundIndex: isLastRound ? state.roundIndex : state.roundIndex + 1,
      collectedPlanetIds,
      wrongAttemptsInStep: 0,
      hintTier: 0,
      starsEarned: state.starsEarned + 1,
      streak: nextStreak,
      maxStreak: nextMaxStreak,
      cleanChars,
      isVictory: isLastRound,
    };
    return {
      nextState,
      kind: isLastRound ? 'victory' : 'correct-round',
      pickedPlanet: planet,
      speechText: isLastRound
        ? `太棒啦！找到「${planet.word}」的「${planet.char}」！所有生字星都点亮啦，小宇航员通关成功！`
        : `答对啦！「${planet.word}」的「${planet.char}」！准备迎接下一颗星球！`,
      feedbackBanner: `摘星成功：${planet.char}（${planet.word}）`,
    };
  }

  // Mode 2: word-link (2-step sequence per round)
  if (round.mode === 'word-link') {
    if (state.linkStepIndex === 0) {
      const nextChar = round.targetChars[1];
      const nextState: CosmicGameState = {
        ...state,
        linkStepIndex: 1,
        activeAnchorPlanetId: planet.id,
        wrongAttemptsInStep: 0,
        hintTier: 0,
        streak: nextStreak,
        maxStreak: nextMaxStreak,
        cleanChars,
      };
      return {
        nextState,
        kind: 'correct-step',
        pickedPlanet: planet,
        speechText: `真棒！摘到「${planet.char}」啦，再找到「${nextChar}」，连成「${round.linkWord}」！`,
        feedbackBanner: `已锁定「${planet.char}」，快找下一颗「${nextChar}」连成「${round.linkWord}」`,
      };
    }

    // Completed 2nd char of the word!
    const anchorId = state.activeAnchorPlanetId ?? planet.id;
    const completedLinks: Array<[string, string]> = [
      ...state.completedLinks,
      [anchorId, planet.id],
    ];
    const isLastRound = state.roundIndex + 1 >= state.session.rounds.length;
    const nextState: CosmicGameState = {
      ...state,
      roundIndex: isLastRound ? state.roundIndex : state.roundIndex + 1,
      linkStepIndex: 0,
      activeAnchorPlanetId: null,
      completedLinks,
      wrongAttemptsInStep: 0,
      hintTier: 0,
      starsEarned: state.starsEarned + 1,
      streak: nextStreak,
      maxStreak: nextMaxStreak,
      cleanChars,
      isVictory: isLastRound,
    };
    return {
      nextState,
      kind: isLastRound ? 'victory' : 'correct-round',
      pickedPlanet: planet,
      speechText: isLastRound
        ? `太厉害啦！「${round.linkWord}」星座点亮啦！整片词语星空都被你点亮啦！`
        : `太厉害啦！「${round.linkWord}」星座点亮啦！继续连下一个词语吧！`,
      feedbackBanner: `点亮星座：「${round.linkWord}」`,
    };
  }

  // Mode 3: radical-nebula (collect all 4 matching-radical planets into central core)
  const collectedPlanetIds = [...state.collectedPlanetIds, planet.id];
  const remaining = round.targetChars.length - collectedPlanetIds.length;
  const isFinished = remaining <= 0;

  const nextState: CosmicGameState = {
    ...state,
    collectedPlanetIds,
    wrongAttemptsInStep: 0,
    hintTier: 0,
    starsEarned: state.starsEarned + 1,
    streak: nextStreak,
    maxStreak: nextMaxStreak,
    cleanChars,
    isVictory: isFinished,
  };

  return {
    nextState,
    kind: isFinished ? 'victory' : 'correct-step',
    pickedPlanet: planet,
    speechText: isFinished
      ? `收进星云啦！${planet.formula}，「${planet.word}」！所有「${round.radicalCore?.name}」字星都回家啦，恭喜通关！`
      : `收进星云啦！${planet.formula}，「${planet.word}」！还差 ${remaining} 颗同偏旁字星！`,
    feedbackBanner: isFinished
      ? `「${round.radicalCore?.name}」星云满能量通关！`
      : `吸收成功：${planet.formula}（还差 ${remaining} 颗）`,
  };
}

/**
 * Writes the finished cosmic session back into LearningProgress:
 * - Cleanly recognized characters advance/initialize Ebbinghaus charMemory and sync recognizedChars.
 * - Struggled characters (missed >= 2 times) are flagged with needsExtraReview for resurfacing.
 * - Records today's check-in date.
 */
export function applyCosmicSessionToProgress(
  progress: LearningProgress,
  cleanChars: string[],
  struggledChars: string[],
  todayKey: string = getTodayDateKey()
): LearningProgress {
  const previouslyRecognizedSet = new Set(progress.recognizedChars);
  const recognizedSet = new Set(progress.recognizedChars);
  const nextMemory: Record<string, CharMemoryRecord> = { ...(progress.charMemory ?? {}) };
  const storyCount = progress.completedStoryCount ?? 0;

  for (const ch of cleanChars) {
    if (!CHAR_MAP.has(ch)) continue;
    recognizedSet.add(ch);
    const existing = nextMemory[ch];
    if (existing) {
      const nextStage = Math.min(4, existing.stage + 1) as CharMemoryStage;
      const meta = MEMORY_STAGE_META[nextStage];
      nextMemory[ch] = {
        ...existing,
        stage: nextStage,
        exposures: existing.exposures + 1,
        lastReviewedAt: todayKey,
        lastReadStoryCount: storyCount,
        nextDueStoryCount: storyCount + meta.storyGap,
        nextDueDate: addDaysToDateKey(todayKey, meta.dayGap),
        needsExtraReview: false,
        source: existing.source && existing.source !== 'manual' ? existing.source : 'cosmic',
      };
    } else if (!previouslyRecognizedSet.has(ch)) {
      const meta = MEMORY_STAGE_META[1];
      nextMemory[ch] = {
        char: ch,
        stage: 1,
        exposures: 1,
        lastReadStoryCount: storyCount,
        lastReviewedAt: todayKey,
        nextDueStoryCount: storyCount + meta.storyGap,
        nextDueDate: addDaysToDateKey(todayKey, meta.dayGap),
        needsExtraReview: false,
        source: 'cosmic',
      };
    }
  }

  const cleanSet = new Set(cleanChars);

  for (const ch of struggledChars) {
    if (!CHAR_MAP.has(ch)) continue;
    recognizedSet.delete(ch);
    const existing = nextMemory[ch];
    nextMemory[ch] = {
      char: ch,
      stage: 1,
      exposures: existing ? existing.exposures : 0,
      lastReadStoryCount: storyCount,
      lastReviewedAt: todayKey,
      nextDueStoryCount: storyCount + 1,
      nextDueDate: todayKey,
      needsExtraReview: true,
      source: existing?.source ?? 'story',
    };
  }

  const nextMistakes = (progress.mistakeChars ?? []).filter((ch) => !cleanSet.has(ch));

  return {
    ...progress,
    recognizedChars: Array.from(recognizedSet),
    mistakeChars: nextMistakes,
    charMemory: nextMemory,
    checkInDates: recordActivityDate(progress.checkInDates, todayKey),
  };
}
