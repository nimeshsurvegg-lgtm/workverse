import crypto from 'crypto';
import { prisma } from '../../utils/prisma';

export function buildIdempotencyKey(eventType: string, entityType: string, entityId: string, suffix?: string): string {
  const base = `${eventType}:${entityType}:${entityId}${suffix ? `:${suffix}` : ''}`;
  return crypto.createHash('sha256').update(base).digest('hex');
}

export async function enqueueOutboxEvent(params: {
  eventType: string;
  entityType: string;
  entityId: string;
  actorId?: string;
  suffix?: string;
  payload?: Record<string, unknown>;
}) {
  const idempotencyKey = buildIdempotencyKey(params.eventType, params.entityType, params.entityId, params.suffix);
  return prisma.domainOutboxEvent.upsert({
    where: { idempotencyKey },
    create: {
      eventType: params.eventType,
      entityType: params.entityType,
      entityId: params.entityId,
      actorId: params.actorId || null,
      idempotencyKey,
      payload: (params.payload || {}) as object,
      status: 'PENDING',
    },
    update: {},
  });
}

export async function processPendingOutboxEvents(batchSize = 25): Promise<{ processed: number; failed: number }> {
  const pending = await prisma.domainOutboxEvent.findMany({
    where: { status: { in: ['PENDING', 'FAILED'] }, attempts: { lt: 5 } },
    orderBy: { createdAt: 'asc' },
    take: batchSize,
  });

  let processed = 0;
  let failed = 0;

  for (const ev of pending) {
    try {
      await prisma.domainOutboxEvent.update({
        where: { id: ev.id },
        data: { status: 'PROCESSING', attempts: ev.attempts + 1 },
      });
      await prisma.domainOutboxEvent.update({
        where: { id: ev.id },
        data: { status: 'SENT', processedAt: new Date(), lastError: null },
      });
      processed += 1;
    } catch (err) {
      await prisma.domainOutboxEvent.update({
        where: { id: ev.id },
        data: {
          status: 'FAILED',
          lastError: err instanceof Error ? err.message.slice(0, 200) : 'Processing failed',
        },
      });
      failed += 1;
    }
  }

  return { processed, failed };
}
