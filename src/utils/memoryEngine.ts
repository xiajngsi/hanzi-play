import type {
  BedtimeStory,
  CharacterItem,
  CharMemoryRecord,
  CharMemorySource,
  CharMemoryStage,
  CharRecognitionOrigin,
  LearningProgress,
} from '../types/literacy';
import { getTodayDateKey, recordActivityDate } from './literacyEngine';

export interface MemoryStageMeta {
  stage: CharMemoryStage;
  shortLabel: string;
  badgeText: string;
  storyGap: number;
  dayGap: number;
  description: string;
}

/**
 * 4-Level Ebbinghaus-aligned Spaced Repetition Schedule for Print-First Early Literacy:
 * - Lv1 (初识): seen in 1 finished story -> resurfaces in the very next story (+1 story or +1 day)
 * - Lv2 (巩固中): reinforced in 2nd story -> resurfaces after 2 stories (+2 stories or +3 days)
 * - Lv3 (熟悉): reinforced in 3rd story -> final consolidation after 4 stories (+4 stories or +7 days)
 * - Lv4 (已稳固): mastered after 4+ readings -> long-term retention, no forced resurfacing
 */
export const MEMORY_STAGE_META: Record<CharMemoryStage, MemoryStageMeta> = {
  1: {
    stage: 1,
    shortLabel: '初识',
    badgeText: '初识 Lv1',
    storyGap: 1,
    dayGap: 1,
    description: '刚在绘本里认识，下篇（或次日）自动安排第2次复现',
  },
  2: {
    stage: 2,
    shortLabel: '巩固中',
    badgeText: '巩固中 Lv2',
    storyGap: 2,
    dayGap: 3,
    description: '已复现巩固，隔 2 篇（或 3 天后）再次安排回顾',
  },
  3: {
    stage: 3,
    shortLabel: '熟悉',
    badgeText: '熟悉 Lv3',
    storyGap: 4,
    dayGap: 7,
    description: '基本熟悉，隔 4 篇（或 7 天后）做一次长效稳固',
  },
  4: {
    stage: 4,
    shortLabel: '已稳固',
    badgeText: '已稳固',
    storyGap: 999,
    dayGap: 999,
    description: '经过多轮语境复现，已形成长期稳固记忆',
  },
};

export function addDaysToDateKey(dateKey: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month, day));
  dt.setUTCDate(dt.getUTCDate() + days);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export type CharMemoryStatusKind = 'unseen' | 'needs-review' | 'consolidating' | 'mastered';

export interface CharMemoryStatus {
  kind: CharMemoryStatusKind;
  stage: 0 | CharMemoryStage;
  /** Distinguishes 'screened' (快速筛查/拍照录已认, 免复习) vs 'app-learned' (站内阅读/游戏/描红新学, 进艾宾浩斯) */
  origin?: CharRecognitionOrigin;
  /** True only when the character participates in the active Ebbinghaus spaced-repetition queue */
  inEbbinghaus: boolean;
  label: string;
  shortTag: string;
  isDue: boolean;
  record?: CharMemoryRecord;
}

/**
 * Returns true if the character is a pre-screened / baseline known character
 * (marked via 快速筛查已认字 / 拍照识图录已认) and therefore EXEMPT from Ebbinghaus review.
 */
export function isScreenedKnownChar(
  char: string,
  progress: Pick<LearningProgress, 'recognizedChars' | 'charMemory'>
): boolean {
  const rec = (progress.charMemory ?? {})[char];
  if (rec && rec.source !== 'manual') return false;
  return progress.recognizedChars.includes(char);
}

/**
 * Resolves the unified memory status for any character while strictly separating:
 * 1) Screened-known chars (快速筛查 / 拍照录已认): exempt from Ebbinghaus spaced-repetition review (`inEbbinghaus: false`).
 * 2) App-learned chars (站内阅读 / 星际识字 / 描红拼字): tracked along the 4-stage Ebbinghaus curve (`Lv1 -> Lv4`).
 */
export function getCharMemoryStatus(
  char: string,
  progress: Pick<LearningProgress, 'recognizedChars' | 'charMemory' | 'completedStoryCount'>,
  todayKey: string = getTodayDateKey()
): CharMemoryStatus {
  const memoryMap = progress.charMemory ?? {};
  const record = memoryMap[char];
  const currentStoryCount = progress.completedStoryCount ?? 0;
  const isRecognized = progress.recognizedChars.includes(char);

  if (record) {
    if (record.needsExtraReview) {
      return {
        kind: 'needs-review',
        stage: record.stage,
        origin: 'app-learned',
        inEbbinghaus: true,
        label: '还不熟 · 下篇优先复现',
        shortTag: '重点复现',
        isDue: true,
        record,
      };
    }

    // Defensive guard: legacy 'manual' records are screened-known and NEVER enter Ebbinghaus review
    if (record.source === 'manual') {
      return {
        kind: 'mastered',
        stage: 4,
        origin: 'screened',
        inEbbinghaus: false,
        label: '筛查已认（免复习）',
        shortTag: '筛查已认',
        isDue: false,
        record,
      };
    }

    if (record.stage >= 4) {
      return {
        kind: 'mastered',
        stage: 4,
        origin: 'app-learned',
        inEbbinghaus: false,
        label: '站内学成 · 已稳固',
        shortTag: '站内学成',
        isDue: false,
        record,
      };
    }

    // Due for the NEXT story (nextStoryCount = currentStoryCount + 1) or calendar date reached
    const nextStoryNumber = currentStoryCount + 1;
    const isDue =
      nextStoryNumber >= record.nextDueStoryCount || todayKey >= record.nextDueDate;
    const meta = MEMORY_STAGE_META[record.stage];

    return {
      kind: 'consolidating',
      stage: record.stage,
      origin: 'app-learned',
      inEbbinghaus: true,
      label: isDue ? `站内新学 ${meta.badgeText} · 待下篇复习` : `站内新学 ${meta.badgeText} · 巩固中`,
      shortTag: isDue ? `${meta.shortLabel}·待复现` : meta.badgeText,
      isDue,
      record,
    };
  }

  if (isRecognized) {
    return {
      kind: 'mastered',
      stage: 4,
      origin: 'screened',
      inEbbinghaus: false,
      label: '筛查已认（免复习）',
      shortTag: '筛查已认',
      isDue: false,
    };
  }

  return {
    kind: 'unseen',
    stage: 0,
    inEbbinghaus: false,
    label: '待学生字',
    shortTag: '待学',
    isDue: false,
  };
}

/**
 * Records a character learned INSIDE the app (e.g., 描红通关, 故事单字学会, 字族拼字)
 * into the Ebbinghaus spaced-repetition schedule (Lv1 -> Lv4).
 * If the character was ALREADY pre-screened as known (`screened`), it is preserved as
 * `screened` and NEVER demoted into Ebbinghaus review.
 */
export function recordAppLearnedChar(
  progress: LearningProgress,
  char: string,
  source: Exclude<CharMemorySource, 'manual'> = 'practice',
  todayKey: string = getTodayDateKey()
): LearningProgress {
  if (char.length !== 1) return progress;
  const nextMemory: Record<string, CharMemoryRecord> = { ...(progress.charMemory ?? {}) };
  const existing = nextMemory[char];
  const wasScreened = isScreenedKnownChar(char, progress);
  const currentStoryCount = progress.completedStoryCount ?? 0;

  // Already pre-screened as known before using the app -> keep exempt from Ebbinghaus!
  if (wasScreened && !existing?.needsExtraReview) {
    return {
      ...progress,
      mistakeChars: progress.mistakeChars.filter((c) => c !== char),
    };
  }

  if (!existing || existing.needsExtraReview) {
    const meta = MEMORY_STAGE_META[1];
    nextMemory[char] = {
      char,
      stage: 1,
      exposures: existing ? existing.exposures + 1 : 1,
      lastReadStoryCount: currentStoryCount,
      lastReviewedAt: todayKey,
      nextDueStoryCount: currentStoryCount + meta.storyGap,
      nextDueDate: addDaysToDateKey(todayKey, meta.dayGap),
      source,
    };
  } else if (existing.stage < 4) {
    const nextStage = Math.min(4, existing.stage + 1) as CharMemoryStage;
    const meta = MEMORY_STAGE_META[nextStage];
    nextMemory[char] = {
      ...existing,
      stage: nextStage,
      exposures: existing.exposures + 1,
      lastReadStoryCount: currentStoryCount,
      lastReviewedAt: todayKey,
      nextDueStoryCount:
        nextStage >= 4 ? currentStoryCount + 999 : currentStoryCount + meta.storyGap,
      nextDueDate:
        nextStage >= 4
          ? addDaysToDateKey(todayKey, 365)
          : addDaysToDateKey(todayKey, meta.dayGap),
      needsExtraReview: false,
      source: existing.source && existing.source !== 'manual' ? existing.source : source,
    };
  }

  const nextRecognized = progress.recognizedChars.includes(char)
    ? progress.recognizedChars
    : [...progress.recognizedChars, char];

  return {
    ...progress,
    recognizedChars: nextRecognized,
    mistakeChars: progress.mistakeChars.filter((c) => c !== char),
    charMemory: nextMemory,
    checkInDates: recordActivityDate(progress.checkInDates, todayKey),
  };
}

/**
 * Toggles a character learned inside Reading / Workshop:
 * - If currently unknown -> marks as app-learned (enters Ebbinghaus Lv1).
 * - If currently recognized -> unmarks cleanly (removes from recognizedChars & charMemory).
 */
export function toggleAppLearnedChar(
  progress: LearningProgress,
  char: string,
  source: Exclude<CharMemorySource, 'manual'> = 'story',
  todayKey: string = getTodayDateKey()
): LearningProgress {
  if (char.length !== 1) return progress;
  if (progress.recognizedChars.includes(char)) {
    const nextMemory = { ...(progress.charMemory ?? {}) };
    delete nextMemory[char];
    return {
      ...progress,
      recognizedChars: progress.recognizedChars.filter((c) => c !== char),
      charMemory: nextMemory,
    };
  }
  return recordAppLearnedChar(progress, char, source, todayKey);
}

/**
 * Flags a previously learned (or previously screened) character as forgotten / rusty
 * during parent review: marks `needsExtraReview: true`, schedules it immediately due
 * for the next story & game, and removes it from `recognizedChars` until reinforced.
 */
export function flagCharNeedsReview(
  progress: LearningProgress,
  char: string,
  todayKey: string = getTodayDateKey()
): LearningProgress {
  if (char.length !== 1) return progress;
  const currentStoryCount = progress.completedStoryCount ?? 0;
  const nextMemory: Record<string, CharMemoryRecord> = { ...(progress.charMemory ?? {}) };
  const existing = nextMemory[char];

  nextMemory[char] = {
    char,
    stage: 1,
    exposures: Math.max(1, existing?.exposures ?? 1),
    lastReadStoryCount: currentStoryCount,
    lastReviewedAt: todayKey,
    nextDueStoryCount: currentStoryCount + 1,
    nextDueDate: todayKey,
    needsExtraReview: true,
    source:
      existing?.source && existing.source !== 'manual' ? existing.source : 'story',
  };

  const nextMistakes = progress.mistakeChars.includes(char)
    ? progress.mistakeChars
    : [...progress.mistakeChars, char];

  return {
    ...progress,
    recognizedChars: progress.recognizedChars.filter((c) => c !== char),
    mistakeChars: nextMistakes,
    charMemory: nextMemory,
    checkInDates: recordActivityDate(progress.checkInDates, todayKey),
  };
}

export interface StorySettlementSummary {
  issueNumber: number;
  newlyLearnedChars: string[];
  reinforcedChars: string[];
  masteredNowChars: string[];
  stuckChars: string[];
  defaultRecognizedChars: string[];
}

export interface StorySettlementResult {
  nextProgress: LearningProgress;
  summary: StorySettlementSummary;
}

export interface StorySettlementOptions {
  isResettlement?: boolean;
  existingIssueNumber?: number;
  previouslySettledChars?: string[];
  previouslyStuckChars?: string[];
}

/**
 * Settles a finished offline paper story reading:
 * - By default, every core character in `storyCoreChars` is assumed recognized and advances
 *   one step along the 4-level spaced-repetition curve (unseen -> Lv1 -> Lv2 -> Lv3 -> Lv4).
 * - Any character explicitly tapped by the parent in `stuckChars` is marked `needsExtraReview: true`,
 *   held at Lv1, scheduled for the very next story (`nextStoryCount + 1`), and excluded from
 *   `recognizedChars` so it stays prominently flagged as needing practice.
 * - When `options.isResettlement` is true (parent adjusts stuck chars on an already-settled story),
 *   `completedStoryCount` is NOT incremented again and unchanged default-recognized characters
 *   keep their current stage/exposures without double-advancing.
 */
export function settleCompletedStory(
  progress: LearningProgress,
  storyCoreChars: string[],
  stuckChars: string[],
  todayKey: string = getTodayDateKey(),
  options: StorySettlementOptions = {}
): StorySettlementResult {
  const uniqueCore = Array.from(new Set(storyCoreChars.filter((ch) => ch.length === 1)));
  const stuckSet = new Set(stuckChars.filter((ch) => uniqueCore.includes(ch)));
  const isResettlement = Boolean(options.isResettlement);
  const currentStoryCount = progress.completedStoryCount ?? 0;
  const nextStoryCount = isResettlement ? Math.max(1, currentStoryCount) : currentStoryCount + 1;
  const issueNumber = isResettlement
    ? options.existingIssueNumber ?? nextStoryCount
    : nextStoryCount;
  const prevSettledSet = new Set(options.previouslySettledChars ?? []);

  const nextMemory: Record<string, CharMemoryRecord> = {
    ...(progress.charMemory ?? {}),
  };
  const previouslyRecognizedSet = new Set(progress.recognizedChars);
  const recognizedSet = new Set(progress.recognizedChars);

  const newlyLearnedChars: string[] = [];
  const reinforcedChars: string[] = [];
  const masteredNowChars: string[] = [];
  const defaultRecognizedChars: string[] = [];

  for (const ch of uniqueCore) {
    const existing = nextMemory[ch];

    if (stuckSet.has(ch)) {
      recognizedSet.delete(ch);
      const alreadyStuckHere = isResettlement && Boolean(existing?.needsExtraReview);
      nextMemory[ch] = {
        char: ch,
        stage: 1,
        exposures: alreadyStuckHere
          ? Math.max(1, existing?.exposures ?? 1)
          : (existing?.exposures ?? 0) + (isResettlement && prevSettledSet.has(ch) ? 0 : 1),
        lastReadStoryCount: nextStoryCount,
        lastReviewedAt: todayKey,
        nextDueStoryCount: nextStoryCount + 1,
        nextDueDate: todayKey,
        needsExtraReview: true,
        source: 'story',
      };
      continue;
    }

    defaultRecognizedChars.push(ch);
    recognizedSet.add(ch);

    // On resettlement, preserve unchanged characters that were already settled in this story
    if (isResettlement && prevSettledSet.has(ch) && existing && !existing.needsExtraReview) {
      continue;
    }

    if (!existing) {
      // Already manually mastered before this story: preserve mastered state instead of demoting to Lv1!
      if (previouslyRecognizedSet.has(ch)) {
        reinforcedChars.push(ch);
        continue;
      }
      const meta = MEMORY_STAGE_META[1];
      newlyLearnedChars.push(ch);
      nextMemory[ch] = {
        char: ch,
        stage: 1,
        exposures: 1,
        lastReadStoryCount: nextStoryCount,
        lastReviewedAt: todayKey,
        nextDueStoryCount: nextStoryCount + meta.storyGap,
        nextDueDate: addDaysToDateKey(todayKey, meta.dayGap),
        source: 'story',
      };
    } else if (existing.needsExtraReview) {
      // Previously flagged as stuck, now read cleanly -> enter normal Lv1 cycle
      const meta = MEMORY_STAGE_META[1];
      if (isResettlement) {
        newlyLearnedChars.push(ch);
      } else {
        reinforcedChars.push(ch);
      }
      nextMemory[ch] = {
        char: ch,
        stage: 1,
        exposures: isResettlement ? Math.max(1, existing.exposures) : existing.exposures + 1,
        lastReadStoryCount: nextStoryCount,
        lastReviewedAt: todayKey,
        nextDueStoryCount: nextStoryCount + meta.storyGap,
        nextDueDate: addDaysToDateKey(todayKey, meta.dayGap),
        source: 'story',
      };
    } else {
      const nextStage: CharMemoryStage =
        existing.stage >= 4 ? 4 : ((existing.stage + 1) as CharMemoryStage);
      const meta = MEMORY_STAGE_META[nextStage];
      if (nextStage === 4 && existing.stage < 4) {
        masteredNowChars.push(ch);
      } else {
        reinforcedChars.push(ch);
      }
      nextMemory[ch] = {
        char: ch,
        stage: nextStage,
        exposures: existing.exposures + 1,
        lastReadStoryCount: nextStoryCount,
        lastReviewedAt: todayKey,
        nextDueStoryCount:
          nextStage >= 4 ? nextStoryCount + 999 : nextStoryCount + meta.storyGap,
        nextDueDate:
          nextStage >= 4 ? addDaysToDateKey(todayKey, 365) : addDaysToDateKey(todayKey, meta.dayGap),
        source: 'story',
      };
    }
  }

  const nextMistakes = (progress.mistakeChars ?? []).filter(
    (ch) => !defaultRecognizedChars.includes(ch)
  );

  const nextProgress: LearningProgress = {
    ...progress,
    recognizedChars: Array.from(recognizedSet),
    mistakeChars: nextMistakes,
    charMemory: nextMemory,
    completedStoryCount: nextStoryCount,
    checkInDates: recordActivityDate(progress.checkInDates, todayKey),
  };

  return {
    nextProgress,
    summary: {
      issueNumber,
      newlyLearnedChars,
      reinforcedChars,
      masteredNowChars,
      stuckChars: Array.from(stuckSet),
      defaultRecognizedChars,
    },
  };
}

export interface PlannedReviewChar {
  item: CharacterItem;
  reason: 'stuck' | 'due-stage';
  stage: CharMemoryStage;
  exposures: number;
  badgeLabel: string;
}

export interface NextStoryRecipe {
  nextIssueNumber: number;
  targetCount: number;
  reviewItems: PlannedReviewChar[];
  newItems: CharacterItem[];
  allTargetItems: CharacterItem[];
  reviewChars: string[];
  newChars: string[];
  knownSupportChars: string[];
  dueReviewTotal: number;
  stuckReviewTotal: number;
  unseenTotal: number;
  /** True only when every character in the catalog is already recognized */
  isAllMasteredReview: boolean;
}

function buildStoryMemoryFallbackItem(
  ch: string,
  stories?: BedtimeStory[]
): CharacterItem {
  if (stories) {
    for (const story of stories) {
      const vocab = story.vocabulary.find((v) => v.char === ch);
      if (vocab) {
        return {
          id: `story-mem-${ch}`,
          rank: 950,
          char: ch,
          pinyin: vocab.pinyin,
          radicalId: 1,
          radicalSymbol: '十',
          formula: `语境巩固：${ch}`,
          mnemonic: vocab.note || `在绘本故事中反复巩固「${ch}」字（${vocab.word}）！`,
          word: vocab.word || ch,
          theme: '高频动词',
          isDaily300: false,
        };
      }
    }
  }

  return {
    id: `story-mem-${ch}`,
    rank: 999,
    char: ch,
    pinyin: '',
    radicalId: 1,
    radicalSymbol: '十',
    formula: `语境巩固：${ch}`,
    mnemonic: `在绘本故事中反复巩固「${ch}」字，多读几遍更牢固！`,
    word: ch,
    theme: '高频动词',
    isDaily300: false,
  };
}

/**
 * Builds the next printable story's Ebbinghaus character recipe (strictly <= 5 chars):
 * - Priority 1 (Review Quota, up to 1-2 chars): `needsExtraReview` (stuck) chars first,
 *   then due app-learned `Lv1-Lv3` consolidating chars sorted by earliest due story / lowest stage.
 *   Screened-known (`manual`) chars are NEVER included in Ebbinghaus review.
 * - Priority 2 (New Quota, filling up to `targetCount`, strictly <= 5): unrecognized characters
 *   (`!recognizedSet.has(char)`) from the 800-char catalog, shifted cleanly by `batchIndex`.
 * - Familiar Support Pool: recognized characters (`Lv1-Lv4` + manually screened) passed to the
 *   story generator so 75%+ of the story stays within comprehensible input.
 */
export function planNextStoryRecipe(
  catalog: CharacterItem[],
  progress: LearningProgress,
  options: {
    targetCount?: number;
    batchIndex?: number;
    todayKey?: string;
    knownLimit?: number;
    stories?: BedtimeStory[];
  } = {}
): NextStoryRecipe {
  const safeTargetCount = Math.max(1, Math.min(5, options.targetCount ?? 5));
  const batchIndex = options.batchIndex ?? 0;
  const todayKey = options.todayKey ?? getTodayDateKey();
  const knownLimit = options.knownLimit ?? 55;

  const currentStoryCount = progress.completedStoryCount ?? 0;
  const nextIssueNumber = currentStoryCount + 1;
  const catalogByChar = new Map(catalog.map((item) => [item.char, item]));
  const memoryMap = progress.charMemory ?? {};
  const recognizedSet = new Set(progress.recognizedChars);

  const dueCandidates: Array<{
    item: CharacterItem;
    record: CharMemoryRecord;
    isStuck: boolean;
  }> = [];

  const dueCandidateCharSet = new Set<string>();
  for (const [ch, rec] of Object.entries(memoryMap)) {
    // Screened-known characters ('manual') are NEVER scheduled for Ebbinghaus spaced-repetition review
    if (rec.source === 'manual' && !rec.needsExtraReview) continue;
    const item = catalogByChar.get(ch) ?? buildStoryMemoryFallbackItem(ch, options.stories);
    if (rec.needsExtraReview) {
      dueCandidates.push({ item, record: rec, isStuck: true });
      dueCandidateCharSet.add(ch);
      continue;
    }
    if (rec.stage >= 1 && rec.stage < 4) {
      const isDue = nextIssueNumber >= rec.nextDueStoryCount || todayKey >= rec.nextDueDate;
      if (isDue) {
        dueCandidates.push({ item, record: rec, isStuck: false });
        dueCandidateCharSet.add(ch);
      }
    }
  }

  for (const ch of progress.mistakeChars ?? []) {
    if (dueCandidateCharSet.has(ch)) continue;
    // If a char was later marked recognized without needsExtraReview, don't force it back
    if (recognizedSet.has(ch) && !memoryMap[ch]?.needsExtraReview) continue;
    const item = catalogByChar.get(ch) ?? buildStoryMemoryFallbackItem(ch, options.stories);
    dueCandidates.push({
      item,
      record: {
        char: ch,
        stage: 1,
        exposures: 0,
        lastReadStoryCount: currentStoryCount,
        lastReviewedAt: todayKey,
        nextDueStoryCount: nextIssueNumber,
        nextDueDate: todayKey,
        needsExtraReview: true,
        source: 'story',
      },
      isStuck: true,
    });
    dueCandidateCharSet.add(ch);
  }

  // Sort: stuck chars first, then lowest stage, then earliest due story, then catalog rank
  dueCandidates.sort((a, b) => {
    if (a.isStuck !== b.isStuck) return a.isStuck ? -1 : 1;
    if (a.record.stage !== b.record.stage) return a.record.stage - b.record.stage;
    if (a.record.nextDueStoryCount !== b.record.nextDueStoryCount) {
      return a.record.nextDueStoryCount - b.record.nextDueStoryCount;
    }
    return a.item.rank - b.item.rank;
  });

  // Cap review quota so new unrecognized characters always stay front-and-center (max 1 for <=3, max 2 for 4-5)
  const maxReviewQuota = safeTargetCount <= 3 ? 1 : 2;
  const chosenReviews = dueCandidates.slice(0, maxReviewQuota);
  const reviewItems: PlannedReviewChar[] = chosenReviews.map(({ item, record, isStuck }) => {
    const nextReadingOrdinal = Math.max(2, record.exposures + 1);
    return {
      item,
      reason: isStuck ? 'stuck' : 'due-stage',
      stage: record.stage,
      exposures: record.exposures,
      badgeLabel: isStuck ? '重点复现' : `第${nextReadingOrdinal}次复习`,
    };
  });

  const reviewCharSet = new Set(reviewItems.map((r) => r.item.char));

  // Unseen pool strictly excludes recognized chars AND already-selected review chars
  const unseenPool = catalog.filter(
    (item) => !recognizedSet.has(item.char) && !reviewCharSet.has(item.char)
  );
  const neededNewCount = Math.max(0, safeTargetCount - reviewItems.length);
  const newSourcePool =
    unseenPool.length > 0
      ? unseenPool
      : catalog.filter((item) => !reviewCharSet.has(item.char));

  const newItems: CharacterItem[] = [];
  if (neededNewCount > 0 && newSourcePool.length > 0) {
    const step = Math.max(1, neededNewCount);
    const batchCount = Math.max(1, Math.ceil(newSourcePool.length / step));
    const normalizedBatch = ((batchIndex % batchCount) + batchCount) % batchCount;
    const startIdx = (normalizedBatch * step) % newSourcePool.length;
    const seen = new Set<string>(reviewCharSet);

    for (let i = 0; i < newSourcePool.length && newItems.length < neededNewCount; i++) {
      const cand = newSourcePool[(startIdx + i) % newSourcePool.length];
      if (!seen.has(cand.char)) {
        seen.add(cand.char);
        newItems.push(cand);
      }
    }
  }

  const allTargetItems = [...reviewItems.map((r) => r.item), ...newItems];
  const allTargetSet = new Set(allTargetItems.map((i) => i.char));

  // Familiar support vocabulary (exclude today's new chars, keep recognized words)
  const knownSupportChars: string[] = [];
  const supportSeen = new Set<string>();
  for (const item of catalog) {
    if (recognizedSet.has(item.char) && !allTargetSet.has(item.char) && !supportSeen.has(item.char)) {
      supportSeen.add(item.char);
      knownSupportChars.push(item.char);
      if (knownSupportChars.length >= knownLimit) break;
    }
  }

  return {
    nextIssueNumber,
    targetCount: safeTargetCount,
    reviewItems,
    newItems,
    allTargetItems,
    reviewChars: reviewItems.map((r) => r.item.char),
    newChars: newItems.map((n) => n.char),
    knownSupportChars,
    dueReviewTotal: dueCandidates.length,
    stuckReviewTotal: dueCandidates.filter((c) => c.isStuck).length,
    unseenTotal: unseenPool.length,
    isAllMasteredReview: unseenPool.length === 0,
  };
}

export interface MemoryProgressSummary {
  totalCatalog: number;
  unseenCount: number;
  /** 800-char catalog counts (match 800-char library filter buttons 1-to-1) */
  consolidatingCount: number;
  dueReviewCount: number;
  stuckCount: number;
  /** Total mastered in 800-char catalog (screenedKnownCount + appLearnedMasteredCount) */
  masteredCount: number;
  /** Pre-known chars marked via 快速筛查 / 拍照识图 (EXEMPT from Ebbinghaus review) */
  screenedKnownCount: number;
  /** App-learned chars that graduated through Ebbinghaus to Lv4 已稳固 */
  appLearnedMasteredCount: number;
  /** All app-learned chars in 800-char catalog (consolidating + appLearnedMastered) */
  appLearnedCount: number;
  /** All tracked memory counts (including extra story/radical chars outside the 800 list) */
  totalConsolidatingCount: number;
  totalDueReviewCount: number;
  totalStuckCount: number;
  totalMasteredCount: number;
  totalScreenedKnownCount: number;
  totalAppLearnedMasteredCount: number;
  totalAppLearnedCount: number;
  completedStoryCount: number;
}

/**
 * Summarizes memory health while explicitly separating:
 * - screenedKnownCount: 快速筛查/拍照录已认 (exempt from Ebbinghaus review)
 * - appLearnedCount: 站内学习 (consolidating Lv1–Lv3 + graduated Lv4, managed by Ebbinghaus)
 */
export function summarizeMemoryProgress(
  catalog: CharacterItem[],
  progress: LearningProgress,
  todayKey: string = getTodayDateKey()
): MemoryProgressSummary {
  let unseenCount = 0;
  let consolidatingCount = 0;
  let dueReviewCount = 0;
  let stuckCount = 0;
  let screenedKnownCount = 0;
  let appLearnedMasteredCount = 0;

  const catalogSet = new Set<string>();

  for (const item of catalog) {
    catalogSet.add(item.char);
    const status = getCharMemoryStatus(item.char, progress, todayKey);
    if (status.kind === 'needs-review') {
      consolidatingCount += 1;
      dueReviewCount += 1;
      stuckCount += 1;
    } else if (status.kind === 'consolidating') {
      consolidatingCount += 1;
      if (status.isDue) dueReviewCount += 1;
    } else if (status.kind === 'mastered') {
      if (status.origin === 'app-learned') {
        appLearnedMasteredCount += 1;
      } else {
        screenedKnownCount += 1;
      }
    } else {
      unseenCount += 1;
    }
  }

  let extraConsolidating = 0;
  let extraDue = 0;
  let extraStuck = 0;
  let extraScreenedKnown = 0;
  let extraAppLearnedMastered = 0;

  const extraChars = new Set<string>([
    ...Object.keys(progress.charMemory ?? {}),
    ...progress.recognizedChars,
  ]);

  for (const ch of extraChars) {
    if (catalogSet.has(ch)) continue;
    const status = getCharMemoryStatus(ch, progress, todayKey);
    if (status.kind === 'needs-review') {
      extraConsolidating += 1;
      extraDue += 1;
      extraStuck += 1;
    } else if (status.kind === 'consolidating') {
      extraConsolidating += 1;
      if (status.isDue) extraDue += 1;
    } else if (status.kind === 'mastered') {
      if (status.origin === 'app-learned') {
        extraAppLearnedMastered += 1;
      } else {
        extraScreenedKnown += 1;
      }
    }
  }

  const masteredCount = screenedKnownCount + appLearnedMasteredCount;
  const appLearnedCount = consolidatingCount + appLearnedMasteredCount;
  const totalConsolidatingCount = consolidatingCount + extraConsolidating;
  const totalScreenedKnownCount = screenedKnownCount + extraScreenedKnown;
  const totalAppLearnedMasteredCount = appLearnedMasteredCount + extraAppLearnedMastered;
  const totalMasteredCount = totalScreenedKnownCount + totalAppLearnedMasteredCount;
  const totalAppLearnedCount = totalConsolidatingCount + totalAppLearnedMasteredCount;

  return {
    totalCatalog: catalog.length,
    unseenCount,
    consolidatingCount,
    dueReviewCount,
    stuckCount,
    masteredCount,
    screenedKnownCount,
    appLearnedMasteredCount,
    appLearnedCount,
    totalConsolidatingCount,
    totalDueReviewCount: dueReviewCount + extraDue,
    totalStuckCount: stuckCount + extraStuck,
    totalMasteredCount,
    totalScreenedKnownCount,
    totalAppLearnedMasteredCount,
    totalAppLearnedCount,
    completedStoryCount: progress.completedStoryCount ?? 0,
  };
}

export interface PrintCharRoleBadge {
  kind: 'review-stuck' | 'review' | 'new';
  label: string;
}

/**
 * Computes the crisp badge printed next to each character row on an A4 story sheet:
 * - "重点复现" if the char was flagged stuck or is in story.stuckChars
 * - "第2次复习" / "第3次巩固" if the char is in story.reviewChars or already in consolidating memory
 * - "本次新学" for fresh characters
 */
export function getStoryPrintCharBadge(
  char: string,
  story: BedtimeStory,
  charMemory?: Record<string, CharMemoryRecord>,
  recognizedChars?: Set<string>
): PrintCharRoleBadge {
  const rec = charMemory?.[char];
  const isStoryReview = Boolean(story.reviewChars?.includes(char));
  const isStoryStuck = Boolean(story.stuckChars?.includes(char));

  if ((isStoryStuck && (!recognizedChars || !recognizedChars.has(char))) || rec?.needsExtraReview) {
    return { kind: 'review-stuck', label: '重点复现' };
  }

  if (isStoryReview) {
    const times = Math.max(2, (rec?.exposures ?? 1) + (story.settledAt ? 0 : 1));
    return {
      kind: 'review',
      label: times >= 3 ? `第${times}次巩固` : '第2次复习',
    };
  }

  if (rec && rec.exposures >= 2 && !story.newChars?.includes(char)) {
    return {
      kind: 'review',
      label: rec.exposures >= 3 ? `第${rec.exposures}次巩固` : '第2次复习',
    };
  }

  if (recognizedChars?.has(char) && (!rec || rec.stage >= 4)) {
    return { kind: 'review', label: '熟字温习' };
  }

  return { kind: 'new', label: '本次新学' };
}
