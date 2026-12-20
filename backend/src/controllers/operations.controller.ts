import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notification.service';
import {
  calculateLateExitFee,
  getIstNow,
  timesOverlapWithBuffer,
  validateBookingTransition,
  validateSameDayRules,
  verifyAccessCodeFormat,
} from '../utils/operations';
import { timeToMinutes, validateOpeningHoursAndDuration } from '../utils/availability';

export async function checkUserConflict(
  userId: string,
  bookingDate: Date,
  startTime: string,
  endTime: string,
  excludeBookingId?: string
) {
  const existing = await prisma.booking.findMany({
    where: {
      userId,
      bookingDate,
      status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
    },
    include: {
      listing: {
        include: {
          workspace: { select: { id: true, name: true, address: true, city: true, buildingName: true } },
        },
      },
    },
  });

  return (
    existing.find((b) => timesOverlapWithBuffer(b.startTime, b.endTime, startTime, endTime, 0)) ||
    null
  );
}

export async function checkBookingConflictEndpoint(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { date, startTime, endTime } = req.query;
    if (!date || !startTime || !endTime) {
      res.json({ conflict: null });
      return;
    }
    const parsedDate = new Date(String(date));
    if (Number.isNaN(parsedDate.getTime())) {
      res.json({ conflict: null });
      return;
    }
    const conflict = await checkUserConflict(
      req.user.userId,
      parsedDate,
      String(startTime),
      String(endTime)
    );
    res.json({ conflict });
  } catch {
    res.status(500).json({ error: 'Failed to check booking conflicts' });
  }
}

export async function getWorkspaceAvailability(req: AuthRequest, res: Response): Promise<void> {
  try {
    const workspaceId = String(req.params.id);
    const dateStr = String(req.query.date || getIstNow().dateStr);
    const startTime = String(req.query.startTime || '10:00');
    const endTime = String(req.query.endTime || '18:00');
    const parsedDate = new Date(dateStr);

    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        floors: { orderBy: { number: 'asc' } },
        desks: { orderBy: { code: 'asc' } },
      },
    });

    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    const now = new Date();
    const [bookings, holds] = await Promise.all([
      prisma.booking.findMany({
        where: {
          bookingDate: parsedDate,
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
          listing: { workspaceId },
        },
        select: { deskId: true, startTime: true, endTime: true, status: true, userId: true },
      }),
      prisma.bookingHold.findMany({
        where: { workspaceId, bookingDate: parsedDate, expiresAt: { gt: now } },
        select: { deskId: true, startTime: true, endTime: true, userId: true, expiresAt: true },
      }),
    ]);

    const computedDesks = workspace.desks.map((desk) => {
      if (['MAINTENANCE', 'BLOCKED', 'UNAVAILABLE'].includes(desk.status)) {
        return { ...desk, computedStatus: desk.status };
      }

      const overlappingBooking = bookings.find(
        (b) =>
          b.deskId === desk.id &&
          timesOverlapWithBuffer(b.startTime, b.endTime, startTime, endTime, workspace.bufferMinutes)
      );
      if (overlappingBooking) {
        return {
          ...desk,
          computedStatus: overlappingBooking.status === 'CHECKED_IN' ? 'OCCUPIED' : 'BOOKED',
        };
      }

      const overlappingHold = holds.find(
        (h) =>
          h.deskId === desk.id &&
          timesOverlapWithBuffer(h.startTime, h.endTime, startTime, endTime, 0)
      );
      if (overlappingHold) {
        return {
          ...desk,
          computedStatus: 'HELD',
          holdExpiresAt: overlappingHold.expiresAt,
          heldByMe: overlappingHold.userId === req.user?.userId,
        };
      }

      return { ...desk, computedStatus: desk.status === 'RESERVED' ? 'RESERVED' : 'AVAILABLE' };
    });

    const summary = {
      total: computedDesks.length,
      available: computedDesks.filter((d) => d.computedStatus === 'AVAILABLE').length,
      booked: computedDesks.filter((d) => d.computedStatus === 'BOOKED').length,
      occupied: computedDesks.filter((d) => d.computedStatus === 'OCCUPIED').length,
      held: computedDesks.filter((d) => d.computedStatus === 'HELD').length,
      unavailable: computedDesks.filter((d) =>
        ['MAINTENANCE', 'BLOCKED', 'UNAVAILABLE', 'RESERVED'].includes(d.computedStatus)
      ).length,
    };

    res.json({ floors: workspace.floors, desks: computedDesks, summary, workspace });
  } catch (err) {
    console.error('getWorkspaceAvailability error:', err);
    res.status(500).json({ error: 'Failed to evaluate availability' });
  }
}

export async function createHold(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { workspaceId, deskId, bookingDate, startTime, endTime } = req.body;
    const parsedDate = new Date(bookingDate);

    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    // Check provider-level block
    const block = await prisma.providerUserBlock.findFirst({
      where: {
        providerId: workspace.ownerId,
        userId: req.user.userId,
        isActive: true,
        OR: [{ isPermanent: true }, { expiresAt: { gt: new Date() } }, { expiresAt: null }],
      },
    });
    if (block) {
      res.status(403).json({
        error: `You are currently restricted from booking at ${workspace.name}. Contact support if you believe this is an error.`,
      });
      return;
    }

    validateSameDayRules({
      bookingDateStr: bookingDate,
      startTime,
      sameDayAllowed: workspace.sameDayAllowed,
      sameDayCutoff: workspace.sameDayCutoff,
    });
    validateOpeningHoursAndDuration({
      startTime,
      endTime,
      openingHours: workspace.openingHours,
      minHours: workspace.minHours,
      maxHours: workspace.maxHours,
    });

    const userConflict = await checkUserConflict(req.user.userId, parsedDate, startTime, endTime);
    if (userConflict) {
      res.status(409).json({
        code: 'USER_OVERLAP_CONFLICT',
        error: 'YOU ALREADY HAVE AN ACTIVE WORKSPACE BOOKING',
        conflict: userConflict,
      });
      return;
    }

    const hold = await prisma.$transaction(
      async (tx) => {
        // Purge expired holds
        await tx.bookingHold.deleteMany({ where: { expiresAt: { lte: new Date() } } });

        const desk = await tx.desk.findUnique({ where: { id: deskId } });
        if (!desk || desk.workspaceId !== workspaceId) {
          throw Object.assign(new Error('Desk not found in this workspace'), { status: 404 });
        }
        if (['MAINTENANCE', 'BLOCKED', 'UNAVAILABLE', 'RESERVED'].includes(desk.status)) {
          throw Object.assign(new Error(`Desk ${desk.code} is currently ${desk.status}`), {
            status: 409,
          });
        }

        const existingBooking = await tx.booking.findMany({
          where: {
            deskId,
            bookingDate: parsedDate,
            status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
          },
          select: { startTime: true, endTime: true },
        });
        if (
          existingBooking.some((b) =>
            timesOverlapWithBuffer(b.startTime, b.endTime, startTime, endTime, workspace.bufferMinutes)
          )
        ) {
          throw Object.assign(
            new Error(`Desk ${desk.code} is already booked during this time slot (incl. ${workspace.bufferMinutes}m buffer)`),
            { status: 409 }
          );
        }

        const activeHolds = await tx.bookingHold.findMany({
          where: { deskId, bookingDate: parsedDate, expiresAt: { gt: new Date() } },
        });
        if (
          activeHolds.some(
            (h) =>
              h.userId !== req.user!.userId &&
              timesOverlapWithBuffer(h.startTime, h.endTime, startTime, endTime, 0)
          )
        ) {
          throw Object.assign(
            new Error(`Desk ${desk.code} is temporarily held by another user. Please retry shortly.`),
            { status: 409 }
          );
        }

        await tx.bookingHold.deleteMany({
          where: { userId: req.user!.userId, deskId },
        });

        return tx.bookingHold.create({
          data: {
            userId: req.user!.userId,
            workspaceId,
            deskId,
            bookingDate: parsedDate,
            startTime,
            endTime,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    res.status(201).json({ hold });
  } catch (err) {
    const status = (err as Error & { status?: number }).status || 500;
    res.status(status).json({ error: (err as Error).message || 'Failed to hold desk' });
  }
}

export async function releaseHold(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  await prisma.bookingHold.deleteMany({
    where: { id: String(req.params.holdId), userId: req.user.userId },
  });
  res.json({ released: true });
}

export async function checkOutBooking(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const { checkInCode, simulatedExitTime } = req.body;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { listing: { include: { workspace: true } } },
    });
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const isProvider = booking.listing.workspace.ownerId === req.user.userId;
    if (!isProvider && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Only the workspace provider can verify exit check-out' });
      return;
    }
    if (booking.status !== 'CHECKED_IN') {
      await prisma.accessEvent.create({
        data: { bookingId: id, eventType: 'DENIED', reason: `Exit attempted in status ${booking.status}`, verifiedById: req.user.userId },
      });
      res.status(400).json({ error: `Cannot check out a booking in ${booking.status} status` });
      return;
    }
    if (
      checkInCode &&
      booking.checkInCode &&
      !verifyAccessCodeFormat(booking.checkInCode, String(checkInCode))
    ) {
      await prisma.accessEvent.create({
        data: { bookingId: id, eventType: 'DENIED', reason: 'Invalid exit QR/code', verifiedById: req.user.userId },
      });
      res.status(400).json({ error: 'Invalid exit QR / check-in code' });
      return;
    }

    validateBookingTransition(booking.status, 'COMPLETED');

    const exitMinutes = simulatedExitTime
      ? timeToMinutes(String(simulatedExitTime))
      : getIstNow().minutes;

    const feeCalc = calculateLateExitFee({
      scheduledEndTime: booking.endTime,
      actualExitTimeMinutes: exitMinutes,
      graceMinutes: booking.listing.workspace.graceMinutes,
      overtimeRatePerHour: booking.listing.workspace.overtimeRatePerHour,
    });

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          checkedOutAt: new Date(),
          overtimeMinutes: feeCalc.overtimeMinutes,
          lateFeeAmount: feeCalc.lateFeeAmount,
        },
      });
      await tx.accessEvent.create({
        data: {
          bookingId: id,
          eventType: 'EXIT',
          reason:
            feeCalc.lateFeeAmount > 0
              ? `Late exit (${feeCalc.overtimeMinutes}m over; ₹${feeCalc.lateFeeAmount} fee pending)`
              : 'On-time exit within grace period',
          verifiedById: req.user!.userId,
        },
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          fromStatus: booking.status,
          toStatus: 'COMPLETED',
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          note:
            feeCalc.lateFeeAmount > 0
              ? `Exit verified with ₹${feeCalc.lateFeeAmount} pending late fee`
              : 'Exit verified on time',
        },
      });
      return b;
    });

    res.json({ booking: updated, lateFeeBreakdown: feeCalc });
  } catch (err) {
    const status = (err as Error & { status?: number }).status || 500;
    res.status(status).json({ error: (err as Error).message || 'Exit verification failed' });
  }
}

export async function extendBooking(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const { newEndTime } = req.body;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { listing: { include: { workspace: true } } },
    });
    if (!booking || booking.userId !== req.user.userId) {
      res.status(403).json({ error: 'Not authorized to extend this booking' });
      return;
    }
    if (!['CONFIRMED', 'CHECKED_IN'].includes(booking.status)) {
      res.status(400).json({ error: 'Only confirmed or active checked-in bookings can be extended' });
      return;
    }
    if (timeToMinutes(newEndTime) <= timeToMinutes(booking.endTime)) {
      res.status(400).json({ error: 'New end time must be later than current end time' });
      return;
    }

    validateOpeningHoursAndDuration({
      startTime: booking.startTime,
      endTime: newEndTime,
      openingHours: booking.listing.workspace.openingHours,
      minHours: booking.listing.workspace.minHours,
      maxHours: booking.listing.workspace.maxHours,
    });

    const otherBookings = await prisma.booking.findMany({
      where: {
        id: { not: booking.id },
        bookingDate: booking.bookingDate,
        status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
        ...(booking.deskId ? { deskId: booking.deskId } : { listingId: booking.listingId }),
      },
      select: { startTime: true, endTime: true },
    });

    if (
      otherBookings.some((b) =>
        timesOverlapWithBuffer(b.startTime, b.endTime, booking.endTime, newEndTime, booking.listing.workspace.bufferMinutes)
      )
    ) {
      res.status(409).json({ error: 'Cannot extend: another booking occupies the following time slot' });
      return;
    }

    const extraHours = Math.ceil(
      (timeToMinutes(newEndTime) - timeToMinutes(booking.endTime)) / 60
    );
    const extraFee = Number((extraHours * booking.listing.pricePerHour * booking.seats).toFixed(2));

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id },
        data: {
          endTime: newEndTime,
          totalPrice: Number((booking.totalPrice + extraFee).toFixed(2)),
          extendedCount: { increment: 1 },
        },
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          fromStatus: booking.status,
          toStatus: booking.status,
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          note: `Extended end time from ${booking.endTime} to ${newEndTime} (+₹${extraFee})`,
        },
      });
      return b;
    });

    res.json({ booking: updated, extraHours, extraFee });
  } catch (err) {
    const status = (err as Error & { status?: number }).status || 500;
    res.status(status).json({ error: (err as Error).message || 'Extension failed' });
  }
}

export async function getBookingDetail(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        listing: { include: { workspace: true } },
        desk: { include: { floor: true } },
        payment: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
        accessEvents: { orderBy: { createdAt: 'desc' } },
        evidence: { orderBy: { createdAt: 'desc' } },
        disputes: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const isOwner = booking.userId === req.user.userId;
    const isProvider = booking.listing.workspace.ownerId === req.user.userId;
    if (!isOwner && !isProvider && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Not authorized to view this booking' });
      return;
    }
    res.json({ booking });
  } catch {
    res.status(500).json({ error: 'Failed to load booking details' });
  }
}

export async function uploadEvidence(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const bookingId = String(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { listing: { include: { workspace: true } } },
    });
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const isOwner = booking.userId === req.user.userId;
    const isProvider = booking.listing.workspace.ownerId === req.user.userId;
    if (!isOwner && !isProvider && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Not authorized to upload evidence for this booking' });
      return;
    }
    const evidence = await prisma.evidenceFile.create({
      data: {
        bookingId,
        userId: req.user.userId,
        deskId: booking.deskId,
        role: isProvider ? 'PROVIDER' : 'CUSTOMER',
        phase: req.body.phase || 'BEFORE',
        category: req.body.category || 'CONDITION',
        fileUrl: req.body.fileUrl,
        comment: req.body.comment || null,
      },
    });
    res.status(201).json({ evidence });
  } catch {
    res.status(500).json({ error: 'Failed to save evidence' });
  }
}

export async function createDispute(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const bookingId = String(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { listing: { include: { workspace: true } } },
    });
    if (!booking || (booking.userId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to raise a dispute on this booking' });
      return;
    }
    const dispute = await prisma.$transaction(async (tx) => {
      const d = await tx.dispute.create({
        data: {
          bookingId,
          raisedById: req.user!.userId,
          reason: req.body.reason || 'CONDITION',
          description: req.body.description,
        },
      });
      await tx.booking.update({
        where: { id: bookingId },
        data: { status: 'DISPUTED', refundStatus: 'DISPUTED' },
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId,
          fromStatus: booking.status,
          toStatus: 'DISPUTED',
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          note: `Dispute raised: ${req.body.reason}`,
        },
      });
      return d;
    });
    await createNotification({
      userId: booking.listing.workspace.ownerId,
      type: 'BOOKING',
      title: 'New Booking Dispute Raised',
      message: `Dispute on ${booking.bookingRef || bookingId}: ${req.body.reason}`,
      link: '/dashboard',
    });
    res.status(201).json({ dispute });
  } catch {
    res.status(500).json({ error: 'Failed to create dispute' });
  }
}

export async function respondDispute(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const dispute = await prisma.dispute.findUnique({
      where: { id: String(req.params.id) },
      include: { booking: { include: { listing: { include: { workspace: true } } } } },
    });
    if (!dispute) {
      res.status(404).json({ error: 'Dispute not found' });
      return;
    }
    const isProvider = dispute.booking.listing.workspace.ownerId === req.user.userId;
    if (!isProvider && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Not authorized to respond to this dispute' });
      return;
    }
    const updated = await prisma.dispute.update({
      where: { id: dispute.id },
      data: {
        providerResponse: req.body.providerResponse,
        resolution: req.body.resolution || null,
        status: req.body.status || 'PROVIDER_RESPONDED',
      },
    });
    res.json({ dispute: updated });
  } catch {
    res.status(500).json({ error: 'Failed to respond to dispute' });
  }
}

export async function listProviderBlocks(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const blocks = await prisma.providerUserBlock.findMany({
    where: { providerId: req.user.userId, isActive: true },
    include: { user: { select: { id: true, fullName: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ blocks });
}

export async function blockCustomer(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const { email, reason, details, isPermanent } = req.body;
    const target = await prisma.user.findUnique({ where: { email: String(email).toLowerCase() } });
    if (!target) {
      res.status(404).json({ error: 'No customer found with that email' });
      return;
    }
    if (target.id === req.user.userId) {
      res.status(400).json({ error: 'Cannot block yourself' });
      return;
    }
    const block = await prisma.providerUserBlock.upsert({
      where: { providerId_userId: { providerId: req.user.userId, userId: target.id } },
      create: {
        providerId: req.user.userId,
        userId: target.id,
        reason,
        details: details || null,
        isPermanent: Boolean(isPermanent),
        isActive: true,
      },
      update: { reason, details: details || null, isPermanent: Boolean(isPermanent), isActive: true },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
    res.status(201).json({ block });
  } catch {
    res.status(500).json({ error: 'Failed to block customer from provider premises' });
  }
}

export async function unblockCustomer(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  await prisma.providerUserBlock.updateMany({
    where: { providerId: req.user.userId, userId: String(req.params.userId) },
    data: { isActive: false },
  });
  res.json({ unblocked: true });
}

export async function listOverdueBookings(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const ist = getIstNow();
  const checkedIn = await prisma.booking.findMany({
    where: {
      status: 'CHECKED_IN',
      listing: { workspace: { ownerId: req.user.userId } },
    },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      listing: { include: { workspace: { select: { id: true, name: true, graceMinutes: true } } } },
    },
  });
  const overdue = checkedIn.filter((b) => {
    const bDate = b.bookingDate.toISOString().split('T')[0];
    return bDate < ist.dateStr || (bDate === ist.dateStr && ist.minutes > timeToMinutes(b.endTime) + b.listing.workspace.graceMinutes);
  });
  res.json({ checkedIn, overdue });
}
