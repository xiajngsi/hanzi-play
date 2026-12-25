import type {
  BedtimeStory,
  CharacterItem,
  CharMemoryRecord,
  CharMemoryStage,
  LearningProgress,
} from '../types/literacy';
import { RADICAL_BY_ID } from '../data/radicals80';
import { getTodayDateKey } from './literacyEngine';
import { addDaysToDateKey, getCharMemoryStatus, MEMORY_STAGE_META } from './memoryEngine';

export type LearnedHistorySource =
  | 'story'
  | 'cosmic'
  | 'practice'
  | 'wordbuilder'
  | 'screened';

export type LearnedHistoryFilter =
  | 'app-learned'
  | 'needs-review'
  | 'story'
  | 'cosmic'
  | 'practice'
  | 'screened'
  | 'all';

export type LearnedHistoryGroupMode = 'by-date' | 'by-story' | 'by-stage';

export interface RelatedStoryRef {
  storyId: string;
  title: string;
  issueNumber?: number;
  settledAt?: string;
  wasStuck: boolean;
}

export interface LearnedCharHistoryItem {
  char: string;
  pinyin: string;
  word: string;
  radicalId: number;
  radicalSymbol: string;
  radicalName: string;
  formula: string;
  mnemonic: string;
  rank: number;
  origin: 'app-learned' | 'screened';
  source: LearnedHistorySource;
  sourceLabel: string;
  stage: CharMemoryStage;
  stageLabel: string;
  exposures: number;
  lastReviewedAt: string | null;
  nextDueDate: string | null;
  needsExtraReview: boolean;
  isDue: boolean;
  isTraced: boolean;
  isBuiltWord: boolean;
  relatedStories: RelatedStoryRef[];
}

export interface LearnedHistoryDateGroup {
  dateKey: string; // 'YYYY-MM-DD' or 'undated'
  label: string;
  subLabel: string;
  items: LearnedCharHistoryItem[];
  settledStories: Array<{
    id: string;
    title: string;
    issueNumber?: number;
  }>;
  needsReviewCount: number;
}

export interface LearnedHistoryStoryGroup {
  storyId: string;
  title: string;
  issueNumber?: number;
  settledAt: string | null;
  settledLabel: string;
  source: 'curated' | 'ai';
  masteredItems: LearnedCharHistoryItem[];
  stuckItems: LearnedCharHistoryItem[];
  totalCount: number;
}

export type LearnedStageBucketId =
  | 'needs-review'
  | 'lv1'
  | 'lv2'
  | 'lv3'
  | 'lv4'
  | 'screened';

export interface LearnedHistoryStageGroup {
  id: LearnedStageBucketId;
  title: string;
  subtitle: string;
  items: LearnedCharHistoryItem[];
}

export interface LearnedHistorySummary {
  totalLearnedCount: number;
  appLearnedCount: number;
  needsReviewCount: number;
  dueReviewCount: number;
  consolidatingCount: number;
  appMasteredCount: number;
  screenedKnownCount: number;
  storySourceCount: number;
  cosmicSourceCount: number;
  practiceSourceCount: number;
  studyDaysCount: number;
  settledStoriesCount: number;
}

const SOURCE_LABEL_MAP: Record<LearnedHistorySource, string> = {
  story: '绘本阅读',
  cosmic: '识字游戏',
  practice: '描红练习',
  wordbuilder: '字族拼字',
  screened: '筛查已认',
};

const WEEKDAY_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

export function formatHistoryDateLabel(
  dateKey: string | null,
  todayKey: string = getTodayDateKey()
): { label: string; subLabel: string } {
  if (!dateKey || dateKey === 'undated' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return {
      label: '早期记录 / 筛查录入',
      subLabel: '暂无具体日期记录',
    };
  }

  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const twoDaysAgoKey = addDaysToDateKey(todayKey, -2);

  const [yStr, mStr, dStr] = dateKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekday = WEEKDAY_ZH[dt.getUTCDay()];
  const fullShort = `${m}月${d}日 · ${weekday}`;

  if (dateKey === todayKey) {
    return { label: '今天', subLabel: `${dateKey} · ${weekday}` };
  }
  if (dateKey === yesterdayKey) {
    return { label: '昨天', subLabel: `${dateKey} · ${weekday}` };
  }
  if (dateKey === twoDaysAgoKey) {
    return { label: '前天', subLabel: `${dateKey} · ${weekday}` };
  }

  const todayYear = Number(todayKey.slice(0, 4));
  return {
    label: y === todayYear ? fullShort : `${y}年${m}月${d}日`,
    subLabel: dateKey,
  };
}

function buildCharMetadataLookup(
  catalog: CharacterItem[],
  stories: BedtimeStory[]
): Map<
  string,
  {
    pinyin: string;
    word: string;
    radicalId: number;
    radicalSymbol: string;
    radicalName: string;
    formula: string;
    mnemonic: string;
    rank: number;
  }
> {
  const map = new Map<
    string,
    {
      pinyin: string;
      word: string;
      radicalId: number;
      radicalSymbol: string;
      radicalName: string;
      formula: string;
      mnemonic: string;
      rank: number;
    }
  >();

  for (const item of catalog) {
    const rad = RADICAL_BY_ID.get(item.radicalId);
    map.set(item.char, {
      pinyin: item.pinyin,
      word: item.word,
      radicalId: item.radicalId,
      radicalSymbol: rad?.symbol ?? item.radicalSymbol,
      radicalName: rad?.name ?? item.radicalSymbol,
      formula: item.formula,
      mnemonic: item.mnemonic,
      rank: item.rank,
    });
  }

  for (const story of stories) {
    for (const vocab of story.vocabulary ?? []) {
      if (vocab.char.length !== 1 || map.has(vocab.char)) continue;
      map.set(vocab.char, {
        pinyin: vocab.pinyin || '',
        word: vocab.word || vocab.char,
        radicalId: story.focusRadicalId ?? 1,
        radicalSymbol: RADICAL_BY_ID.get(story.focusRadicalId ?? 1)?.symbol ?? '字',
        radicalName: RADICAL_BY_ID.get(story.focusRadicalId ?? 1)?.name ?? '绘本词',
        formula: `绘本语境：${vocab.word || vocab.char}`,
        mnemonic: vocab.note || `在《${story.title}》中学过的字`,
        rank: 950,
      });
    }
  }

  return map;
}

function buildRelatedStoriesIndex(stories: BedtimeStory[]): Map<string, RelatedStoryRef[]> {
  const index = new Map<string, RelatedStoryRef[]>();

  for (const story of stories) {
    const isTouched =
      Boolean(story.settledAt) ||
      Boolean(story.settledChars && story.settledChars.length > 0) ||
      Boolean(story.stuckChars && story.stuckChars.length > 0) ||
      story.completedChecks.fingerRead ||
      story.completedChecks.spottedChars ||
      story.completedChecks.retold;
    if (!isTouched) continue;

    const stuckSet = new Set(story.stuckChars ?? []);
    const storyChars = new Set<string>([
      ...(story.settledChars ?? []),
      ...(story.stuckChars ?? []),
      ...(story.targetChars ?? []),
    ]);

    for (const ch of storyChars) {
      if (ch.length !== 1) continue;
      const list = index.get(ch) ?? [];
      list.push({
        storyId: story.id,
        title: story.title,
        issueNumber: story.issueNumber,
        settledAt: story.settledAt,
        wasStuck: stuckSet.has(ch),
      });
      index.set(ch, list);
    }
  }

  for (const list of index.values()) {
    list.sort((a, b) => {
      const da = a.settledAt ?? '';
      const db = b.settledAt ?? '';
      if (da !== db) return db.localeCompare(da);
      return (b.issueNumber ?? 0) - (a.issueNumber ?? 0);
    });
  }

  return index;
}

function resolveHistorySource(
  rec: CharMemoryRecord | undefined,
  isTraced: boolean,
  isBuiltWord: boolean
): LearnedHistorySource {
  if (rec && rec.source !== 'manual') {
    if (rec.source === 'cosmic') return 'cosmic';
    if (rec.source === 'practice') return 'practice';
    return 'story';
  }
  if (isTraced) return 'practice';
  if (isBuiltWord) return 'wordbuilder';
  return 'screened';
}

/**
 * Builds the complete list of previously learned / recognized characters across all modules
 * (stories, games, tracing, word-builder, and screened baseline) enriched with Ebbinghaus status.
 */
export function buildLearnedCharHistory(
  catalog: CharacterItem[],
  progress: LearningProgress,
  stories: BedtimeStory[] = [],
  todayKey: string = getTodayDateKey()
): LearnedCharHistoryItem[] {
  const memoryMap = progress.charMemory ?? {};
  const recognizedSet = new Set(progress.recognizedChars);
  const tracedSet = new Set(progress.tracedChars);
  const builtSet = new Set(progress.builtWordChars);
  const mistakeSet = new Set(progress.mistakeChars);

  const metaLookup = buildCharMetadataLookup(catalog, stories);
  const relatedStoriesMap = buildRelatedStoriesIndex(stories);

  // Collect every character that has any learning history
  const allChars = new Set<string>([
    ...Object.keys(memoryMap),
    ...progress.recognizedChars,
    ...progress.tracedChars,
    ...progress.builtWordChars,
    ...progress.mistakeChars,
  ]);

  const items: LearnedCharHistoryItem[] = [];

  for (const ch of allChars) {
    if (ch.length !== 1) continue;
    const rec = memoryMap[ch];
    const isTraced = tracedSet.has(ch);
    const isBuiltWord = builtSet.has(ch);
    const isRecognized = recognizedSet.has(ch);
    const isMistake = mistakeSet.has(ch);

    const hasAppMemory = Boolean(rec && rec.source !== 'manual');
    const isAppLearned = hasAppMemory || isTraced || isBuiltWord || isMistake;
    if (!isAppLearned && !isRecognized) continue;

    const status = getCharMemoryStatus(ch, progress, todayKey);
    const origin: 'app-learned' | 'screened' = isAppLearned ? 'app-learned' : 'screened';
    const source = resolveHistorySource(rec, isTraced, isBuiltWord);

    const meta = metaLookup.get(ch) ?? {
      pinyin: '',
      word: ch,
      radicalId: 1,
      radicalSymbol: '字',
      radicalName: '汉字',
      formula: ch,
      mnemonic: `在字趣启蒙中学过的汉字「${ch}」`,
      rank: 999,
    };

    const relatedStories = relatedStoriesMap.get(ch) ?? [];
    const fallbackStoryDate = relatedStories.find((s) => s.settledAt)?.settledAt ?? null;
    const rawDate =
      rec && /^\d{4}-\d{2}-\d{2}$/.test(rec.lastReviewedAt)
        ? rec.lastReviewedAt
        : fallbackStoryDate;

    const needsExtraReview = Boolean(rec?.needsExtraReview || (isMistake && !isRecognized));
    const stage: CharMemoryStage =
      origin === 'screened'
        ? 4
        : rec
          ? rec.stage
          : status.stage >= 1
            ? (status.stage as CharMemoryStage)
            : 1;

    const stageLabel = needsExtraReview
      ? '重点复现'
      : origin === 'screened'
        ? '筛查已认'
        : MEMORY_STAGE_META[stage].badgeText;

    items.push({
      char: ch,
      pinyin: meta.pinyin,
      word: meta.word,
      radicalId: meta.radicalId,
      radicalSymbol: meta.radicalSymbol,
      radicalName: meta.radicalName,
      formula: meta.formula,
      mnemonic: meta.mnemonic,
      rank: meta.rank,
      origin,
      source,
      sourceLabel: SOURCE_LABEL_MAP[source],
      stage,
      stageLabel,
      exposures: rec?.exposures ?? (isTraced || isBuiltWord ? 1 : 0),
      lastReviewedAt: origin === 'screened' ? null : rawDate,
      nextDueDate: rec?.nextDueDate ?? null,
      needsExtraReview,
      isDue: status.isDue || needsExtraReview,
      isTraced,
      isBuiltWord,
      relatedStories,
    });
  }

  // Sort: newest reviewed date first, then needsExtraReview, then app-learned before screened, then rank
  items.sort((a, b) => {
    const da = a.lastReviewedAt ?? '';
    const db = b.lastReviewedAt ?? '';
    if (da !== db) return db.localeCompare(da);
    if (a.origin !== b.origin) return a.origin === 'app-learned' ? -1 : 1;
    if (a.needsExtraReview !== b.needsExtraReview) return a.needsExtraReview ? -1 : 1;
    return a.rank - b.rank;
  });

  return items;
}

export function summarizeLearnedHistory(
  items: LearnedCharHistoryItem[],
  progress: LearningProgress,
  stories: BedtimeStory[] = []
): LearnedHistorySummary {
  let appLearnedCount = 0;
  let needsReviewCount = 0;
  let dueReviewCount = 0;
  let consolidatingCount = 0;
  let appMasteredCount = 0;
  let screenedKnownCount = 0;
  let storySourceCount = 0;
  let cosmicSourceCount = 0;
  let practiceSourceCount = 0;

  for (const item of items) {
    if (item.origin === 'screened') {
      screenedKnownCount += 1;
      continue;
    }
    appLearnedCount += 1;
    if (item.needsExtraReview) {
      needsReviewCount += 1;
      dueReviewCount += 1;
      consolidatingCount += 1;
    } else if (item.stage >= 4) {
      appMasteredCount += 1;
    } else {
      consolidatingCount += 1;
      if (item.isDue) dueReviewCount += 1;
    }

    if (item.source === 'story') storySourceCount += 1;
    else if (item.source === 'cosmic') cosmicSourceCount += 1;
    else if (item.source === 'practice' || item.source === 'wordbuilder') practiceSourceCount += 1;
  }

  const settledStoriesCount = stories.filter(
    (s) =>
      Boolean(s.settledAt) ||
      s.completedChecks.fingerRead ||
      s.completedChecks.spottedChars ||
      s.completedChecks.retold
  ).length;

  return {
    totalLearnedCount: items.length,
    appLearnedCount,
    needsReviewCount,
    dueReviewCount,
    consolidatingCount,
    appMasteredCount,
    screenedKnownCount,
    storySourceCount,
    cosmicSourceCount,
    practiceSourceCount,
    studyDaysCount: progress.checkInDates.length,
    settledStoriesCount: Math.max(settledStoriesCount, progress.completedStoryCount ?? 0),
  };
}

export function filterLearnedHistory(
  items: LearnedCharHistoryItem[],
  options: {
    filter: LearnedHistoryFilter;
    search?: string;
  }
): LearnedCharHistoryItem[] {
  const q = (options.search ?? '').trim().toLowerCase();

  return items.filter((item) => {
    switch (options.filter) {
      case 'app-learned':
        if (item.origin !== 'app-learned') return false;
        break;
      case 'needs-review':
        if (!(item.origin === 'app-learned' && (item.needsExtraReview || item.isDue))) {
          return false;
        }
        break;
      case 'story':
        if (item.source !== 'story') return false;
        break;
      case 'cosmic':
        if (item.source !== 'cosmic') return false;
        break;
      case 'practice':
        if (item.source !== 'practice' && item.source !== 'wordbuilder') return false;
        break;
      case 'screened':
        if (item.origin !== 'screened') return false;
        break;
      case 'all':
        break;
    }

    if (q) {
      const hay =
        `${item.char} ${item.pinyin} ${item.word} ${item.radicalSymbol} ${item.radicalName} ${item.sourceLabel} ${item.stageLabel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export function groupHistoryByDate(
  items: LearnedCharHistoryItem[],
  stories: BedtimeStory[] = [],
  todayKey: string = getTodayDateKey()
): LearnedHistoryDateGroup[] {
  const byDate = new Map<string, LearnedCharHistoryItem[]>();

  for (const item of items) {
    const key = item.lastReviewedAt ?? 'undated';
    const list = byDate.get(key) ?? [];
    list.push(item);
    byDate.set(key, list);
  }

  const storiesByDate = new Map<string, Array<{ id: string; title: string; issueNumber?: number }>>();
  for (const s of stories) {
    if (!s.settledAt) continue;
    const list = storiesByDate.get(s.settledAt) ?? [];
    list.push({ id: s.id, title: s.title, issueNumber: s.issueNumber });
    storiesByDate.set(s.settledAt, list);
  }

  const sortedKeys = Array.from(byDate.keys()).sort((a, b) => {
    if (a === 'undated') return 1;
    if (b === 'undated') return -1;
    return b.localeCompare(a);
  });

  return sortedKeys.map((dateKey) => {
    const groupItems = byDate.get(dateKey) ?? [];
    const { label, subLabel } = formatHistoryDateLabel(
      dateKey === 'undated' ? null : dateKey,
      todayKey
    );
    return {
      dateKey,
      label,
      subLabel,
      items: groupItems,
      settledStories: storiesByDate.get(dateKey) ?? [],
      needsReviewCount: groupItems.filter((i) => i.needsExtraReview || i.isDue).length,
    };
  });
}

export function groupHistoryByStory(
  allItems: LearnedCharHistoryItem[],
  stories: BedtimeStory[],
  todayKey: string = getTodayDateKey()
): LearnedHistoryStoryGroup[] {
  const itemByChar = new Map(allItems.map((i) => [i.char, i]));

  const completedStories = stories.filter(
    (s) =>
      Boolean(s.settledAt) ||
      Boolean(s.settledChars && s.settledChars.length > 0) ||
      Boolean(s.stuckChars && s.stuckChars.length > 0) ||
      s.completedChecks.fingerRead ||
      s.completedChecks.spottedChars ||
      s.completedChecks.retold
  );

  completedStories.sort((a, b) => {
    const da = a.settledAt ?? a.createdAt ?? '';
    const db = b.settledAt ?? b.createdAt ?? '';
    if (da !== db) return db.localeCompare(da);
    return (b.issueNumber ?? 0) - (a.issueNumber ?? 0);
  });

  return completedStories.map((story) => {
    const stuckSet = new Set(story.stuckChars ?? []);
    const masteredChars =
      story.settledChars && story.settledChars.length > 0
        ? story.settledChars
        : story.targetChars.filter((ch) => !stuckSet.has(ch));
    const stuckChars = story.stuckChars ?? [];

    const toItem = (ch: string, wasStuck: boolean): LearnedCharHistoryItem => {
      const existing = itemByChar.get(ch);
      if (existing) return existing;
      const vocab = story.vocabulary.find((v) => v.char === ch);
      return {
        char: ch,
        pinyin: vocab?.pinyin ?? '',
        word: vocab?.word ?? ch,
        radicalId: story.focusRadicalId ?? 1,
        radicalSymbol: RADICAL_BY_ID.get(story.focusRadicalId ?? 1)?.symbol ?? '字',
        radicalName: RADICAL_BY_ID.get(story.focusRadicalId ?? 1)?.name ?? '绘本字',
        formula: vocab?.word ?? ch,
        mnemonic: vocab?.note ?? `在《${story.title}》中学过`,
        rank: 950,
        origin: 'app-learned',
        source: 'story',
        sourceLabel: '绘本阅读',
        stage: 1,
        stageLabel: wasStuck ? '重点复现' : '初识 Lv1',
        exposures: 1,
        lastReviewedAt: story.settledAt ?? null,
        nextDueDate: null,
        needsExtraReview: wasStuck,
        isDue: wasStuck,
        isTraced: false,
        isBuiltWord: false,
        relatedStories: [
          {
            storyId: story.id,
            title: story.title,
            issueNumber: story.issueNumber,
            settledAt: story.settledAt,
            wasStuck,
          },
        ],
      };
    };

    const masteredItems = Array.from(new Set(masteredChars)).map((ch) => toItem(ch, false));
    const stuckItems = Array.from(new Set(stuckChars)).map((ch) => toItem(ch, true));

    const dateMeta = formatHistoryDateLabel(story.settledAt ?? null, todayKey);
    const settledLabel = story.settledAt
      ? `${dateMeta.label}（${story.settledAt}）`
      : '已打卡阅读';

    return {
      storyId: story.id,
      title: story.title,
      issueNumber: story.issueNumber,
      settledAt: story.settledAt ?? null,
      settledLabel,
      source: story.source,
      masteredItems,
      stuckItems,
      totalCount: masteredItems.length + stuckItems.length,
    };
  });
}

export function groupHistoryByStage(items: LearnedCharHistoryItem[]): LearnedHistoryStageGroup[] {
  const buckets: Record<LearnedStageBucketId, LearnedCharHistoryItem[]> = {
    'needs-review': [],
    lv1: [],
    lv2: [],
    lv3: [],
    lv4: [],
    screened: [],
  };

  for (const item of items) {
    if (item.origin === 'screened') {
      buckets.screened.push(item);
    } else if (item.needsExtraReview) {
      buckets['needs-review'].push(item);
    } else if (item.stage === 1) {
      buckets.lv1.push(item);
    } else if (item.stage === 2) {
      buckets.lv2.push(item);
    } else if (item.stage === 3) {
      buckets.lv3.push(item);
    } else {
      buckets.lv4.push(item);
    }
  }

  const ordered: LearnedHistoryStageGroup[] = [
    {
      id: 'needs-review',
      title: '重点复现（还不熟）',
      subtitle: '抽查或阅读时卡壳的字，下一篇绘本与识字游戏会最优先安排复现',
      items: buckets['needs-review'],
    },
    {
      id: 'lv1',
      title: '初识 Lv1（刚学会）',
      subtitle: MEMORY_STAGE_META[1].description,
      items: buckets.lv1,
    },
    {
      id: 'lv2',
      title: '巩固中 Lv2',
      subtitle: MEMORY_STAGE_META[2].description,
      items: buckets.lv2,
    },
    {
      id: 'lv3',
      title: '熟悉 Lv3',
      subtitle: MEMORY_STAGE_META[3].description,
      items: buckets.lv3,
    },
    {
      id: 'lv4',
      title: '站内学成 · 已稳固 Lv4',
      subtitle: MEMORY_STAGE_META[4].description,
      items: buckets.lv4,
    },
    {
      id: 'screened',
      title: '筛查已认（免复习）',
      subtitle: '通过快速筛查或拍照识图录入的已掌握字，不占用艾宾浩斯复习名额',
      items: buckets.screened,
    },
  ];

  return ordered.filter((group) => group.items.length > 0);
}
