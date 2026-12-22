import { DAILY_800_CHARACTERS, DAILY_CHAR_BY_CHAR } from '../data/characters300';
import type { LearningProgress } from '../types/literacy';
import { getTodayDateKey } from './literacyEngine';

export type FishPlateId = 'reef' | 'pelagic' | 'deep' | 'coastal';
export type OceanZoneId = 'reef' | 'seagrass' | 'deep';
export type FishRarity = 'common' | 'rare' | 'legendary';
export type FishSwimStyle = 'reef-dart' | 'pelagic-cruise' | 'glide' | 'bob' | 'majestic';

export interface FishSpecies {
  id: string;
  name: string;
  englishName: string;
  plateId: FishPlateId;
  row: 0 | 1;
  col: 0 | 1 | 2;
  /** Direction the creature naturally faces in the generated natural-history plate */
  nativeFacing: 'right' | 'left';
  zone: OceanZoneId;
  rarity: FishRarity;
  lengthRangeCm: [number, number];
  swimStyle: FishSwimStyle;
  /** Visual scale relative to baseline fish width */
  baseScale: number;
  funFact: string;
  accentHex: string;
}

export interface OceanZoneConfig {
  id: OceanZoneId;
  title: string;
  badge: string;
  subtitle: string;
  targetCount: number;
  concurrentFish: number;
  speedMultiplier: number;
}

export interface TwoCharWordEntry {
  word: string; // Strictly 2 Chinese characters
  pinyin: string; // Space-separated 2 syllables, e.g. "dà hǎi"
  chars: [string, string];
  clue: string; // Short spoken/hint context clue
  hasUnlearned: boolean;
  hasReviewDue: boolean;
}

export interface SwimmingFishSlot {
  fishId: string;
  species: FishSpecies;
  word: string;
  pinyin: string;
  chars: [string, string];
  clue: string;
  isTarget: boolean;
  lengthCm: number;
}

export interface CaughtFishRecord {
  catchId: string;
  roundNumber: number;
  species: FishSpecies;
  word: string;
  pinyin: string;
  lengthCm: number;
  firstTryClean: boolean;
  caughtAt: string;
}

export interface FishingRoundPlan {
  roundIndex: number;
  targetWord: TwoCharWordEntry;
  targetSpecies: FishSpecies;
  waveFish: SwimmingFishSlot[];
  voicePrompts: [string, string, string]; // Tier 0 (listen), Tier 1 (clue + repeat), Tier 2 (gentle direct guide)
}

export interface FishingSession {
  id: string;
  zoneId: OceanZoneId;
  seed: number;
  prioritizeUnknown: boolean;
  rounds: FishingRoundPlan[];
}

export interface FishingGameState {
  session: FishingSession;
  roundIndex: number;
  hintTier: 0 | 1 | 2;
  wrongAttemptsOnRound: number;
  score: number;
  streak: number;
  maxStreak: number;
  caughtHarvest: CaughtFishRecord[];
  cleanChars: string[];
  struggledChars: string[];
  isVictory: boolean;
}

export interface FishingCatchOutcome {
  kind: 'caught' | 'victory' | 'wrong';
  nextState: FishingGameState;
  feedbackBanner: string;
  speechText: string;
  caughtRecord?: CaughtFishRecord;
  clickedFishId: string;
  targetFishId: string;
}

export interface FishBookSpeciesRecord {
  speciesId: string;
  catchCount: number;
  bestLengthCm: number;
  firstCaughtAt: string;
  recentWords: string[];
}

export type FishCollectionBook = Record<string, FishBookSpeciesRecord>;

export const FISH_BOOK_STORAGE_KEY = 'ziqu_ocean_fish_collection_v1';

/**
 * 24 authentic marine species mapped 1-to-1 to our 4 natural-history plates (6 species per plate).
 * Note: blue-spotted stingray & coral trout grouper naturally face left in the coastal plate and are
 * auto-flipped right during sprite extraction so all 24 creatures swim nose-first.
 */
export const FISH_SPECIES_CATALOG: FishSpecies[] = [
  // ---- Plate 1: Tropical Coral Reef (6 species) ----
  {
    id: 'clownfish',
    name: '小丑鱼',
    englishName: 'Ocellaris Clownfish',
    plateId: 'reef',
    row: 0,
    col: 0,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'common',
    lengthRangeCm: [8, 12],
    swimStyle: 'reef-dart',
    baseScale: 0.9,
    funFact: '住在海葵触手里的橙白小精灵，不怕海葵蛰刺。',
    accentHex: '#F97316',
  },
  {
    id: 'regal-blue-tang',
    name: '蓝倒吊',
    englishName: 'Regal Blue Tang',
    plateId: 'reef',
    row: 0,
    col: 1,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'common',
    lengthRangeCm: [20, 30],
    swimStyle: 'reef-dart',
    baseScale: 0.98,
    funFact: '宝石蓝身躯配上鲜黄尾巴，最喜欢成群在珊瑚间穿梭。',
    accentHex: '#2563EB',
  },
  {
    id: 'yellow-tang',
    name: '黄金吊',
    englishName: 'Yellow Tang',
    plateId: 'reef',
    row: 0,
    col: 2,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'common',
    lengthRangeCm: [15, 22],
    swimStyle: 'reef-dart',
    baseScale: 0.94,
    funFact: '通体像柠檬一样亮黄，夜晚会藏进珊瑚缝里安睡。',
    accentHex: '#EAB308',
  },
  {
    id: 'emperor-angelfish',
    name: '帝王神仙鱼',
    englishName: 'Emperor Angelfish',
    plateId: 'reef',
    row: 1,
    col: 0,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'rare',
    lengthRangeCm: [28, 40],
    swimStyle: 'reef-dart',
    baseScale: 1.04,
    funFact: '成年后披上金蓝相间的优雅条纹，被称为珊瑚礁贵族。',
    accentHex: '#1D4ED8',
  },
  {
    id: 'red-lionfish',
    name: '红狮子鱼',
    englishName: 'Red Lionfish',
    plateId: 'reef',
    row: 1,
    col: 1,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'rare',
    lengthRangeCm: [25, 38],
    swimStyle: 'glide',
    baseScale: 1.06,
    funFact: '展开像羽毛扇子般的红白长鳍，在海底慢悠悠巡游。',
    accentHex: '#DC2626',
  },
  {
    id: 'stoplight-parrotfish',
    name: '鹦嘴鱼',
    englishName: 'Stoplight Parrotfish',
    plateId: 'reef',
    row: 1,
    col: 2,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'common',
    lengthRangeCm: [32, 48],
    swimStyle: 'reef-dart',
    baseScale: 1.05,
    funFact: '长着像鹦鹉一样的硬嘴，啃食珊瑚藻类能造出洁白海沙。',
    accentHex: '#0D9488',
  },

  // ---- Plate 2: Open-Ocean Pelagic & Iconic Marine Life (6 species) ----
  {
    id: 'bluefin-tuna',
    name: '蓝鳍金枪鱼',
    englishName: 'Atlantic Bluefin Tuna',
    plateId: 'pelagic',
    row: 0,
    col: 0,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'rare',
    lengthRangeCm: [140, 220],
    swimStyle: 'pelagic-cruise',
    baseScale: 1.18,
    funFact: '流线型银蓝身躯像海底鱼雷，游速极快从不停歇。',
    accentHex: '#3B82F6',
  },
  {
    id: 'sailfish',
    name: '旗鱼',
    englishName: 'Indo-Pacific Sailfish',
    plateId: 'pelagic',
    row: 0,
    col: 1,
    nativeFacing: 'right',
    zone: 'deep',
    rarity: 'legendary',
    lengthRangeCm: [180, 280],
    swimStyle: 'pelagic-cruise',
    baseScale: 1.24,
    funFact: '海洋里的短跑冠军，背上高高竖起一面宝蓝色大帆。',
    accentHex: '#1E40AF',
  },
  {
    id: 'manta-ray',
    name: '巨口蝠鲼',
    englishName: 'Giant Oceanic Manta Ray',
    plateId: 'pelagic',
    row: 0,
    col: 2,
    nativeFacing: 'right',
    zone: 'deep',
    rarity: 'legendary',
    lengthRangeCm: [320, 480],
    swimStyle: 'glide',
    baseScale: 1.26,
    funFact: '展开宽大的胸鳍在深海滑翔，像一只优雅的海底大风筝。',
    accentHex: '#334155',
  },
  {
    id: 'whale-shark',
    name: '鲸鲨',
    englishName: 'Whale Shark',
    plateId: 'pelagic',
    row: 1,
    col: 0,
    nativeFacing: 'right',
    zone: 'deep',
    rarity: 'legendary',
    lengthRangeCm: [600, 950],
    swimStyle: 'majestic',
    baseScale: 1.32,
    funFact: '世界上体型最大的鱼类，背上布满像星空一样的白斑点。',
    accentHex: '#475569',
  },
  {
    id: 'green-sea-turtle',
    name: '绿海龟',
    englishName: 'Green Sea Turtle',
    plateId: 'pelagic',
    row: 1,
    col: 1,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'rare',
    lengthRangeCm: [85, 115],
    swimStyle: 'glide',
    baseScale: 1.12,
    funFact: '划动宽大的前鳍在海草间漫游，能跨越大洋精准回家。',
    accentHex: '#65A30D',
  },
  {
    id: 'bottlenose-dolphin',
    name: '瓶鼻海豚',
    englishName: 'Bottlenose Dolphin',
    plateId: 'pelagic',
    row: 1,
    col: 2,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'rare',
    lengthRangeCm: [220, 320],
    swimStyle: 'pelagic-cruise',
    baseScale: 1.22,
    funFact: '聪明友善的海洋声呐高手，喜欢用口哨声和伙伴聊天。',
    accentHex: '#64748B',
  },

  // ---- Plate 3: Distinctive Deep & Rare Ocean Creatures (6 species) ----
  {
    id: 'orca',
    name: '虎鲸',
    englishName: 'Orca Killer Whale',
    plateId: 'deep',
    row: 0,
    col: 0,
    nativeFacing: 'right',
    zone: 'deep',
    rarity: 'legendary',
    lengthRangeCm: [520, 760],
    swimStyle: 'majestic',
    baseScale: 1.3,
    funFact: '身穿醒目的黑白礼服，是团结友爱的海洋王者。',
    accentHex: '#0F172A',
  },
  {
    id: 'hammerhead-shark',
    name: '双髻鲨',
    englishName: 'Scalloped Hammerhead',
    plateId: 'deep',
    row: 0,
    col: 1,
    nativeFacing: 'right',
    zone: 'deep',
    rarity: 'legendary',
    lengthRangeCm: [240, 360],
    swimStyle: 'pelagic-cruise',
    baseScale: 1.25,
    funFact: '头部左右展开像一把小锤子，双眼视野几乎覆盖整圈海域。',
    accentHex: '#78716C',
  },
  {
    id: 'ocean-sunfish',
    name: '翻车鱼',
    englishName: 'Ocean Sunfish',
    plateId: 'deep',
    row: 0,
    col: 2,
    nativeFacing: 'right',
    zone: 'deep',
    rarity: 'rare',
    lengthRangeCm: [150, 240],
    swimStyle: 'bob',
    baseScale: 1.1,
    funFact: '圆滚滚像一轮银色大满月，晴天最爱浮到海面晒太阳。',
    accentHex: '#94A3B8',
  },
  {
    id: 'porcupine-puffer',
    name: '刺豚',
    englishName: 'Porcupine Pufferfish',
    plateId: 'deep',
    row: 1,
    col: 0,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'common',
    lengthRangeCm: [22, 36],
    swimStyle: 'bob',
    baseScale: 0.96,
    funFact: '遇险时会大口吸水鼓成带刺圆球，大眼睛呆萌又机灵。',
    accentHex: '#D97706',
  },
  {
    id: 'napoleon-wrasse',
    name: '苏眉鱼',
    englishName: 'Humphead Napoleon Wrasse',
    plateId: 'deep',
    row: 1,
    col: 1,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'rare',
    lengthRangeCm: [90, 150],
    swimStyle: 'majestic',
    baseScale: 1.18,
    funFact: '额头高高隆起、满身翡翠蓝鳞片，是珊瑚礁里的温柔大个子。',
    accentHex: '#0284C7',
  },
  {
    id: 'lined-seahorse',
    name: '纹身海马',
    englishName: 'Lined Seahorse',
    plateId: 'deep',
    row: 1,
    col: 2,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'rare',
    lengthRangeCm: [11, 18],
    swimStyle: 'bob',
    baseScale: 0.86,
    funFact: '直立着游动的小骑士，还会用卷卷的尾巴钩住海草休息。',
    accentHex: '#EA580C',
  },

  // ---- Plate 4: Colorful Coastal & Reef Gems (6 species) ----
  {
    id: 'mandarinfish',
    name: '七彩麒麟鱼',
    englishName: 'Mandarinfish',
    plateId: 'coastal',
    row: 0,
    col: 0,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'rare',
    lengthRangeCm: [6, 9],
    swimStyle: 'reef-dart',
    baseScale: 0.92,
    funFact: '身上绘满蓝橙交织的迷幻花纹，像游动的水彩小宝石。',
    accentHex: '#0EA5E9',
  },
  {
    id: 'picasso-triggerfish',
    name: '毕加索炮弹鱼',
    englishName: 'Picasso Triggerfish',
    plateId: 'coastal',
    row: 0,
    col: 1,
    nativeFacing: 'right',
    zone: 'reef',
    rarity: 'common',
    lengthRangeCm: [18, 26],
    swimStyle: 'reef-dart',
    baseScale: 0.98,
    funFact: '黑白金几何色块像大师画作，睡觉时能用背鳍卡紧礁石。',
    accentHex: '#CA8A04',
  },
  {
    id: 'red-sea-bream',
    name: '真鲷',
    englishName: 'Japanese Red Sea Bream',
    plateId: 'coastal',
    row: 0,
    col: 2,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'common',
    lengthRangeCm: [30, 48],
    swimStyle: 'pelagic-cruise',
    baseScale: 1.06,
    funFact: '粉红带银光的鱼鳞闪耀着珍珠光泽，是近海里经典的百鱼之王。',
    accentHex: '#E11D48',
  },
  {
    id: 'bluespotted-stingray',
    name: '蓝点鳐鱼',
    englishName: 'Blue-spotted Ribbontail Ray',
    plateId: 'coastal',
    row: 1,
    col: 0,
    nativeFacing: 'left',
    zone: 'seagrass',
    rarity: 'common',
    lengthRangeCm: [45, 70],
    swimStyle: 'glide',
    baseScale: 1.12,
    funFact: '黄褐色圆盘上点缀着荧光蓝圆点，贴着海沙轻盈滑行。',
    accentHex: '#0891B2',
  },
  {
    id: 'flying-fish',
    name: '热带飞鱼',
    englishName: 'Tropical Flying Fish',
    plateId: 'coastal',
    row: 1,
    col: 1,
    nativeFacing: 'right',
    zone: 'seagrass',
    rarity: 'rare',
    lengthRangeCm: [24, 36],
    swimStyle: 'pelagic-cruise',
    baseScale: 1.08,
    funFact: '胸鳍宽大如透明双翼，加速冲出水面能贴浪滑翔几十米。',
    accentHex: '#0284C7',
  },
  {
    id: 'coral-trout',
    name: '东星斑',
    englishName: 'Coral Trout Grouper',
    plateId: 'coastal',
    row: 1,
    col: 2,
    nativeFacing: 'left',
    zone: 'reef',
    rarity: 'rare',
    lengthRangeCm: [38, 56],
    swimStyle: 'reef-dart',
    baseScale: 1.1,
    funFact: '一身喜庆的绯红战袍缀满蓝色星点，是珊瑚礁里的敏捷猎手。',
    accentHex: '#DC2626',
  },
];

export const FISH_SPECIES_BY_ID = new Map<string, FishSpecies>(
  FISH_SPECIES_CATALOG.map((sp) => [sp.id, sp])
);

export const OCEAN_ZONES: OceanZoneConfig[] = [
  {
    id: 'reef',
    title: '浅海珊瑚礁',
    badge: '入门 · 8 条鱼',
    subtitle: '阳光明媚，4 条热带鱼悠闲巡游，轻松听音认双字词',
    targetCount: 8,
    concurrentFish: 4,
    speedMultiplier: 0.86,
  },
  {
    id: 'seagrass',
    title: '阳光海草湾',
    badge: '进阶 · 10 条鱼',
    subtitle: '5 条海洋鱼类结伴同行，邂逅海龟、海豚与飞鱼',
    targetCount: 10,
    concurrentFish: 5,
    speedMultiplier: 1.02,
  },
  {
    id: 'deep',
    title: '深海大探险',
    badge: '挑战 · 12 条鱼',
    subtitle: '6 条鱼群齐出动，珍稀鲸鲨、虎鲸、旗鱼与蝠鲼全登场',
    targetCount: 12,
    concurrentFish: 6,
    speedMultiplier: 1.16,
  },
];

export function getOceanZoneConfig(zoneId: OceanZoneId): OceanZoneConfig {
  return OCEAN_ZONES.find((z) => z.id === zoneId) ?? OCEAN_ZONES[0];
}

export function getRarityLabel(rarity: FishRarity): string {
  if (rarity === 'legendary') return '珍稀深海';
  if (rarity === 'rare') return '稀有鱼种';
  return '常见海鱼';
}

const TWO_HANZI_RE = /^[\u4e00-\u9fff]{2}$/;

/** Curated kid-beloved 2-character Chinese words with exact pinyin & warm spoken clues */
const CURATED_KID_TWO_CHAR_WORDS: Array<[string, string, string]> = [
  ['大海', 'dà hǎi', '蓝蓝的、一望无边的大海'],
  ['浪花', 'làng huā', '海面上拍打出来的白色浪花'],
  ['阳光', 'yáng guāng', '照进海底亮晶晶的阳光'],
  ['白云', 'bái yún', '飘在蓝天上的软绵绵白云'],
  ['星星', 'xīng xing', '夜晚在天空中一闪一闪的星星'],
  ['月亮', 'yuè liang', '晚上弯弯的、亮亮的月亮'],
  ['太阳', 'tài yáng', '每天早上从东边升起的太阳'],
  ['彩虹', 'cǎi hóng', '大雨过后挂在天空的七色彩虹'],
  ['小河', 'xiǎo hé', '哗啦啦流向远方的小河'],
  ['森林', 'sēn lín', '长满高大绿树的森林'],
  ['花朵', 'huā duǒ', '春天绽放的漂亮花朵'],
  ['青蛙', 'qīng wā', '在荷叶上呱呱唱歌的小青蛙'],
  ['蝴蝶', 'hú dié', '在花丛里翩翩起舞的蝴蝶'],
  ['小鸟', 'xiǎo niǎo', '在树枝上叽叽喳喳的小鸟'],
  ['熊猫', 'xióng māo', '爱吃竹子的黑白国宝熊猫'],
  ['海豚', 'hǎi tún', '会跳出海面微笑的聪明海豚'],
  ['鲸鱼', 'jīng yú', '喷出高高水柱的大鲸鱼'],
  ['珊瑚', 'shān hú', '五颜六色的海底珊瑚'],
  ['贝壳', 'bèi ké', '沙滩上闪闪发光的小贝壳'],
  ['宝藏', 'bǎo zàng', '海盗地图里藏着的神秘宝藏'],
  ['轮船', 'lún chuán', '呜呜响着汽笛在海上航行的轮船'],
  ['飞机', 'fēi jī', '张开翅膀飞上蓝天的飞机'],
  ['火车', 'huǒ chē', '咔嚓咔嚓跑在铁轨上的火车'],
  ['苹果', 'píng guǒ', '又红又脆甜甜的苹果'],
  ['西瓜', 'xī guā', '夏天切开红彤彤的大西瓜'],
  ['雨滴', 'yǔ dī', '从天上滴答落下的小雨滴'],
  ['闪电', 'shǎn diàn', '打雷时在云层里亮起的闪电'],
  ['山峰', 'shān fēng', '高耸入云的大山峰'],
  ['草原', 'cǎo yuán', '一望无际绿油油的大草原'],
  ['朋友', 'péng you', '一起玩游戏的好朋友'],
  ['快乐', 'kuài lè', '每天开开心心、充满快乐'],
  ['故事', 'gù shi', '睡前爸爸妈妈讲的好听故事'],
  ['魔法', 'mó fǎ', '挥动魔杖变出惊喜的魔法'],
  ['冒险', 'mào xiǎn', '勇敢出发去探索世界的冒险'],
  ['晴天', 'qíng tiān', '万里无云的好晴天'],
  ['秋天', 'qiū tiān', '树叶变黄丰收的秋天'],
  ['冬天', 'dōng tiān', '飘着雪花的冷冷冬天'],
  ['春天', 'chūn tiān', '万物复苏百花开的春天'],
  ['夏天', 'xià tiān', '可以去海边玩水的夏天'],
  ['书包', 'shū bāo', '每天背着去上学的书包'],
  ['铅笔', 'qiān bǐ', '用来画画写字的小铅笔'],
  ['公园', 'gōng yuán', '周末散步放风筝的公园'],
  ['眼睛', 'yǎn jing', '用来看五彩世界的亮晶晶眼睛'],
  ['耳朵', 'ěr duo', '仔细听语音的小耳朵'],
];

/** Deterministic Mulberry32 PRNG */
function createSeededRng(seed: number): () => number {
  let a = (seed + 0x9e3779b9) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function resolveWordPinyin(word: string): string {
  const [c1, c2] = Array.from(word);
  const p1 = DAILY_CHAR_BY_CHAR.get(c1)?.pinyin ?? '';
  const p2 = DAILY_CHAR_BY_CHAR.get(c2)?.pinyin ?? '';
  if (p1 && p2) return `${p1} ${p2}`;
  return p1 || p2 || '';
}

/**
 * Builds a rich, deduplicated pool of exact 2-character Chinese words synced with the child's
 * 800-character learning progress (recognizing unlearned & Ebbinghaus review-due chars).
 */
export function buildTwoCharWordPool(progress: LearningProgress): TwoCharWordEntry[] {
  const recognizedSet = new Set(progress.recognizedChars);
  const todayKey = getTodayDateKey();
  const memoryMap = progress.charMemory ?? {};

  const isCharReviewDue = (ch: string): boolean => {
    const rec = memoryMap[ch];
    if (!rec) return false;
    return Boolean(rec.needsExtraReview) || (rec.stage < 4 && rec.nextDueDate <= todayKey);
  };

  const wordMap = new Map<string, TwoCharWordEntry>();

  const registerWord = (word: string, pinyin: string, clue: string) => {
    const trimmed = word.trim();
    if (!TWO_HANZI_RE.test(trimmed)) return;
    if (wordMap.has(trimmed)) return;
    const [c1, c2] = Array.from(trimmed) as [string, string];
    const hasUnlearned = !recognizedSet.has(c1) || !recognizedSet.has(c2);
    const hasReviewDue = isCharReviewDue(c1) || isCharReviewDue(c2);
    const finalPinyin = pinyin.trim() || resolveWordPinyin(trimmed);
    wordMap.set(trimmed, {
      word: trimmed,
      pinyin: finalPinyin,
      chars: [c1, c2],
      clue,
      hasUnlearned,
      hasReviewDue,
    });
  };

  // 1. Add curated kid-friendly 2-character words with exact natural pinyin & clues
  for (const [word, pinyin, clue] of CURATED_KID_TWO_CHAR_WORDS) {
    registerWord(word, pinyin, clue);
  }

  const WEAK_SUFFIX_CHARS = new Set(['了', '吗', '呢', '吧', '啊', '的', '地', '得', '着', '过', '么', '呀', '哇', '嘛']);

  // 2. Harvest exact 2-character concrete words from all 800 daily curriculum characters
  for (const item of DAILY_800_CHARACTERS) {
    if (!TWO_HANZI_RE.test(item.word)) continue;
    const chars = Array.from(item.word);
    if (WEAK_SUFFIX_CHARS.has(chars[1]) || WEAK_SUFFIX_CHARS.has(chars[0])) continue;
    const py = resolveWordPinyin(item.word);
    // Only include corpus words where both characters have valid pinyin in our 800-char index
    if (!py || py.split(/\s+/).length < 2) continue;
    registerWord(item.word, py, item.mnemonic || `常用词「${item.word}」`);
  }

  return Array.from(wordMap.values());
}

/**
 * Generates a complete deterministic underwater fishing session with:
 * - Distinct realistic marine species per target round (minimizing repeats across all 24 species)
 * - Strictly 2-character words with zero duplicate words on screen
 * - Optional priority for unlearned/due characters from the child's 800-character progress
 */
export function buildFishingSession(
  zoneId: OceanZoneId,
  progress: LearningProgress,
  seed: number,
  options?: { prioritizeUnknown?: boolean }
): FishingSession {
  const prioritizeUnknown = options?.prioritizeUnknown ?? true;
  const zone = getOceanZoneConfig(zoneId);
  const rng = createSeededRng(seed * 97 + zoneId.charCodeAt(0) * 31 + 17);

  const pool = buildTwoCharWordPool(progress);
  const dueOrUnlearned = seededShuffle(
    pool.filter((w) => w.hasReviewDue || w.hasUnlearned),
    rng
  );
  const knownRest = seededShuffle(
    pool.filter((w) => !w.hasReviewDue && !w.hasUnlearned),
    rng
  );

  const orderedWords = prioritizeUnknown
    ? [...dueOrUnlearned, ...knownRest]
    : seededShuffle(pool, rng);

  const targets = orderedWords.slice(0, zone.targetCount);

  // Order species so zone-native species appear often while ALL 24 realistic species rotate in!
  const zoneNativeSpecies = seededShuffle(
    FISH_SPECIES_CATALOG.filter((sp) => sp.zone === zoneId),
    rng
  );
  const otherSpecies = seededShuffle(
    FISH_SPECIES_CATALOG.filter((sp) => sp.zone !== zoneId),
    rng
  );
  // Interleave so even Reef mode lets kids occasionally discover rare/pelagic marvels,
  // and Deep mode showcases legendary giants + full reef biodiversity!
  const speciesDeck: FishSpecies[] = [];
  let iA = 0;
  let iB = 0;
  while (iA < zoneNativeSpecies.length || iB < otherSpecies.length) {
    if (iA < zoneNativeSpecies.length) speciesDeck.push(zoneNativeSpecies[iA++]);
    if (iA < zoneNativeSpecies.length) speciesDeck.push(zoneNativeSpecies[iA++]);
    if (iB < otherSpecies.length) speciesDeck.push(otherSpecies[iB++]);
  }

  const rounds: FishingRoundPlan[] = targets.map((targetWord, roundIdx) => {
    const targetSpecies = speciesDeck[roundIdx % speciesDeck.length];

    // Pick distinct distractor words (never equal to target, never sharing identical pronunciation)
    const distractorCandidates = seededShuffle(
      pool.filter(
        (w) => w.word !== targetWord.word && w.pinyin !== targetWord.pinyin
      ),
      rng
    );
    const distractors = distractorCandidates.slice(0, zone.concurrentFish - 1);

    // Pick distinct species for distractors so every fish currently on screen looks unmistakably unique!
    const otherRoundSpecies = seededShuffle(
      FISH_SPECIES_CATALOG.filter((sp) => sp.id !== targetSpecies.id),
      rng
    );

    const makeLength = (sp: FishSpecies) => {
      const [minCm, maxCm] = sp.lengthRangeCm;
      return Math.round(minCm + rng() * (maxCm - minCm));
    };

    const rawWave: SwimmingFishSlot[] = [
      {
        fishId: `r${roundIdx}-target-${targetSpecies.id}`,
        species: targetSpecies,
        word: targetWord.word,
        pinyin: targetWord.pinyin,
        chars: targetWord.chars,
        clue: targetWord.clue,
        isTarget: true,
        lengthCm: makeLength(targetSpecies),
      },
      ...distractors.map((dist, dIdx) => {
        const sp = otherRoundSpecies[dIdx % otherRoundSpecies.length];
        return {
          fishId: `r${roundIdx}-dist${dIdx}-${sp.id}`,
          species: sp,
          word: dist.word,
          pinyin: dist.pinyin,
          chars: dist.chars,
          clue: dist.clue,
          isTarget: false,
          lengthCm: makeLength(sp),
        };
      }),
    ];

    const waveFish = seededShuffle(rawWave, rng);

    const voicePrompts: [string, string, string] = [
      `请抓走「${targetWord.word}」这条鱼！${targetWord.word}！`,
      `听一听线索：${targetWord.clue}。请找到写着「${targetWord.word}」的鱼！`,
      `看金色光圈！游在光圈里的${targetSpecies.name}身上就是「${targetWord.word}」，快点它抓起来！`,
    ];

    return {
      roundIndex: roundIdx,
      targetWord,
      targetSpecies,
      waveFish,
      voicePrompts,
    };
  });

  return {
    id: `ocean-${zoneId}-${seed}`,
    zoneId,
    seed,
    prioritizeUnknown,
    rounds,
  };
}

export function createInitialFishingGameState(session: FishingSession): FishingGameState {
  return {
    session,
    roundIndex: 0,
    hintTier: 0,
    wrongAttemptsOnRound: 0,
    score: 0,
    streak: 0,
    maxStreak: 0,
    caughtHarvest: [],
    cleanChars: [],
    struggledChars: [],
    isVictory: false,
  };
}

export function escalateFishingHint(state: FishingGameState): FishingGameState {
  if (state.isVictory || state.hintTier >= 2) return state;
  return {
    ...state,
    hintTier: (state.hintTier + 1) as 1 | 2,
  };
}

export function evaluateFishCatch(
  state: FishingGameState,
  clickedFishId: string,
  todayKey = getTodayDateKey()
): FishingCatchOutcome {
  const round = state.session.rounds[state.roundIndex];
  if (!round || state.isVictory) {
    return {
      kind: 'wrong',
      nextState: state,
      feedbackBanner: '本趟出海已经满载而归啦！',
      speechText: '本趟出海已经满载而归啦！',
      clickedFishId,
      targetFishId: '',
    };
  }

  const targetFish = round.waveFish.find((f) => f.isTarget)!;
  const clickedFish = round.waveFish.find((f) => f.fishId === clickedFishId);

  if (!clickedFish) {
    return {
      kind: 'wrong',
      nextState: state,
      feedbackBanner: '再仔细瞄准游过来的小鱼吧！',
      speechText: round.voicePrompts[state.hintTier],
      clickedFishId,
      targetFishId: targetFish.fishId,
    };
  }

  // Wrong fish selected: gentle, encouraging feedback & automatic hint escalation after 2 misses
  if (!clickedFish.isTarget) {
    const nextWrong = state.wrongAttemptsOnRound + 1;
    const nextHint = (nextWrong >= 2 ? 2 : Math.max(state.hintTier, 1)) as 0 | 1 | 2;
    const nextStruggled = Array.from(
      new Set([...state.struggledChars, ...targetFish.chars])
    );

    const nextState: FishingGameState = {
      ...state,
      streak: 0,
      wrongAttemptsOnRound: nextWrong,
      hintTier: nextHint,
      struggledChars: nextStruggled,
    };

    return {
      kind: 'wrong',
      nextState,
      feedbackBanner: `这条${clickedFish.species.name}身上是「${clickedFish.word}」，再找找我们要抓的鱼哦！`,
      speechText: `哎呀，这条是「${clickedFish.word}」，不是我们要找的鱼。再听一次：${targetFish.word}！`,
      clickedFishId,
      targetFishId: targetFish.fishId,
    };
  }

  // Correct fish caught!
  const firstTryClean = state.wrongAttemptsOnRound === 0;
  const nextStreak = state.streak + 1;
  const nextMaxStreak = Math.max(state.maxStreak, nextStreak);
  const rarityBonus =
    targetFish.species.rarity === 'legendary'
      ? 50
      : targetFish.species.rarity === 'rare'
        ? 30
        : 20;
  const nextScore = state.score + 100 + rarityBonus + Math.min(nextStreak * 15, 75);

  const caughtRecord: CaughtFishRecord = {
    catchId: `${state.session.id}-catch-${state.roundIndex}`,
    roundNumber: state.roundIndex + 1,
    species: targetFish.species,
    word: targetFish.word,
    pinyin: targetFish.pinyin,
    lengthCm: targetFish.lengthCm,
    firstTryClean,
    caughtAt: todayKey,
  };

  const nextCleanChars = firstTryClean
    ? Array.from(new Set([...state.cleanChars, ...targetFish.chars]))
    : state.cleanChars;
  const nextHarvest = [...state.caughtHarvest, caughtRecord];
  const isLastRound = state.roundIndex + 1 >= state.session.rounds.length;

  const nextState: FishingGameState = {
    ...state,
    roundIndex: isLastRound ? state.roundIndex : state.roundIndex + 1,
    hintTier: 0,
    wrongAttemptsOnRound: 0,
    score: nextScore,
    streak: nextStreak,
    maxStreak: nextMaxStreak,
    caughtHarvest: nextHarvest,
    cleanChars: nextCleanChars,
    isVictory: isLastRound,
  };

  if (isLastRound) {
    return {
      kind: 'victory',
      nextState,
      caughtRecord,
      feedbackBanner: `太棒啦！抓到压轴「${targetFish.species.name}」·「${targetFish.word}」(${targetFish.lengthCm} cm)！`,
      speechText: `太棒啦！抓到了${targetFish.species.name}，${targetFish.word}！出海大丰收，快看看你收获的所有鱼吧！`,
      clickedFishId,
      targetFishId: targetFish.fishId,
    };
  }

  return {
    kind: 'caught',
    nextState,
    caughtRecord,
    feedbackBanner: `抓到啦！${targetFish.species.name}（${targetFish.lengthCm} cm）·「${targetFish.word}」${targetFish.pinyin}`,
    speechText: `答对了！你抓到了${targetFish.species.name}，${targetFish.word}！`,
    clickedFishId,
    targetFishId: targetFish.fishId,
  };
}

/**
 * Pure persistence helper merging a finished run's harvest into the child's lifelong 24-species fish book.
 */
export function mergeHarvestIntoFishBook(
  book: FishCollectionBook,
  harvest: readonly CaughtFishRecord[]
): { nextBook: FishCollectionBook; newlyUnlockedIds: string[] } {
  const nextBook: FishCollectionBook = { ...book };
  const newlyUnlockedIds: string[] = [];

  for (const item of harvest) {
    const spId = item.species.id;
    const prev = nextBook[spId];
    if (!prev) {
      newlyUnlockedIds.push(spId);
      nextBook[spId] = {
        speciesId: spId,
        catchCount: 1,
        bestLengthCm: item.lengthCm,
        firstCaughtAt: item.caughtAt,
        recentWords: [item.word],
      };
    } else {
      const mergedWords = [
        item.word,
        ...prev.recentWords.filter((w) => w !== item.word),
      ].slice(0, 6);
      nextBook[spId] = {
        ...prev,
        catchCount: prev.catchCount + 1,
        bestLengthCm: Math.max(prev.bestLengthCm, item.lengthCm),
        recentWords: mergedWords,
      };
    }
  }

  return { nextBook, newlyUnlockedIds };
}

export function loadFishCollectionBook(): FishCollectionBook {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(FISH_BOOK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as FishCollectionBook;
  } catch {
    return {};
  }
}

export function saveFishCollectionBook(book: FishCollectionBook): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FISH_BOOK_STORAGE_KEY, JSON.stringify(book));
  } catch {
    // Ignore quota errors gracefully
  }
}
