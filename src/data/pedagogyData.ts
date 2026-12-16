import type { AppTab, PedagogyPrinciple } from '../types/literacy';

export const PATENT_OVERVIEW = {
  code: 'CN101441821A',
  title: '《汉字结构快速识字法》发明专利体系',
  summary:
    '将儿童早期最常用的 80 个核心偏旁按笔画数与五笔起笔（一丨丿丶乙）系统归类，串编为“三字一句、四句一段”的押韵识字经，再结合“偏旁朱红 + 部件青黑”的双色拆解图卡，帮助 4–7 岁儿童在理解汉字造字结构的前提下快速批量识字。',
  pillars: [
    {
      index: '01',
      title: '80 个高频核心偏旁锚点',
      detail: '抓住构成小学高频汉字的 80 个常用部首，先懂偏旁含义，再认一整串相关字。',
    },
    {
      index: '02',
      title: '笔画数 + 五种起笔科学排序',
      detail: '按横(一)、竖(丨)、撇(丿)、点(丶)、折(乙)与笔画从少到多递进，符合幼小衔接认知阶梯。',
    },
    {
      index: '03',
      title: '三字押韵识字经听觉记忆',
      detail: '把 80 个偏旁自然编入朗朗上口的三字经儿歌，晨读晚诵利用节奏韵脚降低遗忘率。',
    },
    {
      index: '04',
      title: '双色结构拆解与字帖联动',
      detail: '用朱红突出表义偏旁、深墨呈现主体部件，看一眼就能分辨合体字的结构分工。',
    },
  ],
};

export const PEDAGOGY_PRINCIPLES: PedagogyPrinciple[] = [
  {
    id: 'patent-cn101441821a',
    category: 'patent',
    badgeLabel: '核心专利 · CN101441821A',
    title: '汉字结构快速识字法（偏旁归类 + 三字经 + 双色拆解）',
    coreIdea:
      '不把汉字当成杂乱无章的线条，而是拆解为“80个核心偏旁 + 常用部件”的乐高系统，配三字押韵口诀与双色高亮，让孩子形成结构化识字思维。',
    parentAction: '每天先看 1 张偏旁图卡讲故事，再朗读对应三字经口诀，最后展开图2看 4 个双色例字。',
    moduleLabel: '前往 80偏旁 体验',
    targetTab: 'radicals',
  },
  {
    id: 'liushu-etymology',
    category: 'theory',
    badgeLabel: '字理识字 · 传统六书',
    title: '六大字理学习法（象形·形声·会意·指事·字族·语境）',
    coreIdea:
      '依据汉字造字本源，为 800 个常用字逐一匹配最贴合的记字法：独体象形看图画，形声字看“形旁表义+声旁表音”，会意字拆部件讲故事，杜绝机械死背。',
    parentAction: '在 800 字库或阅读点字精讲时，顺着卡片标注的“学法要点”讲给孩子听，一句话就能点通。',
    moduleLabel: '前往 800字库 按学法筛选',
    targetTab: 'daily300',
  },
  {
    id: 'word-family-method',
    category: 'theory',
    badgeLabel: '批量迁移 · 字族文识字',
    title: '字族文识字理论（母字换偏旁 · 音形义迁移）',
    coreIdea:
      '抓住汉语中 70% 以上为形声字的规律，锁定“青、包、巴、马、方”等高频声旁母字，通过动手更换不同偏旁并配字族顺口溜，实现“识一字、带一串”。',
    parentAction: '带孩子在拼写工坊玩“自由拼拼看”和“听义选偏旁挑战”，拼完打印剪纸魔方卡亲子桌游。',
    moduleLabel: '前往 拼写工坊 拼字魔方',
    targetTab: 'workshop',
    targetSubTab: 'wordbuilder',
  },
  {
    id: 'contextual-reading',
    category: 'theory',
    badgeLabel: '语境迁移 · 字不离文',
    title: '语境迁移识字理论（字不离词 · 词不离句 · 句不离文）',
    coreIdea:
      '孤立认字容易回生，只有把新学的生字与偏旁放进带拼音的睡前小绘本、偏旁主题短文和日常对话中指读复现，才能真正转化为独立阅读能力。',
    parentAction: '睡前 5 分钟打开识字阅读，先指读全篇，再点文中的字看偏旁与字理，最后完成 3 项打卡。',
    moduleLabel: '前往 识字阅读 伴读',
    targetTab: 'reading',
    targetSubTab: 'bedtime',
  },
  {
    id: 'dual-coding-embodied',
    category: 'theory',
    badgeLabel: '认知心理 · 双编码与具身',
    title: '双编码理论（Dual Coding）与手眼脑多感官协同',
    coreIdea:
      '视觉图画/双色高亮（图像通道）+ 语音朗读/押韵口诀（听觉通道）+ 规范笔顺手写描红（动觉通道）三路并进，记忆留存率远高于单一跟读。',
    parentAction: '认完字后顺手点“去描红练字”，先看一遍规范笔顺动画，再在屏幕或 A4 字帖上写 2 遍。',
    moduleLabel: '前往 拼写工坊 描红台',
    targetTab: 'workshop',
    targetSubTab: 'practice',
  },
  {
    id: 'zpd-personalized-load',
    category: 'theory',
    badgeLabel: '精准减负 · 最近发展区',
    title: '最近发展区（ZPD）与已知筛查精准减负机制',
    coreIdea:
      '每次仅在孩子“已认熟字库”的基础上引入 5–6 个陌生生字（i+1 可理解输入），配合拍照识图批量录已认与自动跳过已认字，不把时间浪费在早已会认的字上。',
    parentAction: '定期把孩子过完一遍的纸质打卡表拍照上传，系统自动识别并同步进度，后续学习与打印自动聚焦生字。',
    moduleLabel: '前往 800字库 精准聚焦生字',
    targetTab: 'daily300',
  },
];

export interface ModuleTheoryNote {
  tab: Exclude<AppTab, 'overview'>;
  shortLine: string;
  theoryTags: string[];
  explanation: string;
  parentTip: string;
}

export const MODULE_THEORY_NOTES: Record<Exclude<AppTab, 'overview'>, ModuleTheoryNote> = {
  radicals: {
    tab: 'radicals',
    shortLine: '依据发明专利 CN101441821A 结构归类法 · 双编码图解 + 偏旁主题微阅读',
    theoryTags: ['CN101441821A 专利', '双编码视觉记忆', '语境微阅读'],
    explanation:
      '先通过实物演变图画与故事记住偏旁含义，再读三字押韵口诀和偏旁主题微短文，最后看图2双色拆解，打通“偏旁 → 单字 → 短文”的迁移链路。',
    parentTip: '建议每次精学 1–2 个偏旁，展开抽屉先带孩子读一遍「偏旁识字阅读」，再看 4 个双色例字。',
  },
  daily300: {
    tab: 'daily300',
    shortLine: '依据六大字理识字法（象形·形声·会意·指事·字族·语境） · ZPD 精准跳过已认字',
    theoryTags: ['传统六书字理', '形声字音形义', '最近发展区减负'],
    explanation:
      '800 个幼升小高频字全部标注专属字理学习法与偏旁归属，并支持拍照识图录入已认字后自动过滤，让孩子把精力集中在真正不认识的生字上。',
    parentTip: '先用「拍照识图录已认」或「快速筛查」标记已会汉字，再按学习方式或分组每天攻克 5–6 个生字。',
  },
  reading: {
    tab: 'reading',
    shortLine: '依据语境迁移理论（字不离词·词不离句·句不离文） · i+1 熟字带生字 + 偏旁字理随点随学',
    theoryTags: ['语境迁移理论', 'i+1 熟字带生字', '三字押韵记忆'],
    explanation:
      '用孩子已认识的熟字包裹今日 5–6 个新字或目标偏旁例字，读故事时点击任意汉字即可现场学习它的偏旁含义与六大字理记法，实现“在阅读中学字理”。',
    parentTip: '亲子睡前 5 分钟：先开“慢速伴读”指读一遍，遇到卡壳字直接点一下看偏旁和字理提示，读完点亮 3 项打卡。',
  },
  workshop: {
    tab: 'workshop',
    shortLine: '依据字族文识字法（母字换偏旁） · 动作表征与规范笔顺具身记忆',
    theoryTags: ['字族文识字法', '形声字规律', '手眼脑具身记忆'],
    explanation:
      '左侧动手换偏旁拼字，让孩子亲眼体会“换偏旁、变意思、读音相近”；右侧规范笔顺动画与手写描红，把字形结构落到肌肉与空间记忆里。',
    parentTip: '先在「偏旁拼字魔方」玩 1 组母字家族，再把拼出的生字点进「规范笔顺描红台」手写 1 遍。',
  },
  cosmic: {
    tab: 'cosmic',
    shortLine: '依据具身认知与多感官联想理论 · 3D 粒子宇宙体感手势 + 艾宾浩斯待复习字动态同步',
    theoryTags: ['具身动作记忆', '听觉-空间联结', '艾宾浩斯复习同步'],
    explanation:
      '将当前生字和待复习字化作立体粒子星球，让 5～6 岁孩子在挥手旋转、双手缩放与隔空捏合摘星的全身互动中，结合生活化语音线索强化音形义记忆。',
    parentTip: '建议每次游玩 1 局（3 分钟左右），优先体验「语音寻星」和「偏旁星云」，通关后成果会自动写回学习档案。',
  },
};
