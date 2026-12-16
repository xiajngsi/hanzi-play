import type {
  BedtimeStory,
  CharMemoryRecord,
  CharMemorySource,
  CharMemoryStage,
  LearningProgress,
  StoryTheme,
} from '../types/literacy';
import { createDefaultProgress } from './literacyEngine';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_THEMES: ReadonlySet<string> = new Set([
  'warm-daily',
  'forest-friends',
  'nature-weather',
  'bedtime-stars',
]);
const VALID_SOURCES: ReadonlySet<string> = new Set(['story', 'cosmic', 'practice', 'manual']);

export const BLUEPRINT_LIMITS = {
  MAX_ID_LEN: 128,
  MAX_DISPLAY_NAME_LEN: 100,
  MAX_EMAIL_LEN: 200,
  MAX_RADICALS: 100,
  MAX_CHAR_LIST: 1500,
  MAX_CHECKIN_DATES: 1000,
  MAX_CHAR_MEMORY_KEYS: 1500,
  MAX_STORY_TITLE_LEN: 60,
  MAX_STORY_PROMPT_LEN: 1000,
  MAX_STORY_TARGET_CHARS: 15,
  MAX_STORY_SENTENCES: 20,
  MAX_STORY_VOCAB: 20,
  MAX_STORY_QUESTIONS: 10,
  MAX_STORY_QUESTION_LEN: 200,
  MAX_STORY_SETTLED_CHARS: 20,
} as const;

export function isValidFirestoreDocId(id: string): boolean {
  return typeof id === 'string' && VALID_ID_REGEX.test(id);
}

export function sanitizeStringList(
  items: unknown,
  maxItems: number,
  maxItemLen: number
): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim().slice(0, maxItemLen);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizeIntList(items: unknown, maxItems: number, min = 0, max = 1000): number[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const raw of items) {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
    const n = Math.trunc(raw);
    if (n < min || n > max || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizeCharMemoryMap(
  rawMap: unknown
): Record<string, CharMemoryRecord> {
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return {};
  const entries = Object.entries(rawMap as Record<string, unknown>);
  const out: Record<string, CharMemoryRecord> = {};
  let count = 0;

  for (const [key, val] of entries) {
    if (count >= BLUEPRINT_LIMITS.MAX_CHAR_MEMORY_KEYS) break;
    if (!key || key.length > 16 || !val || typeof val !== 'object') continue;
    const rec = val as Record<string, unknown>;
    const stageRaw = typeof rec.stage === 'number' ? Math.trunc(rec.stage) : 1;
    const stage: CharMemoryStage =
      stageRaw === 1 || stageRaw === 2 || stageRaw === 3 || stageRaw === 4 ? stageRaw : 1;
    const exposures =
      typeof rec.exposures === 'number' && Number.isFinite(rec.exposures)
        ? Math.max(0, Math.min(10000, Math.trunc(rec.exposures)))
        : 1;
    const lastReadStoryCount =
      typeof rec.lastReadStoryCount === 'number' && Number.isFinite(rec.lastReadStoryCount)
        ? Math.max(0, Math.min(10000, Math.trunc(rec.lastReadStoryCount)))
        : 0;
    const nextDueStoryCount =
      typeof rec.nextDueStoryCount === 'number' && Number.isFinite(rec.nextDueStoryCount)
        ? Math.max(0, Math.min(10000, Math.trunc(rec.nextDueStoryCount)))
        : 1;
    const lastReviewedAt =
      typeof rec.lastReviewedAt === 'string' ? rec.lastReviewedAt.slice(0, 20) : '';
    const nextDueDate = typeof rec.nextDueDate === 'string' ? rec.nextDueDate.slice(0, 20) : '';
    const source: CharMemorySource =
      typeof rec.source === 'string' && VALID_SOURCES.has(rec.source)
        ? (rec.source as CharMemorySource)
        : 'story';

    // Never leave `undefined` properties (Firestore rejects undefined values)
    const cleanRec: CharMemoryRecord = {
      char: typeof rec.char === 'string' && rec.char ? rec.char.slice(0, 8) : key.slice(0, 8),
      stage,
      exposures,
      lastReadStoryCount,
      lastReviewedAt,
      nextDueStoryCount,
      nextDueDate,
      source,
    };
    if (rec.needsExtraReview === true) {
      cleanRec.needsExtraReview = true;
    }

    out[key] = cleanRec;
    count += 1;
  }

  return out;
}

export interface FirestoreLearningProgressFields {
  ownerId: string;
  masteredRadicals: number[];
  recognizedChars: string[];
  tracedChars: string[];
  builtWordChars: string[];
  mistakeChars: string[];
  checkInDates: string[];
  speechRate: number;
  gridStyle: 'tianzige' | 'mizige';
  completedStoryCount: number;
  charMemory: Record<string, CharMemoryRecord>;
}

/**
 * Sanitizes LearningProgress strictly to the firebase-blueprint.json schema & volumetric limits
 * before writing to `/users/{uid}/progress/main`.
 */
export function sanitizeProgressForFirestore(
  progress: LearningProgress,
  ownerId: string
): FirestoreLearningProgressFields {
  const safeRate =
    typeof progress.speechRate === 'number' && Number.isFinite(progress.speechRate)
      ? Math.max(0.4, Math.min(1.5, Number(progress.speechRate.toFixed(2))))
      : 0.82;
  const safeGrid: 'tianzige' | 'mizige' =
    progress.gridStyle === 'mizige' ? 'mizige' : 'tianzige';
  const safeCompleted =
    typeof progress.completedStoryCount === 'number' &&
    Number.isFinite(progress.completedStoryCount)
      ? Math.max(0, Math.min(10000, Math.trunc(progress.completedStoryCount)))
      : 0;

  return {
    ownerId: ownerId.slice(0, BLUEPRINT_LIMITS.MAX_ID_LEN),
    masteredRadicals: sanitizeIntList(
      progress.masteredRadicals,
      BLUEPRINT_LIMITS.MAX_RADICALS,
      1,
      200
    ),
    recognizedChars: sanitizeStringList(
      progress.recognizedChars,
      BLUEPRINT_LIMITS.MAX_CHAR_LIST,
      16
    ),
    tracedChars: sanitizeStringList(progress.tracedChars, BLUEPRINT_LIMITS.MAX_CHAR_LIST, 16),
    builtWordChars: sanitizeStringList(
      progress.builtWordChars,
      BLUEPRINT_LIMITS.MAX_CHAR_LIST,
      16
    ),
    mistakeChars: sanitizeStringList(progress.mistakeChars, BLUEPRINT_LIMITS.MAX_CHAR_LIST, 16),
    checkInDates: sanitizeStringList(progress.checkInDates, BLUEPRINT_LIMITS.MAX_CHECKIN_DATES, 20),
    speechRate: safeRate,
    gridStyle: safeGrid,
    completedStoryCount: safeCompleted,
    charMemory: sanitizeCharMemoryMap(progress.charMemory),
  };
}

export function deserializeProgressFromFirestore(
  raw: Record<string, unknown>
): LearningProgress {
  const base = createDefaultProgress();
  const safeRate =
    typeof raw.speechRate === 'number' && Number.isFinite(raw.speechRate)
      ? Math.max(0.4, Math.min(1.5, raw.speechRate))
      : base.speechRate;
  const safeGrid: 'tianzige' | 'mizige' = raw.gridStyle === 'mizige' ? 'mizige' : 'tianzige';
  const safeCompleted =
    typeof raw.completedStoryCount === 'number' && Number.isFinite(raw.completedStoryCount)
      ? Math.max(0, Math.trunc(raw.completedStoryCount))
      : 0;

  return {
    masteredRadicals: sanitizeIntList(raw.masteredRadicals, BLUEPRINT_LIMITS.MAX_RADICALS, 1, 200),
    recognizedChars: sanitizeStringList(raw.recognizedChars, BLUEPRINT_LIMITS.MAX_CHAR_LIST, 16),
    tracedChars: sanitizeStringList(raw.tracedChars, BLUEPRINT_LIMITS.MAX_CHAR_LIST, 16),
    builtWordChars: sanitizeStringList(raw.builtWordChars, BLUEPRINT_LIMITS.MAX_CHAR_LIST, 16),
    mistakeChars: sanitizeStringList(raw.mistakeChars, BLUEPRINT_LIMITS.MAX_CHAR_LIST, 16),
    checkInDates: sanitizeStringList(raw.checkInDates, BLUEPRINT_LIMITS.MAX_CHECKIN_DATES, 20),
    speechRate: safeRate,
    gridStyle: safeGrid,
    completedStoryCount: safeCompleted,
    charMemory: sanitizeCharMemoryMap(raw.charMemory),
  };
}

/**
 * Lossless union merge used ONLY on initial sign-in when combining local guest progress
 * with existing cloud progress so previously screened characters are never wiped.
 */
export function mergeProgressForFirstSync(
  local: LearningProgress,
  cloud: LearningProgress
): LearningProgress {
  const recognizedSet = new Set([...cloud.recognizedChars, ...local.recognizedChars]);
  const masteredRadicals = Array.from(
    new Set([...cloud.masteredRadicals, ...local.masteredRadicals])
  ).sort((a, b) => a - b);
  const tracedChars = Array.from(new Set([...cloud.tracedChars, ...local.tracedChars]));
  const builtWordChars = Array.from(new Set([...cloud.builtWordChars, ...local.builtWordChars]));
  const checkInDates = Array.from(new Set([...cloud.checkInDates, ...local.checkInDates])).sort();

  const cloudMem = cloud.charMemory ?? {};
  const localMem = local.charMemory ?? {};
  const mergedMem: Record<string, CharMemoryRecord> = {};

  const allMemKeys = new Set([...Object.keys(cloudMem), ...Object.keys(localMem)]);
  for (const ch of allMemKeys) {
    const c = cloudMem[ch];
    const l = localMem[ch];
    // Respect screened-known exemption: if recognized on one side WITHOUT charMemory (screened)
    // and never app-learned on the other, keep it screened (no Ebbinghaus entry).
    if (c && l) {
      const preferLocal =
        l.stage > c.stage ||
        (l.stage === c.stage && l.exposures > c.exposures) ||
        (l.stage === c.stage && l.exposures === c.exposures && l.lastReviewedAt > c.lastReviewedAt);
      mergedMem[ch] = preferLocal ? l : c;
    } else if (c) {
      mergedMem[ch] = c;
    } else if (l) {
      // If cloud already marked this char as screened-known, preserve screened-known exemption
      if (cloud.recognizedChars.includes(ch) && !cloudMem[ch]) {
        continue;
      }
      mergedMem[ch] = l;
    }
  }

  // Mistakes: keep any char flagged mistake that is not recognized without needsExtraReview
  const mistakeChars = Array.from(new Set([...cloud.mistakeChars, ...local.mistakeChars])).filter(
    (ch) => !recognizedSet.has(ch) || Boolean(mergedMem[ch]?.needsExtraReview)
  );

  return {
    masteredRadicals,
    recognizedChars: Array.from(recognizedSet),
    tracedChars,
    builtWordChars,
    mistakeChars,
    checkInDates,
    speechRate: cloud.speechRate || local.speechRate,
    gridStyle: cloud.gridStyle || local.gridStyle,
    completedStoryCount: Math.max(cloud.completedStoryCount ?? 0, local.completedStoryCount ?? 0),
    charMemory: mergedMem,
  };
}

export function isProgressEmpty(progress: LearningProgress): boolean {
  return (
    progress.recognizedChars.length === 0 &&
    progress.masteredRadicals.length === 0 &&
    progress.tracedChars.length === 0 &&
    progress.builtWordChars.length === 0 &&
    progress.mistakeChars.length === 0 &&
    (progress.completedStoryCount ?? 0) === 0 &&
    Object.keys(progress.charMemory ?? {}).length === 0
  );
}

export function computeProgressSyncHash(progress: LearningProgress): string {
  const sortedMemory = Object.keys(progress.charMemory ?? {})
    .sort()
    .map((k) => {
      const r = progress.charMemory![k];
      return `${k}:${r.stage}:${r.exposures}:${r.lastReviewedAt}:${r.nextDueStoryCount}:${r.nextDueDate}:${r.needsExtraReview ? 1 : 0}:${r.source ?? ''}`;
    })
    .join('|');
  return JSON.stringify({
    r: [...progress.recognizedChars].sort(),
    m: [...progress.masteredRadicals].sort((a, b) => a - b),
    t: [...progress.tracedChars].sort(),
    b: [...progress.builtWordChars].sort(),
    e: [...progress.mistakeChars].sort(),
    d: [...progress.checkInDates].sort(),
    sr: progress.speechRate,
    gs: progress.gridStyle,
    c: progress.completedStoryCount ?? 0,
    cm: sortedMemory,
  });
}

export interface FirestoreBedtimeStoryFields {
  ownerId: string;
  id: string;
  title: string;
  theme: StoryTheme;
  source: 'curated' | 'ai';
  createdDate: string;
  targetChars: string[];
  reviewChars: string[];
  newChars: string[];
  knownSupportCount: number;
  sentences: BedtimeStory['sentences'];
  vocabulary: BedtimeStory['vocabulary'];
  parentQuestions: string[];
  illustrationPrompt: string;
  completedChecks: {
    fingerRead: boolean;
    spottedChars: boolean;
    retold: boolean;
  };
  focusRadicalId: number;
  issueNumber: number;
  settledAt: string;
  settledChars: string[];
  stuckChars: string[];
}

export function sanitizeStoryForFirestore(
  story: BedtimeStory,
  ownerId: string
): FirestoreBedtimeStoryFields {
  const safeId = isValidFirestoreDocId(story.id)
    ? story.id
    : story.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, BLUEPRINT_LIMITS.MAX_ID_LEN) || 'story-1';
  const safeTheme: StoryTheme = VALID_THEMES.has(story.theme) ? story.theme : 'warm-daily';
  const safeSource: 'curated' | 'ai' = story.source === 'ai' ? 'ai' : 'curated';

  return {
    ownerId: ownerId.slice(0, BLUEPRINT_LIMITS.MAX_ID_LEN),
    id: safeId,
    title: (story.title || '睡前小故事').trim().slice(0, BLUEPRINT_LIMITS.MAX_STORY_TITLE_LEN),
    theme: safeTheme,
    source: safeSource,
    createdDate: (story.createdAt || '').slice(0, 20),
    targetChars: sanitizeStringList(story.targetChars, BLUEPRINT_LIMITS.MAX_STORY_TARGET_CHARS, 16),
    reviewChars: sanitizeStringList(story.reviewChars, BLUEPRINT_LIMITS.MAX_STORY_TARGET_CHARS, 16),
    newChars: sanitizeStringList(story.newChars, BLUEPRINT_LIMITS.MAX_STORY_TARGET_CHARS, 16),
    knownSupportCount: Math.max(0, Math.min(500, Math.trunc(story.knownSupportCount || 0))),
    sentences: (story.sentences || []).slice(0, BLUEPRINT_LIMITS.MAX_STORY_SENTENCES).map((s) => ({
      text: String(s.text || '').slice(0, 200),
      tokens: (s.tokens || []).slice(0, 80).map((t) => ({
        char: String(t.char || '').slice(0, 4),
        pinyin: String(t.pinyin || '').slice(0, 16),
        isTarget: Boolean(t.isTarget),
        isPunctuation: Boolean(t.isPunctuation),
      })),
    })),
    vocabulary: (story.vocabulary || []).slice(0, BLUEPRINT_LIMITS.MAX_STORY_VOCAB).map((v) => ({
      char: String(v.char || '').slice(0, 4),
      pinyin: String(v.pinyin || '').slice(0, 16),
      word: String(v.word || '').slice(0, 24),
      note: String(v.note || '').slice(0, 120),
    })),
    parentQuestions: sanitizeStringList(
      story.parentQuestions,
      BLUEPRINT_LIMITS.MAX_STORY_QUESTIONS,
      BLUEPRINT_LIMITS.MAX_STORY_QUESTION_LEN
    ),
    illustrationPrompt: String(story.illustrationPrompt || '').slice(
      0,
      BLUEPRINT_LIMITS.MAX_STORY_PROMPT_LEN
    ),
    completedChecks: {
      fingerRead: Boolean(story.completedChecks?.fingerRead),
      spottedChars: Boolean(story.completedChecks?.spottedChars),
      retold: Boolean(story.completedChecks?.retold),
    },
    focusRadicalId:
      typeof story.focusRadicalId === 'number' && Number.isFinite(story.focusRadicalId)
        ? Math.max(0, Math.min(100, Math.trunc(story.focusRadicalId)))
        : 0,
    issueNumber:
      typeof story.issueNumber === 'number' && Number.isFinite(story.issueNumber)
        ? Math.max(0, Math.min(10000, Math.trunc(story.issueNumber)))
        : 0,
    settledAt: typeof story.settledAt === 'string' ? story.settledAt.slice(0, 20) : '',
    settledChars: sanitizeStringList(
      story.settledChars,
      BLUEPRINT_LIMITS.MAX_STORY_SETTLED_CHARS,
      16
    ),
    stuckChars: sanitizeStringList(
      story.stuckChars,
      BLUEPRINT_LIMITS.MAX_STORY_SETTLED_CHARS,
      16
    ),
  };
}

export function deserializeStoryFromFirestore(
  raw: Record<string, unknown>
): BedtimeStory | null {
  if (typeof raw.id !== 'string' || typeof raw.title !== 'string' || !Array.isArray(raw.sentences)) {
    return null;
  }
  const theme: StoryTheme =
    typeof raw.theme === 'string' && VALID_THEMES.has(raw.theme)
      ? (raw.theme as StoryTheme)
      : 'warm-daily';
  const source: 'curated' | 'ai' = raw.source === 'ai' ? 'ai' : 'curated';
  const checks = (raw.completedChecks as Record<string, unknown> | undefined) ?? {};
  const focusRadicalId =
    typeof raw.focusRadicalId === 'number' && raw.focusRadicalId > 0
      ? Math.trunc(raw.focusRadicalId)
      : undefined;
  const issueNumber =
    typeof raw.issueNumber === 'number' && raw.issueNumber > 0
      ? Math.trunc(raw.issueNumber)
      : undefined;
  const settledAt =
    typeof raw.settledAt === 'string' && raw.settledAt.trim() ? raw.settledAt.trim() : undefined;

  return {
    id: raw.id,
    title: raw.title,
    theme,
    source,
    createdAt: typeof raw.createdDate === 'string' ? raw.createdDate : '',
    targetChars: sanitizeStringList(raw.targetChars, BLUEPRINT_LIMITS.MAX_STORY_TARGET_CHARS, 16),
    reviewChars: sanitizeStringList(raw.reviewChars, BLUEPRINT_LIMITS.MAX_STORY_TARGET_CHARS, 16),
    newChars: sanitizeStringList(raw.newChars, BLUEPRINT_LIMITS.MAX_STORY_TARGET_CHARS, 16),
    knownSupportCount:
      typeof raw.knownSupportCount === 'number' ? Math.max(0, Math.trunc(raw.knownSupportCount)) : 0,
    sentences: raw.sentences as BedtimeStory['sentences'],
    vocabulary: Array.isArray(raw.vocabulary) ? (raw.vocabulary as BedtimeStory['vocabulary']) : [],
    parentQuestions: sanitizeStringList(
      raw.parentQuestions,
      BLUEPRINT_LIMITS.MAX_STORY_QUESTIONS,
      BLUEPRINT_LIMITS.MAX_STORY_QUESTION_LEN
    ),
    illustrationPrompt: typeof raw.illustrationPrompt === 'string' ? raw.illustrationPrompt : '',
    completedChecks: {
      fingerRead: Boolean(checks.fingerRead),
      spottedChars: Boolean(checks.spottedChars),
      retold: Boolean(checks.retold),
    },
    ...(focusRadicalId ? { focusRadicalId } : {}),
    ...(issueNumber ? { issueNumber } : {}),
    ...(settledAt ? { settledAt } : {}),
    ...(Array.isArray(raw.settledChars) && raw.settledChars.length > 0
      ? { settledChars: sanitizeStringList(raw.settledChars, 20, 16) }
      : {}),
    ...(Array.isArray(raw.stuckChars) && raw.stuckChars.length > 0
      ? { stuckChars: sanitizeStringList(raw.stuckChars, 20, 16) }
      : {}),
  };
}

export function shouldPersistStoryToCloud(story: BedtimeStory): boolean {
  if (story.source === 'ai') return true;
  return (
    story.completedChecks.fingerRead ||
    story.completedChecks.spottedChars ||
    story.completedChecks.retold ||
    Boolean(story.settledAt) ||
    typeof story.issueNumber === 'number'
  );
}
