import type {
  BedtimeStory,
  CharacterItem,
  CharacterLearningMethod,
  LearningProgress,
  RadicalItem,
} from '../types/literacy';
import { getCharactersForRadical } from '../data/characters300';
import { RADICALS_FEATURED_ORDER } from '../data/radicals80';
import {
  CHARACTER_METHOD_ORDER,
  getCharacterMethodProfile,
} from './characterMethodEngine';
import { getTodayDateKey } from './literacyEngine';
import { getCharMemoryStatus, type CharMemoryStatus } from './memoryEngine';

export type GlobalCharBucket = 'needs-review' | 'due-review' | 'unknown' | 'consolidating' | 'mastered';

/**
 * Returns true if the character is already recognized in the global vocab
 * (including Lv1–Lv3 consolidating / next-story due-review characters and Lv4 / manually mastered).
 */
export function isGlobalCharKnownBucket(bucket: GlobalCharBucket): boolean {
  return bucket === 'mastered' || bucket === 'consolidating' || bucket === 'due-review';
}

export interface ClassifiedCharacter {
  item: CharacterItem;
  bucket: GlobalCharBucket;
  status: CharMemoryStatus;
  badgeLabel: string;
}

export interface GlobalVocabSnapshot {
  /** Characters flagged stuck or in mistakeChars (highest learning priority) */
  needsReviewItems: ClassifiedCharacter[];
  /** Consolidating Lv1-Lv3 characters that are currently due for review */
  dueReviewItems: ClassifiedCharacter[];
  /** Brand-new characters not yet recognized */
  unknownItems: ClassifiedCharacter[];
  /** Consolidating Lv1-Lv3 characters not yet due */
  consolidatingNotDueItems: ClassifiedCharacter[];
  /** Mastered characters (Lv4 or manually recognized) */
  masteredItems: ClassifiedCharacter[];
  /** Fast lookup sets for cross-module consistency */
  masteredSet: Set<string>;
  effectivelyKnownSet: Set<string>;
  unlearnedSet: Set<string>;
  needsReviewSet: Set<string>;
  dueReviewSet: Set<string>;
  /** Counts within the 800-char catalog */
  totalCatalog: number;
  knownCount: number;
  /** Pre-known chars marked via 快速筛查 / 拍照录已认 (exempt from Ebbinghaus review) */
  screenedKnownCount: number;
  /** App-learned chars currently recognized (consolidating Lv1–Lv3 + graduated Lv4) */
  appLearnedCount: number;
  /** App-learned chars that graduated to Lv4 已稳固 */
  appLearnedMasteredCount: number;
  unknownCount: number;
  consolidatingCount: number;
  dueReviewCount: number;
  needsReviewCount: number;
  masteredCount: number;
  allMastered: boolean;
}

/**
 * Classifies a single character using ONE unified rule across the entire application:
 * - needs-review: charMemory.needsExtraReview OR in mistakeChars (must relearn, NOT known)
 * - due-review: Lv1-Lv3 consolidating and due for next story / today
 * - consolidating: Lv1-Lv3 consolidating and not yet due (temporarily known)
 * - mastered: Lv4 or manually marked in recognizedChars (without active review/mistake flag)
 * - unknown: not in recognizedChars and no active memory record
 */
export function classifyCharacterGlobal(
  char: string,
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  todayKey: string = getTodayDateKey()
): { bucket: GlobalCharBucket; status: CharMemoryStatus; badgeLabel: string } {
  const status = getCharMemoryStatus(char, progress, todayKey);
  const isMistake = (progress.mistakeChars ?? []).includes(char);

  if (status.kind === 'needs-review' || isMistake) {
    return {
      bucket: 'needs-review',
      status: {
        ...status,
        kind: 'needs-review',
        isDue: true,
        label: '还不熟 · 重点复现',
        shortTag: '重点复现',
      },
      badgeLabel: '重点复现',
    };
  }

  if (status.kind === 'consolidating') {
    if (status.isDue) {
      return {
        bucket: 'due-review',
        status,
        badgeLabel: '到期复习',
      };
    }
    return {
      bucket: 'consolidating',
      status,
      badgeLabel: status.shortTag,
    };
  }

  if (status.kind === 'mastered') {
    return {
      bucket: 'mastered',
      status,
      badgeLabel: '已会',
    };
  }

  return {
    bucket: 'unknown',
    status,
    badgeLabel: '待学生字',
  };
}

/**
 * Single Source of Truth snapshot over the 800-character catalog.
 * Every module (学习总览, 80偏旁, 800字库, 识字阅读, 拼写工坊, 星际识字, 打印中心)
 * derives known/unknown/due-review sets from this exact classification.
 */
export function buildGlobalVocabSnapshot(
  catalog: CharacterItem[],
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  todayKey: string = getTodayDateKey()
): GlobalVocabSnapshot {
  const needsReviewItems: ClassifiedCharacter[] = [];
  const dueReviewItems: ClassifiedCharacter[] = [];
  const unknownItems: ClassifiedCharacter[] = [];
  const consolidatingNotDueItems: ClassifiedCharacter[] = [];
  const masteredItems: ClassifiedCharacter[] = [];

  const masteredSet = new Set<string>();
  const effectivelyKnownSet = new Set<string>();
  const unlearnedSet = new Set<string>();
  const needsReviewSet = new Set<string>();
  const dueReviewSet = new Set<string>();

  for (const item of catalog) {
    const { bucket, status, badgeLabel } = classifyCharacterGlobal(item.char, progress, todayKey);
    const classified: ClassifiedCharacter = { item, bucket, status, badgeLabel };

    switch (bucket) {
      case 'needs-review':
        needsReviewItems.push(classified);
        needsReviewSet.add(item.char);
        unlearnedSet.add(item.char);
        break;
      case 'due-review':
        dueReviewItems.push(classified);
        dueReviewSet.add(item.char);
        break;
      case 'unknown':
        unknownItems.push(classified);
        unlearnedSet.add(item.char);
        break;
      case 'consolidating':
        consolidatingNotDueItems.push(classified);
        effectivelyKnownSet.add(item.char);
        break;
      case 'mastered':
        masteredItems.push(classified);
        masteredSet.add(item.char);
        effectivelyKnownSet.add(item.char);
        break;
    }
  }

  let screenedKnownCount = 0;
  let appLearnedMasteredCount = 0;
  for (const m of masteredItems) {
    if (m.status.origin === 'app-learned') {
      appLearnedMasteredCount += 1;
    } else {
      screenedKnownCount += 1;
    }
  }

  const consolidatingCount =
    needsReviewItems.length + dueReviewItems.length + consolidatingNotDueItems.length;
  const appLearnedCount =
    dueReviewItems.length + consolidatingNotDueItems.length + appLearnedMasteredCount;
  const knownCount = masteredItems.length + dueReviewItems.length + consolidatingNotDueItems.length;
  const allMastered =
    needsReviewItems.length === 0 && dueReviewItems.length === 0 && unknownItems.length === 0;

  return {
    needsReviewItems,
    dueReviewItems,
    unknownItems,
    consolidatingNotDueItems,
    masteredItems,
    masteredSet,
    effectivelyKnownSet,
    unlearnedSet,
    needsReviewSet,
    dueReviewSet,
    totalCatalog: catalog.length,
    knownCount,
    screenedKnownCount,
    appLearnedCount,
    appLearnedMasteredCount,
    unknownCount: unknownItems.length + needsReviewItems.length,
    consolidatingCount,
    dueReviewCount: needsReviewItems.length + dueReviewItems.length,
    needsReviewCount: needsReviewItems.length,
    masteredCount: masteredItems.length,
    allMastered,
  };
}

export interface GlobalTodayTargetItem {
  item: CharacterItem;
  bucket: GlobalCharBucket;
  badgeLabel: string;
}

export interface GlobalTodayTargetsResult {
  targets: GlobalTodayTargetItem[];
  mode: 'study' | 'all-mastered';
  remainingUnknownCount: number;
  dueReviewCount: number;
}

/**
 * Picks today's target characters strictly from truly unlearned characters in the global queue:
 * Priority: 1) needs-review (stuck/mistake, NOT recognized) -> 2) unknown (brand new, NOT recognized).
 * Never surfaces already-recognized characters (neither mastered nor Lv1–Lv3 story-consolidating
 * `due-review` chars, which are already scheduled in `planNextStoryRecipe`) while any unlearned
 * characters remain in the 800-char catalog.
 */
export function pickGlobalTodayTargets(
  catalog: CharacterItem[],
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  count = 5,
  todayKey: string = getTodayDateKey()
): GlobalTodayTargetsResult {
  const safeCount = Math.max(1, Math.min(10, count));
  const snapshot = buildGlobalVocabSnapshot(catalog, progress, todayKey);

  const studyQueue: GlobalTodayTargetItem[] = [
    ...snapshot.needsReviewItems.map((c) => ({
      item: c.item,
      bucket: c.bucket,
      badgeLabel: c.badgeLabel,
    })),
    ...snapshot.unknownItems.map((c) => ({
      item: c.item,
      bucket: c.bucket,
      badgeLabel: c.badgeLabel,
    })),
  ];

  if (studyQueue.length > 0) {
    return {
      targets: studyQueue.slice(0, safeCount),
      mode: 'study',
      remainingUnknownCount: snapshot.unknownCount,
      dueReviewCount: snapshot.dueReviewCount,
    };
  }

  // Only when every character in the 800-char catalog is already recognized
  const reviewFallback = [
    ...snapshot.dueReviewItems,
    ...snapshot.consolidatingNotDueItems,
    ...snapshot.masteredItems,
  ]
    .slice(0, safeCount)
    .map((c) => ({
      item: c.item,
      bucket: c.bucket,
      badgeLabel: '温故复习',
    }));

  return {
    targets: reviewFallback,
    mode: 'all-mastered',
    remainingUnknownCount: 0,
    dueReviewCount: snapshot.dueReviewCount,
  };
}

export interface RadicalStudyRecommendation {
  radical: RadicalItem;
  /** Characters belonging to this radical that are NOT yet mastered (unknown / needs-review / due) */
  unlearnedChars: CharacterItem[];
  /** All characters associated with this radical */
  allChars: CharacterItem[];
  knownCount: number;
  totalCount: number;
  allKnown: boolean;
  /** Count of radicals across all 80 that still have at least 1 unlearned character */
  radicalsRemainingCount: number;
  /** Count of radicals across all 80 that are manually mastered OR have all chars already known */
  radicalsEffectivelyMasteredCount: number;
}

/**
 * Picks today's recommended radical using the unified global character state:
 * - Automatically skips radicals whose characters are ALL already known (even if the user
 *   never manually ticked `masteredRadicals`).
 * - Surfaces the radical's UNLEARNED characters first instead of hardcoded already-known examples.
 */
export function pickGlobalRecommendedRadical(
  progress: Pick<
    LearningProgress,
    'masteredRadicals' | 'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  radicalsOrdered: RadicalItem[] = RADICALS_FEATURED_ORDER,
  todayKey: string = getTodayDateKey()
): RadicalStudyRecommendation {
  const masteredRadicalSet = new Set(progress.masteredRadicals);

  let radicalsRemainingCount = 0;
  let radicalsEffectivelyMasteredCount = 0;

  interface EvaluatedRadical {
    radical: RadicalItem;
    allChars: CharacterItem[];
    unlearnedChars: CharacterItem[];
    knownCount: number;
    isManuallyMastered: boolean;
  }

  const evaluated: EvaluatedRadical[] = [];

  for (const radical of radicalsOrdered) {
    const allChars = getCharactersForRadical(radical.id);
    const unlearnedChars: CharacterItem[] = [];
    let knownCount = 0;

    for (const chItem of allChars) {
      const { bucket } = classifyCharacterGlobal(chItem.char, progress, todayKey);
      if (!isGlobalCharKnownBucket(bucket)) {
        unlearnedChars.push(chItem);
      } else {
        knownCount += 1;
      }
    }

    const isManuallyMastered = masteredRadicalSet.has(radical.id);
    if (unlearnedChars.length > 0) {
      radicalsRemainingCount += 1;
    }
    if (isManuallyMastered || (allChars.length > 0 && unlearnedChars.length === 0)) {
      radicalsEffectivelyMasteredCount += 1;
    }

    evaluated.push({
      radical,
      allChars,
      unlearnedChars,
      knownCount,
      isManuallyMastered,
    });
  }

  // Priority 1: unmastered radical that still has unlearned/due characters
  // Priority 2: any radical that still has unlearned/due characters (even if manually ticked mastered)
  // Priority 3: first unmastered radical
  // Priority 4: first radical (all mastered review)
  const chosen =
    evaluated.find((e) => !e.isManuallyMastered && e.unlearnedChars.length > 0) ??
    evaluated.find((e) => e.unlearnedChars.length > 0) ??
    evaluated.find((e) => !e.isManuallyMastered) ??
    evaluated[0];

  return {
    radical: chosen.radical,
    unlearnedChars: chosen.unlearnedChars,
    allChars: chosen.allChars,
    knownCount: chosen.knownCount,
    totalCount: chosen.allChars.length,
    allKnown: chosen.unlearnedChars.length === 0,
    radicalsRemainingCount,
    radicalsEffectivelyMasteredCount,
  };
}

export interface MethodVocabBreakdown {
  method: CharacterLearningMethod;
  totalCount: number;
  knownCount: number;
  unknownCount: number;
  /** Up to `previewLimit` UNLEARNED characters for this method (never hardcoded known examples) */
  unlearnedPreviewChars: string[];
}

/**
 * Computes per-method counts and dynamic UNLEARNED preview characters from the unified global dataset.
 */
export function buildMethodVocabBreakdown(
  catalog: CharacterItem[],
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  previewLimit = 3,
  todayKey: string = getTodayDateKey()
): Record<CharacterLearningMethod, MethodVocabBreakdown> {
  const result = {} as Record<CharacterLearningMethod, MethodVocabBreakdown>;

  for (const method of CHARACTER_METHOD_ORDER) {
    result[method] = {
      method,
      totalCount: 0,
      knownCount: 0,
      unknownCount: 0,
      unlearnedPreviewChars: [],
    };
  }

  for (const item of catalog) {
    const method = getCharacterMethodProfile(item.char, item).method;
    const entry = result[method];
    entry.totalCount += 1;

    const { bucket } = classifyCharacterGlobal(item.char, progress, todayKey);
    if (!isGlobalCharKnownBucket(bucket)) {
      entry.unknownCount += 1;
      if (entry.unlearnedPreviewChars.length < previewLimit) {
        entry.unlearnedPreviewChars.push(item.char);
      }
    } else {
      entry.knownCount += 1;
    }
  }

  return result;
}

export interface PrintableStoryRecommendation {
  story: BedtimeStory | null;
  unlearnedTargetCount: number;
  isReviewOnly: boolean;
}

/**
 * Picks the most relevant existing story on the bookshelf for quick printing:
 * - Prefers an unsettled story that still contains unlearned or due-review target characters.
 * - Avoids recommending an already-settled or fully-known story as "new".
 */
export function pickRecommendedPrintableStory(
  stories: BedtimeStory[],
  activeStoryId: string | undefined,
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  todayKey: string = getTodayDateKey()
): PrintableStoryRecommendation {
  if (stories.length === 0) {
    return { story: null, unlearnedTargetCount: 0, isReviewOnly: true };
  }

  const countUnlearnedTargets = (story: BedtimeStory): number => {
    let count = 0;
    for (const ch of story.targetChars) {
      const { bucket } = classifyCharacterGlobal(ch, progress, todayKey);
      if (!isGlobalCharKnownBucket(bucket)) {
        count += 1;
      }
    }
    return count;
  };

  const active = activeStoryId ? stories.find((s) => s.id === activeStoryId) : undefined;
  const ordered = active ? [active, ...stories.filter((s) => s.id !== active.id)] : stories;

  // 1. Unsettled story with at least 1 unlearned/due target character
  for (const story of ordered) {
    if (!story.settledAt) {
      const unlearned = countUnlearnedTargets(story);
      if (unlearned > 0) {
        return { story, unlearnedTargetCount: unlearned, isReviewOnly: false };
      }
    }
  }

  // 2. Any story (even settled) that still has unlearned/due target characters
  for (const story of ordered) {
    const unlearned = countUnlearnedTargets(story);
    if (unlearned > 0) {
      return { story, unlearnedTargetCount: unlearned, isReviewOnly: false };
    }
  }

  // 3. All stories on the bookshelf only contain already-known target characters
  return {
    story: ordered[0],
    unlearnedTargetCount: 0,
    isReviewOnly: true,
  };
}
