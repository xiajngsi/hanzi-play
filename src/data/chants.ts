import type { ChantChar, ChantSection } from '../types/literacy';

function line(chars: string, pinyins: string[]): ChantChar[] {
  const arr = Array.from(chars);
  return arr.map((char, idx) => ({ char, pinyin: pinyins[idx] ?? '' }));
}

// 严格遵循专利 CN101441821A《汉字结构快速识字法》“三字一句、四句一段、上方注音”押韵识字经
export const PATENT_CHANTS: ChantSection[] = [
  {
    id: 1,
    title: '第一段 · 十字崖框与立刀',
    radicalIds: [1, 2, 3, 4],
    lines: [
      line('十千午', ['shí', 'qiān', 'wǔ']),
      line('厂厅原', ['chǎng', 'tīng', 'yuán']),
      line('区医匹', ['qū', 'yī', 'pǐ']),
      line('到别刻', ['dào', 'bié', 'kè']),
    ],
    explanation: '记牢十、厂、匚、刂四个两画起笔部首：十字辨方向，厂字遮山崖，三框盛器物，立刀善切分。',
  },
  {
    id: 2,
    title: '第二段 · 单人人头八与包',
    radicalIds: [5, 6, 7, 8],
    lines: [
      line('你他休', ['nǐ', 'tā', 'xiū']),
      line('从众全', ['cóng', 'zhòng', 'quán']),
      line('公分布', ['gōng', 'fēn', 'bù']),
      line('包勺句', ['bāo', 'sháo', 'jù']),
    ],
    explanation: '单人旁与人字头都和人有关，八字头代表公平分开，包字头像温暖怀抱把东西裹起来。',
  },
  {
    id: 3,
    title: '第三段 · 小几冰雪秃盖言',
    radicalIds: [9, 10, 11, 12],
    lines: [
      line('风吹机', ['fēng', 'chuī', 'jī']),
      line('冰冷凉', ['bīng', 'lěng', 'liáng']),
      line('写军农', ['xiě', 'jūn', 'nóng']),
      line('说话语', ['shuō', 'huà', 'yǔ']),
    ],
    explanation: '两点水像冰块代表寒冷，秃宝盖像平屋顶，言字旁专门负责说话、读诗和讲故事。',
  },
  {
    id: 4,
    title: '第四段 · 弯刀大力右手耳',
    radicalIds: [13, 14, 15, 16],
    lines: [
      line('切分剪', ['qiē', 'fēn', 'jiǎn']),
      line('动加油', ['dòng', 'jiā', 'yóu']),
      line('友双对', ['yǒu', 'shuāng', 'duì']),
      line('阳阴队', ['yáng', 'yīn', 'duì']),
    ],
    explanation: '刀字切东西，力字出力气，又字伸出右手交朋友，双耳旁左边山坡晒太阳、右边是小城。',
  },
  {
    id: 5,
    title: '第五段 · 碧水高山门与路',
    radicalIds: [17, 18, 19, 20],
    lines: [
      line('江河海', ['jiāng', 'hé', 'hǎi']),
      line('山峰岸', ['shān', 'fēng', 'àn']),
      line('问闪闯', ['wèn', 'shǎn', 'chuǎng']),
      line('远近进', ['yuǎn', 'jìn', 'jìn']),
    ],
    explanation: '三点水聚成江河海，山字旁连起峰岭岸；门里开口问、人闪、马闯，走之底带我们远近前进！',
  },
  {
    id: 6,
    title: '第六段 · 大地青草巧手大',
    radicalIds: [21, 22, 23, 24],
    lines: [
      line('地场城', ['dì', 'chǎng', 'chéng']),
      line('花草苗', ['huā', 'cǎo', 'miáo']),
      line('打拍拉', ['dǎ', 'pāi', 'lā']),
      line('天太奇', ['tiān', 'tài', 'qí']),
    ],
    explanation: '提土旁长出大地操场，草字头开出花草禾苗，提手旁会打拍拉抱，大字头撑起蓝天太阳。',
  },
  {
    id: 7,
    title: '第七段 · 巧工寸尺干与口',
    radicalIds: [25, 26, 27, 28],
    lines: [
      line('左巧空', ['zuǒ', 'qiǎo', 'kōng']),
      line('对过时', ['duì', 'guò', 'shí']),
      line('平年赶', ['píng', 'nián', 'gǎn']),
      line('吃喝唱', ['chī', 'hē', 'chàng']),
    ],
    explanation: '工字巧手做东西，寸字守时有分寸，干字平稳过新年，口字旁每天爱吃爱喝爱唱歌。',
  },
  {
    id: 8,
    title: '第八段 · 国框微小布巾行',
    radicalIds: [29, 30, 31, 32],
    lines: [
      line('国园回', ['guó', 'yuán', 'huí']),
      line('少尖光', ['shǎo', 'jiān', 'guāng']),
      line('帽帆布', ['mào', 'fān', 'bù']),
      line('行往很', ['xíng', 'wǎng', 'hěn']),
    ],
    explanation: '国字框围起祖国花园，小字头看微小闪光，巾字旁做帽子风帆，双人旁结伴出门行走。',
  },
  {
    id: 9,
    title: '第九段 · 萌宠美食彩光月',
    radicalIds: [33, 34, 35, 36],
    lines: [
      line('狗猫猴', ['gǒu', 'māo', 'hóu']),
      line('饭饱饼', ['fàn', 'bǎo', 'bǐng']),
      line('彩影形', ['cǎi', 'yǐng', 'xíng']),
      line('多夜梦', ['duō', 'yè', 'mèng']),
    ],
    explanation: '反犬旁是小动物好伙伴，食字旁香气扑鼻吃饱饭，三撇儿画彩虹光影，夕字旁陪弯月入梦。',
  },
  {
    id: 10,
    title: '第十段 · 竖心宝盖广与女',
    radicalIds: [37, 38, 39, 40],
    lines: [
      line('快怕情', ['kuài', 'pà', 'qíng']),
      line('家安宝', ['jiā', 'ān', 'bǎo']),
      line('床店座', ['chuáng', 'diàn', 'zuò']),
      line('妈奶好', ['mā', 'nǎi', 'hǎo']),
    ],
    explanation: '竖心旁藏着喜怒哀乐，宝盖头和广字旁建起温馨家屋，女字旁记录最爱的妈妈奶奶。',
  },
  {
    id: 11,
    title: '第十一段 · 幼子彩丝骏马弓',
    radicalIds: [41, 42, 43, 44],
    lines: [
      line('孩学字', ['hái', 'xué', 'zì']),
      line('红绿纸', ['hóng', 'lǜ', 'zhǐ']),
      line('马骑驾', ['mǎ', 'qí', 'jià']),
      line('张弯强', ['zhāng', 'wān', 'qiáng']),
    ],
    explanation: '子字旁爱学习，绞丝旁织出红绿彩纸，马字旁草原飞驰，弓字旁弯曲有弹性。',
  },
  {
    id: 12,
    title: '第十二段 · 屋尾自己火苗木',
    radicalIds: [45, 46, 47, 48],
    lines: [
      line('尾屋层', ['wěi', 'wū', 'céng']),
      line('记改起', ['jì', 'gǎi', 'qǐ']),
      line('热照煮', ['rè', 'zhào', 'zhǔ']),
      line('林树桥', ['lín', 'shù', 'qiáo']),
    ],
    explanation: '四点底是锅底跳动的小火苗，能把水烧热、饭煮熟；木字旁手拉手长成大树林！',
  },
  {
    id: 13,
    title: '第十三段 · 美玉小车小卫日',
    radicalIds: [49, 50, 51, 52],
    lines: [
      line('玩球班', ['wán', 'qiú', 'bān']),
      line('轮轻转', ['lún', 'qīng', 'zhuǎn']),
      line('我成戏', ['wǒ', 'chéng', 'xì']),
      line('明晴早', ['míng', 'qíng', 'zǎo']),
    ],
    explanation: '王字旁像美玉圆球，车字旁滚着车轮轻快转，戈字旁守护成长，日字旁带来晴朗清晨。',
  },
  {
    id: 14,
    title: '第十四段 · 贝壳大眼明月牛',
    radicalIds: [53, 54, 55, 56],
    lines: [
      line('财贵买', ['cái', 'guì', 'mǎi']),
      line('观觉视', ['guān', 'jué', 'shì']),
      line('朋脸脚', ['péng', 'liǎn', 'jiǎo']),
      line('物特牵', ['wù', 'tè', 'qiān']),
    ],
    explanation: '贝字旁是古代宝贝钱币，见字旁睁大眼观察世界，月字旁既管月亮也管身体，牛字旁认识万千事物。',
  },
  {
    id: 15,
    title: '第十五段 · 手掌小斧教鞭歌',
    radicalIds: [57, 58, 59, 60],
    lines: [
      line('看拿掌', ['kàn', 'ná', 'zhǎng']),
      line('听近新', ['tīng', 'jìn', 'xīn']),
      line('放收教', ['fàng', 'shōu', 'jiāo']),
      line('吹歌欢', ['chuī', 'gē', 'huān']),
    ],
    explanation: '手字底能看能拿还能鼓掌，反文旁代表教书与收拾，欠字旁张嘴吹气唱欢歌。',
  },
  {
    id: 16,
    title: '第十六段 · 春风火光心意旗',
    radicalIds: [61, 62, 63, 64],
    lines: [
      line('风飘刮', ['fēng', 'piāo', 'guā']),
      line('灯烧炒', ['dēng', 'shāo', 'chǎo']),
      line('想思念', ['xiǎng', 'sī', 'niàn']),
      line('旗旅旁', ['qí', 'lǚ', 'páng']),
    ],
    explanation: '风字吹动树叶，火字点亮台灯炒好菜，心字底装着思念与思考，方字旁举旗去旅行。',
  },
  {
    id: 17,
    title: '第十七段 · 小门祝福清泉文',
    radicalIds: [65, 66, 67, 68],
    lines: [
      line('房扇所', ['fáng', 'shàn', 'suǒ']),
      line('礼祝福', ['lǐ', 'zhù', 'fú']),
      line('泉永求', ['quán', 'yǒng', 'qiú']),
      line('这纹齐', ['zhè', 'wén', 'qí']),
    ],
    explanation: '户字头推开小房门，示字旁一点送祝福，水字底涌出清甜泉水，文字旁写出工整好文章。',
  },
  {
    id: 18,
    title: '第十八段 · 坚石亮眼稻田禾',
    radicalIds: [69, 70, 71, 72],
    lines: [
      line('破碗硬', ['pò', 'wǎn', 'yìng']),
      line('眼睛睡', ['yǎn', 'jīng', 'shuì']),
      line('男画界', ['nán', 'huà', 'jiè']),
      line('秋种香', ['qiū', 'zhòng', 'xiāng']),
    ],
    explanation: '石字旁硬邦邦，目字旁亮晶晶，田字旁画格子，禾木旁弯腰飘来秋收稻谷香。',
  },
  {
    id: 19,
    title: '第十九段 · 闪金飞鸟新衣康',
    radicalIds: [73, 74, 75, 76],
    lines: [
      line('钱铁钟', ['qián', 'tiě', 'zhōng']),
      line('鸡鸭鹅', ['jī', 'yā', 'é']),
      line('裙裤被', ['qún', 'kù', 'bèi']),
      line('病疼痛', ['bìng', 'téng', 'tòng']),
    ],
    explanation: '金字旁亮闪闪造钟表地铁，鸟字旁认识鸡鸭鹅，衣字旁两点缝裙裤，病字头提醒多休息保健康。',
  },
  {
    id: 20,
    title: '第二十段 · 昆虫翠竹跑跳雨',
    radicalIds: [77, 78, 79, 80],
    lines: [
      line('蛙蚂蚁', ['wā', 'mǎ', 'yǐ']),
      line('笔笑算', ['bǐ', 'xiào', 'suàn']),
      line('跑跳踢', ['pǎo', 'tiào', 'tī']),
      line('雪雷雾', ['xuě', 'léi', 'wù']),
    ],
    explanation: '虫字旁认识蛙蚂蚁，竹字头拿笔笑哈哈，足字旁跑跳踢皮球，雨字头看懂雪雷雾！',
  },
];
