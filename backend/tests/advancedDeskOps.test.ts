import test from 'node:test';
import assert from 'node:assert/strict';
import { canCheckInEarly, generateVisitorPassCode } from '../src/controllers/advancedDeskOps.controller';

test('Advanced DeskOps: enforces early check-in window policy', () => {
  assert.equal(
    canCheckInEarly({ earlyCheckInAllowed: false, earlyCheckInMinutes: 15, minutesBeforeStart: 10 }).allowed,
    false
  );
  assert.equal(
    canCheckInEarly({ earlyCheckInAllowed: true, earlyCheckInMinutes: 15, minutesBeforeStart: 10 }).allowed,
    true
  );
  assert.equal(
    canCheckInEarly({ earlyCheckInAllowed: true, earlyCheckInMinutes: 15, minutesBeforeStart: 30 }).allowed,
    false
  );
  assert.equal(
    canCheckInEarly({ earlyCheckInAllowed: false, earlyCheckInMinutes: 0, minutesBeforeStart: 0 }).allowed,
    true
  );
});

test('Advanced DeskOps: generates unique WV-VIS visitor pass codes', () => {
  const c1 = generateVisitorPassCode();
  const c2 = generateVisitorPassCode();
  assert.match(c1, /^WV-VIS-\d{6}$/);
  assert.notEqual(c1, c2);
});
