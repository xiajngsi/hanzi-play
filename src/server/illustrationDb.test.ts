import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { IllustrationDatabase } from './illustrationDb.ts';

test('IllustrationDatabase stores, serves, updates, and deletes binary image blobs', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ziqu-illus-db-'));
  const dbPath = path.join(tmpDir, 'illustrations.db');
  const db = new IllustrationDatabase(dbPath);

  try {
    const sampleBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const saved = db.upsertIllustration({
      cacheKey: 'radical-1-origin',
      data: sampleBytes,
      mimeType: 'image/jpeg',
      prompt: 'test prompt',
      model: 'gemini-3.1-flash-lite-image',
    });

    assert.match(saved.url, /^\/api\/illustrations\/file\/pic-[a-f0-9]+\.jpg\?v=\d+$/);
    assert.equal(db.getIllustrationUrl('radical-1-origin'), saved.url);

    const fetched = db.getIllustrationByFilename(saved.filename);
    assert.ok(fetched);
    assert.equal(fetched.mimeType, 'image/jpeg');
    assert.deepEqual(fetched.data, sampleBytes);

    const all = db.getAllIllustrationUrls();
    assert.equal(all['radical-1-origin'], saved.url);

    const coverage = db.getRadicalIllustrationCoverage([1, 2, 3]);
    assert.equal(coverage.totalSlots, 6);
    assert.equal(coverage.generatedCount, 1);
    assert.equal(coverage.missingCount, 5);
    assert.equal(coverage.missingSlots[0].cacheKey, 'radical-1-scene');

    assert.equal(db.deleteIllustration('radical-1-origin'), true);
    assert.equal(db.getIllustrationUrl('radical-1-origin'), null);
    assert.equal(db.getTotalCount(), 0);
  } finally {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('IllustrationDatabase migrates legacy manifest.json disk cache on startup', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ziqu-illus-legacy-'));
  const legacyFilename = 'pic-0123456789abcdef01234567.jpg';
  const payload = Buffer.alloc(64, 0xab);
  fs.writeFileSync(path.join(tmpDir, legacyFilename), payload);
  fs.writeFileSync(
    path.join(tmpDir, 'manifest.json'),
    JSON.stringify({
      'char-picto-晴': {
        filename: legacyFilename,
        mimeType: 'image/jpeg',
        updatedAt: 1735000000000,
      },
    }),
    'utf-8'
  );

  const db = new IllustrationDatabase(path.join(tmpDir, 'illustrations.db'), tmpDir);
  try {
    assert.equal(db.getTotalCount(), 1);
    const url = db.getIllustrationUrl('char-picto-晴');
    assert.equal(url, `/api/illustrations/file/${legacyFilename}?v=1735000000000`);
    const record = db.getIllustrationByFilename(legacyFilename);
    assert.ok(record);
    assert.deepEqual(record.data, payload);
  } finally {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
