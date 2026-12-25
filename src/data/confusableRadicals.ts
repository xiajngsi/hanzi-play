export interface ConfusableSideSpec {
  symbol: string;
  name: string;
  strokes: string;
  meaning: string;
  examples: Array<{
    char: string;
    pinyin: string;
    word: string;
  }>;
}

export interface ConfusableRadicalPair {
  id: string;
  title: string;
  left: ConfusableSideSpec;
  right: ConfusableSideSpec;
  visualDiff: string;
  rhyme: string;
  microQuiz: {
    promptChar: string;
    pinyin: string;
    word: string;
    correctSide: 'left' | 'right';
    explain: string;
  };
}

/**
 * 12 classic confusable Chinese radical pairs for 5–7yo early readers.
 * Each pair highlights exact stroke/shape differences, meaning contrast,
 * a memorable spoken rhyme, and a 1-tap "火眼金睛" check.
 */
export const CONFUSABLE_RADICAL_PAIRS: ConfusableRadicalPair[] = [
  {
    id: 'water-ice',
    title: '三点水 vs 两点水',
    left: {
      symbol: '氵',
      name: '三点水',
      strokes: '3画（点·点·提）',
      meaning: '和水、河流、液体有关',
      examples: [
        { char: '江', pinyin: 'jiāng', word: '江水' },
        { char: '河', pinyin: 'hé', word: '小河' },
        { char: '洗', pinyin: 'xǐ', word: '洗手' },
      ],
    },
    right: {
      symbol: '冫',
      name: '两点水',
      strokes: '2画（点·提）',
      meaning: '和冰块、寒冷、降温有关',
      examples: [
        { char: '冰', pinyin: 'bīng', word: '冰块' },
        { char: '冷', pinyin: 'lěng', word: '寒冷' },
        { char: '冻', pinyin: 'dòng', word: '冷冻' },
      ],
    },
    visualDiff: '三点水有 3 滴（流动的水）；两点水少一滴，冻成了 2 滴冰碴。',
    rhyme: '三点水暖暖流成河，两点水冰冰冷哆嗦。',
    microQuiz: {
      promptChar: '冻',
      pinyin: 'dòng',
      word: '冻手',
      correctSide: 'right',
      explain: '「冻」和寒冷结冰有关，左边是两点水（冫）！',
    },
  },
  {
    id: 'clothes-spirit',
    title: '衣字旁 vs 示字旁',
    left: {
      symbol: '衤',
      name: '衣字旁',
      strokes: '5画（右边多1小撇）',
      meaning: '和衣服、布料、穿着有关',
      examples: [
        { char: '衬', pinyin: 'chèn', word: '衬衫' },
        { char: '裙', pinyin: 'qún', word: '裙子' },
        { char: '被', pinyin: 'bèi', word: '被子' },
      ],
    },
    right: {
      symbol: '礻',
      name: '示字旁',
      strokes: '4画（右边只有1点）',
      meaning: '和祝福、节日、礼仪有关',
      examples: [
        { char: '福', pinyin: 'fú', word: '福气' },
        { char: '礼', pinyin: 'lǐ', word: '礼物' },
        { char: '祝', pinyin: 'zhù', word: '祝福' },
      ],
    },
    visualDiff: '衣字旁多穿了 1 小撇（像衣服领口）；示字旁只有 1 点。',
    rhyme: '衣字旁多一撇穿新衣，示字旁少一撇送福气。',
    microQuiz: {
      promptChar: '袜',
      pinyin: 'wà',
      word: '袜子',
      correctSide: 'left',
      explain: '「袜」是穿在脚上的衣物，用的是多一撇的衣字旁（衤）！',
    },
  },
  {
    id: 'single-double-person',
    title: '单人旁 vs 双人旁',
    left: {
      symbol: '亻',
      name: '单人旁',
      strokes: '2画（撇·竖）',
      meaning: '和人、动作、称呼有关',
      examples: [
        { char: '他', pinyin: 'tā', word: '他们' },
        { char: '休', pinyin: 'xiū', word: '休息' },
        { char: '住', pinyin: 'zhù', word: '住家' },
      ],
    },
    right: {
      symbol: '彳',
      name: '双人旁',
      strokes: '3画（两撇·一竖）',
      meaning: '和走路、道路、出行有关',
      examples: [
        { char: '行', pinyin: 'xíng', word: '行走' },
        { char: '很', pinyin: 'hěn', word: '很多' },
        { char: '往', pinyin: 'wǎng', word: '来往' },
      ],
    },
    visualDiff: '单人旁 1 个撇站着像个人；双人旁 2 个撇，其实是十字路口的一半，代表走路。',
    rhyme: '单人旁一个人站着瞧，双人旁两条路迈步跑。',
    microQuiz: {
      promptChar: '街',
      pinyin: 'jiē',
      word: '街道',
      correctSide: 'right',
      explain: '「街」是行人走的马路街道，左边是双人旁（彳）！',
    },
  },
  {
    id: 'wood-grain',
    title: '木字旁 vs 禾木旁',
    left: {
      symbol: '木',
      name: '木字旁',
      strokes: '4画（平顶无小撇）',
      meaning: '和树木、木材、家具有关',
      examples: [
        { char: '林', pinyin: 'lín', word: '树林' },
        { char: '桥', pinyin: 'qiáo', word: '木桥' },
        { char: '桃', pinyin: 'táo', word: '桃子' },
      ],
    },
    right: {
      symbol: '禾',
      name: '禾木旁',
      strokes: '5画（头顶多1平撇）',
      meaning: '和庄稼、稻谷、收成有关',
      examples: [
        { char: '秋', pinyin: 'qiū', word: '秋天' },
        { char: '种', pinyin: 'zhòng', word: '种田' },
        { char: '稻', pinyin: 'dào', word: '稻谷' },
      ],
    },
    visualDiff: '禾木旁比木字旁头顶多 1 笔平撇，就像沉甸甸低头的稻穗。',
    rhyme: '木字旁挺直像大树，禾木旁弯穗结稻谷。',
    microQuiz: {
      promptChar: '秋',
      pinyin: 'qiū',
      word: '秋天',
      correctSide: 'right',
      explain: '「秋」是庄稼成熟金黄的季节，左边是头顶带小撇的禾木旁（禾）！',
    },
  },
  {
    id: 'sun-eye',
    title: '日字旁 vs 目字旁',
    left: {
      symbol: '日',
      name: '日字旁',
      strokes: '4画（中间1横）',
      meaning: '和太阳、时间、明暗有关',
      examples: [
        { char: '明', pinyin: 'míng', word: '明亮' },
        { char: '晴', pinyin: 'qíng', word: '晴天' },
        { char: '晚', pinyin: 'wǎn', word: '晚上' },
      ],
    },
    right: {
      symbol: '目',
      name: '目字旁',
      strokes: '5画（中间2横）',
      meaning: '和眼睛、看、睡觉有关',
      examples: [
        { char: '眼', pinyin: 'yǎn', word: '眼睛' },
        { char: '睡', pinyin: 'shuì', word: '睡觉' },
        { char: '眨', pinyin: 'zhǎ', word: '眨眼' },
      ],
    },
    visualDiff: '日字中间只有 1 横（一个太阳）；目字中间有 2 横（两只眼睛上下睫毛）。',
    rhyme: '日字一横晒太阳，目字两横眼睛亮。',
    microQuiz: {
      promptChar: '睁',
      pinyin: 'zhēng',
      word: '睁眼',
      correctSide: 'right',
      explain: '「睁」是把眼睛张开，左边是中间有两横的目字旁（目）！',
    },
  },
  {
    id: 'roof-bare-roof',
    title: '宝盖头 vs 秃宝盖',
    left: {
      symbol: '宀',
      name: '宝盖头',
      strokes: '3画（屋顶有烟囱点）',
      meaning: '和房子、家、室内有关',
      examples: [
        { char: '家', pinyin: 'jiā', word: '回家' },
        { char: '安', pinyin: 'ān', word: '平安' },
        { char: '宝', pinyin: 'bǎo', word: '宝贝' },
      ],
    },
    right: {
      symbol: '冖',
      name: '秃宝盖',
      strokes: '2画（屋顶平平无点）',
      meaning: '和覆盖、帽子、写字有关',
      examples: [
        { char: '写', pinyin: 'xiě', word: '写字' },
        { char: '军', pinyin: 'jūn', word: '解放军' },
        { char: '冠', pinyin: 'guān', word: '冠军' },
      ],
    },
    visualDiff: '宝盖头正上方有 1 个小点（像屋顶小烟囱）；秃宝盖光秃秃没有点。',
    rhyme: '宝盖头有顶住在家，秃宝盖没点盖上它。',
    microQuiz: {
      promptChar: '室',
      pinyin: 'shì',
      word: '教室',
      correctSide: 'left',
      explain: '「室」是房子里的房间，头顶是有小点的宝盖头（宀）！',
    },
  },
  {
    id: 'left-right-ear',
    title: '左耳旁 vs 右耳旁',
    left: {
      symbol: '阝(左)',
      name: '左耳旁',
      strokes: '2画（站在字左边）',
      meaning: '和山坡、台阶、阳光有关',
      examples: [
        { char: '阳', pinyin: 'yáng', word: '阳光' },
        { char: '院', pinyin: 'yuàn', word: '院子' },
        { char: '阶', pinyin: 'jiē', word: '台阶' },
      ],
    },
    right: {
      symbol: '阝(右)',
      name: '右耳旁',
      strokes: '2画（站在字右边）',
      meaning: '和城镇、邻居、地名有关',
      examples: [
        { char: '邻', pinyin: 'lín', word: '邻居' },
        { char: '都', pinyin: 'dū', word: '首都' },
        { char: '郊', pinyin: 'jiāo', word: '郊外' },
      ],
    },
    visualDiff: '长相一样，位置定意思：站左边叫左耳（山阜），站右边叫右耳（城邑）。',
    rhyme: '左耳在左爬山坡，右耳在右进城郭。',
    microQuiz: {
      promptChar: '邻',
      pinyin: 'lín',
      word: '邻居',
      correctSide: 'right',
      explain: '「邻」住在城里旁边的人家，耳朵在右边是右耳旁！',
    },
  },
  {
    id: 'shell-see',
    title: '贝字旁 vs 见字旁',
    left: {
      symbol: '贝',
      name: '贝字旁',
      strokes: '4画（下面撇·点）',
      meaning: '和钱财、买卖、珍贵有关',
      examples: [
        { char: '财', pinyin: 'cái', word: '财富' },
        { char: '购', pinyin: 'gòu', word: '购物' },
        { char: '贴', pinyin: 'tiē', word: '贴纸' },
      ],
    },
    right: {
      symbol: '见',
      name: '见字旁',
      strokes: '4画（下面撇·竖弯钩）',
      meaning: '和看见、观察、眼神有关',
      examples: [
        { char: '观', pinyin: 'guān', word: '观看' },
        { char: '觉', pinyin: 'jué', word: '觉得' },
        { char: '视', pinyin: 'shì', word: '电视' },
      ],
    },
    visualDiff: '贝字底下一撇一点像小贝壳；见字底下竖弯钩伸长腿走去看。',
    rhyme: '贝字点脚当钱花，见字弯钩看天下。',
    microQuiz: {
      promptChar: '观',
      pinyin: 'guān',
      word: '观察',
      correctSide: 'right',
      explain: '「观」是用眼睛仔细看，右边是竖弯钩的见字旁（见）！',
    },
  },
  {
    id: 'earth-jade',
    title: '提土旁 vs 王字旁',
    left: {
      symbol: '土',
      name: '提土旁',
      strokes: '3画（两横一竖）',
      meaning: '和泥土、大地、建筑有关',
      examples: [
        { char: '地', pinyin: 'dì', word: '土地' },
        { char: '坡', pinyin: 'pō', word: '山坡' },
        { char: '城', pinyin: 'chéng', word: '城市' },
      ],
    },
    right: {
      symbol: '王',
      name: '王字旁（斜玉旁）',
      strokes: '4画（三横一竖）',
      meaning: '和玉石、珍宝、漂亮球体有关',
      examples: [
        { char: '玩', pinyin: 'wán', word: '玩耍' },
        { char: '球', pinyin: 'qiú', word: '皮球' },
        { char: '珠', pinyin: 'zhū', word: '珍珠' },
      ],
    },
    visualDiff: '提土旁只有 2 横（底笔改提）；王字旁是 3 横（底笔改提，本义是玉）。',
    rhyme: '两横提土踩大地，三横斜玉藏珍宝。',
    microQuiz: {
      promptChar: '珠',
      pinyin: 'zhū',
      word: '珍珠',
      correctSide: 'right',
      explain: '「珠」像美玉一样圆润珍贵，左边是三横的王字旁（斜玉旁）！',
    },
  },
  {
    id: 'mouth-enclosure',
    title: '口字旁 vs 国字框',
    left: {
      symbol: '口',
      name: '口字旁',
      strokes: '3画（小方块在旁）',
      meaning: '和嘴巴、吃喝、声音有关',
      examples: [
        { char: '吃', pinyin: 'chī', word: '吃饭' },
        { char: '唱', pinyin: 'chàng', word: '唱歌' },
        { char: '吹', pinyin: 'chuī', word: '吹风' },
      ],
    },
    right: {
      symbol: '囗',
      name: '国字框',
      strokes: '3画（大框包住里面）',
      meaning: '和围墙、范围、国家有关',
      examples: [
        { char: '国', pinyin: 'guó', word: '国家' },
        { char: '园', pinyin: 'yuán', word: '公园' },
        { char: '圆', pinyin: 'yuán', word: '圆形' },
      ],
    },
    visualDiff: '口字小小张在边上；国字框像四面大围墙，把里面的字全部包住。',
    rhyme: '小小口字会唱歌，大大方框围家国。',
    microQuiz: {
      promptChar: '园',
      pinyin: 'yuán',
      word: '花园',
      correctSide: 'right',
      explain: '「园」是有围墙圈起来的花园/公园，外面是全包围的国字框（囗）！',
    },
  },
  {
    id: 'shelter-cliff',
    title: '广字旁 vs 厂字头',
    left: {
      symbol: '广',
      name: '广字旁',
      strokes: '3画（顶上有1点）',
      meaning: '和宽大房屋、商店有关',
      examples: [
        { char: '店', pinyin: 'diàn', word: '商店' },
        { char: '床', pinyin: 'chuáng', word: '小床' },
        { char: '座', pinyin: 'zuò', word: '座位' },
      ],
    },
    right: {
      symbol: '厂',
      name: '厂字头',
      strokes: '2画（顶上平平无点）',
      meaning: '和山崖、石头、厅堂有关',
      examples: [
        { char: '厅', pinyin: 'tīng', word: '客厅' },
        { char: '原', pinyin: 'yuán', word: '草原' },
        { char: '厚', pinyin: 'hòu', word: '厚重' },
      ],
    },
    visualDiff: '广字头上有 1 点（像房子屋脊）；厂字平平没有点（像山崖岩壁）。',
    rhyme: '广字加点盖商店，厂字无点像山岩。',
    microQuiz: {
      promptChar: '库',
      pinyin: 'kù',
      word: '车库',
      correctSide: 'left',
      explain: '「库」是停放车子和物品的屋子，头顶有小点是广字旁（广）！',
    },
  },
  {
    id: 'hand-inch',
    title: '又字旁 vs 寸字旁',
    left: {
      symbol: '又',
      name: '又字旁',
      strokes: '2画（横撇·捺）',
      meaning: '原像右手，和动作、朋友有关',
      examples: [
        { char: '友', pinyin: 'yǒu', word: '朋友' },
        { char: '双', pinyin: 'shuāng', word: '一双' },
        { char: '欢', pinyin: 'huān', word: '欢乐' },
      ],
    },
    right: {
      symbol: '寸',
      name: '寸字旁',
      strokes: '3画（横·竖钩·点）',
      meaning: '手腕量一寸，和法度、时间有关',
      examples: [
        { char: '对', pinyin: 'duì', word: '不对' },
        { char: '时', pinyin: 'shí', word: '时间' },
        { char: '过', pinyin: 'guò', word: '过来' },
      ],
    },
    visualDiff: '又字只有 2 画（交叉撇捺）；寸字有 3 画，多了一把竖钩和定位小点。',
    rhyme: '又字两画拉拉手，寸字三画守规矩。',
    microQuiz: {
      promptChar: '对',
      pinyin: 'duì',
      word: '对错',
      correctSide: 'right',
      explain: '「对」左边是又、右边是寸，右边用寸表示合乎标准才叫「对」！',
    },
  },
];
