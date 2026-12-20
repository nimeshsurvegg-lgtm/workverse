import 'dotenv/config';
import { PrismaClient, PricingAudience } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedPublicWebsite() {
  console.log('Seeding Module 1 public pricing & content...');

  const planDefs: {
    audienceType: PricingAudience;
    name: string;
    description: string;
    price: number | null;
    billingPeriod: string;
    isAvailable: boolean;
    badgeLabel: string;
    displayOrder: number;
    features: { featureName: string; availabilityStatus: string }[];
  }[] = [
    {
      audienceType: 'CANDIDATE',
      name: 'Free Candidate Account',
      description: 'Everything professionals need to get discovered and book workspaces on demand.',
      price: 0,
      billingPeriod: 'Free',
      isAvailable: true,
      badgeLabel: 'Available',
      displayOrder: 1,
      features: [
        { featureName: 'Professional profile & portfolio links', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Profile visibility & company block controls', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Opportunity & interview invitation management', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Basic career activity dashboard', availabilityStatus: 'AVAILABLE' },
        { featureName: 'DeskShare workspace discovery', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Workspace bookings (charged per selected listing)', availabilityStatus: 'AVAILABLE' },
      ],
    },
    {
      audienceType: 'CANDIDATE',
      name: 'Future Premium Candidate Plan',
      description: 'Optional future upgrade with enhanced insights and career tooling.',
      price: null,
      billingPeriod: 'TBD',
      isAvailable: false,
      badgeLabel: 'Planned',
      displayOrder: 2,
      features: [
        { featureName: 'Advanced profile insights', availabilityStatus: 'PLANNED' },
        { featureName: 'Additional career analytics', availabilityStatus: 'PLANNED' },
        { featureName: 'Enhanced portfolio presentation', availabilityStatus: 'PLANNED' },
        { featureName: 'Additional professional discovery tools', availabilityStatus: 'PLANNED' },
      ],
    },
    {
      audienceType: 'EMPLOYER',
      name: 'Starter',
      description: 'For early teams starting reverse recruitment and interview workflows.',
      price: null,
      billingPeriod: 'TBD',
      isAvailable: true,
      badgeLabel: 'Configurable',
      displayOrder: 1,
      features: [
        { featureName: 'Company profile & verification request', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Basic candidate discovery', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Shortlisting & talent saves', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Interview invitations & scheduling', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Basic hiring dashboard', availabilityStatus: 'AVAILABLE' },
      ],
    },
    {
      audienceType: 'EMPLOYER',
      name: 'Growth',
      description: 'For growing businesses combining hiring pipelines with unused desk listings.',
      price: null,
      billingPeriod: 'TBD',
      isAvailable: false,
      badgeLabel: 'Planned',
      displayOrder: 2,
      features: [
        { featureName: 'Advanced candidate filters', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Expanded recruitment workflows', availabilityStatus: 'PLANNED' },
        { featureName: 'Team collaboration & roles', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Recruitment analytics', availabilityStatus: 'PLANNED' },
        { featureName: 'DeskShare workspace management', availabilityStatus: 'AVAILABLE' },
      ],
    },
    {
      audienceType: 'EMPLOYER',
      name: 'Enterprise',
      description: 'For multi-location organisations with employee workspace benefits.',
      price: null,
      billingPeriod: 'TBD',
      isAvailable: false,
      badgeLabel: 'Planned',
      displayOrder: 3,
      features: [
        { featureName: 'Advanced permission management', availabilityStatus: 'PLANNED' },
        { featureName: 'Multiple company locations', availabilityStatus: 'PLANNED' },
        { featureName: 'Corporate workspace benefits', availabilityStatus: 'PLANNED' },
        { featureName: 'Advanced analytics & reporting', availabilityStatus: 'PLANNED' },
        { featureName: 'Organisation-level controls', availabilityStatus: 'PLANNED' },
      ],
    },
    {
      audienceType: 'PROVIDER',
      name: 'Basic Provider',
      description: 'For independent spaces listing desks, cabins or meeting rooms.',
      price: null,
      billingPeriod: 'TBD',
      isAvailable: true,
      badgeLabel: 'Configurable',
      displayOrder: 1,
      features: [
        { featureName: 'Workspace listing management', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Floor plan & desk inventory management', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Availability & date-block controls', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Booking & check-in/check-out management', availabilityStatus: 'AVAILABLE' },
      ],
    },
    {
      audienceType: 'PROVIDER',
      name: 'Professional Provider',
      description: 'For active coworking operators seeking analytics and promotions.',
      price: null,
      billingPeriod: 'TBD',
      isAvailable: false,
      badgeLabel: 'Planned',
      displayOrder: 2,
      features: [
        { featureName: 'Multiple workspace listings', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Advanced occupancy analytics', availabilityStatus: 'PLANNED' },
        { featureName: 'Customer management & blocking', availabilityStatus: 'AVAILABLE' },
        { featureName: 'Promotions and discounts', availabilityStatus: 'PLANNED' },
        { featureName: 'Advanced operational management', availabilityStatus: 'PLANNED' },
      ],
    },
    {
      audienceType: 'PROVIDER',
      name: 'Business Provider',
      description: 'For multi-location operators partnering with corporate employers.',
      price: null,
      billingPeriod: 'TBD',
      isAvailable: false,
      badgeLabel: 'Planned',
      displayOrder: 3,
      features: [
        { featureName: 'Multi-location support', availabilityStatus: 'PLANNED' },
        { featureName: 'Team permissions', availabilityStatus: 'PLANNED' },
        { featureName: 'Advanced inventory automation', availabilityStatus: 'PLANNED' },
        { featureName: 'Organisation-level reporting', availabilityStatus: 'PLANNED' },
        { featureName: 'Corporate workspace relationships', availabilityStatus: 'PLANNED' },
      ],
    },
  ];

  for (const def of planDefs) {
    const plan = await prisma.pricingPlan.upsert({
      where: {
        audienceType_name: {
          audienceType: def.audienceType,
          name: def.name,
        },
      },
      create: {
        audienceType: def.audienceType,
        name: def.name,
        description: def.description,
        price: def.price,
        billingPeriod: def.billingPeriod,
        currency: 'INR',
        isPublished: true,
        isAvailable: def.isAvailable,
        badgeLabel: def.badgeLabel,
        displayOrder: def.displayOrder,
      },
      update: {
        description: def.description,
        price: def.price,
        billingPeriod: def.billingPeriod,
        isAvailable: def.isAvailable,
        badgeLabel: def.badgeLabel,
        displayOrder: def.displayOrder,
      },
    });

    await prisma.pricingFeature.deleteMany({ where: { planId: plan.id } });
    await prisma.pricingFeature.createMany({
      data: def.features.map((f, idx) => ({
        planId: plan.id,
        featureName: f.featureName,
        availabilityStatus: f.availabilityStatus,
        displayOrder: idx + 1,
      })),
    });
  }

  await prisma.publicContent.upsert({
    where: { pageSlug_sectionKey: { pageSlug: 'about', sectionKey: 'initial_focus' } },
    create: {
      pageSlug: 'about',
      sectionKey: 'initial_focus',
      title: 'STARTING LOCAL. BUILT TO CONNECT.',
      body: 'WORKVERSE is initially focused on Mumbai, Navi Mumbai and Pune. Our first goal is to build a reliable experience for professionals, businesses and workspace providers in these regions.',
      status: 'PUBLISHED',
    },
    update: {
      title: 'STARTING LOCAL. BUILT TO CONNECT.',
      body: 'WORKVERSE is initially focused on Mumbai, Navi Mumbai and Pune. Our first goal is to build a reliable experience for professionals, businesses and workspace providers in these regions.',
    },
  });

  console.log('Module 1 public pricing & content seeded.');
}

if (require.main === module) {
  seedPublicWebsite()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
