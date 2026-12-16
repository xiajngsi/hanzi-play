import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCosmicSessionToProgress,
  buildCosmicCharPool,
  buildCosmicSession,
  createInitialCosmicGameState,
  evaluatePlanetSelection,
  generatePlanetPositions,
  getActiveTargetPlanetIds,
} from './cosmicGameEngine';
import type { LearningProgress } from '../types/literacy';

function makeBaseProgress(overrides: Partial<LearningProgress> = {}): LearningProgress {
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
    completedStoryCount: 2,
    ...overrides,
  };
}

test('buildCosmicCharPool prioritizes needsExtraReview and Ebbinghaus due-review chars ahead of new chars', () => {
  const progress = makeBaseProgress({
    recognizedChars: ['河', '晴'],
    charMemory: {
      河: {
        char: '河',
        stage: 1,
        exposures: 1,
        lastReadStoryCount: 1,
        lastReviewedAt: '2026-12-10',
        nextDueStoryCount: 2,
        nextDueDate: '2026-12-11',
        needsExtraReview: true,
      },
      晴: {
        char: '晴',
        stage: 2,
        exposures: 2,
        lastReadStoryCount: 0,
        lastReviewedAt: '2026-12-08',
        nextDueStoryCount: 2,
        nextDueDate: '2026-12-11',
      },
    },
  });

  const pool = buildCosmicCharPool(progress, '2026-12-13');
  assert.equal(pool[0].char, '河');
  assert.equal(pool[0].role, 'review-stuck');
  assert.equal(pool[1].char, '晴');
  assert.equal(pool[1].role, 'review-due');
  assert.equal(pool[2].role, 'new');
});

test('generatePlanetPositions spreads 9 planets in 3D without overlapping', () => {
  const pts = generatePlanetPositions(9, 7.0, 1);
  assert.equal(pts.length, 9);
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(
        pts[i].x - pts[j].x,
        pts[i].y - pts[j].y,
        pts[i].z - pts[j].z
      );
      assert.ok(d >= 3.2, `Expected non-overlapping distance >= 3.2, got ${d}`);
    }
  }
});

test('voice-hunt session runs full 5-round loop with gentle hint escalation and reaches victory', () => {
  const session = buildCosmicSession('voice-hunt', makeBaseProgress(), 0, '2026-12-13');
  assert.equal(session.planets.length, 9);
  assert.equal(session.rounds.length, 5);

  let state = createInitialCosmicGameState(session);

  // Trigger a wrong pick first on round 0 to verify hint escalation
  const targetId = getActiveTargetPlanetIds(state)[0];
  const wrongPlanet = session.planets.find((p) => p.id !== targetId)!;
  const wrong1 = evaluatePlanetSelection(state, wrongPlanet.id);
  assert.equal(wrong1.kind, 'wrong');
  assert.equal(wrong1.nextState.hintTier, 1);

  const wrong2 = evaluatePlanetSelection(wrong1.nextState, wrongPlanet.id);
  assert.equal(wrong2.kind, 'wrong');
  assert.equal(wrong2.nextState.hintTier, 2);
  assert.equal(wrong2.spotlightPlanetId, targetId);
  assert.ok(wrong2.nextState.struggledChars.length === 1);

  state = wrong2.nextState;
  // Now clear all 5 rounds cleanly
  for (let r = 0; r < session.rounds.length; r++) {
    const activeTargets = getActiveTargetPlanetIds(state);
    assert.equal(activeTargets.length, 1);
    const res = evaluatePlanetSelection(state, activeTargets[0]);
    state = res.nextState;
    if (r < session.rounds.length - 1) {
      assert.equal(res.kind, 'correct-round');
    } else {
      assert.equal(res.kind, 'victory');
      assert.equal(state.isVictory, true);
    }
  }
  assert.equal(state.starsEarned, 5);
});

test('word-link session generates valid 2-char everyday words with both planets present and links them', () => {
  const session = buildCosmicSession('word-link', makeBaseProgress(), 2, '2026-12-13');
  assert.ok(session.rounds.length >= 3);
  const planetChars = new Set(session.planets.map((p) => p.char));
  for (const r of session.rounds) {
    assert.equal(r.targetChars.length, 2);
    assert.ok(planetChars.has(r.targetChars[0]));
    assert.ok(planetChars.has(r.targetChars[1]));
  }

  let state = createInitialCosmicGameState(session);
  const firstTarget = getActiveTargetPlanetIds(state)[0];
  const step1 = evaluatePlanetSelection(state, firstTarget);
  assert.equal(step1.kind, 'correct-step');
  assert.equal(step1.nextState.linkStepIndex, 1);
  assert.equal(step1.nextState.activeAnchorPlanetId, firstTarget);

  const secondTarget = getActiveTargetPlanetIds(step1.nextState)[0];
  const step2 = evaluatePlanetSelection(step1.nextState, secondTarget);
  assert.equal(step2.kind, 'correct-round');
  assert.equal(step2.nextState.completedLinks.length, 1);
  assert.deepEqual(step2.nextState.completedLinks[0], [firstTarget, secondTarget]);
});

test('radical-nebula session spawns a concrete visual radical core and 4 matching planets to absorb', () => {
  for (let seed = 0; seed < 5; seed++) {
    const s = buildCosmicSession('radical-nebula', makeBaseProgress(), seed, '2026-12-13');
    assert.ok(s.radicalCore);
    assert.ok(!['十', '一', '丶', '丨'].includes(s.radicalCore.symbol), `Unexpected abstract radical: ${s.radicalCore.symbol}`);
  }
  const session = buildCosmicSession('radical-nebula', makeBaseProgress(), 0, '2026-12-13');
  assert.ok(session.radicalCore);
  assert.equal(session.rounds.length, 1);
  assert.equal(session.rounds[0].targetChars.length, 4);

  let state = createInitialCosmicGameState(session);
  for (let i = 0; i < 4; i++) {
    const remainingTargets = getActiveTargetPlanetIds(state);
    assert.equal(remainingTargets.length, 4 - i);
    const out = evaluatePlanetSelection(state, remainingTargets[0]);
    state = out.nextState;
    if (i === 3) {
      assert.equal(out.kind, 'victory');
      assert.equal(state.isVictory, true);
    } else {
      assert.equal(out.kind, 'correct-step');
    }
  }
});

test('applyCosmicSessionToProgress syncs clean chars, struggled chars, and check-in date', () => {
  const base = makeBaseProgress({ recognizedChars: ['日'] });
  const updated = applyCosmicSessionToProgress(base, ['日', '月'], ['山'], '2026-12-13');
  assert.ok(updated.recognizedChars.includes('月'));
  assert.equal(updated.charMemory?.['月']?.stage, 1);
  assert.equal(updated.charMemory?.['山']?.needsExtraReview, true);
  assert.ok(updated.checkInDates.includes('2026-12-13'));
});
