import { Response } from 'express';
import { DeskStatus } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';

function ownerScope(req: AuthRequest) {
  return req.user?.role === 'ADMIN' ? {} : { ownerId: req.user!.userId };
}

/* ============================================================
   SCREEN 36 — PROVIDER DASHBOARD
   ============================================================ */
export async function getProviderDashboard(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const wsScope = ownerScope(req);
  const workspaces = await prisma.workspace.findMany({
    where: wsScope,
    include: {
      desks: true,
      listings: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  const wsIds = workspaces.map((w) => w.id);

  const [bookings, disputes, reviews] = await Promise.all([
    wsIds.length
      ? prisma.booking.findMany({
          where: { listing: { workspaceId: { in: wsIds } } },
          include: {
            user: { select: { fullName: true } },
            payment: true,
            listing: { include: { workspace: { select: { id: true, name: true, city: true } } } },
          },
          orderBy: { bookingDate: 'desc' },
        })
      : [],
    wsIds.length
      ? prisma.dispute.count({
          where: { booking: { listing: { workspaceId: { in: wsIds } } }, status: 'OPEN' },
        })
      : 0,
    wsIds.length
      ? prisma.review.findMany({
          where: { workspaceId: { in: wsIds } },
          include: { user: { select: { fullName: true } }, workspace: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 5,
        })
      : [],
  ]);

  const totalDesks = workspaces.reduce((sum, w) => sum + w.desks.length, 0);
  const maintenanceDesks = workspaces.reduce(
    (sum, w) => sum + w.desks.filter((d) => d.status === 'MAINTENANCE' || d.status === 'BLOCKED').length,
    0
  );
  const bookableDesks = Math.max(0, totalDesks - maintenanceDesks);
  const occupiedDesks = bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status)).length;
  const occupancyPct = bookableDesks > 0 ? Math.min(100, Math.round((occupiedDesks / bookableDesks) * 100)) : 0;

  const paidRevenue = bookings
    .filter((b) => b.payment?.status === 'PAID')
    .reduce((sum, b) => sum + b.totalPrice, 0);
  const demoRevenue = bookings
    .filter((b) => b.payment?.status === 'DEMO')
    .reduce((sum, b) => sum + b.totalPrice, 0);
  const pendingPayments = bookings
    .filter((b) => !b.payment || b.payment.status === 'PENDING')
    .reduce((sum, b) => sum + b.totalPrice, 0);
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;
  const refundAmount = bookings.reduce((sum, b) => sum + (b.refundAmount || 0), 0);

  const alerts: { severity: string; title: string; link: string }[] = [];
  const pendingApprovalCount = workspaces.filter((w) => !w.isVerified).length;
  if (pendingApprovalCount > 0) {
    alerts.push({ severity: 'INFO', title: `${pendingApprovalCount} workspace(s) awaiting verification.`, link: '/provider/listings' });
  }
  if (maintenanceDesks > 0) {
    alerts.push({ severity: 'WARN', title: `${maintenanceDesks} desk(s) blocked or under maintenance.`, link: '/provider/inventory' });
  }
  if (disputes > 0) {
    alerts.push({ severity: 'HIGH', title: `${disputes} open booking dispute(s) require response.`, link: '/provider/bookings' });
  }

  res.json({
    metrics: {
      totalWorkspaces: workspaces.length,
      publishedListings: workspaces.filter((w) => w.isActive).length,
      pendingApprovals: pendingApprovalCount,
      todaysBookings: bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status)).length,
      upcomingBookings: bookings.filter((b) => b.status === 'CONFIRMED').length,
      occupancyPct,
      totalDesks,
      bookableDesks,
      maintenanceDesks,
      paidRevenue,
      demoRevenue,
      pendingPayments,
      cancellations: cancelledCount,
      refundAmount,
    },
    operations: bookings.slice(0, 8).map((b) => ({
      id: b.id,
      bookingRef: b.bookingRef,
      customerName: b.user.fullName,
      workspaceName: b.listing.workspace.name,
      deskLabel: b.deskLabel || b.listing.title,
      floorName: b.floorName || 'Main Floor',
      bookingDate: b.bookingDate,
      startTime: b.startTime,
      endTime: b.endTime,
      status: b.status,
      paymentStatus: b.payment?.status || 'PENDING',
      totalPrice: b.totalPrice,
    })),
    alerts,
    recentReviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      workspaceName: r.workspace.name,
      authorName: r.user.fullName,
      createdAt: r.createdAt,
    })),
  });
}

/* ============================================================
   SCREEN 37 & 38 — LISTINGS
   ============================================================ */
export async function getProviderListings(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const workspaces = await prisma.workspace.findMany({
    where: ownerScope(req),
    include: {
      listings: true,
      desks: true,
      floors: true,
      reviews: { select: { rating: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const wsIds = workspaces.map((w) => w.id);
  const bookingCounts = wsIds.length
    ? await prisma.booking.groupBy({
        by: ['listingId'],
        where: { listing: { workspaceId: { in: wsIds } } },
        _count: { id: true },
      })
    : [];
  const countMap = new Map(bookingCounts.map((c) => [c.listingId, c._count.id]));

  const items = workspaces.map((w) => {
    const avgRating = w.reviews.length
      ? Number((w.reviews.reduce((s, r) => s + r.rating, 0) / w.reviews.length).toFixed(1))
      : null;
    const totalBookings = w.listings.reduce((s, l) => s + (countMap.get(l.id) || 0), 0);
    return {
      id: w.id,
      name: w.name,
      address: w.address,
      city: w.city,
      buildingName: w.buildingName,
      openingHours: w.openingHours,
      isActive: w.isActive,
      isVerified: w.isVerified,
      desksCount: w.desks.length,
      floorsCount: w.floors.length,
      listingsCount: w.listings.length,
      totalBookings,
      avgRating,
      reviewCount: w.reviews.length,
      updatedAt: w.updatedAt,
    };
  });

  res.json({ listings: items });
}

export async function toggleProviderWorkspaceActive(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const id = String(req.params.id);
  const ws = await prisma.workspace.findFirst({
    where: { id, ...ownerScope(req) },
  });
  if (!ws) {
    res.status(404).json({ error: 'Workspace not found.' });
    return;
  }
  const updated = await prisma.workspace.update({
    where: { id },
    data: { isActive: !ws.isActive },
    select: { id: true, isActive: true },
  });
  res.json({ workspace: updated });
}

/* ============================================================
   SCREEN 39 — INVENTORY & FLOOR MAPS
   ============================================================ */
export async function getProviderInventory(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const workspaces = await prisma.workspace.findMany({
    where: ownerScope(req),
    include: {
      floors: { orderBy: { number: 'asc' } },
      desks: { orderBy: { code: 'asc' } },
    },
    orderBy: { name: 'asc' },
  });
  res.json({ workspaces });
}

export async function updateProviderDeskStatus(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const deskId = String(req.params.deskId);
  const status = String(req.body.status || '').toUpperCase() as DeskStatus;
  if (!Object.values(DeskStatus).includes(status)) {
    res.status(400).json({ error: 'Invalid desk status.' });
    return;
  }

  const desk = await prisma.desk.findUnique({
    where: { id: deskId },
    include: { workspace: { select: { ownerId: true } } },
  });
  if (!desk || (desk.workspace.ownerId !== req.user.userId && req.user.role !== 'ADMIN')) {
    res.status(403).json({ error: 'Not authorized to modify this desk.' });
    return;
  }

  const activeBookings = await prisma.booking.count({
    where: { deskId, status: { in: ['CONFIRMED', 'CHECKED_IN'] } },
  });
  if ((status === 'MAINTENANCE' || status === 'BLOCKED') && activeBookings > 0) {
    res.status(409).json({
      error: `Cannot mark desk ${status}: ${activeBookings} active booking(s) assigned. Resolve bookings first.`,
    });
    return;
  }

  const updated = await prisma.desk.update({
    where: { id: deskId },
    data: { status },
  });
  res.json({ desk: updated });
}

/* ============================================================
   SCREEN 40 — AVAILABILITY & PRICING RULES
   ============================================================ */
export async function updateWorkspaceOpsRules(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const id = String(req.params.id);
  const ws = await prisma.workspace.findFirst({ where: { id, ...ownerScope(req) } });
  if (!ws) {
    res.status(404).json({ error: 'Workspace not found.' });
    return;
  }
  const { openingHours, sameDayCutoff, bufferMinutes, graceMinutes, overtimeRatePerHour, fullRefundHoursBefore, partialRefundPercent } = req.body;
  const updated = await prisma.workspace.update({
    where: { id },
    data: {
      ...(openingHours ? { openingHours: String(openingHours) } : {}),
      ...(sameDayCutoff ? { sameDayCutoff: String(sameDayCutoff) } : {}),
      ...(bufferMinutes !== undefined ? { bufferMinutes: Math.max(0, Number(bufferMinutes)) } : {}),
      ...(graceMinutes !== undefined ? { graceMinutes: Math.max(0, Number(graceMinutes)) } : {}),
      ...(overtimeRatePerHour !== undefined ? { overtimeRatePerHour: Math.max(0, Number(overtimeRatePerHour)) } : {}),
      ...(fullRefundHoursBefore !== undefined ? { fullRefundHoursBefore: Math.max(0, Number(fullRefundHoursBefore)) } : {}),
      ...(partialRefundPercent !== undefined ? { partialRefundPercent: Math.min(100, Math.max(0, Number(partialRefundPercent))) } : {}),
    },
  });
  res.json({ workspace: updated });
}

/* ============================================================
   SCREEN 41 — BOOKING MANAGEMENT
   ============================================================ */
export async function getProviderBookings(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const bookings = await prisma.booking.findMany({
    where: { listing: { workspace: ownerScope(req) } },
    include: {
      user: { select: { id: true, fullName: true } },
      payment: { select: { status: true, provider: true, amount: true } },
      disputes: { select: { id: true, reason: true, status: true, description: true } },
      listing: { include: { workspace: { select: { id: true, name: true, city: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ bookings });
}

/* ============================================================
   SCREEN 42 — CHECK-IN VERIFICATION & ACCESS HISTORY
   ============================================================ */
export async function verifyAccessCode(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const query = String(req.body.code || '').trim();
  if (!query) {
    res.status(400).json({ error: 'Enter a booking reference or check-in pass code.' });
    return;
  }

  const booking = await prisma.booking.findFirst({
    where: {
      OR: [{ bookingRef: query }, { checkInCode: query }],
      listing: { workspace: ownerScope(req) },
    },
    include: {
      user: { select: { fullName: true } },
      payment: { select: { status: true } },
      listing: { include: { workspace: { select: { name: true, city: true, buildingName: true } } } },
    },
  });

  if (!booking) {
    res.status(404).json({ valid: false, statusLabel: 'INVALID', message: 'No matching reservation found for your workspaces.' });
    return;
  }

  const valid = booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN';
  res.json({
    valid,
    statusLabel: booking.status === 'CHECKED_IN' ? 'ALREADY_CHECKED_IN' : booking.status === 'CONFIRMED' ? 'VALID' : booking.status,
    booking: {
      id: booking.id,
      bookingRef: booking.bookingRef,
      checkInCode: booking.checkInCode,
      customerName: booking.user.fullName,
      workspaceName: booking.listing.workspace.name,
      city: booking.listing.workspace.city,
      deskLabel: booking.deskLabel || booking.listing.title,
      floorName: booking.floorName || 'Main Floor',
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
      paymentStatus: booking.payment?.status || 'PENDING',
    },
  });
}

export async function getAccessHistory(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const events = await prisma.accessEvent.findMany({
    where: { booking: { listing: { workspace: ownerScope(req) } } },
    include: {
      booking: {
        select: {
          bookingRef: true,
          deskLabel: true,
          user: { select: { fullName: true } },
          listing: { select: { workspace: { select: { name: true } } } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });
  res.json({ events });
}

/* ============================================================
   SCREEN 43 — ANALYTICS & REVIEWS
   ============================================================ */
export async function getProviderAnalyticsAndReviews(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const workspaces = await prisma.workspace.findMany({
    where: ownerScope(req),
    include: { desks: true },
  });
  const wsIds = workspaces.map((w) => w.id);

  const [bookings, reviews] = await Promise.all([
    wsIds.length
      ? prisma.booking.findMany({
          where: { listing: { workspaceId: { in: wsIds } } },
          include: { payment: true },
        })
      : [],
    wsIds.length
      ? prisma.review.findMany({
          where: { workspaceId: { in: wsIds } },
          include: {
            user: { select: { fullName: true } },
            workspace: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      : [],
  ]);

  const grossBooked = bookings.filter((b) => b.status !== 'CANCELLED').reduce((s, b) => s + b.totalPrice, 0);
  const capturedPaid = bookings.filter((b) => b.payment?.status === 'PAID').reduce((s, b) => s + b.totalPrice, 0);
  const demoValue = bookings.filter((b) => b.payment?.status === 'DEMO').reduce((s, b) => s + b.totalPrice, 0);
  const refunds = bookings.reduce((s, b) => s + (b.refundAmount || 0), 0);
  const estCommission = Math.round((capturedPaid + demoValue) * 0.1);
  const avgRating = reviews.length
    ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
    : null;

  const deskPerformance = workspaces.flatMap((w) =>
    w.desks.map((d) => {
      const deskBookings = bookings.filter((b) => b.deskId === d.id && b.status !== 'CANCELLED');
      return {
        deskId: d.id,
        code: d.code,
        workspaceName: w.name,
        status: d.status,
        bookingCount: deskBookings.length,
        revenue: deskBookings.reduce((s, b) => s + b.totalPrice, 0),
      };
    })
  );

  res.json({
    financial: {
      grossBooked,
      capturedPaid,
      demoValue,
      refunds,
      estCommission,
      netEstimated: Math.max(0, capturedPaid + demoValue - estCommission - refunds),
      totalBookings: bookings.length,
    },
    deskPerformance,
    reviewsSummary: {
      avgRating,
      totalReviews: reviews.length,
      distribution: [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: reviews.filter((r) => r.rating === star).length,
      })),
    },
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      providerResponse: r.providerResponse,
      workspaceName: r.workspace.name,
      authorName: r.user.fullName,
      createdAt: r.createdAt,
    })),
  });
}
