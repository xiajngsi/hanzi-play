import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_800_CHARACTERS, getCharactersForRadical } from '../data/characters300';
import { RADICALS_FEATURED_ORDER } from '../data/radicals80';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import { createDefaultProgress } from './literacyEngine';
import { settleCompletedStory } from './memoryEngine';
import { getStoryCoreStudyChars } from './storyEngine';
import {
  buildGlobalVocabSnapshot,
  buildMethodVocabBreakdown,
  pickGlobalRecommendedRadical,
  pickGlobalTodayTargets,
  pickRecommendedPrintableStory,
} from './globalVocabEngine';

test('pickGlobalTodayTargets excludes already-known chars and prioritizes stuck/due/unknown', () => {
  const firstThirty = DAILY_800_CHARACTERS.slice(0, 30).map((c) => c.char);
  const stuckChar = DAILY_800_CHARACTERS[50].char;
  const progress = {
    ...createDefaultProgress(),
    recognizedChars: firstThirty,
    mistakeChars: [stuckChar],
  };

  const res = pickGlobalTodayTargets(DAILY_800_CHARACTERS, progress, 5, '2026-05-01');
  assert.equal(res.mode, 'study');
  assert.equal(res.targets.length, 5);
  assert.equal(res.targets[0].item.char, stuckChar);
  assert.equal(res.targets[0].bucket, 'needs-review');

  const knownSet = new Set(firstThirty);
  for (const t of res.targets) {
    assert.ok(!knownSet.has(t.item.char), `already-known char ${t.item.char} must not be recommended`);
  }
});

test('pickGlobalRecommendedRadical auto-skips radicals whose chars are all already known', () => {
  const firstRadical = RADICALS_FEATURED_ORDER[0];
  const firstRadicalChars = getCharactersForRadical(firstRadical.id).map((c) => c.char);

  const progress = {
    ...createDefaultProgress(),
    // Note: masteredRadicals is empty, only recognizedChars is filled!
    masteredRadicals: [],
    recognizedChars: firstRadicalChars,
  };

  const rec = pickGlobalRecommendedRadical(progress, RADICALS_FEATURED_ORDER, '2026-05-01');
  assert.notEqual(
    rec.radical.id,
    firstRadical.id,
    'Should automatically skip first radical when all of its characters are already known'
  );
  assert.equal(rec.allKnown, false);
  assert.ok(rec.unlearnedChars.length > 0);

  const knownSet = new Set(firstRadicalChars);
  for (const ch of rec.unlearnedChars) {
    assert.ok(!knownSet.has(ch.char), `unlearnedChars must exclude already-known char ${ch.char}`);
  }
});

test('buildMethodVocabBreakdown surfaces dynamic unlearned preview chars instead of already-known examples', () => {
  // Mark classic hardcoded examples known
  const hardcodedKnown = ['日', '月', '山', '水', '火', '河', '江', '妈', '休', '明', '看', '上', '下', '本', '一', '二', '三', '好'];
  const progress = {
    ...createDefaultProgress(),
    recognizedChars: hardcodedKnown,
  };

  const breakdown = buildMethodVocabBreakdown(DAILY_800_CHARACTERS, progress, 3, '2026-05-01');
  const knownSet = new Set(hardcodedKnown);

  for (const entry of Object.values(breakdown)) {
    if (entry.unknownCount > 0) {
      assert.ok(entry.unlearnedPreviewChars.length > 0);
      for (const ch of entry.unlearnedPreviewChars) {
        assert.ok(!knownSet.has(ch), `Method ${entry.method} preview should not include known char ${ch}`);
      }
    }
  }
});

test('getStoryCoreStudyChars excludes already-known chars on 晴天小河边 even after settlement', () => {
  const baseStory = CURATED_BEDTIME_STORIES[0]; // 晴天小河边 (晴 清 青 请 情)
  // Simulate story previously settled, AND user manually marked 晴, 清, 青 as mastered (known)
  const settledStory = {
    ...baseStory,
    settledAt: '2026-05-01',
    settledChars: ['晴', '清', '青', '请', '情'],
  };

  const recognized = new Set(['晴', '清', '青', '今', '天', '是', '大', '小', '河', '的', '水', '真']);
  const charMemory = {}; // manually marked known -> no active consolidating record

  const core = getStoryCoreStudyChars(settledStory, recognized, 10, charMemory);
  assert.equal(core.isReviewFallback, false);
  assert.ok(!core.chars.includes('晴'), 'already-known 晴 must NOT appear in core study chars');
  assert.ok(!core.chars.includes('清'), 'already-known 清 must NOT appear in core study chars');
  assert.ok(!core.chars.includes('青'), 'already-known 青 must NOT appear in core study chars');
  assert.ok(core.chars.includes('请'), 'unknown 请 should still appear in core study chars');
  assert.ok(core.chars.includes('情'), 'unknown 情 should still appear in core study chars');
});

test('getStoryCoreStudyChars still preserves active Lv1-Lv3 reviewChars while filtering mastered chars', () => {
  const { nextProgress } = settleCompletedStory(
    createDefaultProgress(),
    ['湖', '池'],
    [],
    '2026-05-01'
  );
  const story = {
    ...CURATED_BEDTIME_STORIES[0],
    reviewChars: ['湖'],
    newChars: ['晴', '清'],
  };
  // Suppose 晴 was manually marked mastered (deleted from charMemory), while 湖 is Lv1 consolidating
  const recognized = new Set([...nextProgress.recognizedChars, '晴']);
  const core = getStoryCoreStudyChars(story, recognized, 10, nextProgress.charMemory);

  assert.ok(core.chars.includes('湖'), 'active Lv1 review char 湖 should stay');
  assert.ok(core.chars.includes('清'), 'unknown new char 清 should stay');
  assert.ok(!core.chars.includes('晴'), 'mastered char 晴 must be excluded');
});

test('pickRecommendedPrintableStory skips stories whose target chars are all already known', () => {
  const firstStory = CURATED_BEDTIME_STORIES[0];
  const progress = {
    ...createDefaultProgress(),
    recognizedChars: [...firstStory.targetChars],
  };

  const rec = pickRecommendedPrintableStory(CURATED_BEDTIME_STORIES, firstStory.id, progress, '2026-05-01');
  assert.ok(rec.story);
  assert.notEqual(rec.story.id, firstStory.id, 'Should skip fully-known first story');
  assert.equal(rec.isReviewOnly, false);
  assert.ok(rec.unlearnedTargetCount > 0);
});

test('buildGlobalVocabSnapshot counts match across known, unknown, and mastered buckets', () => {
  const known = DAILY_800_CHARACTERS.slice(0, 120).map((c) => c.char);
  const progress = {
    ...createDefaultProgress(),
    recognizedChars: known,
  };
  const snap = buildGlobalVocabSnapshot(DAILY_800_CHARACTERS, progress, '2026-05-01');
  assert.equal(snap.totalCatalog, DAILY_800_CHARACTERS.length);
  assert.equal(snap.knownCount, 120);
  assert.equal(snap.unknownCount, DAILY_800_CHARACTERS.length - 120);
  assert.equal(snap.allMastered, false);
});

test('pickGlobalTodayTargets NEVER surfaces already-recognized Lv1 due-review chars from settled stories', () => {
  const settledChars = DAILY_800_CHARACTERS.slice(0, 7).map((c) => c.char);
  const { nextProgress } = settleCompletedStory(
    createDefaultProgress(),
    settledChars,
    [],
    '2026-05-01'
  );

  // Immediately after settling Story #1, all 7 chars are Lv1 due-review AND in recognizedChars
  const snap = buildGlobalVocabSnapshot(DAILY_800_CHARACTERS, nextProgress, '2026-05-01');
  assert.equal(snap.dueReviewItems.length, 7);

  // "今日建议攻克 5 个生字" must ONLY show truly unlearned chars, NEVER any of the 7 recognized chars!
  const today = pickGlobalTodayTargets(DAILY_800_CHARACTERS, nextProgress, 5, '2026-05-01');
  assert.equal(today.mode, 'study');
  assert.equal(today.targets.length, 5);
  const recognizedSet = new Set(nextProgress.recognizedChars);
  for (const t of today.targets) {
    assert.equal(
      recognizedSet.has(t.item.char),
      false,
      `Already-recognized due-review char ${t.item.char} must NOT appear in 今日建议攻克 5 个生字`
    );
  }
});

test('settleCompletedStory preserves already-mastered chars instead of demoting them to Lv1', () => {
  const alreadyKnown = ['晴', '清'];
  const base = {
    ...createDefaultProgress(),
    recognizedChars: alreadyKnown,
  };
  const { nextProgress } = settleCompletedStory(base, ['晴', '清', '湖'], [], '2026-05-01');

  assert.equal(nextProgress.charMemory?.['晴'], undefined, 'already-mastered 晴 must stay mastered');
  assert.equal(nextProgress.charMemory?.['清'], undefined, 'already-mastered 清 must stay mastered');
  assert.equal(nextProgress.charMemory?.['湖']?.stage, 1, 'newly learned 湖 should enter Lv1');
  assert.ok(nextProgress.recognizedChars.includes('晴'));
  assert.ok(nextProgress.recognizedChars.includes('清'));
  assert.ok(nextProgress.recognizedChars.includes('湖'));
});

