import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, DeskStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Resetting demo data to controlled 2-provider dataset (Mumbai & Pune)...');

  // Safe local dev cleanup in dependency order
  await prisma.evidenceFile.deleteMany();
  await prisma.dispute.deleteMany();
  await prisma.accessEvent.deleteMany();
  await prisma.bookingStatusHistory.deleteMany();
  await prisma.bookingHold.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.review.deleteMany();
  await prisma.eventRegistration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.message.deleteMany();
  await prisma.interviewInvitation.deleteMany();
  await prisma.hiringPipeline.deleteMany();
  await prisma.shortlistedCandidate.deleteMany();
  await prisma.blockedCompany.deleteMany();
  await prisma.providerUserBlock.deleteMany();
  await prisma.savedWorkspace.deleteMany();
  await prisma.deskAvailability.deleteMany();
  await prisma.desk.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.workspaceListing.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.jobRole.deleteMany();
  await prisma.companyMember.deleteMany();
  await prisma.company.deleteMany();
  await prisma.candidateSkill.deleteMany();
  await prisma.candidateProfile.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.adminAction.deleteMany();
  await prisma.report.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Password123!', 12);

  await prisma.platformSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default', bookingFeePercent: 5, taxPercent: 0, supportEmail: 'support@workverse.io' },
  });
  await prisma.coupon.upsert({
    where: { code: 'WORKVERSE10' },
    update: { usedCount: 0, isActive: true },
    create: { code: 'WORKVERSE10', discountPercent: 10, maxUses: 500, isActive: true },
  });

  // 1 Admin
  await prisma.user.create({
    data: { email: 'admin@workverse.io', passwordHash, fullName: 'Elena Vance [DEMO]', role: 'ADMIN', isVerified: true },
  });

  // 1 Company & 1 Recruiter (Mumbai)
  const recruiter = await prisma.user.create({
    data: { email: 'recruiter@banyantech.io', passwordHash, fullName: 'Siddharth Rao', role: 'COMPANY', isVerified: true },
  });
  const company = await prisma.company.create({
    data: {
      name: 'Banyan Technologies',
      slug: 'banyan-technologies',
      industry: 'SaaS & Cloud Engineering',
      size: '51-200',
      website: 'https://banyantech.example.in',
      description: 'Demo employer hiring engineers in Mumbai and managing hiring events.',
      location: 'Mumbai',
      workspaceCredits: 15000,
      isVerified: true,
    },
  });
  await prisma.companyMember.create({
    data: { companyId: company.id, userId: recruiter.id, title: 'Talent Lead', isOwner: true },
  });

  // 2 Workspace Providers (Mumbai & Pune)
  const providerA = await prisma.user.create({
    data: { email: 'host@kintsugilab.io', passwordHash, fullName: 'Ananya Kulkarni', role: 'PROVIDER', isVerified: true },
  });
  const providerB = await prisma.user.create({
    data: { email: 'host@workbenchpune.io', passwordHash, fullName: 'Meera Nair', role: 'PROVIDER', isVerified: true },
  });

  // 2 Candidates
  const candAUser = await prisma.user.create({
    data: { email: 'alex@workverse.io', passwordHash, fullName: 'Aarav Sharma', role: 'CANDIDATE', isVerified: true },
  });
  const candA = await prisma.candidateProfile.create({
    data: {
      userId: candAUser.id,
      headline: 'Frontend Developer (React, TypeScript)',
      bio: 'Mumbai-based frontend engineer with 3 years building responsive SaaS apps.',
      yearsExperience: 3,
      expectedSalaryMin: 900000,
      expectedSalaryMax: 1300000,
      salaryCurrency: 'INR',
      preferredLocation: 'Mumbai',
      remotePreference: 'HYBRID',
      availability: 'IMMEDIATE',
      profileCompletion: 92,
      portfolioUrl: 'https://github.com',
      visibility: 'PUBLIC',
      openToWork: true,
      education: [{ degree: 'B.E. Computer Engineering', institution: 'University of Mumbai', year: '2022' }],
      experience: [{ title: 'Frontend Developer', company: 'Demo Studio Pvt Ltd', duration: '2022–Present', summary: 'Built React + TypeScript product interfaces.' }],
      projects: [{ name: 'DeskTracker UI', description: 'Floor map & booking UI', url: 'https://github.com', tech: 'React, TypeScript' }],
    },
  });

  const candBUser = await prisma.user.create({
    data: { email: 'priya.demo@workverse.io', passwordHash, fullName: 'Priya Iyer', role: 'CANDIDATE', isVerified: true },
  });
  const candB = await prisma.candidateProfile.create({
    data: {
      userId: candBUser.id,
      headline: 'Backend Developer (Node.js, PostgreSQL)',
      bio: 'Pune-based backend developer specialising in transactional APIs and Prisma.',
      yearsExperience: 4,
      expectedSalaryMin: 1200000,
      expectedSalaryMax: 1600000,
      salaryCurrency: 'INR',
      preferredLocation: 'Pune',
      remotePreference: 'HYBRID',
      availability: 'IMMEDIATE',
      profileCompletion: 90,
      portfolioUrl: 'https://github.com',
      visibility: 'COMPANIES_ONLY',
      openToWork: true,
      education: [{ degree: 'B.Tech IT', institution: 'COEP Pune', year: '2021' }],
      experience: [{ title: 'Backend Developer', company: 'CloudStack Demo Pvt Ltd', duration: '2021–Present', summary: 'Designed PostgreSQL booking systems.' }],
      projects: [{ name: 'QueueEngine', description: 'Safe transactional job runner', url: 'https://github.com', tech: 'Node.js, Postgres' }],
    },
  });

  for (const name of ['React', 'TypeScript', 'Node.js', 'PostgreSQL']) {
    const skill = await prisma.skill.upsert({ where: { name }, update: {}, create: { name } });
    await prisma.candidateSkill.create({
      data: {
        candidateId: ['React', 'TypeScript'].includes(name) ? candA.id : candB.id,
        skillId: skill.id,
        level: 'Expert',
        isVerified: true,
      },
    });
  }

  // Workspace A — Mumbai (Kintsugi Design Lab, 8 desks)
  const wsA = await prisma.workspace.create({
    data: {
      ownerId: providerA.id,
      name: 'Kintsugi Design Lab',
      buildingName: 'Kintsugi House',
      description: 'Creative sunlit studio in Bandra West with a quiet focus zone, meeting room, and espresso bar.',
      address: 'Chapel Road, Bandra West',
      city: 'Mumbai',
      country: 'India',
      latitude: 19.0596,
      longitude: 72.8295,
      photos: ['https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80'],
      facilities: ['WiFi', 'Quiet', '4K Monitors', 'Filter Coffee', 'Power Backup'],
      openingHours: '08:00 - 20:00',
      sameDayAllowed: true,
      sameDayCutoff: '17:00',
      bufferMinutes: 15,
      graceMinutes: 10,
      overtimeRatePerHour: 150,
      fullRefundHoursBefore: 24,
      partialRefundPercent: 50,
      officeContact: '+91 98200 11223',
      entryInstructions: 'Show your QR Desk Pass at Reception (3rd Floor West Wing) along with a valid photo ID.',
      policyVersion: 'v1.0',
      isVerified: true,
    },
  });

  const floorA = await prisma.floor.create({
    data: {
      workspaceId: wsA.id,
      number: 3,
      name: '3rd Floor — West Wing',
      layoutJson: {
        landmarks: ['Entrance', 'Reception', 'Meeting Room', 'Pantry', 'Washrooms', 'Emergency Exit'],
        zones: ['Quiet Focus Zone', 'Window Bay'],
      },
    },
  });

  const listingA = await prisma.workspaceListing.create({
    data: {
      workspaceId: wsA.id,
      title: 'Day Pass Studio Desk',
      type: 'HOT_DESK',
      description: 'Ergonomic desk with USB-C power, gigabit Wi-Fi, and quiet acoustics.',
      capacity: 8,
      pricePerHour: 60,
      pricePerDay: 290,
      currency: 'INR',
    },
  });

  const deskSpecsA: { code: string; zone: string; status: DeskStatus; monitor: boolean; x: number; y: number; seatType: string }[] = [
    { code: 'D-01', zone: 'Quiet Focus Zone', status: 'AVAILABLE', monitor: true, x: 0, y: 0, seatType: 'Monitor Desk' },
    { code: 'D-02', zone: 'Quiet Focus Zone', status: 'AVAILABLE', monitor: true, x: 1, y: 0, seatType: 'Monitor Desk' },
    { code: 'D-03', zone: 'Quiet Focus Zone', status: 'AVAILABLE', monitor: false, x: 2, y: 0, seatType: 'Hot Desk' },
    { code: 'D-04', zone: 'Window Bay', status: 'AVAILABLE', monitor: true, x: 0, y: 1, seatType: 'Window Desk' },
    { code: 'D-05', zone: 'Window Bay', status: 'AVAILABLE', monitor: false, x: 1, y: 1, seatType: 'Hot Desk' },
    { code: 'D-06', zone: 'Window Bay', status: 'AVAILABLE', monitor: true, x: 2, y: 1, seatType: 'Window Desk' },
    { code: 'D-07', zone: 'Quiet Focus Zone', status: 'RESERVED', monitor: true, x: 3, y: 0, seatType: 'Dedicated Desk' },
    { code: 'D-08', zone: 'Window Bay', status: 'MAINTENANCE', monitor: false, x: 3, y: 1, seatType: 'Hot Desk' },
  ];

  const desksA = [];
  for (const d of deskSpecsA) {
    desksA.push(
      await prisma.desk.create({
        data: {
          workspaceId: wsA.id,
          floorId: floorA.id,
          code: d.code,
          zone: d.zone,
          seatType: d.seatType,
          pricePerDay: 290,
          status: d.status,
          hasMonitor: d.monitor,
          hasPower: true,
          accessible: d.code !== 'D-08',
          restrictions: d.status === 'MAINTENANCE' ? 'Chair & socket repair in progress' : null,
          posX: d.x,
          posY: d.y,
          amenities: d.monitor ? ['4K Monitor', 'Power', 'WiFi'] : ['Power', 'WiFi'],
        },
      })
    );
  }

  // Workspace B — Pune (Workbench Pune, 6 desks)
  const wsB = await prisma.workspace.create({
    data: {
      ownerId: providerB.id,
      name: 'Workbench Pune',
      buildingName: 'Baner Crest',
      description: 'Calm coworking floor in Baner designed for developers, analysts, and interview prep.',
      address: 'Pancard Club Road, Baner',
      city: 'Pune',
      country: 'India',
      latitude: 18.5590,
      longitude: 73.7868,
      photos: ['https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80'],
      facilities: ['WiFi', 'Quiet', 'Parking', 'Tea & Coffee', 'Power Backup'],
      openingHours: '08:00 - 20:00',
      sameDayAllowed: true,
      sameDayCutoff: '16:30',
      bufferMinutes: 15,
      graceMinutes: 10,
      overtimeRatePerHour: 120,
      fullRefundHoursBefore: 24,
      partialRefundPercent: 50,
      officeContact: '+91 98220 44556',
      entryInstructions: 'Check in at the 2nd Floor Reception Desk with your WORKVERSE QR pass.',
      policyVersion: 'v1.0',
      isVerified: true,
    },
  });

  const floorB = await prisma.floor.create({
    data: {
      workspaceId: wsB.id,
      number: 2,
      name: '2nd Floor — Focus Studio',
      layoutJson: {
        landmarks: ['Entrance', 'Reception', 'Meeting Room', 'Pantry', 'Washrooms', 'Emergency Exit'],
        zones: ['Collaborative Bay', 'Quiet Corner'],
      },
    },
  });

  const listingB = await prisma.workspaceListing.create({
    data: {
      workspaceId: wsB.id,
      title: 'Baner Focus Desk',
      type: 'HOT_DESK',
      description: 'Quiet desk with reliable power backup and tea bar access.',
      capacity: 6,
      pricePerHour: 55,
      pricePerDay: 275,
      currency: 'INR',
    },
  });

  const desksB = [];
  for (let i = 1; i <= 6; i++) {
    desksB.push(
      await prisma.desk.create({
        data: {
          workspaceId: wsB.id,
          floorId: floorB.id,
          code: `P-0${i}`,
          zone: i <= 3 ? 'Quiet Corner' : 'Collaborative Bay',
          seatType: i % 2 === 0 ? 'Monitor Desk' : 'Hot Desk',
          pricePerDay: 275,
          status: i === 6 ? 'BLOCKED' : 'AVAILABLE',
          hasMonitor: i % 2 === 0,
          hasPower: true,
          accessible: true,
          posX: (i - 1) % 3,
          posY: Math.floor((i - 1) / 3),
          amenities: i % 2 === 0 ? ['Monitor', 'Power', 'WiFi'] : ['Power', 'WiFi'],
        },
      })
    );
  }

  // Bookings (2 interconnected demo bookings for tomorrow IST)
  const tomorrow = new Date(Date.now() + 86400000);
  const bookingA = await prisma.booking.create({
    data: {
      userId: candAUser.id,
      listingId: listingA.id,
      deskId: desksA[3].id, // D-04
      deskLabel: 'D-04',
      buildingName: wsA.buildingName,
      floorName: floorA.name,
      zoneName: desksA[3].zone,
      bookingRef: 'WV-MUM-A104',
      checkInCode: 'WV-CHK-A104',
      bookingDate: tomorrow,
      startTime: '10:00',
      endTime: '18:00',
      seats: 1,
      totalPrice: 290,
      platformFee: 14.5,
      currency: 'INR',
      status: 'CONFIRMED',
      termsVersion: 'v1.0',
      termsAcceptedAt: new Date(),
    },
  });
  await prisma.payment.create({
    data: {
      bookingId: bookingA.id,
      userId: candAUser.id,
      amount: 290,
      currency: 'INR',
      provider: 'DEMO_CARD',
      providerRef: 'WV-DEMO-A104',
      status: 'DEMO',
    },
  });
  await prisma.bookingStatusHistory.create({
    data: { bookingId: bookingA.id, fromStatus: 'DRAFT', toStatus: 'CONFIRMED', actorId: candAUser.id, actorRole: 'CANDIDATE', note: 'Initial demo booking confirmed' },
  });

  const bookingB = await prisma.booking.create({
    data: {
      userId: candBUser.id,
      listingId: listingB.id,
      deskId: desksB[1].id, // P-02
      deskLabel: 'P-02',
      buildingName: wsB.buildingName,
      floorName: floorB.name,
      zoneName: desksB[1].zone,
      bookingRef: 'WV-PUN-B202',
      checkInCode: 'WV-CHK-B202',
      bookingDate: tomorrow,
      startTime: '10:00',
      endTime: '14:00',
      seats: 1,
      totalPrice: 220,
      platformFee: 11,
      currency: 'INR',
      status: 'CONFIRMED',
      termsVersion: 'v1.0',
      termsAcceptedAt: new Date(),
    },
  });
  await prisma.payment.create({
    data: {
      bookingId: bookingB.id,
      userId: candBUser.id,
      amount: 220,
      currency: 'INR',
      provider: 'DEMO_CARD',
      providerRef: 'WV-DEMO-B202',
      status: 'DEMO',
    },
  });
  await prisma.bookingStatusHistory.create({
    data: { bookingId: bookingB.id, fromStatus: 'DRAFT', toStatus: 'CONFIRMED', actorId: candBUser.id, actorRole: 'CANDIDATE', note: 'Initial demo booking confirmed' },
  });

  // 2 Interview Invitations
  const invA = await prisma.interviewInvitation.create({
    data: {
      companyId: company.id,
      senderId: recruiter.id,
      candidateId: candA.id,
      workspaceId: wsA.id,
      roleTitle: 'Frontend Developer',
      salaryRange: '₹9–13 LPA',
      message: 'Banyan Technologies would love to meet you in Bandra West, Mumbai.',
      interviewType: 'ONSITE',
      scheduledAt: new Date(Date.now() + 2 * 86400000),
      location: 'Mumbai',
      status: 'PENDING',
    },
  });
  await prisma.interviewInvitation.create({
    data: {
      companyId: company.id,
      senderId: recruiter.id,
      candidateId: candB.id,
      roleTitle: 'Backend Developer',
      salaryRange: '₹12–16 LPA',
      message: 'We saw your PostgreSQL work and would love to schedule a technical chat.',
      interviewType: 'VIDEO',
      scheduledAt: new Date(Date.now() + 3 * 86400000),
      meetingLink: 'https://meet.google.com/workverse-demo',
      location: 'Pune',
      status: 'ACCEPTED',
    },
  });
  await prisma.hiringPipeline.create({
    data: { companyId: company.id, candidateId: candA.id, stage: 'INVITED', activityLog: [{ stage: 'INVITED', note: 'Invited by Siddharth', at: new Date().toISOString() }] },
  });
  await prisma.hiringPipeline.create({
    data: { companyId: company.id, candidateId: candB.id, stage: 'ACCEPTED', activityLog: [{ stage: 'ACCEPTED', note: 'Candidate accepted invite', at: new Date().toISOString() }] },
  });
  await prisma.message.create({
    data: { invitationId: invA.id, senderId: recruiter.id, body: 'Hi Aarav, feel free to book a quiet desk at Kintsugi Design Lab nearby before our chat!' },
  });

  // 1 Event attached to Kintsugi Design Lab
  await prisma.event.create({
    data: {
      organizerId: recruiter.id,
      companyId: company.id,
      workspaceId: wsA.id,
      title: 'Mumbai Frontend & Design Hiring Mixer',
      description: 'Meet the Banyan Technologies team at Kintsugi Design Lab, Bandra West.',
      category: 'Hiring Drive',
      city: 'Mumbai',
      venue: 'Kintsugi Design Lab, Bandra West',
      eventDate: new Date(Date.now() + 5 * 86400000),
      capacity: 25,
    },
  });

  // 2 Reviews
  await prisma.review.create({
    data: { workspaceId: wsA.id, userId: candAUser.id, rating: 5, comment: 'Spotless Bandra studio with crisp 4K monitors and peaceful acoustics.' },
  });
  await prisma.review.create({
    data: { workspaceId: wsB.id, userId: candBUser.id, rating: 5, comment: 'Reliable Baner Wi-Fi, great tea, and seamless QR check-in.' },
  });

  // Notifications
  await prisma.notification.create({
    data: { userId: candAUser.id, type: 'INVITATION', title: 'New Interview Offer', message: 'Banyan Technologies invited you to interview for Frontend Developer (₹9–13 LPA).', link: '/dashboard' },
  });
  await prisma.notification.create({
    data: { userId: candAUser.id, type: 'BOOKING', title: 'Desk Pass Confirmed', message: 'Kintsugi Design Lab · 3rd Floor · D-04 confirmed for tomorrow (10:00–18:00).', link: '/dashboard' },
  });

  console.log('Clean 2-provider demo dataset ready!');
  console.log('Candidate A (Mumbai): alex@workverse.io / Password123!');
  console.log('Candidate B (Pune):   priya.demo@workverse.io / Password123!');
  console.log('Provider A (Mumbai):  host@kintsugilab.io / Password123!');
  console.log('Provider B (Pune):    host@workbenchpune.io / Password123!');
  console.log('Company/Recruiter:    recruiter@banyantech.io / Password123!');
  console.log('Admin:                admin@workverse.io / Password123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
