import type {
  CharacterItem,
  LearningProgress,
  RadicalItem,
  WordBuilderFamily,
} from '../types/literacy';
import {
  DAILY_800_CHARACTERS,
  DAILY_CHAR_BY_CHAR,
  getCharactersForRadical,
} from '../data/characters300';
import { RADICALS_80, RADICAL_BY_ID } from '../data/radicals80';
import { WORD_BUILDER_FAMILIES } from '../data/wordBuilderFamilies';
import { classifyCharacterGlobal, isGlobalCharKnownBucket } from './globalVocabEngine';
import { getTodayDateKey } from './literacyEngine';
import type { CraftToyThemeId } from './craftThemeEngine';

export type RadicalCraftType =
  | 'pull-strip'
  | 'radical-wheel'
  | 'stem-wheel'
  | 'flip-peek'
  | 'magnet-sticker';

export type EpsonMaterialId =
  | 'cardstock-250'
  | 'cardstock-180'
  | 'sticker-matte'
  | 'magnetic-sheet'
  | 'plain-80';

export interface EpsonMaterialProfile {
  id: EpsonMaterialId;
  shortName: string;
  fullName: string;
  weightLabel: string;
  /** Exact Epson L4266 driver & tray instructions */
  feedTray: string;
  driverPaperType: string;
  printQuality: string;
  duplexAdvice: string;
  dryTip: string;
  recommendedFor: string;
  accentHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

/**
 * Hardware-specific paper & sheet profiles tuned for Epson EcoTank L4266 (A4 color inkjet):
 * - Rear feed tray handles 64g-300g cardstock, matte sticker paper, and 0.3mm inkjet magnetic sheets.
 * - Auto-duplex is ONLY safe for 64g-105g plain paper; thick sheets must use single-sided rear feed.
 */
export const EPSON_L4266_MATERIALS: Record<EpsonMaterialId, EpsonMaterialProfile> = {
  'cardstock-250': {
    id: 'cardstock-250',
    shortName: '250g 哑光白卡纸',
    fullName: '250g A4 哑光白卡纸（厚实挺括）',
    weightLabel: '230g–260g',
    feedTray: '后进纸托盘（每次放 3–5 张，对齐挡板）',
    driverPaperType: 'Epson 粗面纸（Matte）/ 重磅纸',
    printQuality: '高（色彩饱满、不洇墨）',
    duplexAdvice: '仅单面打印（切勿开自动双面，防卡纸）',
    dryTip: '打印完静置 1 分钟再裁剪，边缘更干爽',
    recommendedFor: '偏旁抽拉卡底卡、偏旁转盘上下层、换偏旁转盘',
    accentHex: '#0F766E',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-300',
    textClass: 'text-teal-900',
  },
  'cardstock-180': {
    id: 'cardstock-180',
    shortName: '180g 哑光轻卡纸',
    fullName: '180g A4 哑光彩喷轻卡纸（顺滑耐折）',
    weightLabel: '160g–200g',
    feedTray: '后进纸托盘（每次放 5–10 张）',
    driverPaperType: 'Epson 粗面纸（Matte）',
    printQuality: '标准或高',
    duplexAdvice: '单面打印（对折不裂边，抽拉最顺滑）',
    dryTip: '折痕处可用尺子压线后再对折',
    recommendedFor: '抽拉卡活动纸条、偏旁翻翻洞洞猜字卡',
    accentHex: '#D97706',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-900',
  },
  'sticker-matte': {
    id: 'sticker-matte',
    shortName: 'A4 哑光不干胶贴纸',
    fullName: 'A4 喷墨哑光不干胶贴纸（可撕贴）',
    weightLabel: '背胶贴纸',
    feedTray: '后进纸托盘（每次仅放 1–3 张，打印面朝上）',
    driverPaperType: '普通纸或 Epson 粗面纸',
    printQuality: '高（防止涂抹）',
    duplexAdvice: '仅单面打印（禁止双面）',
    dryTip: '打完静置 30 秒再沿虚线剪开，可贴绘本/积木/打卡墙',
    recommendedFor: '偏旁与部件拼字贴纸、转盘趣味装饰贴',
    accentHex: '#C2410C',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-900',
  },
  'magnetic-sheet': {
    id: 'magnetic-sheet',
    shortName: 'A4 喷墨软磁片',
    fullName: 'A4 喷墨可打印软磁片（0.3mm 吸冰箱/白板）',
    weightLabel: '0.3mm 软磁',
    feedTray: '后进纸托盘（每次务必只放 1 张！白色涂层朝上）',
    driverPaperType: 'Epson 粗面纸 / 高质量照片纸',
    printQuality: '高（慢速出墨更清晰）',
    duplexAdvice: '仅单面打印（严禁双面或卷曲进纸）',
    dryTip: '打完静置 2 分钟彻底干透后用普通剪刀裁剪，直接吸在冰箱上拼字',
    recommendedFor: '冰箱磁贴偏旁拼字块（可反复吸附组合）',
    accentHex: '#1D4ED8',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-300',
    textClass: 'text-blue-900',
  },
  'plain-80': {
    id: 'plain-80',
    shortName: '80g–100g 普通A4纸',
    fullName: '80g–100g 普通 A4 打印纸（可配塑封膜过塑）',
    weightLabel: '80g–100g',
    feedTray: '后进纸托盘（常规装纸）',
    driverPaperType: '普通纸',
    printQuality: '标准',
    duplexAdvice: '支持自动双面；如需耐玩建议打完过 80mic 塑封膜再剪',
    dryTip: '过塑后防水撕不烂，用白板笔还能反复描红',
    recommendedFor: '低成本试打、过塑硬卡底纸、配套打卡练习页',
    accentHex: '#475569',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-300',
    textClass: 'text-slate-800',
  },
};

export const EPSON_MATERIAL_ORDER: EpsonMaterialId[] = [
  'cardstock-250',
  'cardstock-180',
  'sticker-matte',
  'magnetic-sheet',
  'plain-80',
];

export type CraftComponentRole = 'part-a' | 'part-b' | 'combined' | 'refill-strips';

export function canCombineCraftOnSinglePage(craftType: RadicalCraftType): boolean {
  return craftType === 'pull-strip';
}

export interface CraftComponentSpec {
  role: CraftComponentRole;
  /** Short badge code e.g. '组件 ①' */
  code: string;
  /** Human-readable physical part name */
  name: string;
  /** Short role description */
  description: string;
  /** Exact millimeter dimension & fit callout */
  dimensionSpec: string;
  /** Default Epson L4266 paper material for this specific physical component */
  defaultMaterial: EpsonMaterialId;
  recommendedMaterials: EpsonMaterialId[];
  /** Cutting / assembly instruction specific to this component */
  cutTip: string;
}

export interface CraftTypeMeta {
  id: RadicalCraftType;
  title: string;
  shortTitle: string;
  subtitle: string;
  hardwareTip: string;
  defaultMaterial: EpsonMaterialId;
  recommendedMaterials: EpsonMaterialId[];
  /** Every physical toy is decomposed into distinct, dimension-matched printable components */
  components: [CraftComponentSpec, CraftComponentSpec];
}

export const RADICAL_CRAFT_META: Record<RadicalCraftType, CraftTypeMeta> = {
  'pull-strip': {
    id: 'pull-strip',
    title: '偏旁识字抽拉卡',
    shortTitle: '偏旁抽拉卡',
    subtitle: '「图解有洞底卡」+「极简拼字长条」默认同页 1 张 A4 1:1 合打省纸，也可按需拆 2 页印不同纸材',
    hardwareTip: '142×114mm 底卡 + 176×36mm 长条可同页 1 张 A4 实寸合打（单洞 25×36mm，格距 26mm 绝不串格）',
    defaultMaterial: 'cardstock-250',
    recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
    components: [
      {
        role: 'part-a',
        code: '组件 ①',
        name: '有洞偏旁底卡',
        description: '左侧印偏旁象形来历水彩图，右侧固定偏旁紧贴紧凑镂空拼字窗与穿条切缝',
        dimensionSpec: '底卡 142×114mm · 紧凑拼字洞 25×36mm · 穿缝高 40mm',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '沿外虚线剪下底卡，再用美工刀挖空右侧 25×36mm 红色方洞并划开左右穿条红线',
      },
      {
        role: 'part-b',
        code: '组件 ②',
        name: '可拖动拼字部件长条',
        description: '每格极简排布「拼音 + 大号楷体部件 + 常用组词」，无花哨干扰，拉动顺滑挺括',
        dimensionSpec: '长条 176×36mm · 每格 26mm（每拉 1 格严格只显 1 字）',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '沿虚线剪成长条，从底卡背面穿入切缝即可顺滑抽拉拼字',
      },
    ],
  },
  'radical-wheel': {
    id: 'radical-wheel',
    title: '偏旁识字转盘',
    shortTitle: '偏旁转盘',
    subtitle: '拆成「上层图解有洞罩盘」+「下层双词花瓣底盘」，转动一格紧贴拼出新字与双组词',
    hardwareTip: '两盘分开满版 1:1 打印（外径 182mm），中心 ⊕ 对齐穿两脚钉，洞口聚焦清晰楷体部件',
    defaultMaterial: 'cardstock-250',
    recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
    components: [
      {
        role: 'part-a',
        code: '组件 ①',
        name: '上层有洞固定罩盘',
        description: '印有偏旁水彩意象、朱红固定偏旁与 1 个精准镂空楷体单字窗',
        dimensionSpec: '罩盘直径 136mm · 洞心距 R=44mm · 拼字窗 24×34mm',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '沿圆周虚线剪下，挖空红色虚线单字窗，中心 ⊕ 扎孔',
      },
      {
        role: 'part-b',
        code: '组件 ②',
        name: '下层花瓣旋转底盘',
        description: '内圈 6 格清晰排布「拼音 + 楷体部件」，外圈柔和花瓣印双注音组词',
        dimensionSpec: '底盘直径 182mm · 轨距 R=44mm · 60°/格（与上洞严丝合缝）',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '沿花瓣外廓剪下，中心 ⊕ 与上层罩盘对齐并用一枚 8mm 铜两脚钉固定',
      },
    ],
  },
  'stem-wheel': {
    id: 'stem-wheel',
    title: '换偏旁识字转盘',
    shortTitle: '换偏旁转盘',
    subtitle: '拆成「上层母字有洞罩盘」+「下层偏旁花瓣底盘」，转动左窗换偏旁快速串记形声字家族',
    hardwareTip: '母字（如 工/青/包）固定在右，旋转下盘在左窗切换朱红偏旁，对比形声字表义规律',
    defaultMaterial: 'cardstock-250',
    recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
    components: [
      {
        role: 'part-a',
        code: '组件 ①',
        name: '上层母字有洞罩盘',
        description: '印有固定声旁母字 + 左侧朱红偏旁镂空拼字窗',
        dimensionSpec: '罩盘直径 136mm · 左洞心距 R=44mm · 偏旁窗 24×34mm',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '沿圆周剪下，挖空左侧红色虚线偏旁洞口，中心 ⊕ 扎孔',
      },
      {
        role: 'part-b',
        code: '组件 ②',
        name: '下层偏旁花瓣底盘',
        description: '内圈 6 格印有朱红偏旁与拼音，外圈花瓣标双注音组词',
        dimensionSpec: '底盘直径 182mm · 偏旁轨距 R=44mm · 60°/格',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '沿花瓣剪下，中心 ⊕ 与组件①叠合穿一枚两脚钉即可旋转换偏旁',
      },
    ],
  },
  'flip-peek': {
    id: 'flip-peek',
    title: '偏旁翻翻洞洞猜字板',
    shortTitle: '翻翻猜字板',
    subtitle: '拆成「上层猜字线索翻门」+「下层楷体揭晓底板」，看偏旁线索先猜字再翻门核对',
    hardwareTip: '上层 180g 轻卡印偏旁拼字算式与字义线索，下层 250g 厚卡印大楷体答案与组词，1:1 坐标对齐',
    defaultMaterial: 'cardstock-180',
    recommendedMaterials: ['cardstock-180', 'cardstock-250', 'plain-80'],
    components: [
      {
        role: 'part-a',
        code: '组件 ①',
        name: '上层线索翻门盖板',
        description: '印有朱红偏旁 + 部件拼字算式与字义小线索，剪开三边成可掀小门',
        dimensionSpec: '整板 180×226mm · 6 扇翻门各 86×68mm + 顶部 14mm 贴合条',
        defaultMaterial: 'cardstock-180',
        recommendedMaterials: ['cardstock-180', 'plain-80', 'cardstock-250'],
        cutTip: '沿每格三边红虚线剪开小门、左边压折痕，再将顶部贴合条粘在组件②上',
      },
      {
        role: 'part-b',
        code: '组件 ②',
        name: '下层楷体答案底板',
        description: '与上层 6 扇翻门严格坐标对齐，掀开小门呈现大号楷体汉字、注音、双组词与口诀',
        dimensionSpec: '整板 180×226mm · 6 格答案区各 86×68mm（1:1 对齐）',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '沿外边框裁齐，将组件①顶部白色粘合区涂胶贴紧即可完成翻翻书',
      },
    ],
  },
  'magnet-sticker': {
    id: 'magnet-sticker',
    title: '冰箱磁贴 / 不干胶拼字套装',
    shortTitle: '磁贴与拼字板',
    subtitle: '拆成「蒙氏拼字底板」+「朱红偏旁与墨色部件磁贴字块」，放进凹槽动手组合新字',
    hardwareTip: '底板用 250g 白卡摆桌面或贴冰箱，软磁/贴纸字块色码清晰（偏旁朱红、部件墨黑）专注识字',
    defaultMaterial: 'magnetic-sheet',
    recommendedMaterials: ['magnetic-sheet', 'sticker-matte', 'cardstock-250'],
    components: [
      {
        role: 'part-a',
        code: '组件 ①',
        name: '蒙氏拼字任务底板',
        description: '带 [朱红偏旁槽] + [墨色部件槽] = [拼字展示区] 凹槽与 6 组亲子听写打卡栏',
        dimensionSpec: '整板 182×228mm · 拼字凹槽 44×44mm',
        defaultMaterial: 'cardstock-250',
        recommendedMaterials: ['cardstock-250', 'cardstock-180', 'plain-80'],
        cutTip: '单页完整打印，可过塑后用白板笔打勾打卡',
      },
      {
        role: 'part-b',
        code: '组件 ②',
        name: '可移动磁贴/贴纸字块',
        description: '朱红偏旁块 × 4 + 墨色楷体部件块 × 8 + 贴纸奖励星',
        dimensionSpec: '每块字卡 40×40mm（精准放进组件① 44mm 凹槽）',
        defaultMaterial: 'magnetic-sheet',
        recommendedMaterials: ['magnetic-sheet', 'sticker-matte', 'cardstock-250'],
        cutTip: 'A4 软磁片每次只放 1 张打印，晾干 2 分钟后沿虚线剪下即可吸冰箱拼字',
      },
    ],
  },
};

export const RADICAL_CRAFT_ORDER: RadicalCraftType[] = [
  'pull-strip',
  'radical-wheel',
  'stem-wheel',
  'flip-peek',
  'magnet-sticker',
];

export type RadicalStructureLayout = 'left-right' | 'enclosure' | 'top-bottom';

export type RadicalCardMotif =
  | 'sun'
  | 'door'
  | 'tree-stump'
  | 'crescent-moon'
  | 'water-drop'
  | 'cloud'
  | 'flower'
  | 'flame'
  | 'mountain'
  | 'heart'
  | 'speech'
  | 'badge';

const ENCLOSURE_SYMBOLS = new Set(['门', '广', '尸', '辶', '囗', '厂', '疒', '廴', '勹', '匚']);
const TOP_BOTTOM_SYMBOLS = new Set(['艹', '宀', '雨', '竹', '⺮', '穴', '亠', '人', '八', '大', '小', '山', '心', '灬', '皿']);

export function getRadicalCraftStructure(radical: RadicalItem): RadicalStructureLayout {
  if (ENCLOSURE_SYMBOLS.has(radical.symbol)) return 'enclosure';
  if (TOP_BOTTOM_SYMBOLS.has(radical.symbol)) return 'top-bottom';
  return 'left-right';
}

export function getRadicalCardMotif(radical: RadicalItem): RadicalCardMotif {
  const s = radical.symbol;
  if (s === '日') return 'sun';
  if (s === '门' || s === '户' || s === '广') return 'door';
  if (s === '木' || s === '禾' || s === '竹') return 'tree-stump';
  if (s === '月') return 'crescent-moon';
  if (s === '氵' || s === '水' || s === '冫') return 'water-drop';
  if (s === '雨' || s === '风') return 'cloud';
  if (s === '艹' || s === '花' || s === '米') return 'flower';
  if (s === '火' || s === '灬') return 'flame';
  if (s === '山' || s === '石' || s === '土') return 'mountain';
  if (s === '心' || s === '忄') return 'heart';
  if (s === '口' || s === '讠' || s === '言') return 'speech';
  return 'badge';
}

export interface CraftComboEntry {
  char: string;
  pinyin: string;
  /** The partner component placed on the sliding strip or rotary disc */
  partner: string;
  /** The fixed radical symbol */
  radicalSymbol: string;
  /** 2 kid-friendly everyday words for the rotary wheel outer petals */
  words: [string, string];
  wordPinyins: [string, string];
  mnemonic: string;
  isKnown: boolean;
}

interface CuratedEntrySeed {
  char: string;
  pinyin: string;
  partner: string;
  words: [string, string];
  wordPinyins: [string, string];
  mnemonic: string;
}

/**
 * Hand-crafted accurate decompositions + dual everyday words matching the user's reference photos
 * (日字框, 门字框, 木字旁, 月字旁, 三点水, etc.) so every sliding strip & wheel aligns perfectly.
 */
const CURATED_RADICAL_COMBOS: Record<string, CuratedEntrySeed[]> = {
  日: [
    { char: '明', pinyin: 'míng', partner: '月', words: ['明天', '明亮'], wordPinyins: ['míng tiān', 'míng liàng'], mnemonic: '太阳和月亮在一起，天空真明亮' },
    { char: '晴', pinyin: 'qíng', partner: '青', words: ['晴天', '晴朗'], wordPinyins: ['qíng tiān', 'qíng lǎng'], mnemonic: '太阳照在青青草地上，是个大晴天' },
    { char: '暗', pinyin: 'àn', partner: '音', words: ['黑暗', '暗处'], wordPinyins: ['hēi àn', 'àn chù'], mnemonic: '太阳落山只听见声音，天变暗了' },
    { char: '时', pinyin: 'shí', partner: '寸', words: ['时间', '小时'], wordPinyins: ['shí jiān', 'xiǎo shí'], mnemonic: '一寸光阴一寸金，珍惜好时间' },
    { char: '晚', pinyin: 'wǎn', partner: '免', words: ['晚上', '晚安'], wordPinyins: ['wǎn shang', 'wǎn ān'], mnemonic: '太阳公公要下班休息，就是晚上' },
    { char: '晒', pinyin: 'shài', partner: '西', words: ['晒太阳', '晾晒'], wordPinyins: ['shài tài yáng', 'liàng shài'], mnemonic: '太阳照到西边，暖暖晒太阳' },
  ],
  门: [
    { char: '闯', pinyin: 'chuǎng', partner: '马', words: ['闯关', '闯进'], wordPinyins: ['chuǎng guān', 'chuǎng jìn'], mnemonic: '马字进门往里闯，勇敢去闯关' },
    { char: '闪', pinyin: 'shǎn', partner: '人', words: ['闪亮', '闪电'], wordPinyins: ['shǎn liàng', 'shǎn diàn'], mnemonic: '人影在门里一闪而过' },
    { char: '问', pinyin: 'wèn', partner: '口', words: ['问题', '请问'], wordPinyins: ['wèn tí', 'qǐng wèn'], mnemonic: '门里张口问一问，礼貌说请问' },
    { char: '闻', pinyin: 'wén', partner: '耳', words: ['新闻', '闻花'], wordPinyins: ['xīn wén', 'wén huā'], mnemonic: '耳朵贴在门边听新闻' },
    { char: '闷', pinyin: 'mèn', partner: '心', words: ['闷热', '纳闷'], wordPinyins: ['mēn rè', 'nà mèn'], mnemonic: '心被关在门里面，感觉有点闷' },
    { char: '闭', pinyin: 'bì', partner: '才', words: ['闭眼', '关闭'], wordPinyins: ['bì yǎn', 'guān bì'], mnemonic: '把门轻轻关上，闭眼甜甜睡' },
  ],
  木: [
    { char: '林', pinyin: 'lín', partner: '木', words: ['树林', '森林'], wordPinyins: ['shù lín', 'sēn lín'], mnemonic: '两棵大树手拉手，变成小树林' },
    { char: '枝', pinyin: 'zhī', partner: '支', words: ['树枝', '花枝'], wordPinyins: ['shù zhī', 'huā zhī'], mnemonic: '木头伸出小支架，就是小树枝' },
    { char: '枫', pinyin: 'fēng', partner: '风', words: ['枫叶', '枫树'], wordPinyins: ['fēng yè', 'fēng shù'], mnemonic: '秋风一吹，红红枫叶飘下来' },
    { char: '棵', pinyin: 'kē', partner: '果', words: ['一棵树', '几棵'], wordPinyins: ['yī kē shù', 'jǐ kē'], mnemonic: '结满果子的一棵树' },
    { char: '桥', pinyin: 'qiáo', partner: '乔', words: ['小桥', '木桥'], wordPinyins: ['xiǎo qiáo', 'mù qiáo'], mnemonic: '大木头架在小河上，变成小木桥' },
    { char: '桃', pinyin: 'táo', partner: '兆', words: ['桃子', '桃花'], wordPinyins: ['táo zi', 'táo huā'], mnemonic: '桃树开花结甜甜的大桃子' },
  ],
  月: [
    { char: '肚', pinyin: 'dù', partner: '土', words: ['肚子', '肚皮'], wordPinyins: ['dù zi', 'dù pí'], mnemonic: '月字旁代表身体，拍拍圆圆小肚子' },
    { char: '肤', pinyin: 'fū', partner: '夫', words: ['皮肤', '肌肤'], wordPinyins: ['pí fū', 'jī fū'], mnemonic: '月字旁与身体有关，白白嫩嫩好皮肤' },
    { char: '胆', pinyin: 'dǎn', partner: '旦', words: ['大胆', '胆量'], wordPinyins: ['dà dǎn', 'dǎn liàng'], mnemonic: '月亮升起像太阳旦，宝宝真大胆' },
    { char: '脸', pinyin: 'liǎn', partner: '佥', words: ['笑脸', '洗脸'], wordPinyins: ['xiào liǎn', 'xǐ liǎn'], mnemonic: '每天起床洗洗小笑脸' },
    { char: '胖', pinyin: 'pàng', partner: '半', words: ['胖乎乎', '小胖'], wordPinyins: ['pàng hū hū', 'xiǎo pàng'], mnemonic: '身体圆圆胖乎乎真可爱' },
    { char: '脚', pinyin: 'jiǎo', partner: '却', words: ['小脚', '脚印'], wordPinyins: ['xiǎo jiǎo', 'jiǎo yìn'], mnemonic: '迈开小脚踩出快乐小脚印' },
  ],
  氵: [
    { char: '汗', pinyin: 'hàn', partner: '干', words: ['汗水', '汗珠'], wordPinyins: ['hàn shuǐ', 'hàn zhū'], mnemonic: '跑步出汗珠，擦干小汗水' },
    { char: '浪', pinyin: 'làng', partner: '良', words: ['浪花', '海浪'], wordPinyins: ['làng huā', 'hǎi làng'], mnemonic: '大海卷起白白的浪花' },
    { char: '湖', pinyin: 'hú', partner: '胡', words: ['湖泊', '西湖'], wordPinyins: ['hú pō', 'xī hú'], mnemonic: '像镜子一样平静的西湖水' },
    { char: '海', pinyin: 'hǎi', partner: '每', words: ['海洋', '海水'], wordPinyins: ['hǎi yáng', 'hǎi shuǐ'], mnemonic: '每天都有浪花的蓝色大海' },
    { char: '河', pinyin: 'hé', partner: '可', words: ['小河', '河沟'], wordPinyins: ['xiǎo hé', 'hé gōu'], mnemonic: '哗啦啦流淌的弯弯小河水' },
    { char: '江', pinyin: 'jiāng', partner: '工', words: ['江水', '长江'], wordPinyins: ['jiāng shuǐ', 'cháng jiāng'], mnemonic: '宽宽的江水奔流向前' },
    { char: '清', pinyin: 'qīng', partner: '青', words: ['清水', '清凉'], wordPinyins: ['qīng shuǐ', 'qīng liáng'], mnemonic: '水清得能看见小鱼游' },
  ],
  口: [
    { char: '吃', pinyin: 'chī', partner: '乞', words: ['吃饭', '好吃'], wordPinyins: ['chī fàn', 'hǎo chī'], mnemonic: '张开小嘴巴大口吃饭' },
    { char: '叫', pinyin: 'jiào', partner: '丩', words: ['大叫', '叫声'], wordPinyins: ['dà jiào', 'jiào shēng'], mnemonic: '小动物张口发出叫声' },
    { char: '吹', pinyin: 'chuī', partner: '欠', words: ['吹风', '吹泡泡'], wordPinyins: ['chuī fēng', 'chuī pào pao'], mnemonic: '嘟起小嘴巴吹出大泡泡' },
    { char: '唱', pinyin: 'chàng', partner: '昌', words: ['唱歌', '欢唱'], wordPinyins: ['chàng gē', 'huān chàng'], mnemonic: '张口快乐唱歌谣' },
    { char: '听', pinyin: 'tīng', partner: '斤', words: ['听话', '听故事'], wordPinyins: ['tīng huà', 'tīng gù shi'], mnemonic: '竖起耳朵认真听故事' },
    { char: '吗', pinyin: 'ma', partner: '马', words: ['好吗', '对吗'], wordPinyins: ['hǎo ma', 'duì ma'], mnemonic: '口加马变成问话小尾巴吗' },
  ],
  讠: [
    { char: '请', pinyin: 'qǐng', partner: '青', words: ['请问', '请坐'], wordPinyins: ['qǐng wèn', 'qǐng zuò'], mnemonic: '说话带礼貌，开口先说请' },
    { char: '说', pinyin: 'shuō', partner: '兑', words: ['说话', '故事'], wordPinyins: ['shuō huà', 'gù shi'], mnemonic: '言字旁与说话有关，大声说出来' },
    { char: '话', pinyin: 'huà', partner: '舌', words: ['说话', '童话'], wordPinyins: ['shuō huà', 'tóng huà'], mnemonic: '动动小舌头讲好听的童话' },
    { char: '读', pinyin: 'dú', partner: '卖', words: ['读书', '朗读'], wordPinyins: ['dú shū', 'lǎng dú'], mnemonic: '开口大声读绘本' },
    { char: '认', pinyin: 'rèn', partner: '人', words: ['认识', '认真'], wordPinyins: ['rèn shi', 'rèn zhēn'], mnemonic: '认真听讲认识新汉字' },
    { char: '讲', pinyin: 'jiǎng', partner: '井', words: ['讲故事', '讲话'], wordPinyins: ['jiǎng gù shi', 'jiǎng huà'], mnemonic: '爸爸妈妈睡前讲故事' },
  ],
  扌: [
    { char: '打', pinyin: 'dǎ', partner: '丁', words: ['打球', '打开'], wordPinyins: ['dǎ qiú', 'dǎ kāi'], mnemonic: '伸出小手拍打皮球' },
    { char: '拍', pinyin: 'pāi', partner: '白', words: ['拍手', '拍球'], wordPinyins: ['pāi shǒu', 'pāi qiú'], mnemonic: '开心得拍拍小手掌' },
    { char: '抱', pinyin: 'bào', partner: '包', words: ['抱抱', '拥抱'], wordPinyins: ['bào bao', 'yōng bào'], mnemonic: '张开双手把宝宝抱在怀里' },
    { char: '拉', pinyin: 'lā', partner: '立', words: ['拉手', '抽拉'], wordPinyins: ['lā shǒu', 'chōu lā'], mnemonic: '伸出小手拉一拉抽拉卡' },
    { char: '抓', pinyin: 'zhuā', partner: '爪', words: ['抓住', '抓紧'], wordPinyins: ['zhuā zhù', 'zhuā jǐn'], mnemonic: '小手像小爪子一样紧紧抓住' },
    { char: '找', pinyin: 'zhǎo', partner: '戈', words: ['寻找', '找到'], wordPinyins: ['xún zhǎo', 'zhǎo dào'], mnemonic: '动手翻一翻找到宝藏' },
  ],
  亻: [
    { char: '他', pinyin: 'tā', partner: '也', words: ['他们', '他人'], wordPinyins: ['tā men', 'tā rén'], mnemonic: '单人旁加也，指代男生的他' },
    { char: '你', pinyin: 'nǐ', partner: '尔', words: ['你好', '你们'], wordPinyins: ['nǐ hǎo', 'nǐ men'], mnemonic: '见到朋友微笑说你好' },
    { char: '们', pinyin: 'men', partner: '门', words: ['我们', '人们'], wordPinyins: ['wǒ men', 'rén men'], mnemonic: '很多好朋友在一起叫我们' },
    { char: '休', pinyin: 'xiū', partner: '木', words: ['休息', '午休'], wordPinyins: ['xiū xi', 'wǔ xiū'], mnemonic: '人靠在大树旁歇一歇就是休' },
    { char: '住', pinyin: 'zhù', partner: '主', words: ['居住', '住家'], wordPinyins: ['jū zhù', 'zhù jiā'], mnemonic: '人在自己家里稳稳住下来' },
    { char: '伴', pinyin: 'bàn', partner: '半', words: ['伙伴', '陪伴'], wordPinyins: ['huǒ bàn', 'péi bàn'], mnemonic: '好伙伴天天手拉手陪伴' },
  ],
  艹: [
    { char: '花', pinyin: 'huā', partner: '化', words: ['花朵', '开花'], wordPinyins: ['huā duǒ', 'kāi huā'], mnemonic: '草字头下变出五彩小花朵' },
    { char: '草', pinyin: 'cǎo', partner: '早', words: ['小草', '青草'], wordPinyins: ['xiǎo cǎo', 'qīng cǎo'], mnemonic: '清晨早早钻出泥土的小青草' },
    { char: '苗', pinyin: 'miáo', partner: '田', words: ['禾苗', '树苗'], wordPinyins: ['hé miáo', 'shù miáo'], mnemonic: '田里长出绿油油的小禾苗' },
    { char: '芽', pinyin: 'yá', partner: '牙', words: ['发芽', '嫩芽'], wordPinyins: ['fā yá', 'nèn yá'], mnemonic: '春天小草像长小牙一样发芽' },
    { char: '莲', pinyin: 'lián', partner: '连', words: ['莲花', '莲叶'], wordPinyins: ['lián huā', 'lián yè'], mnemonic: '池塘里一片片相连的莲叶' },
    { char: '苹', pinyin: 'píng', partner: '平', words: ['苹果', '红苹果'], wordPinyins: ['píng guǒ', 'hóng píng guǒ'], mnemonic: '咬一口又脆又甜的红苹果' },
  ],
};

function extractPartnerFromFormula(formula: string, radicalSymbol: string, char: string): string {
  const cleaned = formula.split('=')[0]?.trim() ?? '';
  if (cleaned.includes('+')) {
    const parts = cleaned
      .split('+')
      .map((p) => p.trim())
      .filter(Boolean);
    // Find the single CJK component that is NOT the radical symbol
    for (const part of parts) {
      const cjk = Array.from(part).find((ch) => /[\u4e00-\u9fff\u2e80-\u2eff]/.test(ch));
      if (cjk && cjk !== radicalSymbol) return cjk;
    }
    if (parts.length >= 2) {
      const secondCjk = Array.from(parts[1]).find((ch) => /[\u4e00-\u9fff\u2e80-\u2eff]/.test(ch));
      if (secondCjk) return secondCjk;
    }
  }
  return char;
}

function makeFallbackWords(item: CharacterItem): [string, string] {
  const primary = item.word && item.word.length >= 2 ? item.word : `${item.char}字`;
  const secondary =
    primary.startsWith(item.char) ? `小${item.char}` : `${item.char}字`;
  return [primary, secondary === primary ? `${item.char}组词` : secondary];
}

/**
 * Builds 5-6 high-clarity [radical + partner = char] combinations for ANY of the 80 radicals,
 * synced with the global known/unknown state (`prioritizeUnknown` puts unlearned chars first).
 */
export function buildRadicalCraftEntries(
  radical: RadicalItem,
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  options: {
    maxCount?: number;
    prioritizeUnknown?: boolean;
    selectedChars?: string[];
    todayKey?: string;
  } = {}
): CraftComboEntry[] {
  const maxCount = options.maxCount ?? 6;
  const prioritizeUnknown = options.prioritizeUnknown ?? true;
  const todayKey = options.todayKey ?? getTodayDateKey();

  const isCharKnown = (ch: string): boolean => {
    const { bucket } = classifyCharacterGlobal(ch, progress, todayKey);
    return isGlobalCharKnownBucket(bucket);
  };

  const entries: CraftComboEntry[] = [];
  const seen = new Set<string>();

  // 1. Curated high-precision entries first (exact photo-matched decompositions & dual words)
  const curated = CURATED_RADICAL_COMBOS[radical.symbol] ?? [];
  for (const seed of curated) {
    if (seen.has(seed.char)) continue;
    seen.add(seed.char);
    entries.push({
      char: seed.char,
      pinyin: seed.pinyin,
      partner: seed.partner,
      radicalSymbol: radical.symbol,
      words: seed.words,
      wordPinyins: seed.wordPinyins,
      mnemonic: seed.mnemonic,
      isKnown: isCharKnown(seed.char),
    });
  }

  // 2. Supplement from DAILY_800_CHARACTERS + radical examples
  const catalogRows = getCharactersForRadical(radical.id);
  for (const item of catalogRows) {
    if (seen.has(item.char)) continue;
    const partner = extractPartnerFromFormula(item.formula, radical.symbol, item.char);
    // Avoid degenerate self-partner when we already have clean decomposed items
    if (partner === item.char && entries.length >= 4) continue;
    seen.add(item.char);
    const words = makeFallbackWords(item);
    entries.push({
      char: item.char,
      pinyin: item.pinyin,
      partner,
      radicalSymbol: radical.symbol,
      words,
      wordPinyins: [item.pinyin, item.pinyin],
      mnemonic: item.mnemonic,
      isKnown: isCharKnown(item.char),
    });
  }

  // If parent explicitly selected specific characters for this craft, honor their exact pick order first
  if (options.selectedChars && options.selectedChars.length > 0) {
    const byChar = new Map(entries.map((e) => [e.char, e]));
    const picked: CraftComboEntry[] = [];
    for (const ch of options.selectedChars) {
      const hit = byChar.get(ch);
      if (hit && !picked.some((p) => p.char === hit.char)) {
        picked.push(hit);
      }
    }
    if (picked.length > 0) {
      return picked.slice(0, maxCount);
    }
  }

  if (prioritizeUnknown) {
    const unknown = entries.filter((e) => !e.isKnown);
    const known = entries.filter((e) => e.isKnown);
    return [...unknown, ...known].slice(0, maxCount);
  }

  return entries.slice(0, maxCount);
}

export interface PullStripRefillRow {
  stripIndex: number;
  radical: RadicalItem;
  stripTitle: string;
  entries: CraftComboEntry[];
}

/**
 * Packs up to `maxStrips` (default 4) distinct 176×36mm pull-strips onto ONE A4 refill sheet!
 * 1) First chunks ALL available characters of the active radical into 6-char strips (so big
 *    radicals like 氵/木/口/扌 automatically yield 2–3 replacement strips for the SAME base card).
 * 2) If fewer than `maxStrips` strips were produced and `fillWithRelatedRadicals` is true,
 *    tops up the remaining A4 slots with high-frequency radicals that still have unlearned chars,
 *    ensuring zero wasted cardstock on the A4 sheet.
 */
export function buildPullStripRefillStrips(
  primaryRadical: RadicalItem,
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  options: {
    maxStrips?: number;
    prioritizeUnknown?: boolean;
    selectedChars?: string[];
    fillWithRelatedRadicals?: boolean;
  } = {}
): PullStripRefillRow[] {
  const maxStrips = Math.max(1, Math.min(5, options.maxStrips ?? 4));
  const prioritizeUnknown = options.prioritizeUnknown ?? true;
  const fillWithRelatedRadicals = options.fillWithRelatedRadicals ?? true;

  const allPrimary = buildRadicalCraftEntries(primaryRadical, progress, {
    maxCount: 30,
    prioritizeUnknown,
  });

  // If parent manually picked chars, put those as Strip #1 and remaining chars as Strip #2+
  let orderedPrimary = allPrimary;
  if (options.selectedChars && options.selectedChars.length > 0) {
    const pickedSet = new Set(options.selectedChars);
    const first = options.selectedChars
      .map((ch) => allPrimary.find((e) => e.char === ch))
      .filter((e): e is CraftComboEntry => Boolean(e));
    const rest = allPrimary.filter((e) => !pickedSet.has(e.char));
    orderedPrimary = [...first, ...rest];
  }

  const rows: PullStripRefillRow[] = [];
  for (let i = 0; i < orderedPrimary.length && rows.length < maxStrips; i += 6) {
    const chunk = orderedPrimary.slice(i, i + 6);
    if (chunk.length < 3 && rows.length > 0) break;
    const batchNum = rows.length + 1;
    rows.push({
      stripIndex: rows.length + 1,
      radical: primaryRadical,
      stripTitle: `${primaryRadical.name}（${primaryRadical.symbol}）· 替换条 #${batchNum}`,
      entries: chunk,
    });
  }

  if (fillWithRelatedRadicals && rows.length < maxStrips) {
    const candidates = getFeaturedCraftRadicals().filter((r) => r.id !== primaryRadical.id);
    for (const cand of candidates) {
      if (rows.length >= maxStrips) break;
      const entries = buildRadicalCraftEntries(cand, progress, {
        maxCount: 6,
        prioritizeUnknown,
      });
      if (entries.length < 4) continue;
      rows.push({
        stripIndex: rows.length + 1,
        radical: cand,
        stripTitle: `${cand.name}（${cand.symbol}）· 扩展替换条`,
        entries,
      });
    }
  }

  return rows;
}

export interface StemWheelPetal {
  char: string;
  pinyin: string;
  radicalSymbol: string;
  radicalName: string;
  words: [string, string];
  wordPinyins: [string, string];
  mnemonic: string;
  isKnown: boolean;
}

export interface StemWheelData {
  id: string;
  stem: string;
  stemPinyin: string;
  stemMeaning: string;
  title: string;
  petals: StemWheelPetal[];
}

/**
 * Extra flagship stem family "工" matching the user's reference photo (江/扛/杠/红/虹/缸)
 * alongside all 18 WORD_BUILDER_FAMILIES!
 */
const PHOTO_GONG_STEM: StemWheelData = {
  id: 'stem-gong',
  stem: '工',
  stemPinyin: 'gōng',
  stemMeaning: '工具、工作（给它换偏旁变出 6 个日常字）',
  title: '「工」字家族 · 换偏旁转盘',
  petals: [
    { char: '江', pinyin: 'jiāng', radicalSymbol: '氵', radicalName: '三点水', words: ['江水', '长江'], wordPinyins: ['jiāng shuǐ', 'cháng jiāng'], mnemonic: '三点水配工，宽宽的长江水', isKnown: false },
    { char: '扛', pinyin: 'káng', radicalSymbol: '扌', radicalName: '提手旁', words: ['扛着', '扛起'], wordPinyins: ['káng zhe', 'káng qǐ'], mnemonic: '提手旁配工，用手扛起东西', isKnown: false },
    { char: '杠', pinyin: 'gàng', radicalSymbol: '木', radicalName: '木字旁', words: ['杠杆', '杠铃'], wordPinyins: ['gàng gǎn', 'gàng líng'], mnemonic: '木头做的长横杆叫杠杆', isKnown: false },
    { char: '红', pinyin: 'hóng', radicalSymbol: '纟', radicalName: '绞丝旁', words: ['红色', '红豆'], wordPinyins: ['hóng sè', 'hóng dòu'], mnemonic: '丝线染成漂亮的大红色', isKnown: false },
    { char: '虹', pinyin: 'hóng', radicalSymbol: '虫', radicalName: '虫字旁', words: ['彩虹', '长虹'], wordPinyins: ['cǎi hóng', 'cháng hóng'], mnemonic: '雨后天边挂起弯弯七彩虹', isKnown: false },
    { char: '缸', pinyin: 'gāng', radicalSymbol: '缶', radicalName: '缶字旁', words: ['鱼缸', '水缸'], wordPinyins: ['yú gāng', 'shuǐ gāng'], mnemonic: '大大的透明玻璃鱼缸', isKnown: false },
  ],
};

function convertWordFamilyToStemWheel(
  family: WordBuilderFamily,
  isCharKnown: (ch: string) => boolean,
  prioritizeUnknown: boolean
): StemWheelData {
  const petals: StemWheelPetal[] = family.combinations.map((combo) => {
    const cat = DAILY_CHAR_BY_CHAR.get(combo.resultChar);
    const primary = combo.word || cat?.word || `${combo.resultChar}字`;
    const secondary = primary.startsWith(combo.resultChar)
      ? `小${combo.resultChar}`
      : `${combo.resultChar}字`;
    return {
      char: combo.resultChar,
      pinyin: combo.pinyin,
      radicalSymbol: combo.radicalSymbol,
      radicalName: RADICAL_BY_ID.get(combo.radicalId)?.name ?? combo.radicalSymbol,
      words: [primary, secondary === primary ? `${combo.resultChar}词` : secondary],
      wordPinyins: [combo.pinyin, combo.pinyin],
      mnemonic: combo.mnemonic,
      isKnown: isCharKnown(combo.resultChar),
    };
  });

  const ordered = prioritizeUnknown
    ? [...petals.filter((p) => !p.isKnown), ...petals.filter((p) => p.isKnown)]
    : petals;

  return {
    id: family.id,
    stem: family.stem,
    stemPinyin: family.stemPinyin,
    stemMeaning: family.stemMeaning,
    title: `「${family.stem}」字家族 · 换偏旁转盘`,
    petals: ordered.slice(0, 6),
  };
}

export function getAllStemWheelOptions(
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >,
  prioritizeUnknown = true,
  todayKey: string = getTodayDateKey()
): StemWheelData[] {
  const isCharKnown = (ch: string): boolean => {
    const { bucket } = classifyCharacterGlobal(ch, progress, todayKey);
    return isGlobalCharKnownBucket(bucket);
  };

  const gongPetals = PHOTO_GONG_STEM.petals.map((p) => ({
    ...p,
    isKnown: isCharKnown(p.char),
  }));
  const gongWheel: StemWheelData = {
    ...PHOTO_GONG_STEM,
    petals: prioritizeUnknown
      ? [...gongPetals.filter((p) => !p.isKnown), ...gongPetals.filter((p) => p.isKnown)]
      : gongPetals,
  };

  const familyWheels = WORD_BUILDER_FAMILIES.filter((fam) => fam.stem !== PHOTO_GONG_STEM.stem).map(
    (fam) => convertWordFamilyToStemWheel(fam, isCharKnown, prioritizeUnknown)
  );

  return [gongWheel, ...familyWheels];
}

/**
 * Multi-component, multi-material print queue item:
 * Every toy is split into Component A (part-a) and Component B (part-b) so parents can:
 * 1) Print each physical component at exact 1:1 millimeter scale on its own sheet
 * 2) Assign DIFFERENT Epson L4266 paper materials to Component A vs Component B
 * 3) Optionally reprint only Component A or only Component B (e.g. a fresh pull-strip!)
 */
export interface CraftPrintQueueItem {
  id: string;
  craftType: RadicalCraftType;
  /** Cartoon toy theme skin applied to both Component A and Component B */
  themeId: CraftToyThemeId;
  /** Used for pull-strip, radical-wheel, flip-peek, magnet-sticker */
  radicalId: number;
  /** Used for stem-wheel */
  stemId?: string;
  /** Paper material for Component A (e.g. 有洞底卡 / 上层有洞罩盘 / 上层翻门盖板 / 拼字底板) */
  partAMaterialId: EpsonMaterialId;
  /** Paper material for Component B (e.g. 可拖动长条 / 下层花瓣转盘 / 下层答案底板 / 软磁字块) */
  partBMaterialId: EpsonMaterialId;
  /** Whether to print Component A (defaults to true) */
  includePartA: boolean;
  /** Whether to print Component B (defaults to true) */
  includePartB: boolean;
  /** When true (default for pull-strip) and both parts share the same paper, print Component ① + ② on ONE 1:1 A4 sheet */
  combineOnSinglePage?: boolean;
  /** When true (pull-strip only), print 4× 176×36mm refill sliding strips on ONE A4 page */
  refillStripsMode?: boolean;
  /** Optional parent-selected up to 6 custom chars for pull-strip */
  selectedChars?: string[];
  /** Whether to prioritize child's unlearned chars from global vocab */
  prioritizeUnknown: boolean;
}

export interface CraftPrintPageSpec {
  pageId: string;
  queueItemId: string;
  craftType: RadicalCraftType;
  themeId: CraftToyThemeId;
  /** Which physical component this A4 sheet prints */
  componentRole: CraftComponentRole;
  componentCode: string;
  componentName: string;
  dimensionSpec: string;
  materialId: EpsonMaterialId;
  title: string;
  subtitle: string;
  radicalId: number;
  stemId?: string;
  selectedChars?: string[];
  prioritizeUnknown: boolean;
}

export interface EpsonPrintBatch {
  batchIndex: number;
  material: EpsonMaterialProfile;
  pages: CraftPrintPageSpec[];
}

/**
 * Helper to create a default two-component CraftPrintQueueItem using each component's
 * recommended Epson L4266 paper material.
 */
export function createDefaultCraftQueueItem(
  craftType: RadicalCraftType,
  radicalId: number,
  options: {
    id?: string;
    themeId?: CraftToyThemeId;
    stemId?: string;
    partAMaterialId?: EpsonMaterialId;
    partBMaterialId?: EpsonMaterialId;
    includePartA?: boolean;
    includePartB?: boolean;
    combineOnSinglePage?: boolean;
    refillStripsMode?: boolean;
    selectedChars?: string[];
    prioritizeUnknown?: boolean;
  } = {}
): CraftPrintQueueItem {
  const [compA, compB] = RADICAL_CRAFT_META[craftType].components;
  const supportsCombine = canCombineCraftOnSinglePage(craftType);
  return {
    id: options.id ?? `${craftType}-${options.stemId ?? radicalId}-${Date.now()}`,
    craftType,
    themeId: options.themeId ?? 'auto-animal',
    radicalId,
    stemId: craftType === 'stem-wheel' ? options.stemId ?? 'stem-gong' : undefined,
    partAMaterialId: options.partAMaterialId ?? compA.defaultMaterial,
    partBMaterialId: options.partBMaterialId ?? compB.defaultMaterial,
    includePartA: options.includePartA ?? true,
    includePartB: options.includePartB ?? true,
    combineOnSinglePage: options.combineOnSinglePage ?? supportsCombine,
    refillStripsMode: options.refillStripsMode ?? false,
    selectedChars: options.selectedChars,
    prioritizeUnknown: options.prioritizeUnknown ?? true,
  };
}

/**
 * Expands every queued craft into its separate physical component A4 sheets
 * (Component ① and Component ② printed at exact 1:1 millimeter scale) and groups them
 * cleanly by Epson L4266 paper material so the parent swaps paper at most once per material!
 */
export function planEpsonPrintBatches(queue: CraftPrintQueueItem[]): EpsonPrintBatch[] {
  const expandedPages: CraftPrintPageSpec[] = [];

  for (const item of queue) {
    const rad = RADICAL_BY_ID.get(item.radicalId) ?? RADICALS_80[0];
    const craftMeta = RADICAL_CRAFT_META[item.craftType];
    const [compA, compB] = craftMeta.components;
    const labelBase =
      item.craftType === 'stem-wheel'
        ? `换偏旁转盘（母字：${item.stemId === 'stem-gong' ? '工' : WORD_BUILDER_FAMILIES.find((f) => f.id === item.stemId)?.stem ?? '青'}）`
        : `${rad.symbol} ${rad.name} · ${craftMeta.shortTitle}`;

    // Multi-strip refill mode: 1 A4 page packed with 4× 176×36mm sliding replacement strips!
    if (item.craftType === 'pull-strip' && item.refillStripsMode) {
      expandedPages.push({
        pageId: `${item.id}-refill-strips`,
        queueItemId: item.id,
        craftType: 'pull-strip',
        themeId: item.themeId ?? 'auto-animal',
        componentRole: 'refill-strips',
        componentCode: '替换拉条包',
        componentName: '1 页 4 条替换拼字拉条',
        dimensionSpec: '4 × 176×36mm（每条 6 字 · 共 24 字不重切底卡）',
        materialId: item.partBMaterialId,
        title: `${rad.symbol} ${rad.name} · 替换抽拉长条（1 页 4 条省纸装）`,
        subtitle: '沿虚线分别剪下 4 条 176×36mm 长条，可直接插入已有底卡反复替换拓展识字量',
        radicalId: item.radicalId,
        selectedChars: item.selectedChars,
        prioritizeUnknown: item.prioritizeUnknown,
      });
      continue;
    }

    const shouldCombine =
      canCombineCraftOnSinglePage(item.craftType) &&
      item.includePartA &&
      item.includePartB &&
      (item.combineOnSinglePage ?? true) &&
      item.partAMaterialId === item.partBMaterialId;

    if (shouldCombine) {
      expandedPages.push({
        pageId: `${item.id}-combined`,
        queueItemId: item.id,
        craftType: item.craftType,
        themeId: item.themeId ?? 'auto-animal',
        componentRole: 'combined',
        componentCode: '组件 ①+②',
        componentName: '底卡 + 抽拉条同页合打',
        dimensionSpec: '底卡 142×114mm + 抽拉条 176×36mm（1:1 实寸同页）',
        materialId: item.partAMaterialId,
        title: `${labelBase} · 组件 ①+② 同页合打`,
        subtitle: '同一张 A4 实寸印齐底卡与抽拉条，分别沿虚线剪下并挖空 25×36mm 方洞即可穿条拼字',
        radicalId: item.radicalId,
        stemId: item.stemId,
        selectedChars: item.selectedChars,
        prioritizeUnknown: item.prioritizeUnknown,
      });
      continue;
    }

    if (item.includePartA) {
      expandedPages.push({
        pageId: `${item.id}-part-a`,
        queueItemId: item.id,
        craftType: item.craftType,
        themeId: item.themeId ?? 'auto-animal',
        componentRole: 'part-a',
        componentCode: compA.code,
        componentName: compA.name,
        dimensionSpec: compA.dimensionSpec,
        materialId: item.partAMaterialId,
        title: `${labelBase} · ${compA.code}：${compA.name}`,
        subtitle: compA.cutTip,
        radicalId: item.radicalId,
        stemId: item.stemId,
        selectedChars: item.selectedChars,
        prioritizeUnknown: item.prioritizeUnknown,
      });
    }

    if (item.includePartB) {
      expandedPages.push({
        pageId: `${item.id}-part-b`,
        queueItemId: item.id,
        craftType: item.craftType,
        themeId: item.themeId ?? 'auto-animal',
        componentRole: 'part-b',
        componentCode: compB.code,
        componentName: compB.name,
        dimensionSpec: compB.dimensionSpec,
        materialId: item.partBMaterialId,
        title: `${labelBase} · ${compB.code}：${compB.name}`,
        subtitle: compB.cutTip,
        radicalId: item.radicalId,
        stemId: item.stemId,
        selectedChars: item.selectedChars,
        prioritizeUnknown: item.prioritizeUnknown,
      });
    }
  }

  // Group component pages by material in canonical Epson feed order
  const byMaterial = new Map<EpsonMaterialId, CraftPrintPageSpec[]>();
  for (const page of expandedPages) {
    const list = byMaterial.get(page.materialId) ?? [];
    list.push(page);
    byMaterial.set(page.materialId, list);
  }

  const batches: EpsonPrintBatch[] = [];
  let idx = 0;
  for (const matId of EPSON_MATERIAL_ORDER) {
    const pages = byMaterial.get(matId);
    if (!pages || pages.length === 0) continue;
    idx += 1;
    batches.push({
      batchIndex: idx,
      material: EPSON_L4266_MATERIALS[matId],
      pages,
    });
  }

  return batches;
}

/**
 * Helper to create a curated 5-toy multi-component, multi-material starter bundle for Epson L4266:
 * - pull-strip: 250g 有洞底卡 + 180g 可拖动长条
 * - radical-wheel: 250g 上层有洞罩盘 + 250g 下层花瓣转盘
 * - stem-wheel: 250g 母字罩盘 + 250g 偏旁花瓣转盘
 * - flip-peek: 180g 上层翻门盖板 + 250g 下层答案底板
 * - magnet-sticker: 250g 拼字底板 + A4软磁片 可移动拼字块
 */
export function buildRecommendedMultiMaterialPack(
  activeRadicalId: number,
  activeStemId = 'stem-gong',
  themeId: CraftToyThemeId = 'auto-animal'
): CraftPrintQueueItem[] {
  const rad = RADICAL_BY_ID.get(activeRadicalId) ?? RADICALS_80[0];
  return [
    createDefaultCraftQueueItem('pull-strip', rad.id, {
      id: `pack-pull-${rad.id}`,
      themeId,
    }),
    createDefaultCraftQueueItem('radical-wheel', rad.id, {
      id: `pack-rwheel-${rad.id}`,
      themeId: themeId === 'auto-animal' ? 'beatbox' : themeId,
    }),
    createDefaultCraftQueueItem('stem-wheel', rad.id, {
      id: `pack-swheel-${activeStemId}`,
      stemId: activeStemId,
      themeId: themeId === 'auto-animal' ? 'magic-train' : themeId,
    }),
    createDefaultCraftQueueItem('flip-peek', rad.id, {
      id: `pack-flip-${rad.id}`,
      themeId: themeId === 'auto-animal' ? 'dino-adventure' : themeId,
    }),
    createDefaultCraftQueueItem('magnet-sticker', rad.id, {
      id: `pack-mag-${rad.id}`,
      themeId,
    }),
  ];
}

export function getFeaturedCraftRadicals(): RadicalItem[] {
  // Put the iconic visual pull-strip & wheel radicals right at the front, followed by the rest of 80 radicals
  const showcaseSymbols = ['氵', '门', '日', '木', '月', '口', '讠', '扌', '亻', '艹', '火', '雨'];
  const featured: RadicalItem[] = [];
  const seen = new Set<number>();

  for (const sym of showcaseSymbols) {
    const found = RADICALS_80.find((r) => r.symbol === sym);
    if (found && !seen.has(found.id)) {
      seen.add(found.id);
      featured.push(found);
    }
  }
  for (const r of RADICALS_80) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      featured.push(r);
    }
  }
  return featured;
}

export function countUnlearnedInRadicalForCraft(
  radical: RadicalItem,
  progress: Pick<
    LearningProgress,
    'recognizedChars' | 'charMemory' | 'completedStoryCount' | 'mistakeChars'
  >
): number {
  const entries = buildRadicalCraftEntries(radical, progress, {
    maxCount: 12,
    prioritizeUnknown: true,
  });
  return entries.filter((e) => !e.isKnown).length;
}

export function getDaily800SampleCheck(): number {
  return DAILY_800_CHARACTERS.length;
}
