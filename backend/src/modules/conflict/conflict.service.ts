import { prisma } from '../../utils/prisma';
import { timesOverlapWithBuffer } from '../../utils/operations';
import { timeToMinutes } from '../../utils/availability';

export type ConflictCode =
  | 'AVAILABLE'
  | 'INVENTORY_CONFLICT'
  | 'USER_CONFLICT'
  | 'CAPACITY_EXCEEDED'
  | 'MAINTENANCE_BLOCK'
  | 'OUTSIDE_OPERATING_HOURS'
  | 'HOLD_CONFLICT'
  | 'ACTIVE_BOOKING_LIMIT';

export interface ConflictCheckResult {
  code: ConflictCode;
  available: boolean;
  message: string;
}

export async function getActiveConflictPolicy() {
  return prisma.bookingConflictPolicy.upsert({
    where: { id: 'default' },
    create: {
      id: 'default',
      policyName: 'Standard Active Booking Policy',
      maxActiveBookings: 1,
      allowOverlappingBookings: false,
      holdDurationMinutes: 10,
      isEnabled: true,
    },
    update: {},
  });
}

export function evaluateUserConflictPure(params: {
  policyEnabled: boolean;
  allowOverlappingBookings: boolean;
  maxActiveBookings: number;
  existingUserBookings: Array<{ startTime: string; endTime: string; status: string }>;
  requestedStart: string;
  requestedEnd: string;
}): ConflictCheckResult {
  if (!params.policyEnabled) {
    return { code: 'AVAILABLE', available: true, message: 'No active user conflict policy.' };
  }

  const active = params.existingUserBookings.filter((b) =>
    ['HELD', 'PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(b.status)
  );

  if (!params.allowOverlappingBookings) {
    const overlap = active.some((b) =>
      timesOverlapWithBuffer(b.startTime, b.endTime, params.requestedStart, params.requestedEnd, 0)
    );
    if (overlap) {
      return {
        code: 'USER_CONFLICT',
        available: false,
        message: 'You already have an active workspace booking during this time.',
      };
    }
  }

  if (params.maxActiveBookings > 0 && active.length >= params.maxActiveBookings) {
    return {
      code: 'ACTIVE_BOOKING_LIMIT',
      available: false,
      message: `Active booking policy permits at most ${params.maxActiveBookings} active workspace booking(s) at a time.`,
    };
  }

  return { code: 'AVAILABLE', available: true, message: 'No user conflicts detected.' };
}

export async function checkUnifiedBookingConflicts(params: {
  userId: string;
  workspaceId: string;
  listingId?: string;
  deskId?: string;
  bookingDateStr: string;
  startTime: string;
  endTime: string;
  seats?: number;
}): Promise<ConflictCheckResult> {
  const workspace = await prisma.workspace.findUnique({
    where: { id: params.workspaceId },
    select: { id: true, openingHours: true, bufferMinutes: true, isActive: true },
  });
  if (!workspace || !workspace.isActive) {
    return { code: 'MAINTENANCE_BLOCK', available: false, message: 'This workspace is currently unavailable.' };
  }

  // Opening hours validation
  if (workspace.openingHours && workspace.openingHours.includes('-')) {
    const [openStr, closeStr] = workspace.openingHours.split('-').map((s) => s.trim());
    if (timeToMinutes(params.startTime) < timeToMinutes(openStr) || timeToMinutes(params.endTime) > timeToMinutes(closeStr)) {
      return {
        code: 'OUTSIDE_OPERATING_HOURS',
        available: false,
        message: `Requested time is outside opening hours (${workspace.openingHours}).`,
      };
    }
  }

  const bookingDate = new Date(`${params.bookingDateStr}T00:00:00.000Z`);

  // 1. Desk maintenance / conflict check
  if (params.deskId) {
    const desk = await prisma.desk.findUnique({
      where: { id: params.deskId },
      select: { id: true, status: true },
    });
    if (!desk || ['MAINTENANCE', 'BLOCKED', 'UNAVAILABLE'].includes(desk.status)) {
      return { code: 'MAINTENANCE_BLOCK', available: false, message: 'Selected desk is under maintenance or blocked.' };
    }

    const deskBookings = await prisma.booking.findMany({
      where: {
        deskId: params.deskId,
        bookingDate,
        status: { in: ['HELD', 'PENDING', 'CONFIRMED', 'CHECKED_IN'] },
      },
      select: { startTime: true, endTime: true },
    });
    if (deskBookings.some((b) => timesOverlapWithBuffer(b.startTime, b.endTime, params.startTime, params.endTime, workspace.bufferMinutes))) {
      return { code: 'INVENTORY_CONFLICT', available: false, message: 'This time slot is no longer available. Please choose another time.' };
    }

    const activeHolds = await prisma.bookingHold.findMany({
      where: {
        deskId: params.deskId,
        bookingDate,
        expiresAt: { gt: new Date() },
        userId: { not: params.userId },
      },
      select: { startTime: true, endTime: true },
    });
    if (activeHolds.some((h) => timesOverlapWithBuffer(h.startTime, h.endTime, params.startTime, params.endTime, 0))) {
      return { code: 'HOLD_CONFLICT', available: false, message: 'This desk is temporarily held by another customer.' };
    }
  }

  // 2. Cross-location user conflict check (never exposes other booking details)
  const policy = await getActiveConflictPolicy();
  const userBookings = await prisma.booking.findMany({
    where: {
      userId: params.userId,
      bookingDate,
      status: { in: ['HELD', 'PENDING', 'CONFIRMED', 'CHECKED_IN'] },
    },
    select: { startTime: true, endTime: true, status: true },
  });

  return evaluateUserConflictPure({
    policyEnabled: policy.isEnabled,
    allowOverlappingBookings: policy.allowOverlappingBookings,
    maxActiveBookings: policy.maxActiveBookings,
    existingUserBookings: userBookings,
    requestedStart: params.startTime,
    requestedEnd: params.endTime,
  });
}
