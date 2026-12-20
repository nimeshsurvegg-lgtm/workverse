export type UserRole = 'CANDIDATE' | 'COMPANY' | 'PROVIDER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserRole;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
  candidateProfile?: CandidateProfile | null;
  companyMemberships?: { company: Company; title: string; isOwner: boolean }[];
}

export interface Skill {
  id: string;
  name: string;
  category: string;
}

export interface CandidateProfile {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  yearsExperience: number;
  expectedSalaryMin?: number | null;
  expectedSalaryMax?: number | null;
  salaryCurrency: string;
  preferredLocation: string;
  remotePreference: 'REMOTE' | 'HYBRID' | 'ONSITE';
  availability: string;
  preferredRoles?: string[];
  certifications?: string[];
  profileCompletion?: number;
  matchScore?: number;
  matchReasons?: string[];
  resumeUrl?: string | null;
  portfolioUrl?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  education: { degree: string; institution: string; year: string }[];
  experience: { title: string; company: string; duration: string; summary: string }[];
  projects: { name: string; description: string; url?: string; tech?: string }[];
  visibility: 'PUBLIC' | 'COMPANIES_ONLY' | 'PRIVATE';
  openToWork: boolean;
  user: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
    isVerified: boolean;
  };
  skills: { skill: Skill; level: string }[];
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  industry: string;
  size: string;
  website?: string | null;
  logoUrl?: string | null;
  description: string;
  location: string;
  isVerified: boolean;
  jobRoles?: JobRole[];
  workspaces?: { id: string; name: string; city: string; isVerified: boolean }[];
}

export interface JobRole {
  id: string;
  companyId: string;
  title: string;
  department: string;
  description: string;
  location: string;
  workMode: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  requiredSkills: string[];
  isActive: boolean;
}

export interface InterviewInvitation {
  id: string;
  companyId: string;
  candidateId: string;
  roleTitle: string;
  salaryRange: string;
  message: string;
  interviewType: 'VIDEO' | 'ONSITE' | 'PHONE';
  scheduledAt?: string | null;
  meetingLink?: string | null;
  location?: string | null;
  internalNotes?: string | null;
  rescheduleRequestedAt?: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'RESCHEDULE_REQUESTED' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  candidateNotes?: string | null;
  createdAt: string;
  company?: { id: string; name: string; location: string; industry?: string; isVerified?: boolean };
  workspace?: { id: string; name: string; address: string; city: string } | null;
  candidate?: CandidateProfile;
}

export interface WorkspaceListing {
  id: string;
  workspaceId: string;
  title: string;
  type: 'HOT_DESK' | 'DEDICATED_DESK' | 'PRIVATE_OFFICE' | 'MEETING_ROOM' | 'COWORKING_SPACE';
  description: string;
  capacity: number;
  pricePerHour: number;
  pricePerDay: number;
  currency: string;
  isActive: boolean;
}

export interface Review {
  id: string;
  workspaceId: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { id: string; fullName: string; avatarUrl?: string | null };
}

export interface DeskItem {
  id: string;
  workspaceId: string;
  code: string;
  zone: string;
  seatType: string;
  pricePerDay: number;
  status: 'AVAILABLE' | 'BOOKED' | 'OCCUPIED' | 'RESERVED' | 'UNAVAILABLE';
  amenities: string[];
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  venue: string;
  eventDate: string;
  capacity: number;
  isRegistered?: boolean;
  registeredCount?: number;
  company?: { id: string; name: string; isVerified?: boolean } | null;
  workspace?: { id: string; name: string; address: string; city: string } | null;
}

export interface Workspace {
  id: string;
  ownerId: string;
  companyId?: string | null;
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  photos: string[];
  facilities: string[];
  isVerified: boolean;
  isActive: boolean;
  avgRating?: number;
  reviewCount?: number;
  minPricePerDay?: number;
  owner?: { id: string; fullName: string };
  company?: { id: string; name: string; isVerified: boolean; website?: string | null } | null;
  listings: WorkspaceListing[];
  desks?: DeskItem[];
  reviews?: Review[];
}

export interface Booking {
  id: string;
  userId: string;
  listingId: string;
  deskId?: string | null;
  deskLabel?: string | null;
  bookingRef?: string | null;
  checkInCode?: string | null;
  bookingDate: string;
  startTime: string;
  endTime: string;
  seats: number;
  totalPrice: number;
  currency: string;
  status:
    | 'DRAFT'
    | 'HELD'
    | 'PENDING'
    | 'CONFIRMED'
    | 'CHECKED_IN'
    | 'CHECKED_OUT'
    | 'COMPLETED'
    | 'CANCELLATION_REQUESTED'
    | 'CANCELLED'
    | 'NO_SHOW'
    | 'DISPUTED'
    | 'REFUNDED';
  notes?: string | null;
  listing: WorkspaceListing & {
    workspace: { id: string; name: string; address: string; city: string; photos: string[] };
  };
  payment?: { id: string; status: string; providerRef?: string | null } | null;
  user?: { id: string; fullName: string; email: string };
}

export interface NotificationItem {
  id: string;
  type: 'INVITATION' | 'BOOKING' | 'VERIFICATION' | 'REVIEW' | 'SYSTEM';
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}
