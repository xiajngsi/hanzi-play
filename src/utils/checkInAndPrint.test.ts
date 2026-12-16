import test from 'node:test';
import assert from 'node:assert/strict';
import { RADICALS_FEATURED_ORDER } from '../data/radicals80';
import { DAILY_800_CHARACTERS, DAILY_800_GROUPS } from '../data/characters300';
import {
  buildCheckInDailyPosters,
  buildCheckInRadicalPosters,
  countCheckInPages,
} from './checkInPosterEngine';
import {
  absolutizeAssetUrls,
  buildDirectPrintDocument,
  buildStandalonePrintDocument,
  replaceImageSrcsWithMap,
  sanitizePrintFilename,
} from './printHelper';

test('buildCheckInRadicalPosters splits 80 radicals into two balanced 40-item posters', () => {
  const mastered = new Set<number>([
    RADICALS_FEATURED_ORDER[0].id,
    RADICALS_FEATURED_ORDER[1].id,
    RADICALS_FEATURED_ORDER[45].id,
  ]);
  const posters = buildCheckInRadicalPosters(RADICALS_FEATURED_ORDER, mastered);
  assert.equal(posters.length, 2);
  assert.equal(posters[0].radicals.length, 40);
  assert.equal(posters[1].radicals.length, 40);
  assert.equal(posters[0].masteredCount, 2);
  assert.equal(posters[1].masteredCount, 1);
  assert.equal(posters[0].totalCount + posters[1].totalCount, 80);
});

test('buildCheckInDailyPosters partitions all 800 characters into 8 themed 10x10 sheets', () => {
  const recognized = new Set<string>(['一', '二', '三', '日', '月']);
  const posters = buildCheckInDailyPosters(DAILY_800_CHARACTERS, DAILY_800_GROUPS, recognized);
  assert.equal(posters.length, 8);
  let totalChars = 0;
  for (const poster of posters) {
    assert.equal(poster.totalCount, 100);
    assert.equal(poster.rows.length, 10);
    for (const row of poster.rows) {
      assert.equal(row.length, 10);
      totalChars += row.length;
    }
  }
  assert.equal(totalChars, 800);
  assert.equal(posters[0].recognizedCount, 3); // 一, 二, 三 in group 1
  assert.equal(posters[1].recognizedCount, 2); // 日, 月 in group 2
});

test('countCheckInPages returns exact A4 page counts for every pack', () => {
  assert.equal(countCheckInPages('all'), 11);
  assert.equal(countCheckInPages('radicals-80'), 2);
  assert.equal(countCheckInPages('daily-800'), 8);
  assert.equal(countCheckInPages('certificate'), 1);
});

test('sanitizePrintFilename strips invalid path characters and appends .html', () => {
  assert.equal(
    sanitizePrintFilename('字趣启蒙 / 800字:打卡海报?'),
    '字趣启蒙-800字-打卡海报.html'
  );
  assert.equal(sanitizePrintFilename('   '), '字趣启蒙-打印资料.html');
});

test('absolutizeAssetUrls rewrites root-relative src/href while keeping data URIs intact', () => {
  const html =
    '<img src="/assets/pic.png" /><img src="data:image/png;base64,abc" /><a href="/foo">x</a>';
  const out = absolutizeAssetUrls(html, 'https://example.app/');
  assert.ok(out.includes('src="https://example.app/assets/pic.png"'));
  assert.ok(out.includes('src="data:image/png;base64,abc"'));
  assert.ok(out.includes('href="https://example.app/foo"'));
});

test('buildStandalonePrintDocument emits complete A4 printable HTML with print button', () => {
  const doc = buildStandalonePrintDocument({
    title: '字趣启蒙-打卡海报',
    bodyHtml: '<section class="print-page">你好</section>',
    cssText: '.font-kai { font-family: serif; }',
    origin: 'http://localhost:3000',
    inkSaver: true,
    pageCount: 11,
  });
  assert.ok(doc.startsWith('<!DOCTYPE html>'));
  assert.ok(doc.includes('<title>字趣启蒙-打卡海报</title>'));
  assert.ok(doc.includes('onclick="window.print()"'));
  assert.ok(doc.includes('共 11 页 A4'));
  assert.ok(doc.includes('ink-saver-mode'));
  assert.ok(doc.includes('.font-kai { font-family: serif; }'));
});

test('buildDirectPrintDocument emits clean toolbar-free A4 HTML with absolutized URLs', () => {
  const doc = buildDirectPrintDocument({
    title: '字趣启蒙-睡前微阅读-月亮敲敲门',
    bodyHtml: '<section class="print-page"><img src="/api/illustrations/file/pic-abc.jpg?v=1" /></section>',
    cssText: '.print-page { background: #fff; }',
    origin: 'http://localhost:3000',
    inkSaver: false,
  });
  assert.ok(doc.startsWith('<!DOCTYPE html>'));
  assert.ok(doc.includes('@page'));
  assert.equal(doc.includes('standalone-toolbar'), false);
  assert.ok(doc.includes('http://localhost:3000/api/illustrations/file/pic-abc.jpg?v=1'));
});

test('replaceImageSrcsWithMap embeds matched image URLs as data URIs while preserving unmatched URLs', () => {
  const html =
    '<div><img src="/api/illustrations/file/a.jpg?v=1" alt="a" /><img src="/api/illustrations/file/b.jpg?v=2" alt="b" /></div>';
  const map = new Map<string, string>([
    ['/api/illustrations/file/a.jpg?v=1', 'data:image/jpeg;base64,AAA'],
  ]);
  const out = replaceImageSrcsWithMap(html, map);
  assert.ok(out.includes('src="data:image/jpeg;base64,AAA"'));
  assert.ok(out.includes('src="/api/illustrations/file/b.jpg?v=2"'));
});

