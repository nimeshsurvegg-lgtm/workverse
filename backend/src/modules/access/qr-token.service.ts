import crypto from 'crypto';
import { prisma } from '../../utils/prisma';

export function generateOpaqueQrToken(): { rawToken: string; tokenHash: string } {
  const rawToken = `WVQR_${crypto.randomBytes(24).toString('base64url')}`;
  const tokenHash = hashQrToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashQrToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

export function verifyQrTokenHash(rawToken: string, storedHash: string): boolean {
  const a = Buffer.from(hashQrToken(rawToken), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function issueBookingAccessCredential(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      bookingRef: true,
      checkInCode: true,
      bookingDate: true,
      startTime: true,
      endTime: true,
      status: true,
      accessRevoked: true,
    },
  });
  if (!booking) {
    throw Object.assign(new Error('Booking not found'), { status: 404 });
  }
  if (booking.accessRevoked || ['CANCELLED', 'REFUNDED'].includes(booking.status)) {
    throw Object.assign(new Error('Cannot issue QR credential for a cancelled or revoked booking.'), { status: 400 });
  }

  const existing = await prisma.accessCredential.findUnique({ where: { bookingId } });
  if (existing && existing.status === 'ACTIVE') {
    return { credential: existing, newlyIssued: false };
  }

  const { rawToken, tokenHash } = generateOpaqueQrToken();
  const dateStr = booking.bookingDate.toISOString().slice(0, 10);
  const validFrom = new Date(`${dateStr}T${booking.startTime}:00+05:30`);
  const validUntil = new Date(`${dateStr}T${booking.endTime}:00+05:30`);
  const displayCode = booking.checkInCode || booking.bookingRef || `WV-${booking.id.slice(0, 8).toUpperCase()}`;

  const credential = await prisma.accessCredential.upsert({
    where: { bookingId },
    create: {
      bookingId,
      tokenHash,
      displayCode,
      status: 'ACTIVE',
      validFrom: Number.isNaN(validFrom.getTime()) ? new Date() : validFrom,
      validUntil: Number.isNaN(validUntil.getTime()) ? new Date(Date.now() + 86400000) : validUntil,
    },
    update: {
      tokenHash,
      displayCode,
      status: 'ACTIVE',
      revokedAt: null,
      revokedReason: null,
      validFrom: Number.isNaN(validFrom.getTime()) ? new Date() : validFrom,
      validUntil: Number.isNaN(validUntil.getTime()) ? new Date(Date.now() + 86400000) : validUntil,
      issuedAt: new Date(),
    },
  });

  return { credential, qrPayload: rawToken, newlyIssued: true };
}

export async function revokeBookingAccessCredential(bookingId: string, reason = 'Booking cancelled or revoked') {
  const existing = await prisma.accessCredential.findUnique({ where: { bookingId } });
  if (!existing) return null;
  return prisma.accessCredential.update({
    where: { bookingId },
    data: { status: 'REVOKED', revokedAt: new Date(), revokedReason: reason },
  });
}
