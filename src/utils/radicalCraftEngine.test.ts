import test from 'node:test';
import assert from 'node:assert/strict';
import { RADICALS_80 } from '../data/radicals80';
import {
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

test('planEpsonPrintBatches splits ALL 5 toys into 10 dedicated 1:1 component pages grouped into 3 Epson material batches', () => {
  const waterId = RADICALS_80.find((r) => r.symbol === '氵')!.id;
  const pack = buildRecommendedMultiMaterialPack(waterId, 'stem-gong');
  const batches = planEpsonPrintBatches(pack);

  // 5 toys x 2 physical components = 10 dedicated A4 component pages:
  // - 250g white cardstock (7 pages):
  //   pull-strip part-a (底卡) + radical-wheel part-a/b + stem-wheel part-a/b + flip-peek part-b (底板) + magnet-sticker part-a (底板)
  // - 180g light cardstock (2 pages):
  //   pull-strip part-b (抽拉长条) + flip-peek part-a (翻门盖板)
  // - A4 magnetic sheet (1 page):
  //   magnet-sticker part-b (软磁拼字块)
  assert.equal(batches.length, 3);
  assert.equal(batches[0].material.id, 'cardstock-250');
  assert.equal(batches[0].pages.length, 7);
  assert.equal(batches[1].material.id, 'cardstock-180');
  assert.equal(batches[1].pages.length, 2);
  assert.equal(batches[2].material.id, 'magnetic-sheet');
  assert.equal(batches[2].pages.length, 1);

  const pullBase = batches[0].pages.find((p) => p.craftType === 'pull-strip');
  const pullStrip = batches[1].pages.find((p) => p.craftType === 'pull-strip');
  assert.equal(pullBase?.componentRole, 'part-a');
  assert.equal(pullStrip?.componentRole, 'part-b');

  for (const b of batches) {
    assert.ok(EPSON_L4266_MATERIALS[b.material.id].feedTray.includes('后进纸'));
  }
});

test('parents can reprint ONLY Component B (e.g. a fresh pull-strip) without reprinting Component A', () => {
  const sunId = RADICALS_80.find((r) => r.symbol === '日')!.id;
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
