import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BLUEPRINT_LIMITS,
  isValidFirestoreDocId,
  sanitizeProgressForFirestore,
  sanitizeStoryForFirestore,
} from './src/utils/cloudSyncEngine';
import { createDefaultProgress } from './src/utils/literacyEngine';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const BLUEPRINT_PATH = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(RULES_PATH, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8')) as {
  entities: Record<string, { properties: Record<string, unknown>; required: string[] }>;
  firestore: Record<string, { schema: string }>;
};

test('Dirty Dozen #1-#4: Default-deny net, email verification, and strict owner isolation', () => {
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isVerifiedOwner\(userId\)/);
  assert.match(rulesText, /request\.auth\.uid == userId/);
  assert.match(rulesText, /data\.ownerId == request\.auth\.uid/);
  assert.match(rulesText, /data\.ownerId == userId/);
});

test('Dirty Dozen #5-#6: Identity spoofing and Master Gate parent existence', () => {
  assert.match(rulesText, /function parentUserExists\(userId\)/);
  assert.match(
    rulesText,
    /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/
  );
  // Every subcollection match block enforces parentUserExists(userId)
  const parentGateCount = (rulesText.match(/parentUserExists\(userId\)/g) ?? []).length;
  assert.ok(parentGateCount >= 8, `Expected >= 8 parentUserExists gates, found ${parentGateCount}`);
});

test('Dirty Dozen #7-#9: Shadow field injection, immutable fields, and server timestamp integrity', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.uid == existing\(\)\.uid/);
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
});

test('Dirty Dozen #10-#12: Path ID hardening, volumetric caps, and blanket list denial', () => {
  // ID poisoning protection
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.equal(isValidFirestoreDocId('bad..id$$$'), false);
  assert.equal(isValidFirestoreDocId('x'.repeat(200)), false);

  // Volumetric caps on lists & strings
  assert.match(rulesText, /isBoundedStringList\(data\.recognizedChars, 1500, 16\)/);
  assert.match(rulesText, /isBoundedIntList\(data\.masteredRadicals, 100\)/);
  assert.match(rulesText, /data\.title\.size\(\) <= 60/);

  // Blanket collection list protection
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*?allow list: if false;/);
  assert.match(rulesText, /match \/progress\/\{progressId\}[\s\S]*?allow list: if false;/);
  assert.match(
    rulesText,
    /match \/stories\/\{storyId\}[\s\S]*?allow list: if isVerifiedOwner\(userId\)[\s\S]*?resource\.data\.ownerId == request\.auth\.uid;/
  );
  // Only AI stories can be deleted
  assert.match(rulesText, /existing\(\)\.source == 'ai'/);
});

test('Client serializers stay in exact key parity with firebase-blueprint.json & firestore.rules', () => {
  const progressPayload = sanitizeProgressForFirestore(createDefaultProgress(), 'u1');
  const expectedProgressKeys = Object.keys(blueprint.entities.LearningProgressDoc.properties)
    .filter((k) => k !== 'createdAt' && k !== 'updatedAt')
    .sort();
  assert.deepEqual(Object.keys(progressPayload).sort(), expectedProgressKeys);

  const storyPayload = sanitizeStoryForFirestore(
    {
      id: 'ai-1',
      title: '测试故事',
      theme: 'warm-daily',
      source: 'ai',
      createdAt: '2026-12-16',
      targetChars: ['晴'],
      knownSupportCount: 5,
      sentences: [],
      vocabulary: [],
      parentQuestions: ['你喜欢这个故事吗？'],
      illustrationPrompt: 'Watercolor sunny park',
      completedChecks: { fingerRead: false, spottedChars: false, retold: false },
    },
    'u1'
  );
  const expectedStoryKeys = Object.keys(blueprint.entities.BedtimeStoryDoc.properties)
    .filter((k) => k !== 'createdAt' && k !== 'updatedAt')
    .sort();
  assert.deepEqual(Object.keys(storyPayload).sort(), expectedStoryKeys);
  assert.equal(BLUEPRINT_LIMITS.MAX_CHAR_LIST, 1500);
});
