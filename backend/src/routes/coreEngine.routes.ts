import { Router, Response } from 'express';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth';
import { prisma } from '../utils/prisma';
import { checkUnifiedBookingConflicts, getActiveConflictPolicy } from '../modules/conflict/conflict.service';
import { issueBookingAccessCredential, revokeBookingAccessCredential } from '../modules/access/qr-token.service';
import { enqueueOutboxEvent, processPendingOutboxEvents } from '../modules/events/outbox.service';
import { recordAuditEvent } from '../utils/adminAudit';

const router = Router();

// Engine health summary (Admin only)
router.get('/health', authenticate, requireRole('ADMIN'), async (_req: AuthRequest, res: Response) => {
  try {
    const [policy, pendingOutbox, sentOutbox, activeQrCount, activeHolds, pricingSnapshots] = await Promise.all([
      getActiveConflictPolicy(),
      prisma.domainOutboxEvent.count({ where: { status: 'PENDING' } }),
      prisma.domainOutboxEvent.count({ where: { status: 'SENT' } }),
      prisma.accessCredential.count({ where: { status: 'ACTIVE' } }),
      prisma.bookingHold.count({ where: { expiresAt: { gt: new Date() } } }),
      prisma.bookingPricingSnapshot.count(),
    ]);

    res.json({
      status: 'operational',
      engines: {
        booking: { activeHolds, pricingSnapshots },
        conflict: { policy },
        qrAccess: { activeCredentials: activeQrCount },
        outbox: { pending: pendingOutbox, sent: sentOutbox },
        notifications: { inApp: 'operational', emailSmtp: process.env.SMTP_HOST ? 'configured' : 'demo_local', sms: 'not_configured' },
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to read core engine health' });
  }
});

// Active booking conflict policy
router.get('/conflict-policy', authenticate, async (_req: AuthRequest, res: Response) => {
  const policy = await getActiveConflictPolicy();
  res.json({ policy });
});

router.put('/conflict-policy', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const maxActiveBookings = Math.max(1, Math.min(20, Number(req.body.maxActiveBookings || 1)));
    const holdDurationMinutes = Math.max(2, Math.min(60, Number(req.body.holdDurationMinutes || 10)));
    const allowOverlappingBookings = Boolean(req.body.allowOverlappingBookings);
    const isEnabled = req.body.isEnabled !== undefined ? Boolean(req.body.isEnabled) : true;

    const policy = await prisma.bookingConflictPolicy.upsert({
      where: { id: 'default' },
      create: { id: 'default', maxActiveBookings, holdDurationMinutes, allowOverlappingBookings, isEnabled, updatedBy: req.user!.userId },
      update: { maxActiveBookings, holdDurationMinutes, allowOverlappingBookings, isEnabled, updatedBy: req.user!.userId },
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'UPDATE_CONFLICT_POLICY',
      targetType: 'BOOKING_CONFLICT_POLICY',
      targetId: 'default',
      sourceModule: 'CONFLICT_ENGINE',
      reason: `maxActive=${maxActiveBookings}, allowOverlap=${allowOverlappingBookings}, holdMins=${holdDurationMinutes}`,
    });

    res.json({ policy });
  } catch {
    res.status(500).json({ error: 'Failed to update conflict policy' });
  }
});

// Unified conflict check (inventory + cross-location user conflict)
router.post('/conflicts/check', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId, listingId, deskId, bookingDate, startTime, endTime, seats } = req.body || {};
    if (!workspaceId || !bookingDate || !startTime || !endTime) {
      res.status(400).json({ error: 'workspaceId, bookingDate, startTime, and endTime are required.' });
      return;
    }

    const result = await checkUnifiedBookingConflicts({
      userId: req.user!.userId,
      workspaceId: String(workspaceId),
      listingId: listingId ? String(listingId) : undefined,
      deskId: deskId ? String(deskId) : undefined,
      bookingDateStr: String(bookingDate).slice(0, 10),
      startTime: String(startTime),
      endTime: String(endTime),
      seats: seats ? Number(seats) : 1,
    });

    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to evaluate booking conflicts' });
  }
});

// Expired hold cleanup + outbox processing (Admin only)
router.post('/holds/cleanup', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const expired = await prisma.bookingHold.deleteMany({
      where: { expiresAt: { lte: new Date() } },
    });
    if (expired.count > 0) {
      await enqueueOutboxEvent({
        eventType: 'BookingHoldsExpired',
        entityType: 'BOOKING_HOLD',
        entityId: 'batch',
        actorId: req.user!.userId,
        suffix: new Date().toISOString().slice(0, 16),
        payload: { expiredCount: expired.count },
      });
    }
    const outboxResult = await processPendingOutboxEvents();
    res.json({ expiredHoldsReleased: expired.count, outbox: outboxResult });
  } catch {
    res.status(500).json({ error: 'Failed to clean expired holds' });
  }
});

// Issue opaque revocable QR access credential
router.post('/qr/issue/:bookingId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const bookingId = String(req.params.bookingId);
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { listing: { include: { workspace: { select: { ownerId: true } } } } },
    });
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const isOwner = booking.userId === req.user!.userId;
    const isProvider = booking.listing.workspace.ownerId === req.user!.userId;
    const isAdmin = req.user!.role === 'ADMIN';
    if (!isOwner && !isProvider && !isAdmin) {
      res.status(403).json({ error: 'You are not authorised to issue a credential for this booking.' });
      return;
    }

    const issued = await issueBookingAccessCredential(bookingId);
    res.json(issued);
  } catch (err) {
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({ error: err instanceof Error ? err.message : 'Failed to issue QR credential' });
  }
});

// Revoke QR access credential
router.post('/qr/revoke/:bookingId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const bookingId = String(req.params.bookingId);
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { listing: { include: { workspace: { select: { ownerId: true } } } } },
    });
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const isOwner = booking.userId === req.user!.userId;
    const isProvider = booking.listing.workspace.ownerId === req.user!.userId;
    const isAdmin = req.user!.role === 'ADMIN';
    if (!isOwner && !isProvider && !isAdmin) {
      res.status(403).json({ error: 'You are not authorised to revoke this credential.' });
      return;
    }

    const revoked = await revokeBookingAccessCredential(bookingId, req.body?.reason || 'Revoked via API');
    await prisma.booking.update({ where: { id: bookingId }, data: { accessRevoked: true } });
    res.json({ credential: revoked });
  } catch {
    res.status(500).json({ error: 'Failed to revoke QR credential' });
  }
});

// Transactional outbox inspector (Admin only)
router.get('/outbox', authenticate, requireRole('ADMIN'), async (_req: AuthRequest, res: Response) => {
  const events = await prisma.domainOutboxEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ events });
});

export default router;
