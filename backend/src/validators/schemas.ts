import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Full name is required'),
  phone: z.string().optional().nullable(),
  countryCode: z.string().optional().default('+91'),
  role: z.enum(['CANDIDATE', 'COMPANY', 'PROVIDER']).default('CANDIDATE'),
  companyName: z.string().optional(),
  industry: z.string().optional(),
  location: z.string().optional(),
  termsAccepted: z.boolean().optional().default(true),
  privacyAccepted: z.boolean().optional().default(true),
  marketingOptIn: z.boolean().optional().default(false),
  interests: z.array(z.string()).optional().default([]),
});

export const loginSchema = z
  .object({
    email: z.string().optional(),
    identifier: z.string().optional(),
    password: z.string().min(1, 'Password is required'),
    rememberDevice: z.boolean().optional().default(false),
  })
  .refine((d) => Boolean((d.identifier || d.email || '').trim()), {
    message: 'Email address or mobile number is required',
  });

export const candidateProfileSchema = z.object({
  headline: z.string().min(3, 'Headline is required'),
  bio: z.string().min(10, 'Bio must be at least 10 characters'),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  expectedSalaryMin: z.coerce.number().int().positive().optional().nullable(),
  expectedSalaryMax: z.coerce.number().int().positive().optional().nullable(),
  salaryCurrency: z.string().default('INR'),
  preferredLocation: z.string().min(2, 'Preferred location is required'),
  remotePreference: z.enum(['REMOTE', 'HYBRID', 'ONSITE']).default('HYBRID'),
  availability: z.string().default('IMMEDIATE'),
  preferredRoles: z.array(z.string()).optional().default([]),
  certifications: z.array(z.string()).optional().default([]),
  coverImageUrl: z.string().url().optional().or(z.literal('')).nullable(),
  resumeUrl: z.string().url().optional().or(z.literal('')).nullable(),
  portfolioUrl: z.string().url().optional().or(z.literal('')).nullable(),
  githubUrl: z.string().url().optional().or(z.literal('')).nullable(),
  linkedinUrl: z.string().url().optional().or(z.literal('')).nullable(),
  education: z.array(z.any()).default([]),
  experience: z.array(z.any()).default([]),
  projects: z.array(z.any()).default([]),
  visibility: z.enum(['PUBLIC', 'COMPANIES_ONLY', 'PRIVATE']).default('PUBLIC'),
  openToWork: z.boolean().default(true),
  skills: z.array(z.object({
    name: z.string().min(1),
    level: z.enum(['Beginner', 'Intermediate', 'Expert']).default('Intermediate'),
  })).optional(),
});

export const companySchema = z.object({
  name: z.string().min(2, 'Company name is required'),
  industry: z.string().min(2, 'Industry is required'),
  size: z.string().default('11-50'),
  website: z.string().url().optional().or(z.literal('')).nullable(),
  description: z.string().min(10, 'Description is required'),
  location: z.string().min(2, 'Location is required'),
});

export const jobRoleSchema = z.object({
  title: z.string().min(2, 'Role title is required'),
  department: z.string().default('Engineering'),
  description: z.string().min(10, 'Description is required'),
  location: z.string().min(2, 'Location is required'),
  workMode: z.enum(['REMOTE', 'HYBRID', 'ONSITE']).default('HYBRID'),
  salaryMin: z.coerce.number().int().positive().optional().nullable(),
  salaryMax: z.coerce.number().int().positive().optional().nullable(),
  requiredSkills: z.array(z.string()).default([]),
});

export const createInvitationSchema = z.object({
  candidateId: z.string().uuid('Invalid candidate ID'),
  jobRoleId: z.string().uuid().optional().nullable(),
  workspaceId: z.string().uuid().optional().nullable(),
  roleTitle: z.string().min(2, 'Role title is required'),
  jobDescription: z.string().optional().nullable(),
  employmentType: z.string().default('FULL_TIME'),
  salaryRange: z.string().min(2, 'Salary range is required'),
  message: z.string().min(10, 'Invitation message is required'),
  interviewType: z.enum(['VIDEO', 'ONSITE', 'PHONE']).default('VIDEO'),
  scheduledAt: z.string().optional().nullable(),
  meetingLink: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
});

export const updateInvitationStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'RESCHEDULE_REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED']),
  scheduledAt: z.string().optional().nullable(),
  rescheduleRequestedAt: z.string().optional().nullable(),
  candidateNotes: z.string().optional().nullable(),
  internalNotes: z.string().optional().nullable(),
  meetingLink: z.string().optional().nullable(),
});

export const workspaceSchema = z.object({
  name: z.string().min(2, 'Workspace name is required'),
  description: z.string().min(10, 'Description is required'),
  address: z.string().min(4, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  country: z.string().default('USA'),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  photos: z.array(z.string()).default([]),
  facilities: z.array(z.string()).default([]),
  companyId: z.string().uuid().optional().nullable(),
});

export const listingSchema = z.object({
  workspaceId: z.string().uuid('Workspace ID is required'),
  title: z.string().min(2, 'Listing title is required'),
  type: z.enum(['HOT_DESK', 'DEDICATED_DESK', 'PRIVATE_OFFICE', 'MEETING_ROOM', 'COWORKING_SPACE']),
  description: z.string().min(5, 'Description is required'),
  capacity: z.coerce.number().int().min(1).default(1),
  pricePerHour: z.coerce.number().positive(),
  pricePerDay: z.coerce.number().positive(),
});

export const availabilitySchema = z.object({
  date: z.string().min(10), // YYYY-MM-DD
  startTime: z.string().default('09:00'),
  endTime: z.string().default('18:00'),
  availableSlots: z.coerce.number().int().min(1).default(1),
  isBlocked: z.boolean().default(false),
});

export const createBookingSchema = z.object({
  listingId: z.string().uuid('Listing ID is required'),
  bookingDate: z.string().min(10, 'Booking date is required'),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
  seats: z.coerce.number().int().min(1).default(1),
  notes: z.string().optional().nullable(),
  couponCode: z.string().max(32).optional().nullable(),
  useCompanyCredits: z.boolean().optional().default(false),
  deskId: z.string().uuid().optional().nullable(),
});

export const reviewSchema = z.object({
  workspaceId: z.string().uuid('Workspace ID is required'),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5, 'Review comment is required'),
});

export const shortlistSchema = z.object({
  candidateId: z.string().uuid('Invalid candidate ID'),
  notes: z.string().max(500).optional().nullable(),
});

export const pipelineStageSchema = z.object({
  stage: z.enum([
    'DISCOVERED',
    'SHORTLISTED',
    'INVITED',
    'ACCEPTED',
    'INTERVIEW_SCHEDULED',
    'INTERVIEW_COMPLETED',
    'SELECTED',
    'REJECTED',
  ]),
  notes: z.string().max(1000).optional().nullable(),
});

export const blockCompanySchema = z.object({
  companyId: z.string().uuid('Invalid company ID'),
  reason: z.string().max(300).optional().nullable(),
});

export const requestResetSchema = z.object({
  email: z.string().email('Valid email is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

export const preferencesSchema = z.object({
  notifyEmail: z.boolean().optional(),
  notifyInApp: z.boolean().optional(),
  fullName: z.string().min(2).optional(),
});

export const reviewResponseSchema = z.object({
  providerResponse: z.string().min(2, 'Response is required').max(1000),
});

export const reportSchema = z.object({
  targetType: z.enum(['REVIEW', 'WORKSPACE', 'USER', 'INVITATION']),
  targetId: z.string().min(1),
  reason: z.string().min(5, 'Please describe the reason for this report').max(1000),
});

export const platformSettingSchema = z.object({
  bookingFeePercent: z.coerce.number().min(0).max(50),
  taxPercent: z.coerce.number().min(0).max(30),
  supportEmail: z.string().email(),
});

export const messageSchema = z.object({
  body: z.string().min(1, 'Message cannot be empty').max(2000),
});

export const checkInSchema = z.object({
  checkInCode: z.string().min(4, 'Check-in code is required'),
});
