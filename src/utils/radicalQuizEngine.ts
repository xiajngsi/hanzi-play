import { RADICALS_80 } from '../data/radicals80';
import type { RadicalItem } from '../types/literacy';

export type RadicalQuizMode = 'transfer-guess' | 'listen-find';

export interface TransferGuessSeed {
  id: string;
  char: string;
  pinyin: string;
  radicalSymbol: string;
  radicalName: string;
  partner: string;
  word: string;
  correctMeaning: string;
  distractors: [string, string];
  explain: string;
}

export interface RadicalQuizOption {
  id: string;
  label: string;
  sublabel?: string;
  symbol?: string;
  isCorrect: boolean;
}

export interface RadicalQuizQuestion {
  id: string;
  mode: RadicalQuizMode;
  promptTitle: string;
  promptHint: string;
  speakText: string;
  displayChar?: string;
  displayPinyin?: string;
  highlightRadical?: string;
  radicalName?: string;
  word?: string;
  options: RadicalQuizOption[];
  explain: string;
}

export interface QuizRoundSummary {
  total: number;
  correct: number;
  stars: 1 | 2 | 3;
  praise: string;
}

/**
 * 24 real Chinese characters chosen for 6-year-old "transfer" guessing:
 * even if the child hasn't formally learned the character yet, they can infer its
 * meaning from the radical cue (e.g. 淋→氵和水有关, 焰→火和火光有关, 踢→足和脚踢有关).
 */
export const TRANSFER_GUESS_BANK: TransferGuessSeed[] = [
  {
    id: 'tq-lin',
    char: '淋',
    pinyin: 'lín',
    radicalSymbol: '氵',
    radicalName: '三点水',
    partner: '林',
    word: '淋雨',
    correctMeaning: '和水、下雨浇湿有关',
    distractors: ['和树林砍柴有关', '和火焰燃烧有关'],
    explain: '「淋」左边是三点水（氵），所以表示雨水、水流浇在身上（淋雨、淋浴）！',
  },
  {
    id: 'tq-yan',
    char: '焰',
    pinyin: 'yàn',
    radicalSymbol: '火',
    radicalName: '火字旁',
    partner: '臽',
    word: '火焰',
    correctMeaning: '和火光、火苗有关',
    distractors: ['和冰雪寒冷有关', '和花草植物有关'],
    explain: '「焰」左边是火字旁（火），表示燃烧升腾的火苗和火焰！',
  },
  {
    id: 'tq-ti',
    char: '踢',
    pinyin: 'tī',
    radicalSymbol: '足',
    radicalName: '足字旁',
    partner: '易',
    word: '踢球',
    correctMeaning: '和用脚踢、脚部动作有关',
    distractors: ['和用手抓东西有关', '和说话唱歌有关'],
    explain: '「踢」左边是足字旁（足），跟小脚动作有关，比如踢足球！',
  },
  {
    id: 'tq-ken',
    char: '啃',
    pinyin: 'kěn',
    radicalSymbol: '口',
    radicalName: '口字旁',
    partner: '肯',
    word: '啃骨头',
    correctMeaning: '和嘴巴咬、吃东西有关',
    distractors: ['和跑步走路有关', '和看书眼睛有关'],
    explain: '「啃」左边是口字旁（口），小狗用嘴巴一点点咬骨头就是啃！',
  },
  {
    id: 'tq-zhi',
    char: '枝',
    pinyin: 'zhī',
    radicalSymbol: '木',
    radicalName: '木字旁',
    partner: '支',
    word: '树枝',
    correctMeaning: '和树木、树干有关',
    distractors: ['和石头山洞有关', '和金属工具有关'],
    explain: '「枝」左边是木字旁（木），长在树干上的小分叉就是树枝！',
  },
  {
    id: 'tq-dong',
    char: '冻',
    pinyin: 'dòng',
    radicalSymbol: '冫',
    radicalName: '两点水',
    partner: '东',
    word: '冷冻',
    correctMeaning: '和寒冷、结冰有关',
    distractors: ['和温暖太阳有关', '和衣服布料有关'],
    explain: '「冻」左边是两点水（冫），天气太冷结成冰块就是冷冻！',
  },
  {
    id: 'tq-shan',
    char: '衫',
    pinyin: 'shān',
    radicalSymbol: '衤',
    radicalName: '衣字旁',
    partner: '彡',
    word: '衬衫',
    correctMeaning: '和衣服、穿着有关',
    distractors: ['和祈祷祝福有关', '和吃饭碗筷有关'],
    explain: '「衫」左边是衣字旁（衤），穿在身上的薄上衣叫衬衫、汗衫！',
  },
  {
    id: 'tq-qi',
    char: '祈',
    pinyin: 'qí',
    radicalSymbol: '礻',
    radicalName: '示字旁',
    partner: '斤',
    word: '祈福',
    correctMeaning: '和许愿、祝福有关',
    distractors: ['和裤子裙子有关', '和砍树做木头有关'],
    explain: '「祈」左边是示字旁（礻），和礼仪祝福有关，比如祈福许愿！',
  },
  {
    id: 'tq-qing',
    char: '晴',
    pinyin: 'qíng',
    radicalSymbol: '日',
    radicalName: '日字旁',
    partner: '青',
    word: '晴天',
    correctMeaning: '和太阳、好天气有关',
    distractors: ['和眼睛睡觉有关', '和河水波浪有关'],
    explain: '「晴」左边是日字旁（日），太阳公公出来了就是大晴天！',
  },
  {
    id: 'tq-ya',
    char: '芽',
    pinyin: 'yá',
    radicalSymbol: '艹',
    radicalName: '草字头',
    partner: '牙',
    word: '发芽',
    correctMeaning: '和小草、植物生长有关',
    distractors: ['和刷牙牙齿有关', '和屋顶房子有关'],
    explain: '「芽」头顶是草字头（艹），春天植物冒出的小嫩苗叫发芽！',
  },
  {
    id: 'tq-yi',
    char: '蚁',
    pinyin: 'yǐ',
    radicalSymbol: '虫',
    radicalName: '虫字旁',
    partner: '义',
    word: '蚂蚁',
    correctMeaning: '和小昆虫、小动物有关',
    distractors: ['和鱼类游水有关', '和大山石头有关'],
    explain: '「蚁」左边是虫字旁（虫），地上排队搬食物的小昆虫就是蚂蚁！',
  },
  {
    id: 'tq-zheng',
    char: '睁',
    pinyin: 'zhēng',
    radicalSymbol: '目',
    radicalName: '目字旁',
    partner: '争',
    word: '睁眼',
    correctMeaning: '和眼睛张开、看有关',
    distractors: ['和耳朵听声音有关', '和晒太阳有关'],
    explain: '「睁」左边是目字旁（目），早上醒来张开眼睛叫睁眼！',
  },
  {
    id: 'tq-tong',
    char: '铜',
    pinyin: 'tóng',
    radicalSymbol: '钅',
    radicalName: '金字旁',
    partner: '同',
    word: '铜锣',
    correctMeaning: '和金属、铜铁有关',
    distractors: ['和丝线毛衣有关', '和竹子篮子有关'],
    explain: '「铜」左边是金字旁（钅），黄澄澄的金属铜可以做铜锣、铜钱！',
  },
  {
    id: 'tq-fang',
    char: '纺',
    pinyin: 'fǎng',
    radicalSymbol: '纟',
    radicalName: '绞丝旁',
    partner: '方',
    word: '纺织',
    correctMeaning: '和丝线、织布有关',
    distractors: ['和房子窗户有关', '和走路跑步有关'],
    explain: '「纺」左边是绞丝旁（纟），把棉花捻成细丝线织布叫纺织！',
  },
  {
    id: 'tq-dao',
    char: '稻',
    pinyin: 'dào',
    radicalSymbol: '禾',
    radicalName: '禾木旁',
    partner: '舀',
    word: '稻谷',
    correctMeaning: '和庄稼、粮食有关',
    distractors: ['和桌椅木材有关', '和江河湖海有关'],
    explain: '「稻」左边是禾木旁（禾），田里种出大米的庄稼就是水稻、稻谷！',
  },
  {
    id: 'tq-zhuan',
    char: '砖',
    pinyin: 'zhuān',
    radicalSymbol: '石',
    radicalName: '石字旁',
    partner: '专',
    word: '砖块',
    correctMeaning: '和石头、硬砖块有关',
    distractors: ['和羽毛飞鸟有关', '和花朵香味有关'],
    explain: '「砖」左边是石字旁（石），盖房子用的硬邦邦的石头块就是砖头！',
  },
  {
    id: 'tq-di',
    char: '笛',
    pinyin: 'dí',
    radicalSymbol: '⺮',
    radicalName: '竹字头',
    partner: '由',
    word: '竹笛',
    correctMeaning: '和竹子做的乐器有关',
    distractors: ['和小草蔬菜有关', '和下雨闪电有关'],
    explain: '「笛」头顶是竹字头（⺮），用竹管钻孔吹出音乐的就是竹笛！',
  },
  {
    id: 'tq-hen',
    char: '怕',
    pinyin: 'pà',
    radicalSymbol: '忄',
    radicalName: '竖心旁',
    partner: '白',
    word: '害怕',
    correctMeaning: '和心情、心里的感受有关',
    distractors: ['和白色雪花有关', '和用手推拉有关'],
    explain: '「怕」左边是竖心旁（忄），心里紧张发抖的感觉就是害怕！',
  },
  {
    id: 'tq-fang-yan',
    char: '访',
    pinyin: 'fǎng',
    radicalSymbol: '讠',
    radicalName: '言字旁',
    partner: '方',
    word: '采访',
    correctMeaning: '和说话、询问有关',
    distractors: ['和写字画画有关', '和游泳划船有关'],
    explain: '「访」左边是言字旁（讠），拿着话筒提问聊天就是采访！',
  },
  {
    id: 'tq-lei',
    char: '雷',
    pinyin: 'léi',
    radicalSymbol: '雨',
    radicalName: '雨字头',
    partner: '田',
    word: '打雷',
    correctMeaning: '和下雨、天空天气有关',
    distractors: ['和农田种地有关', '和木头桥有关'],
    explain: '「雷」头顶是雨字头（雨），下大雨时天空轰隆隆响就是打雷！',
  },
  {
    id: 'tq-duo',
    char: '躲',
    pinyin: 'duǒ',
    radicalSymbol: '身',
    radicalName: '身字旁',
    partner: '朵',
    word: '躲猫猫',
    correctMeaning: '和把身体藏起来有关',
    distractors: ['和花朵盛开有关', '和耳朵听歌有关'],
    explain: '「躲」左边是身字旁（身），把小身体藏在门后玩躲猫猫！',
  },
  {
    id: 'tq-po',
    char: '坡',
    pinyin: 'pō',
    radicalSymbol: '土',
    radicalName: '提土旁',
    partner: '皮',
    word: '山坡',
    correctMeaning: '和泥土、斜坡地面有关',
    distractors: ['和动物皮毛有关', '和玉石珠宝有关'],
    explain: '「坡」左边是提土旁（土），泥土堆起斜斜的山面就是山坡！',
  },
  {
    id: 'tq-cai',
    char: '财',
    pinyin: 'cái',
    radicalSymbol: '贝',
    radicalName: '贝字旁',
    partner: '才',
    word: '财富',
    correctMeaning: '和钱币、宝贝有关',
    distractors: ['和看见风景有关', '和跑步跳远有关'],
    explain: '「财」左边是贝字旁（贝），古人用贝壳当钱，所以财和钱宝有关！',
  },
  {
    id: 'tq-kao',
    char: '烤',
    pinyin: 'kǎo',
    radicalSymbol: '火',
    radicalName: '火字旁',
    partner: '考',
    word: '烤红薯',
    correctMeaning: '和用火加热烤熟有关',
    distractors: ['和冰水降温有关', '和考试写作业有关'],
    explain: '「烤」左边是火字旁（火），放在暖烘烘的火上烤香烤熟！',
  },
];

function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  let s = (Math.abs(Math.floor(seed)) || 1) % 2147483647;
  const nextRand = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a deterministic 6-question round of "看偏旁猜生字（迁移挑战）".
 * Prioritizes radicals the child has already marked as mastered, then pads from the full bank.
 */
export function generateTransferQuizRound(
  masteredRadicalIds: number[] = [],
  count = 6,
  seed = 1
): RadicalQuizQuestion[] {
  const masteredSymbols = new Set(
    RADICALS_80.filter((r) => masteredRadicalIds.includes(r.id)).map((r) => r.symbol)
  );

  const prioritized = TRANSFER_GUESS_BANK.filter((item) =>
    masteredSymbols.has(item.radicalSymbol)
  );
  const rest = TRANSFER_GUESS_BANK.filter((item) => !masteredSymbols.has(item.radicalSymbol));

  const orderedPool = [
    ...seededShuffle(prioritized, seed + 7),
    ...seededShuffle(rest, seed + 31),
  ].slice(0, Math.min(count, TRANSFER_GUESS_BANK.length));

  return orderedPool.map((item, idx) => {
    const rawOptions: RadicalQuizOption[] = [
      { id: `${item.id}-ok`, label: item.correctMeaning, isCorrect: true },
      { id: `${item.id}-d1`, label: item.distractors[0], isCorrect: false },
      { id: `${item.id}-d2`, label: item.distractors[1], isCorrect: false },
    ];

    return {
      id: `transfer-${item.id}-${seed}-${idx}`,
      mode: 'transfer-guess',
      promptTitle: `看看这个新字，猜猜它和什么有关？`,
      promptHint: `仔细观察它身上的「${item.radicalName}」偏旁哦！`,
      speakText: `猜猜这个字「${item.char}」和什么有关？它带着${item.radicalName}。`,
      displayChar: item.char,
      displayPinyin: item.pinyin,
      highlightRadical: item.radicalSymbol,
      radicalName: item.radicalName,
      word: item.word,
      options: seededShuffle(rawOptions, seed * 13 + idx * 17 + 3),
      explain: item.explain,
    };
  });
}

/**
 * Generates a deterministic 6-question round of "听音找偏旁":
 * Speaks the radical name & meaning cue (e.g. "请找出：和水、河流有关的三点水"),
 * and lets the 6-year-old tap 1 of 3 large radical symbol cards.
 */
export function generateListenRadicalRound(
  masteredRadicalIds: number[] = [],
  count = 6,
  seed = 1
): RadicalQuizQuestion[] {
  const highFreqPool: RadicalItem[] = RADICALS_80.filter((r) => r.meaningTag && r.symbol);
  const masteredSet = new Set(masteredRadicalIds);
  const masteredList = highFreqPool.filter((r) => masteredSet.has(r.id));
  const otherList = highFreqPool.filter((r) => !masteredSet.has(r.id));

  const targets = [
    ...seededShuffle(masteredList, seed + 11),
    ...seededShuffle(otherList, seed + 53),
  ].slice(0, Math.min(count, highFreqPool.length));

  return targets.map((target, idx) => {
    const distractors = seededShuffle(
      highFreqPool.filter((r) => r.id !== target.id && r.symbol !== target.symbol),
      seed * 19 + idx * 23 + 5
    ).slice(0, 2);

    const rawOptions: RadicalQuizOption[] = [
      {
        id: `rad-${target.id}`,
        symbol: target.symbol,
        label: target.name,
        sublabel: `${target.strokes}画`,
        isCorrect: true,
      },
      ...distractors.map((d) => ({
        id: `rad-${d.id}`,
        symbol: d.symbol,
        label: d.name,
        sublabel: `${d.strokes}画`,
        isCorrect: false,
      })),
    ];

    const exampleChars = target.examples.slice(0, 2).map((e) => e.char).join('、');

    return {
      id: `listen-${target.id}-${seed}-${idx}`,
      mode: 'listen-find',
      promptTitle: `请找出「${target.name}」`,
      promptHint: `线索：${target.meaningTag}（比如：${exampleChars}）`,
      speakText: `请找出${target.name}，它${target.meaningTag}，比如${exampleChars}。`,
      highlightRadical: target.symbol,
      radicalName: target.name,
      options: seededShuffle(rawOptions, seed * 29 + idx * 7 + 1),
      explain: `「${target.symbol}」就是${target.name}，${target.meaningTag}（例字：${exampleChars}）！`,
    };
  });
}

export function evaluateQuizRound(results: boolean[]): QuizRoundSummary {
  const total = results.length;
  const correct = results.filter(Boolean).length;
  const ratio = total > 0 ? correct / total : 0;

  if (ratio >= 0.85) {
    return {
      total,
      correct,
      stars: 3,
      praise: '太厉害了！你已经是偏旁小侦探，看偏旁就能猜出陌生字的意思！',
    };
  }
  if (ratio >= 0.5) {
    return {
      total,
      correct,
      stars: 2,
      praise: '进步很大！已经认出好多偏旁秘密啦，再来一轮冲击 3 颗星！',
    };
  }
  return {
    total,
    correct,
    stars: 1,
    praise: '勇敢迈出第一步！多看看偏旁图解和小口诀，下一轮一定更棒！',
  };
}
