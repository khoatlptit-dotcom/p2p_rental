import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('firestore.rules enforces default deny, PII isolation, and Eight Pillars guards', () => {
  assert.match(rulesContent, /rules_version = '2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /function isAdmin\(\)/);
  assert.match(rulesContent, /email_verified == true/);
  assert.match(rulesContent, /match \/users\/\{userId\}\/private\/\{docId\}/);
  assert.match(rulesContent, /match \/bookings\/\{bookingId\}/);
  assert.match(rulesContent, /match \/messages\/\{messageId\}/);
  assert.match(rulesContent, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
});
