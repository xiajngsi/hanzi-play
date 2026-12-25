import test from 'node:test';
import assert from 'node:assert/strict';
import { RADICALS_80 } from '../data/radicals80';
import {
  buildPullStripRefillStrips,
  buildRadicalCraftEntries,
  buildRecommendedMultiMaterialPack,
  createDefaultCraftQueueItem,
  EPSON_L4266_MATERIALS,
  getAllStemWheelOptions,
  getFeaturedCraftRadicals,
  planEpsonPrintBatches,
  RADICAL_CRAFT_META,
  RADICAL_CRAFT_ORDER,
} from './radicalCraftEngine';

const EMPTY_PROGRESS = {
  recognizedChars: [] as string[],
  charMemory: {},
  completedStoryCount: 0,
  mistakeChars: [] as string[],
};

test('curated radicals (日/门/木/月/氵) produce accurate photo-matched partner components & dual words', () => {
  const door = RADICALS_80.find((r) => r.symbol === '门')!;
  const entries = buildRadicalCraftEntries(door, EMPTY_PROGRESS);
  assert.ok(entries.length >= 5);
  const chuang = entries.find((e) => e.char === '闯');
  assert.ok(chuang, '门 radical should include 闯');
  assert.equal(chuang.partner, '马');
  assert.equal(chuang.words.length, 2);

  const water = RADICALS_80.find((r) => r.symbol === '氵')!;
  const waterEntries = buildRadicalCraftEntries(water, EMPTY_PROGRESS);
  const han = waterEntries.find((e) => e.char === '汗');
  assert.ok(han, '氵 radical should include 汗');
  assert.equal(han.partner, '干');
  assert.deepEqual(han.words, ['汗水', '汗珠']);
});

test('buildRadicalCraftEntries prioritizes child unlearned chars from global vocab', () => {
  const sun = RADICALS_80.find((r) => r.symbol === '日')!;
  const progressWithKnown = {
    ...EMPTY_PROGRESS,
    recognizedChars: ['明', '晴'],
  };
  const top6 = buildRadicalCraftEntries(sun, progressWithKnown, {
    maxCount: 6,
    prioritizeUnknown: true,
  });
  assert.equal(top6.length, 6);
  assert.ok(top6.every((e) => !e.isKnown));
  assert.ok(!top6.some((e) => e.char === '明' || e.char === '晴'));

  const allEntries = buildRadicalCraftEntries(sun, progressWithKnown, {
    maxCount: 30,
    prioritizeUnknown: true,
  });
  const firstKnownIdx = allEntries.findIndex((e) => e.isKnown);
  assert.ok(firstKnownIdx >= 6);
  assert.ok(allEntries.slice(firstKnownIdx).every((e) => e.isKnown));
  const knownSet = new Set(allEntries.slice(firstKnownIdx).map((e) => e.char));
  assert.ok(knownSet.has('明') && knownSet.has('晴'));
});

test('all 80 radicals generate valid craft entries without throwing', () => {
  for (const rad of RADICALS_80) {
    const entries = buildRadicalCraftEntries(rad, EMPTY_PROGRESS, { maxCount: 6 });
    assert.ok(entries.length > 0, `Radical ${rad.symbol} (${rad.name}) should produce craft entries`);
    for (const e of entries) {
      assert.ok(e.char.length > 0);
      assert.ok(e.partner.length > 0);
      assert.equal(e.words.length, 2);
    }
  }
});

test('getAllStemWheelOptions includes flagship 工 family (江扛杠红虹缸) plus all word families without duplicate 工', () => {
  const options = getAllStemWheelOptions(EMPTY_PROGRESS, true);
  assert.equal(options.length, 18);
  assert.equal(options.filter((o) => o.stem === '工').length, 1);
  const gong = options[0];
  assert.equal(gong.stem, '工');
  assert.deepEqual(
    gong.petals.map((p) => p.char),
    ['江', '扛', '杠', '红', '虹', '缸']
  );
  assert.deepEqual(
    gong.petals.map((p) => p.radicalSymbol),
    ['氵', '扌', '木', '纟', '虫', '缶']
  );
});

test('every craft type defines 2 separate physical components with dimension specs & Epson materials', () => {
  for (const craftId of RADICAL_CRAFT_ORDER) {
    const meta = RADICAL_CRAFT_META[craftId];
    assert.equal(meta.components.length, 2);
    assert.equal(meta.components[0].role, 'part-a');
    assert.equal(meta.components[1].role, 'part-b');
    assert.ok(meta.components[0].dimensionSpec.includes('mm'));
    assert.ok(meta.components[1].dimensionSpec.includes('mm'));
  }
});

test('planEpsonPrintBatches combines pull-strip onto 1 A4 sheet by default and splits other 4 toys into dedicated 1:1 sheets across 3 Epson material batches', () => {
  const waterId = RADICALS_80.find((r) => r.symbol === '氵')!.id;
  const pack = buildRecommendedMultiMaterialPack(waterId, 'stem-gong');
  const batches = planEpsonPrintBatches(pack);

  // 5 toys -> 9 A4 pages across 3 Epson material batches:
  // - 250g white cardstock (7 pages):
  //   pull-strip combined (底卡+长条同页) + radical-wheel part-a/b + stem-wheel part-a/b + flip-peek part-b + magnet-sticker part-a
  // - 180g light cardstock (1 page):
  //   flip-peek part-a (翻门盖板)
  // - A4 magnetic sheet (1 page):
  //   magnet-sticker part-b (软磁拼字块)
  assert.equal(batches.length, 3);
  assert.equal(batches[0].material.id, 'cardstock-250');
  assert.equal(batches[0].pages.length, 7);
  assert.equal(batches[1].material.id, 'cardstock-180');
  assert.equal(batches[1].pages.length, 1);
  assert.equal(batches[2].material.id, 'magnetic-sheet');
  assert.equal(batches[2].pages.length, 1);

  const pullCombined = batches[0].pages.find((p) => p.craftType === 'pull-strip');
  assert.equal(pullCombined?.componentRole, 'combined');

  for (const b of batches) {
    assert.ok(EPSON_L4266_MATERIALS[b.material.id].feedTray.includes('后进纸'));
  }
});

test('parents can explicitly split pull-strip onto 2 different materials or reprint ONLY Component B', () => {
  const sunId = RADICALS_80.find((r) => r.symbol === '日')!.id;

  const splitItem = createDefaultCraftQueueItem('pull-strip', sunId, {
    combineOnSinglePage: false,
    partAMaterialId: 'cardstock-250',
    partBMaterialId: 'cardstock-180',
  });
  const splitBatches = planEpsonPrintBatches([splitItem]);
  assert.equal(splitBatches.length, 2);
  assert.equal(splitBatches[0].pages[0].componentRole, 'part-a');
  assert.equal(splitBatches[1].pages[0].componentRole, 'part-b');

  const stripOnlyItem = createDefaultCraftQueueItem('pull-strip', sunId, {
    includePartA: false,
    includePartB: true,
    partBMaterialId: 'cardstock-180',
  });
  const batches = planEpsonPrintBatches([stripOnlyItem]);
  assert.equal(batches.length, 1);
  assert.equal(batches[0].material.id, 'cardstock-180');
  assert.equal(batches[0].pages.length, 1);
  assert.equal(batches[0].pages[0].componentRole, 'part-b');
  assert.ok(getFeaturedCraftRadicals().length === 80);
});

test('pull-strip honors custom selectedChars order and builds 4-strip A4 refill sheet', () => {
  const water = RADICALS_80.find((r) => r.symbol === '氵')!;
  const picked = buildRadicalCraftEntries(water, EMPTY_PROGRESS, {
    maxCount: 6,
    selectedChars: ['清', '河', '汗'],
  });
  assert.deepEqual(
    picked.map((e) => e.char),
    ['清', '河', '汗']
  );

  const refillRows = buildPullStripRefillStrips(water, EMPTY_PROGRESS, {
    maxStrips: 4,
    selectedChars: ['清', '河', '汗'],
  });
  assert.equal(refillRows.length, 4);
  assert.equal(refillRows[0].entries[0].char, '清');
  assert.equal(refillRows[0].entries[1].char, '河');

  const refillItem = createDefaultCraftQueueItem('pull-strip', water.id, {
    refillStripsMode: true,
    partBMaterialId: 'cardstock-180',
    selectedChars: ['清', '河', '汗'],
  });
  const refillBatches = planEpsonPrintBatches([refillItem]);
  assert.equal(refillBatches.length, 1);
  assert.equal(refillBatches[0].material.id, 'cardstock-180');
  assert.equal(refillBatches[0].pages.length, 1);
  assert.equal(refillBatches[0].pages[0].componentRole, 'refill-strips');
  assert.deepEqual(refillBatches[0].pages[0].selectedChars, ['清', '河', '汗']);
});

