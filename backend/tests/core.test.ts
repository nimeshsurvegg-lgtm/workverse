import test from 'node:test';
import assert from 'node:assert/strict';
import {
  timesOverlap,
  calculateBookingCost,
  computeRemainingSlots,
  validateOpeningHoursAndDuration,
  evaluateSlotAvailability,
  withSerializableRetry,
} from '../src/utils/availability';
import {
  registerSchema,
  loginSchema,
  createBookingSchema,
  createInvitationSchema,
  shortlistSchema,
  messageSchema,
  checkInSchema,
} from '../src/validators/schemas';
import { signToken, verifyToken } from '../src/utils/jwt';
import {
  computeProfileCompletion,
  computeCandidateMatch,
  canViewCandidateProfile,
  validateInvitationTransition,
} from '../src/utils/matching';
import {
  timesOverlapWithBuffer,
  validateSameDayRules,
  calculateLateExitFee,
  calculateRefund,
  validateBookingTransition,
  verifyAccessCodeFormat,
} from '../src/utils/operations';
import {
  INDIAN_MOBILE_REGEX,
  validatePublicSearchParams,
} from '../src/controllers/publicRead.controller';

process.env.JWT_SECRET = 'test-secret-for-unit-tests-only-123456';

test('Double-booking prevention: detects overlapping time windows', () => {
  assert.equal(timesOverlap('09:00', '12:00', '11:00', '14:00'), true);
  assert.equal(timesOverlap('09:00', '12:00', '12:00', '15:00'), false);
  assert.equal(timesOverlap('14:00', '17:00', '09:00', '12:00'), false);
});

test('Double-booking prevention: computes remaining capacity accurately', () => {
  const existing = [
    { startTime: '09:00', endTime: '13:00', seats: 2 },
    { startTime: '14:00', endTime: '18:00', seats: 3 },
  ];

  // Overlapping with first booking (2 seats used out of 3)
  assert.equal(
    computeRemainingSlots({
      capacity: 3,
      existingBookings: existing,
      requestedStart: '10:00',
      requestedEnd: '12:00',
    }),
    1
  );

  // Overlapping with second booking (3 seats used out of 3 -> 0 left)
  assert.equal(
    computeRemainingSlots({
      capacity: 3,
      existingBookings: existing,
      requestedStart: '15:00',
      requestedEnd: '17:00',
    }),
    0
  );
});

test('Booking cost calculation: hourly vs full-day cap', () => {
  const shortStay = calculateBookingCost({
    startTime: '09:00',
    endTime: '12:00',
    seats: 2,
    pricePerHour: 10,
    pricePerDay: 50,
  });
  assert.equal(shortStay.hours, 3);
  assert.equal(shortStay.totalPrice, 60);

  const fullDay = calculateBookingCost({
    startTime: '09:00',
    endTime: '17:00',
    seats: 1,
    pricePerHour: 10,
    pricePerDay: 50,
  });
  assert.equal(fullDay.hours, 8);
  assert.equal(fullDay.totalPrice, 50);

  assert.throws(() =>
    calculateBookingCost({
      startTime: '17:00',
      endTime: '09:00',
      seats: 1,
      pricePerHour: 10,
      pricePerDay: 50,
    })
  );
});

test('Zod validation schemas enforce security & input rules', () => {
  assert.equal(
    registerSchema.safeParse({
      email: 'bad-email',
      password: '123',
      fullName: 'A',
    }).success,
    false
  );

  assert.equal(
    registerSchema.safeParse({
      email: 'alex@workverse.io',
      password: 'Password123!',
      fullName: 'Alex Rivera',
      role: 'CANDIDATE',
    }).success,
    true
  );

  assert.equal(
    loginSchema.safeParse({ email: 'alex@workverse.io', password: 'Password123!' }).success,
    true
  );

  assert.equal(
    createBookingSchema.safeParse({
      listingId: 'not-a-uuid',
      bookingDate: '2026-12-20',
      startTime: '09:00',
      endTime: '17:00',
      seats: 1,
    }).success,
    false
  );

  assert.equal(
    createInvitationSchema.safeParse({
      candidateId: '550e8400-e29b-41d4-a716-446655440000',
      roleTitle: 'Staff Engineer',
      salaryRange: '$170k-$200k',
      message: 'We would love to invite you for an interview.',
    }).success,
    true
  );

  assert.equal(
    shortlistSchema.safeParse({
      candidateId: '550e8400-e29b-41d4-a716-446655440000',
      notes: 'Strong TypeScript experience',
    }).success,
    true
  );
});

test('JWT signToken and verifyToken preserve userId and role', () => {
  const token = signToken({
    userId: 'user-123',
    email: 'recruiter@novalabs.io',
    role: 'COMPANY',
  });
  const decoded = verifyToken(token);
  assert.equal(decoded.userId, 'user-123');
  assert.equal(decoded.role, 'COMPANY');
});

test('Profile completion and rule-based candidate matching', () => {
  const completion = computeProfileCompletion({
    headline: 'Senior TypeScript Engineer',
    bio: 'Building scalable SaaS applications with React and Node.js.',
    yearsExperience: 6,
    expectedSalaryMin: 140000,
    preferredLocation: 'San Francisco, CA',
    portfolioUrl: 'https://github.com',
    skillsCount: 4,
    educationCount: 1,
    experienceCount: 1,
    projectsCount: 1,
  });
  assert.equal(completion, 100);

  const match = computeCandidateMatch(
    {
      yearsExperience: 6,
      preferredLocation: 'San Francisco, CA',
      remotePreference: 'HYBRID',
      expectedSalaryMax: 180000,
      profileCompletion: 100,
      skills: [{ skill: { name: 'React' } }, { skill: { name: 'TypeScript' } }],
    },
    { skill: 'React', location: 'San Francisco', remotePreference: 'HYBRID', minExp: 5 }
  );
  assert.equal(match.matchScore, 100);
  assert.ok(match.matchReasons.length >= 3);
});

test('Availability: opening hours, duration limits, blocked slots, and concurrency retry', async () => {
  assert.throws(() =>
    validateOpeningHoursAndDuration({
      startTime: '06:00',
      endTime: '10:00',
      openingHours: '08:00 - 20:00',
      minHours: 1,
      maxHours: 12,
    })
  );

  assert.throws(() =>
    validateOpeningHoursAndDuration({
      startTime: '09:00',
      endTime: '10:00',
      openingHours: '08:00 - 20:00',
      minHours: 2,
      maxHours: 12,
    })
  );

  assert.throws(
    () =>
      evaluateSlotAvailability({
        defaultCapacity: 5,
        slotOverrides: [{ startTime: '09:00', endTime: '12:00', availableSlots: 5, isBlocked: true }],
        existingBookings: [],
        startTime: '10:00',
        endTime: '11:00',
        seats: 1,
      }),
    /blocked/i
  );

  let attempts = 0;
  const result = await withSerializableRetry(async () => {
    attempts++;
    if (attempts < 2) {
      throw Object.assign(new Error('Serialization failure'), { code: 'P2034' });
    }
    return 'ok';
  });
  assert.equal(result, 'ok');
  assert.equal(attempts, 2);
});

test('Recruitment privacy: restricts COMPANIES_ONLY to verified companies and blocks private/blocked', () => {
  assert.equal(
    canViewCandidateProfile({
      visibility: 'COMPANIES_ONLY',
      isOwner: false,
      isAdmin: false,
      isVerifiedCompanyMember: false,
      isBlocked: false,
    }).allowed,
    false
  );

  assert.equal(
    canViewCandidateProfile({
      visibility: 'COMPANIES_ONLY',
      isOwner: false,
      isAdmin: false,
      isVerifiedCompanyMember: true,
      isBlocked: false,
    }).allowed,
    true
  );

  assert.equal(
    canViewCandidateProfile({
      visibility: 'PUBLIC',
      isOwner: false,
      isAdmin: false,
      isVerifiedCompanyMember: true,
      isBlocked: true,
    }).allowed,
    false
  );

  assert.equal(
    canViewCandidateProfile({
      visibility: 'PRIVATE',
      isOwner: false,
      isAdmin: false,
      isVerifiedCompanyMember: true,
      isBlocked: false,
    }).allowed,
    false
  );
});

test('Interview authorization: enforces valid transitions and role-specific field guards', () => {
  assert.throws(() =>
    validateInvitationTransition({
      currentStatus: 'PENDING',
      nextStatus: 'SCHEDULED',
      actorRole: 'CANDIDATE',
    })
  );

  assert.throws(() =>
    validateInvitationTransition({
      currentStatus: 'PENDING',
      nextStatus: 'ACCEPTED',
      actorRole: 'CANDIDATE',
      hasRecruiterFields: true,
    })
  );

  assert.throws(() =>
    validateInvitationTransition({
      currentStatus: 'ACCEPTED',
      nextStatus: 'SCHEDULED',
      actorRole: 'COMPANY',
      hasCandidateFields: true,
    })
  );

  assert.doesNotThrow(() =>
    validateInvitationTransition({
      currentStatus: 'ACCEPTED',
      nextStatus: 'SCHEDULED',
      actorRole: 'COMPANY',
      hasRecruiterFields: true,
    })
  );
});

test('Phase 1 validators: messaging, check-in codes, and booking coupons', () => {
  assert.equal(messageSchema.safeParse({ body: '' }).success, false);
  assert.equal(messageSchema.safeParse({ body: 'Looking forward to our chat!' }).success, true);

  assert.equal(checkInSchema.safeParse({ checkInCode: 'AB' }).success, false);
  assert.equal(checkInSchema.safeParse({ checkInCode: 'WV-CHK-123456' }).success, true);

  assert.equal(
    createBookingSchema.safeParse({
      listingId: '550e8400-e29b-41d4-a716-446655440000',
      bookingDate: '2026-12-20',
      startTime: '09:00',
      endTime: '17:00',
      seats: 1,
      couponCode: 'WORKVERSE10',
      useCompanyCredits: true,
    }).success,
    true
  );
});

test('Operations engine: buffer-aware overlap detection', () => {
  // Without buffer, 10:00-12:00 and 12:00-14:00 do not overlap
  assert.equal(timesOverlapWithBuffer('10:00', '12:00', '12:00', '14:00', 0), false);
  // With 15m cleaning buffer, they overlap
  assert.equal(timesOverlapWithBuffer('10:00', '12:00', '12:00', '14:00', 15), true);
  // With 15m buffer, 12:15-14:00 is clear
  assert.equal(timesOverlapWithBuffer('10:00', '12:00', '12:15', '14:00', 15), false);
});

test('Operations engine: same-day IST booking rules', () => {
  // 2026-12-20 06:30 UTC == 12:00 IST
  const noonIst = new Date('2026-12-20T06:30:00.000Z');

  // Past date rejected
  assert.throws(
    () =>
      validateSameDayRules({
        bookingDateStr: '2026-12-19',
        startTime: '10:00',
        sameDayAllowed: true,
        sameDayCutoff: '17:00',
        now: noonIst,
      }),
    /past/i
  );

  // Same-day disabled rejected
  assert.throws(
    () =>
      validateSameDayRules({
        bookingDateStr: '2026-12-20',
        startTime: '14:00',
        sameDayAllowed: false,
        sameDayCutoff: '17:00',
        now: noonIst,
      }),
    /not enabled/i
  );

  // Past slot rejected
  assert.throws(
    () =>
      validateSameDayRules({
        bookingDateStr: '2026-12-20',
        startTime: '11:00',
        sameDayAllowed: true,
        sameDayCutoff: '17:00',
        now: noonIst,
      }),
    /already passed/i
  );

  // After cutoff rejected (12:00 IST > 11:30 cutoff)
  assert.throws(
    () =>
      validateSameDayRules({
        bookingDateStr: '2026-12-20',
        startTime: '14:00',
        sameDayAllowed: true,
        sameDayCutoff: '11:30',
        now: noonIst,
      }),
    /cutoff/i
  );

  // Valid future slot same day passes
  assert.doesNotThrow(() =>
    validateSameDayRules({
      bookingDateStr: '2026-12-20',
      startTime: '14:00',
      sameDayAllowed: true,
      sameDayCutoff: '17:00',
      now: noonIst,
    })
  );
});

test('Operations engine: late-exit grace period and overtime fee', () => {
  // 18:10 vs 18:00 end with 15m grace => ₹0
  const withinGrace = calculateLateExitFee({
    scheduledEndTime: '18:00',
    actualExitTimeMinutes: 18 * 60 + 10,
    graceMinutes: 15,
    overtimeRatePerHour: 150,
  });
  assert.equal(withinGrace.lateFeeAmount, 0);
  assert.equal(withinGrace.chargeableMinutes, 0);

  // 18:20 vs 18:00 end with 15m grace => 1 billed hour * ₹150
  const overdue = calculateLateExitFee({
    scheduledEndTime: '18:00',
    actualExitTimeMinutes: 18 * 60 + 20,
    graceMinutes: 15,
    overtimeRatePerHour: 150,
  });
  assert.equal(overdue.overtimeMinutes, 20);
  assert.equal(overdue.lateFeeAmount, 150);
});

test('Operations engine: refund eligibility calculator labels demo refunds', () => {
  const providerCancel = calculateRefund({
    amountPaid: 500,
    hoursUntilStart: 2,
    fullRefundHoursBefore: 24,
    partialRefundPercent: 50,
    cancelledByProvider: true,
    isDemoPayment: true,
  });
  assert.equal(providerCancel.refundPercent, 100);
  assert.equal(providerCancel.refundAmount, 500);
  assert.match(providerCancel.note, /simulated demo/i);

  const earlyCancel = calculateRefund({
    amountPaid: 500,
    hoursUntilStart: 30,
    fullRefundHoursBefore: 24,
    partialRefundPercent: 50,
    isDemoPayment: true,
  });
  assert.equal(earlyCancel.refundPercent, 100);

  const lateCancel = calculateRefund({
    amountPaid: 500,
    hoursUntilStart: 6,
    fullRefundHoursBefore: 24,
    partialRefundPercent: 50,
    isDemoPayment: true,
  });
  assert.equal(lateCancel.refundPercent, 50);
  assert.equal(lateCancel.refundAmount, 250);
});

test('Operations engine: booking state machine and QR code verification', () => {
  assert.doesNotThrow(() => validateBookingTransition('CONFIRMED', 'CHECKED_IN'));
  assert.doesNotThrow(() => validateBookingTransition('CHECKED_IN', 'COMPLETED'));
  assert.throws(() => validateBookingTransition('CANCELLED', 'CHECKED_IN'));
  assert.throws(() => validateBookingTransition('COMPLETED', 'CONFIRMED'));
  assert.throws(() => validateBookingTransition('REFUNDED', 'COMPLETED'));

  assert.equal(verifyAccessCodeFormat('WV-CHK-A104', 'wv-chk-a104'), true);
  assert.equal(verifyAccessCodeFormat('WV-CHK-A104', 'WV-CHK-WRONG'), false);
});

test('Regional validators: +91 mobile regex and public search params', () => {
  assert.equal(INDIAN_MOBILE_REGEX.test('+919820011223'), true);
  assert.equal(INDIAN_MOBILE_REGEX.test('+915820011223'), false);
  assert.equal(INDIAN_MOBILE_REGEX.test('9820011223'), false);

  assert.equal(validatePublicSearchParams({ city: 'Mumbai', startTime: '09:00', endTime: '17:00' }).ok, true);
  assert.equal(validatePublicSearchParams({ city: 'Delhi' }).ok, false);
  assert.equal(validatePublicSearchParams({ city: 'Pune', startTime: '17:00', endTime: '09:00' }).ok, false);
  assert.equal(validatePublicSearchParams({ date: '2020-01-01' }).ok, false);
});
