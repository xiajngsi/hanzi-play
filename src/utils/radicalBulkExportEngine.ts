import { strToU8, zipSync } from 'fflate';
import type { RadicalItem } from '../types/literacy';
import {
  EPSON_L4266_MATERIALS,
  RADICAL_CRAFT_META,
  type CraftComponentRole,
  type EpsonMaterialId,
  type RadicalCraftType,
} from './radicalCraftEngine';

export type RadicalBulkBookletKind =
  | 'fig1-catalog'
  | 'checkin-poster'
  | 'chants'
  | 'confusable-pairs'
  | 'single-lessons'
  | 'craft-radical'
  | 'craft-stem';

export interface RadicalBulkBookletTask {
  id: string;
  kind: RadicalBulkBookletKind;
  zipPath: string;
  title: string;
  label: string;
  paperNote: string;
  estimatedPages: number;
  radicalIds?: number[];
  craftType?: RadicalCraftType;
  componentRole?: CraftComponentRole;
  materialId?: EpsonMaterialId;
}

export interface RadicalBulkExportPlan {
  zipFilename: string;
  tasks: RadicalBulkBookletTask[];
  totalFiles: number;
  totalEstimatedPages: number;
}

const RADICAL_CRAFT_BULK_TYPES: Array<Exclude<RadicalCraftType, 'stem-wheel'>> = [
  'pull-strip',
  'radical-wheel',
  'flip-peek',
  'magnet-sticker',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Builds the complete, ordered manifest of standalone A4 printable HTML booklets
 * covering ALL 80 radicals and ALL radical learning / craft materials.
 */
export function buildAllRadicalsExportPlan(
  radicals: RadicalItem[],
  stemFamilyCount: number,
  chantPageCount: number
): RadicalBulkExportPlan {
  const tasks: RadicalBulkBookletTask[] = [];
  const totalRadicals = radicals.length;
  const fig1Pages = Math.max(1, Math.ceil(totalRadicals / 3));

  // 1. All 80 Radicals Fig-1 Illustrated Catalog
  tasks.push({
    id: 'fig1-catalog',
    kind: 'fig1-catalog',
    zipPath: `01-80偏旁图解全集（图1彩图版-${fig1Pages}页）.html`,
    title: '字趣启蒙-80偏旁图解全集（图1彩图版）',
    label: '80偏旁图解全集（图1）',
    paperNote: '普通 A4 打印纸（80–120g）· 彩色单面打印',
    estimatedPages: fig1Pages,
    radicalIds: radicals.map((r) => r.id),
  });

  // 2. 80 Radicals Check-In Wall Poster
  tasks.push({
    id: 'checkin-poster',
    kind: 'checkin-poster',
    zipPath: '02-80偏旁寻宝打卡墙（2页）.html',
    title: '字趣启蒙-80偏旁寻宝打卡墙',
    label: '80偏旁寻宝打卡墙',
    paperNote: '120–180g 哑光纸或普通 A4 纸 · 贴墙打卡',
    estimatedPages: 2,
  });

  // 3. Patent Three-Character Rhyming Chants
  tasks.push({
    id: 'chants',
    kind: 'chants',
    zipPath: `03-80偏旁三字押韵识字经（${chantPageCount}页）.html`,
    title: '字趣启蒙-80偏旁三字押韵识字经',
    label: '三字押韵识字经',
    paperNote: '普通 A4 打印纸 · 晨读注音版',
    estimatedPages: chantPageCount,
  });

  // 4. Confusable Radical Pairs Comparison Sheet (2 pages A4)
  tasks.push({
    id: 'confusable-pairs',
    kind: 'confusable-pairs',
    zipPath: '04-易混偏旁对比辨析速查表（2页）.html',
    title: '字趣启蒙-12组易混偏旁对比辨析速查表',
    label: '易混偏旁对比辨析表（12组）',
    paperNote: '120–180g 哑光纸或普通 A4 纸 · 建议塑封贴书桌前',
    estimatedPages: 2,
  });

  // 5. All 80 Single-Radical Kits (Fig-1 + Fig-2 stroke-order rows), chunked 20 per booklet
  const lessonChunkSize = 20;
  for (let start = 0; start < totalRadicals; start += lessonChunkSize) {
    const slice = radicals.slice(start, start + lessonChunkSize);
    const fromNum = pad2(start + 1);
    const toNum = pad2(start + slice.length);
    tasks.push({
      id: `single-lessons-${fromNum}-${toNum}`,
      kind: 'single-lessons',
      zipPath: `05-80偏旁单课精讲套装（图1加图2描红）/第${fromNum}-${toNum}课-偏旁图解与双色描红.html`,
      title: `字趣启蒙-偏旁单课精讲第${fromNum}-${toNum}课`,
      label: `偏旁单课套装 第${fromNum}-${toNum}课`,
      paperNote: '普通 A4 打印纸（80–100g）· 1课1套图1+图2双色描红',
      estimatedPages: slice.length,
      radicalIds: slice.map((r) => r.id),
    });
  }

  // 6. All 80 Radicals Craft Toys (4 radical craft types × 2 physical components, 1 copy per A4)
  // Chunked 40 per HTML file so browser print preview stays snappy and each file maps to 1 Epson paper stock
  const craftChunkSize = 40;
  let craftSeq = 1;

  for (const craftType of RADICAL_CRAFT_BULK_TYPES) {
    const meta = RADICAL_CRAFT_META[craftType];
    if (craftType === 'pull-strip') {
      const material = EPSON_L4266_MATERIALS[meta.defaultMaterial];
      for (let start = 0; start < totalRadicals; start += craftChunkSize) {
        const slice = radicals.slice(start, start + craftChunkSize);
        const fromNum = pad2(start + 1);
        const toNum = pad2(start + slice.length);
        const seqStr = pad2(craftSeq++);
        tasks.push({
          id: `craft-pull-strip-combined-${fromNum}-${toNum}`,
          kind: 'craft-radical',
          zipPath: `06-80偏旁手工教具全套（每页1份·按Epson纸材分册）/${seqStr}-${meta.shortTitle}-底卡与抽拉条同页合打（${material.shortName}·第${fromNum}-${toNum}课）.html`,
          title: `字趣启蒙-${meta.shortTitle}-底卡与抽拉条同页合打-第${fromNum}-${toNum}课`,
          label: `${meta.shortTitle} · 底卡+抽拉条同页合打（第${fromNum}-${toNum}课）`,
          paperNote: `Epson L4266：${material.shortName} · 100% 实际大小 · 每页 1 套完整抽拉卡`,
          estimatedPages: slice.length,
          radicalIds: slice.map((r) => r.id),
          craftType,
          componentRole: 'combined',
          materialId: meta.defaultMaterial,
        });
      }
      continue;
    }
    for (const comp of meta.components) {
      const material = EPSON_L4266_MATERIALS[comp.defaultMaterial];
      for (let start = 0; start < totalRadicals; start += craftChunkSize) {
        const slice = radicals.slice(start, start + craftChunkSize);
        const fromNum = pad2(start + 1);
        const toNum = pad2(start + slice.length);
        const seqStr = pad2(craftSeq++);
        const safeCompName = comp.name.replace(/\//g, '或');
        tasks.push({
          id: `craft-${craftType}-${comp.role}-${fromNum}-${toNum}`,
          kind: 'craft-radical',
          zipPath: `06-80偏旁手工教具全套（每页1份·按Epson纸材分册）/${seqStr}-${meta.shortTitle}-${safeCompName}（${material.shortName}·第${fromNum}-${toNum}课）.html`,
          title: `字趣启蒙-${meta.shortTitle}-${safeCompName}-第${fromNum}-${toNum}课`,
          label: `${meta.shortTitle} · ${comp.name}（第${fromNum}-${toNum}课）`,
          paperNote: `Epson L4266：${material.shortName} · 100% 实际大小 · 每页 1 份`,
          estimatedPages: slice.length,
          radicalIds: slice.map((r) => r.id),
          craftType,
          componentRole: comp.role,
          materialId: comp.defaultMaterial,
        });
      }
    }
  }

  // 7. Stem-Wheel Craft Toys (All mother-character word families × 2 physical components)
  if (stemFamilyCount > 0) {
    const stemMeta = RADICAL_CRAFT_META['stem-wheel'];
    for (const comp of stemMeta.components) {
      const material = EPSON_L4266_MATERIALS[comp.defaultMaterial];
      const seqStr = pad2(craftSeq++);
      const safeCompName = comp.name.replace(/\//g, '或');
      tasks.push({
        id: `craft-stem-wheel-${comp.role}`,
        kind: 'craft-stem',
        zipPath: `06-80偏旁手工教具全套（每页1份·按Epson纸材分册）/${seqStr}-${stemMeta.shortTitle}-${safeCompName}（${material.shortName}·全部${stemFamilyCount}组字族）.html`,
        title: `字趣启蒙-${stemMeta.shortTitle}-${safeCompName}-全部${stemFamilyCount}组字族`,
        label: `${stemMeta.shortTitle} · ${comp.name}（${stemFamilyCount}组字族）`,
        paperNote: `Epson L4266：${material.shortName} · 100% 实际大小 · 每页 1 份`,
        estimatedPages: stemFamilyCount,
        craftType: 'stem-wheel',
        componentRole: comp.role,
        materialId: comp.defaultMaterial,
      });
    }
  }

  const totalEstimatedPages = tasks.reduce((sum, t) => sum + t.estimatedPages, 0);
  return {
    zipFilename: '字趣启蒙-80偏旁全部打印资料大全.zip',
    tasks,
    totalFiles: tasks.length + 1, // +1 for README guide
    totalEstimatedPages,
  };
}

/**
 * Generates a plain-text printing guide included inside the ZIP root.
 */
export function buildBulkExportReadme(
  plan: RadicalBulkExportPlan,
  generatedAtIso: string
): string {
  const lines = [
    '====================================================================',
    '字趣启蒙 · 80 个偏旁全部打印资料大全（高清 A4 独立打印包）',
    `导出时间：${generatedAtIso}`,
    `包含文件：共 ${plan.tasks.length} 份独立 HTML 打印文件（合计约 ${plan.totalEstimatedPages} 页 A4）`,
    '====================================================================',
    '',
    '【使用与打印说明】',
    '1. 解压本压缩包后，双击任意 .html 文件即可在 Chrome / Edge / Safari 浏览器中直接打开。',
    '2. 点击页面顶部绿色「立即打印 / 另存 PDF」按钮（或按 Ctrl+P / Cmd+P）即可直接打印或保存为 PDF。',
    '3. 打印设置必勾两项：',
    '   - 勾选「背景图形」（保留彩色底卡、朱红偏旁、打卡底色）',
    '   - 手工教具（05 文件夹）务必选「缩放：100% 实际大小」，切勿选“适应页面”，以保证零件 1:1 精准套合。',
    '4. 所有手工教具均已按「每页 A4 仅印 1 份教具」排版，并按 Epson L4266 推荐纸材分册归类，换纸更省心。',
    '',
    '【文件清单与推荐用纸】',
    ...plan.tasks.map(
      (task, i) =>
        `${pad2(i + 1)}. ${task.zipPath}\n    预计页数：${task.estimatedPages} 页  |  推荐用纸：${task.paperNote}`
    ),
    '',
  ];
  return lines.join('\n');
}

/**
 * Packs a map of `{ zipPath: utf8String }` into a standard DEFLATE-compressed ZIP archive.
 */
export function packUtf8FilesToZip(files: Record<string, string>): Uint8Array {
  const encoded: Record<string, Uint8Array> = {};
  for (const [filePath, content] of Object.entries(files)) {
    encoded[filePath] = strToU8(content);
  }
  return zipSync(encoded, { level: 6 });
}
