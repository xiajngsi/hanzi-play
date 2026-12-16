import type {
  CharacterItem,
  CharacterLearningMethod,
  CharMemoryRecord,
  CharMemoryStage,
  DailyTheme,
  LearningProgress,
  RadicalCategory,
  RadicalItem,
  StartStroke,
} from '../types/literacy';
import { getCharacterMethodProfile } from './characterMethodEngine';

export interface RadicalFilterOptions {
  search: string;
  category: RadicalCategory | 'all';
  startStroke: StartStroke | 'all';
  strokeGroup: 'all' | '2' | '3' | '4' | '5+';
  mastery: 'all' | 'mastered' | 'unmastered';
  masteredIds: Set<number>;
  onlyWithUnknownChars?: boolean;
  radicalsWithUnknownChars?: Set<number>;
}

export function filterRadicals(
  radicals: RadicalItem[],
  opts: RadicalFilterOptions
): RadicalItem[] {
  const q = opts.search.trim().toLowerCase();

  return radicals.filter((r) => {
    if (opts.category !== 'all' && r.category !== opts.category) {
      return false;
    }
    if (opts.startStroke !== 'all' && r.startStroke !== opts.startStroke) {
      return false;
    }
    if (opts.strokeGroup !== 'all') {
      if (opts.strokeGroup === '5+' && r.strokes < 5) return false;
      if (opts.strokeGroup !== '5+' && r.strokes !== Number(opts.strokeGroup)) return false;
    }
    if (opts.mastery === 'mastered' && !opts.masteredIds.has(r.id)) {
      return false;
    }
    if (opts.mastery === 'unmastered' && opts.masteredIds.has(r.id)) {
      return false;
    }
    if (
      opts.onlyWithUnknownChars &&
      opts.radicalsWithUnknownChars &&
      !opts.radicalsWithUnknownChars.has(r.id)
    ) {
      return false;
    }
    if (q) {
      const hay = [
        r.symbol,
        r.name,
        r.pinyin,
        r.meaningTag,
        r.story,
        ...r.examples.map((e) => `${e.char}${e.pinyin}${e.word}`),
        ...r.train.map((t) => `${t.char}${t.pinyin}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type DailyCharMasteryFilter =
  | 'all'
  | 'unknown'
  | 'consolidating'
  | 'app-learned'
  | 'screened'
  | 'known'
  | 'traced'
  | 'untraced';

export interface DailyCharFilterOptions {
  search: string;
  theme: DailyTheme | 'all';
  radicalId: number | 'all';
  learningMethod?: CharacterLearningMethod | 'all';
  mastery: DailyCharMasteryFilter;
  tracedChars: Set<string>;
  recognizedChars?: Set<string>;
  charMemory?: Record<string, CharMemoryRecord>;
}

export function filterDailyCharacters(
  chars: CharacterItem[],
  opts: DailyCharFilterOptions
): CharacterItem[] {
  const q = opts.search.trim().toLowerCase();
  const known = opts.recognizedChars ?? new Set<string>();
  const memory = opts.charMemory ?? {};

  return chars.filter((c) => {
    if (opts.theme !== 'all' && c.theme !== opts.theme) return false;
    if (opts.radicalId !== 'all' && c.radicalId !== opts.radicalId) return false;
    if (opts.learningMethod && opts.learningMethod !== 'all') {
      if (getCharacterMethodProfile(c.char, c).method !== opts.learningMethod) return false;
    }
    const mem = memory[c.char];
    const isAppLearned = Boolean(mem && mem.source !== 'manual');
    const isConsolidating = Boolean(
      isAppLearned && mem && (mem.needsExtraReview || (mem.stage >= 1 && mem.stage < 4))
    );
    const isScreenedKnown = known.has(c.char) && !isAppLearned;
    if (opts.mastery === 'unknown' && known.has(c.char)) return false;
    if (opts.mastery === 'consolidating' && !isConsolidating) return false;
    if (opts.mastery === 'app-learned' && !isAppLearned) return false;
    if (opts.mastery === 'screened' && !isScreenedKnown) return false;
    if (opts.mastery === 'known' && !known.has(c.char)) return false;
    if (opts.mastery === 'traced' && !opts.tracedChars.has(c.char)) return false;
    if (opts.mastery === 'untraced' && opts.tracedChars.has(c.char)) return false;
    if (q) {
      const hay = `${c.char} ${c.pinyin} ${c.word} ${c.formula} ${c.mnemonic} ${c.radicalSymbol}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function toggleRecognizedChar(list: string[], char: string): string[] {
  if (list.includes(char)) {
    return list.filter((c) => c !== char);
  }
  return [...list, char];
}

export function batchUpdateRecognizedChars(
  list: string[],
  chars: string[],
  recognized: boolean
): string[] {
  const set = new Set(list);
  for (const ch of chars) {
    if (ch.length === 1) {
      if (recognized) {
        set.add(ch);
      } else {
        set.delete(ch);
      }
    }
  }
  return Array.from(set);
}

/**
 * Extracts unique valid single characters from pasted/typed text (e.g. "江河山大人口手")
 * that belong to the tutorial's character set.
 */
export function extractKnownCharsFromText(
  rawText: string,
  validChars: Set<string>
): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const ch of Array.from(rawText)) {
    if (validChars.has(ch) && !seen.has(ch)) {
      seen.add(ch);
      found.push(ch);
    }
  }
  return found;
}

export function filterPrintDailyCharacters(
  chars: CharacterItem[],
  dailyTheme: DailyTheme | 'all' | 'unknown' | 'unmastered',
  recognizedChars: Set<string>,
  tracedChars: Set<string>,
  skipRecognized: boolean
): CharacterItem[] {
  let list: CharacterItem[];
  if (dailyTheme === 'unknown') {
    list = chars.filter((c) => !recognizedChars.has(c.char));
  } else if (dailyTheme === 'unmastered') {
    list = chars.filter((c) => !tracedChars.has(c.char));
  } else if (dailyTheme === 'all') {
    list = chars;
  } else {
    list = chars.filter((c) => c.theme === dailyTheme);
  }

  if (skipRecognized && dailyTheme !== 'unknown') {
    return list.filter((c) => !recognizedChars.has(c.char));
  }
  return list;
}

/**
 * Splits items into fixed-size chunks for clean A4 print pagination.
 * Fig 1 uses 3 cards per A4 portrait page; Fig 2 uses 6 rows per A4 portrait page.
 */
export function chunkForPrintPages<T>(items: T[], perPage: number): T[][] {
  if (perPage <= 0 || items.length === 0) return [];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }
  return pages;
}

export function createDefaultProgress(): LearningProgress {
  return {
    masteredRadicals: [],
    recognizedChars: [],
    tracedChars: [],
    builtWordChars: [],
    mistakeChars: [],
    checkInDates: [],
    speechRate: 0.82,
    gridStyle: 'tianzige',
    charMemory: {},
    completedStoryCount: 0,
  };
}

function sanitizeCharMemory(raw: unknown): Record<string, CharMemoryRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, CharMemoryRecord> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (key.length !== 1 || !val || typeof val !== 'object') continue;
    const rec = val as Record<string, unknown>;
    const stageNum = typeof rec.stage === 'number' ? Math.round(rec.stage) : 1;
    const stage: CharMemoryStage =
      stageNum <= 1 ? 1 : stageNum === 2 ? 2 : stageNum === 3 ? 3 : 4;
    const exposures =
      typeof rec.exposures === 'number' && rec.exposures >= 0 ? Math.round(rec.exposures) : stage;
    const lastReadStoryCount =
      typeof rec.lastReadStoryCount === 'number' && rec.lastReadStoryCount >= 0
        ? Math.round(rec.lastReadStoryCount)
        : 0;
    const nextDueStoryCount =
      typeof rec.nextDueStoryCount === 'number' && rec.nextDueStoryCount >= 0
        ? Math.round(rec.nextDueStoryCount)
        : lastReadStoryCount + 1;
    const lastReviewedAt =
      typeof rec.lastReviewedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.lastReviewedAt)
        ? rec.lastReviewedAt
        : '2026-01-01';
    const nextDueDate =
      typeof rec.nextDueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.nextDueDate)
        ? rec.nextDueDate
        : lastReviewedAt;

    result[key] = {
      char: key,
      stage,
      exposures,
      lastReadStoryCount,
      lastReviewedAt,
      nextDueStoryCount,
      nextDueDate,
      ...(rec.needsExtraReview ? { needsExtraReview: true } : {}),
      ...(rec.source === 'manual' ||
      rec.source === 'story' ||
      rec.source === 'cosmic' ||
      rec.source === 'practice'
        ? { source: rec.source }
        : {}),
    };
  }
  return result;
}

export function validateImportedProgress(raw: unknown): LearningProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const masteredRadicals = Array.isArray(obj.masteredRadicals)
    ? obj.masteredRadicals.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 80)
    : [];
  const recognizedChars = Array.isArray(obj.recognizedChars)
    ? obj.recognizedChars.filter((s): s is string => typeof s === 'string' && s.length === 1)
    : [];
  const tracedChars = Array.isArray(obj.tracedChars)
    ? obj.tracedChars.filter((s): s is string => typeof s === 'string' && s.length === 1)
    : [];
  const builtWordChars = Array.isArray(obj.builtWordChars)
    ? obj.builtWordChars.filter((s): s is string => typeof s === 'string' && s.length === 1)
    : [];
  const mistakeChars = Array.isArray(obj.mistakeChars)
    ? obj.mistakeChars.filter((s): s is string => typeof s === 'string' && s.length === 1)
    : [];
  const checkInDates = Array.isArray(obj.checkInDates)
    ? obj.checkInDates.filter((s): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s))
    : [];
  const speechRate =
    typeof obj.speechRate === 'number' && obj.speechRate >= 0.5 && obj.speechRate <= 1.5
      ? obj.speechRate
      : 0.82;
  const gridStyle = obj.gridStyle === 'mizige' ? 'mizige' : 'tianzige';
  const charMemory = sanitizeCharMemory(obj.charMemory);
  const completedStoryCount =
    typeof obj.completedStoryCount === 'number' && obj.completedStoryCount >= 0
      ? Math.round(obj.completedStoryCount)
      : 0;

  return {
    masteredRadicals: Array.from(new Set(masteredRadicals)),
    recognizedChars: Array.from(new Set(recognizedChars)),
    tracedChars: Array.from(new Set(tracedChars)),
    builtWordChars: Array.from(new Set(builtWordChars)),
    mistakeChars: Array.from(new Set(mistakeChars)),
    checkInDates: Array.from(new Set(checkInDates)).sort(),
    speechRate,
    gridStyle,
    charMemory,
    completedStoryCount,
  };
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function recordActivityDate(dates: string[], today: string): string[] {
  if (dates.includes(today)) return dates;
  return [...dates, today].sort();
}
