import type { BedtimeStory, StoryTheme } from '../types/literacy';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import { mergeStoryLibrary, normalizeAiStoryResponse, type RawAiStoryPayload } from '../utils/storyEngine';

const STORY_STORAGE_KEY = 'ziqu_qimeng_bedtime_stories_v1';

export function makeStoryIllustrationKey(storyId: string): string {
  return `story-${storyId}`;
}

export function loadSavedStories(): BedtimeStory[] {
  if (typeof window === 'undefined') return CURATED_BEDTIME_STORIES;
  try {
    const raw = window.localStorage.getItem(STORY_STORAGE_KEY);
    if (!raw) return CURATED_BEDTIME_STORIES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return CURATED_BEDTIME_STORIES;
    const valid = parsed.filter(
      (item): item is BedtimeStory =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as BedtimeStory).id === 'string' &&
        typeof (item as BedtimeStory).title === 'string' &&
        Array.isArray((item as BedtimeStory).sentences)
    );
    return mergeStoryLibrary(valid, CURATED_BEDTIME_STORIES);
  } catch {
    return CURATED_BEDTIME_STORIES;
  }
}

export function saveStoriesToLocal(stories: BedtimeStory[]): void {
  if (typeof window === 'undefined') return;
  try {
    // Store up to 30 AI stories + curated state updates
    const aiOnly = stories.filter((s) => s.source === 'ai').slice(0, 30);
    const curatedChanged = stories.filter(
      (s) =>
        s.source === 'curated' &&
        (s.completedChecks.fingerRead ||
          s.completedChecks.spottedChars ||
          s.completedChecks.retold ||
          Boolean(s.settledAt) ||
          typeof s.issueNumber === 'number')
    );
    window.localStorage.setItem(
      STORY_STORAGE_KEY,
      JSON.stringify([...aiOnly, ...curatedChanged])
    );
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export interface RequestBedtimeStoryParams {
  targetChars: Array<{ char: string; pinyin: string; word: string; mnemonic: string }>;
  knownChars: string[];
  theme: StoryTheme;
  focusRadical?: {
    id: number;
    symbol: string;
    name: string;
    meaningTag: string;
    story?: string;
  };
}

export async function requestAiBedtimeStory(
  params: RequestBedtimeStoryParams
): Promise<BedtimeStory> {
  const res = await fetch('/api/stories/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json().catch(() => ({}))) as {
    story?: RawAiStoryPayload;
    error?: string;
  };

  if (!res.ok || !data.story) {
    throw new Error(data.error || 'AI 短文生成失败，请稍后重试。');
  }

  return normalizeAiStoryResponse(data.story, {
    id: `ai-${Date.now()}`,
    createdAt: new Date().toISOString().slice(0, 10),
    theme: params.theme,
    focusRadicalId: params.focusRadical?.id,
    targetChars: params.targetChars.map((t) => t.char),
    knownChars: new Set(params.knownChars),
  });
}

export async function requestAiStoryIllustration(params: {
  title: string;
  theme: StoryTheme;
  illustrationPrompt: string;
  storyExcerpt: string;
  cacheKey?: string;
  force?: boolean;
}): Promise<string> {
  const res = await fetch('/api/stories/illustrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json().catch(() => ({}))) as {
    imageUrl?: string;
    error?: string;
  };

  if (!res.ok || !data.imageUrl) {
    throw new Error(data.error || '绘本插图生成失败，请稍后重试。');
  }

  return data.imageUrl;
}
