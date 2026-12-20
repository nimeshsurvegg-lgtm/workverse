export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function timesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a0 = timeToMinutes(startA);
  const a1 = timeToMinutes(endA);
  const b0 = timeToMinutes(startB);
  const b1 = timeToMinutes(endB);
  return a0 < b1 && b0 < a1;
}

export function validateOpeningHoursAndDuration(params: {
  startTime: string;
  endTime: string;
  openingHours?: string | null;
  minHours?: number;
  maxHours?: number;
}): { hours: number } {
  const startMin = timeToMinutes(params.startTime);
  const endMin = timeToMinutes(params.endTime);
  const diffMinutes = endMin - startMin;

  if (diffMinutes <= 0) {
    throw Object.assign(new Error('End time must be after start time'), { status: 400 });
  }

  const hours = Math.max(1, Math.ceil(diffMinutes / 60));

  if (params.minHours && hours < params.minHours) {
    throw Object.assign(
      new Error(`Minimum booking duration is ${params.minHours} hour(s)`),
      { status: 400 }
    );
  }
  if (params.maxHours && hours > params.maxHours) {
    throw Object.assign(
      new Error(`Maximum booking duration is ${params.maxHours} hour(s)`),
      { status: 400 }
    );
  }

  if (params.openingHours && params.openingHours.includes('-')) {
    const [openStr, closeStr] = params.openingHours.split('-').map((s) => s.trim());
    const openMin = timeToMinutes(openStr);
    const closeMin = timeToMinutes(closeStr);
    if (startMin < openMin || endMin > closeMin) {
      throw Object.assign(
        new Error(`Requested time must be within workspace opening hours (${params.openingHours})`),
        { status: 400 }
      );
    }
  }

  return { hours };
}

export function calculateBookingCost(params: {
  startTime: string;
  endTime: string;
  seats: number;
  pricePerHour: number;
  pricePerDay: number;
}): { hours: number; totalPrice: number } {
  const diffMinutes = timeToMinutes(params.endTime) - timeToMinutes(params.startTime);
  if (diffMinutes <= 0) {
    throw new Error('End time must be after start time');
  }
  const hours = Math.max(1, Math.ceil(diffMinutes / 60));
  const totalPrice =
    hours >= 7
      ? Number((params.pricePerDay * params.seats).toFixed(2))
      : Number((params.pricePerHour * hours * params.seats).toFixed(2));
  return { hours, totalPrice };
}

export function computeRemainingSlots(params: {
  capacity: number;
  existingBookings: { startTime: string; endTime: string; seats: number }[];
  requestedStart: string;
  requestedEnd: string;
}): number {
  const overlappingSeats = params.existingBookings
    .filter((b) => timesOverlap(b.startTime, b.endTime, params.requestedStart, params.requestedEnd))
    .reduce((sum, b) => sum + b.seats, 0);
  return Math.max(0, params.capacity - overlappingSeats);
}

export function evaluateSlotAvailability(params: {
  defaultCapacity: number;
  slotOverrides: { startTime: string; endTime: string; availableSlots: number; isBlocked: boolean }[];
  existingBookings: { startTime: string; endTime: string; seats: number }[];
  startTime: string;
  endTime: string;
  seats: number;
}): { remaining: number } {
  const overlappingOverrides = params.slotOverrides.filter((s) =>
    timesOverlap(s.startTime, s.endTime, params.startTime, params.endTime)
  );

  if (overlappingOverrides.some((s) => s.isBlocked)) {
    throw Object.assign(new Error('This workspace slot is blocked on the selected date/time'), {
      status: 409,
    });
  }

  const effectiveCapacity =
    overlappingOverrides.length > 0
      ? Math.min(...overlappingOverrides.map((s) => s.availableSlots))
      : params.defaultCapacity;

  const remaining = computeRemainingSlots({
    capacity: effectiveCapacity,
    existingBookings: params.existingBookings,
    requestedStart: params.startTime,
    requestedEnd: params.endTime,
  });

  if (params.seats > remaining) {
    throw Object.assign(
      new Error(
        remaining === 0
          ? 'No desks available for the selected date and time slot (double-booking prevented)'
          : `Only ${remaining} seat(s) remaining for the selected time slot`
      ),
      { status: 409 }
    );
  }

  return { remaining };
}

export async function withSerializableRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'P2034' && attempt < maxRetries - 1) {
        attempt++;
        continue;
      }
      throw err;
    }
  }
}
