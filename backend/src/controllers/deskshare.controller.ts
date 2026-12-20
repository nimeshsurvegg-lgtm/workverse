import { Response } from 'express';
import { Prisma, WorkspaceType } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notification.service';
import {
  calculateBookingCost,
  evaluateSlotAvailability,
  timeToMinutes,
  validateOpeningHoursAndDuration,
  withSerializableRetry,
} from '../utils/availability';
import {
  calculateRefund,
  timesOverlapWithBuffer,
  validateBookingTransition,
  validateSameDayRules,
  verifyAccessCodeFormat,
} from '../utils/operations';
import { checkUserConflict } from './operations.controller';

export async function listWorkspaces(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { search, city, facility, maxPrice, type, date, page = '1', limit = '12' } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

    const where: Prisma.WorkspaceWhereInput = {
      isActive: true,
    };

    if (search && typeof search === 'string') {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (city && typeof city === 'string') {
      where.city = { contains: city, mode: 'insensitive' };
    }

    if (facility && typeof facility === 'string') {
      where.facilities = { has: facility };
    }

    if (type || maxPrice || date) {
      const listingFilter: Prisma.WorkspaceListingWhereInput = { isActive: true };
      if (type && typeof type === 'string' && type !== 'ALL') {
        listingFilter.type = type as WorkspaceType;
      }
      if (maxPrice && !Number.isNaN(Number(maxPrice))) {
        listingFilter.pricePerDay = { lte: Number(maxPrice) };
      }
      if (date && typeof date === 'string') {
        const parsedDate = new Date(date);
        if (!Number.isNaN(parsedDate.getTime())) {
          listingFilter.NOT = {
            availability: {
              some: { date: parsedDate, isBlocked: true },
            },
          };
        }
      }
      where.listings = { some: listingFilter };
    }

    const [workspaces, total] = await Promise.all([
      prisma.workspace.findMany({
        where,
        include: {
          owner: { select: { id: true, fullName: true } },
          company: { select: { id: true, name: true, isVerified: true } },
          listings: { where: { isActive: true } },
          reviews: { select: { rating: true } },
        },
        orderBy: [{ isVerified: 'desc' }, { createdAt: 'desc' }],
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.workspace.count({ where }),
    ]);

    const enriched = workspaces.map((ws) => {
      const avgRating =
        ws.reviews.length > 0
          ? Number((ws.reviews.reduce((acc, r) => acc + r.rating, 0) / ws.reviews.length).toFixed(1))
          : 0;
      const minPricePerDay =
        ws.listings.length > 0 ? Math.min(...ws.listings.map((l) => l.pricePerDay)) : 0;
      return {
        ...ws,
        avgRating,
        reviewCount: ws.reviews.length,
        minPricePerDay,
      };
    });

    res.json({
      workspaces: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    console.error('listWorkspaces error:', err);
    res.status(500).json({ error: 'Failed to load workspaces' });
  }
}

export async function getWorkspaceById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const workspace = await prisma.workspace.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, fullName: true, avatarUrl: true } },
        company: { select: { id: true, name: true, industry: true, isVerified: true, website: true } },
        listings: {
          where: { isActive: true },
          include: {
            availability: {
              where: { date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) }, isBlocked: false },
              orderBy: { date: 'asc' },
              take: 14,
            },
          },
        },
        floors: { orderBy: { number: 'asc' } },
        desks: { orderBy: { code: 'asc' } },
        reviews: {
          include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    const avgRating =
      workspace.reviews.length > 0
        ? Number(
            (workspace.reviews.reduce((acc, r) => acc + r.rating, 0) / workspace.reviews.length).toFixed(1)
          )
        : 0;

    res.json({ workspace: { ...workspace, avgRating, reviewCount: workspace.reviews.length } });
  } catch (err) {
    console.error('getWorkspaceById error:', err);
    res.status(500).json({ error: 'Failed to load workspace details' });
  }
}

export async function listMyWorkspaces(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const workspaces = await prisma.workspace.findMany({
      where: { ownerId: req.user.userId },
      include: {
        listings: {
          include: {
            _count: { select: { bookings: true } },
          },
        },
        floors: { orderBy: { number: 'asc' } },
        desks: { orderBy: { code: 'asc' } },
        reviews: { select: { rating: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ workspaces });
  } catch {
    res.status(500).json({ error: 'Failed to load your workspaces' });
  }
}

export async function createWorkspace(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    let companyId: string | null = req.body.companyId || null;
    if (companyId && req.user.role !== 'ADMIN') {
      const membership = await prisma.companyMember.findFirst({
        where: { userId: req.user.userId, companyId },
      });
      if (!membership) {
        res.status(403).json({ error: 'Not authorized to assign this company to a workspace' });
        return;
      }
    } else if (!companyId && req.user.role === 'COMPANY') {
      const membership = await prisma.companyMember.findFirst({
        where: { userId: req.user.userId },
      });
      companyId = membership?.companyId || null;
    }

    const workspace = await prisma.workspace.create({
      data: {
        ...req.body,
        ownerId: req.user.userId,
        companyId,
        photos:
          req.body.photos && req.body.photos.length > 0
            ? req.body.photos
            : [
                'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
              ],
      },
    });

    res.status(201).json({ workspace });
  } catch (err) {
    console.error('createWorkspace error:', err);
    res.status(500).json({ error: 'Failed to create workspace' });
  }
}

export async function updateWorkspace(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const existing = await prisma.workspace.findUnique({ where: { id } });
    if (!existing || (existing.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to update this workspace' });
      return;
    }

    if (req.body.companyId && req.body.companyId !== existing.companyId && req.user.role !== 'ADMIN') {
      const membership = await prisma.companyMember.findFirst({
        where: { userId: req.user.userId, companyId: req.body.companyId },
      });
      if (!membership) {
        res.status(403).json({ error: 'Not authorized to assign this company to a workspace' });
        return;
      }
    }

    const updated = await prisma.workspace.update({
      where: { id },
      data: req.body,
    });
    res.json({ workspace: updated });
  } catch (err) {
    console.error('updateWorkspace error:', err);
    res.status(500).json({ error: 'Failed to update workspace' });
  }
}

export async function createListing(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const workspace = await prisma.workspace.findUnique({ where: { id: req.body.workspaceId } });
    if (!workspace || (workspace.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to add listings to this workspace' });
      return;
    }

    const listing = await prisma.workspaceListing.create({
      data: req.body,
    });

    res.status(201).json({ listing });
  } catch (err) {
    console.error('createListing error:', err);
    res.status(500).json({ error: 'Failed to create desk listing' });
  }
}

export async function deleteListing(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const listing = await prisma.workspaceListing.findUnique({
      where: { id },
      include: { workspace: true },
    });

    if (!listing || (listing.workspace.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to delete this listing' });
      return;
    }

    await prisma.workspaceListing.delete({ where: { id } });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete listing' });
  }
}

export async function setAvailability(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const listingId = String(req.params.listingId);
    const listing = await prisma.workspaceListing.findUnique({
      where: { id: listingId },
      include: { workspace: true },
    });

    if (!listing || (listing.workspace.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized' });
      return;
    }

    const dateObj = new Date(req.body.date);
    const availability = await prisma.deskAvailability.upsert({
      where: {
        listingId_date_startTime_endTime: {
          listingId,
          date: dateObj,
          startTime: req.body.startTime,
          endTime: req.body.endTime,
        },
      },
      create: {
        listingId,
        date: dateObj,
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        availableSlots: req.body.availableSlots,
        isBlocked: req.body.isBlocked,
      },
      update: {
        availableSlots: req.body.availableSlots,
        isBlocked: req.body.isBlocked,
      },
    });

    res.json({ availability });
  } catch (err) {
    console.error('setAvailability error:', err);
    res.status(500).json({ error: 'Failed to update availability' });
  }
}

export async function createBooking(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { listingId, bookingDate, startTime, endTime, seats, notes, couponCode, useCompanyCredits, deskId } = req.body;
    const listing = await prisma.workspaceListing.findUnique({
      where: { id: listingId },
      include: { workspace: true },
    });

    if (!listing || !listing.isActive || !listing.workspace.isActive) {
      res.status(404).json({ error: 'Workspace listing is unavailable' });
      return;
    }

    // Check provider-level block before creating booking
    const providerBlock = await prisma.providerUserBlock.findFirst({
      where: {
        providerId: listing.workspace.ownerId,
        userId: req.user.userId,
        isActive: true,
        OR: [{ isPermanent: true }, { expiresAt: { gt: new Date() } }, { expiresAt: null }],
      },
    });
    if (providerBlock) {
      res.status(403).json({
        error: `You are restricted from booking at ${listing.workspace.name}. Contact support for assistance.`,
      });
      return;
    }

    let totalPrice = 0;
    try {
      validateSameDayRules({
        bookingDateStr: bookingDate,
        startTime,
        sameDayAllowed: listing.workspace.sameDayAllowed,
        sameDayCutoff: listing.workspace.sameDayCutoff,
      });
      validateOpeningHoursAndDuration({
        startTime,
        endTime,
        openingHours: listing.workspace.openingHours,
        minHours: listing.workspace.minHours,
        maxHours: listing.workspace.maxHours,
      });
      const calc = calculateBookingCost({
        startTime,
        endTime,
        seats,
        pricePerHour: listing.pricePerHour,
        pricePerDay: listing.pricePerDay,
      });
      totalPrice = calc.totalPrice;
    } catch (calcErr) {
      const status = (calcErr as Error & { status?: number }).status || 400;
      res.status(status).json({ error: (calcErr as Error).message });
      return;
    }

    const parsedDate = new Date(bookingDate);
    if (Number.isNaN(parsedDate.getTime())) {
      res.status(400).json({ error: 'Invalid booking date' });
      return;
    }

    // Check same-user overlapping booking across ALL providers & cities
    const userConflict = await checkUserConflict(req.user.userId, parsedDate, startTime, endTime);
    if (userConflict) {
      res.status(409).json({
        code: 'USER_OVERLAP_CONFLICT',
        error: 'YOU ALREADY HAVE AN ACTIVE WORKSPACE BOOKING',
        conflict: userConflict,
      });
      return;
    }

    const result = await withSerializableRetry(() =>
      prisma.$transaction(
        async (tx) => {
          const slotOverrides = await tx.deskAvailability.findMany({
            where: { listingId, date: parsedDate },
            select: { startTime: true, endTime: true, availableSlots: true, isBlocked: true },
          });

          const existingBookings = await tx.booking.findMany({
            where: {
              listingId,
              bookingDate: parsedDate,
              status: 'CONFIRMED',
            },
            select: { startTime: true, endTime: true, seats: true },
          });

          evaluateSlotAvailability({
            defaultCapacity: listing.capacity,
            slotOverrides,
            existingBookings,
            startTime,
            endTime,
            seats,
          });

          const bookingRef = `WV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
          const checkInCode = `WV-CHK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
          const setting = await tx.platformSetting.findUnique({ where: { id: 'default' } });

          let discountAmount = 0;
          let appliedCoupon: string | null = null;
          if (couponCode && typeof couponCode === 'string') {
            const coupon = await tx.coupon.findUnique({
              where: { code: couponCode.trim().toUpperCase() },
            });
            if (
              !coupon ||
              !coupon.isActive ||
              coupon.usedCount >= coupon.maxUses ||
              (coupon.expiresAt && coupon.expiresAt < new Date())
            ) {
              throw Object.assign(new Error('Invalid or expired coupon code'), { status: 400 });
            }
            discountAmount = Number(((totalPrice * coupon.discountPercent) / 100).toFixed(2));
            appliedCoupon = coupon.code;
            await tx.coupon.update({
              where: { id: coupon.id },
              data: { usedCount: { increment: 1 } },
            });
          }

          const discountedSubtotal = Math.max(0, Number((totalPrice - discountAmount).toFixed(2)));
          const platformFee = Number(((discountedSubtotal * (setting?.bookingFeePercent ?? 5)) / 100).toFixed(2));
          const taxAmount = Number(((discountedSubtotal * (setting?.taxPercent ?? 0)) / 100).toFixed(2));
          let finalTotal = Number((discountedSubtotal + taxAmount).toFixed(2));
          let providerName = 'DEMO_CARD';

          if (useCompanyCredits) {
            const membership = await tx.companyMember.findFirst({
              where: { userId: req.user!.userId },
              include: { company: true },
            });
            if (!membership || membership.company.workspaceCredits < finalTotal) {
              throw Object.assign(new Error('Insufficient corporate workspace credits'), {
                status: 400,
              });
            }
            await tx.company.update({
              where: { id: membership.companyId },
              data: { workspaceCredits: { decrement: finalTotal } },
            });
            providerName = 'CORPORATE_CREDITS';
          }

          let deskLabel: string | null = null;
          let floorName: string | null = '1st Floor';
          let zoneName: string | null = 'Main Floor';

          if (deskId) {
            await tx.bookingHold.deleteMany({ where: { expiresAt: { lte: new Date() } } });

            const desk = await tx.desk.findUnique({
              where: { id: deskId },
              include: { floor: true },
            });
            if (!desk || desk.workspaceId !== listing.workspaceId) {
              throw Object.assign(new Error('Selected desk does not belong to this workspace'), { status: 400 });
            }
            if (['MAINTENANCE', 'BLOCKED', 'UNAVAILABLE', 'RESERVED'].includes(desk.status)) {
              throw Object.assign(new Error(`Desk ${desk.code} is currently ${desk.status}`), { status: 409 });
            }

            const deskBookings = await tx.booking.findMany({
              where: {
                deskId,
                bookingDate: parsedDate,
                status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
              },
              select: { startTime: true, endTime: true },
            });
            if (
              deskBookings.some((b) =>
                timesOverlapWithBuffer(b.startTime, b.endTime, startTime, endTime, listing.workspace.bufferMinutes)
              )
            ) {
              throw Object.assign(
                new Error(`Desk ${desk.code} is already booked for an overlapping time slot`),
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
                new Error(`Desk ${desk.code} is temporarily held by another user`),
                { status: 409 }
              );
            }

            deskLabel = desk.code;
            floorName = desk.floor?.name || '1st Floor';
            zoneName = desk.zone;
            await tx.bookingHold.deleteMany({
              where: { userId: req.user!.userId, deskId },
            });
          }

          const booking = await tx.booking.create({
            data: {
              userId: req.user!.userId,
              listingId,
              deskId: deskId || null,
              deskLabel,
              buildingName: listing.workspace.buildingName,
              floorName,
              zoneName,
              termsVersion: listing.workspace.policyVersion,
              termsAcceptedAt: new Date(),
              bookingRef,
              checkInCode,
              bookingDate: parsedDate,
              startTime,
              endTime,
              seats,
              totalPrice: finalTotal,
              discountAmount,
              couponCode: appliedCoupon,
              platformFee,
              taxAmount,
              currency: listing.currency,
              status: 'CONFIRMED',
              notes: notes || null,
            },
            include: {
              listing: { include: { workspace: true } },
            },
          });

          const payment = await tx.payment.create({
            data: {
              bookingId: booking.id,
              userId: req.user!.userId,
              amount: finalTotal,
              currency: listing.currency,
              provider: providerName,
              providerRef: `WV-DEMO-${Date.now().toString(36).toUpperCase()}`,
              status: 'DEMO',
            },
          });

          return { booking, payment };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
      )
    );

    await createNotification({
      userId: listing.workspace.ownerId,
      type: 'BOOKING',
      title: 'New Workspace Booking',
      message: `${listing.title} at ${listing.workspace.name} was booked for ${bookingDate} (${startTime}-${endTime}).`,
      link: '/dashboard',
    });

    await createNotification({
      userId: req.user.userId,
      type: 'BOOKING',
      title: 'Booking Confirmed',
      message: `Your desk at ${listing.workspace.name} is confirmed for ${bookingDate}.`,
      link: '/dashboard',
    });

    res.status(201).json(result);
  } catch (err) {
    const status = (err as Error & { status?: number }).status || 500;
    if (status !== 500) {
      res.status(status).json({ error: (err as Error).message });
      return;
    }
    console.error('createBooking error:', err);
    res.status(500).json({ error: 'Failed to create booking' });
  }
}

export async function listNearbyWorkspaces(req: AuthRequest, res: Response): Promise<void> {
  try {
    const city = String(req.query.city || '').trim();
    const where: Prisma.WorkspaceWhereInput = { isActive: true };
    if (city) {
      where.city = { contains: city.split(',')[0].trim(), mode: 'insensitive' };
    }
    const workspaces = await prisma.workspace.findMany({
      where,
      include: {
        listings: { where: { isActive: true }, take: 2 },
        reviews: { select: { rating: true } },
      },
      orderBy: { isVerified: 'desc' },
      take: 4,
    });
    res.json({
      workspaces: workspaces.map((ws) => ({
        ...ws,
        minPricePerDay: ws.listings.length > 0 ? Math.min(...ws.listings.map((l) => l.pricePerDay)) : 0,
      })),
    });
  } catch {
    res.status(500).json({ error: 'Failed to load nearby workspaces' });
  }
}

export async function listMyBookings(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.userId },
      include: {
        listing: {
          include: {
            workspace: {
              select: { id: true, name: true, address: true, city: true, photos: true },
            },
          },
        },
        payment: true,
      },
      orderBy: { bookingDate: 'desc' },
    });

    res.json({ bookings });
  } catch {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
}

export async function listProviderBookings(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const bookings = await prisma.booking.findMany({
      where: {
        listing: {
          workspace: { ownerId: req.user.userId },
        },
      },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        listing: {
          include: {
            workspace: { select: { id: true, name: true, city: true } },
          },
        },
        payment: true,
      },
      orderBy: { bookingDate: 'desc' },
    });

    res.json({ bookings });
  } catch {
    res.status(500).json({ error: 'Failed to fetch provider bookings' });
  }
}

export async function cancelBooking(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { listing: { include: { workspace: true } } },
    });

    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    const isOwner = booking.userId === req.user.userId;
    const isProvider = booking.listing.workspace.ownerId === req.user.userId;
    if (!isOwner && !isProvider && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Not authorized to cancel this booking' });
      return;
    }

    if (['CANCELLED', 'COMPLETED', 'REFUNDED'].includes(booking.status)) {
      res.status(400).json({ error: `Cannot cancel a booking in ${booking.status} status` });
      return;
    }

    validateBookingTransition(booking.status, 'CANCELLED');

    const startDateTime = new Date(`${booking.bookingDate.toISOString().split('T')[0]}T${booking.startTime}:00+05:30`);
    const hoursUntilStart = (startDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
    const refund = calculateRefund({
      amountPaid: booking.totalPrice,
      hoursUntilStart,
      fullRefundHoursBefore: booking.listing.workspace.fullRefundHoursBefore,
      partialRefundPercent: booking.listing.workspace.partialRefundPercent,
      cancelledByProvider: isProvider && !isOwner,
      isDemoPayment: true,
    });

    const cancelReason = req.body?.reason || (isProvider ? 'Cancelled by provider' : 'Cancelled by customer');

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          accessRevoked: true,
          cancelReason,
          cancelledBy: isProvider ? 'PROVIDER' : 'CUSTOMER',
          refundStatus: refund.refundStatus,
          refundAmount: refund.refundAmount,
        },
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          fromStatus: booking.status,
          toStatus: 'CANCELLED',
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          note: `${cancelReason}. ${refund.note}`,
        },
      });
      await tx.payment.updateMany({
        where: { bookingId: id, status: { in: ['PENDING', 'DEMO'] } },
        data: { status: 'CANCELLED' },
      });
      return b;
    });

    res.json({ booking: updated, refund });
  } catch {
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
}

export async function createReview(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { workspaceId, rating, comment } = req.body;
    const hasBooking = await prisma.booking.findFirst({
      where: {
        userId: req.user.userId,
        status: { in: ['CONFIRMED', 'COMPLETED'] },
        listing: { workspaceId },
      },
    });
    if (!hasBooking && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Only users with a confirmed booking can review this workspace' });
      return;
    }

    const review = await prisma.review.create({
      data: {
        workspaceId,
        userId: req.user.userId,
        rating,
        comment,
      },
      include: {
        user: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });

    res.status(201).json({ review });
  } catch {
    res.status(500).json({ error: 'Failed to submit review' });
  }
}

export async function respondToReview(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const review = await prisma.review.findUnique({
      where: { id },
      include: { workspace: true },
    });
    if (!review || (review.workspace.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to respond to this review' });
      return;
    }
    const updated = await prisma.review.update({
      where: { id },
      data: { providerResponse: req.body.providerResponse },
    });
    res.json({ review: updated });
  } catch {
    res.status(500).json({ error: 'Failed to save provider response' });
  }
}

export async function createReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const report = await prisma.report.create({
      data: {
        reporterId: req.user.userId,
        targetType: req.body.targetType,
        targetId: req.body.targetId,
        reason: req.body.reason,
      },
    });
    res.status(201).json({ report });
  } catch {
    res.status(500).json({ error: 'Failed to submit report' });
  }
}

export async function checkInBooking(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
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
      await prisma.accessEvent.create({
        data: { bookingId: id, eventType: 'DENIED', reason: 'Wrong workspace/provider', verifiedById: req.user.userId },
      });
      res.status(403).json({ error: 'Wrong workspace: only the hosting provider can verify check-in' });
      return;
    }
    if (booking.accessRevoked || booking.status === 'CANCELLED') {
      await prisma.accessEvent.create({
        data: { bookingId: id, eventType: 'DENIED', reason: 'Cancelled or revoked QR', verifiedById: req.user.userId },
      });
      res.status(400).json({ error: 'This booking QR has been revoked or cancelled' });
      return;
    }
    if (booking.status === 'CHECKED_IN') {
      await prisma.accessEvent.create({
        data: { bookingId: id, eventType: 'DENIED', reason: 'Duplicate check-in attempt', verifiedById: req.user.userId },
      });
      res.status(400).json({ error: 'Already checked in' });
      return;
    }
    if (booking.status !== 'CONFIRMED') {
      res.status(400).json({ error: `Booking is not eligible for check-in (${booking.status})` });
      return;
    }
    if (!booking.checkInCode || !verifyAccessCodeFormat(booking.checkInCode, String(req.body.checkInCode))) {
      await prisma.accessEvent.create({
        data: { bookingId: id, eventType: 'DENIED', reason: 'Invalid QR / check-in code', verifiedById: req.user.userId },
      });
      res.status(400).json({ error: 'Invalid QR / check-in code' });
      return;
    }

    validateBookingTransition(booking.status, 'CHECKED_IN');

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id },
        data: { checkedInAt: new Date(), status: 'CHECKED_IN' },
      });
      await tx.accessEvent.create({
        data: { bookingId: id, eventType: 'ENTRY', reason: 'Valid QR entry verified', verifiedById: req.user!.userId },
      });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          fromStatus: booking.status,
          toStatus: 'CHECKED_IN',
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          note: 'Entry QR verified at reception',
        },
      });
      return b;
    });

    res.json({ booking: updated });
  } catch {
    res.status(500).json({ error: 'Failed to check in booking' });
  }
}

export async function listSavedWorkspaces(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const saved = await prisma.savedWorkspace.findMany({
      where: { userId: req.user.userId },
      include: {
        workspace: {
          include: { listings: { where: { isActive: true }, take: 2 } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ saved });
  } catch {
    res.status(500).json({ error: 'Failed to load saved workspaces' });
  }
}

export async function toggleSaveWorkspace(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const workspaceId = String(req.params.workspaceId);
    const existing = await prisma.savedWorkspace.findUnique({
      where: { userId_workspaceId: { userId: req.user.userId, workspaceId } },
    });
    if (existing) {
      await prisma.savedWorkspace.delete({ where: { id: existing.id } });
      res.json({ saved: false });
      return;
    }
    await prisma.savedWorkspace.create({
      data: { userId: req.user.userId, workspaceId },
    });
    res.status(201).json({ saved: true });
  } catch {
    res.status(500).json({ error: 'Failed to update saved workspace' });
  }
}

export async function createDesk(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const workspaceId = String(req.params.id);
    const ws = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!ws || (ws.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to manage desks for this workspace' });
      return;
    }
    const desk = await prisma.desk.create({
      data: {
        workspaceId,
        code: req.body.code,
        zone: req.body.zone || 'Main Floor',
        seatType: req.body.seatType || 'Hot Desk',
        pricePerDay: Number(req.body.pricePerDay) || 290,
        status: req.body.status || 'AVAILABLE',
        amenities: Array.isArray(req.body.amenities) ? req.body.amenities : ['Power', 'Wi-Fi'],
      },
    });
    res.status(201).json({ desk });
  } catch {
    res.status(500).json({ error: 'Failed to create desk' });
  }
}

export async function updateDeskStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const deskId = String(req.params.deskId);
    const desk = await prisma.desk.findUnique({
      where: { id: deskId },
      include: { workspace: true },
    });
    if (!desk || (desk.workspace.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to update this desk' });
      return;
    }
    const updated = await prisma.desk.update({
      where: { id: deskId },
      data: { status: req.body.status },
    });
    res.json({ desk: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update desk status' });
  }
}
