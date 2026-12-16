import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RADICALS_80, RADICALS_FEATURED_ORDER } from '../data/radicals80';
import {
  DAILY_300_CHARACTERS,
  DAILY_800_CHARACTERS,
  DAILY_800_GROUPS,
  getCharactersForRadical,
} from '../data/characters300';
import { PATENT_CHANTS } from '../data/chants';
import {
  batchUpdateRecognizedChars,
  chunkForPrintPages,
  extractKnownCharsFromText,
  filterDailyCharacters,
  filterPrintDailyCharacters,
  filterRadicals,
  recordActivityDate,
  toggleRecognizedChar,
  validateImportedProgress,
} from './literacyEngine';

test('dataset contains exactly 80 unique radicals with sequential IDs 1..80', () => {
  assert.equal(RADICALS_80.length, 80);
  assert.equal(RADICALS_FEATURED_ORDER.length, 80);

  const ids = new Set(RADICALS_80.map((r) => r.id));
  assert.equal(ids.size, 80);
  for (let i = 1; i <= 80; i++) {
    assert.ok(ids.has(i), `Missing radical ID ${i}`);
  }

  const symbols = new Set(RADICALS_80.map((r) => r.symbol));
  assert.equal(symbols.size, 80, 'Duplicate radical symbol found');
});

test('dataset contains exactly 800 unique daily-use characters across 8 groups matching the uploaded 800-char table', () => {
  assert.equal(DAILY_800_CHARACTERS.length, 800);
  assert.equal(DAILY_300_CHARACTERS.length, 800);
  assert.equal(DAILY_800_GROUPS.length, 8);
  for (const g of DAILY_800_GROUPS) {
    assert.equal(Array.from(g.chars).length, 100, `Group ${g.index} should have 100 chars`);
  }

  const seenChars = new Set<string>();
  const duplicates: string[] = [];
  const radicalIds = new Set(RADICALS_80.map((r) => r.id));

  for (const item of DAILY_800_CHARACTERS) {
    if (seenChars.has(item.char)) {
      duplicates.push(item.char);
    }
    seenChars.add(item.char);
    assert.ok(radicalIds.has(item.radicalId), `Invalid radicalId ${item.radicalId} for ${item.char}`);
    assert.ok(item.pinyin.length > 0, `Empty pinyin for ${item.char}`);
    assert.ok(item.word.length > 0, `Empty word for ${item.char}`);
    assert.ok(item.mnemonic.length > 4, `Too short mnemonic for ${item.char}`);
  }

  assert.deepEqual(duplicates, [], `Found duplicate characters in DAILY_800: ${duplicates.join(', ')}`);

  // Verify 100% exact character-by-character match with the uploaded curriculum file
  const sourcePath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/___________800______d7e39499'
  );
  if (fs.existsSync(sourcePath)) {
    const raw = fs.readFileSync(sourcePath, 'utf8');
    const fileChars: string[] = [];
    for (const line of raw.split(/\r?\n/)) {
      const t = line.trim();
      if (t.length === 1 && /[\u4e00-\u9fff]/.test(t)) {
        fileChars.push(t);
      }
    }
    assert.equal(fileChars.length, 800);
    assert.deepEqual(
      DAILY_800_CHARACTERS.map((c) => c.char),
      fileChars,
      'DAILY_800_CHARACTERS order/content must match uploaded 800-character table'
    );
  }
});

test('every one of the 80 radicals yields at least 4 Fig-2 decomposition rows', () => {
  for (const rad of RADICALS_80) {
    const rows = getCharactersForRadical(rad.id);
    assert.ok(rows.length >= 4, `Radical ${rad.id} (${rad.symbol}) has only ${rows.length} Fig-2 rows`);
  }
});

test('all 80 radicals and all 800 daily characters exist in local hanzi-writer-data', () => {
  const dataDir = path.resolve(process.cwd(), 'node_modules/hanzi-writer-data');
  const missing: string[] = [];

  for (const rad of RADICALS_80) {
    const target = rad.writerChar ?? rad.symbol;
    if (!fs.existsSync(path.join(dataDir, `${target}.json`))) {
      missing.push(`radical:${rad.symbol}`);
    }
  }
  for (const item of DAILY_800_CHARACTERS) {
    if (!fs.existsSync(path.join(dataDir, `${item.char}.json`))) {
      missing.push(`char:${item.char}`);
    }
  }

  assert.deepEqual(missing, [], `Missing hanzi-writer-data files: ${missing.join(', ')}`);
});

test('patent chants cover all 80 radicals in 3-char 4-line format', () => {
  assert.equal(PATENT_CHANTS.length, 20);
  const covered = new Set<number>();
  for (const section of PATENT_CHANTS) {
    assert.equal(section.lines.length, 4);
    for (const line of section.lines) {
      assert.equal(line.length, 3);
      for (const ch of line) {
        assert.ok(ch.char.length === 1 && ch.pinyin.length > 0);
      }
    }
    section.radicalIds.forEach((id) => covered.add(id));
  }
  assert.equal(covered.size, 80);
});

test('radical and daily character filtering works deterministically', () => {
  const waterRadicals = filterRadicals(RADICALS_80, {
    search: '氵',
    category: 'all',
    startStroke: 'all',
    strokeGroup: 'all',
    mastery: 'all',
    masteredIds: new Set(),
  });
  assert.equal(waterRadicals.length, 1);
  assert.equal(waterRadicals[0].symbol, '氵');

  const gateChars = filterDailyCharacters(DAILY_800_CHARACTERS, {
    search: '问',
    theme: 'all',
    radicalId: 19,
    mastery: 'all',
    tracedChars: new Set(),
  });
  assert.equal(gateChars.length, 1);
  assert.equal(gateChars[0].char, '问');
});

test('A4 print chunking and progress validation behave reliably', () => {
  const pages80 = chunkForPrintPages(RADICALS_80, 3);
  assert.equal(pages80.length, 27);
  assert.equal(pages80[0].length, 3);
  assert.equal(pages80[26].length, 2);

  const pages800 = chunkForPrintPages(DAILY_800_CHARACTERS, 6);
  assert.equal(pages800.length, 134);
  assert.equal(pages800[0].length, 6);
  assert.equal(pages800[133].length, 2);

  const imported = validateImportedProgress({
    masteredRadicals: [1, 17, 17, 999],
    recognizedChars: ['问', '江', 'invalid'],
    tracedChars: ['问'],
    checkInDates: ['2026-12-10', 'bad-date'],
    speechRate: 0.75,
    gridStyle: 'mizige',
  });
  assert.ok(imported);
  assert.deepEqual(imported.masteredRadicals, [1, 17]);
  assert.deepEqual(imported.recognizedChars, ['问', '江']);
  assert.deepEqual(imported.checkInDates, ['2026-12-10']);
  assert.equal(imported.gridStyle, 'mizige');

  assert.deepEqual(recordActivityDate(['2026-12-09'], '2026-12-10'), ['2026-12-09', '2026-12-10']);
  assert.deepEqual(recordActivityDate(['2026-12-10'], '2026-12-10'), ['2026-12-10']);
});

test('known character screening and unknown-only filtering work end-to-end', () => {
  const validSet = new Set(DAILY_800_CHARACTERS.map((c) => c.char));
  const extracted = extractKnownCharsFromText('江河海湖，XYZ123江', validSet);
  assert.deepEqual(extracted, ['江', '河', '海', '湖']);

  let recognized: string[] = [];
  recognized = batchUpdateRecognizedChars(recognized, extracted, true);
  assert.equal(recognized.length, 4);

  recognized = toggleRecognizedChar(recognized, '问');
  assert.equal(recognized.length, 5);
  assert.ok(recognized.includes('问'));

  recognized = toggleRecognizedChar(recognized, '河');
  assert.equal(recognized.length, 4);
  assert.ok(!recognized.includes('河'));

  const knownSet = new Set(recognized);
  const unknownOnly = filterDailyCharacters(DAILY_800_CHARACTERS, {
    search: '',
    theme: 'all',
    radicalId: 'all',
    mastery: 'unknown',
    tracedChars: new Set(),
    recognizedChars: knownSet,
  });
  assert.equal(unknownOnly.length, 796);
  assert.ok(!unknownOnly.some((c) => c.char === '江'));
  assert.ok(unknownOnly.some((c) => c.char === '河'));

  const knownOnly = filterDailyCharacters(DAILY_800_CHARACTERS, {
    search: '',
    theme: 'all',
    radicalId: 'all',
    mastery: 'known',
    tracedChars: new Set(),
    recognizedChars: knownSet,
  });
  assert.equal(knownOnly.length, 4);

  const printUnknown = filterPrintDailyCharacters(
    DAILY_800_CHARACTERS,
    'unknown',
    knownSet,
    new Set(),
    false
  );
  assert.equal(printUnknown.length, 796);

  const printThemeSkipKnown = filterPrintDailyCharacters(
    DAILY_800_CHARACTERS,
    '自然感官',
    knownSet,
    new Set(),
    true
  );
  assert.ok(!printThemeSkipKnown.some((c) => c.char === '江'));
  assert.ok(printThemeSkipKnown.some((c) => c.char === '河'));
});
