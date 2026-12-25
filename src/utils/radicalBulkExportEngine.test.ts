import assert from 'node:assert/strict';
import test from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { RADICALS_80 } from '../data/radicals80.ts';
import {
  buildAllRadicalsExportPlan,
  buildBulkExportReadme,
  packUtf8FilesToZip,
} from './radicalBulkExportEngine.ts';

test('buildAllRadicalsExportPlan covers all 80 radicals across catalog, lessons, posters, chants, and crafts', () => {
  const plan = buildAllRadicalsExportPlan(RADICALS_80, 19, 3);

  assert.equal(plan.zipFilename, '字趣启蒙-80偏旁全部打印资料大全.zip');
  assert.ok(plan.tasks.length >= 20, 'should produce organized multi-booklet tasks');
  assert.equal(plan.totalFiles, plan.tasks.length + 1);

  const fig1Task = plan.tasks.find((t) => t.kind === 'fig1-catalog');
  assert.ok(fig1Task);
  assert.equal(fig1Task.radicalIds?.length, 80);
  assert.equal(fig1Task.estimatedPages, 27);

  const confusableTask = plan.tasks.find((t) => t.kind === 'confusable-pairs');
  assert.ok(confusableTask, 'bulk plan should include confusable radical pairs chart');
  assert.equal(confusableTask.estimatedPages, 2);

  const lessonTasks = plan.tasks.filter((t) => t.kind === 'single-lessons');
  assert.equal(lessonTasks.length, 4);
  const coveredLessonIds = new Set(lessonTasks.flatMap((t) => t.radicalIds ?? []));
  assert.equal(coveredLessonIds.size, 80);

  const craftTasks = plan.tasks.filter((t) => t.kind === 'craft-radical');
  // pull-strip combined (2 chunks) + 3 split craft types × 2 components × 2 chunks = 14 booklets
  assert.equal(craftTasks.length, 14);
  const pullCombinedIds = new Set(
    craftTasks
      .filter((t) => t.craftType === 'pull-strip' && t.componentRole === 'combined')
      .flatMap((t) => t.radicalIds ?? [])
  );
  assert.equal(pullCombinedIds.size, 80, 'pull-strip combined must cover all 80 radicals');

  for (const craftType of ['radical-wheel', 'flip-peek', 'magnet-sticker'] as const) {
    const partAIds = new Set(
      craftTasks
        .filter((t) => t.craftType === craftType && t.componentRole === 'part-a')
        .flatMap((t) => t.radicalIds ?? [])
    );
    const partBIds = new Set(
      craftTasks
        .filter((t) => t.craftType === craftType && t.componentRole === 'part-b')
        .flatMap((t) => t.radicalIds ?? [])
    );
    assert.equal(partAIds.size, 80, `${craftType} part-a must cover all 80 radicals`);
    assert.equal(partBIds.size, 80, `${craftType} part-b must cover all 80 radicals`);
  }

  const stemTasks = plan.tasks.filter((t) => t.kind === 'craft-stem');
  assert.equal(stemTasks.length, 2);
  assert.equal(stemTasks[0].estimatedPages, 19);

  // Every task zipPath must be unique and at most 1 folder deep (no stray '/' inside component names)
  const pathSet = new Set(plan.tasks.map((t) => t.zipPath));
  assert.equal(pathSet.size, plan.tasks.length);
  for (const task of plan.tasks) {
    assert.ok(
      task.zipPath.split('/').length <= 2,
      `zipPath should not contain stray slashes: ${task.zipPath}`
    );
  }
});

test('packUtf8FilesToZip creates a valid compressed ZIP archive with Chinese filenames intact', () => {
  const plan = buildAllRadicalsExportPlan(RADICALS_80, 19, 3);
  const readme = buildBulkExportReadme(plan, '2026-12-22 22:50');
  assert.match(readme, /80 个偏旁全部打印资料大全/);
  assert.match(readme, /每页 A4 仅印 1 份教具/);

  const zipBytes = packUtf8FilesToZip({
    '00-打印清单与用纸指南.txt': readme,
    '01-测试/示例.html': '<!doctype html><html><body>你好偏旁</body></html>',
  });

  // Verify PK\x03\x04 ZIP header magic bytes
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);

  const unzipped = unzipSync(zipBytes);
  assert.equal(strFromU8(unzipped['00-打印清单与用纸指南.txt']), readme);
  assert.match(strFromU8(unzipped['01-测试/示例.html']), /你好偏旁/);
});
