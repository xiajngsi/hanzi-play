import type { BedtimeStory, StorySentence, StoryTheme, StoryToken } from '../types/literacy';

export const STORY_THEME_META: Record<
  StoryTheme,
  { label: string; subtitle: string; promptCue: string }
> = {
  'warm-daily': {
    label: '魔法海盗岛',
    subtitle: '海盗船、藏宝图与海上寻宝冒险',
    promptCue:
      'vibrant playful cartoon children picture book scene of a cheerful kid pirate captain on a colorful wooden magic pirate ship sailing to a sunny treasure island with gold coins and glowing map',
  },
  'forest-friends': {
    label: '节奏盒子派对',
    subtitle: '节奏盒子 DJ 小伙伴与魔法音乐派对',
    promptCue:
      'colorful Sprunki-style cute round-headed cartoon beatbox DJ characters wearing chunky yellow headphones with floating musical notes, glowing sound waves, and magical party sparkles',
  },
  'nature-weather': {
    label: '萌酷骷髅探险',
    subtitle: '爱笑小骷髅、神秘山洞与宝石冒险',
    promptCue:
      'cute friendly smiling cartoon mini skeleton explorer wearing an adventure hat holding a glowing lantern inside a colorful crystal treasure cave with sparkling gems, whimsical and never scary',
  },
  'bedtime-stars': {
    label: '魔法星空奇遇',
    subtitle: '魔法门、魔法棒与星光冒险故事',
    promptCue:
      'whimsical starry night adventure with a glowing golden magic door, a cute smiling cartoon skeleton friend, sparkling magic wand, and bright crescent moon in a cozy deep blue sky',
  },
};

const PUNCTUATION_RE = /^[，。！？、：；“”‘’《》（）…—,.!?;:"'()\-·\s]$/;

function makeSentence(pairs: Array<[string, string]>, targets: Set<string>): StorySentence {
  const tokens: StoryToken[] = pairs.map(([char, pinyin]) => {
    const isPunctuation = PUNCTUATION_RE.test(char);
    return {
      char,
      pinyin: isPunctuation ? '' : pinyin,
      isTarget: !isPunctuation && targets.has(char),
      isPunctuation,
    };
  });
  return {
    text: tokens.map((t) => t.char).join(''),
    tokens,
  };
}

export const CURATED_BEDTIME_STORIES: BedtimeStory[] = [
  {
    id: 'curated-clear-pond',
    createdAt: '2026-01-01',
    source: 'curated',
    title: '海盗晴天寻宝',
    theme: 'warm-daily',
    targetChars: ['晴', '清', '青', '请', '情'],
    knownSupportCount: 18,
    sentences: [
      makeSentence(
        [
          ['大', 'dà'],
          ['晴', 'qíng'],
          ['天', 'tiān'],
          ['，', ''],
          ['小', 'xiǎo'],
          ['海', 'hǎi'],
          ['盗', 'dào'],
          ['开', 'kāi'],
          ['魔', 'mó'],
          ['法', 'fǎ'],
          ['船', 'chuán'],
          ['出', 'chū'],
          ['海', 'hǎi'],
          ['。', ''],
        ],
        new Set(['晴', '清', '青', '请', '情'])
      ),
      makeSentence(
        [
          ['海', 'hǎi'],
          ['水', 'shuǐ'],
          ['真', 'zhēn'],
          ['清', 'qīng'],
          ['，', ''],
          ['青', 'qīng'],
          ['蛙', 'wā'],
          ['水', 'shuǐ'],
          ['手', 'shǒu'],
          ['请', 'qǐng'],
          ['大', 'dà'],
          ['家', 'jiā'],
          ['看', 'kàn'],
          ['宝', 'bǎo'],
          ['图', 'tú'],
          ['！', ''],
        ],
        new Set(['晴', '清', '青', '请', '情'])
      ),
      makeSentence(
        [
          ['挖', 'wā'],
          ['出', 'chū'],
          ['闪', 'shǎn'],
          ['亮', 'liàng'],
          ['金', 'jīn'],
          ['币', 'bì'],
          ['，', ''],
          ['船', 'chuán'],
          ['员', 'yuán'],
          ['心', 'xīn'],
          ['情', 'qíng'],
          ['好', 'hǎo'],
          ['极', 'jí'],
          ['了', 'le'],
          ['！', ''],
        ],
        new Set(['晴', '清', '青', '请', '情'])
      ),
    ],
    vocabulary: [
      { char: '晴', pinyin: 'qíng', word: '晴天', note: '太阳（日）出来，适合海盗船出海' },
      { char: '清', pinyin: 'qīng', word: '清水', note: '三点水（氵）表示海水清澈见底' },
      { char: '青', pinyin: 'qīng', word: '青蛙', note: '绿油油的青蛙水手拿着藏宝图' },
      { char: '请', pinyin: 'qǐng', word: '请看', note: '言字旁（讠）礼貌邀请伙伴看宝图' },
      { char: '情', pinyin: 'qíng', word: '心情', note: '竖心旁（忄）找到宝藏心里真开心' },
    ],
    parentQuestions: [
      '小海盗和青蛙水手开着魔法船，在岛上挖出了什么宝藏？',
      '如果你有一艘魔法海盗船，最想请哪位小伙伴当船员？',
    ],
    illustrationPrompt:
      'A vibrant cartoon children picture book gouache illustration of a cheerful little kid pirate wearing a wizard pirate hat steering a colorful magic wooden ship on crystal clear sunny blue sea, a funny little green frog sailor holding a glowing treasure map pointing at a sparkling golden treasure chest on a sandy island, lively colors, no text or letters.',
    completedChecks: {
      fingerRead: false,
      spottedChars: false,
      retold: false,
    },
  },
  {
    id: 'curated-moon-window',
    createdAt: '2026-01-02',
    source: 'curated',
    title: '骷髅敲开魔法门',
    theme: 'bedtime-stars',
    targetChars: ['门', '问', '闪', '明', '星'],
    knownSupportCount: 20,
    sentences: [
      makeSentence(
        [
          ['明', 'míng'],
          ['月', 'yuè'],
          ['高', 'gāo'],
          ['，', ''],
          ['星', 'xīng'],
          ['星', 'xing'],
          ['一', 'yì'],
          ['闪', 'shǎn'],
          ['一', 'yì'],
          ['闪', 'shǎn'],
          ['。', ''],
        ],
        new Set(['门', '问', '闪', '明', '星'])
      ),
      makeSentence(
        [
          ['小', 'xiǎo'],
          ['骷', 'kū'],
          ['髅', 'lóu'],
          ['敲', 'qiāo'],
          ['开', 'kāi'],
          ['魔', 'mó'],
          ['法', 'fǎ'],
          ['门', 'mén'],
          ['，', ''],
          ['笑', 'xiào'],
          ['着', 'zhe'],
          ['问', 'wèn'],
          ['：', ''],
        ],
        new Set(['门', '问', '闪', '明', '星'])
      ),
      makeSentence(
        [
          ['“', ''],
          ['宝', 'bǎo'],
          ['盒', 'hé'],
          ['里', 'li'],
          ['藏', 'cáng'],
          ['着', 'zhe'],
          ['魔', 'mó'],
          ['法', 'fǎ'],
          ['棒', 'bàng'],
          ['吗', 'ma'],
          ['？', ''],
          ['”', ''],
        ],
        new Set(['门', '问', '闪', '明', '星'])
      ),
      makeSentence(
        [
          ['星', 'xīng'],
          ['光', 'guāng'],
          ['一', 'yì'],
          ['闪', 'shǎn'],
          ['，', ''],
          ['魔', 'mó'],
          ['法', 'fǎ'],
          ['棒', 'bàng'],
          ['飞', 'fēi'],
          ['出', 'chū'],
          ['来', 'lái'],
          ['啦', 'la'],
          ['！', ''],
        ],
        new Set(['门', '问', '闪', '明', '星'])
      ),
    ],
    vocabulary: [
      { char: '门', pinyin: 'mén', word: '魔法门', note: '像两扇可以轻轻推开的神奇大门' },
      { char: '问', pinyin: 'wèn', word: '笑着问', note: '门里有张小嘴巴（口），张口问一问' },
      { char: '闪', pinyin: 'shǎn', word: '一闪', note: '门里有人一闪而过，星光也一闪一闪' },
      { char: '明', pinyin: 'míng', word: '明月', note: '太阳（日）和月亮（月）在一起亮堂堂' },
      { char: '星', pinyin: 'xīng', word: '星星', note: '夜空里眨眼睛的闪亮魔法星星' },
    ],
    parentQuestions: [
      '爱笑的小骷髅敲开魔法门后，宝盒里飞出了什么宝贝？',
      '如果你拿到了这根闪亮魔法棒，最想变出什么好玩的东西？',
    ],
    illustrationPrompt:
      'A whimsical cute cartoon storybook illustration of a funny friendly smiling mini skeleton explorer wearing a starry cape knocking on a glowing golden magic wooden door under a bright crescent moon and twinkling stars, a sparkling star magic wand floating out of a glowing treasure box, warm magical glow, never scary, no text or letters.',
    completedChecks: {
      fingerRead: false,
      spottedChars: false,
      retold: false,
    },
  },
  {
    id: 'curated-warm-kitchen',
    createdAt: '2026-01-03',
    source: 'curated',
    title: '节奏盒子魔法汤',
    theme: 'forest-friends',
    targetChars: ['火', '煮', '热', '甜', '喝'],
    knownSupportCount: 19,
    sentences: [
      makeSentence(
        [
          ['节', 'jié'],
          ['奏', 'zòu'],
          ['盒', 'hé'],
          ['子', 'zi'],
          ['小', 'xiǎo'],
          ['子', 'zi'],
          ['开', 'kāi'],
          ['派', 'pài'],
          ['对', 'duì'],
          ['！', ''],
        ],
        new Set(['火', '煮', '热', '甜', '喝'])
      ),
      makeSentence(
        [
          ['小', 'xiǎo'],
          ['龙', 'lóng'],
          ['喷', 'pēn'],
          ['火', 'huǒ'],
          ['，', ''],
          ['用', 'yòng'],
          ['魔', 'mó'],
          ['锅', 'guō'],
          ['煮', 'zhǔ'],
          ['热', 'rè'],
          ['汤', 'tāng'],
          ['。', ''],
        ],
        new Set(['火', '煮', '热', '甜', '喝'])
      ),
      makeSentence(
        [
          ['海', 'hǎi'],
          ['盗', 'dào'],
          ['和', 'hé'],
          ['骷', 'kū'],
          ['髅', 'lóu'],
          ['喝', 'hē'],
          ['一', 'yì'],
          ['口', 'kǒu'],
          ['：', ''],
          ['“', ''],
          ['好', 'hǎo'],
          ['甜', 'tián'],
          ['！', ''],
          ['”', ''],
        ],
        new Set(['火', '煮', '热', '甜', '喝'])
      ),
      makeSentence(
        [
          ['大', 'dà'],
          ['家', 'jiā'],
          ['戴', 'dài'],
          ['耳', 'ěr'],
          ['机', 'jī'],
          ['打', 'dǎ'],
          ['节', 'jié'],
          ['拍', 'pāi'],
          ['，', ''],
          ['真', 'zhēn'],
          ['热', 'rè'],
          ['闹', 'nao'],
          ['！', ''],
        ],
        new Set(['火', '煮', '热', '甜', '喝'])
      ),
    ],
    vocabulary: [
      { char: '火', pinyin: 'huǒ', word: '喷火', note: '跳动的小火苗，小龙用它点亮魔锅' },
      { char: '煮', pinyin: 'zhǔ', word: '煮汤', note: '下面四点底（灬）像魔锅下的小火苗' },
      { char: '热', pinyin: 'rè', word: '热汤', note: '四点底（灬）表示热乎乎又热闹' },
      { char: '甜', pinyin: 'tián', word: '好甜', note: '舌头尝到魔法汤甘甜的好味道' },
      { char: '喝', pinyin: 'hē', word: '喝一口', note: '口字旁（口）张大嘴巴喝热汤' },
    ],
    parentQuestions: [
      '节奏盒子派对上，是谁喷火煮魔法汤？海盗和骷髅喝完怎么说？',
      '你也像节奏盒子小子一样，用小手拍出一段好听的节拍吧！',
    ],
    illustrationPrompt:
      'A joyful vibrant cartoon picture book illustration of colorful cute round-headed Sprunki-style beatbox characters wearing big yellow headphones hosting a magic party with a baby fire-breathing dragon heating a glowing golden cauldron of sweet soup, a cheerful kid pirate and a cute smiling mini skeleton sipping soup happily surrounded by floating musical notes and sparkles, no text or letters.',
    completedChecks: {
      fingerRead: false,
      spottedChars: false,
      retold: false,
    },
  },
  {
    id: 'curated-beatbox-adventure',
    createdAt: '2026-01-04',
    source: 'curated',
    title: '节奏海盗找宝藏',
    theme: 'nature-weather',
    targetChars: ['海', '洞', '跳', '唱', '光'],
    knownSupportCount: 18,
    sentences: [
      makeSentence(
        [
          ['海', 'hǎi'],
          ['盗', 'dào'],
          ['猫', 'māo'],
          ['和', 'hé'],
          ['节', 'jié'],
          ['奏', 'zòu'],
          ['小', 'xiǎo'],
          ['子', 'zi'],
          ['去', 'qù'],
          ['探', 'tàn'],
          ['险', 'xiǎn'],
          ['！', ''],
        ],
        new Set(['海', '洞', '跳', '唱', '光'])
      ),
      makeSentence(
        [
          ['山', 'shān'],
          ['洞', 'dòng'],
          ['里', 'li'],
          ['闪', 'shǎn'],
          ['着', 'zhe'],
          ['神', 'shén'],
          ['奇', 'qí'],
          ['的', 'de'],
          ['魔', 'mó'],
          ['法', 'fǎ'],
          ['光', 'guāng'],
          ['。', ''],
        ],
        new Set(['海', '洞', '跳', '唱', '光'])
      ),
      makeSentence(
        [
          ['萌', 'méng'],
          ['骷', 'kū'],
          ['髅', 'lóu'],
          ['边', 'biān'],
          ['唱', 'chàng'],
          ['边', 'biān'],
          ['跳', 'tiào'],
          ['打', 'dǎ'],
          ['开', 'kāi'],
          ['宝', 'bǎo'],
          ['箱', 'xiāng'],
          ['。', ''],
        ],
        new Set(['海', '洞', '跳', '唱', '光'])
      ),
      makeSentence(
        [
          ['海', 'hǎi'],
          ['上', 'shàng'],
          ['响', 'xiǎng'],
          ['起', 'qǐ'],
          ['快', 'kuài'],
          ['乐', 'lè'],
          ['的', 'de'],
          ['音', 'yīn'],
          ['乐', 'yuè'],
          ['节', 'jié'],
          ['拍', 'pāi'],
          ['！', ''],
        ],
        new Set(['海', '洞', '跳', '唱', '光'])
      ),
    ],
    vocabulary: [
      { char: '海', pinyin: 'hǎi', word: '海盗', note: '三点水（氵）表示宽阔的大海' },
      { char: '洞', pinyin: 'dòng', word: '山洞', note: '藏着神奇宝石的探险大山洞' },
      { char: '跳', pinyin: 'tiào', word: '边唱边跳', note: '足字旁（⻊）用双脚开心地蹦跳' },
      { char: '唱', pinyin: 'chàng', word: '唱歌', note: '口字旁（口）张嘴唱出节奏音乐' },
      { char: '光', pinyin: 'guāng', word: '魔法光', note: '宝箱里射出闪耀的彩色光芒' },
    ],
    parentQuestions: [
      '海盗猫、节奏小子和萌骷髅在山洞里找到了什么？',
      '「跳」是足字旁、「唱」是口字旁，你能边唱边跳做个动作吗？',
    ],
    illustrationPrompt:
      'A colorful playful cartoon adventure children book illustration of an adorable orange pirate cat, a cute round beatbox DJ character with neon headphones, and a funny smiling cartoon mini skeleton explorer dancing around an open glowing magic treasure chest inside a sparkling crystal cave by the ocean, colorful musical notes floating in the air, no text or letters.',
    completedChecks: {
      fingerRead: false,
      spottedChars: false,
      retold: false,
    },
  },
];
