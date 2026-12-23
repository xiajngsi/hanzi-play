import type { RadicalItem } from '../types/literacy';

export type CraftToyThemeId =
  | 'auto-animal'
  | 'beatbox'
  | 'dino-adventure'
  | 'magic-train';

export type CraftMascotKind =
  | 'whale'
  | 'lion-sun'
  | 'moon-bunny'
  | 'bear-castle'
  | 'panda-bamboo'
  | 'bee-flower'
  | 'dino-fire'
  | 'frog-rain'
  | 'parrot-talk'
  | 'cat-paw'
  | 'fox-explorer'
  | 'beatbox-dj'
  | 'train-conductor';

export type BeatboxAccessory =
  | 'water-crown'
  | 'sun-shades'
  | 'leaf-antenna'
  | 'flame-mohawk'
  | 'cat-headphones'
  | 'star-cap';

export interface CraftThemeOptionMeta {
  id: CraftToyThemeId;
  name: string;
  shortName: string;
  tagline: string;
  previewAccent: string;
  previewBg: string;
  previewBorder: string;
}

export const CRAFT_THEME_OPTIONS: CraftThemeOptionMeta[] = [
  {
    id: 'auto-animal',
    name: '字理动物乐园',
    shortName: '动物乐园',
    tagline: '按偏旁意思自动变身：三点水变蓝鲸、木变熊猫、火变小恐龙',
    previewAccent: '#0284C7',
    previewBg: '#F0F9FF',
    previewBorder: '#7DD3FC',
  },
  {
    id: 'beatbox',
    name: '节奏盒子 DJ 秀',
    shortName: '节奏盒子',
    tagline: '萌系耳机节奏小子 + 黑胶打碟转盘 + 跳动音浪滑条，一拉就打节拍',
    previewAccent: '#7C3AED',
    previewBg: '#F5F3FF',
    previewBorder: '#C4B5FD',
  },
  {
    id: 'dino-adventure',
    name: '恐龙蛋探险岛',
    shortName: '恐龙探险',
    tagline: '小恐龙护卫洞口、恐龙尾巴拉条、裂纹彩蛋翻翻乐，孵出新汉字',
    previewAccent: '#15803D',
    previewBg: '#F0FDF4',
    previewBorder: '#86EFAC',
  },
  {
    id: 'magic-train',
    name: '汉字魔法小火车',
    shortName: '魔法火车',
    tagline: '拉动彩色车厢穿过车头车窗、摩天轮转盘、车厢盲盒猜字',
    previewAccent: '#EA580C',
    previewBg: '#FFF7ED',
    previewBorder: '#FDBA74',
  },
];

export interface CraftColorPalette {
  /** Main card / cover outer fill */
  cardFill: string;
  /** Main bold cartoon outline stroke */
  cardStroke: string;
  /** Secondary highlight / header ribbon fill */
  ribbonFill: string;
  /** Ribbon text color (high contrast) */
  ribbonText: string;
  /** Soft inner stage backdrop */
  stageBg: string;
  /** Pull-strip handle & tab accent */
  handleFill: string;
  /** Pull-strip handle text */
  handleText: string;
  /** Strip divider / accent */
  stripAccent: string;
  /** Wheel alternating petals (primary vibrant + secondary soft) */
  petalPrimary: string;
  petalPrimaryStroke: string;
  petalPrimaryText: string;
  petalPrimarySubText: string;
  petalSecondary: string;
  petalSecondaryStroke: string;
  petalSecondaryText: string;
  petalSecondarySubText: string;
  /** Flip door front cover fill & border */
  doorFill: string;
  doorStroke: string;
  /** Accent highlight for badges / stars */
  sparkleHex: string;
}

export interface ResolvedCraftTheme {
  themeId: CraftToyThemeId;
  themeName: string;
  mascotKind: CraftMascotKind;
  beatboxAccessory: BeatboxAccessory;
  mascotName: string;
  /** Short playful phrase connecting the cartoon mascot to the radical / stem meaning */
  mascotLine: string;
  palette: CraftColorPalette;
  pullStrip: {
    leftHandle: string;
    rightHandle: string;
    cardTag: string;
    stageHint: string;
  };
  wheel: {
    coverTag: string;
    stageHint: string;
    spinLeftLabel: string;
    spinRightLabel: string;
  };
  flipPeek: {
    boardTitleSuffix: string;
    doorTag: string;
    openActionLabel: string;
    stageHint: string;
  };
  magnet: {
    stageTitle: string;
    leftSlotLabel: string;
    rightSlotLabel: string;
    resultLabel: string;
    rewardBadges: [string, string, string];
  };
}

interface RadicalAnimalSeed {
  mascotKind: CraftMascotKind;
  beatboxAccessory: BeatboxAccessory;
  mascotName: string;
  mascotLine: string;
  palette: CraftColorPalette;
  pullLeft: string;
  pullRight: string;
}

const WATER_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'whale',
  beatboxAccessory: 'water-crown',
  mascotName: '蓝鲸泡泡船长',
  mascotLine: '噗噗喷水花！三点水游到哪，新字泡泡冒出来',
  palette: {
    cardFill: '#F1F7FB',
    cardStroke: '#2E6F95',
    ribbonFill: '#1D6A96',
    ribbonText: '#FFFFFF',
    stageBg: '#F8FAFC',
    handleFill: '#2E6F95',
    handleText: '#FFFFFF',
    stripAccent: '#7BB4D3',
    petalPrimary: '#2E7DA6',
    petalPrimaryStroke: '#1E5775',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#E6F4FA',
    petalSecondary: '#FAF8F3',
    petalSecondaryStroke: '#93C0D8',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#2E6F95',
    doorFill: '#F1F7FB',
    doorStroke: '#5C98B8',
    sparkleHex: '#E5B85C',
  },
  pullLeft: '← 吐泡泡',
  pullRight: '鲸鱼尾 →',
};

const SUN_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'lion-sun',
  beatboxAccessory: 'sun-shades',
  mascotName: '太阳小狮子',
  mascotLine: '金灿灿的狮鬃像太阳，照亮每一个暖暖的日字旁',
  palette: {
    cardFill: '#FDF7E7',
    cardStroke: '#B46927',
    ribbonFill: '#C26D27',
    ribbonText: '#FFFFFF',
    stageBg: '#FAF8F5',
    handleFill: '#B46927',
    handleText: '#FFFFFF',
    stripAccent: '#DF9D58',
    petalPrimary: '#D9822B',
    petalPrimaryStroke: '#9A541A',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#FEF3E2',
    petalSecondary: '#FFFDF8',
    petalSecondaryStroke: '#E3B073',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#9A541A',
    doorFill: '#FDF7E7',
    doorStroke: '#CF8A40',
    sparkleHex: '#E8A85A',
  },
  pullLeft: '← 晒太阳',
  pullRight: '狮子尾 →',
};

const MOON_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'moon-bunny',
  beatboxAccessory: 'star-cap',
  mascotName: '月宫星星兔',
  mascotLine: '弯弯月亮挂星星，小兔蹦蹦跳跳变出新汉字',
  palette: {
    cardFill: '#F5F2FA',
    cardStroke: '#6B52A0',
    ribbonFill: '#6B52A0',
    ribbonText: '#FFFFFF',
    stageBg: '#F9F8FC',
    handleFill: '#6B52A0',
    handleText: '#FFFFFF',
    stripAccent: '#A795CF',
    petalPrimary: '#7B61B3',
    petalPrimaryStroke: '#553D87',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#EFEAF8',
    petalSecondary: '#FCFBF8',
    petalSecondaryStroke: '#B8A8DB',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#5B438F',
    doorFill: '#F5F2FA',
    doorStroke: '#8F7AC0',
    sparkleHex: '#E5B85C',
  },
  pullLeft: '← 采星星',
  pullRight: '兔耳朵 →',
};

const DOOR_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'bear-castle',
  beatboxAccessory: 'star-cap',
  mascotName: '城堡守门熊',
  mascotLine: '叩叩叩！谁来敲开小熊城堡的大门呀？',
  palette: {
    cardFill: '#FBF5E6',
    cardStroke: '#9A6329',
    ribbonFill: '#A86A28',
    ribbonText: '#FFFFFF',
    stageBg: '#FAF8F4',
    handleFill: '#9A6329',
    handleText: '#FFFFFF',
    stripAccent: '#D6A465',
    petalPrimary: '#C68232',
    petalPrimaryStroke: '#8A541C',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#FDF2DF',
    petalSecondary: '#FFFDF9',
    petalSecondaryStroke: '#DBB07A',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#8A541C',
    doorFill: '#FBF5E6',
    doorStroke: '#C18B4B',
    sparkleHex: '#E29E52',
  },
  pullLeft: '← 推开门',
  pullRight: '城堡门 →',
};

const WOOD_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'panda-bamboo',
  beatboxAccessory: 'leaf-antenna',
  mascotName: '森林啃竹熊猫',
  mascotLine: '咔嚓咔嚓！大树竹林里藏着好多木字好朋友',
  palette: {
    cardFill: '#F1F8F3',
    cardStroke: '#2D6E4E',
    ribbonFill: '#2D6E4E',
    ribbonText: '#FFFFFF',
    stageBg: '#F7FAF8',
    handleFill: '#2D6E4E',
    handleText: '#FFFFFF',
    stripAccent: '#74B291',
    petalPrimary: '#36825C',
    petalPrimaryStroke: '#22593E',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#E6F5EC',
    petalSecondary: '#FCFBF8',
    petalSecondaryStroke: '#8FC4A7',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#2D6E4E',
    doorFill: '#F1F8F3',
    doorStroke: '#579976',
    sparkleHex: '#E5B85C',
  },
  pullLeft: '← 拉竹竿',
  pullRight: '树林里 →',
};

const PLANT_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'bee-flower',
  beatboxAccessory: 'leaf-antenna',
  mascotName: '花园采蜜小蜂',
  mascotLine: '嗡嗡嗡！小蜜蜂飞过草地花朵，采出一串草字头',
  palette: {
    cardFill: '#F4F8EC',
    cardStroke: '#4D702A',
    ribbonFill: '#557B2E',
    ribbonText: '#FFFFFF',
    stageBg: '#F9FAF6',
    handleFill: '#4D702A',
    handleText: '#FFFFFF',
    stripAccent: '#90B363',
    petalPrimary: '#679238',
    petalPrimaryStroke: '#426122',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#EFF6E4',
    petalSecondary: '#FCFBF8',
    petalSecondaryStroke: '#A7C47E',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#4D702A',
    doorFill: '#F4F8EC',
    doorStroke: '#7A9E4E',
    sparkleHex: '#E2A84B',
  },
  pullLeft: '← 采花蜜',
  pullRight: '花丛中 →',
};

const FIRE_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'dino-fire',
  beatboxAccessory: 'flame-mohawk',
  mascotName: '喷火萌小龙',
  mascotLine: '呼—噗！小恐龙喷出小火花，点亮热乎乎的火字旁',
  palette: {
    cardFill: '#FDF4EE',
    cardStroke: '#B64C23',
    ribbonFill: '#C25428',
    ribbonText: '#FFFFFF',
    stageBg: '#FAF8F6',
    handleFill: '#B64C23',
    handleText: '#FFFFFF',
    stripAccent: '#DF8E64',
    petalPrimary: '#CC6032',
    petalPrimaryStroke: '#963D19',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#FCEEE6',
    petalSecondary: '#FCFBF8',
    petalSecondaryStroke: '#E0A17E',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#963D19',
    doorFill: '#FDF4EE',
    doorStroke: '#CF7A4E',
    sparkleHex: '#E5B85C',
  },
  pullLeft: '← 喷火花',
  pullRight: '恐龙尾 →',
};

const RAIN_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'frog-rain',
  beatboxAccessory: 'water-crown',
  mascotName: '荷叶小青蛙',
  mascotLine: '呱呱呱！下雨啦，小青蛙撑着荷叶伞跳进新字里',
  palette: {
    cardFill: '#EFF8F6',
    cardStroke: '#1D6F68',
    ribbonFill: '#1D6F68',
    ribbonText: '#FFFFFF',
    stageBg: '#F7FAFA',
    handleFill: '#1D6F68',
    handleText: '#FFFFFF',
    stripAccent: '#69B3AA',
    petalPrimary: '#248279',
    petalPrimaryStroke: '#155953',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#E4F5F3',
    petalSecondary: '#F8FBFC',
    petalSecondaryStroke: '#84C2BA',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#1D6F68',
    doorFill: '#EFF8F6',
    doorStroke: '#4D9B93',
    sparkleHex: '#69B5D6',
  },
  pullLeft: '← 跳荷叶',
  pullRight: '雨滴答 →',
};

const TALK_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'parrot-talk',
  beatboxAccessory: 'cat-headphones',
  mascotName: '爱唱歌小鹦鹉',
  mascotLine: '叽叽喳喳！张开小嘴巴大声念出每个词语吧',
  palette: {
    cardFill: '#FBF2F6',
    cardStroke: '#A33868',
    ribbonFill: '#AD3E70',
    ribbonText: '#FFFFFF',
    stageBg: '#FAF8F9',
    handleFill: '#A33868',
    handleText: '#FFFFFF',
    stripAccent: '#D47DA3',
    petalPrimary: '#BC4D7E',
    petalPrimaryStroke: '#872953',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#FAEAF1',
    petalSecondary: '#FCFBF8',
    petalSecondaryStroke: '#DA95B3',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#872953',
    doorFill: '#FBF2F6',
    doorStroke: '#C96A94',
    sparkleHex: '#E5B85C',
  },
  pullLeft: '← 唱出来',
  pullRight: '小话筒 →',
};

const HAND_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'cat-paw',
  beatboxAccessory: 'cat-headphones',
  mascotName: '拍手小橘猫',
  mascotLine: '喵呜！伸出毛茸茸的小猫爪，一起拉一拉拍一拍',
  palette: {
    cardFill: '#FCF3F3',
    cardStroke: '#A93848',
    ribbonFill: '#B34050',
    ribbonText: '#FFFFFF',
    stageBg: '#FAF8F8',
    handleFill: '#A93848',
    handleText: '#FFFFFF',
    stripAccent: '#D9808C',
    petalPrimary: '#C04F5E',
    petalPrimaryStroke: '#8C2B38',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#FCECEF',
    petalSecondary: '#FCFBF8',
    petalSecondaryStroke: '#DF97A1',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#8C2B38',
    doorFill: '#FCF3F3',
    doorStroke: '#CC6B78',
    sparkleHex: '#E2A84B',
  },
  pullLeft: '← 伸猫爪',
  pullRight: '拍拍手 →',
};

const EXPLORER_ANIMAL: RadicalAnimalSeed = {
  mascotKind: 'fox-explorer',
  beatboxAccessory: 'star-cap',
  mascotName: '狐狸识字侦探',
  mascotLine: '跟着聪明小狐狸，一拉一转发现汉字大秘密！',
  palette: {
    cardFill: '#FBF6EC',
    cardStroke: '#1D6F68',
    ribbonFill: '#1D6F68',
    ribbonText: '#FFFFFF',
    stageBg: '#FAF9F6',
    handleFill: '#1D6F68',
    handleText: '#FFFFFF',
    stripAccent: '#69B3AA',
    petalPrimary: '#248279',
    petalPrimaryStroke: '#155953',
    petalPrimaryText: '#FFFFFF',
    petalPrimarySubText: '#E4F5F3',
    petalSecondary: '#FCFBF8',
    petalSecondaryStroke: '#84C2BA',
    petalSecondaryText: '#1E293B',
    petalSecondarySubText: '#1D6F68',
    doorFill: '#FBF6EC',
    doorStroke: '#C79450',
    sparkleHex: '#DF8A43',
  },
  pullLeft: '← 寻宝去',
  pullRight: '小狐狸 →',
};

function pickRadicalAnimalSeed(radical?: RadicalItem): RadicalAnimalSeed {
  if (!radical) return EXPLORER_ANIMAL;
  const s = radical.symbol;
  if (['氵', '水', '冫', '鱼', '舟'].includes(s)) return WATER_ANIMAL;
  if (['日', '目', '白', '光'].includes(s)) return SUN_ANIMAL;
  if (['月', '夕', '女', '贝'].includes(s)) return MOON_ANIMAL;
  if (['门', '户', '广', '宀', '穴', '厂', '囗'].includes(s)) return DOOR_ANIMAL;
  if (['木', '竹', '⺮', '禾', '林'].includes(s)) return WOOD_ANIMAL;
  if (['艹', '米', '虫', '鸟', '羽'].includes(s)) return PLANT_ANIMAL;
  if (['火', '灬', '马', '车', '走', '辶'].includes(s)) return FIRE_ANIMAL;
  if (['雨', '风', '山', '石', '土', '田'].includes(s)) return RAIN_ANIMAL;
  if (['口', '讠', '言', '耳', '舌', '欠'].includes(s)) return TALK_ANIMAL;
  if (['扌', '手', '亻', '心', '忄', '足', '彳', '犭', '牛', '羊', '王'].includes(s)) {
    return HAND_ANIMAL;
  }
  return EXPLORER_ANIMAL;
}

/**
 * Resolves the complete cartoon theme (mascot, palette, character-linked storyline,
 * and playful component labels) for any of the 4 toy skins and any of the 80 radicals or stem families.
 */
export function resolveCraftVisualTheme(
  themeId: CraftToyThemeId,
  radical?: RadicalItem,
  stemChar?: string
): ResolvedCraftTheme {
  const seed = pickRadicalAnimalSeed(radical);
  const meaningClean = radical
    ? radical.meaningTag.replace(/^和|^与/, '').replace(/有关$/, '')
    : stemChar
      ? `声旁「${stemChar}」家族`
      : '趣味汉字';
  const subjectName = radical ? `${radical.name}` : stemChar ? `「${stemChar}」家族` : '汉字宝宝';

  if (themeId === 'beatbox') {
    const djTitle = radical
      ? `${radical.name} DJ 节奏小子`
      : stemChar
        ? `「${stemChar}」家族主唱 DJ`
        : '汉字节奏小子';
    return {
      themeId: 'beatbox',
      themeName: '节奏盒子 DJ 秀',
      mascotKind: 'beatbox-dj',
      beatboxAccessory: seed.beatboxAccessory,
      mascotName: djTitle,
      mascotLine: `Yo! 戴上耳机跟「${subjectName}」打节拍，一拉一转唱出「${meaningClean}」新汉字！`,
      palette: {
        cardFill: '#F4F1FA',
        cardStroke: '#5B3E96',
        ribbonFill: '#6243A0',
        ribbonText: '#FFFFFF',
        stageBg: '#F9F8FC',
        handleFill: '#6243A0',
        handleText: '#FFFFFF',
        stripAccent: '#9A84C9',
        petalPrimary: '#6F4EB3',
        petalPrimaryStroke: '#4B3180',
        petalPrimaryText: '#FFFFFF',
        petalPrimarySubText: '#EFEAF8',
        petalSecondary: '#FCFBF7',
        petalSecondaryStroke: '#B5A3D9',
        petalSecondaryText: '#1E293B',
        petalSecondarySubText: '#5B3E96',
        doorFill: '#F4F1FA',
        doorStroke: '#8870BA',
        sparkleHex: '#56B8D4',
      },
      pullStrip: {
        leftHandle: '← 切节拍',
        rightHandle: 'DJ 音轨 →',
        cardTag: '节奏盒子 · 混音字卡',
        stageHint: '按住彩色音轨长条左右打碟拖动，每次洞口弹出 1 个节拍汉字！',
      },
      wheel: {
        coverTag: '节奏盒子 · 打碟转盘',
        stageHint: '按住彩色黑胶转盘旋转打碟，洞口精准切出 1 个新字和节拍！',
        spinLeftLabel: '倒转打碟',
        spinRightLabel: '顺转切歌',
      },
      flipPeek: {
        boardTitleSuffix: '节奏盒子盲盒音箱墙',
        doorTag: '节拍盲盒',
        openActionLabel: '开麦 ▸',
        stageHint: '点开任意节奏小人盲盒门，听听它唱出哪个新汉字！',
      },
      magnet: {
        stageTitle: '节奏盒子 · 双声道混音拼字台',
        leftSlotLabel: '左声道 · 偏旁节拍',
        rightSlotLabel: '右声道 · 部件音块',
        resultLabel: '混音新字！',
        rewardBadges: ['金牌DJ', '节拍达人', '满星演出'],
      },
    };
  }

  if (themeId === 'dino-adventure') {
    return {
      themeId: 'dino-adventure',
      themeName: '恐龙蛋探险岛',
      mascotKind: 'dino-fire',
      beatboxAccessory: 'flame-mohawk',
      mascotName: radical ? `${radical.name}小恐龙` : '探险小恐龙',
      mascotLine: `吼呜！小恐龙守护「${subjectName}」，快帮它孵出与「${meaningClean}」有关的新字！`,
      palette: {
        cardFill: '#F2F7EE',
        cardStroke: '#2E6F40',
        ribbonFill: '#2E6F40',
        ribbonText: '#FFFFFF',
        stageBg: '#F8FAF7',
        handleFill: '#C26028',
        handleText: '#FFFFFF',
        stripAccent: '#76AF85',
        petalPrimary: '#3B8250',
        petalPrimaryStroke: '#235933',
        petalPrimaryText: '#FFFFFF',
        petalPrimarySubText: '#E7F4EB',
        petalSecondary: '#FDF9F0',
        petalSecondaryStroke: '#8FC29C',
        petalSecondaryText: '#1E293B',
        petalSecondarySubText: '#2E6F40',
        doorFill: '#F2F7EE',
        doorStroke: '#5F9A6E',
        sparkleHex: '#DF8A43',
      },
      pullStrip: {
        leftHandle: '← 恐龙尾',
        rightHandle: '破壳啦 →',
        cardTag: '恐龙岛 · 破壳字卡',
        stageHint: '拽动恐龙尾巴长条左右滑行，洞口里每次孵出 1 个新字！',
      },
      wheel: {
        coverTag: '恐龙岛 · 足迹大转盘',
        stageHint: '按住恐龙丛林转盘用力一转，转出 1 只恐龙蛋新字！',
        spinLeftLabel: '向左探险',
        spinRightLabel: '向右探险',
      },
      flipPeek: {
        boardTitleSuffix: '恐龙彩蛋翻翻孵化板',
        doorTag: '恐龙蛋壳',
        openActionLabel: '孵蛋 ▸',
        stageHint: '点开裂纹恐龙蛋壳，看看里面孵出了哪个汉字宝宝！',
      },
      magnet: {
        stageTitle: '恐龙化石 · 拼字孵化舞台',
        leftSlotLabel: '偏旁恐龙爪印',
        rightSlotLabel: '部件化石块',
        resultLabel: '成功孵化！',
        rewardBadges: ['孵蛋冠军', '恐龙博士', '探险满星'],
      },
    };
  }

  if (themeId === 'magic-train') {
    return {
      themeId: 'magic-train',
      themeName: '汉字魔法小火车',
      mascotKind: 'train-conductor',
      beatboxAccessory: 'star-cap',
      mascotName: radical ? `${radical.name}号小火车` : '汉字魔法列车',
      mascotLine: `呜——咔嚓咔嚓！拉动车厢穿过「${subjectName}」车头，接上「${meaningClean}」汉字乘客！`,
      palette: {
        cardFill: '#FDF4EC',
        cardStroke: '#B85B26',
        ribbonFill: '#C26128',
        ribbonText: '#FFFFFF',
        stageBg: '#FAF8F5',
        handleFill: '#2E6F95',
        handleText: '#FFFFFF',
        stripAccent: '#DF9564',
        petalPrimary: '#CC6C30',
        petalPrimaryStroke: '#964A1C',
        petalPrimaryText: '#FFFFFF',
        petalPrimarySubText: '#FCEEE3',
        petalSecondary: '#F3F8FC',
        petalSecondaryStroke: '#89B8D4',
        petalSecondaryText: '#1E293B',
        petalSecondarySubText: '#2E6F95',
        doorFill: '#FDF4EC',
        doorStroke: '#D1824E',
        sparkleHex: '#E5B85C',
      },
      pullStrip: {
        leftHandle: '← 呜呜拉',
        rightHandle: '尾车厢 →',
        cardTag: '魔法车站 · 车厢抽拉卡',
        stageHint: '拉动彩色火车车厢穿过车头洞口，每次车窗里只停靠 1 位部件乘客！',
      },
      wheel: {
        coverTag: '游乐园 · 摩天轮转盘',
        stageHint: '转动游乐园汉字摩天轮，看看哪节座舱停在窗前！',
        spinLeftLabel: '逆转摩天轮',
        spinRightLabel: '顺转摩天轮',
      },
      flipPeek: {
        boardTitleSuffix: '魔法列车车窗猜字板',
        doorTag: '列车车窗',
        openActionLabel: '开窗 ▸',
        stageHint: '推开小火车车窗，猜猜里面坐着哪位汉字乘客！',
      },
      magnet: {
        stageTitle: '魔法车站 · 列车编组拼字台',
        leftSlotLabel: '偏旁火车头',
        rightSlotLabel: '部件小车厢',
        resultLabel: '发车啦！',
        rewardBadges: ['金牌车长', '准点发车', '环游达人'],
      },
    };
  }

  // Default: 'auto-animal' (Semantic radical-matched cartoon animal!)
  return {
    themeId: 'auto-animal',
    themeName: '字理动物乐园',
    mascotKind: seed.mascotKind,
    beatboxAccessory: seed.beatboxAccessory,
    mascotName: seed.mascotName,
    mascotLine: stemChar
      ? `小狐狸发现「${stemChar}」字家族魔法：换个偏旁立刻变出新词语！`
      : seed.mascotLine,
    palette: seed.palette,
    pullStrip: {
      leftHandle: seed.pullLeft,
      rightHandle: seed.pullRight,
      cardTag: `${seed.mascotName} · 抽拉卡`,
      stageHint: `按住「${seed.mascotName}」长纸条左右拖动，洞口里每次只露出 1 个字！`,
    },
    wheel: {
      coverTag: `${seed.mascotName} · 趣味转盘`,
      stageHint: `转动「${seed.mascotName}」卡通花瓣转盘，看洞口精准变出 1 个新字！`,
      spinLeftLabel: '向左转一格',
      spinRightLabel: '向右转一格',
    },
    flipPeek: {
      boardTitleSuffix: `${seed.mascotName}翻翻猜字屋`,
      doorTag: '猜字小门',
      openActionLabel: '掀开 ▸',
      stageHint: '敲敲卡通动物小门掀开看看，里面藏着哪个新汉字？',
    },
    magnet: {
      stageTitle: `${seed.mascotName} · 动物拼字游乐场`,
      leftSlotLabel: '偏旁主角窝',
      rightSlotLabel: '部件好朋友',
      resultLabel: '变出新字！',
      rewardBadges: ['识字小明星', '偏旁小侦探', '全对通关王'],
    },
  };
}

// ============================================================================
// CHARACTER-LINKED FACE-SWAP / COSTUME-SWAP ENGINE (机关变脸换装引擎)
// Maps every Chinese character + word meaning to a distinct, expressive costume
// (hat/glasses/prop + facial expression) so pulling, spinning, flipping, or
// snapping a tile physically transforms the toy character in lockstep with the word!
// ============================================================================

export type CharCostumeId =
  | 'sport-sweat'
  | 'surf-wave'
  | 'sailor-cap'
  | 'sun-shades'
  | 'dj-mic'
  | 'lightning-visor'
  | 'chef-hat'
  | 'flower-sprout'
  | 'snorkel-bubble'
  | 'rainbow-beret'
  | 'castle-crown'
  | 'magic-wizard';

export type CostumeExpression = 'happy' | 'cool' | 'sing' | 'wink' | 'yum' | 'starry';

export interface CharacterCostumeSpec {
  id: CharCostumeId;
  /** Short 4-5 char costume name shown on stage badge & print cue */
  label: string;
  /** Playful one-sentence explanation linking the costume back to the character */
  reactionLine: string;
  /** Primary costume highlight color */
  accentHex: string;
  /** Soft matching costume chip backdrop */
  bgHex: string;
  /** Expressive face variant paired with this costume */
  expression: CostumeExpression;
}

const COSTUME_TEMPLATES: Record<
  CharCostumeId,
  Omit<CharacterCostumeSpec, 'reactionLine'> & { verb: string }
> = {
  'sport-sweat': {
    id: 'sport-sweat',
    label: '运动汗珠装',
    accentHex: '#EF4444',
    bgHex: '#FEE2E2',
    expression: 'happy',
    verb: '戴上运动头带，跑出亮晶晶元气汗珠',
  },
  'surf-wave': {
    id: 'surf-wave',
    label: '冲浪酷墨镜',
    accentHex: '#0284C7',
    bgHex: '#E0F2FE',
    expression: 'cool',
    verb: '戴上炫酷冲浪墨镜，乘着白浪花出发',
  },
  'sailor-cap': {
    id: 'sailor-cap',
    label: '船长航海帽',
    accentHex: '#1D4ED8',
    bgHex: '#DBEAFE',
    expression: 'starry',
    verb: '戴上白色船长帽，开着小船游大水',
  },
  'sun-shades': {
    id: 'sun-shades',
    label: '太阳光芒冠',
    accentHex: '#EA580C',
    bgHex: '#FEF3C7',
    expression: 'cool',
    verb: '戴上金色太阳墨镜，照得浑身暖洋洋',
  },
  'dj-mic': {
    id: 'dj-mic',
    label: '麦霸唱歌装',
    accentHex: '#DB2777',
    bgHex: '#FCE7F3',
    expression: 'sing',
    verb: '戴上炫彩小话筒，张开嘴巴大声唱出来',
  },
  'lightning-visor': {
    id: 'lightning-visor',
    label: '闪电护目镜',
    accentHex: '#CA8A04',
    bgHex: '#FEF9C3',
    expression: 'wink',
    verb: '戴上闪电护目镜，噼里啪啦闪出火花',
  },
  'chef-hat': {
    id: 'chef-hat',
    label: '大厨白高帽',
    accentHex: '#DC2626',
    bgHex: '#FFEDD5',
    expression: 'yum',
    verb: '戴上蓬松大厨帽，做出香喷喷的美味',
  },
  'flower-sprout': {
    id: 'flower-sprout',
    label: '魔法花芽帽',
    accentHex: '#16A34A',
    bgHex: '#DCFCE7',
    expression: 'happy',
    verb: '头顶冒出嫩绿小花芽，香甜又清新',
  },
  'snorkel-bubble': {
    id: 'snorkel-bubble',
    label: '潜水泡泡镜',
    accentHex: '#0891B2',
    bgHex: '#CFFAFE',
    expression: 'wink',
    verb: '戴上潜水护目镜，咕噜咕噜吹出小泡泡',
  },
  'rainbow-beret': {
    id: 'rainbow-beret',
    label: '彩虹小画家',
    accentHex: '#9333EA',
    bgHex: '#F3E8FF',
    expression: 'starry',
    verb: '戴上彩色画家贝雷帽，画出五彩缤纷世界',
  },
  'castle-crown': {
    id: 'castle-crown',
    label: '城堡国王冠',
    accentHex: '#B45309',
    bgHex: '#FEF3C7',
    expression: 'wink',
    verb: '戴上闪亮城堡王冠，守卫神秘魔法大门',
  },
  'magic-wizard': {
    id: 'magic-wizard',
    label: '魔法星星帽',
    accentHex: '#6D28D9',
    bgHex: '#EDE9FE',
    expression: 'starry',
    verb: '戴上星空魔法师尖帽，挥棒变出新汉字',
  },
};

export const ALL_CHAR_COSTUME_IDS: CharCostumeId[] = Object.keys(
  COSTUME_TEMPLATES
) as CharCostumeId[];

const COSTUME_CHAR_RULES: Array<{ id: CharCostumeId; chars: string; keywords: string[] }> = [
  {
    id: 'sport-sweat',
    chars: '汗跑跳打拍踢拔捉推拉扛杠快忙动练球',
    keywords: ['汗', '跑', '跳', '运动', '拍', '打', '扛', '拉', '推'],
  },
  {
    id: 'surf-wave',
    chars: '浪海涛潮洋沙滩冲冰冷雪霜冬凉冻',
    keywords: ['浪', '海', '冲', '沙', '冰', '冷', '雪'],
  },
  {
    id: 'sailor-cap',
    chars: '湖江河溪池湾港渡清深浅船舟航游泊',
    keywords: ['湖', '江', '河', '溪', '池', '船', '水', '清', '舟'],
  },
  {
    id: 'sun-shades',
    chars: '晴阳明早春光暖昼时晒星晓昨暑晶',
    keywords: ['晴', '太阳', '阳光', '明', '早', '春', '暖', '光'],
  },
  {
    id: 'dj-mic',
    chars: '问听唱话语说请叫喊吹吃喝鸣吵响歌音诗',
    keywords: ['问', '唱', '说', '话', '请', '叫', '听', '歌', '嘴', '口'],
  },
  {
    id: 'lightning-visor',
    chars: '闪电亮灯炮雷云雨雾震闪耀辉烁',
    keywords: ['闪', '电', '灯', '亮', '雷', '炮', '雨', '云'],
  },
  {
    id: 'chef-hat',
    chars: '烧烤炒煮热火饭饼汤甜香米粥糕茶面糖盐',
    keywords: ['烧', '烤', '炒', '煮', '热', '火', '饭', '汤', '甜', '吃', '香'],
  },
  {
    id: 'flower-sprout',
    chars: '花草芽叶树林森果桃梨梅柳青苗竹松柏菜瓜荷莲',
    keywords: ['花', '草', '树', '林', '果', '叶', '青', '苗', '竹', '木'],
  },
  {
    id: 'snorkel-bubble',
    chars: '洗泡汽汁泪滴淋浴泳鱼鲜鸭鹅蛙泳湿泼洒',
    keywords: ['洗', '泡', '鱼', '蛙', '泳', '泪', '滴', '淋', '浴'],
  },
  {
    id: 'rainbow-beret',
    chars: '红虹绿蓝黄彩画美笔纸字写紫粉白青织纹纱',
    keywords: ['红', '虹', '彩', '画', '绿', '蓝', '黄', '美', '笔', '写'],
  },
  {
    id: 'castle-crown',
    chars: '门间闯闭闹闻房家宝宫室安城墙屋窗户国王国缸',
    keywords: ['门', '间', '家', '房', '宝', '城', '窗', '王', '缸'],
  },
  {
    id: 'magic-wizard',
    chars: '魔仙神梦奇星月空飞龙虎猫狗兔狐狼熊狮象鸟',
    keywords: ['魔', '星', '月', '梦', '空', '飞', '龙', '奇', '动物'],
  },
];

function hashCharCode(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Resolves a single character's semantic face-swap costume + expression.
 * Matches exact character first, then word keywords, then radical meaning,
 * with a deterministic hash fallback so every character gets a vibrant costume.
 */
export function resolveCharacterCostume(
  char: string,
  word = '',
  radicalSymbol = '',
  slotIndex = 0
): CharacterCostumeSpec {
  let matchedId: CharCostumeId | null = null;

  for (const rule of COSTUME_CHAR_RULES) {
    if (char && rule.chars.includes(char)) {
      matchedId = rule.id;
      break;
    }
  }

  if (!matchedId && word) {
    for (const rule of COSTUME_CHAR_RULES) {
      if (rule.keywords.some((kw) => word.includes(kw))) {
        matchedId = rule.id;
        break;
      }
    }
  }

  if (!matchedId && radicalSymbol) {
    for (const rule of COSTUME_CHAR_RULES) {
      if (rule.chars.includes(radicalSymbol)) {
        matchedId = rule.id;
        break;
      }
    }
  }

  if (!matchedId) {
    const idx = (hashCharCode(char || word || '字') + slotIndex * 5) % ALL_CHAR_COSTUME_IDS.length;
    matchedId = ALL_CHAR_COSTUME_IDS[idx];
  }

  const tpl = COSTUME_TEMPLATES[matchedId];
  const displayWord = word ? `（${word}）` : '';
  return {
    id: tpl.id,
    label: tpl.label,
    accentHex: tpl.accentHex,
    bgHex: tpl.bgHex,
    expression: tpl.expression,
    reactionLine: `「${char}」${displayWord}：${tpl.verb}！`,
  };
}

/**
 * Resolves costumes for a batch of 6 toy slots while guaranteeing every slot gets
 * a distinct costume so every pull / spin / flip / snap visibly changes the face & hat!
 */
export function resolveSlotCostumes(
  items: Array<{ char: string; word?: string; radicalSymbol?: string }>
): CharacterCostumeSpec[] {
  const used = new Set<CharCostumeId>();
  return items.map((item, idx) => {
    const preferred = resolveCharacterCostume(
      item.char,
      item.word ?? '',
      item.radicalSymbol ?? '',
      idx
    );
    if (!used.has(preferred.id)) {
      used.add(preferred.id);
      return preferred;
    }
    // Pick the next unused costume deterministically so all 6 slots look distinct
    const startIdx = ALL_CHAR_COSTUME_IDS.indexOf(preferred.id);
    for (let step = 1; step < ALL_CHAR_COSTUME_IDS.length; step += 1) {
      const candidateId =
        ALL_CHAR_COSTUME_IDS[(startIdx + step) % ALL_CHAR_COSTUME_IDS.length];
      if (!used.has(candidateId)) {
        used.add(candidateId);
        const tpl = COSTUME_TEMPLATES[candidateId];
        const displayWord = item.word ? `（${item.word}）` : '';
        return {
          id: tpl.id,
          label: tpl.label,
          accentHex: tpl.accentHex,
          bgHex: tpl.bgHex,
          expression: tpl.expression,
          reactionLine: `「${item.char}」${displayWord}：${tpl.verb}！`,
        };
      }
    }
    return preferred;
  });
}

