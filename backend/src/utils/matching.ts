export function computeProfileCompletion(input: {
  headline?: string | null;
  bio?: string | null;
  yearsExperience?: number;
  expectedSalaryMin?: number | null;
  preferredLocation?: string | null;
  resumeUrl?: string | null;
  portfolioUrl?: string | null;
  linkedinUrl?: string | null;
  skillsCount?: number;
  educationCount?: number;
  experienceCount?: number;
  projectsCount?: number;
}): number {
  let score = 15; // base account
  if (input.headline && input.headline.length >= 5) score += 10;
  if (input.bio && input.bio.length >= 20) score += 10;
  if ((input.yearsExperience ?? 0) > 0) score += 5;
  if (input.expectedSalaryMin) score += 10;
  if (input.preferredLocation) score += 5;
  if ((input.skillsCount ?? 0) >= 3) score += 15;
  else if ((input.skillsCount ?? 0) > 0) score += 8;
  if (input.resumeUrl || input.portfolioUrl || input.linkedinUrl) score += 10;
  if ((input.educationCount ?? 0) > 0) score += 7;
  if ((input.experienceCount ?? 0) > 0) score += 8;
  if ((input.projectsCount ?? 0) > 0) score += 5;
  return Math.min(100, score);
}

export function computeCandidateMatch(
  candidate: {
    yearsExperience: number;
    preferredLocation: string;
    remotePreference: string;
    expectedSalaryMax?: number | null;
    profileCompletion?: number;
    skills: { skill: { name: string } }[];
  },
  criteria: {
    skill?: string;
    location?: string;
    remotePreference?: string;
    minExp?: number;
    maxSalary?: number;
  }
): { matchScore: number; matchReasons: string[] } {
  let score = 50;
  const reasons: string[] = [];

  if (criteria.skill) {
    const q = criteria.skill.toLowerCase();
    const matched = candidate.skills.filter((s) => s.skill.name.toLowerCase().includes(q));
    if (matched.length > 0) {
      score += 25;
      reasons.push(`Skill match: ${matched.map((m) => m.skill.name).join(', ')}`);
    }
  }

  if (criteria.location && candidate.preferredLocation.toLowerCase().includes(criteria.location.toLowerCase())) {
    score += 10;
    reasons.push(`Location match: ${candidate.preferredLocation}`);
  }

  if (criteria.remotePreference && criteria.remotePreference !== 'ALL' && candidate.remotePreference === criteria.remotePreference) {
    score += 10;
    reasons.push(`Work mode: ${candidate.remotePreference}`);
  }

  if (criteria.minExp && candidate.yearsExperience >= criteria.minExp) {
    score += 5;
    reasons.push(`${candidate.yearsExperience}+ yrs experience`);
  }

  if (criteria.maxSalary && candidate.expectedSalaryMax && candidate.expectedSalaryMax <= criteria.maxSalary) {
    score += 5;
    reasons.push('Within salary budget');
  }

  if ((candidate.profileCompletion ?? 0) >= 80) {
    score += 5;
    reasons.push('Complete profile');
  }

  return {
    matchScore: Math.min(100, score),
    matchReasons: reasons,
  };
}

export function canViewCandidateProfile(params: {
  visibility: 'PUBLIC' | 'COMPANIES_ONLY' | 'PRIVATE';
  isOwner: boolean;
  isAdmin: boolean;
  isVerifiedCompanyMember: boolean;
  isBlocked: boolean;
}): { allowed: boolean; reason?: string } {
  if (params.isOwner || params.isAdmin) {
    return { allowed: true };
  }
  if (params.isBlocked) {
    return { allowed: false, reason: 'This candidate is not accepting views from your company' };
  }
  if (params.visibility === 'PRIVATE') {
    return { allowed: false, reason: 'This candidate profile is private' };
  }
  if (params.visibility === 'COMPANIES_ONLY' && !params.isVerifiedCompanyMember) {
    return {
      allowed: false,
      reason: 'Only verified company accounts can view this candidate profile',
    };
  }
  return { allowed: true };
}

const VALID_INVITATION_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['ACCEPTED', 'REJECTED', 'RESCHEDULE_REQUESTED', 'CANCELLED'],
  ACCEPTED: ['SCHEDULED', 'CANCELLED'],
  RESCHEDULE_REQUESTED: ['SCHEDULED', 'CANCELLED'],
  SCHEDULED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function validateInvitationTransition(params: {
  currentStatus: string;
  nextStatus: string;
  actorRole: 'CANDIDATE' | 'COMPANY' | 'ADMIN';
  hasRecruiterFields?: boolean;
  hasCandidateFields?: boolean;
}): void {
  const allowedNext = VALID_INVITATION_TRANSITIONS[params.currentStatus] || [];
  if (!allowedNext.includes(params.nextStatus)) {
    throw Object.assign(
      new Error(`Invalid status transition from ${params.currentStatus} to ${params.nextStatus}`),
      { status: 400 }
    );
  }

  if (params.actorRole === 'CANDIDATE') {
    if (!['ACCEPTED', 'REJECTED', 'RESCHEDULE_REQUESTED'].includes(params.nextStatus)) {
      throw Object.assign(
        new Error('Candidates can only accept, reject, or request reschedule'),
        { status: 403 }
      );
    }
    if (params.hasRecruiterFields) {
      throw Object.assign(
        new Error('Candidates cannot modify recruiter-only fields or internal notes'),
        { status: 403 }
      );
    }
  }

  if (params.actorRole === 'COMPANY') {
    if (!['SCHEDULED', 'COMPLETED', 'CANCELLED'].includes(params.nextStatus)) {
      throw Object.assign(
        new Error('Companies can only schedule, complete, or cancel invitations'),
        { status: 403 }
      );
    }
    if (params.hasCandidateFields) {
      throw Object.assign(
        new Error('Companies cannot modify candidate notes or reschedule requests'),
        { status: 403 }
      );
    }
  }
}
