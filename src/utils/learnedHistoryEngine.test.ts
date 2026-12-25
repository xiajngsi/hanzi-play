import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import { createDefaultProgress } from './literacyEngine';
import {
  flagCharNeedsReview,
  recordAppLearnedChar,
  settleCompletedStory,
} from './memoryEngine';
import { applyCosmicSessionToProgress } from './cosmicGameEngine';
import {
  buildLearnedCharHistory,
  filterLearnedHistory,
  formatHistoryDateLabel,
  groupHistoryByDate,
  groupHistoryByStage,
  groupHistoryByStory,
  summarizeLearnedHistory,
} from './learnedHistoryEngine';

test('formatHistoryDateLabel resolves relative labels for today, yesterday, two days ago, and older dates', () => {
  assert.equal(formatHistoryDateLabel('2026-05-10', '2026-05-10').label, '今天');
  assert.equal(formatHistoryDateLabel('2026-05-09', '2026-05-10').label, '昨天');
  assert.equal(formatHistoryDateLabel('2026-05-08', '2026-05-10').label, '前天');
  assert.ok(formatHistoryDateLabel('2026-05-01', '2026-05-10').label.includes('5月1日'));
  assert.ok(formatHistoryDateLabel('2025-12-20', '2026-05-10').label.includes('2025年12月20日'));
  assert.equal(formatHistoryDateLabel(null, '2026-05-10').label, '早期记录 / 筛查录入');
});

test('buildLearnedCharHistory separates app-learned sources vs screened chars and attaches related stories', () => {
  let progress = {
    ...createDefaultProgress(),
    recognizedChars: ['一', '二'], // screened baseline chars
    builtWordChars: ['青'],
  };

  // Day 1: settle a story with 晴, 清, 情 (情 stuck)
  progress = settleCompletedStory(progress, ['晴', '清', '情'], ['情'], '2026-05-08').nextProgress;
  // Day 2: learn 河 in cosmic game
  progress = applyCosmicSessionToProgress(progress, ['河'], [], '2026-05-09');
  // Day 3: trace & learn 问 in practice
  progress = recordAppLearnedChar(progress, '问', 'practice', '2026-05-10');
  progress = { ...progress, tracedChars: ['问'] };

  const settledStory = {
    ...CURATED_BEDTIME_STORIES[0],
    issueNumber: 1,
    settledAt: '2026-05-08',
    settledChars: ['晴', '清'],
    stuckChars: ['情'],
  };

  const history = buildLearnedCharHistory(
    DAILY_800_CHARACTERS,
    progress,
    [settledStory],
    '2026-05-10'
  );

  const byChar = new Map(history.map((h) => [h.char, h]));
  assert.equal(byChar.get('一')?.origin, 'screened');
  assert.equal(byChar.get('一')?.source, 'screened');
  assert.equal(byChar.get('一')?.lastReviewedAt, null);

  assert.equal(byChar.get('晴')?.origin, 'app-learned');
  assert.equal(byChar.get('晴')?.source, 'story');
  assert.equal(byChar.get('晴')?.lastReviewedAt, '2026-05-08');
  assert.equal(byChar.get('晴')?.relatedStories[0]?.title, settledStory.title);

  assert.equal(byChar.get('情')?.needsExtraReview, true);
  assert.equal(byChar.get('情')?.stageLabel, '重点复现');

  assert.equal(byChar.get('河')?.source, 'cosmic');
  assert.equal(byChar.get('河')?.lastReviewedAt, '2026-05-09');

  assert.equal(byChar.get('问')?.source, 'practice');
  assert.equal(byChar.get('问')?.isTraced, true);
  assert.equal(byChar.get('问')?.lastReviewedAt, '2026-05-10');

  assert.equal(byChar.get('青')?.source, 'wordbuilder');
  assert.equal(byChar.get('青')?.isBuiltWord, true);

  const summary = summarizeLearnedHistory(history, progress, [settledStory]);
  assert.equal(summary.screenedKnownCount, 2);
  assert.equal(summary.appLearnedCount, 6);
  assert.equal(summary.needsReviewCount, 1);
  assert.equal(summary.storySourceCount, 3);
  assert.equal(summary.cosmicSourceCount, 1);
  assert.equal(summary.practiceSourceCount, 2); // 问 (practice) + 青 (wordbuilder)
  assert.equal(summary.settledStoriesCount, 1);
});

test('groupHistoryByDate orders newest date first and keeps undated items last', () => {
  let progress = {
    ...createDefaultProgress(),
    recognizedChars: ['一'],
  };
  progress = settleCompletedStory(progress, ['晴'], [], '2026-05-08').nextProgress;
  progress = recordAppLearnedChar(progress, '问', 'practice', '2026-05-10');

  const settledStory = {
    ...CURATED_BEDTIME_STORIES[0],
    issueNumber: 1,
    settledAt: '2026-05-08',
    settledChars: ['晴'],
    stuckChars: [],
  };

  const history = buildLearnedCharHistory(
    DAILY_800_CHARACTERS,
    progress,
    [settledStory],
    '2026-05-10'
  );
  const groups = groupHistoryByDate(history, [settledStory], '2026-05-10');

  assert.equal(groups[0].dateKey, '2026-05-10');
  assert.equal(groups[0].label, '今天');
  assert.equal(groups[0].items[0].char, '问');

  assert.equal(groups[1].dateKey, '2026-05-08');
  assert.equal(groups[1].label, '前天');
  assert.equal(groups[1].settledStories.length, 1);
  assert.equal(groups[1].settledStories[0].title, settledStory.title);

  assert.equal(groups[2].dateKey, 'undated');
  assert.equal(groups[2].items[0].char, '一');
});

test('groupHistoryByStory and groupHistoryByStage organize stories and Ebbinghaus buckets cleanly', () => {
  let progress = {
    ...createDefaultProgress(),
    recognizedChars: ['一'],
  };
  progress = settleCompletedStory(progress, ['晴', '清'], ['清'], '2026-05-08').nextProgress;
  // Advance 晴 to Lv2
  progress = recordAppLearnedChar(progress, '晴', 'story', '2026-05-09');

  const story1 = {
    ...CURATED_BEDTIME_STORIES[0],
    issueNumber: 1,
    settledAt: '2026-05-08',
    settledChars: ['晴'],
    stuckChars: ['清'],
  };

  const history = buildLearnedCharHistory(
    DAILY_800_CHARACTERS,
    progress,
    [story1],
    '2026-05-10'
  );

  const storyGroups = groupHistoryByStory(history, [story1], '2026-05-10');
  assert.equal(storyGroups.length, 1);
  assert.deepEqual(
    storyGroups[0].masteredItems.map((i) => i.char),
    ['晴']
  );
  assert.deepEqual(
    storyGroups[0].stuckItems.map((i) => i.char),
    ['清']
  );

  const stageGroups = groupHistoryByStage(history);
  const stageIds = stageGroups.map((g) => g.id);
  assert.deepEqual(stageIds, ['needs-review', 'lv2', 'screened']);
});

test('filterLearnedHistory filters by source/status and search term accurately', () => {
  let progress = {
    ...createDefaultProgress(),
    recognizedChars: ['一'],
  };
  progress = settleCompletedStory(progress, ['晴', '清'], ['清'], '2026-05-08').nextProgress;
  progress = applyCosmicSessionToProgress(progress, ['河'], [], '2026-05-09');

  const history = buildLearnedCharHistory(DAILY_800_CHARACTERS, progress, [], '2026-05-10');

  assert.deepEqual(
    filterLearnedHistory(history, { filter: 'screened' }).map((i) => i.char),
    ['一']
  );
  assert.deepEqual(
    filterLearnedHistory(history, { filter: 'cosmic' }).map((i) => i.char),
    ['河']
  );
  assert.deepEqual(
    filterLearnedHistory(history, { filter: 'all', search: '清' }).map((i) => i.char),
    ['清']
  );
  assert.ok(
    filterLearnedHistory(history, { filter: 'needs-review' }).some((i) => i.char === '清')
  );
});

test('flagCharNeedsReview marks a forgotten previously-learned or screened char for priority review', () => {
  const base = {
    ...createDefaultProgress(),
    recognizedChars: ['一', '晴'],
  };
  const flagged = flagCharNeedsReview(base, '晴', '2026-05-10');
  assert.equal(flagged.recognizedChars.includes('晴'), false);
  assert.equal(flagged.charMemory?.['晴']?.needsExtraReview, true);
  assert.equal(flagged.charMemory?.['晴']?.stage, 1);
  assert.equal(flagged.charMemory?.['晴']?.lastReviewedAt, '2026-05-10');
  assert.equal(flagged.charMemory?.['晴']?.nextDueDate, '2026-05-10');
  assert.ok(flagged.mistakeChars.includes('晴'));
  assert.ok(flagged.checkInDates.includes('2026-05-10'));
});
