import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_800_CHARACTERS, DAILY_CHAR_BY_CHAR } from '../data/characters300';
import { RADICALS_80 } from '../data/radicals80';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import {
  CHARACTER_METHOD_ORDER,
  countCharactersByMethod,
  filterCharactersByMethod,
  getCharacterMethodProfile,
} from './characterMethodEngine';
import { extractStoryRadicals, getMicroReadingForRadical } from './radicalReadingEngine';

test('all 800 daily characters classify into valid 6-method profiles with non-empty counts per method', () => {
  const counts = countCharactersByMethod(DAILY_800_CHARACTERS);
  let total = 0;
  for (const method of CHARACTER_METHOD_ORDER) {
    assert.ok(counts[method] > 0, `Expected at least 1 character for method ${method}`);
    total += counts[method];
  }
  assert.equal(total, 800);
});

test('representative characters map to accurate Chinese literacy methods', () => {
  assert.equal(getCharacterMethodProfile('山', DAILY_CHAR_BY_CHAR.get('山')).method, 'pictograph');
  assert.equal(getCharacterMethodProfile('上', DAILY_CHAR_BY_CHAR.get('上')).method, 'indicative');
  assert.equal(getCharacterMethodProfile('的', DAILY_CHAR_BY_CHAR.get('的')).method, 'context-highfreq');
  assert.equal(getCharacterMethodProfile('休', DAILY_CHAR_BY_CHAR.get('休')).method, 'ideograph');
  assert.equal(getCharacterMethodProfile('清', DAILY_CHAR_BY_CHAR.get('清')).method, 'word-family');

  const flower = getCharacterMethodProfile('花', DAILY_CHAR_BY_CHAR.get('花'));
  assert.equal(flower.method, 'phonosemantic');
  assert.ok(flower.semanticHint && flower.semanticHint.includes('艹'));
});

test('filterCharactersByMethod returns exact subsets matching getCharacterMethodProfile', () => {
  const pictographs = filterCharactersByMethod(DAILY_800_CHARACTERS, 'pictograph');
  assert.ok(pictographs.length > 20);
  for (const item of pictographs) {
    assert.equal(getCharacterMethodProfile(item.char, item).method, 'pictograph');
  }
});

test('all 80 radicals produce complete full-pinyin micro-reading stories with target chars highlighted', () => {
  assert.equal(RADICALS_80.length, 80);
  for (const r of RADICALS_80) {
    const reading = getMicroReadingForRadical(r.id);
    assert.equal(reading.radicalId, r.id);
    assert.ok(reading.title.length >= 4, `Radical ${r.id} missing title`);
    assert.ok(reading.sentences.length >= 4, `Radical ${r.id} should have at least 4 lines`);
    const nonPunctTokens = reading.sentences.flatMap((s) => s.tokens).filter((t) => !t.isPunctuation);
    const targetHits = nonPunctTokens.filter((t) => t.isTarget);
    assert.ok(targetHits.length >= 2, `Radical ${r.id} (${r.name}) should highlight at least 2 target chars`);
    const withPinyin = nonPunctTokens.filter((t) => t.pinyin.length > 0);
    assert.ok(
      withPinyin.length / nonPunctTokens.length >= 0.85,
      `Radical ${r.id} (${r.name}) pinyin coverage too low (${withPinyin.length}/${nonPunctTokens.length})`
    );
  }
});

test('extractStoryRadicals surfaces distinct radicals from curated bedtime stories', () => {
  for (const story of CURATED_BEDTIME_STORIES) {
    const rads = extractStoryRadicals(story);
    assert.ok(rads.length >= 2, `Story ${story.title} should extract at least 2 radicals`);
    assert.ok(rads[0].charsInStory.length >= 1);
  }
});
