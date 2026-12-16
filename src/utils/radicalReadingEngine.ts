import type {
  BedtimeStory,
  CharacterItem,
  RadicalItem,
  RadicalMicroReading,
  StorySentence,
  StoryToken,
} from '../types/literacy';
import { RADICALS_80, RADICAL_BY_ID } from '../data/radicals80';
import { DAILY_800_CHARACTERS, DAILY_CHAR_BY_CHAR, getCharactersForRadical } from '../data/characters300';
import { CURATED_BEDTIME_STORIES } from '../data/curatedStories';

const PUNCTUATION_REGEX = /^[，。！？、：；“”‘’「」『』《》（）…—,.!?;:"'()\-·\s]$/;

// Compact tone-marked pinyin lookup for common glue/connecting & radical-naming characters
const COMMON_PINYIN_ENTRIES: Record<string, string> = {
  小: 'xiǎo', 大: 'dà', 一: 'yī', 二: 'èr', 三: 'sān', 四: 'sì', 五: 'wǔ', 六: 'liù', 七: 'qī', 八: 'bā',
  九: 'jiǔ', 十: 'shí', 个: 'gè', 只: 'zhī', 条: 'tiáo', 朵: 'duǒ', 棵: 'kē', 颗: 'kē', 把: 'bǎ', 片: 'piàn',
  的: 'de', 了: 'le', 在: 'zài', 是: 'shì', 有: 'yǒu', 和: 'hé', 与: 'yǔ', 也: 'yě', 都: 'dōu', 不: 'bù',
  就: 'jiù', 这: 'zhè', 那: 'nà', 我: 'wǒ', 你: 'nǐ', 他: 'tā', 她: 'tā', 它: 'tā', 们: 'men', 爱: 'ài',
  欢: 'huān', 喜: 'xǐ', 乐: 'lè', 开: 'kāi', 心: 'xīn', 笑: 'xiào', 说: 'shuō', 看: 'kàn', 听: 'tīng', 走: 'zǒu',
  跑: 'pǎo', 来: 'lái', 去: 'qù', 上: 'shàng', 下: 'xià', 中: 'zhōng', 里: 'lǐ', 外: 'wài', 前: 'qián', 后: 'hòu',
  边: 'biān', 好: 'hǎo', 真: 'zhēn', 很: 'hěn', 太: 'tài', 美: 'měi', 暖: 'nuǎn', 亮: 'liàng', 甜: 'tián', 香: 'xiāng',
  轻: 'qīng', 清: 'qīng', 晴: 'qíng', 青: 'qīng', 绿: 'lǜ', 红: 'hóng', 白: 'bái', 蓝: 'lán', 黄: 'huáng', 金: 'jīn',
  圆: 'yuán', 天: 'tiān', 地: 'dì', 山: 'shān', 水: 'shuǐ', 河: 'hé', 江: 'jiāng', 湖: 'hú', 海: 'hǎi', 溪: 'xī',
  池: 'chí', 树: 'shù', 林: 'lín', 森: 'sēn', 木: 'mù', 桥: 'qiáo', 枝: 'zhī', 叶: 'yè', 花: 'huā', 草: 'cǎo',
  苗: 'miáo', 芽: 'yá', 果: 'guǒ', 桃: 'táo', 杏: 'xìng', 梨: 'lí', 鸟: 'niǎo', 鸡: 'jī', 鸭: 'yā', 鹅: 'é',
  鱼: 'yú', 蛙: 'wā', 虫: 'chóng', 蝶: 'dié', 蜂: 'fēng', 蚁: 'yǐ', 兔: 'tù', 猫: 'māo', 狗: 'gǒu', 马: 'mǎ',
  牛: 'niú', 羊: 'yáng', 鹿: 'lù', 猴: 'hóu', 熊: 'xióng', 风: 'fēng', 雨: 'yǔ', 雪: 'xuě', 云: 'yún', 雷: 'léi',
  电: 'diàn', 露: 'lù', 雾: 'wù', 阳: 'yáng', 光: 'guāng', 星: 'xīng', 月: 'yuè', 日: 'rì', 早: 'zǎo', 晚: 'wǎn',
  春: 'chūn', 夏: 'xià', 秋: 'qiū', 冬: 'dōng', 晨: 'chén', 夜: 'yè', 门: 'mén', 窗: 'chuāng', 房: 'fáng', 屋: 'wū',
  家: 'jiā', 院: 'yuàn', 村: 'cūn', 路: 'lù', 街: 'jiē', 园: 'yuán', 校: 'xiào', 书: 'shū', 纸: 'zhǐ', 笔: 'bǐ',
  画: 'huà', 字: 'zì', 词: 'cí', 句: 'jù', 诗: 'shī', 歌: 'gē', 声: 'shēng', 音: 'yīn', 话: 'huà', 语: 'yǔ',
  读: 'dú', 写: 'xiě', 讲: 'jiǎng', 问: 'wèn', 答: 'dá', 唱: 'chàng', 喊: 'hǎn', 叫: 'jiào', 吹: 'chuī', 喝: 'hē',
  吃: 'chī', 咬: 'yǎo', 拍: 'pāi', 打: 'dǎ', 拉: 'lā', 推: 'tuī', 抱: 'bào', 提: 'tí', 找: 'zhǎo', 拿: 'ná',
  洗: 'xǐ', 游: 'yóu', 跳: 'tiào', 跃: 'yuè', 踩: 'cǎi', 踢: 'tī', 蹦: 'bèng', 爬: 'pá', 飞: 'fēi', 落: 'luò',
  照: 'zhào', 映: 'yìng', 闪: 'shǎn', 闯: 'chuǎng', 闲: 'xián', 闭: 'bì', 间: 'jiān', 闻: 'wén', 休: 'xiū', 息: 'xī',
  想: 'xiǎng', 念: 'niàn', 忘: 'wàng', 怕: 'pà', 忙: 'máng', 急: 'jí', 情: 'qíng', 意: 'yì', 思: 'sī', 感: 'gǎn',
  妈: 'mā', 爸: 'bà', 爷: 'yé', 奶: 'nǎi', 姐: 'jiě', 妹: 'mèi', 哥: 'gē', 弟: 'dì', 娃: 'wá', 孩: 'hái',
  朋: 'péng', 友: 'yǒu', 伴: 'bàn', 师: 'shī', 宝: 'bǎo', 贝: 'bèi', 起: 'qǐ', 坐: 'zuò', 站: 'zhàn', 睡: 'shuì',
  梦: 'mèng', 醒: 'xǐng', 穿: 'chuān', 戴: 'dài', 饭: 'fàn', 菜: 'cài', 汤: 'tāng', 糖: 'táng', 茶: 'chá', 火: 'huǒ',
  灯: 'dēng', 烧: 'shāo', 烤: 'kǎo', 炒: 'chǎo', 烟: 'yān', 炉: 'lú', 灿: 'càn', 烂: 'làn', 焰: 'yàn', 土: 'tǔ',
  坡: 'pō', 块: 'kuài', 城: 'chéng', 墙: 'qiáng', 堆: 'duī', 埋: 'mái', 坑: 'kēng', 坛: 'tán', 场: 'chǎng', 眼: 'yǎn',
  睛: 'jīng', 眉: 'méi', 眨: 'zhǎ', 盯: 'dīng', 瞧: 'qiáo', 望: 'wàng', 盼: 'pàn', 瞄: 'miáo', 眯: 'mī', 呀: 'ya',
  啊: 'a', 吧: 'ba', 吗: 'ma', 呢: 'ne', 啦: 'la', 哇: 'wa', 偏: 'piān', 旁: 'páng', 藏: 'cáng', 着: 'zhe',
  满: 'mǎn', 整: 'zhěng', 每: 'měi', 像: 'xiàng', 给: 'gěi', 让: 'ràng', 到: 'dào', 从: 'cóng', 向: 'xiàng', 为: 'wèi',
  对: 'duì', 陪: 'péi', 帮: 'bāng', 记: 'jì', 住: 'zhù', 认: 'rèn', 识: 'shí', 懂: 'dǒng', 会: 'huì', 能: 'néng',
  要: 'yào', 得: 'de', 过: 'guò', 现: 'xiàn', 发: 'fā', 今: 'jīn', 慢: 'màn', 快: 'kuài', 软: 'ruǎn', 滑: 'huá',
  静: 'jìng', 响: 'xiǎng', 妙: 'miào', 常: 'cháng', 变: 'biàn', 成: 'chéng', 排: 'pái', 队: 'duì', 串: 'chuàn', 组: 'zǔ',
  玩: 'wán', 捉: 'zhuō', 迷: 'mí', 猜: 'cāi', 秘: 'mì', 密: 'mì', 事: 'shì', 故: 'gù', 温: 'wēn', 柔: 'róu',
  招: 'zhāo', 摇: 'yáo', 飘: 'piāo', 洒: 'sǎ', 流: 'liú', 滴: 'dī', 溅: 'jiàn', 泡: 'pào', 波: 'bō', 浪: 'làng',
  沙: 'shā', 滩: 'tān', 泥: 'ní', 船: 'chuán', 伞: 'sǎn', 檐: 'yán', 铃: 'líng', 铛: 'dāng', 叮: 'dīng', 咚: 'dōng',
  哗: 'huā', 啾: 'jiū', 喳: 'zhā', 咕: 'gū', 呱: 'guā', 知: 'zhī', 道: 'dào', 见: 'jiàn', 面: 'miàn', 礼: 'lǐ',
  貌: 'mào', 谢: 'xiè', 请: 'qǐng', 许: 'xǔ', 愿: 'yuàn', 诉: 'sù', 访: 'fǎng', 课: 'kè', 谁: 'shuí', 试: 'shì',
  哪: 'nǎ', 些: 'xiē', 身: 'shēn', 体: 'tǐ', 健: 'jiàn', 康: 'kāng', 伙: 'huǒ', 仔: 'zǐ', 细: 'xì', 伸: 'shēn',
  弯: 'wān', 腰: 'yāo', 头: 'tóu', 脸: 'liǎn', 嘴: 'zuǐ', 巴: 'ba', 手: 'shǒu', 脚: 'jiǎo', 步: 'bù', 远: 'yuǎn',
  近: 'jìn', 高: 'gāo', 低: 'dī', 长: 'cháng', 短: 'duǎn', 新: 'xīn', 旧: 'jiù', 多: 'duō', 少: 'shǎo', 齐: 'qí',
  迎: 'yíng', 送: 'sòng', 追: 'zhuī', 赶: 'gǎn', 遇: 'yù', 采: 'cǎi', 摘: 'zhāi', 种: 'zhòng', 浇: 'jiāo', 晒: 'shài',
  晾: 'liàng', 枕: 'zhěn', 盖: 'gài', 被: 'bèi', 窝: 'wō', 安: 'ān', 阵: 'zhèn', 缕: 'lǚ', 束: 'shù', 群: 'qún',
  双: 'shuāng', 扇: 'shàn', 座: 'zuò', 跟: 'gēn', 带: 'dài', 领: 'lǐng', 指: 'zhǐ', 点: 'diǎn', 顺: 'shùn', 溜: 'liū',
  韵: 'yùn', 哈: 'hā', 嘻: 'xī', 乖: 'guāi', 巧: 'qiǎo', 棒: 'bàng', 动: 'dòng', 物: 'wù', 植: 'zhí', 然: 'rán',
  世: 'shì', 界: 'jiè', 彩: 'cǎi', 虹: 'hóng', 霞: 'xiá', 夕: 'xī', 暮: 'mù', 影: 'yǐng', 舞: 'wǔ', 摆: 'bǎi',
  挥: 'huī', 握: 'wò', 扶: 'fú', 接: 'jiē', 递: 'dì', 举: 'jǔ', 扛: 'káng', 挂: 'guà', 贴: 'tiē', 剪: 'jiǎn',
  折: 'zhé', 叠: 'dié', 装: 'zhuāng', 珠: 'zhū', 凉: 'liáng', 冰: 'bīng', 冷: 'lěng', 冻: 'dòng', 热: 'rè', 舒: 'shū',
  服: 'fu', 干: 'gān', 净: 'jìng', 漂: 'piào', 洁: 'jié', 鲜: 'xiān', 嫩: 'nèn', 翠: 'cuì', 茂: 'mào', 盛: 'shèng',
  丰: 'fēng', 收: 'shōu', 熟: 'shú', 饱: 'bǎo', 饿: 'è', 渴: 'kě', 饮: 'yǐn', 尝: 'cháng', 品: 'pǐn', 味: 'wèi',
  酸: 'suān', 苦: 'kǔ', 辣: 'là', 咸: 'xián', 喷: 'pēn', 扑: 'pū', 鼻: 'bí', 关: 'guān', 诀: 'jué', 牢: 'láo',
  // Radical-naming, template & meaning-tag vocabulary
  生: 'shēng', 活: 'huó', 放: 'fàng', 进: 'jìn', 出: 'chū', 再: 'zài', 厂: 'chǎng', 底: 'dǐ', 框: 'kuāng', 单: 'dān',
  竖: 'shù', 横: 'héng', 撇: 'piě', 折文: 'zhé', 宝盖: 'bǎo', 秃: 'tū', 穴: 'xué', 广: 'guǎng', 病: 'bìng', 尸: 'shī',
  户: 'hù', 建: 'jiàn', 绞: 'jiǎo', 丝: 'sī', 反: 'fǎn', 犬: 'quǎn', 示: 'shì', 衣: 'yī', 食: 'shí', 贝壳: 'bèi',
  页: 'yè', 欠: 'qiàn', 斤: 'jīn', 戈: 'gē', 车: 'chē', 舟: 'zhōu', 皿: 'mǐn', 禾: 'hé', 竹: 'zhú', 刀: 'dāo',
  立: 'lì', 弓: 'gōng', 矢: 'shǐ', 酉: 'yǒu', 采字: 'cǎi', 瓦: 'wǎ', 玉: 'yù', 王: 'wáng', 石: 'shí', 田: 'tián',
  耳: 'ěr', 舌: 'shé', 牙: 'yá', 齿: 'chǐ', 骨: 'gǔ', 革: 'gé', 韦: 'wéi', 羽: 'yǔ', 佳: 'jiā', 隹: 'zhuī',
  青色: 'qīng', 音符: 'yīn', 鬼: 'guǐ', 麦: 'mài', 麻: 'má', 黑: 'hēi', 龙: 'lóng', 龟: 'guī', 崖: 'yá', 洞: 'dòng',
  器: 'qì', 具: 'jù', 兵: 'bīng', 武: 'wǔ', 财: 'cái', 钱: 'qián', 富: 'fù', 织: 'zhī', 线: 'xiàn', 布: 'bù',
  衣裳: 'yī', 病痛: 'bìng', 痛: 'tòng', 居: 'jū', 住处: 'zhù', 处: 'chù', 建屋: 'jiàn', 行: 'xíng', 步履: 'bù',
  道途: 'dào', 途: 'tú', 祭: 'jì', 福: 'fú', 祝: 'zhù', 农: 'nóng', 耕: 'gēng', 粮: 'liáng', 谷: 'gǔ', 米: 'mǐ',
  兽: 'shòu', 禽: 'qín', 飞鸟: 'fēi', 昆: 'kūn', 金属: 'jīn', 属: 'shǔ', 铜: 'tóng', 铁: 'tiě', 矿: 'kuàng',
  山坡: 'shān', 丘: 'qiū', 陵: 'líng', 城邦: 'chéng', 邦: 'bāng', 乡: 'xiāng', 邑: 'yì', 阜: 'fù', 右: 'yòu', 左: 'zuǒ',
  四点: 'sì', 两点: 'liǎng', 冰冷: 'bīng', 烈: 'liè', 烹: 'pēng', 煮: 'zhǔ', 蒸: 'zhēng', 盖子: 'gài', 顶: 'dǐng',
  罩: 'zhào', 包: 'bāo', 裹: 'guǒ', 围: 'wéi', 框住: 'kuāng', 护: 'hù', 遮: 'zhē', 挡: 'dǎng', 庇: 'bì', 荫: 'yīn',
  压: 'yā', 历: 'lì', 原: 'yuán', 厅: 'tīng', 厨: 'chú', 厦: 'shà', 厚: 'hòu', 厕: 'cè', 厢: 'xiāng',
  // Radical component Unicode glyphs (only those not already defined above)
  '亻': 'rén', '氵': 'shuǐ', '扌': 'shǒu', '讠': 'yán', '艹': 'cǎo', '忄': 'xīn', '⻊': 'zú', '纟': 'sī',
  '饣': 'shí', '钅': 'jīn', '犭': 'quǎn', '礻': 'shì', '衤': 'yī', '阝': 'fù', '辶': 'chuò', '廴': 'yǐn',
  '冫': 'bīng', '灬': 'huǒ', '宀': 'mián', '冖': 'mì', '疒': 'nè', '刂': 'dāo', '力': 'lì', '卩': 'jié',
  '彳': 'chì', '攵': 'pū', '彡': 'shān', '巾': 'jīn', '⺮': 'zhú', '牜': 'niú', '𤣩': 'yù',
  '罒': 'wǎng', '虍': 'hū', '又': 'yòu', '寸': 'cùn', '子': 'zǐ', '女': 'nǚ', '囗': 'wéi',
  '工': 'gōng', '己': 'jǐ', '幺': 'yāo', '弋': 'yì', '彐': 'jì', '支': 'zhī', '文': 'wén', '斗': 'dǒu',
  '方': 'fāng', '止': 'zhǐ', '歹': 'dǎi', '殳': 'shū', '毋': 'wú', '比': 'bǐ', '毛': 'máo', '氏': 'shì',
  '气': 'qì', '爪': 'zhǎo', '爫': 'zhǎo', '父': 'fù', '爿': 'qiáng', '玄': 'xuán', '瓜': 'guā', '甘': 'gān',
  '用': 'yòng', '皮': 'pí', '目': 'mù', '矛': 'máo', '缶': 'fǒu', '网': 'wǎng', '老': 'lǎo', '而': 'ér',
  '耒': 'lěi', '肉': 'ròu', '臣': 'chén', '自': 'zì', '至': 'zhì', '臼': 'jiù', '舛': 'chuǎn', '艮': 'gèn',
  '色': 'sè', '血': 'xuè', '西': 'xī', '角': 'jiǎo', '豆': 'dòu', '豕': 'shǐ', '赤': 'chì', '足': 'zú',
  '辛': 'xīn', '辰': 'chén', '隶': 'lì', '非': 'fēi', '首': 'shǒu', '髟': 'biāo', '鬯': 'chàng', '鬲': 'lì',
  '黍': 'shǔ', '鼓': 'gǔ', '鼠': 'shǔ', '勹': 'bāo', '匕': 'bǐ', '匚': 'fāng', '卜': 'bǔ', '厶': 'sī',
  '冂': 'jiōng', '几': 'jǐ', '凵': 'kǎn', '人': 'rén', '儿': 'ér', '入': 'rù', '⺡': 'shuǐ', '⺘': 'shǒu',
  '⺾': 'cǎo', '⻌': 'chuò', '⻖': 'fù', '⻏': 'yì', '⺼': 'ròu', '⺣': 'huǒ', '⺗': 'xīn', '⺖': 'xīn',
  '⺩': 'yù', '⺭': 'shì', '⻂': 'yī', '⺧': 'niú', '⺳': 'wǎng', '⺶': 'yáng', '⺹': 'lǎo', '⻃': 'xī',
  '⻅': 'jiàn', '⻈': 'yán', '⻉': 'bèi', '⻋': 'chē', '⻍': 'chuò', '⻕': 'jīn', '⻙': 'wéi', '⻚': 'yè',
  '⻛': 'fēng', '⻜': 'fēi', '⻠': 'shí', '⻢': 'mǎ', '⻥': 'yú', '⻦': 'niǎo', '⻨': 'mài', '⻩': 'huáng',
  '⻬': 'qí', '⻮': 'chǐ', '⻰': 'lóng', '⻳': 'guī', '斜': 'xié', '钩': 'gōu',
};

let cachedPinyinDict: Map<string, string> | null = null;

function getPinyinDict(): Map<string, string> {
  if (cachedPinyinDict) return cachedPinyinDict;
  const map = new Map<string, string>();

  // 1. Seed from compact common pinyin map (single chars only)
  for (const [ch, py] of Object.entries(COMMON_PINYIN_ENTRIES)) {
    if (Array.from(ch).length === 1) {
      map.set(ch, py);
    }
  }
  // 2. Seed from curated bedtime stories (context-accurate tone pinyin)
  for (const story of CURATED_BEDTIME_STORIES) {
    for (const sentence of story.sentences) {
      for (const tk of sentence.tokens) {
        if (!tk.isPunctuation && tk.pinyin && !map.has(tk.char)) {
          map.set(tk.char, tk.pinyin);
        }
      }
    }
  }
  // 3. Seed from all 800 daily characters
  for (const item of DAILY_800_CHARACTERS) {
    map.set(item.char, item.pinyin);
  }
  // 4. Seed from all 80 radicals' symbols, examples & trains
  for (const r of RADICALS_80) {
    const firstSyllable = r.pinyin.trim().split(/\s+/)[0] || '';
    if (Array.from(r.symbol).length === 1 && firstSyllable && !map.has(r.symbol)) {
      map.set(r.symbol, firstSyllable);
    }
    for (const ex of r.examples) {
      map.set(ex.char, ex.pinyin);
    }
    for (const tr of r.train) {
      if (!map.has(tr.char)) {
        map.set(tr.char, tr.pinyin);
      }
    }
  }

  cachedPinyinDict = map;
  return map;
}

function tokenizeSentence(
  text: string,
  targetSet: Set<string>,
  overrides?: Record<string, string>
): StorySentence {
  const dict = getPinyinDict();
  const tokens: StoryToken[] = Array.from(text).map((char) => {
    const isPunctuation = PUNCTUATION_REGEX.test(char);
    if (isPunctuation) {
      return { char, pinyin: '', isTarget: false, isPunctuation: true };
    }
    const pinyin = overrides?.[char] ?? dict.get(char) ?? '';
    return {
      char,
      pinyin,
      isTarget: targetSet.has(char),
      isPunctuation: false,
    };
  });
  return { text, tokens };
}

interface CuratedRadicalStoryTemplate {
  title: string;
  lines: string[];
  parentQuestion: string;
  pinyinOverrides?: Record<string, string>;
}

// Handcrafted poetic micro-stories keyed by radical symbol so ID order never drifts
const CURATED_RADICAL_STORIES: Record<string, CuratedRadicalStoryTemplate> = {
  '氵': {
    title: '小河边的水泡泡',
    lines: [
      '清晨小溪水清清，江河湖海亮晶晶。',
      '小鸭游进清池里，洗洗羽毛真开心。',
      '微风吹起小波浪，水花溅在沙滩上。',
      '三点水字都爱水，读完故事记得牢！',
    ],
    parentQuestion: '故事里哪些字带着三点水“氵”？它们为什么都和水有关呢？',
    pinyinOverrides: { 晶: 'jīng' },
  },
  '木': {
    title: '小树林的秘密',
    lines: [
      '春风吹绿小树林，桃树杏树开满花。',
      '小鸟站在树枝上，对着木桥唱新歌。',
      '果园结出大甜果，树叶沙沙轻轻摇。',
      '木字旁字像小树，树木果子一家亲！',
    ],
    parentQuestion: '数一数短文里有几个带“木”字旁的字，家里还有什么东西是木头做的？',
  },
  '口': {
    title: '会唱歌的小嘴巴',
    lines: [
      '早起开口问声好，小鸟枝头叽喳叫。',
      '吃块甜瓜喝口水，吹吹泡泡哈哈笑。',
      '唱歌朗读声音亮，听听故事真快乐。',
      '口字旁字用嘴做，张开小口大声读！',
    ],
    parentQuestion: '做一做“吃、喝、吹、唱、笑”的动作，看看是不是都要用到嘴巴呀？',
    pinyinOverrides: { 叽: 'jī' },
  },
  '扌': {
    title: '能干的小手掌',
    lines: [
      '一双小手真能干，拍拍皮球打打鼓。',
      '拉拉小手排好队，推开大门找朋友。',
      '抱抱妈妈提篮子，折纸画画真灵巧。',
      '提手旁字用手做，动手一试记得牢！',
    ],
    parentQuestion: '请孩子一边读一边用小手做出“拍、打、拉、推、抱”的动作吧！',
    pinyinOverrides: { 球: 'qiú', 鼓: 'gǔ', 篮: 'lán', 灵: 'líng' },
  },
  '讠': {
    title: '礼貌小话筒',
    lines: [
      '见面说话讲礼貌，请问谢谢常挂嘴。',
      '老师讲课细心听，读诗认字声音甜。',
      '许个愿望诉心声，好词好句记心间。',
      '言字旁字爱说话，张口表达真大方！',
    ],
    parentQuestion: '故事里出现了哪些懂礼貌的词语？找找它们里面的“讠”言字旁。',
  },
  '艹': {
    title: '春天的花草园',
    lines: [
      '春雨洒满绿草地，青青小苗冒新芽。',
      '红花黄花满园开，苹果草莓香又甜。',
      '蝴蝶飞进花丛里，露珠落在草叶上。',
      '草字头字爱自然，花草树木绿油油！',
    ],
    parentQuestion: '你在公园里见过哪些草字头的花花草草或水果蔬菜呢？',
    pinyinOverrides: { 冒: 'mào', 莓: 'méi', 丛: 'cóng', 油: 'yóu', 苹: 'píng' },
  },
  '亻': {
    title: '我的好伙伴',
    lines: [
      '清晨我和小伙伴，一起走在小路上。',
      '你帮我来他陪你，互相照顾真温暖。',
      '累了树下休一休，身体健康笑哈哈。',
      '单人旁字像小人，朋友相伴乐融融！',
    ],
    parentQuestion: '单人旁“亻”像一个侧身站着的小人，你还认识哪些带单人旁的字？',
    pinyinOverrides: { 互: 'hù', 相: 'xiāng', 照: 'zhào', 顾: 'gù', 累: 'lèi', 融: 'róng' },
  },
  '日': {
    title: '暖暖的太阳公公',
    lines: [
      '早上太阳亮堂堂，晴天暖光照小房。',
      '春天开花夏天暖，明月星星晚来伴。',
      '晒晒被子真舒服，清晨早读精神好。',
      '日字旁字带阳光，时间天气都能帮！',
    ],
    parentQuestion: '看看“早、晴、暖、明、春、晚”，它们和太阳或时间有什么关系呢？',
    pinyinOverrides: { 堂: 'táng', 精: 'jīng', 神: 'shén' },
  },
  '门': {
    title: '大门里的故事',
    lines: [
      '推开大门问声好，门里有人闪一下。',
      '小马好奇往里闯，听见门间歌声扬。',
      '傍晚轻轻闭上门，屋里暖灯亮堂堂。',
      '门字框字像两扇，里面藏字真有趣！',
    ],
    parentQuestion: '门里有“口”是“问”，门里有“人”是“闪”，门里有“马”是什么字呢？',
    pinyinOverrides: { 奇: 'qí', 往: 'wǎng', 扬: 'yáng', 傍: 'bàng', 趣: 'qù', 堂: 'táng' },
  },
  '火': {
    title: '暖暖的小灯火',
    lines: [
      '夜里点亮小台灯，暖暖火光映屋中。',
      '厨房炒菜香喷喷，烤个红薯甜滋滋。',
      '烟花绽放真灿烂，冬天烤火暖融融。',
      '火字旁字暖洋洋，用火安全记心上！',
    ],
    parentQuestion: '厨房和生活里，哪些字因为和火、热、光有关而带着“火”字旁？',
    pinyinOverrides: { 台: 'tái', 厨: 'chú', 薯: 'shǔ', 滋: 'zī', 绽: 'zhàn', 放: 'fàng', 洋: 'yáng', 全: 'quán', 融: 'róng' },
  },
  '忄': {
    title: '心情小晴雨表',
    lines: [
      '开心快乐笑眯眯，懂得礼貌人人夸。',
      '遇到难题别慌忙，不怕困难慢慢想。',
      '轻轻记住好心情，温柔陪伴最安心。',
      '竖心旁字管心情，快乐成长每一天！',
    ],
    parentQuestion: '今天你的心情怎么样？故事里哪些竖心旁的字和心情有关呢？',
    pinyinOverrides: { 夸: 'kuā', 难: 'nán', 题: 'tí', 别: 'bié', 慌: 'huāng', 困: 'kùn' },
  },
  '女': {
    title: '温暖的妈妈和姐妹',
    lines: [
      '妈妈微笑真温柔，奶奶讲起老故事。',
      '姐姐牵着小妹妹，一起唱歌真好看。',
      '一家相亲又相爱，美好日子甜如蜜。',
      '女字旁字真亲切，家里的爱暖心间！',
    ],
    parentQuestion: '找找故事里的“妈、奶、姐、妹、好”，它们都有哪一个共同偏旁？',
    pinyinOverrides: { 牵: 'qiān', 蜜: 'mì', 切: 'qiè' },
  },
  '⻊': {
    title: '爱运动的小脚丫',
    lines: [
      '穿上小鞋去跑步，蹦蹦跳跳真欢喜。',
      '草地上面踢足球，踩着小路向前走。',
      '跃过小沟拍拍手，天天运动身体棒。',
      '足字旁字用脚做，迈开大步向前冲！',
    ],
    parentQuestion: '站起来做一做“跑、跳、踢、踩、跃”，感受一下足字旁的力量吧！',
    pinyinOverrides: { 鞋: 'xié', 沟: 'gōu', 迈: 'mài', 球: 'qiú' },
  },
  '目': {
    title: '亮晶晶的小眼睛',
    lines: [
      '睁开眼睛看世界，眨眨眉毛笑盈盈。',
      '细心盯着小蝴蝶，远远望着白云飘。',
      '夜里眯眼睡香觉，保护双眼最要紧。',
      '目字旁字像眼睛，看清世界真奇妙！',
    ],
    parentQuestion: '“目”就是古人画的眼睛，找找短文里哪些字带着“目”字旁？',
    pinyinOverrides: { 睁: 'zhēng', 盈: 'yíng', 保: 'bǎo', 护: 'hù', 紧: 'jǐn', 奇: 'qí' },
  },
  '雨': {
    title: '云朵里的雨和雪',
    lines: [
      '乌云飘来下小雨，春雷轰隆唤醒花。',
      '清晨草叶挂露珠，冬天雪花漫天飞。',
      '雾气散开彩虹现，天空亮丽像画卷。',
      '雨字头字从天降，天气变化藏里头！',
    ],
    parentQuestion: '“雨、雪、雷、露、雾”都戴着“雨”字头，它们都是怎么来的呢？',
    pinyinOverrides: { 乌: 'wū', 轰: 'hōng', 隆: 'lóng', 唤: 'huàn', 漫: 'màn', 散: 'sàn', 丽: 'lì', 卷: 'juàn', 降: 'jiàng', 化: 'huà' },
  },
};

const microReadingCache = new Map<number, RadicalMicroReading>();

/**
 * Returns a full-pinyin, kid-friendly micro-reading story for any of the 80 radicals.
 * Handcrafted stories are used for featured radicals, and structured contextual micro-stories
 * weaving the radical's own examples & words are deterministically built for all remaining radicals.
 */
export function getMicroReadingForRadical(radicalId: number): RadicalMicroReading {
  const cached = microReadingCache.get(radicalId);
  if (cached) return cached;

  const radical = RADICAL_BY_ID.get(radicalId) ?? RADICALS_80[0];
  const relatedRows = getCharactersForRadical(radical.id);
  const targetChars = Array.from(
    new Set([
      ...radical.examples.map((e) => e.char),
      ...relatedRows.slice(0, 6).map((r) => r.char),
    ])
  );
  const targetSet = new Set(targetChars);

  const curated = CURATED_RADICAL_STORIES[radical.symbol];
  if (curated) {
    const built: RadicalMicroReading = {
      radicalId: radical.id,
      title: curated.title,
      subtitle: `${radical.symbol} ${radical.name} · ${radical.meaningTag}`,
      targetChars,
      sentences: curated.lines.map((line) =>
        tokenizeSentence(line, targetSet, curated.pinyinOverrides)
      ),
      parentQuestion: curated.parentQuestion,
      chantId: radical.chantId,
    };
    microReadingCache.set(radicalId, built);
    return built;
  }

  // Deterministic contextual 4-line micro-reading built from the radical's 4 real examples & words
  const [ex1, ex2, ex3, ex4] = radical.examples;
  const lines = [
    `今天认识${radical.name}，它的意思${radical.meaningTag}。`,
    `你看「${ex1.word}」和「${ex2.word}」，都把${radical.symbol}藏在字里面。`,
    `再读「${ex3.word}」与「${ex4.word}」，放进生活里一下就认得！`,
    `记住偏旁${radical.symbol}的秘密，遇到新字也能猜出意思来。`,
  ];

  const built: RadicalMicroReading = {
    radicalId: radical.id,
    title: `${radical.name}的识字小短文`,
    subtitle: `${radical.symbol} ${radical.name} · ${radical.meaningTag}`,
    targetChars,
    sentences: lines.map((line) => tokenizeSentence(line, targetSet)),
    parentQuestion: `找一找短文里标红的「${ex1.char}、${ex2.char}、${ex3.char}、${ex4.char}」，它们为什么都带着${radical.name}（${radical.symbol}）呢？`,
    chantId: radical.chantId,
  };

  microReadingCache.set(radicalId, built);
  return built;
}

export interface StoryRadicalSummary {
  radical: RadicalItem;
  charsInStory: string[];
  hasTargetChar: boolean;
}

/**
 * Extracts distinct radicals featured inside any BedtimeStory (prioritizing target chars first)
 * so the reading screen can teach radicals directly alongside the story.
 */
export function extractStoryRadicals(
  story: BedtimeStory,
  charMap: Map<string, CharacterItem> = DAILY_CHAR_BY_CHAR,
  radicalMap: Map<number, RadicalItem> = RADICAL_BY_ID
): StoryRadicalSummary[] {
  const byRadical = new Map<
    number,
    { radical: RadicalItem; chars: Set<string>; hasTargetChar: boolean }
  >();

  // If the story itself is focused on a specific radical, guarantee it appears first
  if (story.focusRadicalId) {
    const focusRad = radicalMap.get(story.focusRadicalId);
    if (focusRad) {
      byRadical.set(focusRad.id, {
        radical: focusRad,
        chars: new Set(),
        hasTargetChar: true,
      });
    }
  }

  for (const sentence of story.sentences) {
    for (const token of sentence.tokens) {
      if (token.isPunctuation) continue;
      const item = charMap.get(token.char);
      if (!item) continue;
      const rad = radicalMap.get(item.radicalId);
      if (!rad) continue;
      let entry = byRadical.get(rad.id);
      if (!entry) {
        entry = { radical: rad, chars: new Set(), hasTargetChar: false };
        byRadical.set(rad.id, entry);
      }
      entry.chars.add(token.char);
      if (token.isTarget) {
        entry.hasTargetChar = true;
      }
    }
  }

  return Array.from(byRadical.values())
    .sort((a, b) => {
      if (story.focusRadicalId) {
        if (a.radical.id === story.focusRadicalId) return -1;
        if (b.radical.id === story.focusRadicalId) return 1;
      }
      if (a.hasTargetChar !== b.hasTargetChar) return a.hasTargetChar ? -1 : 1;
      return b.chars.size - a.chars.size;
    })
    .slice(0, 6)
    .map((entry) => ({
      radical: entry.radical,
      charsInStory: Array.from(entry.chars),
      hasTargetChar: entry.hasTargetChar,
    }));
}
