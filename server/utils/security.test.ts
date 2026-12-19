import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  sanitizeEmail,
  sanitizeText,
  verifyPassword,
} from './security';

test('hashPassword produces unique salted hashes that verify cleanly', () => {
  const h1 = hashPassword('CorrectHorseBatteryStaple!');
  const h2 = hashPassword('CorrectHorseBatteryStaple!');

  assert.notEqual(h1, h2);
  assert.equal(verifyPassword('CorrectHorseBatteryStaple!', h1), true);
  assert.equal(verifyPassword('WrongPassword', h1), false);
  assert.equal(verifyPassword('anything', 'malformed'), false);
});

test('session token hashing is deterministic and distinct per token', () => {
  const t1 = generateSessionToken();
  const t2 = generateSessionToken();
  assert.notEqual(t1, t2);
  assert.equal(hashSessionToken(t1), hashSessionToken(t1));
  assert.notEqual(hashSessionToken(t1), hashSessionToken(t2));
});

test('sanitizeEmail and sanitizeText normalize inputs safely', () => {
  assert.equal(sanitizeEmail('  Student@University.EDU '), 'student@university.edu');
  assert.equal(sanitizeText('  hello\0world  ', 8), 'hellowor');
});
