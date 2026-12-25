import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateQuizRound,
  generateListenRadicalRound,
  generateTransferQuizRound,
  TRANSFER_GUESS_BANK,
} from './radicalQuizEngine';

test('TRANSFER_GUESS_BANK contains at least 20 distinct real transfer characters', () => {
  assert.ok(TRANSFER_GUESS_BANK.length >= 20);
  const chars = new Set(TRANSFER_GUESS_BANK.map((i) => i.char));
  assert.equal(chars.size, TRANSFER_GUESS_BANK.length);
});

test('generateTransferQuizRound returns 6 deterministic questions with 3 options and 1 correct answer each', () => {
  const roundA = generateTransferQuizRound([17, 4], 6, 42);
  const roundB = generateTransferQuizRound([17, 4], 6, 42);

  assert.equal(roundA.length, 6);
  assert.deepEqual(
    roundA.map((q) => q.displayChar),
    roundB.map((q) => q.displayChar)
  );

  for (const q of roundA) {
    assert.equal(q.mode, 'transfer-guess');
    assert.equal(q.options.length, 3);
    assert.equal(q.options.filter((o) => o.isCorrect).length, 1);
    const labels = new Set(q.options.map((o) => o.label));
    assert.equal(labels.size, 3);
  }
});

test('generateListenRadicalRound returns 6 questions with unique radical symbols per question', () => {
  const round = generateListenRadicalRound([1, 17, 52], 6, 9);
  assert.equal(round.length, 6);

  for (const q of round) {
    assert.equal(q.mode, 'listen-find');
    assert.equal(q.options.length, 3);
    assert.equal(q.options.filter((o) => o.isCorrect).length, 1);
    const symbols = new Set(q.options.map((o) => o.symbol));
    assert.equal(symbols.size, 3);
  }
});

test('evaluateQuizRound scores stars accurately across thresholds', () => {
  assert.equal(evaluateQuizRound([true, true, true, true, true, true]).stars, 3);
  assert.equal(evaluateQuizRound([true, true, true, false, false, false]).stars, 2);
  assert.equal(evaluateQuizRound([true, false, false, false, false, false]).stars, 1);
});
