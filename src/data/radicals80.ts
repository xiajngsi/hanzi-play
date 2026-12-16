import type { RadicalItem } from '../types/literacy';
import { RADICALS_PART_1 } from './radicalsPart1';
import { RADICALS_PART_2 } from './radicalsPart2';

export const RADICALS_80: RadicalItem[] = [...RADICALS_PART_1, ...RADICALS_PART_2];

export const RADICAL_BY_ID = new Map<number, RadicalItem>(
  RADICALS_80.map((r) => [r.id, r])
);

export const RADICAL_BY_SYMBOL = new Map<string, RadicalItem>(
  RADICALS_80.map((r) => [r.symbol, r])
);

// 启蒙高频优先顺序（将参考图1/图2的经典偏旁 氵、灬、山、门、辶 置于最前，随后按常用度衔接其余偏旁）
const FEATURED_PRIORITY_IDS = [
  17, // 氵 三点水
  47, // 灬 四点底
  18, // 山 山字旁
  19, // 门 门字框
  20, // 辶 走之底
  5,  // 亻 单人旁
  23, // 扌 提手旁
  28, // 口 口字旁
  48, // 木 木字旁
  22, // 艹 草字头
  52, // 日 日字旁
  55, // 月 月字旁
  21, // 土 提土旁
  62, // 火 火字旁
  12, // 讠 言字旁
  37, // 忄 竖心旁
  38, // 宀 宝盖头
  40, // 女 女字旁
  42, // 纟 绞丝旁
  70, // 目 目字旁
  79, // 足 足字旁
  77, // 虫 虫字旁
  78, // ⺮ 竹字头
  80, // 雨 雨字头
];

const priorityRank = new Map<number, number>(
  FEATURED_PRIORITY_IDS.map((id, idx) => [id, idx])
);

export const RADICALS_FEATURED_ORDER: RadicalItem[] = [...RADICALS_80].sort((a, b) => {
  const ra = priorityRank.has(a.id) ? priorityRank.get(a.id)! : 100 + a.id;
  const rb = priorityRank.has(b.id) ? priorityRank.get(b.id)! : 100 + b.id;
  return ra - rb;
});
