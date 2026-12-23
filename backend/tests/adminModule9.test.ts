import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_PERMISSIONS,
  computeAuditEventHash,
  redactSensitiveMetadata,
  roundInr,
  verifyAuditChainRecords,
  csvEscape,
} from '../src/utils/adminAudit';

test('Module 9: redacts secrets, passwords, and tokens from audit metadata', () => {
  const clean = redactSensitiveMetadata({
    action: 'SUSPEND_USER',
    passwordHash: 'abc123',
    resetToken: 'tok-999',
    nested: { cookie: 'wv_session=xyz', note: 'policy violation' },
  });
  assert.equal(clean.action, 'SUSPEND_USER');
  assert.equal(clean.passwordHash, '[REDACTED]');
  assert.equal(clean.resetToken, '[REDACTED]');
  assert.equal((clean.nested as Record<string, unknown>).cookie, '[REDACTED]');
  assert.equal((clean.nested as Record<string, unknown>).note, 'policy violation');
});

test('Module 9: tamper-evident audit hash chain detects alteration', () => {
  const t1 = new Date('2026-12-23T10:00:00.000Z');
  const h1 = computeAuditEventHash({
    previousHash: 'GENESIS',
    actorId: 'admin-1',
    actorRole: 'ADMIN',
    action: 'VERIFY_COMPANY',
    targetType: 'COMPANY',
    targetId: 'comp-1',
    result: 'SUCCESS',
    severity: 'INFO',
    sourceModule: 'ADMIN',
    reason: 'Checked docs',
    metadata: {},
    createdAtIso: t1.toISOString(),
  });
  const t2 = new Date('2026-12-23T10:05:00.000Z');
  const h2 = computeAuditEventHash({
    previousHash: h1,
    actorId: 'admin-1',
    actorRole: 'ADMIN',
    action: 'SUSPEND_USER',
    targetType: 'USER',
    targetId: 'user-2',
    result: 'SUCCESS',
    severity: 'HIGH',
    sourceModule: 'ADMIN',
    reason: 'Abuse report',
    metadata: {},
    createdAtIso: t2.toISOString(),
  });

  const records = [
    {
      id: 'e1',
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      action: 'VERIFY_COMPANY',
      targetType: 'COMPANY',
      targetId: 'comp-1',
      result: 'SUCCESS',
      severity: 'INFO',
      sourceModule: 'ADMIN',
      reason: 'Checked docs',
      metadata: {},
      previousHash: 'GENESIS',
      eventHash: h1,
      createdAt: t1,
    },
    {
      id: 'e2',
      actorId: 'admin-1',
      actorRole: 'ADMIN',
      action: 'SUSPEND_USER',
      targetType: 'USER',
      targetId: 'user-2',
      result: 'SUCCESS',
      severity: 'HIGH',
      sourceModule: 'ADMIN',
      reason: 'Abuse report',
      metadata: {},
      previousHash: h1,
      eventHash: h2,
      createdAt: t2,
    },
  ];

  assert.equal(verifyAuditChainRecords(records).valid, true);
  const tampered = [{ ...records[0], reason: 'Forged reason' }, records[1]];
  const check = verifyAuditChainRecords(tampered);
  assert.equal(check.valid, false);
  assert.equal(check.brokenAtId, 'e1');
});

test('Module 9: defines granular admin permissions and rounds INR accurately', () => {
  assert.ok(ADMIN_PERMISSIONS.includes('admin.audit.verify' as never) || ADMIN_PERMISSIONS.includes('admin.audit.view'));
  assert.ok(ADMIN_PERMISSIONS.includes('admin.finance.refund_approve'));
  assert.equal(roundInr(290 * 0.05), 14.5);
  assert.equal(csvEscape('Hello, "World"'), '"Hello, ""World"""');
});
