import test from 'node:test';
import assert from 'node:assert/strict';
import type { LearningProgress } from '../types/literacy';
import {
  buildFishingSession,
  buildTwoCharWordPool,
  createInitialFishingGameState,
  escalateFishingHint,
  evaluateFishCatch,
  FISH_SPECIES_CATALOG,
  mergeHarvestIntoFishBook,
  type FishCollectionBook,
} from './oceanFishingEngine';

const EMPTY_PROGRESS: LearningProgress = {
  masteredRadicals: [],
  recognizedChars: [],
  tracedChars: [],
  builtWordChars: [],
  mistakeChars: [],
  checkInDates: [],
  speechRate: 0.85,
  gridStyle: 'tianzige',
};

test('FISH_SPECIES_CATALOG defines 24 distinct marine species across 4 plates with valid metadata', () => {
  assert.equal(FISH_SPECIES_CATALOG.length, 24);
  const idSet = new Set(FISH_SPECIES_CATALOG.map((sp) => sp.id));
  const nameSet = new Set(FISH_SPECIES_CATALOG.map((sp) => sp.name));
  const slotSet = new Set(
    FISH_SPECIES_CATALOG.map((sp) => `${sp.plateId}-${sp.row}-${sp.col}`)
  );

  assert.equal(idSet.size, 24, 'All 24 species IDs must be unique');
  assert.equal(nameSet.size, 24, 'All 24 Chinese species names must be unique');
  assert.equal(slotSet.size, 24, 'All 24 plate grid cells must be mapped 1-to-1');

  for (const sp of FISH_SPECIES_CATALOG) {
    assert.ok(sp.lengthRangeCm[0] > 0 && sp.lengthRangeCm[1] > sp.lengthRangeCm[0]);
    assert.ok(sp.funFact.length >= 10, `${sp.name} should have a kid-friendly fun fact`);
  }
});

test('buildTwoCharWordPool produces strictly 2-character Chinese words with pinyin and tracks unlearned priority', () => {
  const progress: LearningProgress = {
    ...EMPTY_PROGRESS,
    recognizedChars: ['大', '海', '白', '云'],
  };
  const pool = buildTwoCharWordPool(progress);
  assert.ok(pool.length >= 120, `Expected rich 2-char word pool, got ${pool.length}`);

  const twoHanzi = /^[\u4e00-\u9fff]{2}$/;
  for (const entry of pool) {
    assert.match(entry.word, twoHanzi, `Word "${entry.word}" must be exactly 2 Chinese characters`);
    assert.equal(entry.chars.length, 2);
    assert.ok(entry.pinyin.length > 0, `Word "${entry.word}" must have pinyin`);
  }

  const daHai = pool.find((w) => w.word === '大海');
  assert.ok(daHai);
  assert.equal(daHai.hasUnlearned, false, '大海 should be marked known when both 大 and 海 are recognized');

  const langHua = pool.find((w) => w.word === '浪花');
  assert.ok(langHua);
  assert.equal(langHua.hasUnlearned, true, '浪花 should be marked unlearned');
});

test('buildFishingSession assigns unique species and unique 2-character words within every wave', () => {
  const session = buildFishingSession('deep', EMPTY_PROGRESS, 7);
  assert.equal(session.rounds.length, 12);

  const targetSpeciesIds = new Set<string>();
  const targetWords = new Set<string>();

  for (const round of session.rounds) {
    assert.equal(round.waveFish.length, 6);
    const waveWords = new Set(round.waveFish.map((f) => f.word));
    const waveSpecies = new Set(round.waveFish.map((f) => f.species.id));
    assert.equal(waveWords.size, 6, 'No duplicate words inside a single wave');
    assert.equal(waveSpecies.size, 6, 'No duplicate fish species inside a single wave');

    const targetsInWave = round.waveFish.filter((f) => f.isTarget);
    assert.equal(targetsInWave.length, 1);

    targetSpeciesIds.add(round.targetSpecies.id);
    targetWords.add(round.targetWord.word);
  }

  assert.equal(targetSpeciesIds.size, 12, 'All 12 target rounds should showcase 12 distinct species');
  assert.equal(targetWords.size, 12, 'All 12 target words should be unique');
});

test('evaluateFishCatch handles wrong picks gently, escalates hints, records harvest, and reaches victory', () => {
  const session = buildFishingSession('reef', EMPTY_PROGRESS, 2);
  let state = createInitialFishingGameState(session);
  assert.equal(session.rounds.length, 8);

  // 1. Pick a wrong fish on round 0
  const round0 = session.rounds[0];
  const wrongFish = round0.waveFish.find((f) => !f.isTarget)!;
  const wrongOutcome = evaluateFishCatch(state, wrongFish.fishId, '2026-12-16');
  assert.equal(wrongOutcome.kind, 'wrong');
  assert.equal(wrongOutcome.nextState.roundIndex, 0);
  assert.equal(wrongOutcome.nextState.hintTier, 1);
  assert.equal(wrongOutcome.nextState.caughtHarvest.length, 0);
  assert.ok(wrongOutcome.nextState.struggledChars.includes(round0.targetWord.chars[0]));

  // Escalate hint manually to tier 2
  state = escalateFishingHint(wrongOutcome.nextState);
  assert.equal(state.hintTier, 2);

  // 2. Catch target fish on round 0 (after a miss -> firstTryClean = false)
  const target0 = round0.waveFish.find((f) => f.isTarget)!;
  const catch0 = evaluateFishCatch(state, target0.fishId, '2026-12-16');
  assert.equal(catch0.kind, 'caught');
  assert.equal(catch0.caughtRecord?.firstTryClean, false);
  assert.equal(catch0.nextState.caughtHarvest.length, 1);
  assert.equal(catch0.nextState.roundIndex, 1);
  assert.equal(catch0.nextState.hintTier, 0);

  // 3. Catch remaining 7 rounds cleanly to reach victory
  state = catch0.nextState;
  for (let i = 1; i < session.rounds.length; i += 1) {
    const r = session.rounds[i];
    const target = r.waveFish.find((f) => f.isTarget)!;
    const outcome = evaluateFishCatch(state, target.fishId, '2026-12-16');
    state = outcome.nextState;
    if (i < session.rounds.length - 1) {
      assert.equal(outcome.kind, 'caught');
    } else {
      assert.equal(outcome.kind, 'victory');
      assert.equal(state.isVictory, true);
    }
  }

  assert.equal(state.caughtHarvest.length, 8);
  assert.ok(state.cleanChars.length >= 10, 'Cleanly caught 2-char words should record cleanChars');
  assert.equal(state.maxStreak, 8);

  // 4. Merge into persistent fish collection book
  const initialBook: FishCollectionBook = {};
  const merged = mergeHarvestIntoFishBook(initialBook, state.caughtHarvest);
  assert.equal(merged.newlyUnlockedIds.length, 8);
  assert.equal(Object.keys(merged.nextBook).length, 8);

  // Merging the same harvest again updates catchCount without duplicating newlyUnlockedIds
  const mergedAgain = mergeHarvestIntoFishBook(merged.nextBook, state.caughtHarvest);
  assert.equal(mergedAgain.newlyUnlockedIds.length, 0);
  const firstSp = state.caughtHarvest[0].species.id;
  assert.equal(mergedAgain.nextBook[firstSp].catchCount, 2);
});
