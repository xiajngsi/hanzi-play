import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_300_CHARACTERS } from '../data/characters300';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';
import {
  MAX_STORY_LEARN_CHARS,
  analyzeSentencesRecognition,
  buildStoryCharFourDimGuide,
  buildStoryPrintGame,
  computeStoryPrintFirstPageCapacity,
  computeStoryStats,
  getOrderedStoryUnknownChars,
  mergeStoryLibrary,
  normalizeAiStoryResponse,
  paginateStoryPrintChars,
  parsePinyinStructure,
  pickKnownSupportVocabulary,
  pickTodayTargetCharacters,
  planStoryPrintPages,
  toggleStoryChecklistItem,
} from './storyEngine';

test('pickTodayTargetCharacters selects 5 unknown characters and cycles cleanly across batches', () => {
  const recognized = new Set(DAILY_300_CHARACTERS.slice(0, 10).map((c) => c.char));
  const batch0 = pickTodayTargetCharacters(DAILY_300_CHARACTERS, recognized, 0, 5);
  const batch1 = pickTodayTargetCharacters(DAILY_300_CHARACTERS, recognized, 1, 5);

  assert.equal(batch0.mode, 'unknown');
  assert.equal(batch0.targets.length, 5);
  assert.equal(batch0.unknownTotal, DAILY_300_CHARACTERS.length - 10);
  assert.ok(batch0.targets.every((c) => !recognized.has(c.char)));

  const batch0Chars = new Set(batch0.targets.map((c) => c.char));
  assert.ok(batch1.targets.every((c) => !batch0Chars.has(c.char)));
});

test('pickTodayTargetCharacters switches gracefully to review mode when all characters are recognized', () => {
  const allRecognized = new Set(DAILY_300_CHARACTERS.map((c) => c.char));
  const result = pickTodayTargetCharacters(DAILY_300_CHARACTERS, allRecognized, 0, 6);

  assert.equal(result.mode, 'review');
  assert.equal(result.unknownTotal, 0);
  assert.equal(result.targets.length, 6);
});

test('pickKnownSupportVocabulary respects limit and preserves recognized characters', () => {
  const recognized = new Set(['日', '月', '水', '火', '山', '额外']);
  const support = pickKnownSupportVocabulary(DAILY_300_CHARACTERS, recognized, 5);
  assert.equal(support.length, 5);
  assert.ok(support.every((ch) => recognized.has(ch)));
});

test('normalizeAiStoryResponse re-computes target highlights, punctuation flags, and known support count', () => {
  const normalized = normalizeAiStoryResponse(
    {
      title: '山间小雨',
      sentences: [
        {
          text: '今天下雨，小山真美。',
          tokens: [
            { char: '今', pinyin: 'jīn' },
            { char: '天', pinyin: 'tiān' },
            { char: '下', pinyin: 'xià' },
            { char: '雨', pinyin: 'yǔ' },
            { char: '，', pinyin: 'douhao' },
            { char: '小', pinyin: 'xiǎo' },
            { char: '山', pinyin: 'shān' },
            { char: '真', pinyin: 'zhēn' },
            { char: '美', pinyin: 'měi' },
            { char: '。', pinyin: '' },
          ],
        },
      ],
      vocabulary: [
        { char: '雨', pinyin: 'yǔ', word: '下雨', note: '天上落下来的小水滴' },
        { char: '山', pinyin: 'shān', word: '小山', note: '高高耸起的山峰' },
      ],
      parentQuestions: ['小山在雨后看起来怎么样？'],
      illustrationPrompt: 'Gentle watercolor rainy mountain morning with a little umbrella.',
    },
    {
      id: 'ai-test-1',
      createdAt: '2026-12-11',
      theme: 'nature-weather',
      targetChars: ['雨', '山'],
      knownChars: new Set(['今', '天']),
    }
  );

  assert.equal(normalized.title, '山间小雨');
  assert.equal(normalized.sentences.length, 1);

  const tokens = normalized.sentences[0].tokens;
  const comma = tokens.find((t) => t.char === '，');
  assert.equal(comma?.isPunctuation, true);
  assert.equal(comma?.pinyin, '');
  assert.equal(comma?.isTarget, false);

  const rain = tokens.find((t) => t.char === '雨');
  assert.equal(rain?.isTarget, true);
  assert.equal(rain?.pinyin, 'yǔ');

  const stats = computeStoryStats(normalized, new Set(['今', '天', '雨']));
  assert.equal(stats.totalChars, 8);
  assert.equal(stats.targetHits, 2);
  assert.deepEqual(stats.coveredTargetChars, ['雨', '山']);
  assert.equal(stats.recognizedTargetsCount, 1);
  assert.deepEqual(stats.recognizedUniqueChars, ['今', '天', '雨']);
  assert.deepEqual(stats.unknownUniqueChars, ['下', '小', '山', '真', '美']);
  assert.equal(stats.recognizedUniqueRatio, 38);
});

test('analyzeSentencesRecognition deduplicates characters in order and separates recognized vs unknown cleanly', () => {
  const sentences = [
    {
      text: '小河流水，小鱼游。',
      tokens: [
        { char: '小', pinyin: 'xiǎo', isTarget: false, isPunctuation: false },
        { char: '河', pinyin: 'hé', isTarget: true, isPunctuation: false },
        { char: '流', pinyin: 'liú', isTarget: true, isPunctuation: false },
        { char: '水', pinyin: 'shuǐ', isTarget: false, isPunctuation: false },
        { char: '，', pinyin: '', isTarget: false, isPunctuation: true },
        { char: '小', pinyin: 'xiǎo', isTarget: false, isPunctuation: false },
        { char: '鱼', pinyin: 'yú', isTarget: false, isPunctuation: false },
        { char: '游', pinyin: 'yóu', isTarget: true, isPunctuation: false },
        { char: '。', pinyin: '', isTarget: false, isPunctuation: true },
      ],
    },
  ];

  // Empty recognized set
  const noneKnown = analyzeSentencesRecognition(sentences, new Set());
  assert.equal(noneKnown.totalOccurrences, 7);
  assert.equal(noneKnown.recognizedOccurrences, 0);
  assert.equal(noneKnown.unknownOccurrences, 7);
  assert.deepEqual(noneKnown.uniqueChars, ['小', '河', '流', '水', '鱼', '游']);
  assert.deepEqual(noneKnown.recognizedUniqueChars, []);
  assert.deepEqual(noneKnown.unknownUniqueChars, ['小', '河', '流', '水', '鱼', '游']);
  assert.equal(noneKnown.recognizedUniqueRatio, 0);
  assert.equal(noneKnown.pinyinByChar['河'], 'hé');

  // Partial recognized set ('小' appears twice)
  const partial = analyzeSentencesRecognition(sentences, new Set(['小', '水', '鱼']));
  assert.equal(partial.recognizedOccurrences, 4);
  assert.equal(partial.unknownOccurrences, 3);
  assert.deepEqual(partial.recognizedUniqueChars, ['小', '水', '鱼']);
  assert.deepEqual(partial.unknownUniqueChars, ['河', '流', '游']);
  assert.equal(partial.recognizedUniqueRatio, 50);

  // All recognized
  const allKnown = analyzeSentencesRecognition(
    sentences,
    new Set(['小', '河', '流', '水', '鱼', '游'])
  );
  assert.equal(allKnown.recognizedUniqueRatio, 100);
  assert.equal(allKnown.unknownUniqueChars.length, 0);
});

test('toggleStoryChecklistItem and mergeStoryLibrary preserve user checklists and place AI stories first', () => {
  const curated = CURATED_BEDTIME_STORIES[0];
  const toggled = toggleStoryChecklistItem(curated, 'fingerRead');
  assert.equal(toggled.completedChecks.fingerRead, true);
  assert.equal(curated.completedChecks.fingerRead, false);

  const aiStory = {
    ...curated,
    id: 'ai-custom-99',
    source: 'ai' as const,
    title: '小鹿看星星',
  };

  const merged = mergeStoryLibrary([aiStory, toggled], CURATED_BEDTIME_STORIES);
  assert.equal(merged[0].id, 'ai-custom-99');
  const mergedCurated = merged.find((s) => s.id === curated.id);
  assert.equal(mergedCurated?.completedChecks.fingerRead, true);
});

test('parsePinyinStructure extracts tone number, tone label, initial, final, and whole syllables accurately', () => {
  const qing = parsePinyinStructure('qíng');
  assert.equal(qing.toneNumber, 2);
  assert.equal(qing.initial, 'q');
  assert.equal(qing.final, 'íng');
  assert.equal(qing.breakdownText, '声母 q + 韵母 íng');

  const zhi = parsePinyinStructure('zhī');
  assert.equal(zhi.toneNumber, 1);
  assert.ok(zhi.breakdownText.includes('整体认读音节'));

  const shang = parsePinyinStructure('shàng');
  assert.equal(shang.toneNumber, 4);
  assert.equal(shang.initial, 'sh');
  assert.equal(shang.final, 'àng');

  const de = parsePinyinStructure('de');
  assert.equal(de.toneNumber, 0);
  assert.ok(de.toneLabel.includes('轻声'));

  const an = parsePinyinStructure('ān');
  assert.equal(an.toneNumber, 1);
  assert.equal(an.initial, '');
  assert.ok(an.breakdownText.includes('零声母'));
});

test('buildStoryCharFourDimGuide produces complete Pinyin, Shape, Sound, and Meaning fields for story new characters', () => {
  const story = CURATED_BEDTIME_STORIES[0];
  const guide = buildStoryCharFourDimGuide('请', {
    pinyin: 'qǐng',
    isTarget: true,
    sentences: story.sentences,
    vocabulary: story.vocabulary,
  });

  // 1. 拼音
  assert.equal(guide.pinyin.pinyin, 'qǐng');
  assert.equal(guide.pinyin.toneNumber, 3);
  assert.equal(guide.pinyin.initial, 'q');
  assert.equal(guide.pinyin.final, 'ǐng');

  // 2. 字形
  assert.equal(guide.shape.radicalSymbol, '讠');
  assert.ok(guide.shape.formula.includes('讠 + 青 = 请'));

  // 3. 读音
  assert.equal(guide.sound.singleSpeakText, '请');
  assert.ok(guide.sound.wordSpeakText.includes('请'));
  assert.ok(guide.sound.sentenceSpeakText && guide.sound.sentenceSpeakText.includes('请'));

  // 4. 语义
  assert.ok(guide.meaning.word.length > 0);
  assert.ok(guide.meaning.explanation.length > 0);
  assert.ok(guide.meaning.contextSentence && guide.meaning.contextSentence.includes('请'));

  // 5. 象形图解视觉提示
  assert.equal(guide.visual.kind, 'radical-origin');
  assert.ok(guide.visual.badgeLabel.includes('讠'));
  assert.ok(guide.visual.aiPromptHint.length > 10);

  const mountainGuide = buildStoryCharFourDimGuide('山', { pinyin: 'shān' });
  assert.equal(mountainGuide.visual.kind, 'pictograph');
  assert.equal(mountainGuide.visual.badgeLabel, '象形图解');
  assert.ok(mountainGuide.visual.caption.includes('山峰'));
});

test('getOrderedStoryUnknownChars prioritizes unknown targets first and falls back to targets when all known', () => {
  const story = CURATED_BEDTIME_STORIES[0];
  const allAnalysis = analyzeSentencesRecognition(story.sentences, new Set(), story.targetChars);

  // Mark one target ('晴') as known; remaining targets should come first
  const res = getOrderedStoryUnknownChars(
    story.sentences,
    new Set(['晴', '今', '天', '是', '大']),
    story.targetChars
  );
  assert.equal(res.isReviewFallback, false);
  assert.ok(!res.chars.includes('晴'));
  assert.equal(res.chars[0], '清');
  assert.equal(res.unknownCount, res.chars.length);

  // When every character in the story is known, falls back to story targetChars for review
  const allKnown = getOrderedStoryUnknownChars(
    story.sentences,
    new Set(allAnalysis.uniqueChars),
    story.targetChars
  );
  assert.equal(allKnown.isReviewFallback, true);
  assert.equal(allKnown.unknownCount, 0);
  assert.deepEqual(allKnown.chars, story.targetChars);
});

test('paginateStoryPrintChars fits up to 6 cards on page 1 and splits overflow cleanly across extra A4 pages', () => {
  assert.deepEqual(paginateStoryPrintChars([], 6, 14), [[]]);
  assert.deepEqual(paginateStoryPrintChars(['a', 'b', 'c', 'd', 'e', 'f'], 6, 14), [
    ['a', 'b', 'c', 'd', 'e', 'f'],
  ]);

  const twentyTwo = Array.from({ length: 22 }, (_, i) => `字${i + 1}`);
  const pages = paginateStoryPrintChars(twentyTwo, 6, 14);
  assert.equal(pages.length, 3);
  assert.equal(pages[0].length, 6);
  assert.equal(pages[1].length, 14);
  assert.equal(pages[2].length, 2);
});

test('getOrderedStoryUnknownChars caps study list to MAX_STORY_LEARN_CHARS (5) while tracking totalUnknownCount', () => {
  const story = CURATED_BEDTIME_STORIES[0];
  const capped = getOrderedStoryUnknownChars(
    story.sentences,
    new Set(),
    story.targetChars,
    MAX_STORY_LEARN_CHARS
  );
  assert.equal(MAX_STORY_LEARN_CHARS, 5);
  assert.equal(capped.chars.length, 5);
  assert.equal(capped.unknownCount, 5);
  assert.ok(capped.totalUnknownCount > 5);
  // All 5 story target chars appear in the core study set
  for (const t of story.targetChars.slice(0, 5)) {
    assert.ok(capped.chars.includes(t));
  }
});

test('planStoryPrintPages creates spacious large-print 2-page layouts for <=5 character stories with large art and stroke order', () => {
  assert.equal(computeStoryPrintFirstPageCapacity(3, 'storybook'), 3);
  assert.equal(computeStoryPrintFirstPageCapacity(4, 'storybook'), 3);
  assert.equal(computeStoryPrintFirstPageCapacity(6, 'storybook'), 2);
  assert.equal(computeStoryPrintFirstPageCapacity(4, 'read-and-trace'), 3);
  assert.equal(computeStoryPrintFirstPageCapacity(6, 'read-and-trace'), 2);

  // 5 chars with 4 visual lines (storybook) -> Page 1 gets Hero Art + Story + 3 large cards with stroke order; Page 2 gets 2 cards + Chat + Game
  const five = Array.from({ length: 5 }, (_, i) => `字${i + 1}`);
  const plan5 = planStoryPrintPages(five, 4, 'storybook');
  assert.equal(plan5.length, 2);
  assert.equal(plan5[0].entries.length, 3);
  assert.equal(plan5[0].showStoryHeader, true);
  assert.equal(plan5[0].showBedtimeChat, false);
  assert.equal(plan5[0].showLiteracyGame, false);
  assert.equal(plan5[1].entries.length, 2);
  assert.equal(plan5[1].showBedtimeChat, true);
  assert.equal(plan5[1].showLiteracyGame, true);

  // 5 chars with 6 visual lines (storybook) -> Page 1 gets 2 cards; Page 2 gets 3 cards + Chat + Game
  const plan5Long = planStoryPrintPages(five, 6, 'storybook');
  assert.equal(plan5Long.length, 2);
  assert.equal(plan5Long[0].entries.length, 2);
  assert.equal(plan5Long[1].entries.length, 3);
  assert.equal(plan5Long[1].showBedtimeChat, true);
  assert.equal(plan5Long[1].showLiteracyGame, true);

  // 5 chars in read-and-trace mode (4 visual lines) -> Page 1 gets 3 large trace rows; Page 2 gets 2 rows + Chat + Game
  const planTrace5 = planStoryPrintPages(five, 4, 'read-and-trace');
  assert.equal(planTrace5.length, 2);
  assert.equal(planTrace5[0].entries.length, 3);
  assert.equal(planTrace5[1].entries.length, 2);
  assert.equal(planTrace5[1].showBedtimeChat, true);
  assert.equal(planTrace5[1].showLiteracyGame, true);

  // 3 chars with 4 visual lines -> Page 1 gets Story + 3 large cards with stroke order; Page 2 gets Chat + Game
  const three = Array.from({ length: 3 }, (_, i) => `字${i + 1}`);
  const plan3 = planStoryPrintPages(three, 4, 'storybook');
  assert.equal(plan3.length, 2);
  assert.equal(plan3[0].entries.length, 3);
  assert.equal(plan3[0].showBedtimeChat, false);
  assert.equal(plan3[1].entries.length, 0);
  assert.equal(plan3[1].showBedtimeChat, true);
  assert.equal(plan3[1].showLiteracyGame, true);

  // 1 char -> fits on 1 single page with chat and game
  const one = ['晴'];
  const plan1 = planStoryPrintPages(one, 4, 'storybook');
  assert.equal(plan1.length, 1);
  assert.equal(plan1[0].showBedtimeChat, true);
  assert.equal(plan1[0].showLiteracyGame, true);
});

test('all curated adventure stories stay strictly within 50 Chinese characters and keep target chars intact', () => {
  assert.ok(
    CURATED_BEDTIME_STORIES.length >= 12,
    `Expected at least 12 pre-generated curated stories, got ${CURATED_BEDTIME_STORIES.length}`
  );
  const seenIds = new Set<string>();
  const validTiers = new Set(['starter', 'intermediate', 'fluent']);
  for (const story of CURATED_BEDTIME_STORIES) {
    assert.ok(!seenIds.has(story.id), `Duplicate curated story id: ${story.id}`);
    seenIds.add(story.id);
    assert.ok(
      story.tier && validTiers.has(story.tier),
      `Curated story "${story.title}" is missing valid tier`
    );
    assert.ok(
      typeof story.defaultImageUrl === 'string' && story.defaultImageUrl.startsWith('/assets/stories/'),
      `Curated story "${story.title}" is missing pre-generated defaultImageUrl`
    );
    assert.ok(story.parentQuestions.length >= 2, `Curated story "${story.title}" needs >= 2 parentQuestions`);
    assert.ok(story.illustrationPrompt.trim().length > 20, `Curated story "${story.title}" needs illustrationPrompt`);

    const hanziTokens = story.sentences.flatMap((s) => s.tokens.filter((t) => !t.isPunctuation));
    assert.ok(
      hanziTokens.length > 0 && hanziTokens.length <= 50,
      `Curated story "${story.title}" has ${hanziTokens.length} Chinese chars (must be <= 50)`
    );
    for (const tok of hanziTokens) {
      assert.ok(
        tok.pinyin.trim().length > 0,
        `Curated story "${story.title}" token "${tok.char}" is missing pinyin`
      );
    }
    const fullText = story.sentences.map((s) => s.text).join('');
    const vocabChars = new Set(story.vocabulary.map((v) => v.char));
    for (const target of story.targetChars) {
      assert.ok(
        fullText.includes(target),
        `Curated story "${story.title}" is missing target char "${target}"`
      );
      assert.ok(
        vocabChars.has(target),
        `Curated story "${story.title}" is missing vocabulary entry for "${target}"`
      );
    }
  }
});

test('buildStoryPrintGame generates deterministic 3-stage paper literacy game from story characters', () => {
  const story = CURATED_BEDTIME_STORIES[1]; // 《水边的小散步》
  const learnChars = getOrderedStoryUnknownChars(
    story.sentences,
    new Set(),
    story.targetChars,
    MAX_STORY_LEARN_CHARS
  ).chars;

  const game1 = buildStoryPrintGame(story, learnChars);
  const game2 = buildStoryPrintGame(story, learnChars);

  // Deterministic across renders
  assert.deepEqual(game1, game2);

  // Stage 1: line matching
  assert.equal(game1.matchLeft.length, 4);
  assert.equal(game1.matchRightChars.length, 4);
  assert.deepEqual([...game1.matchLeft.map((m) => m.char)].sort(), [...game1.matchRightChars].sort());

  // Stage 2: story fill-in-the-blank
  assert.ok(game1.blanks.length >= 3);
  for (const blank of game1.blanks) {
    assert.ok(game1.blankBank.includes(blank.char));
    assert.ok(blank.fullSentence.includes(blank.char));
  }

  // Stage 3: spot-the-character bubble quiz
  assert.equal(game1.spotItems.length, 3);
  for (const item of game1.spotItems) {
    assert.equal(item.options.length, 4);
    assert.ok(item.options.includes(item.targetChar));
    assert.equal(new Set(item.options).size, 4);
  }
});



