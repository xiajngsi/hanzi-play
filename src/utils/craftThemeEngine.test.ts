import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RADICALS_80 } from '../data/radicals80';
import {
  CRAFT_THEME_OPTIONS,
  resolveCharacterCostume,
  resolveCraftVisualTheme,
  resolveSlotCostumes,
  type CraftToyThemeId,
} from './craftThemeEngine';
import {
  buildRecommendedMultiMaterialPack,
  createDefaultCraftQueueItem,
  planEpsonPrintBatches,
} from './radicalCraftEngine';

describe('craftThemeEngine', () => {
  it('resolves all 80 radicals across all 4 cartoon themes without missing metadata', () => {
    const themeIds: CraftToyThemeId[] = CRAFT_THEME_OPTIONS.map((t) => t.id);
    assert.equal(themeIds.length, 4);

    for (const radical of RADICALS_80) {
      for (const themeId of themeIds) {
        const resolved = resolveCraftVisualTheme(themeId, radical);
        assert.equal(resolved.themeId, themeId);
        assert.ok(resolved.mascotName.length > 0, `mascotName empty for ${radical.symbol}/${themeId}`);
        assert.ok(resolved.mascotLine.length > 0, `mascotLine empty for ${radical.symbol}/${themeId}`);
        assert.ok(resolved.palette.cardFill.startsWith('#'));
        assert.ok(resolved.palette.cardStroke.startsWith('#'));
        assert.equal(resolved.magnet.rewardBadges.length, 3);
      }
    }
  });

  it('maps key Chinese radicals to semantically linked cartoon animals in auto-animal theme', () => {
    const bySym = (sym: string) => {
      const hit = RADICALS_80.find((r) => r.symbol === sym);
      assert.ok(hit, `Expected radical ${sym} in RADICALS_80`);
      return hit;
    };

    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('氵')).mascotKind, 'whale');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('日')).mascotKind, 'lion-sun');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('月')).mascotKind, 'moon-bunny');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('门')).mascotKind, 'bear-castle');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('木')).mascotKind, 'panda-bamboo');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('火')).mascotKind, 'dino-fire');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('艹')).mascotKind, 'bee-flower');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('雨')).mascotKind, 'frog-rain');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('口')).mascotKind, 'parrot-talk');
    assert.equal(resolveCraftVisualTheme('auto-animal', bySym('扌')).mascotKind, 'cat-paw');
  });

  it('adapts beatbox DJ accessories to radical semantics in beatbox theme', () => {
    const water = RADICALS_80.find((r) => r.symbol === '氵')!;
    const fire = RADICALS_80.find((r) => r.symbol === '火')!;
    const wood = RADICALS_80.find((r) => r.symbol === '木')!;

    const waterDj = resolveCraftVisualTheme('beatbox', water);
    const fireDj = resolveCraftVisualTheme('beatbox', fire);
    const woodDj = resolveCraftVisualTheme('beatbox', wood);

    assert.equal(waterDj.mascotKind, 'beatbox-dj');
    assert.equal(waterDj.beatboxAccessory, 'water-crown');
    assert.equal(fireDj.beatboxAccessory, 'flame-mohawk');
    assert.equal(woodDj.beatboxAccessory, 'leaf-antenna');
  });

  it('maps individual characters to meaning-linked costumes and ensures 6 distinct slot costumes', () => {
    assert.equal(resolveCharacterCostume('汗', '汗水', '氵').id, 'sport-sweat');
    assert.equal(resolveCharacterCostume('浪', '浪花', '氵').id, 'surf-wave');
    assert.equal(resolveCharacterCostume('湖', '湖水', '氵').id, 'sailor-cap');
    assert.equal(resolveCharacterCostume('晴', '晴天', '日').id, 'sun-shades');
    assert.equal(resolveCharacterCostume('问', '问题', '门').id, 'dj-mic');
    assert.equal(resolveCharacterCostume('闪', '闪亮', '门').id, 'lightning-visor');
    assert.equal(resolveCharacterCostume('烧', '烧火', '火').id, 'chef-hat');
    assert.equal(resolveCharacterCostume('花', '花朵', '艹').id, 'flower-sprout');

    const slots = resolveSlotCostumes([
      { char: '汗', word: '汗水', radicalSymbol: '氵' },
      { char: '浪', word: '浪花', radicalSymbol: '氵' },
      { char: '湖', word: '湖水', radicalSymbol: '氵' },
      { char: '海', word: '大海', radicalSymbol: '氵' },
      { char: '河', word: '小河', radicalSymbol: '氵' },
      { char: '江', word: '长江', radicalSymbol: '氵' },
    ]);
    assert.equal(slots.length, 6);
    const uniqueIds = new Set(slots.map((s) => s.id));
    assert.equal(uniqueIds.size, 6, 'Every pull/spin/flip slot must have a distinct costume');
  });

  it('propagates themeId onto combined pull-strip and split-component A4 print pages in planEpsonPrintBatches', () => {
    const waterId = RADICALS_80.find((r) => r.symbol === '氵')!.id;
    const pullItem = createDefaultCraftQueueItem('pull-strip', waterId, {
      themeId: 'beatbox',
    });
    const pullBatches = planEpsonPrintBatches([pullItem]);
    const pullPages = pullBatches.flatMap((b) => b.pages);
    assert.equal(pullPages.length, 1);
    assert.equal(pullPages[0].componentRole, 'combined');
    assert.equal(pullPages[0].themeId, 'beatbox');

    const wheelItem = createDefaultCraftQueueItem('radical-wheel', waterId, {
      themeId: 'beatbox',
    });
    const wheelPages = planEpsonPrintBatches([wheelItem]).flatMap((b) => b.pages);
    assert.equal(wheelPages.length, 2);
    assert.ok(wheelPages.every((page) => page.themeId === 'beatbox'));

    const pack = buildRecommendedMultiMaterialPack(waterId, 'stem-gong', 'magic-train');
    assert.equal(pack.length, 5);
    assert.ok(pack.every((entry) => entry.themeId === 'magic-train'));
  });
});
