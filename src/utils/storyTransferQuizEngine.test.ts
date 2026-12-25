import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import {
  buildWordTransferQuiz,
  filterStoriesByTier,
  partitionStoriesByCompletion,
} from './storyTransferQuizEngine';

test('buildWordTransferQuiz generates 5 deterministic transfer questions using NEW words different from story words', () => {
  const story = CURATED_BEDTIME_STORIES[0]; // 《海盗晴天寻宝》: 晴/清/青/请/情
  const q1 = buildWordTransferQuiz(story, story.targetChars, DAILY_800_CHARACTERS);
  const q2 = buildWordTransferQuiz(story, story.targetChars, DAILY_800_CHARACTERS);

  assert.deepEqual(q1, q2);
  assert.equal(q1.length, 5);

  for (const item of q1) {
    assert.equal(item.options.length, 4);
    assert.ok(item.options.includes(item.targetChar));
    assert.equal(new Set(item.options).size, 4);
    assert.ok(item.transferWord.includes(item.targetChar));
    assert.notEqual(
      item.transferWord,
      item.storyWord,
      `Transfer word for "${item.targetChar}" should differ from story word "${item.storyWord}"`
    );
    assert.ok(item.maskedWord.includes('□'));
    assert.ok(item.spokenPrompt.includes(item.transferWord));
  }
});

test('partitionStoriesByCompletion separates unread/active stories from settled archived stories cleanly', () => {
  const sample = CURATED_BEDTIME_STORIES.slice(0, 4).map((s, idx) =>
    idx < 2 ? { ...s, settledAt: '2026-12-20' } : s
  );

  const { activeStories, archivedStories } = partitionStoriesByCompletion(sample);
  assert.equal(activeStories.length, 2);
  assert.equal(archivedStories.length, 2);
  assert.ok(archivedStories.every((s) => Boolean(s.settledAt)));
  assert.ok(activeStories.every((s) => !s.settledAt));
});

test('filterStoriesByTier cleanly partitions the 12 curated stories into starter, intermediate, and fluent tiers', () => {
  const starter = filterStoriesByTier(CURATED_BEDTIME_STORIES, 'starter');
  const intermediate = filterStoriesByTier(CURATED_BEDTIME_STORIES, 'intermediate');
  const fluent = filterStoriesByTier(CURATED_BEDTIME_STORIES, 'fluent');
  const all = filterStoriesByTier(CURATED_BEDTIME_STORIES, 'all');

  assert.equal(all.length, CURATED_BEDTIME_STORIES.length);
  assert.ok(starter.length >= 4);
  assert.ok(intermediate.length >= 4);
  assert.ok(fluent.length >= 4);
  assert.equal(starter.length + intermediate.length + fluent.length, CURATED_BEDTIME_STORIES.length);
});
