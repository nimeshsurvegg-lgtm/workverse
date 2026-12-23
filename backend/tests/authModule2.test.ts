import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateBase32Secret,
  generateRecoveryCodes,
  generateSixDigitOtp,
  generateTotpCode,
  hmacOtp,
  maskDestination,
  normalizeEmail,
  normalizePhone,
  safeEqualHex,
  scorePasswordStrength,
  verifyTotpCode,
} from '../src/utils/authSecurity';

test('normalizes email and E.164 Indian mobile numbers', () => {
  assert.equal(normalizeEmail('  Alex@WorkVerse.IO '), 'alex@workverse.io');
  assert.equal(normalizePhone('98200 12345', '+91'), '+919820012345');
  assert.equal(normalizePhone('+91 98200-12345', '+91'), '+919820012345');
  assert.equal(normalizePhone('123', '+91'), null);
});

test('masks email and phone destinations without leaking raw identifiers', () => {
  assert.equal(maskDestination('alex@workverse.io', 'EMAIL'), 'al**@workverse.io');
  const maskedPhone = maskDestination('+919820012345', 'PHONE');
  assert.ok(maskedPhone.includes('*'));
  assert.ok(maskedPhone.endsWith('2345'));
});

test('generates 6-digit OTPs and verifies HMAC hashes in constant time', () => {
  const code = generateSixDigitOtp();
  assert.match(code, /^\d{6}$/);
  const h1 = hmacOtp('user1:EMAIL:ch1', code);
  const h2 = hmacOtp('user1:EMAIL:ch1', code);
  const hWrong = hmacOtp('user1:EMAIL:ch1', '000000');
  assert.equal(safeEqualHex(h1, h2), true);
  assert.equal(safeEqualHex(h1, hWrong), code === '000000');
});

test('scores password strength and flags common passwords', () => {
  const weak = scorePasswordStrength('password123!');
  assert.equal(weak.isCommon, true);
  assert.equal(weak.label, 'Weak');

  const strong = scorePasswordStrength('WkV#2026!MumbaiSafe');
  assert.equal(strong.isCommon, false);
  assert.equal(strong.label, 'Strong');
});

test('generates and verifies RFC-6238 TOTP codes and recovery codes', () => {
  const secret = generateBase32Secret();
  assert.ok(secret.length >= 24);
  const code = generateTotpCode(secret);
  assert.equal(verifyTotpCode(secret, code), true);
  assert.equal(verifyTotpCode(secret, '123456'), code === '123456');

  const recovery = generateRecoveryCodes(6);
  assert.equal(recovery.length, 6);
  assert.match(recovery[0], /^[0-9A-F]{4}-[0-9A-F]{4}$/);
});
