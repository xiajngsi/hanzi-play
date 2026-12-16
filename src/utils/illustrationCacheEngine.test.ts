import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIllustrationFileUrl,
  cacheKeyToSafeFilename,
  isSafeStoredFilename,
  mergeIllustrationMaps,
  mimeTypeFromStoredFilename,
  sanitizeIllustrationCacheKey,
} from './illustrationCacheEngine';

test('sanitizeIllustrationCacheKey accepts valid CJK and ASCII keys and rejects traversal/control chars', () => {
  assert.equal(sanitizeIllustrationCacheKey('char-picto-晴'), 'char-picto-晴');
  assert.equal(sanitizeIllustrationCacheKey('  radical-17-origin  '), 'radical-17-origin');
  assert.equal(sanitizeIllustrationCacheKey(''), null);
  assert.equal(sanitizeIllustrationCacheKey('../etc/passwd'), null);
  assert.equal(sanitizeIllustrationCacheKey('foo/bar'), null);
  assert.equal(sanitizeIllustrationCacheKey('foo\\bar'), null);
  assert.equal(sanitizeIllustrationCacheKey('a'.repeat(121)), null);
});

test('cacheKeyToSafeFilename produces deterministic ASCII-safe filenames and passes safety check', () => {
  const f1 = cacheKeyToSafeFilename('char-picto-晴', 'image/png');
  const f2 = cacheKeyToSafeFilename('char-picto-晴', 'image/png');
  const f3 = cacheKeyToSafeFilename('char-picto-清', 'image/jpeg');

  assert.equal(f1, f2);
  assert.notEqual(f1, f3);
  assert.ok(f1.endsWith('.png'));
  assert.ok(f3.endsWith('.jpg'));
  assert.equal(isSafeStoredFilename(f1), true);
  assert.equal(isSafeStoredFilename(f3), true);
  assert.equal(isSafeStoredFilename('../pic-0123456789abcdef01234567.png'), false);
  assert.equal(isSafeStoredFilename('random.png'), false);
  assert.equal(mimeTypeFromStoredFilename(f1), 'image/png');
  assert.equal(mimeTypeFromStoredFilename(f3), 'image/jpeg');
});

test('buildIllustrationFileUrl and mergeIllustrationMaps preserve local backups and prioritize fresh server URLs', () => {
  const url = buildIllustrationFileUrl('pic-0123456789abcdef01234567.png', 1734000000000);
  assert.equal(url, '/api/illustrations/file/pic-0123456789abcdef01234567.png?v=1734000000000');

  const merged = mergeIllustrationMaps(
    {
      'char-picto-晴': 'data:image/jpeg;base64,OLD',
      'char-picto-青': 'data:image/jpeg;base64,LOCAL_ONLY',
    },
    {
      'char-picto-晴': '/api/illustrations/file/pic-0123456789abcdef01234567.png?v=2',
      'char-picto-清': '/api/illustrations/file/pic-abcdef0123456789abcdef01.png?v=2',
    }
  );

  assert.equal(
    merged['char-picto-晴'],
    '/api/illustrations/file/pic-0123456789abcdef01234567.png?v=2'
  );
  assert.equal(merged['char-picto-青'], 'data:image/jpeg;base64,LOCAL_ONLY');
  assert.equal(
    merged['char-picto-清'],
    '/api/illustrations/file/pic-abcdef0123456789abcdef01.png?v=2'
  );
});
