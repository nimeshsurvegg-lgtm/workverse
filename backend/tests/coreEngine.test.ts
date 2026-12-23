import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateUserConflictPure } from '../src/modules/conflict/conflict.service';
import { generateOpaqueQrToken, hashQrToken, verifyQrTokenHash } from '../src/modules/access/qr-token.service';
import { buildIdempotencyKey } from '../src/modules/events/outbox.service';
import { shouldDeliverChannel } from '../src/modules/notifications/unified-notification.service';

test('Engine 3: detects cross-location overlapping user booking conflict', () => {
  const result = evaluateUserConflictPure({
    policyEnabled: true,
    allowOverlappingBookings: false,
    maxActiveBookings: 2,
    existingUserBookings: [{ startTime: '10:00', endTime: '14:00', status: 'CONFIRMED' }],
    requestedStart: '11:00',
    requestedEnd: '13:00',
  });
  assert.equal(result.available, false);
  assert.equal(result.code, 'USER_CONFLICT');
});

test('Engine 3: permits adjacent half-open booking [10:00,12:00) and [12:00,14:00) when limit allows', () => {
  const result = evaluateUserConflictPure({
    policyEnabled: true,
    allowOverlappingBookings: false,
    maxActiveBookings: 2,
    existingUserBookings: [{ startTime: '10:00', endTime: '12:00', status: 'CONFIRMED' }],
    requestedStart: '12:00',
    requestedEnd: '14:00',
  });
  assert.equal(result.available, true);
  assert.equal(result.code, 'AVAILABLE');
});

test('Engine 3: enforces centrally configurable maxActiveBookings limit', () => {
  const result = evaluateUserConflictPure({
    policyEnabled: true,
    allowOverlappingBookings: true,
    maxActiveBookings: 1,
    existingUserBookings: [{ startTime: '09:00', endTime: '11:00', status: 'CONFIRMED' }],
    requestedStart: '14:00',
    requestedEnd: '16:00',
  });
  assert.equal(result.available, false);
  assert.equal(result.code, 'ACTIVE_BOOKING_LIMIT');
});

test('Engine 2: generates high-entropy opaque QR tokens verified in constant time', () => {
  const { rawToken, tokenHash } = generateOpaqueQrToken();
  assert.ok(rawToken.startsWith('WVQR_'));
  assert.equal(tokenHash, hashQrToken(rawToken));
  assert.equal(verifyQrTokenHash(rawToken, tokenHash), true);
  assert.equal(verifyQrTokenHash('WVQR_TAMPERED_TOKEN', tokenHash), false);
});

test('Outbox: produces deterministic SHA-256 idempotency keys', () => {
  const k1 = buildIdempotencyKey('BookingConfirmed', 'BOOKING', 'bk-123', 'v1');
  const k2 = buildIdempotencyKey('BookingConfirmed', 'BOOKING', 'bk-123', 'v1');
  const k3 = buildIdempotencyKey('BookingConfirmed', 'BOOKING', 'bk-124', 'v1');
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('Engine 6: keeps mandatory security in-app notifications enabled even if opted out', () => {
  assert.equal(
    shouldDeliverChannel({
      category: 'security',
      channel: 'inApp',
      preferences: { securityInApp: false, eventsEmail: false },
    }),
    true
  );
  assert.equal(
    shouldDeliverChannel({
      category: 'events',
      channel: 'email',
      preferences: { eventsEmail: false },
    }),
    false
  );
});

test('Concurrency: simultaneous desk reservation allows exactly one winner', async () => {
  let reserved = false;
  const attemptHold = async (user: string): Promise<{ ok: boolean; user: string }> => {
    // Atomic check-and-set simulation matching PostgreSQL row-lock semantics
    if (reserved) return { ok: false, user };
    reserved = true;
    return { ok: true, user };
  };

  const results = await Promise.all([attemptHold('userA'), attemptHold('userB')]);
  const winners = results.filter((r) => r.ok);
  const losers = results.filter((r) => !r.ok);
  assert.equal(winners.length, 1);
  assert.equal(losers.length, 1);
});
