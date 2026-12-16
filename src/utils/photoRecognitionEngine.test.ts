import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_800_CHARACTERS } from '../data/characters300';
import { RADICALS_80 } from '../data/radicals80';
import {
  extractUniqueCjkChars,
  inferImageMimeType,
  matchRecognizedRadicals,
  mergeRecognitionResults,
  normalizeRecognitionResult,
  validateRecognizeRequestPayload,
} from './photoRecognitionEngine';

test('extractUniqueCjkChars extracts deduplicated single Chinese characters in order', () => {
  const result = extractUniqueCjkChars(['一二三', 'ABC123，。！', '三四一', '山水']);
  assert.deepEqual(result, ['一', '二', '三', '四', '山', '水']);
});

test('matchRecognizedRadicals matches by symbol, exact name, and composite string', () => {
  const matched = matchRecognizedRadicals(['氵', '单人旁', '门 门字框', 'invalid'], RADICALS_80);
  const symbols = matched.map((r) => r.symbol);
  assert.ok(symbols.includes('氵'));
  assert.ok(symbols.includes('亻'));
  assert.ok(symbols.includes('门'));
  assert.equal(matched.length, 3);
});

test('normalizeRecognitionResult maps 800-char catalog items, extra chars, uncertain chars, and radicals', () => {
  const res = normalizeRecognitionResult(
    {
      detectedSheetType: 'daily-800',
      knownChars: ['水', '一', '龘', '一'],
      uncertainChars: ['火', '水'],
      knownRadicals: ['氵', '木字旁'],
      summary: '识别到第一组字表勾选结果。',
    },
    {
      markRule: 'marked-as-known',
      sheetHint: 'group-1',
      dailyChars: DAILY_800_CHARACTERS,
      radicals: RADICALS_80,
    }
  );

  assert.equal(res.detectedGroupIndex, 1);
  assert.deepEqual(
    res.matchedChars.map((c) => c.char),
    ['一', '水']
  );
  assert.deepEqual(res.extraChars, ['龘']);
  assert.deepEqual(res.uncertainChars, ['火']);
  assert.equal(res.matchedRadicals.length, 2);
});

test('normalizeRecognitionResult derives known chars by group inversion in marked-as-unknown mode', () => {
  const group1Chars = DAILY_800_CHARACTERS.filter((c) => c.rank >= 1 && c.rank <= 100);
  const unknownSamples = [group1Chars[0].char, group1Chars[1].char];
  const uncertainSample = [group1Chars[2].char];

  const res = normalizeRecognitionResult(
    {
      detectedSheetType: 'daily-800',
      knownChars: [],
      markedUnknownChars: unknownSamples,
      uncertainChars: uncertainSample,
    },
    {
      markRule: 'marked-as-unknown',
      sheetHint: 'group-1',
      dailyChars: DAILY_800_CHARACTERS,
      radicals: RADICALS_80,
    }
  );

  assert.equal(res.matchedChars.length, 97);
  const matchedSet = new Set(res.matchedChars.map((c) => c.char));
  assert.equal(matchedSet.has(unknownSamples[0]), false);
  assert.equal(matchedSet.has(unknownSamples[1]), false);
  assert.equal(matchedSet.has(uncertainSample[0]), false);
  assert.equal(matchedSet.has(group1Chars[3].char), true);
  assert.deepEqual(res.uncertainChars, uncertainSample);
});

test('mergeRecognitionResults combines multiple sheets cleanly and promotes resolved uncertain chars', () => {
  const r1 = normalizeRecognitionResult(
    {
      knownChars: ['一', '二'],
      uncertainChars: ['三', '四'],
      knownRadicals: ['氵'],
    },
    {
      markRule: 'marked-as-known',
      sheetHint: 'group-1',
      dailyChars: DAILY_800_CHARACTERS,
      radicals: RADICALS_80,
    }
  );

  const r2 = normalizeRecognitionResult(
    {
      knownChars: ['二', '三', '山'],
      uncertainChars: ['火'],
      knownRadicals: ['氵', '木'],
    },
    {
      markRule: 'marked-as-known',
      sheetHint: 'group-1',
      dailyChars: DAILY_800_CHARACTERS,
      radicals: RADICALS_80,
    }
  );

  const merged = mergeRecognitionResults([r1, r2]);
  assert.deepEqual(
    merged.matchedChars.map((c) => c.char),
    ['一', '二', '三', '山']
  );
  assert.deepEqual(merged.uncertainChars, ['四', '火']);
  assert.equal(merged.matchedRadicals.length, 2);
  assert.equal(merged.detectedSheetType, 'mixed');
});

test('validateRecognizeRequestPayload enforces MIME allowlist, size bounds, and valid defaults', () => {
  const badMime = validateRecognizeRequestPayload({
    mimeType: 'application/pdf',
    base64Data: 'a'.repeat(120),
  });
  assert.equal(badMime.ok, false);

  const tinyData = validateRecognizeRequestPayload({
    mimeType: 'image/jpeg',
    base64Data: 'abc',
  });
  assert.equal(tinyData.ok, false);

  const valid = validateRecognizeRequestPayload({
    mimeType: 'IMAGE/PNG',
    base64Data: 'A'.repeat(200),
    markRule: 'marked-as-unknown',
    sheetHint: 'group-2',
    referenceChars: ['一', '二', 'invalid', '一'],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.mimeType, 'image/png');
    assert.equal(valid.markRule, 'marked-as-unknown');
    assert.equal(valid.sheetHint, 'group-2');
    assert.deepEqual(valid.referenceChars, ['一', '二']);
  }
});

test('inferImageMimeType resolves iPhone HEIC/HEIF and standard image extensions even when browser reports empty or octet-stream', () => {
  assert.equal(inferImageMimeType('IMG_6981.HEIC', ''), 'image/heic');
  assert.equal(
    inferImageMimeType('IMG_6982.heic', 'application/octet-stream', 'application/octet-stream'),
    'image/heic'
  );
  assert.equal(inferImageMimeType('photo.HEIF', ''), 'image/heif');
  assert.equal(inferImageMimeType('sheet.png', 'image/png'), 'image/png');
  assert.equal(inferImageMimeType('sheet.webp', ''), 'image/webp');
  assert.equal(inferImageMimeType('sheet.JPG', ''), 'image/jpeg');
  assert.equal(inferImageMimeType('unknown', 'image/jpeg'), 'image/jpeg');
  assert.equal(inferImageMimeType('unknown', ''), 'image/jpeg');
});
