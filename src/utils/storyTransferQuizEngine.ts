import type { BedtimeStory, CharacterItem, StoryTier } from '../types/literacy';

export interface WordTransferQuestion {
  id: string;
  targetChar: string;
  pinyin: string;
  storyWord: string;
  transferWord: string;
  maskedWord: string;
  spokenPrompt: string;
  options: string[];
}

export interface PartitionedStories {
  activeStories: BedtimeStory[];
  archivedStories: BedtimeStory[];
}

/**
 * High-frequency kid-friendly alternate words for 5-6yo transfer testing.
 * Ensures children recognize the character in a NEW word outside the story sentence.
 */
const TRANSFER_WORD_BANK: Record<string, string[]> = {
  晴: ['放晴', '晴朗', '天晴'],
  清: ['清晨', '清凉', '清泉'],
  青: ['青草', '青山', '青菜'],
  请: ['请问', '请坐', '邀请'],
  情: ['事情', '友情', '表情'],
  门: ['大门', '开门', '出门'],
  问: ['提问', '问好', '学问'],
  闪: ['闪电', '闪亮', '闪光'],
  明: ['明天', '明亮', '明白'],
  星: ['星空', '星期', '星光'],
  火: ['火车', '火苗', '大火'],
  煮: ['煮饭', '煮面', '煮蛋'],
  热: ['热水', '炎热', '热心'],
  甜: ['甜瓜', '甜蜜', '甜甜'],
  喝: ['喝水', '喝茶', '喝奶'],
  海: ['大海', '海边', '海水'],
  洞: ['洞口', '树洞', '黑洞'],
  跳: ['跳高', '跳绳', '跳舞'],
  唱: ['唱戏', '欢唱', '合唱'],
  光: ['阳光', '灯光', '月光'],
  雨: ['下雨', '雨伞', '雨水'],
  云: ['云朵', '乌云', '彩云'],
  风: ['大风', '风车', '春风'],
  花: ['花朵', '花园', '鲜花'],
  草: ['小草', '草坪', '草原'],
  车: ['汽车', '公交车', '单车'],
  桥: ['小桥', '石桥', '木桥'],
  山: ['高山', '爬山', '山坡'],
  河: ['河水', '过河', '河边'],
  飞: ['飞机', '飞鸟', '起飞'],
  木: ['木头', '积木', '木马'],
  林: ['森林', '竹林', '松林'],
  果: ['水果', '苹果', '果汁'],
  吃: ['吃饭', '好吃', '吃糖'],
  笑: ['笑声', '微笑', '大笑'],
  日: ['日出', '日子', '生日'],
  田: ['农田', '水田', '稻田'],
  牛: ['牛奶', '小牛', '黄牛'],
  羊: ['山羊', '羊毛', '小羊'],
  米: ['大米', '米饭', '玉米'],
  鱼: ['金鱼', '钓鱼', '鱼儿'],
  游: ['游泳', '游戏', '春游'],
  浪: ['浪花', '波浪', '大浪'],
  贝: ['宝贝', '扇贝', '干贝'],
  亮: ['亮光', '月亮', '响亮'],
  空: ['天空', '空气', '空中'],
  高: ['高兴', '高山', '身高'],
  看: ['看书', '看见', '观看'],
  远: ['远近', '遥远', '远山'],
  梦: ['做梦', '梦想', '美梦'],
  雪: ['雪花', '雪人', '下雪'],
  白: ['白色', '白天', '明白'],
  冷: ['冷水', '冰冷', '寒冷'],
  手: ['洗手', '拍手', '小手'],
  帽: ['草帽', '太阳帽', '棉帽'],
  灯: ['台灯', '路灯', '开灯'],
  红: ['红色', '红旗', '红花'],
  圆: ['圆形', '汤圆', '团圆'],
  家: ['回家', '大家', '家人'],
  乐: ['快乐', '乐曲', '欢乐'],
};

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickTransferWord(
  char: string,
  storyWord: string,
  catalogWord?: string
): string {
  const candidates = TRANSFER_WORD_BANK[char] ?? [];
  for (const w of candidates) {
    if (w.includes(char) && w !== storyWord) {
      return w;
    }
  }
  if (catalogWord && catalogWord.includes(char) && catalogWord !== storyWord) {
    return catalogWord;
  }
  if (candidates.length > 0) {
    return candidates[0];
  }
  return storyWord || `${char}字`;
}

/**
 * Generates up to 5 deterministic 30-second word-transfer questions for a story.
 * Each question tests a core character inside a NEW word (different from the story word)
 * so parents verify true recognition rather than sentence memorization.
 */
export function buildWordTransferQuiz(
  story: BedtimeStory,
  coreChars: string[],
  catalog: CharacterItem[]
): WordTransferQuestion[] {
  const catalogByChar = new Map(catalog.map((c) => [c.char, c]));
  const vocabByChar = new Map(story.vocabulary.map((v) => [v.char, v]));
  const pinyinFromStory: Record<string, string> = {};
  for (const s of story.sentences) {
    for (const tok of s.tokens) {
      if (!tok.isPunctuation && tok.char && tok.pinyin && !pinyinFromStory[tok.char]) {
        pinyinFromStory[tok.char] = tok.pinyin;
      }
    }
  }

  const targetPool = (coreChars.length > 0 ? coreChars : story.targetChars).slice(0, 5);
  const distractorPool: string[] = [];
  const pushDistractor = (ch: string) => {
    if (ch && !distractorPool.includes(ch)) {
      distractorPool.push(ch);
    }
  };
  for (const ch of story.targetChars) pushDistractor(ch);
  for (const ch of coreChars) pushDistractor(ch);
  for (const s of story.sentences) {
    for (const tok of s.tokens) {
      if (!tok.isPunctuation) pushDistractor(tok.char);
    }
  }
  for (const item of catalog.slice(0, 30)) pushDistractor(item.char);

  return targetPool.map((targetChar, index) => {
    const vocab = vocabByChar.get(targetChar);
    const cat = catalogByChar.get(targetChar);
    const storyWord = vocab?.word ?? '';
    const transferWord = pickTransferWord(targetChar, storyWord, cat?.word);
    const maskedWord = transferWord.replace(targetChar, '□');
    const pinyin = pinyinFromStory[targetChar] || vocab?.pinyin || cat?.pinyin || '';

    const distractors = deterministicShuffle(
      distractorPool.filter((ch) => ch !== targetChar),
      `${story.id}-${targetChar}-dist-${index}`
    ).slice(0, 3);

    const options = deterministicShuffle(
      [targetChar, ...distractors],
      `${story.id}-${targetChar}-opt-${index}`
    );

    return {
      id: `${story.id}-transfer-${index}-${targetChar}`,
      targetChar,
      pinyin,
      storyWord,
      transferWord,
      maskedWord,
      spokenPrompt: `请找出「${transferWord}」的「${targetChar}」字`,
      options,
    };
  });
}

/**
 * Splits stories into active (unread/reviewing) vs archived (settled/completed).
 */
export function partitionStoriesByCompletion(stories: BedtimeStory[]): PartitionedStories {
  const activeStories: BedtimeStory[] = [];
  const archivedStories: BedtimeStory[] = [];

  for (const story of stories) {
    if (story.settledAt) {
      archivedStories.push(story);
    } else {
      activeStories.push(story);
    }
  }

  return { activeStories, archivedStories };
}

/**
 * Filters a list of stories by tier ('all' | 'starter' | 'intermediate' | 'fluent').
 * AI-generated stories without an explicit tier are shown when filter is 'all'.
 */
export function filterStoriesByTier(
  stories: BedtimeStory[],
  tier: 'all' | StoryTier
): BedtimeStory[] {
  if (tier === 'all') return stories;
  return stories.filter((s) => s.tier === tier);
}
