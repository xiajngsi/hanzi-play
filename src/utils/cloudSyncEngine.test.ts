import assert from 'node:assert/strict';
import test from 'node:test';
import type { BedtimeStory, LearningProgress } from '../types/literacy';
import {
  BLUEPRINT_LIMITS,
  computeProgressSyncHash,
  deserializeProgressFromFirestore,
  deserializeStoryFromFirestore,
  isProgressEmpty,
  isValidFirestoreDocId,
  mergeProgressForFirstSync,
  sanitizeProgressForFirestore,
  sanitizeStoryForFirestore,
  shouldPersistStoryToCloud,
} from './cloudSyncEngine';
import { createDefaultProgress } from './literacyEngine';

function makeBaseProgress(overrides: Partial<LearningProgress> = {}): LearningProgress {
  return {
    ...createDefaultProgress(),
    ...overrides,
  };
}

function makeSampleStory(overrides: Partial<BedtimeStory> = {}): BedtimeStory {
  return {
    id: 'ai-1734321000',
    title: '小河边的晴天',
    theme: 'nature-weather',
    source: 'ai',
    createdAt: '2026-12-16',
    targetChars: ['晴', '河', '鱼'],
    reviewChars: ['河'],
    newChars: ['晴', '鱼'],
    knownSupportCount: 18,
    sentences: [
      {
        text: '今天是大晴天。',
        tokens: [
          { char: '今', pinyin: 'jīn', isTarget: false, isPunctuation: false },
          { char: '天', pinyin: 'tiān', isTarget: false, isPunctuation: false },
          { char: '是', pinyin: 'shì', isTarget: false, isPunctuation: false },
          { char: '大', pinyin: 'dà', isTarget: false, isPunctuation: false },
          { char: '晴', pinyin: 'qíng', isTarget: true, isPunctuation: false },
          { char: '天', pinyin: 'tiān', isTarget: false, isPunctuation: false },
          { char: '。', pinyin: '', isTarget: false, isPunctuation: true },
        ],
      },
    ],
    vocabulary: [{ char: '晴', pinyin: 'qíng', word: '晴天', note: '日字旁，太阳出来就是晴天' }],
    parentQuestions: ['今天小河边的天气怎么样？'],
    illustrationPrompt: 'Warm watercolor riverside scene with sunny sky',
    completedChecks: {
      fingerRead: true,
      spottedChars: false,
      retold: false,
    },
    issueNumber: 3,
    settledAt: '2026-12-16',
    settledChars: ['晴', '河'],
    stuckChars: ['鱼'],
    ...overrides,
  };
}

test('sanitizeProgressForFirestore enforces schema limits and strips undefined values', () => {
  const oversizedChars = Array.from({ length: 1800 }, (_, i) => `字${i}`);
  const oversizedRadicals = Array.from({ length: 150 }, (_, i) => i + 1);
  const progress = makeBaseProgress({
    recognizedChars: oversizedChars,
    masteredRadicals: oversizedRadicals,
    speechRate: 9.9,
    gridStyle: 'mizige',
    completedStoryCount: 12.8,
    charMemory: {
      晴: {
        char: '晴',
        stage: 2,
        exposures: 3,
        lastReadStoryCount: 5,
        lastReviewedAt: '2026-12-16',
        nextDueStoryCount: 8,
        nextDueDate: '2026-12-19',
        needsExtraReview: undefined,
        source: 'story',
      },
    },
  });

  const sanitized = sanitizeProgressForFirestore(progress, 'user_123');
  assert.equal(sanitized.ownerId, 'user_123');
  assert.equal(sanitized.recognizedChars.length, BLUEPRINT_LIMITS.MAX_CHAR_LIST);
  assert.equal(sanitized.masteredRadicals.length, BLUEPRINT_LIMITS.MAX_RADICALS);
  assert.equal(sanitized.speechRate, 1.5);
  assert.equal(sanitized.gridStyle, 'mizige');
  assert.equal(sanitized.completedStoryCount, 12);
  // Firestore rejects undefined values
  assert.equal('needsExtraReview' in sanitized.charMemory['晴'], false);

  // Round-trip deserialize
  const deserialized = deserializeProgressFromFirestore(
    sanitized as unknown as Record<string, unknown>
  );
  assert.equal(deserialized.recognizedChars.length, BLUEPRINT_LIMITS.MAX_CHAR_LIST);
  assert.equal(deserialized.charMemory?.['晴']?.stage, 2);
});

test('mergeProgressForFirstSync performs lossless union and preserves screened-known Ebbinghaus exemption', () => {
  // Cloud already screened "一", "二" (recognized WITHOUT charMemory) and app-learned "晴" at stage 2
  const cloud = makeBaseProgress({
    recognizedChars: ['一', '二', '晴'],
    masteredRadicals: [1, 17],
    tracedChars: ['晴'],
    checkInDates: ['2026-12-14'],
    completedStoryCount: 4,
    charMemory: {
      晴: {
        char: '晴',
        stage: 2,
        exposures: 3,
        lastReadStoryCount: 4,
        lastReviewedAt: '2026-12-14',
        nextDueStoryCount: 7,
        nextDueDate: '2026-12-17',
        source: 'story',
      },
    },
  });

  // Local guest screened "三", app-learned "河" at stage 1, and also had a lower-stage record for "晴"
  const local = makeBaseProgress({
    recognizedChars: ['二', '三', '河', '晴'],
    masteredRadicals: [17, 25],
    builtWordChars: ['河'],
    checkInDates: ['2026-12-16'],
    completedStoryCount: 2,
    charMemory: {
      二: {
        char: '二',
        stage: 1,
        exposures: 1,
        lastReadStoryCount: 1,
        lastReviewedAt: '2026-12-15',
        nextDueStoryCount: 2,
        nextDueDate: '2026-12-16',
        source: 'story',
      },
      河: {
        char: '河',
        stage: 1,
        exposures: 1,
        lastReadStoryCount: 2,
        lastReviewedAt: '2026-12-16',
        nextDueStoryCount: 3,
        nextDueDate: '2026-12-17',
        source: 'story',
      },
      晴: {
        char: '晴',
        stage: 1,
        exposures: 1,
        lastReadStoryCount: 1,
        lastReviewedAt: '2026-12-12',
        nextDueStoryCount: 2,
        nextDueDate: '2026-12-13',
        source: 'story',
      },
    },
  });

  const merged = mergeProgressForFirstSync(local, cloud);
  // Lossless union of recognized characters & radicals
  assert.deepEqual(new Set(merged.recognizedChars), new Set(['一', '二', '三', '河', '晴']));
  assert.deepEqual(merged.masteredRadicals, [1, 17, 25]);
  assert.deepEqual(merged.builtWordChars, ['河']);
  assert.deepEqual(merged.tracedChars, ['晴']);
  assert.equal(merged.completedStoryCount, 4);

  // Screened-known chars ("一", "二") MUST stay exempt from Ebbinghaus charMemory
  assert.equal(merged.charMemory?.['一'], undefined);
  assert.equal(merged.charMemory?.['二'], undefined);
  // App-learned char "河" is preserved, and "晴" keeps higher stage (2)
  assert.equal(merged.charMemory?.['河']?.stage, 1);
  assert.equal(merged.charMemory?.['晴']?.stage, 2);
});

test('computeProgressSyncHash is stable across array reorderings and sensitive to real mutations', () => {
  const a = makeBaseProgress({
    recognizedChars: ['日', '月', '水'],
    masteredRadicals: [17, 1],
  });
  const b = makeBaseProgress({
    recognizedChars: ['水', '日', '月'],
    masteredRadicals: [1, 17],
  });
  const c = makeBaseProgress({
    recognizedChars: ['水', '日', '月', '火'],
    masteredRadicals: [1, 17],
  });

  assert.equal(computeProgressSyncHash(a), computeProgressSyncHash(b));
  assert.notEqual(computeProgressSyncHash(a), computeProgressSyncHash(c));
  assert.equal(isProgressEmpty(createDefaultProgress()), true);
  assert.equal(isProgressEmpty(a), false);
});

test('sanitizeStoryForFirestore and deserializeStoryFromFirestore round-trip cleanly', () => {
  const story = makeSampleStory();
  const sanitized = sanitizeStoryForFirestore(story, 'owner_abc');

  assert.equal(sanitized.ownerId, 'owner_abc');
  assert.equal(sanitized.id, 'ai-1734321000');
  assert.equal(sanitized.source, 'ai');
  assert.equal(sanitized.issueNumber, 3);
  assert.deepEqual(sanitized.settledChars, ['晴', '河']);
  assert.deepEqual(sanitized.stuckChars, ['鱼']);

  const roundTripped = deserializeStoryFromFirestore(
    sanitized as unknown as Record<string, unknown>
  );
  assert.ok(roundTripped);
  assert.equal(roundTripped.id, story.id);
  assert.equal(roundTripped.title, story.title);
  assert.equal(roundTripped.issueNumber, 3);
  assert.equal(roundTripped.settledAt, '2026-12-16');
  assert.deepEqual(roundTripped.settledChars, ['晴', '河']);
  assert.deepEqual(roundTripped.stuckChars, ['鱼']);
  assert.equal(roundTripped.completedChecks.fingerRead, true);
});

test('shouldPersistStoryToCloud and isValidFirestoreDocId validate boundaries', () => {
  const untouchedCurated = makeSampleStory({
    id: 'curated-sunny',
    source: 'curated',
    completedChecks: { fingerRead: false, spottedChars: false, retold: false },
    settledAt: undefined,
    issueNumber: undefined,
  });
  const settledCurated = makeSampleStory({
    id: 'curated-sunny',
    source: 'curated',
    settledAt: '2026-12-16',
  });
  const aiStory = makeSampleStory({ source: 'ai' });

  assert.equal(shouldPersistStoryToCloud(untouchedCurated), false);
  assert.equal(shouldPersistStoryToCloud(settledCurated), true);
  assert.equal(shouldPersistStoryToCloud(aiStory), true);

  assert.equal(isValidFirestoreDocId('ai-1734321000'), true);
  assert.equal(isValidFirestoreDocId('bad..id$$$'), false);
  assert.equal(isValidFirestoreDocId('a'.repeat(129)), false);
  assert.equal(isValidFirestoreDocId(''), false);
});
