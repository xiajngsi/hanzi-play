import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import {
  createDefaultProgress,
  filterDailyCharacters,
  validateImportedProgress,
} from './literacyEngine';
import {
  addDaysToDateKey,
  getCharMemoryStatus,
  getStoryPrintCharBadge,
  isScreenedKnownChar,
  planNextStoryRecipe,
  recordAppLearnedChar,
  settleCompletedStory,
  summarizeMemoryProgress,
  toggleAppLearnedChar,
} from './memoryEngine';
import { applyCosmicSessionToProgress } from './cosmicGameEngine';
import {
  buildStoryPrintGame,
  getStoryCoreStudyChars,
  mergeStoryLibrary,
} from './storyEngine';

test('settleCompletedStory defaults all non-stuck chars to Lv1 recognized and flags stuck chars for immediate review', () => {
  const initial = createDefaultProgress();
  const { nextProgress, summary } = settleCompletedStory(
    initial,
    ['湖', '池', '溪', '波', '浪'],
    ['溪'],
    '2026-05-01'
  );

  assert.equal(nextProgress.completedStoryCount, 1);
  assert.equal(summary.issueNumber, 1);
  assert.deepEqual(summary.stuckChars, ['溪']);
  assert.deepEqual(summary.newlyLearnedChars, ['湖', '池', '波', '浪']);

  // Default-recognized chars are added to recognizedChars and enter Lv1 (due next story / +1 day)
  for (const ch of ['湖', '池', '波', '浪']) {
    assert.ok(nextProgress.recognizedChars.includes(ch));
    const rec = nextProgress.charMemory?.[ch];
    assert.ok(rec);
    assert.equal(rec.stage, 1);
    assert.equal(rec.exposures, 1);
    assert.equal(rec.nextDueStoryCount, 2);
    assert.equal(rec.nextDueDate, '2026-05-02');
    assert.equal(rec.needsExtraReview, undefined);
  }

  // Stuck char is NOT added to recognizedChars and is flagged needsExtraReview for next story
  assert.equal(nextProgress.recognizedChars.includes('溪'), false);
  const stuckRec = nextProgress.charMemory?.['溪'];
  assert.ok(stuckRec);
  assert.equal(stuckRec.needsExtraReview, true);
  assert.equal(stuckRec.nextDueStoryCount, 2);
  assert.equal(stuckRec.nextDueDate, '2026-05-01');
  assert.ok(nextProgress.checkInDates.includes('2026-05-01'));
});

test('spaced-repetition progression advances Lv1 -> Lv2 -> Lv3 -> Lv4 across completed stories', () => {
  let progress = createDefaultProgress();

  // Story 1: learn 湖 -> Lv1 (next due story 2, +1d)
  progress = settleCompletedStory(progress, ['湖'], [], '2026-05-01').nextProgress;
  assert.equal(progress.charMemory?.['湖']?.stage, 1);
  assert.equal(progress.charMemory?.['湖']?.nextDueStoryCount, 2);
  assert.equal(progress.charMemory?.['湖']?.nextDueDate, '2026-05-02');

  // Story 2: reinforce 湖 -> Lv2 (next due story 4, +3d)
  progress = settleCompletedStory(progress, ['湖'], [], '2026-05-02').nextProgress;
  assert.equal(progress.charMemory?.['湖']?.stage, 2);
  assert.equal(progress.charMemory?.['湖']?.nextDueStoryCount, 4);
  assert.equal(progress.charMemory?.['湖']?.nextDueDate, '2026-05-05');

  // At Story 2 (nextStory = 3, same date 2026-05-02), 湖 is NOT due yet
  const statusNotDue = getCharMemoryStatus('湖', progress, '2026-05-02');
  assert.equal(statusNotDue.kind, 'consolidating');
  assert.equal(statusNotDue.isDue, false);

  // If 3 calendar days pass (2026-05-05), 湖 becomes due by date trigger!
  const statusDueByDate = getCharMemoryStatus('湖', progress, '2026-05-05');
  assert.equal(statusDueByDate.isDue, true);

  // Story 3: read other chars -> next story is 4, so 湖 becomes due by story count!
  progress = settleCompletedStory(progress, ['山'], [], '2026-05-02').nextProgress;
  const statusDueByCount = getCharMemoryStatus('湖', progress, '2026-05-02');
  assert.equal(statusDueByCount.isDue, true);

  // Story 4: reinforce 湖 -> Lv3 (next due story 8, +7d)
  progress = settleCompletedStory(progress, ['湖'], [], '2026-05-03').nextProgress;
  assert.equal(progress.charMemory?.['湖']?.stage, 3);
  assert.equal(progress.charMemory?.['湖']?.nextDueStoryCount, 8);
  assert.equal(progress.charMemory?.['湖']?.nextDueDate, '2026-05-10');

  // Story 5: reinforce 湖 -> Lv4 (mastered)
  const finalRes = settleCompletedStory(progress, ['湖'], [], '2026-05-10');
  assert.equal(finalRes.nextProgress.charMemory?.['湖']?.stage, 4);
  assert.deepEqual(finalRes.summary.masteredNowChars, ['湖']);
  const masteredStatus = getCharMemoryStatus('湖', finalRes.nextProgress, '2026-05-10');
  assert.equal(masteredStatus.kind, 'mastered');
  assert.equal(masteredStatus.isDue, false);
});

test('planNextStoryRecipe caps targetCount to <=5, prioritizes stuck chars first, and strictly draws newItems from unrecognized chars', () => {
  const initial = createDefaultProgress();
  // Use real characters from DAILY_800_CHARACTERS
  const sampleChars = DAILY_800_CHARACTERS.slice(0, 5).map((c) => c.char);
  const stuckChar = sampleChars[2];

  const { nextProgress } = settleCompletedStory(
    initial,
    sampleChars,
    [stuckChar],
    '2026-05-01'
  );

  // Even if caller passes 7, recipe strictly caps at 5 chars per picture book
  const recipe = planNextStoryRecipe(DAILY_800_CHARACTERS, nextProgress, {
    targetCount: 7,
    todayKey: '2026-05-01',
  });

  assert.equal(recipe.nextIssueNumber, 2);
  assert.equal(recipe.targetCount, 5);
  assert.equal(recipe.allTargetItems.length, 5);
  // Max review quota for 5-char story is 2; stuckChar MUST be #1!
  assert.equal(recipe.reviewItems.length, 2);
  assert.equal(recipe.reviewItems[0].item.char, stuckChar);
  assert.equal(recipe.reviewItems[0].reason, 'stuck');
  assert.equal(recipe.reviewItems[0].badgeLabel, '重点复现');
  assert.equal(recipe.reviewItems[1].reason, 'due-stage');
  assert.equal(recipe.newItems.length, 3);

  // None of newItems should overlap with reviewItems or already-recognized chars
  const reviewSet = new Set(recipe.reviewChars);
  const recognizedSet = new Set(nextProgress.recognizedChars);
  for (const item of recipe.newItems) {
    assert.equal(reviewSet.has(item.char), false);
    assert.equal(recognizedSet.has(item.char), false);
  }

  // With 3-char story count, total is 3 and max review quota is 1
  const recipe3 = planNextStoryRecipe(DAILY_800_CHARACTERS, nextProgress, {
    targetCount: 3,
    todayKey: '2026-05-01',
  });
  assert.equal(recipe3.allTargetItems.length, 3);
  assert.equal(recipe3.reviewItems.length, 1);
  assert.equal(recipe3.newItems.length, 2);
  assert.ok(recipe3.newItems.every((i) => !recognizedSet.has(i.char)));
});

test('backward compatibility: manually recognized chars without charMemory are treated as mastered and validated across storage', () => {
  const legacyRaw = {
    masteredRadicals: [17],
    recognizedChars: ['一', '二', '三'],
    tracedChars: [],
    builtWordChars: [],
    mistakeChars: [],
    checkInDates: ['2026-04-20'],
    speechRate: 0.82,
    gridStyle: 'tianzige',
  };
  const hydrated = validateImportedProgress(legacyRaw);
  assert.ok(hydrated);
  assert.equal(hydrated.completedStoryCount, 0);
  assert.deepEqual(hydrated.charMemory, {});

  const status = getCharMemoryStatus('一', hydrated, '2026-05-01');
  assert.equal(status.kind, 'mastered');
  assert.equal(status.stage, 4);

  const summary = summarizeMemoryProgress(DAILY_800_CHARACTERS, hydrated, '2026-05-01');
  assert.equal(summary.masteredCount, 3);
  assert.equal(summary.consolidatingCount, 0);
  assert.equal(summary.unseenCount, DAILY_800_CHARACTERS.length - 3);
});

test('filterDailyCharacters supports consolidating filter cleanly', () => {
  const base = createDefaultProgress();
  const sample = DAILY_800_CHARACTERS.slice(0, 4).map((c) => c.char);
  const { nextProgress } = settleCompletedStory(base, sample, [sample[0]], '2026-05-01');

  const consolidating = filterDailyCharacters(DAILY_800_CHARACTERS, {
    search: '',
    theme: 'all',
    radicalId: 'all',
    mastery: 'consolidating',
    tracedChars: new Set(),
    recognizedChars: new Set(nextProgress.recognizedChars),
    charMemory: nextProgress.charMemory,
  });

  assert.equal(consolidating.length, 4);
});

test('getStoryCoreStudyChars preserves explicit reviewChars even after they enter recognizedChars', () => {
  const story = {
    ...CURATED_BEDTIME_STORIES[0],
    reviewChars: ['湖', '池'],
    newChars: ['溪', '波', '浪'],
  };
  const recognized = new Set(['湖', '池']); // already default-recognized from Story #1!

  const core = getStoryCoreStudyChars(story, recognized, 10);
  assert.ok(core.chars.includes('湖'), 'review char 湖 must remain in story core study list');
  assert.ok(core.chars.includes('池'), 'review char 池 must remain in story core study list');
  assert.ok(core.chars.includes('溪'));

  // Print badge distinguishes review vs new
  const progress = settleCompletedStory(createDefaultProgress(), ['湖', '池'], [], '2026-05-01')
    .nextProgress;
  assert.equal(getStoryPrintCharBadge('湖', story, progress.charMemory).kind, 'review');
  assert.equal(getStoryPrintCharBadge('溪', story, progress.charMemory).kind, 'new');
});

test('buildStoryPrintGame interleaves reviewChars into Stage 1 and Stage 2', () => {
  const story = {
    ...CURATED_BEDTIME_STORIES[0],
    reviewChars: ['情', '请'],
  };
  const game = buildStoryPrintGame(story, ['晴', '清', '青', '请', '情'], story.reviewChars);
  const matchChars = game.matchLeft.map((m) => m.char);
  assert.ok(matchChars.includes('情') || matchChars.includes('请'));
  const blankChars = game.blanks.map((b) => b.char);
  assert.ok(blankChars.includes('情') || blankChars.includes('请'));
});

test('mergeStoryLibrary retains settledAt, issueNumber, settledChars, stuckChars on curated stories', () => {
  const curated = CURATED_BEDTIME_STORIES[0];
  const saved = {
    ...curated,
    issueNumber: 1,
    settledAt: '2026-05-01',
    settledChars: ['湖', '池'],
    stuckChars: ['溪'],
  };
  const merged = mergeStoryLibrary([saved], CURATED_BEDTIME_STORIES);
  const hit = merged.find((s) => s.id === curated.id);
  assert.ok(hit);
  assert.equal(hit.issueNumber, 1);
  assert.equal(hit.settledAt, '2026-05-01');
  assert.deepEqual(hit.stuckChars, ['溪']);
});

test('addDaysToDateKey handles month boundaries cleanly', () => {
  assert.equal(addDaysToDateKey('2026-05-30', 3), '2026-06-02');
});

test('non-800 story chars like 请 marked stuck are prioritized #1 in planNextStoryRecipe and counted in totalConsolidatingCount', () => {
  const initial = createDefaultProgress();
  const { nextProgress } = settleCompletedStory(
    initial,
    ['请', '晴', '清', '青', '情', '今', '天', '是', '大', '小'],
    ['请'],
    '2026-05-01'
  );

  const recipe = planNextStoryRecipe(DAILY_800_CHARACTERS, nextProgress, {
    targetCount: 7,
    todayKey: '2026-05-01',
    stories: CURATED_BEDTIME_STORIES,
  });

  assert.equal(recipe.reviewItems[0].item.char, '请');
  assert.equal(recipe.reviewItems[0].reason, 'stuck');
  assert.equal(recipe.reviewItems[0].badgeLabel, '重点复现');
  assert.equal(recipe.reviewItems[0].item.pinyin, 'qǐng');
  assert.equal(recipe.reviewItems[0].item.word, '请你');

  const summary = summarizeMemoryProgress(DAILY_800_CHARACTERS, nextProgress, '2026-05-01');
  assert.equal(summary.totalConsolidatingCount, 10);
  assert.equal(summary.totalStuckCount, 1);
  // 800-char catalog count matches the 7 characters in DAILY_800_CHARACTERS
  assert.equal(summary.consolidatingCount, 7);
});

test('resettling an already-settled story does not double-increment completedStoryCount or stages', () => {
  const initial = createDefaultProgress();
  const first = settleCompletedStory(initial, ['请', '晴', '清'], ['请'], '2026-05-01');
  assert.equal(first.nextProgress.completedStoryCount, 1);
  assert.equal(first.nextProgress.charMemory?.['晴']?.stage, 1);
  assert.equal(first.nextProgress.charMemory?.['清']?.stage, 1);

  // Parent edits settlement on the same story: marks 晴 stuck too, leaves 清 settled
  const updated = settleCompletedStory(
    first.nextProgress,
    ['请', '晴', '清'],
    ['请', '晴'],
    '2026-05-01',
    {
      isResettlement: true,
      existingIssueNumber: 1,
      previouslySettledChars: first.summary.defaultRecognizedChars,
      previouslyStuckChars: first.summary.stuckChars,
    }
  );

  assert.equal(updated.nextProgress.completedStoryCount, 1);
  assert.equal(updated.summary.issueNumber, 1);
  assert.equal(updated.nextProgress.charMemory?.['清']?.stage, 1);
  assert.equal(updated.nextProgress.charMemory?.['清']?.exposures, 1);
  assert.equal(updated.nextProgress.charMemory?.['晴']?.needsExtraReview, true);
  assert.equal(updated.nextProgress.recognizedChars.includes('晴'), false);
});

test('screened known chars are exempt from Ebbinghaus review and remain screened even if encountered in stories, tracing, or cosmic games', () => {
  const base = {
    ...createDefaultProgress(),
    recognizedChars: ['一', '二', '三'],
  };

  assert.equal(isScreenedKnownChar('一', base), true);
  const screenedStatus = getCharMemoryStatus('一', base, '2026-05-01');
  assert.equal(screenedStatus.kind, 'mastered');
  assert.equal(screenedStatus.origin, 'screened');
  assert.equal(screenedStatus.inEbbinghaus, false);
  assert.equal(screenedStatus.isDue, false);

  // Tracing or encountering a screened char in story/cosmic must NOT move it into Ebbinghaus
  const afterTrace = recordAppLearnedChar(base, '一', 'practice', '2026-05-01');
  assert.equal(isScreenedKnownChar('一', afterTrace), true);
  assert.equal(afterTrace.charMemory?.['一'], undefined);

  const afterStory = settleCompletedStory(afterTrace, ['一', '晴'], [], '2026-05-01').nextProgress;
  assert.equal(isScreenedKnownChar('一', afterStory), true);
  assert.equal(afterStory.charMemory?.['一'], undefined);
  assert.equal(afterStory.charMemory?.['晴']?.source, 'story');
  assert.equal(getCharMemoryStatus('晴', afterStory, '2026-05-01').origin, 'app-learned');
  assert.equal(getCharMemoryStatus('晴', afterStory, '2026-05-01').inEbbinghaus, true);

  const afterCosmic = applyCosmicSessionToProgress(
    afterStory,
    ['二', '清'],
    [],
    '2026-05-01'
  );
  assert.equal(isScreenedKnownChar('二', afterCosmic), true);
  assert.equal(afterCosmic.charMemory?.['二'], undefined);
  assert.equal(afterCosmic.charMemory?.['清']?.source, 'cosmic');
  assert.equal(getCharMemoryStatus('清', afterCosmic, '2026-05-01').origin, 'app-learned');
  assert.equal(getCharMemoryStatus('清', afterCosmic, '2026-05-01').inEbbinghaus, true);

  // Next story recipe MUST NEVER include screened chars 一/二/三 in reviewItems
  const recipe = planNextStoryRecipe(DAILY_800_CHARACTERS, afterCosmic, {
    targetCount: 7,
    todayKey: '2026-05-10',
  });
  for (const ch of ['一', '二', '三']) {
    assert.equal(recipe.reviewChars.includes(ch), false);
  }
  assert.ok(recipe.reviewChars.includes('晴') || recipe.reviewChars.includes('清'));

  // Summary splits screenedKnownCount vs appLearnedCount accurately
  const summary = summarizeMemoryProgress(DAILY_800_CHARACTERS, afterCosmic, '2026-05-01');
  assert.equal(summary.screenedKnownCount, 3);
  assert.equal(summary.appLearnedCount, 2);
  assert.equal(summary.appLearnedMasteredCount, 0);

  // Catalog filter separates screened vs app-learned cleanly
  const screenedList = filterDailyCharacters(DAILY_800_CHARACTERS, {
    search: '',
    theme: 'all',
    radicalId: 'all',
    mastery: 'screened',
    tracedChars: new Set(),
    recognizedChars: new Set(afterCosmic.recognizedChars),
    charMemory: afterCosmic.charMemory,
  });
  assert.deepEqual(
    screenedList.map((c) => c.char),
    ['一', '二', '三']
  );

  const appLearnedList = filterDailyCharacters(DAILY_800_CHARACTERS, {
    search: '',
    theme: 'all',
    radicalId: 'all',
    mastery: 'app-learned',
    tracedChars: new Set(),
    recognizedChars: new Set(afterCosmic.recognizedChars),
    charMemory: afterCosmic.charMemory,
  });
  assert.deepEqual(
    appLearnedList.map((c) => c.char).sort(),
    ['晴', '清'].sort()
  );
});

test('toggleAppLearnedChar records app-learned Lv1 and validateImportedProgress preserves cosmic/practice sources', () => {
  const base = createDefaultProgress();
  const learned = toggleAppLearnedChar(base, '湖', 'practice', '2026-05-01');
  assert.ok(learned.recognizedChars.includes('湖'));
  assert.equal(learned.charMemory?.['湖']?.source, 'practice');
  assert.equal(learned.charMemory?.['湖']?.stage, 1);

  const hydrated = validateImportedProgress(learned);
  assert.ok(hydrated);
  assert.equal(hydrated.charMemory?.['湖']?.source, 'practice');

  const unlearned = toggleAppLearnedChar(learned, '湖', 'practice', '2026-05-01');
  assert.equal(unlearned.recognizedChars.includes('湖'), false);
  assert.equal(unlearned.charMemory?.['湖'], undefined);
});


