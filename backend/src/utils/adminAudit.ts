import crypto from 'crypto';
import { prisma } from './prisma';

export const ADMIN_PERMISSIONS = [
  'admin.dashboard.view',
  'admin.users.view',
  'admin.users.suspend',
  'admin.users.reactivate',
  'admin.users.revoke_sessions',
  'admin.users.deletion_review',
  'admin.verification.view',
  'admin.verification.decide',
  'admin.marketplace.moderate',
  'admin.reports.manage',
  'admin.finance.view',
  'admin.finance.refund_review',
  'admin.finance.refund_approve',
  'admin.finance.payout_view',
  'admin.finance.payout_approve',
  'admin.audit.view',
  'admin.audit.export',
  'admin.security.investigate',
  'admin.settings.manage',
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const ADMIN_ROLE_PERMISSIONS: Record<string, readonly AdminPermission[]> = {
  SUPER_ADMIN: ADMIN_PERMISSIONS,
  OPERATIONS_ADMIN: [
    'admin.dashboard.view',
    'admin.users.view',
    'admin.users.suspend',
    'admin.users.reactivate',
    'admin.verification.view',
    'admin.verification.decide',
    'admin.marketplace.moderate',
    'admin.reports.manage',
    'admin.audit.view',
  ],
  SUPPORT_ADMIN: [
    'admin.dashboard.view',
    'admin.users.view',
    'admin.users.revoke_sessions',
    'admin.users.deletion_review',
    'admin.reports.manage',
  ],
  VERIFICATION_ADMIN: [
    'admin.dashboard.view',
    'admin.verification.view',
    'admin.verification.decide',
    'admin.audit.view',
  ],
  MODERATOR: [
    'admin.dashboard.view',
    'admin.marketplace.moderate',
    'admin.reports.manage',
    'admin.audit.view',
  ],
  FINANCE_ADMIN: [
    'admin.dashboard.view',
    'admin.finance.view',
    'admin.finance.refund_review',
    'admin.finance.refund_approve',
    'admin.finance.payout_view',
    'admin.finance.payout_approve',
    'admin.audit.view',
    'admin.audit.export',
  ],
  SECURITY_ADMIN: [
    'admin.dashboard.view',
    'admin.users.view',
    'admin.users.revoke_sessions',
    'admin.audit.view',
    'admin.security.investigate',
  ],
  AUDIT_VIEWER: ['admin.dashboard.view', 'admin.audit.view'],
};

const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'tokenHash',
  'secret',
  'mfaSecretEnc',
  'resetToken',
  'cookie',
  'authorization',
  'cvv',
  'cardNumber',
]);

export function redactSensitiveMetadata(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(key) || /password|secret|token|cookie/i.test(key)) {
      output[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      output[key] = redactSensitiveMetadata(value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

export function computeAuditEventHash(params: {
  previousHash: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  result: string;
  severity: string;
  sourceModule: string;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAtIso: string;
}): string {
  const canonical = JSON.stringify({
    previousHash: params.previousHash,
    actorId: params.actorId,
    actorRole: params.actorRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    result: params.result,
    severity: params.severity,
    sourceModule: params.sourceModule,
    reason: params.reason,
    metadata: params.metadata,
    createdAtIso: params.createdAtIso,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function verifyAuditChainRecords(
  records: Array<{
    id: string;
    actorId: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string;
    result: string;
    severity: string;
    sourceModule: string;
    reason: string | null;
    metadata: unknown;
    previousHash: string;
    eventHash: string;
    createdAt: Date;
  }>
): { valid: boolean; checkedCount: number; brokenAtId: string | null } {
  let expectedPrev = 'GENESIS';
  for (const rec of records) {
    if (rec.previousHash !== expectedPrev) {
      return { valid: false, checkedCount: records.length, brokenAtId: rec.id };
    }
    const computed = computeAuditEventHash({
      previousHash: rec.previousHash,
      actorId: rec.actorId,
      actorRole: rec.actorRole,
      action: rec.action,
      targetType: rec.targetType,
      targetId: rec.targetId,
      result: rec.result,
      severity: rec.severity,
      sourceModule: rec.sourceModule,
      reason: rec.reason,
      metadata: redactSensitiveMetadata(rec.metadata),
      createdAtIso: rec.createdAt.toISOString(),
    });
    if (computed !== rec.eventHash) {
      return { valid: false, checkedCount: records.length, brokenAtId: rec.id };
    }
    expectedPrev = rec.eventHash;
  }
  return { valid: true, checkedCount: records.length, brokenAtId: null };
}

export async function recordAuditEvent(params: {
  actorId: string;
  actorRole?: string;
  action: string;
  targetType: string;
  targetId: string;
  result?: 'SUCCESS' | 'DENIED' | 'FAILED';
  severity?: 'INFO' | 'WARNING' | 'HIGH' | 'CRITICAL';
  sourceModule?: string;
  reason?: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    const safeMetadata = redactSensitiveMetadata(params.metadata || {});
    const latest = await prisma.auditEvent.findFirst({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { eventHash: true },
    });
    const previousHash = latest?.eventHash || 'GENESIS';
    const createdAt = new Date();
    const actorRole = params.actorRole || 'ADMIN';
    const result = params.result || 'SUCCESS';
    const severity = params.severity || 'INFO';
    const sourceModule = params.sourceModule || 'ADMIN';
    const reason = params.reason || null;

    const eventHash = computeAuditEventHash({
      previousHash,
      actorId: params.actorId,
      actorRole,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      result,
      severity,
      sourceModule,
      reason,
      metadata: safeMetadata,
      createdAtIso: createdAt.toISOString(),
    });

    const created = await prisma.auditEvent.create({
      data: {
        actorId: params.actorId,
        actorRole,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        result,
        severity,
        sourceModule,
        reason,
        correlationId: params.correlationId || crypto.randomUUID(),
        metadata: safeMetadata as object,
        previousHash,
        eventHash,
        createdAt,
      },
    });

    await prisma.adminAction
      .create({
        data: {
          adminId: params.actorId,
          action: params.action,
          targetType: params.targetType,
          targetId: params.targetId,
          details: reason || undefined,
        },
      })
      .catch(() => {});

    return created;
  } catch {
    return null;
  }
}

export function roundInr(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
