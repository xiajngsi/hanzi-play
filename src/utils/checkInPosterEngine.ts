import type {
  CharacterItem,
  CheckInPosterPack,
  DailyGroupMeta,
  DailyTheme,
  RadicalItem,
} from '../types/literacy';

export type ChapterEmblemType =
  | 'sun'
  | 'mountain'
  | 'family'
  | 'rocket'
  | 'sprout'
  | 'house'
  | 'book'
  | 'crown';

export interface CheckInChapterStyle {
  index: number;
  theme: DailyTheme;
  islandTitle: string;
  motto: string;
  emblem: ChapterEmblemType;
  headerBg: string;
  headerBorder: string;
  accent: string;
  accentLight: string;
  cellBorder: string;
  stampBg: string;
  stampBorder: string;
}

export const CHECKIN_DAILY_CHAPTERS: CheckInChapterStyle[] = [
  {
    index: 1,
    theme: '数字虚词',
    islandTitle: '第 1 关 · 数字虚词岛',
    motto: '数一数、认一认，迈出自主阅读第一步！',
    emblem: 'sun',
    headerBg: '#EFF9FF',
    headerBorder: '#BAE6FD',
    accent: '#0369A1',
    accentLight: '#E0F2FE',
    cellBorder: '#CBD5E1',
    stampBg: '#FFF1F2',
    stampBorder: '#FDA4AF',
  },
  {
    index: 2,
    theme: '自然感官',
    islandTitle: '第 2 关 · 自然感官谷',
    motto: '看山看水听风声，大自然里藏着好多字！',
    emblem: 'mountain',
    headerBg: '#ECFDF5',
    headerBorder: '#A7F3D0',
    accent: '#047857',
    accentLight: '#D1FAE5',
    cellBorder: '#CBD5E1',
    stampBg: '#FFF1F2',
    stampBorder: '#FDA4AF',
  },
  {
    index: 3,
    theme: '人物情绪',
    islandTitle: '第 3 关 · 人物情绪村',
    motto: '爸爸妈妈好朋友，开心温暖常相伴！',
    emblem: 'family',
    headerBg: '#FFFBEB',
    headerBorder: '#FDE68A',
    accent: '#B45309',
    accentLight: '#FEF3C7',
    cellBorder: '#CBD5E1',
    stampBg: '#FFF1F2',
    stampBorder: '#FDA4AF',
  },
  {
    index: 4,
    theme: '高频动词',
    islandTitle: '第 4 关 · 高频动词城',
    motto: '跑一跑、跳一跳，用动作记住每个字！',
    emblem: 'rocket',
    headerBg: '#FFF7ED',
    headerBorder: '#FED7AA',
    accent: '#C2410C',
    accentLight: '#FFEDD5',
    cellBorder: '#CBD5E1',
    stampBg: '#FFF1F2',
    stampBorder: '#FDA4AF',
  },
  {
    index: 5,
    theme: '动物植物',
    islandTitle: '第 5 关 · 动物植物园',
    motto: '小花小草小动物，都是识字好伙伴！',
    emblem: 'sprout',
    headerBg: '#F0FDF4',
    headerBorder: '#BBF7D0',
    accent: '#15803D',
    accentLight: '#DCFCE7',
    cellBorder: '#CBD5E1',
    stampBg: '#FFF1F2',
    stampBorder: '#FDA4AF',
  },
  {
    index: 6,
    theme: '衣食住行',
    islandTitle: '第 6 关 · 衣食住行街',
    motto: '穿衣吃饭去旅行，生活处处能识字！',
    emblem: 'house',
    headerBg: '#FFF1F2',
    headerBorder: '#FECDD3',
    accent: '#BE123C',
    accentLight: '#FFE4E6',
    cellBorder: '#CBD5E1',
    stampBg: '#FEF3C7',
    stampBorder: '#FCD34D',
  },
  {
    index: 7,
    theme: '状态人文',
    islandTitle: '第 7 关 · 状态人文馆',
    motto: '绘本故事自己读，小小书虫真厉害！',
    emblem: 'book',
    headerBg: '#EEF2FF',
    headerBorder: '#C7D2FE',
    accent: '#4338CA',
    accentLight: '#E0E7FF',
    cellBorder: '#CBD5E1',
    stampBg: '#FFF1F2',
    stampBorder: '#FDA4AF',
  },
  {
    index: 8,
    theme: '句法进阶',
    islandTitle: '第 8 关 · 句法进阶峰',
    motto: '登上识字最高峰，独立阅读大闯关！',
    emblem: 'crown',
    headerBg: '#F0FDFA',
    headerBorder: '#99F6E4',
    accent: '#0F766E',
    accentLight: '#CCFBF1',
    cellBorder: '#CBD5E1',
    stampBg: '#FFF1F2',
    stampBorder: '#FDA4AF',
  },
];

export interface CheckInDailyPoster {
  chapter: CheckInChapterStyle;
  rangeLabel: string;
  rows: CharacterItem[][]; // 10 rows × 10 chars
  recognizedCount: number;
  totalCount: number;
}

export interface CheckInRadicalPoster {
  partIndex: number; // 1 or 2
  partTitle: string;
  rangeLabel: string;
  subtitle: string;
  accent: string;
  headerBg: string;
  headerBorder: string;
  radicals: RadicalItem[]; // 40 radicals per page (5 cols × 8 rows)
  masteredCount: number;
  totalCount: number;
}

/**
 * Groups the 800 high-frequency characters into 8 themed A4 check-in posters (10 rows × 10 chars each).
 */
export function buildCheckInDailyPosters(
  characters: CharacterItem[],
  groups: DailyGroupMeta[],
  recognizedChars: Set<string>
): CheckInDailyPoster[] {
  return groups.map((group, idx) => {
    const chapter = CHECKIN_DAILY_CHAPTERS[idx] ?? CHECKIN_DAILY_CHAPTERS[0];
    const startRank = idx * 100 + 1;
    const endRank = (idx + 1) * 100;
    const groupChars = characters
      .filter((c) => c.rank >= startRank && c.rank <= endRank)
      .sort((a, b) => a.rank - b.rank);

    const rows: CharacterItem[][] = [];
    for (let i = 0; i < groupChars.length; i += 10) {
      rows.push(groupChars.slice(i, i + 10));
    }

    const recognizedCount = groupChars.filter((c) => recognizedChars.has(c.char)).length;

    return {
      chapter,
      rangeLabel: group.rangeLabel,
      rows,
      recognizedCount,
      totalCount: groupChars.length,
    };
  });
}

/**
 * Splits the 80 radicals into 2 spacious A4 treasure check-in posters (40 radicals per sheet, 5×8 grid).
 */
export function buildCheckInRadicalPosters(
  radicals: RadicalItem[],
  masteredRadicals: Set<number>
): CheckInRadicalPoster[] {
  const firstHalf = radicals.slice(0, 40);
  const secondHalf = radicals.slice(40, 80);

  return [
    {
      partIndex: 1,
      partTitle: '80 个偏旁寻宝打卡墙（上篇）',
      rangeLabel: '第 1–40 个偏旁',
      subtitle: '认识偏旁就像拿到识字魔法钥匙，每学会 1 个就点亮右上角的小星星！',
      accent: '#0F766E',
      headerBg: '#F0FDFA',
      headerBorder: '#99F6E4',
      radicals: firstHalf,
      masteredCount: firstHalf.filter((r) => masteredRadicals.has(r.id)).length,
      totalCount: firstHalf.length,
    },
    {
      partIndex: 2,
      partTitle: '80 个偏旁寻宝打卡墙（下篇）',
      rangeLabel: '第 41–80 个偏旁',
      subtitle: '继续收集后半程偏旁徽章，集齐全部 80 个就能解锁「偏旁小博士」称号！',
      accent: '#C2410C',
      headerBg: '#FFF7ED',
      headerBorder: '#FED7AA',
      radicals: secondHalf,
      masteredCount: secondHalf.filter((r) => masteredRadicals.has(r.id)).length,
      totalCount: secondHalf.length,
    },
  ];
}

export function countCheckInPages(pack: CheckInPosterPack): number {
  switch (pack) {
    case 'radicals-80':
      return 2;
    case 'daily-800':
      return 8;
    case 'certificate':
      return 1;
    case 'all':
    default:
      return 11;
  }
}
