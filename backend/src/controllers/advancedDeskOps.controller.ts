import crypto from 'crypto';
import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { recordAuditEvent } from '../utils/adminAudit';
import { hashQrToken } from '../modules/access/qr-token.service';

export function canCheckInEarly(params: {
  earlyCheckInAllowed: boolean;
  earlyCheckInMinutes: number;
  minutesBeforeStart: number;
}): { allowed: boolean; reason: string } {
  if (params.minutesBeforeStart <= 0) {
    return { allowed: true, reason: 'Within scheduled booking window.' };
  }
  if (!params.earlyCheckInAllowed) {
    return { allowed: false, reason: 'Early check-in is disabled for this workspace.' };
  }
  if (params.minutesBeforeStart > params.earlyCheckInMinutes) {
    return {
      allowed: false,
      reason: `Early check-in is permitted at most ${params.earlyCheckInMinutes} minute(s) before start.`,
    };
  }
  return { allowed: true, reason: 'Eligible for early check-in.' };
}

export function generateVisitorPassCode(): string {
  return `WV-VIS-${crypto.randomInt(100000, 999999)}`;
}

// ============================================================
// LIVE OCCUPANCY & FACILITY CONFIG
// ============================================================
export async function getWorkspaceOpsOverview(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const isAdmin = req.user!.role === 'ADMIN';
    const workspaces = await prisma.workspace.findMany({
      where: isAdmin ? undefined : { ownerId: userId },
      include: {
        desks: { select: { id: true, code: true, zone: true, status: true, floorId: true } },
        floors: { select: { id: true, number: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const workspaceId = String(req.query.workspaceId || workspaces[0]?.id || '');
    if (!workspaceId) {
      res.json({ workspaces: [], selectedWorkspace: null, occupancy: null, facility: null, waitlists: [], visitors: [], parking: [], incidents: [], floorPlanVersions: [] });
      return;
    }

    const selected = workspaces.find((w) => w.id === workspaceId) || workspaces[0];
    const [facility, waitlists, visitors, parking, incidents, floorPlanVersions] = await Promise.all([
      prisma.facilityConfiguration.upsert({
        where: { workspaceId: selected.id },
        create: { workspaceId: selected.id },
        update: {},
      }),
      prisma.waitlistEntry.findMany({
        where: { workspaceId: selected.id },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.visitorPass.findMany({
        where: { workspaceId: selected.id },
        orderBy: { visitDate: 'desc' },
        take: 30,
      }),
      prisma.parkingInventory.findMany({
        where: { workspaceId: selected.id },
        include: { _count: { select: { reservations: true } } },
        orderBy: { code: 'asc' },
      }),
      prisma.networkIncident.findMany({
        where: { workspaceId: selected.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.floorPlanVersion.findMany({
        where: { workspaceId: selected.id },
        orderBy: { version: 'desc' },
        take: 10,
      }),
    ]);

    const statusCounts: Record<string, number> = {
      AVAILABLE: 0,
      HELD: 0,
      BOOKED: 0,
      OCCUPIED: 0,
      RESERVED: 0,
      MAINTENANCE: 0,
      BLOCKED: 0,
      UNAVAILABLE: 0,
    };
    for (const d of selected.desks) {
      statusCounts[d.status] = (statusCounts[d.status] || 0) + 1;
    }

    res.json({
      workspaces: workspaces.map((w) => ({ id: w.id, name: w.name, city: w.city })),
      selectedWorkspace: { id: selected.id, name: selected.name, city: selected.city },
      occupancy: {
        totalDesks: selected.desks.length,
        availableNow: statusCounts.AVAILABLE,
        occupiedNow: statusCounts.OCCUPIED,
        reservedOrBooked: statusCounts.BOOKED + statusCounts.RESERVED + statusCounts.HELD,
        maintenanceOrBlocked: statusCounts.MAINTENANCE + statusCounts.BLOCKED + statusCounts.UNAVAILABLE,
        desks: selected.desks,
      },
      facility,
      waitlists,
      visitors: visitors.map((v) => ({ ...v, tokenHash: undefined })),
      parking,
      incidents,
      floorPlanVersions,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load DeskShare operations overview' });
  }
}

export async function updateFacilityConfig(req: AuthRequest, res: Response): Promise<void> {
  try {
    const workspaceId = String(req.params.workspaceId);
    const ws = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }
    if (req.user!.role !== 'ADMIN' && ws.ownerId !== req.user!.userId) {
      res.status(403).json({ error: 'Not authorised to manage this workspace configuration.' });
      return;
    }

    const allowedPolicies = ['INSTANT_BOOKING', 'APPROVAL_REQUIRED', 'CONDITIONAL_INSTANT_BOOKING'];
    const data: Record<string, unknown> = {};
    if (allowedPolicies.includes(String(req.body.bookingPolicy))) data.bookingPolicy = req.body.bookingPolicy;
    if (typeof req.body.earlyCheckInAllowed === 'boolean') data.earlyCheckInAllowed = req.body.earlyCheckInAllowed;
    if (typeof req.body.earlyCheckInMinutes === 'number') data.earlyCheckInMinutes = Math.max(0, Math.min(120, req.body.earlyCheckInMinutes));
    if (typeof req.body.extensionAllowed === 'boolean') data.extensionAllowed = req.body.extensionAllowed;
    if (typeof req.body.waitlistOfferMinutes === 'number') data.waitlistOfferMinutes = Math.max(5, Math.min(120, req.body.waitlistOfferMinutes));
    if (typeof req.body.wifiAvailable === 'boolean') data.wifiAvailable = req.body.wifiAvailable;
    if (typeof req.body.wifiSpeedMbps === 'number') data.wifiSpeedMbps = Math.max(1, req.body.wifiSpeedMbps);
    if (typeof req.body.wifiDeviceLimit === 'number') data.wifiDeviceLimit = Math.max(1, Math.min(10, req.body.wifiDeviceLimit));
    if (typeof req.body.powerAvailable === 'boolean') data.powerAvailable = req.body.powerAvailable;
    if (typeof req.body.powerBackupAvailable === 'boolean') data.powerBackupAvailable = req.body.powerBackupAvailable;
    if (typeof req.body.wifiManualNote === 'string') data.wifiManualNote = req.body.wifiManualNote.slice(0, 300);

    const facility = await prisma.facilityConfiguration.upsert({
      where: { workspaceId },
      create: { workspaceId, ...(data as object) },
      update: data as object,
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'UPDATE_FACILITY_CONFIG',
      targetType: 'WORKSPACE',
      targetId: workspaceId,
      sourceModule: 'DESKOPS',
      reason: 'Updated booking policy, Wi-Fi, or power facility settings',
    });

    res.json({ facility });
  } catch {
    res.status(500).json({ error: 'Failed to update facility configuration' });
  }
}

// ============================================================
// WAITLIST MANAGEMENT
// ============================================================
export async function joinWaitlist(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { workspaceId, deskId, requestedDate, startTime, endTime, notes } = req.body || {};
    if (!workspaceId || !requestedDate || !startTime || !endTime) {
      res.status(400).json({ error: 'workspaceId, requestedDate, startTime, and endTime are required.' });
      return;
    }
    const entry = await prisma.waitlistEntry.create({
      data: {
        userId: req.user!.userId,
        workspaceId: String(workspaceId),
        deskId: deskId ? String(deskId) : null,
        requestedDate: new Date(`${String(requestedDate).slice(0, 10)}T00:00:00.000Z`),
        startTime: String(startTime),
        endTime: String(endTime),
        notes: notes ? String(notes).slice(0, 200) : null,
      },
    });
    res.status(201).json({ entry });
  } catch {
    res.status(409).json({ error: 'You already have a waitlist entry for this workspace and time window.' });
  }
}

export async function listMyWaitlists(req: AuthRequest, res: Response): Promise<void> {
  const entries = await prisma.waitlistEntry.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ entries });
}

// ============================================================
// VISITOR MANAGEMENT
// ============================================================
export async function createVisitorPass(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { workspaceId, visitorName, visitorContact, purpose, visitDate, arrivalTime, departureTime } = req.body || {};
    if (!workspaceId || !visitorName || !visitorContact || !purpose || !visitDate) {
      res.status(400).json({ error: 'All visitor fields are required.' });
      return;
    }
    const passCode = generateVisitorPassCode();
    const rawToken = `WVVIS_${crypto.randomBytes(16).toString('base64url')}`;
    const pass = await prisma.visitorPass.create({
      data: {
        workspaceId: String(workspaceId),
        hostUserId: req.user!.userId,
        visitorName: String(visitorName).trim(),
        visitorContact: String(visitorContact).trim(),
        purpose: String(purpose).trim(),
        visitDate: new Date(`${String(visitDate).slice(0, 10)}T00:00:00.000Z`),
        arrivalTime: String(arrivalTime || '10:00'),
        departureTime: String(departureTime || '18:00'),
        passCode,
        tokenHash: hashQrToken(rawToken),
        status: 'PASS_ISSUED',
      },
    });
    res.status(201).json({ pass: { ...pass, tokenHash: undefined } });
  } catch {
    res.status(500).json({ error: 'Failed to create visitor pass' });
  }
}

export async function updateVisitorStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const status = String(req.body.status || '').toUpperCase();
    const allowed = ['CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid visitor transition' });
      return;
    }
    const existing = await prisma.visitorPass.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Visitor pass not found' });
      return;
    }
    if (status === 'CHECKED_IN' && existing.checkedInAt) {
      res.status(409).json({ error: 'Visitor is already checked in (duplicate scan prevented).' });
      return;
    }
    if (status === 'CHECKED_OUT' && !existing.checkedInAt) {
      res.status(400).json({ error: 'Visitor must check in before checking out.' });
      return;
    }
    const updated = await prisma.visitorPass.update({
      where: { id },
      data: {
        status,
        checkedInAt: status === 'CHECKED_IN' ? new Date() : existing.checkedInAt,
        checkedOutAt: status === 'CHECKED_OUT' ? new Date() : existing.checkedOutAt,
        revokedAt: status === 'CANCELLED' ? new Date() : existing.revokedAt,
      },
    });
    res.json({ pass: { ...updated, tokenHash: undefined } });
  } catch {
    res.status(500).json({ error: 'Failed to update visitor status' });
  }
}

// ============================================================
// PARKING INVENTORY
// ============================================================
export async function createParkingSlot(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { workspaceId, code, vehicleType, pricePerDay, isIncluded } = req.body || {};
    if (!workspaceId || !code) {
      res.status(400).json({ error: 'workspaceId and code are required.' });
      return;
    }
    const slot = await prisma.parkingInventory.create({
      data: {
        workspaceId: String(workspaceId),
        code: String(code).trim().toUpperCase(),
        vehicleType: String(vehicleType || 'CAR').toUpperCase(),
        pricePerDay: Number(pricePerDay || 0),
        isIncluded: Boolean(isIncluded),
      },
    });
    res.status(201).json({ slot });
  } catch {
    res.status(409).json({ error: 'Parking code already exists for this workspace.' });
  }
}

// ============================================================
// NETWORK INCIDENTS
// ============================================================
export async function createNetworkIncident(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { workspaceId, category, description, bookingId } = req.body || {};
    if (!workspaceId || !description || String(description).trim().length < 5) {
      res.status(400).json({ error: 'workspaceId and description are required.' });
      return;
    }
    const incident = await prisma.networkIncident.create({
      data: {
        workspaceId: String(workspaceId),
        reportedBy: req.user!.userId,
        bookingId: bookingId ? String(bookingId) : null,
        category: String(category || 'SUSPICIOUS_TRAFFIC').toUpperCase(),
        description: String(description).trim(),
      },
    });
    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'NETWORK_INCIDENT_REPORTED',
      targetType: 'NETWORK_INCIDENT',
      targetId: incident.id,
      sourceModule: 'NETWORK',
      severity: 'HIGH',
      reason: incident.category,
    });
    res.status(201).json({ incident });
  } catch {
    res.status(500).json({ error: 'Failed to record network incident' });
  }
}
