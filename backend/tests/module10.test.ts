import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveTicketPriority, generateTicketReference } from '../src/controllers/module10.controller';

test('Module 10: generates unique WV-SUP ticket references with current year', () => {
  const ref1 = generateTicketReference(new Date('2026-12-23T10:00:00Z'));
  const ref2 = generateTicketReference(new Date('2026-12-23T10:00:00Z'));
  assert.match(ref1, /^WV-SUP-2026-\d{6}$/);
  assert.notEqual(ref1, ref2);
});

test('Module 10: derives support priority accurately from issue category', () => {
  assert.equal(deriveTicketPriority('SECURITY'), 'URGENT');
  assert.equal(deriveTicketPriority('PRIVACY'), 'URGENT');
  assert.equal(deriveTicketPriority('PAYMENT'), 'HIGH');
  assert.equal(deriveTicketPriority('REFUND'), 'HIGH');
  assert.equal(deriveTicketPriority('BOOKING'), 'HIGH');
  assert.equal(deriveTicketPriority('RECRUITMENT'), 'NORMAL');
  assert.equal(deriveTicketPriority('OTHER'), 'LOW');
});
