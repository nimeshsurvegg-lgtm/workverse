import crypto from 'crypto';
import { timeToMinutes } from './availability';

export function getIstNow(now: Date = new Date()): { dateStr: string; minutes: number } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(now).map((p) => [p.type, p.value])
  );
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: hour * 60 + minute,
  };
}

export function timesOverlapWithBuffer(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
  bufferMinutes = 0
): boolean {
  const a0 = timeToMinutes(startA);
  const a1 = timeToMinutes(endA);
  const b0 = timeToMinutes(startB);
  const b1 = timeToMinutes(endB);
  return a0 < b1 + bufferMinutes && b0 < a1 + bufferMinutes;
}

export function validateSameDayRules(params: {
  bookingDateStr: string;
  startTime: string;
  sameDayAllowed: boolean;
  sameDayCutoff: string;
  now?: Date;
}): void {
  const ist = getIstNow(params.now);
  if (params.bookingDateStr < ist.dateStr) {
    throw Object.assign(new Error('Cannot book a date in the past'), { status: 400 });
  }
  if (params.bookingDateStr === ist.dateStr) {
    if (!params.sameDayAllowed) {
      throw Object.assign(
        new Error('Same-day bookings are not enabled for this workspace. Please choose a future date.'),
        { status: 400 }
      );
    }
    const cutoffMin = timeToMinutes(params.sameDayCutoff || '17:00');
    if (ist.minutes > cutoffMin) {
      throw Object.assign(
        new Error(`Same-day booking cutoff (${params.sameDayCutoff} IST) has passed. Please book for tomorrow or later.`),
        { status: 400 }
      );
    }
    const reqStartMin = timeToMinutes(params.startTime);
    if (reqStartMin <= ist.minutes) {
      throw Object.assign(
        new Error('Selected start time has already passed (Asia/Kolkata time). Please pick an upcoming slot.'),
        { status: 400 }
      );
    }
  }
}

export function calculateLateExitFee(params: {
  scheduledEndTime: string;
  actualExitTimeMinutes: number;
  graceMinutes: number;
  overtimeRatePerHour: number;
}): { overtimeMinutes: number; chargeableMinutes: number; lateFeeAmount: number } {
  const endMin = timeToMinutes(params.scheduledEndTime);
  const rawOvertime = Math.max(0, params.actualExitTimeMinutes - endMin);
  if (rawOvertime <= params.graceMinutes) {
    return { overtimeMinutes: rawOvertime, chargeableMinutes: 0, lateFeeAmount: 0 };
  }
  const chargeableMinutes = rawOvertime;
  const billedHours = Math.ceil(chargeableMinutes / 60);
  const lateFeeAmount = Number((billedHours * params.overtimeRatePerHour).toFixed(2));
  return { overtimeMinutes: rawOvertime, chargeableMinutes, lateFeeAmount };
}

export function calculateRefund(params: {
  amountPaid: number;
  hoursUntilStart: number;
  fullRefundHoursBefore: number;
  partialRefundPercent: number;
  cancelledByProvider?: boolean;
  isDemoPayment?: boolean;
}): {
  refundPercent: number;
  refundAmount: number;
  refundStatus: 'ELIGIBLE' | 'NOT_APPLICABLE';
  note: string;
} {
  if (params.cancelledByProvider) {
    return {
      refundPercent: 100,
      refundAmount: Number(params.amountPaid.toFixed(2)),
      refundStatus: params.amountPaid > 0 ? 'ELIGIBLE' : 'NOT_APPLICABLE',
      note: params.isDemoPayment
        ? 'Provider cancellation: 100% simulated demo refund eligible (no real gateway charge).'
        : 'Provider cancellation: 100% refund eligible.',
    };
  }

  if (params.hoursUntilStart >= params.fullRefundHoursBefore) {
    return {
      refundPercent: 100,
      refundAmount: Number(params.amountPaid.toFixed(2)),
      refundStatus: params.amountPaid > 0 ? 'ELIGIBLE' : 'NOT_APPLICABLE',
      note: params.isDemoPayment
        ? `Cancelled >=${params.fullRefundHoursBefore}h before start: 100% simulated demo refund eligible.`
        : `Cancelled >=${params.fullRefundHoursBefore}h before start: 100% refund eligible.`,
    };
  }

  if (params.hoursUntilStart > 0 && params.partialRefundPercent > 0) {
    const amt = Number(((params.amountPaid * params.partialRefundPercent) / 100).toFixed(2));
    return {
      refundPercent: params.partialRefundPercent,
      refundAmount: amt,
      refundStatus: amt > 0 ? 'ELIGIBLE' : 'NOT_APPLICABLE',
      note: params.isDemoPayment
        ? `Cancelled inside ${params.fullRefundHoursBefore}h: ${params.partialRefundPercent}% simulated demo refund eligible.`
        : `Cancelled inside ${params.fullRefundHoursBefore}h: ${params.partialRefundPercent}% refund eligible.`,
    };
  }

  return {
    refundPercent: 0,
    refundAmount: 0,
    refundStatus: 'NOT_APPLICABLE',
    note: 'Past cancellation cutoff: no refund applicable.',
  };
}

const VALID_BOOKING_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ['HELD', 'PENDING', 'CONFIRMED', 'CANCELLED'],
  HELD: ['PENDING', 'CONFIRMED', 'CANCELLED'],
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW', 'DISPUTED'],
  CHECKED_IN: ['CHECKED_OUT', 'COMPLETED', 'DISPUTED'],
  CHECKED_OUT: ['COMPLETED', 'DISPUTED'],
  COMPLETED: ['DISPUTED'],
  CANCELLATION_REQUESTED: ['CANCELLED', 'CONFIRMED'],
  CANCELLED: ['DISPUTED'],
  NO_SHOW: ['DISPUTED'],
  DISPUTED: ['COMPLETED', 'REFUNDED', 'CANCELLED'],
  REFUNDED: [],
};

export function validateBookingTransition(fromStatus: string, toStatus: string): void {
  const allowed = VALID_BOOKING_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    throw Object.assign(
      new Error(`Invalid booking transition from ${fromStatus} to ${toStatus}`),
      { status: 400 }
    );
  }
}

function getQrSecret(): string {
  return process.env.JWT_SECRET || 'workverse-dev-qr-secret';
}

export function generateAccessToken(bookingId: string, workspaceId: string, code: string): string {
  const payload = `${bookingId}.${workspaceId}.${code}`;
  const sig = crypto.createHmac('sha256', getQrSecret()).update(payload).digest('hex').slice(0, 12).toUpperCase();
  return `${code}-${sig}`;
}

export function verifyAccessCodeFormat(expectedCode: string, providedCode: string): boolean {
  const a = Buffer.from(expectedCode.trim().toUpperCase());
  const b = Buffer.from(providedCode.trim().toUpperCase());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
