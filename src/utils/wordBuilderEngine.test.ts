import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RADICALS_80 } from '../data/radicals80';
import { WORD_BUILDER_FAMILIES } from '../data/wordBuilderFamilies';
import {
  attemptCombine,
  buildPrintableCutoutCards,
  buildPrintableWorksheetBlock,
  filterWordFamilies,
  getFamilyStats,
  getTrayTilesForFamily,
  pickNextChallengeTarget,
  recordBuiltWordChar,
  selectWordBuilderPrintFamilies,
} from './wordBuilderEngine';

test('all 18 word-builder families link to valid radicals and exist in local hanzi-writer-data', () => {
  assert.equal(WORD_BUILDER_FAMILIES.length, 18);

  const validRadicalIds = new Set(RADICALS_80.map((r) => r.id));
  const dataDir = path.resolve(process.cwd(), 'node_modules/hanzi-writer-data');
  const missing: string[] = [];

  for (const family of WORD_BUILDER_FAMILIES) {
    if (!fs.existsSync(path.join(dataDir, `${family.stem}.json`))) {
      missing.push(`stem:${family.stem}`);
    }
    assert.ok(family.combinations.length >= 4, `Family ${family.id} has fewer than 4 combinations`);
    assert.ok(family.distractors.length >= 1, `Family ${family.id} has no distractors`);

    const seenResultChars = new Set<string>();
    const seenRadicals = new Set<string>();

    for (const combo of family.combinations) {
      assert.ok(
        validRadicalIds.has(combo.radicalId),
        `Invalid radicalId ${combo.radicalId} in family ${family.id}`
      );
      assert.ok(!seenResultChars.has(combo.resultChar), `Duplicate result ${combo.resultChar} in ${family.id}`);
      assert.ok(!seenRadicals.has(combo.radicalSymbol), `Duplicate radical ${combo.radicalSymbol} in ${family.id}`);
      seenResultChars.add(combo.resultChar);
      seenRadicals.add(combo.radicalSymbol);

      if (!fs.existsSync(path.join(dataDir, `${combo.resultChar}.json`))) {
        missing.push(`result:${combo.resultChar}`);
      }
    }

    for (const d of family.distractors) {
      assert.ok(!seenRadicals.has(d.radicalSymbol), `Distractor ${d.radicalSymbol} collides with valid radical in ${family.id}`);
    }
  }

  assert.deepEqual(missing, [], `Missing hanzi-writer-data JSONs: ${missing.join(', ')}`);
});

test('attemptCombine succeeds for valid radicals and returns kid-friendly hints for distractors', () => {
  const qing = WORD_BUILDER_FAMILIES.find((f) => f.id === 'qing')!;
  const ok = attemptCombine(qing, '氵');
  assert.equal(ok.matched, true);
  if (ok.matched) {
    assert.equal(ok.combination.resultChar, '清');
    assert.equal(ok.combination.word, '清水');
  }

  const bad = attemptCombine(qing, '火');
  assert.equal(bad.matched, false);
  if (!bad.matched) {
    assert.ok(bad.hint.includes('青'));
  }

  const tray = getTrayTilesForFamily(qing);
  assert.equal(tray.length, qing.combinations.length + qing.distractors.length);
  assert.ok(tray.some((t) => t.isDistractor && t.radicalSymbol === '火'));
});

test('unknown-only filtering, family stats, challenge picking, and built-word recording work cleanly', () => {
  const qing = WORD_BUILDER_FAMILIES.find((f) => f.id === 'qing')!;
  const allQingKnown = new Set(qing.combinations.map((c) => c.resultChar));

  const filtered = filterWordFamilies(WORD_BUILDER_FAMILIES, {
    search: '',
    onlyWithUnknownChars: true,
    recognizedChars: allQingKnown,
  });
  assert.equal(filtered.length, 17);
  assert.ok(!filtered.some((f) => f.id === 'qing'));

  const searchBao = filterWordFamilies(WORD_BUILDER_FAMILIES, {
    search: '泡泡',
    onlyWithUnknownChars: false,
    recognizedChars: new Set(),
  });
  assert.equal(searchBao.length, 1);
  assert.equal(searchBao[0].id, 'bao');

  const stats = getFamilyStats(qing, new Set(['清', '晴']), new Set(['清']));
  assert.equal(stats.total, 5);
  assert.equal(stats.builtCount, 2);
  assert.equal(stats.knownCount, 1);
  assert.equal(stats.unknownCount, 4);

  const firstChallenge = pickNextChallengeTarget(qing, new Set(['清']));
  assert.ok(firstChallenge);
  assert.equal(firstChallenge.resultChar, '晴');

  const secondChallenge = pickNextChallengeTarget(qing, new Set(['清']), '晴');
  assert.ok(secondChallenge);
  assert.equal(secondChallenge.resultChar, '请');

  let built: string[] = [];
  built = recordBuiltWordChar(built, '清');
  built = recordBuiltWordChar(built, '清');
  built = recordBuiltWordChar(built, '晴');
  assert.deepEqual(built, ['清', '晴']);
});

test('printable word-builder cut-out cards and connect-the-dots worksheets generate deterministically', () => {
  const qing = WORD_BUILDER_FAMILIES.find((f) => f.id === 'qing')!;

  const single = selectWordBuilderPrintFamilies(
    WORD_BUILDER_FAMILIES,
    'single-family',
    'qing',
    new Set()
  );
  assert.equal(single.length, 1);
  assert.equal(single[0].id, 'qing');

  // With 清 already recognized and skipRecognized=true, 1 stem + 4 remaining radicals = 5 cards
  const cardsSkipKnown = buildPrintableCutoutCards(single, {
    recognizedChars: new Set(['清']),
    skipRecognized: true,
    includeDistractors: false,
  });
  assert.equal(cardsSkipKnown.length, 5);
  assert.equal(cardsSkipKnown[0].kind, 'stem');
  assert.ok(!cardsSkipKnown.some((c) => c.symbol === '氵'));

  // With distractors included and skipRecognized=false: 1 stem + 5 radicals + 1 distractor = 7 cards
  const cardsWithTrap = buildPrintableCutoutCards(single, {
    recognizedChars: new Set(),
    skipRecognized: false,
    includeDistractors: true,
  });
  assert.equal(cardsWithTrap.length, 7);
  assert.ok(cardsWithTrap.some((c) => c.isDistractor && c.symbol === '火'));

  // Worksheet clues should be deranged (no clue sits directly across from its matching radical)
  const ws = buildPrintableWorksheetBlock(qing, new Set(), false);
  assert.ok(ws);
  assert.equal(ws.radicals.length, 5);
  assert.equal(ws.shuffledClues.length, 5);
  ws.radicals.forEach((rad, idx) => {
    assert.notEqual(
      ws.shuffledClues[idx].radicalSymbol,
      rad.radicalSymbol,
      'Right-hand clue should not sit straight across from its matching radical'
    );
  });
});
