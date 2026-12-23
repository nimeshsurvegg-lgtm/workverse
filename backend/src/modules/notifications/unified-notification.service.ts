import { NotificationType } from '@prisma/client';
import { prisma } from '../../utils/prisma';
import { enqueueOutboxEvent } from '../events/outbox.service';

export type NotificationCategoryKey = 'recruitment' | 'bookings' | 'events' | 'security';

export function shouldDeliverChannel(params: {
  category: NotificationCategoryKey;
  channel: 'inApp' | 'email';
  preferences?: Record<string, boolean> | null;
}): boolean {
  // Security in-app notifications are mandatory and cannot be suppressed
  if (params.category === 'security' && params.channel === 'inApp') {
    return true;
  }
  const key = `${params.category}${params.channel === 'inApp' ? 'InApp' : 'Email'}`;
  if (!params.preferences || typeof params.preferences[key] !== 'boolean') {
    return params.channel === 'inApp' ? true : params.category !== 'events';
  }
  return params.preferences[key];
}

export async function dispatchUnifiedNotification(params: {
  userId: string;
  type: NotificationType;
  category: NotificationCategoryKey;
  title: string;
  message: string;
  link?: string;
  idempotencySuffix?: string;
}) {
  const prefRow = await prisma.userPreference.findUnique({
    where: { userId: params.userId },
    select: { notificationChannels: true },
  });

  const deliverInApp = shouldDeliverChannel({
    category: params.category,
    channel: 'inApp',
    preferences: (prefRow?.notificationChannels as Record<string, boolean>) || null,
  });

  if (!deliverInApp) {
    return { suppressed: true, notification: null };
  }

  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link,
    },
  });

  await enqueueOutboxEvent({
    eventType: 'NotificationDispatched',
    entityType: 'NOTIFICATION',
    entityId: notification.id,
    actorId: params.userId,
    suffix: params.idempotencySuffix,
    payload: { category: params.category, type: params.type },
  }).catch(() => {});

  return { suppressed: false, notification };
}
