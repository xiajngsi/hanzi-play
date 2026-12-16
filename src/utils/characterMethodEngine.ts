import type {
  CharacterItem,
  CharacterLearningMethod,
  CharacterMethodMeta,
  CharacterMethodProfile,
  RadicalItem,
} from '../types/literacy';
import { WORD_BUILDER_FAMILIES } from '../data/wordBuilderFamilies';
import { RADICAL_BY_ID } from '../data/radicals80';

export const CHARACTER_METHOD_ORDER: CharacterLearningMethod[] = [
  'pictograph',
  'phonosemantic',
  'ideograph',
  'indicative',
  'word-family',
  'context-highfreq',
];

export const CHARACTER_METHOD_META: Record<CharacterLearningMethod, CharacterMethodMeta> = {
  pictograph: {
    id: 'pictograph',
    shortLabel: '象形图画',
    fullName: '象形图画法（看图识字）',
    tagline: '实物 → 古字 → 今字，把汉字当成一幅简笔画来记',
    howToTeach: '先带孩子想象实物轮廓，再把笔画和事物的外形一一对应，最适合启蒙阶段的独体字。',
    exampleChars: ['日', '月', '山', '水', '火', '木', '鱼', '鸟'],
  },
  phonosemantic: {
    id: 'phonosemantic',
    shortLabel: '形声·音形义',
    fullName: '形声构字法（形旁表义 + 声旁表音）',
    tagline: '看偏旁猜意思，看另一半猜读音，掌握高频字 70% 规律',
    howToTeach: '用双色拆解先指出朱红色偏旁代表的意思，再指出青黑色声旁提示的读音，让孩子学会举一反三。',
    exampleChars: ['河', '江', '妈', '花', '草', '拍', '打', '树'],
  },
  ideograph: {
    id: 'ideograph',
    shortLabel: '会意拆字',
    fullName: '会意拆字法（部件讲故事）',
    tagline: '两个部件拼出一幅生活画面，听一句小故事秒记字义',
    howToTeach: '把汉字拆成两个熟部件，和孩子一起演一演动作或讲一句画面故事（如人靠木=休、门里有口=问）。',
    exampleChars: ['休', '明', '看', '问', '森', '好', '安', '家'],
  },
  indicative: {
    id: 'indicative',
    shortLabel: '指事符号',
    fullName: '指事符号法（看标记明意思）',
    tagline: '用简单线条或指示点标出方位、数字与部位',
    howToTeach: '用手势比划上下左右、树根（本）和刀口（刃），让孩子通过空间标记理解抽象概念。',
    exampleChars: ['上', '下', '本', '末', '中', '一', '二', '三'],
  },
  'word-family': {
    id: 'word-family',
    shortLabel: '字族对比',
    fullName: '字族对比法（同母字换偏旁）',
    tagline: '锁定一个母字，换上不同偏旁成串对比记忆',
    howToTeach: '把同母字的兄弟字排成一排，读字族顺口溜，比较偏旁变化带来的词义区别，学一字带一串。',
    exampleChars: ['清', '晴', '请', '情', '泡', '跑', '抱', '饱'],
  },
  'context-highfreq': {
    id: 'context-highfreq',
    shortLabel: '语境高频',
    fullName: '语境高频法（词句迁移复现）',
    tagline: '高频虚词与口语衔接字，在词组和睡前小故事里自然认熟',
    howToTeach: '不孤立死背单字，放进日常说话短句和睡前绘本中指读复现 3–5 次，孩子很快就能脱口而出。',
    exampleChars: ['的', '了', '在', '是', '和', '也', '都', '吗'],
  },
};

const PICTOGRAPH_EVOLUTION_MAP: Record<string, string[]> = {
  日: ['圆圆太阳', '甲骨文 ☉', '汉字「日」'],
  月: ['弯弯月亮', '甲骨文 ☽', '汉字「月」'],
  山: ['三座山峰', '甲骨文 ⛰', '汉字「山」'],
  水: ['流动河水', '甲骨文 〰', '汉字「水」'],
  火: ['跳动火苗', '甲骨文 🔥', '汉字「火」'],
  木: ['树干与枝根', '甲骨文 🌳', '汉字「木」'],
  人: ['侧面站立的人', '甲骨文 🚶', '汉字「人」'],
  口: ['张开的嘴巴', '甲骨文 👄', '汉字「口」'],
  目: ['横着的眼睛', '甲骨文 👁', '汉字「目」'],
  手: ['张开五指的手', '甲骨文 ✋', '汉字「手」'],
  足: ['小腿与脚掌', '甲骨文 🦶', '汉字「足」'],
  耳: ['耳朵轮廓', '甲骨文 👂', '汉字「耳」'],
  心: ['跳动的心脏', '甲骨文 ❤', '汉字「心」'],
  鱼: ['鱼头鱼身鱼尾', '甲骨文 🐟', '汉字「鱼」'],
  鸟: ['尖嘴带尾的小鸟', '甲骨文 🐦', '汉字「鸟」'],
  马: ['鬃毛与四蹄骏马', '甲骨文 🐎', '汉字「马」'],
  牛: ['弯弯牛角', '甲骨文 🐂', '汉字「牛」'],
  羊: ['卷曲羊角', '甲骨文 🐑', '汉字「羊」'],
  田: ['纵横交错的农田', '甲骨文 ⊞', '汉字「田」'],
  门: ['两扇对开的大门', '甲骨文 🚪', '汉字「门」'],
  雨: ['云下飘落雨滴', '甲骨文 🌧', '汉字「雨」'],
  云: ['天空卷曲云朵', '甲骨文 ☁', '汉字「云」'],
  竹: ['两片下垂竹叶', '甲骨文 🎋', '汉字「竹」'],
  禾: ['低垂的稻穗', '甲骨文 🌾', '汉字「禾」'],
  车: ['两个轮子与车厢', '甲骨文 🛞', '汉字「车」'],
  舟: ['一叶弯弯小船', '甲骨文 🛶', '汉字「舟」'],
  虫: ['弯曲的小虫子', '甲骨文 🐛', '汉字「虫」'],
  石: ['山崖下的石头', '甲骨文 🪨', '汉字「石」'],
  土: ['地面隆起的土堆', '甲骨文 ⛰', '汉字「土」'],
  刀: ['刀背与弯刀刃', '甲骨文 🔪', '汉字「刀」'],
};

const PICTOGRAPH_CHARS = new Set(
  Array.from(
    '日月山水火木石土田禾米竹人手足口目耳舌牙心毛皮身子女马牛羊鱼鸟虫犬虎象鹿龟贝车舟门户网刀弓斤皿豆衣巾雨云风气川井果瓜叶羽角爪面自王玉金力又止行见长飞来走生厂广穴欠己甲由册西东燕兔鼠龙蛇肉骨血眉齿夕戈矢酉丝母儿老大小电泉花草林果贝羽'
  )
);
// Keep 花、草、林 in phonosemantic/ideograph rather than pure pictograph
PICTOGRAPH_CHARS.delete('花');
PICTOGRAPH_CHARS.delete('草');
PICTOGRAPH_CHARS.delete('林');
PICTOGRAPH_CHARS.delete('电');
PICTOGRAPH_CHARS.delete('大');
PICTOGRAPH_CHARS.delete('小');

const INDICATIVE_CHARS = new Set(
  Array.from(
    '一二三四五六七八九十百千万上下中本末刃甘寸尺大少太天夫立正平半回出入至亡不非未勿叉交亦旦午久永之乃予反凸凹片两双单'
  )
);

const CONTEXT_HIGHFREQ_CHARS = new Set(
  Array.from(
    '的了在是和也都就这那个只把被让给从到对向为得着过吧吗呢呀啊嘛哦很最更越真常总才刚再还已经将要能会可以应该须必或但而且因所如若虽然则却其于与及并既即使比像似各每某些几谁什么怎哪我你他她它们咱此彼何曾便仍凡仅竟忽突肯愿敢当啊啦哇哎嗯喂'
  )
);

const IDEOGRAPH_CHARS = new Set(
  Array.from(
    '休明看问闪闯森林从众尖尘男好安家宝采信体美鲜鸣苗笔坐步息思念歪卡拿灭灾炎涉牧伐折析解益寒宿守牢初利分切剪功助动劳加勇取受友品晶比北化老考孝教学习育妙妥委娶宁定客室富实写军冬冲决净光先克免公共兴兵典养兼前后左右内外早春秋夏热暖黑白赤青臭香甜苦合同名各告吹吸呼喊哭笑听闻唱读写画算走游睡梦醒洗扫开关闭进退追迎送远近高低长短轻重快慢假新旧坏丑爱喜乐忙急怕忘想知道理意间闻闪闹闭闲'
  )
);

interface WordFamilyLookup {
  familyTitle: string;
  stem: string;
  stemPinyin: string;
  stemMeaning: string;
  siblings: string[];
  radicalId?: number;
  radicalSymbol?: string;
  radicalName?: string;
  radicalMeaning?: string;
}

const WORD_FAMILY_LOOKUP = new Map<string, WordFamilyLookup>();
for (const family of WORD_BUILDER_FAMILIES) {
  const allFamilyChars = [family.stem, ...family.combinations.map((c) => c.resultChar)];
  if (!WORD_FAMILY_LOOKUP.has(family.stem)) {
    WORD_FAMILY_LOOKUP.set(family.stem, {
      familyTitle: family.title,
      stem: family.stem,
      stemPinyin: family.stemPinyin,
      stemMeaning: family.stemMeaning,
      siblings: allFamilyChars.filter((c) => c !== family.stem),
    });
  }
  for (const combo of family.combinations) {
    WORD_FAMILY_LOOKUP.set(combo.resultChar, {
      familyTitle: family.title,
      stem: family.stem,
      stemPinyin: family.stemPinyin,
      stemMeaning: family.stemMeaning,
      siblings: allFamilyChars.filter((c) => c !== combo.resultChar),
      radicalId: combo.radicalId,
      radicalSymbol: combo.radicalSymbol,
      radicalName: RADICAL_BY_ID.get(combo.radicalId)?.name,
      radicalMeaning: combo.radicalMeaning,
    });
  }
}

export function getWordFamilyRadicalForChar(char: string): RadicalItem | undefined {
  const hit = WORD_FAMILY_LOOKUP.get(char);
  if (!hit?.radicalId) return undefined;
  return RADICAL_BY_ID.get(hit.radicalId);
}

function extractSecondComponent(formula?: string, radicalSymbol?: string): string | null {
  if (!formula) return null;
  const eqIndex = formula.indexOf('=');
  const lhs = eqIndex > 0 ? formula.slice(0, eqIndex) : formula;
  const parts = lhs
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;
  const nonRadical = parts.find((p) => p !== radicalSymbol);
  return nonRadical ?? parts[1] ?? null;
}

/**
 * Deterministically classifies any Chinese character into one of the 6 scientific
 * early-literacy learning methods and generates child-friendly guidance.
 */
export function getCharacterMethodProfile(
  char: string,
  charItem?: CharacterItem,
  radicalItem?: RadicalItem
): CharacterMethodProfile {
  const familyHit = WORD_FAMILY_LOOKUP.get(char);
  const resolvedRadical =
    radicalItem ??
    (charItem ? RADICAL_BY_ID.get(charItem.radicalId) : undefined) ??
    (familyHit?.radicalId ? RADICAL_BY_ID.get(familyHit.radicalId) : undefined);
  const radicalSymbol =
    resolvedRadical?.symbol ?? charItem?.radicalSymbol ?? familyHit?.radicalSymbol ?? '';
  const radicalName = resolvedRadical?.name ?? familyHit?.radicalName ?? '';
  const radicalMeaning = resolvedRadical?.meaningTag ?? familyHit?.radicalMeaning ?? '';
  const secondPart = extractSecondComponent(charItem?.formula, radicalSymbol);

  // 1. Classic pure ideographs (会意字优先，如 休、明、看、问、森、好、安、家)
  const CLASSIC_IDEOGRAPHS = '休明看问闪闯森林从众尖尘男好安家采体美鲜鸣苗笔坐步息';
  if (CLASSIC_IDEOGRAPHS.includes(char)) {
    const meta = CHARACTER_METHOD_META.ideograph;
    return {
      char,
      method: 'ideograph',
      methodLabel: meta.shortLabel,
      methodFullName: meta.fullName,
      focusTip:
        charItem?.mnemonic ||
        `把「${char}」拆成部件讲成一个生动画面，理解每个部件的意思就能轻松记牢。`,
      decompositionHint: charItem?.formula || `部件会意组合「${char}」`,
      semanticHint:
        radicalSymbol && radicalMeaning
          ? `偏旁「${radicalSymbol}（${radicalName}）」提示${radicalMeaning}`
          : undefined,
      siblingFamilyTitle: familyHit?.familyTitle,
      siblingChars: familyHit?.siblings.slice(0, 5),
    };
  }

  // 2. Word-Family Comparison (同母换偏旁字族 — highest synergy with 偏旁拼字魔方)
  if (familyHit && char !== familyHit.stem) {
    const meta = CHARACTER_METHOD_META['word-family'];
    const meaningText = familyHit.radicalMeaning ?? radicalMeaning;
    return {
      char,
      method: 'word-family',
      methodLabel: meta.shortLabel,
      methodFullName: meta.fullName,
      focusTip: `属于${familyHit.familyTitle}：母字「${familyHit.stem}」提示读音，偏旁「${radicalSymbol || '意符'}」决定词义（${meaningText}）。`,
      decompositionHint:
        charItem?.formula ||
        (radicalSymbol ? `${radicalSymbol} + ${familyHit.stem} = ${char}` : `母字「${familyHit.stem}」字族构字`),
      semanticHint: radicalSymbol
        ? `形旁「${radicalSymbol}${radicalName ? `（${radicalName}）` : ''}」表${meaningText}`
        : undefined,
      phoneticHint: `声旁母字「${familyHit.stem}（${familyHit.stemPinyin}）」提示读音`,
      siblingFamilyTitle: familyHit.familyTitle,
      siblingChars: familyHit.siblings.slice(0, 5),
    };
  }

  // 2. Pictograph (象形图画法)
  if (PICTOGRAPH_CHARS.has(char)) {
    const meta = CHARACTER_METHOD_META.pictograph;
    const evolution = PICTOGRAPH_EVOLUTION_MAP[char] ??
      (resolvedRadical && (resolvedRadical.symbol === char || resolvedRadical.writerChar === char)
        ? resolvedRadical.evolution
        : [`观察「${char}」实物外形`, '画出简笔轮廓', `记住汉字「${char}」`]);
    return {
      char,
      method: 'pictograph',
      methodLabel: meta.shortLabel,
      methodFullName: meta.fullName,
      focusTip: `这是一个经典象形字：先把「${char}」想成一幅小图画，对照实物外形一下子就记住啦！`,
      decompositionHint: evolution.join(' → '),
      evolutionChain: evolution,
    };
  }

  // 3. Indicative (指事符号法)
  if (INDICATIVE_CHARS.has(char)) {
    const meta = CHARACTER_METHOD_META.indicative;
    return {
      char,
      method: 'indicative',
      methodLabel: meta.shortLabel,
      methodFullName: meta.fullName,
      focusTip: `用符号标出位置、数量或部位，边用手势比划「${charInfoWordOrChar(char, charItem)}」边认读记得最牢。`,
      decompositionHint: charItem?.formula || `符号指示字「${char}」`,
    };
  }

  // 4. Context High-Frequency (语境高频法 — function words, pronouns, particles)
  if (CONTEXT_HIGHFREQ_CHARS.has(char)) {
    const meta = CHARACTER_METHOD_META['context-highfreq'];
    const word = charItem?.word ? `「${charItem.word}」` : `「${char}」`;
    return {
      char,
      method: 'context-highfreq',
      methodLabel: meta.shortLabel,
      methodFullName: meta.fullName,
      focusTip: `日常说话和绘本里反复出现的高频衔接字，结合词组${word}和整句指读，见面几次自然认识！`,
      decompositionHint: charItem?.formula || `语境高频词：${charInfoWordOrChar(char, charItem)}`,
    };
  }

  // 5. Ideograph (会意拆字法)
  if (IDEOGRAPH_CHARS.has(char)) {
    const meta = CHARACTER_METHOD_META.ideograph;
    return {
      char,
      method: 'ideograph',
      methodLabel: meta.shortLabel,
      methodFullName: meta.fullName,
      focusTip:
        charItem?.mnemonic ||
        `把「${char}」拆成部件讲成一个生动画面，理解每个部件的意思就能轻松记牢。`,
      decompositionHint: charItem?.formula || `部件会意组合「${char}」`,
      semanticHint:
        radicalSymbol && radicalMeaning
          ? `偏旁「${radicalSymbol}（${radicalName}）」提示${radicalMeaning}`
          : undefined,
    };
  }

  // 6. Phonosemantic (形声构字法 · 音形义结合 — largest category in Chinese)
  const meta = CHARACTER_METHOD_META.phonosemantic;
  const semanticHint =
    radicalSymbol && radicalMeaning
      ? `形旁「${radicalSymbol}（${radicalName}）」表义：${radicalMeaning}`
      : '形旁提示字义类别';
  const phoneticHint = secondPart
    ? `部件/声旁「${secondPart}」辅助记读音或字形`
    : '结合词组读音整体联想';

  return {
    char,
    method: 'phonosemantic',
    methodLabel: meta.shortLabel,
    methodFullName: meta.fullName,
    focusTip: `典型形声字（音形义结合）：先看${semanticHint}，再看${phoneticHint}。`,
    decompositionHint: charItem?.formula || (radicalSymbol ? `${radicalSymbol} 偏旁构字` : `结构识字「${char}」`),
    semanticHint,
    phoneticHint,
    siblingFamilyTitle: familyHit?.familyTitle,
    siblingChars: familyHit?.siblings.slice(0, 5),
  };
}

function charInfoWordOrChar(char: string, item?: CharacterItem): string {
  return item?.word || char;
}

export function filterCharactersByMethod(
  chars: CharacterItem[],
  method: CharacterLearningMethod | 'all'
): CharacterItem[] {
  if (method === 'all') return chars;
  return chars.filter((item) => getCharacterMethodProfile(item.char, item).method === method);
}

export function countCharactersByMethod(
  chars: CharacterItem[]
): Record<CharacterLearningMethod, number> {
  const counts: Record<CharacterLearningMethod, number> = {
    pictograph: 0,
    phonosemantic: 0,
    ideograph: 0,
    indicative: 0,
    'word-family': 0,
    'context-highfreq': 0,
  };
  for (const item of chars) {
    const profile = getCharacterMethodProfile(item.char, item);
    counts[profile.method] += 1;
  }
  return counts;
}
