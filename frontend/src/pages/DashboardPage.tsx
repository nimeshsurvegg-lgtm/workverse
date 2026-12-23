import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/services/api';
import { Booking, CandidateProfile, Company, InterviewInvitation, Workspace } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { formatCurrency } from '@/utils/format';
import { DeskPassCard } from '@/components/DeskPassCard';
import { InterviewOfferCard } from '@/components/InterviewOfferCard';
import { DeskInventoryGrid } from '@/components/DeskInventoryGrid';

export function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const [stats, setStats] = useState<Record<string, string | number | boolean>>({});
  const [invitations, setInvitations] = useState<InterviewInvitation[]>([]);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [providerBookings, setProviderBookings] = useState<Booking[]>([]);
  const [myWorkspaces, setMyWorkspaces] = useState<Workspace[]>([]);
  const [company, setCompany] = useState<Company | null>(null);
  const [shortlist, setShortlist] = useState<{ id: string; candidateId: string; candidate: CandidateProfile }[]>([]);
  const [pipeline, setPipeline] = useState<{ id: string; candidateId: string; stage: string; candidate: CandidateProfile }[]>([]);
  const [blockedCompanies, setBlockedCompanies] = useState<{ id: string; companyId: string; company: { id: string; name: string; location: string } }[]>([]);
  const [publicCompanies, setPublicCompanies] = useState<{ id: string; name: string; location: string }[]>([]);
  const [nearbyWorkspaces, setNearbyWorkspaces] = useState<Workspace[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [msgTargetId, setMsgTargetId] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<{ id: string; body: string; createdAt: string; sender: { fullName: string; role: string } }[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [checkInInputs, setCheckInInputs] = useState<Record<string, string>>({});
  const [selectedProvDeskId, setSelectedProvDeskId] = useState<string | null>(null);
  const [overdueBookings, setOverdueBookings] = useState<Booking[]>([]);
  const [providerBlocks, setProviderBlocks] = useState<{ id: string; userId: string; reason: string; user: { id: string; fullName: string; email: string } }[]>([]);
  const [blockForm, setBlockForm] = useState({ email: '', reason: '' });
  const [extendTarget, setExtendTarget] = useState<Booking | null>(null);
  const [extendEndTime, setExtendEndTime] = useState('19:00');
  const [evidenceTarget, setEvidenceTarget] = useState<Booking | null>(null);
  const [evidenceForm, setEvidenceForm] = useState({ phase: 'BEFORE', category: 'CLEANLINESS', comment: '', fileUrl: '' });
  const [disputeTarget, setDisputeTarget] = useState<Booking | null>(null);
  const [disputeForm, setDisputeForm] = useState({ reason: 'DESK_CONDITION', description: '' });
  const [team, setTeam] = useState<{ id: string; title: string; isOwner: boolean; user: { id: string; fullName: string; email: string } }[]>([]);
  const [teamEmail, setTeamEmail] = useState('');
  const [teamTitle, setTeamTitle] = useState('Recruiter');
  const [tab, setTab] = useState<'overview' | 'profile' | 'spaces' | 'pipeline'>('overview');
  const [toast, setToast] = useState('');
  const [editingWorkspaceId, setEditingWorkspaceId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Candidate Profile Form
  const [candForm, setCandForm] = useState({
    headline: '',
    bio: '',
    yearsExperience: 3,
    expectedSalaryMin: 120000,
    expectedSalaryMax: 160000,
    preferredLocation: 'San Francisco, CA',
    remotePreference: 'HYBRID' as 'REMOTE' | 'HYBRID' | 'ONSITE',
    availability: 'IMMEDIATE',
    openToWork: true,
    visibility: 'PUBLIC' as 'PUBLIC' | 'COMPANIES_ONLY' | 'PRIVATE',
    resumeUrl: '',
    portfolioUrl: '',
    githubUrl: '',
    linkedinUrl: '',
    skillsText: 'TypeScript, React, Node.js',
  });

  // New / Edit Workspace Form
  const [wsForm, setWsForm] = useState({
    name: '',
    description: '',
    address: '',
    city: 'San Francisco',
    latitude: 37.7749,
    longitude: -122.4194,
    facilitiesText: 'High-Speed WiFi, Coffee, Monitors',
    photos: [] as string[],
  });

  // Availability Form
  const [availForm, setAvailForm] = useState({
    listingId: '',
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '18:00',
    availableSlots: 4,
    isBlocked: false,
  });

  // New Listing Form
  const [listingForm, setListingForm] = useState({
    workspaceId: '',
    title: 'Hot Desk',
    type: 'HOT_DESK' as 'HOT_DESK' | 'DEDICATED_DESK' | 'PRIVATE_OFFICE' | 'MEETING_ROOM',
    description: 'Ergonomic desk with fast WiFi and power.',
    capacity: 4,
    pricePerHour: 8,
    pricePerDay: 40,
  });

  // New Job Role Form
  const [roleForm, setRoleForm] = useState({
    title: '',
    location: 'San Francisco, CA',
    workMode: 'HYBRID' as 'REMOTE' | 'HYBRID' | 'ONSITE',
    description: '',
    salaryMin: 130000,
    salaryMax: 170000,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = async () => {
    if (!user) return;
    apiRequest<{ stats: Record<string, string | number | boolean> }>('/dashboard/stats')
      .then((r) => setStats(r.stats))
      .catch(() => {});

    apiRequest<{ bookings: Booking[] }>('/deskshare/bookings/mine')
      .then((r) => setMyBookings(r.bookings))
      .catch(() => {});

    if (user.role === 'CANDIDATE' || user.role === 'COMPANY') {
      apiRequest<{ invitations: InterviewInvitation[] }>('/recruitment/invitations')
        .then((r) => {
          setInvitations(r.invitations);
          if (user.role === 'CANDIDATE' && r.invitations.length > 0) {
            const city = r.invitations[0].location || r.invitations[0].company?.location || '';
            apiRequest<{ workspaces: Workspace[] }>(
              `/deskshare/workspaces/nearby?city=${encodeURIComponent(city)}`
            )
              .then((w) => setNearbyWorkspaces(w.workspaces))
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    if (user.role === 'CANDIDATE') {
      apiRequest<{ blocked: { id: string; companyId: string; company: { id: string; name: string; location: string } }[] }>(
        '/recruitment/blocked-companies'
      )
        .then((r) => setBlockedCompanies(r.blocked))
        .catch(() => {});
      apiRequest<{ companies: { id: string; name: string; location: string }[] }>('/recruitment/companies')
        .then((r) => setPublicCompanies(r.companies))
        .catch(() => {});
      apiRequest<{ suggestions: string[] }>('/recruitment/suggestions')
        .then((r) => setSuggestions(r.suggestions))
        .catch(() => {});
    }

    if (user.role === 'COMPANY') {
      apiRequest<{ company: Company | null }>('/recruitment/company/me')
        .then((r) => setCompany(r.company))
        .catch(() => {});
      apiRequest<{ shortlist: { id: string; candidateId: string; candidate: CandidateProfile }[] }>(
        '/recruitment/shortlist'
      )
        .then((r) => setShortlist(r.shortlist))
        .catch(() => {});
      apiRequest<{ pipeline: { id: string; candidateId: string; stage: string; candidate: CandidateProfile }[] }>(
        '/recruitment/pipeline'
      )
        .then((r) => setPipeline(r.pipeline))
        .catch(() => {});
      apiRequest<{ team: typeof team }>('/recruitment/company/team')
        .then((r) => setTeam(r.team))
        .catch(() => {});
    }

    if (user.role === 'COMPANY' || user.role === 'PROVIDER') {
      apiRequest<{ workspaces: Workspace[] }>('/deskshare/workspaces/mine')
        .then((r) => {
          setMyWorkspaces(r.workspaces);
          if (r.workspaces.length > 0 && !listingForm.workspaceId) {
            setListingForm((prev) => ({ ...prev, workspaceId: r.workspaces[0].id }));
          }
        })
        .catch(() => {});

      apiRequest<{ bookings: Booking[] }>('/deskshare/bookings/provider')
        .then((r) => setProviderBookings(r.bookings))
        .catch(() => {});

      apiRequest<{ overdue: Booking[] }>('/ops/overdue')
        .then((r) => setOverdueBookings(r.overdue || []))
        .catch(() => {});

      apiRequest<{ blocks: typeof providerBlocks }>('/ops/blocks')
        .then((r) => setProviderBlocks(r.blocks || []))
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadData();
    if (user?.candidateProfile) {
      const cp = user.candidateProfile;
      setCandForm({
        headline: cp.headline,
        bio: cp.bio,
        yearsExperience: cp.yearsExperience,
        expectedSalaryMin: cp.expectedSalaryMin || 120000,
        expectedSalaryMax: cp.expectedSalaryMax || 160000,
        preferredLocation: cp.preferredLocation,
        remotePreference: cp.remotePreference,
        availability: cp.availability || 'IMMEDIATE',
        openToWork: cp.openToWork,
        visibility: cp.visibility,
        resumeUrl: cp.resumeUrl || '',
        portfolioUrl: cp.portfolioUrl || '',
        githubUrl: cp.githubUrl || '',
        linkedinUrl: cp.linkedinUrl || '',
        skillsText: (cp.skills || []).map((s) => s.skill.name).join(', '),
      });
    }
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-slate-600">Please sign in to access your dashboard.</p>
        <Link to="/login">
          <Button className="mt-4">Sign In</Button>
        </Link>
      </div>
    );
  }

  if (user.role === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSaveCandidateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const skills = candForm.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, level: 'Intermediate' as const }));

    await apiRequest('/recruitment/candidates/me', {
      method: 'PUT',
      body: JSON.stringify({
        headline: candForm.headline,
        bio: candForm.bio,
        yearsExperience: Number(candForm.yearsExperience),
        expectedSalaryMin: Number(candForm.expectedSalaryMin),
        expectedSalaryMax: Number(candForm.expectedSalaryMax),
        preferredLocation: candForm.preferredLocation,
        remotePreference: candForm.remotePreference,
        availability: candForm.availability,
        openToWork: candForm.openToWork,
        visibility: candForm.visibility,
        resumeUrl: candForm.resumeUrl || null,
        portfolioUrl: candForm.portfolioUrl || null,
        githubUrl: candForm.githubUrl || null,
        linkedinUrl: candForm.linkedinUrl || null,
        skills,
      }),
    });
    await refreshUser();
    showToast('Candidate profile saved!');
  };

  const handleUpdateInvite = async (id: string, status: string) => {
    await apiRequest(`/recruitment/invitations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showToast(`Invitation marked as ${status}.`);
    loadData();
  };

  const handleCancelBooking = async (id: string) => {
    await apiRequest(`/deskshare/bookings/${id}/cancel`, { method: 'PATCH' });
    showToast('Booking cancelled.');
    loadData();
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await apiRequest<{ url: string }>('/auth/upload', {
        method: 'POST',
        body: formData,
      });
      const base = import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace(/\/api$/, '')
        : '';
      setWsForm((prev) => ({ ...prev, photos: [...prev.photos, `${base}${res.url}`] }));
      showToast('Workspace photo uploaded!');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: wsForm.name,
      description: wsForm.description,
      address: wsForm.address,
      city: wsForm.city,
      latitude: Number(wsForm.latitude),
      longitude: Number(wsForm.longitude),
      facilities: wsForm.facilitiesText.split(',').map((f) => f.trim()).filter(Boolean),
      photos: wsForm.photos,
    };

    if (editingWorkspaceId) {
      await apiRequest(`/deskshare/workspaces/${editingWorkspaceId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setEditingWorkspaceId(null);
      showToast('Workspace updated!');
    } else {
      await apiRequest('/deskshare/workspaces', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('Workspace created!');
    }

    setWsForm({
      name: '',
      description: '',
      address: '',
      city: 'San Francisco',
      latitude: 37.7749,
      longitude: -122.4194,
      facilitiesText: 'High-Speed WiFi, Coffee, Monitors',
      photos: [],
    });
    loadData();
  };

  const handleSetAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!availForm.listingId) return;
    await apiRequest(`/deskshare/listings/${availForm.listingId}/availability`, {
      method: 'PUT',
      body: JSON.stringify({
        date: availForm.date,
        startTime: availForm.startTime,
        endTime: availForm.endTime,
        availableSlots: Number(availForm.availableSlots),
        isBlocked: availForm.isBlocked,
      }),
    });
    showToast('Availability schedule updated!');
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/deskshare/listings', {
      method: 'POST',
      body: JSON.stringify({
        ...listingForm,
        capacity: Number(listingForm.capacity),
        pricePerHour: Number(listingForm.pricePerHour),
        pricePerDay: Number(listingForm.pricePerDay),
      }),
    });
    showToast('Desk listing added!');
    loadData();
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/recruitment/company/roles', {
      method: 'POST',
      body: JSON.stringify({
        ...roleForm,
        salaryMin: Number(roleForm.salaryMin),
        salaryMax: Number(roleForm.salaryMax),
      }),
    });
    setRoleForm({
      title: '',
      location: 'San Francisco, CA',
      workMode: 'HYBRID',
      description: '',
      salaryMin: 130000,
      salaryMax: 170000,
    });
    showToast('Job role created!');
    loadData();
  };

  const handleDeleteRole = async (id: string) => {
    await apiRequest(`/recruitment/company/roles/${id}`, { method: 'DELETE' });
    showToast('Job role removed.');
    loadData();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="navy">{user.role}</Badge>
            {company?.isVerified && (
              <Badge className="gap-1">
                <ShieldCheck className="h-3 w-3" /> Verified Company
              </Badge>
            )}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">
            Welcome back, {user.fullName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/talent">
            <Button variant="outline" size="sm">
              <Briefcase className="h-4 w-4" /> Browse Talent
            </Button>
          </Link>
          <Link to="/workspaces">
            <Button variant="outline" size="sm">
              <Building2 className="h-4 w-4" /> Book a Desk
            </Button>
          </Link>
        </div>
      </div>

      {toast && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Linear-style Sidebar + Main Workspace Layout */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12 lg:gap-8">
        <aside className="min-w-0 lg:col-span-3">
          <Card className="space-y-5 p-4 shadow-card sm:p-5 lg:sticky lg:top-24">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand font-display text-sm font-bold text-white">
                {user.fullName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-navy-900">
                  {user.fullName}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
            </div>

            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setTab('overview')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  tab === 'overview'
                    ? 'bg-navy-900 text-white'
                    : 'text-navy-700 hover:bg-slate-100'
                }`}
              >
                <span>Activity &amp; Overview</span>
                <span className="opacity-70">{invitations.length + myBookings.length}</span>
              </button>
              {user.role === 'CANDIDATE' && (
                <button
                  type="button"
                  onClick={() => setTab('profile')}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    tab === 'profile'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-700 hover:bg-slate-100'
                  }`}
                >
                  <span>Profile &amp; Privacy</span>
                  <span className="opacity-70">
                    {user.candidateProfile?.profileCompletion ?? 40}%
                  </span>
                </button>
              )}
              {user.role === 'COMPANY' && (
                <button
                  type="button"
                  onClick={() => setTab('pipeline')}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    tab === 'pipeline'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-700 hover:bg-slate-100'
                  }`}
                >
                  <span>Kanban Hiring Pipeline</span>
                  <span className="opacity-70">{pipeline.length}</span>
                </button>
              )}
              {(user.role === 'COMPANY' || user.role === 'PROVIDER') && (
                <button
                  type="button"
                  onClick={() => setTab('spaces')}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    tab === 'spaces'
                      ? 'bg-navy-900 text-white'
                      : 'text-navy-700 hover:bg-slate-100'
                  }`}
                >
                  <span>DeskShare Spaces</span>
                  <span className="opacity-70">{myWorkspaces.length}</span>
                </button>
              )}
            </nav>

            {user.role === 'CANDIDATE' && (
              <div className="rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex justify-between font-semibold text-navy-900">
                  <span>Profile Strength</span>
                  <span className="text-brand">
                    {user.candidateProfile?.profileCompletion ?? 40}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-brand"
                    style={{ width: `${user.candidateProfile?.profileCompletion ?? 40}%` }}
                  />
                </div>
              </div>
            )}

            {user.role === 'COMPANY' && company && (
              <div className="rounded-xl bg-brand-soft p-3 text-xs">
                <p className="font-semibold text-navy-900">{company.name}</p>
                <p className="mt-0.5 text-slate-600">
                  Corporate Credits:{' '}
                  <strong className="text-brand">
                    {formatCurrency(
                      (company as Company & { workspaceCredits?: number }).workspaceCredits ?? 5000,
                      'INR'
                    )}
                  </strong>
                </p>
              </div>
            )}
          </Card>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {/* Stats Grid */}
          <div className="mb-6 grid min-w-0 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Object.entries(stats).map(([key, val]) => (
              <Card key={key} className="p-3.5 shadow-card sm:p-5">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:text-xs">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-1.5 truncate font-display text-lg font-extrabold text-navy-900 sm:mt-2 sm:text-2xl">
                  {typeof val === 'boolean'
                    ? val
                      ? 'Verified'
                      : 'Pending'
                    : key.toLowerCase().includes('revenue')
                    ? formatCurrency(Number(val), 'INR')
                    : String(val)}
                </p>
              </Card>
            ))}
          </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-8">
          {(user.role === 'CANDIDATE' || user.role === 'COMPANY') && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold text-navy-900">
                {user.role === 'CANDIDATE' ? 'Interview Invitations' : 'Sent Invitations'}
              </h2>
              <div className="mt-4 space-y-3">
                {invitations.length === 0 ? (
                  <p className="text-sm text-slate-500">No interview invitations yet.</p>
                ) : (
                  invitations.map((inv) => (
                    <InterviewOfferCard
                      key={inv.id}
                      invitation={inv}
                      role={user.role === 'CANDIDATE' ? 'CANDIDATE' : 'COMPANY'}
                      onUpdateStatus={handleUpdateInvite}
                      onOpenMessages={async (id) => {
                        setMsgTargetId(id);
                        const res = await apiRequest<{ messages: typeof threadMessages }>(
                          `/recruitment/invitations/${id}/messages`
                        );
                        setThreadMessages(res.messages);
                      }}
                    />
                  ))
                )}
              </div>
            </Card>
          )}

          {/* My DeskShare Bookings (Private to user) */}
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-900">
                My DeskShare Bookings
              </h2>
              <Badge variant="outline">Private</Badge>
            </div>
            <div className="mt-4 space-y-3">
              {myBookings.length === 0 ? (
                <p className="text-sm text-slate-500">No workspace bookings yet.</p>
              ) : (
                myBookings.map((b) => (
                  <div key={b.id} className="space-y-2">
                    <DeskPassCard
                      booking={b}
                      onCancel={handleCancelBooking}
                    />
                    <div className="flex flex-wrap gap-2 px-1">
                      {(b.status === 'CONFIRMED' || b.status === 'CHECKED_IN') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const h = Number((b.endTime || '18:00').split(':')[0]);
                            const nextH = Math.min(22, h + 1);
                            setExtendEndTime(`${String(nextH).padStart(2, '0')}:00`);
                            setExtendTarget(b);
                          }}
                        >
                          Extend (+1h)
                        </Button>
                      )}
                      {b.status !== 'CANCELLED' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEvidenceForm({ phase: b.status === 'CHECKED_IN' ? 'AFTER' : 'BEFORE', category: 'CLEANLINESS', comment: '', fileUrl: '' });
                              setEvidenceTarget(b);
                            }}
                          >
                            Add Evidence
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-amber-300 text-amber-800 hover:bg-amber-50"
                            onClick={() => {
                              setDisputeForm({ reason: 'DESK_CONDITION', description: '' });
                              setDisputeTarget(b);
                            }}
                          >
                            Raise Dispute
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Nearby DeskShare Workspaces for Candidates (Cross-module without auto-booking) */}
          {user.role === 'CANDIDATE' && nearbyWorkspaces.length > 0 && (
            <Card className="p-6 lg:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    Nearby DeskShare Workspaces for Your Interviews
                  </h2>
                  <p className="text-xs text-slate-500">
                    Need a quiet desk with fiber WiFi before or during an interview? Book on demand.
                  </p>
                </div>
                <Link to="/workspaces" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Explore All →
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {nearbyWorkspaces.map((ws) => (
                  <Link
                    key={ws.id}
                    to={`/workspaces/${ws.id}`}
                    className="rounded-xl border border-slate-200 p-3 text-xs hover:border-indigo-400"
                  >
                    <p className="font-semibold text-navy-900">{ws.name}</p>
                    <p className="text-slate-500">{ws.city}</p>
                    <p className="mt-2 font-bold text-indigo-600">
                      From {formatCurrency(ws.minPricePerDay || 290, 'INR')}/day →
                    </p>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {/* Company Job Roles & Shortlist */}
          {user.role === 'COMPANY' && (
            <>
              <Card className="p-6 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    Shortlisted Candidates
                  </h2>
                  <Link to="/talent" className="text-xs font-semibold text-indigo-600 hover:underline">
                    Discover More →
                  </Link>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {shortlist.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No shortlisted candidates yet. Bookmark profiles in Discover Talent.
                    </p>
                  ) : (
                    shortlist.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between rounded-xl border border-slate-200 p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-navy-900">
                            {item.candidate.user.fullName}
                          </p>
                          <p className="text-slate-500">{item.candidate.headline}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/recruitment/shortlist/${item.candidateId}`, {
                              method: 'DELETE',
                            });
                            loadData();
                          }}
                          className="text-slate-400 hover:text-red-600"
                          title="Remove from shortlist"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              <Card className="p-6 lg:col-span-2">
              <h2 className="font-display text-lg font-bold text-navy-900">Open Job Roles</h2>
              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <form onSubmit={handleCreateRole} className="space-y-3 rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">Add Role</p>
                  <Input
                    required
                    placeholder="Role Title (e.g. Staff Backend Engineer)"
                    value={roleForm.title}
                    onChange={(e) => setRoleForm({ ...roleForm, title: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      required
                      placeholder="Location"
                      value={roleForm.location}
                      onChange={(e) => setRoleForm({ ...roleForm, location: e.target.value })}
                    />
                    <Select
                      value={roleForm.workMode}
                      onChange={(e) =>
                        setRoleForm({
                          ...roleForm,
                          workMode: e.target.value as 'REMOTE' | 'HYBRID' | 'ONSITE',
                        })
                      }
                    >
                      <option value="HYBRID">Hybrid</option>
                      <option value="REMOTE">Remote</option>
                      <option value="ONSITE">Onsite</option>
                    </Select>
                  </div>
                  <Textarea
                    required
                    placeholder="Role description..."
                    value={roleForm.description}
                    onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                  />
                  <Button type="submit" size="sm" variant="navy">
                    <Plus className="h-4 w-4" /> Create Role
                  </Button>
                </form>

                <div className="space-y-3">
                  {(company?.jobRoles || []).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between rounded-xl border border-slate-200 p-4"
                    >
                      <div>
                        <p className="font-semibold text-navy-900">{r.title}</p>
                        <p className="text-xs text-slate-500">
                          {r.location} · {r.workMode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRole(r.id)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              </Card>

              <Card className="p-6 lg:col-span-2">
                <h2 className="font-display text-lg font-bold text-ink">
                  Company Team &amp; Permissions
                </h2>
                <form
                  className="mt-4 flex flex-wrap gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiRequest('/recruitment/company/team', {
                      method: 'POST',
                      body: JSON.stringify({ email: teamEmail, title: teamTitle }),
                    });
                    setTeamEmail('');
                    showToast('Team member added!');
                    loadData();
                  }}
                >
                  <Input
                    type="email"
                    required
                    className="max-w-xs"
                    placeholder="Existing user email..."
                    value={teamEmail}
                    onChange={(e) => setTeamEmail(e.target.value)}
                  />
                  <Select
                    className="max-w-[180px]"
                    value={teamTitle}
                    onChange={(e) => setTeamTitle(e.target.value)}
                  >
                    <option value="Recruiter">Recruiter</option>
                    <option value="Hiring Manager">Hiring Manager</option>
                    <option value="Workspace Manager">Workspace Manager</option>
                  </Select>
                  <Button type="submit" size="sm" variant="navy">
                    Add Member
                  </Button>
                </form>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {team.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border-2 border-ink bg-white p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-ink">{m.user.fullName}</p>
                        <p className="text-slate-500">
                          {m.title} · {m.user.email}
                        </p>
                      </div>
                      {!m.isOwner && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/recruitment/company/team/${m.id}`, {
                              method: 'DELETE',
                            });
                            loadData();
                          }}
                          className="text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Candidate Profile Editor */}
      {tab === 'profile' && user.role === 'CANDIDATE' && (
        <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-navy-900">
              Reverse Recruitment Profile
            </h2>
            <Badge>{user.candidateProfile?.profileCompletion ?? 40}% Complete</Badge>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${user.candidateProfile?.profileCompletion ?? 40}%` }}
            />
          </div>
          {suggestions.length > 0 && (
            <div className="mt-4 rounded-xl border border-brand/20 bg-brand-soft p-3 text-xs text-navy-900">
              <p className="font-semibold">Profile Improvement Suggestions:</p>
              <ul className="mt-1 list-disc pl-4 space-y-0.5">
                {suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {(user.candidateProfile?.skills?.length ?? 0) > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {user.candidateProfile?.skills.map((s) => (
                <button
                  key={s.skill.id}
                  type="button"
                  disabled={(s as { isVerified?: boolean }).isVerified}
                  onClick={async () => {
                    await apiRequest(`/recruitment/skills/${s.skill.id}/verify`, { method: 'POST' });
                    await refreshUser();
                    showToast(`${s.skill.name} verified!`);
                  }}
                  className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-700"
                >
                  {s.skill.name} {(s as { isVerified?: boolean }).isVerified ? '✓ Verified' : '· Verify'}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={handleSaveCandidateProfile} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Headline</label>
              <Input
                required
                value={candForm.headline}
                onChange={(e) => setCandForm({ ...candForm, headline: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Bio</label>
              <Textarea
                required
                value={candForm.bio}
                onChange={(e) => setCandForm({ ...candForm, bio: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Years Experience
                </label>
                <Input
                  type="number"
                  min={0}
                  value={candForm.yearsExperience}
                  onChange={(e) =>
                    setCandForm({ ...candForm, yearsExperience: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Work Mode
                </label>
                <Select
                  value={candForm.remotePreference}
                  onChange={(e) =>
                    setCandForm({
                      ...candForm,
                      remotePreference: e.target.value as 'REMOTE' | 'HYBRID' | 'ONSITE',
                    })
                  }
                >
                  <option value="HYBRID">Hybrid</option>
                  <option value="REMOTE">Remote</option>
                  <option value="ONSITE">Onsite</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Profile Visibility
                </label>
                <Select
                  value={candForm.visibility}
                  onChange={(e) =>
                    setCandForm({
                      ...candForm,
                      visibility: e.target.value as 'PUBLIC' | 'COMPANIES_ONLY' | 'PRIVATE',
                    })
                  }
                >
                  <option value="PUBLIC">Public</option>
                  <option value="COMPANIES_ONLY">Companies Only</option>
                  <option value="PRIVATE">Private</option>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Preferred Location
                </label>
                <Input
                  required
                  value={candForm.preferredLocation}
                  onChange={(e) => setCandForm({ ...candForm, preferredLocation: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Min Salary (₹)
                </label>
                <Input
                  type="number"
                  value={candForm.expectedSalaryMin}
                  onChange={(e) =>
                    setCandForm({ ...candForm, expectedSalaryMin: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Max Salary (₹)
                </label>
                <Input
                  type="number"
                  value={candForm.expectedSalaryMax}
                  onChange={(e) =>
                    setCandForm({ ...candForm, expectedSalaryMax: Number(e.target.value) })
                  }
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Skills (comma-separated)
              </label>
              <Input
                value={candForm.skillsText}
                onChange={(e) => setCandForm({ ...candForm, skillsText: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Availability
                </label>
                <Select
                  value={candForm.availability}
                  onChange={(e) => setCandForm({ ...candForm, availability: e.target.value })}
                >
                  <option value="IMMEDIATE">Immediate</option>
                  <option value="2_WEEKS">2 Weeks Notice</option>
                  <option value="1_MONTH">1 Month Notice</option>
                </Select>
              </div>
              <label className="mt-5 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={candForm.openToWork}
                  onChange={(e) => setCandForm({ ...candForm, openToWork: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Actively Open to Interview Invitations
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                placeholder="Resume URL (https://...)"
                value={candForm.resumeUrl}
                onChange={(e) => setCandForm({ ...candForm, resumeUrl: e.target.value })}
              />
              <Input
                placeholder="Portfolio URL (https://...)"
                value={candForm.portfolioUrl}
                onChange={(e) => setCandForm({ ...candForm, portfolioUrl: e.target.value })}
              />
              <Input
                placeholder="GitHub URL (https://...)"
                value={candForm.githubUrl}
                onChange={(e) => setCandForm({ ...candForm, githubUrl: e.target.value })}
              />
              <Input
                placeholder="LinkedIn URL (https://...)"
                value={candForm.linkedinUrl}
                onChange={(e) => setCandForm({ ...candForm, linkedinUrl: e.target.value })}
              />
            </div>
            <Button type="submit" variant="navy">
              Save Profile
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <h3 className="font-display text-lg font-bold text-navy-900">
            Blocked Companies Privacy
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Blocked companies cannot discover your profile or send you interview invitations.
          </p>
          <div className="mt-4 space-y-2">
            <Select
              onChange={async (e) => {
                if (!e.target.value) return;
                await apiRequest('/recruitment/blocked-companies', {
                  method: 'POST',
                  body: JSON.stringify({ companyId: e.target.value }),
                });
                e.target.value = '';
                showToast('Company blocked.');
                loadData();
              }}
            >
              <option value="">+ Block a company...</option>
              {publicCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.location})
                </option>
              ))}
            </Select>
            {blockedCompanies.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 text-xs"
              >
                <span className="font-medium text-navy-900">{b.company.name}</span>
                <button
                  type="button"
                  className="text-red-600 hover:underline"
                  onClick={async () => {
                    await apiRequest(`/recruitment/blocked-companies/${b.companyId}`, {
                      method: 'DELETE',
                    });
                    loadData();
                  }}
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        </Card>
        </div>
      )}

      {/* Kanban Hiring Pipeline Tab (Company) */}
      {tab === 'pipeline' && user.role === 'COMPANY' && (
        <div className="grid gap-4 md:grid-cols-4">
          {[
            'DISCOVERED',
            'SHORTLISTED',
            'INVITED',
            'ACCEPTED',
            'INTERVIEW_SCHEDULED',
            'INTERVIEW_COMPLETED',
            'SELECTED',
            'REJECTED',
          ].map((stage) => {
            const items = pipeline.filter((p) => p.stage === stage);
            return (
              <Card key={stage} className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-navy-900">
                    {stage.replace(/_/g, ' ')}
                  </span>
                  <Badge variant="outline">{items.length}</Badge>
                </div>
                <div className="space-y-2">
                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400">Empty</p>
                  ) : (
                    items.map((item) => (
                      <div key={item.id} className="rounded-xl border border-slate-200 p-2.5 text-xs">
                        <p className="font-semibold text-navy-900">
                          {item.candidate.user.fullName}
                        </p>
                        <p className="line-clamp-1 text-slate-500">{item.candidate.headline}</p>
                        <Select
                          className="mt-2 h-8 text-xs"
                          value={item.stage}
                          onChange={async (e) => {
                            await apiRequest(`/recruitment/pipeline/${item.candidateId}`, {
                              method: 'PUT',
                              body: JSON.stringify({ stage: e.target.value }),
                            });
                            showToast('Pipeline stage updated!');
                            loadData();
                          }}
                        >
                          {[
                            'DISCOVERED',
                            'SHORTLISTED',
                            'INVITED',
                            'ACCEPTED',
                            'INTERVIEW_SCHEDULED',
                            'INTERVIEW_COMPLETED',
                            'SELECTED',
                            'REJECTED',
                          ].map((s) => (
                            <option key={s} value={s}>
                              {s.replace(/_/g, ' ')}
                            </option>
                          ))}
                        </Select>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Spaces Tab (Company / Provider) */}
      {tab === 'spaces' && (user.role === 'COMPANY' || user.role === 'PROVIDER') && (
        <div className="grid gap-8 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-navy-900">
              {editingWorkspaceId ? 'Edit Workspace' : 'List a Workspace / Office Desks'}
            </h2>
            <form onSubmit={handleCreateWorkspace} className="mt-4 space-y-3">
              <Input
                required
                placeholder="Workspace Name"
                value={wsForm.name}
                onChange={(e) => setWsForm({ ...wsForm, name: e.target.value })}
              />
              <Textarea
                required
                placeholder="Description"
                value={wsForm.description}
                onChange={(e) => setWsForm({ ...wsForm, description: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  required
                  placeholder="Street Address"
                  value={wsForm.address}
                  onChange={(e) => setWsForm({ ...wsForm, address: e.target.value })}
                />
                <Input
                  required
                  placeholder="City"
                  value={wsForm.city}
                  onChange={(e) => setWsForm({ ...wsForm, city: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  step="any"
                  placeholder="Latitude"
                  value={wsForm.latitude}
                  onChange={(e) => setWsForm({ ...wsForm, latitude: Number(e.target.value) })}
                />
                <Input
                  type="number"
                  step="any"
                  placeholder="Longitude"
                  value={wsForm.longitude}
                  onChange={(e) => setWsForm({ ...wsForm, longitude: Number(e.target.value) })}
                />
              </div>
              <Input
                placeholder="Facilities (comma-separated)"
                value={wsForm.facilitiesText}
                onChange={(e) => setWsForm({ ...wsForm, facilitiesText: e.target.value })}
              />
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Upload Workspace Photo (JPEG/PNG/WebP)
                </label>
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadPhoto}
                  disabled={uploadingImage}
                />
                {wsForm.photos.length > 0 && (
                  <p className="mt-1 text-xs text-emerald-600">
                    {wsForm.photos.length} photo(s) attached
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="submit" variant="navy">
                  {editingWorkspaceId ? 'Save Changes' : 'Create Workspace'}
                </Button>
                {editingWorkspaceId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingWorkspaceId(null);
                      setWsForm({
                        name: '',
                        description: '',
                        address: '',
                        city: 'San Francisco',
                        latitude: 37.7749,
                        longitude: -122.4194,
                        facilitiesText: 'High-Speed WiFi, Coffee, Monitors',
                        photos: [],
                      });
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>

            {myWorkspaces.length > 0 && (
              <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase text-slate-400">Your Workspaces</p>
                {myWorkspaces.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs"
                  >
                    <span className="font-semibold text-navy-900">
                      {w.name} ({w.city})
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingWorkspaceId(w.id);
                        setWsForm({
                          name: w.name,
                          description: w.description,
                          address: w.address,
                          city: w.city,
                          latitude: w.latitude,
                          longitude: w.longitude,
                          facilitiesText: w.facilities.join(', '),
                          photos: w.photos,
                        });
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-navy-900">Add Desk Listing</h2>
            <form onSubmit={handleCreateListing} className="mt-4 space-y-3">
              <Select
                required
                value={listingForm.workspaceId}
                onChange={(e) => setListingForm({ ...listingForm, workspaceId: e.target.value })}
              >
                <option value="">Select Workspace</option>
                {myWorkspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.city})
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  required
                  placeholder="Listing Title"
                  value={listingForm.title}
                  onChange={(e) => setListingForm({ ...listingForm, title: e.target.value })}
                />
                <Select
                  value={listingForm.type}
                  onChange={(e) =>
                    setListingForm({
                      ...listingForm,
                      type: e.target.value as
                        | 'HOT_DESK'
                        | 'DEDICATED_DESK'
                        | 'PRIVATE_OFFICE'
                        | 'MEETING_ROOM',
                    })
                  }
                >
                  <option value="HOT_DESK">Hot Desk</option>
                  <option value="DEDICATED_DESK">Dedicated Desk</option>
                  <option value="PRIVATE_OFFICE">Private Office</option>
                  <option value="MEETING_ROOM">Meeting Room</option>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  type="number"
                  min={1}
                  placeholder="Capacity"
                  value={listingForm.capacity}
                  onChange={(e) =>
                    setListingForm({ ...listingForm, capacity: Number(e.target.value) })
                  }
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="₹/hr"
                  value={listingForm.pricePerHour}
                  onChange={(e) =>
                    setListingForm({ ...listingForm, pricePerHour: Number(e.target.value) })
                  }
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="₹/day"
                  value={listingForm.pricePerDay}
                  onChange={(e) =>
                    setListingForm({ ...listingForm, pricePerDay: Number(e.target.value) })
                  }
                />
              </div>
              <Button type="submit" variant="default" disabled={!listingForm.workspaceId}>
                Add Desk Listing
              </Button>
            </form>

            <h3 className="mt-8 font-display text-base font-bold text-navy-900">
              Visual Desk Inventory
            </h3>
            <div className="mt-3 space-y-4">
              {myWorkspaces.map((w) => (
                <DeskInventoryGrid
                  key={w.id}
                  desks={w.desks || []}
                  selectedDeskId={selectedProvDeskId}
                  onSelectDesk={(d) => setSelectedProvDeskId(d.id)}
                  editable
                  onChangeStatus={async (deskId, status) => {
                    await apiRequest(`/deskshare/desks/${deskId}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ status }),
                    });
                    showToast(`Desk updated to ${status}`);
                    loadData();
                  }}
                />
              ))}
            </div>

            <h3 className="mt-8 font-display text-base font-bold text-navy-900">
              Set Date Availability / Block Dates
            </h3>
            <form onSubmit={handleSetAvailability} className="mt-3 space-y-2.5">
              <Select
                required
                value={availForm.listingId}
                onChange={(e) => setAvailForm({ ...availForm, listingId: e.target.value })}
              >
                <option value="">Select Desk Listing</option>
                {myWorkspaces.flatMap((w) =>
                  (w.listings || []).map((l) => (
                    <option key={l.id} value={l.id}>
                      {w.name} — {l.title}
                    </option>
                  ))
                )}
              </Select>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  type="date"
                  required
                  value={availForm.date}
                  onChange={(e) => setAvailForm({ ...availForm, date: e.target.value })}
                />
                <Input
                  type="number"
                  min={1}
                  placeholder="Slots"
                  value={availForm.availableSlots}
                  onChange={(e) =>
                    setAvailForm({ ...availForm, availableSlots: Number(e.target.value) })
                  }
                />
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={availForm.isBlocked}
                    onChange={(e) => setAvailForm({ ...availForm, isBlocked: e.target.checked })}
                  />
                  Block Date
                </label>
              </div>
              <Button type="submit" size="sm" variant="outline" disabled={!availForm.listingId}>
                Save Availability
              </Button>
            </form>

            <h3 className="mt-8 font-display text-base font-bold text-navy-900">
              Incoming Workspace Bookings
            </h3>
            {overdueBookings.length > 0 && (
              <div className="mt-3 rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs text-red-900">
                <p className="font-bold">
                  {overdueBookings.length} overdue checked-in guest(s) past grace period
                </p>
                <p className="mt-0.5">
                  Please verify exit check-out below to calculate any applicable late-exit fee.
                </p>
              </div>
            )}
            <div className="mt-3 space-y-2">
              {providerBookings.length === 0 ? (
                <p className="text-xs text-slate-500">No incoming bookings yet.</p>
              ) : (
                providerBookings.map((b) => (
                  <div
                    key={b.id}
                    className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-navy-900">
                          {b.user?.fullName} · {b.listing.title}
                        </p>
                        <p className="text-slate-500">
                          <Calendar className="mr-1 inline h-3 w-3" />
                          {new Date(b.bookingDate).toLocaleDateString()} ({b.startTime}–{b.endTime})
                        </p>
                      </div>
                      <Badge variant={b.status === 'CANCELLED' ? 'destructive' : b.status === 'DISPUTED' ? 'warning' : 'success'}>
                        {formatCurrency(b.totalPrice, b.currency)} · {b.status}
                      </Badge>
                    </div>
                    {b.status === 'CONFIRMED' && (
                      <div className="flex gap-2">
                        <Input
                          className="h-8 text-xs"
                          placeholder="Enter Entry Code (WV-CHK-...)"
                          value={checkInInputs[b.id] || ''}
                          onChange={(e) =>
                            setCheckInInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await apiRequest(`/deskshare/bookings/${b.id}/checkin`, {
                                method: 'POST',
                                body: JSON.stringify({ checkInCode: checkInInputs[b.id] || '' }),
                              });
                              showToast('Entry verified — guest checked in!');
                              loadData();
                            } catch (err) {
                              showToast((err as Error).message);
                            }
                          }}
                        >
                          Verify Entry
                        </Button>
                      </div>
                    )}
                    {b.status === 'CHECKED_IN' && (
                      <div className="flex gap-2">
                        <Input
                          className="h-8 text-xs"
                          placeholder="Optional Exit Code (WV-CHK-...)"
                          value={checkInInputs[`exit-${b.id}`] || ''}
                          onChange={(e) =>
                            setCheckInInputs((prev) => ({ ...prev, [`exit-${b.id}`]: e.target.value }))
                          }
                        />
                        <Button
                          size="sm"
                          variant="navy"
                          onClick={async () => {
                            try {
                              const res = await apiRequest<{
                                lateFeeBreakdown: { overtimeMinutes: number; lateFeeAmount: number };
                              }>(`/ops/bookings/${b.id}/checkout`, {
                                method: 'POST',
                                body: JSON.stringify({
                                  checkInCode: checkInInputs[`exit-${b.id}`] || undefined,
                                }),
                              });
                              const lf = res.lateFeeBreakdown;
                              showToast(
                                lf.lateFeeAmount > 0
                                  ? `Exit verified (${lf.overtimeMinutes}m overtime · ₹${lf.lateFeeAmount} late fee pending)`
                                  : 'Exit verified on time — booking completed!'
                              );
                              loadData();
                            } catch (err) {
                              showToast((err as Error).message);
                            }
                          }}
                        >
                          Verify Exit
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <h3 className="mt-8 font-display text-base font-bold text-navy-900">
              Provider-Level Blocked Customers
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Blocks only apply to your workspaces — never a global platform ban.
            </p>
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiRequest('/ops/blocks', {
                    method: 'POST',
                    body: JSON.stringify({ email: blockForm.email, reason: blockForm.reason }),
                  });
                  setBlockForm({ email: '', reason: '' });
                  showToast('Customer blocked from your workspaces.');
                  loadData();
                } catch (err) {
                  showToast((err as Error).message);
                }
              }}
            >
              <Input
                type="email"
                required
                className="max-w-[200px] h-8 text-xs"
                placeholder="Customer email..."
                value={blockForm.email}
                onChange={(e) => setBlockForm({ ...blockForm, email: e.target.value })}
              />
              <Input
                required
                className="max-w-[200px] h-8 text-xs"
                placeholder="Reason (e.g. Unpaid damages)"
                value={blockForm.reason}
                onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
              />
              <Button type="submit" size="sm" variant="outline">
                Block
              </Button>
            </form>
            {providerBlocks.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {providerBlocks.map((bl) => (
                  <div
                    key={bl.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-navy-900">{bl.user.fullName}</span>
                      <span className="ml-1.5 text-slate-500">({bl.reason})</span>
                    </div>
                    <button
                      type="button"
                      className="text-red-600 hover:underline"
                      onClick={async () => {
                        await apiRequest(`/ops/blocks/${bl.userId}`, { method: 'DELETE' });
                        showToast('Customer unblocked.');
                        loadData();
                      }}
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Secure Interview Messaging Modal */}
      <Dialog
        open={Boolean(msgTargetId)}
        onClose={() => setMsgTargetId(null)}
        title="Secure Interview Messages"
        description="Direct encrypted-in-transit thread between recruiter and candidate."
      >
        <div className="space-y-3">
          <div className="max-h-60 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3 text-xs">
            {threadMessages.length === 0 ? (
              <p className="text-slate-400">No messages yet. Start the conversation below.</p>
            ) : (
              threadMessages.map((m) => (
                <div key={m.id} className="rounded-lg bg-white p-2.5 shadow-sm">
                  <p className="font-semibold text-navy-900">
                    {m.sender.fullName}{' '}
                    <span className="text-[10px] font-normal text-slate-400">
                      ({m.sender.role})
                    </span>
                  </p>
                  <p className="mt-1 text-navy-700">{m.body}</p>
                </div>
              ))
            )}
          </div>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!msgTargetId || !newMessage.trim()) return;
              const res = await apiRequest<{ message: (typeof threadMessages)[0] }>(
                `/recruitment/invitations/${msgTargetId}/messages`,
                { method: 'POST', body: JSON.stringify({ body: newMessage }) }
              );
              setThreadMessages((prev) => [...prev, res.message]);
              setNewMessage('');
            }}
          >
            <Input
              required
              placeholder="Write a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
            />
            <Button type="submit" variant="navy">
              Send
            </Button>
          </form>
        </div>
      </Dialog>

      {/* Extend Booking Dialog */}
      <Dialog
        open={Boolean(extendTarget)}
        onClose={() => setExtendTarget(null)}
        title="Extend Workspace Booking"
        description={extendTarget ? `Current slot: ${extendTarget.startTime}–${extendTarget.endTime}` : ''}
      >
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!extendTarget) return;
            try {
              await apiRequest(`/ops/bookings/${extendTarget.id}/extend`, {
                method: 'POST',
                body: JSON.stringify({ newEndTime: extendEndTime }),
              });
              showToast(`Booking extended to ${extendEndTime}!`);
              setExtendTarget(null);
              loadData();
            } catch (err) {
              showToast((err as Error).message);
            }
          }}
        >
          <Input
            type="time"
            required
            value={extendEndTime}
            onChange={(e) => setExtendEndTime(e.target.value)}
          />
          <Button type="submit" variant="navy" className="w-full">
            Confirm Extension
          </Button>
        </form>
      </Dialog>

      {/* Before / After Evidence Dialog */}
      <Dialog
        open={Boolean(evidenceTarget)}
        onClose={() => setEvidenceTarget(null)}
        title="Upload Condition Evidence"
        description="Timestamped desk photos protect both customer and workspace provider."
      >
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!evidenceTarget) return;
            try {
              await apiRequest(`/ops/bookings/${evidenceTarget.id}/evidence`, {
                method: 'POST',
                body: JSON.stringify({
                  phase: evidenceForm.phase,
                  category: evidenceForm.category,
                  comment: evidenceForm.comment,
                  fileUrl: evidenceForm.fileUrl || 'https://placehold.co/800x600?text=Desk+Evidence',
                }),
              });
              showToast('Evidence recorded!');
              setEvidenceTarget(null);
            } catch (err) {
              showToast((err as Error).message);
            }
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <Select
              value={evidenceForm.phase}
              onChange={(e) => setEvidenceForm({ ...evidenceForm, phase: e.target.value })}
            >
              <option value="BEFORE">Before Use</option>
              <option value="AFTER">After Use</option>
            </Select>
            <Select
              value={evidenceForm.category}
              onChange={(e) => setEvidenceForm({ ...evidenceForm, category: e.target.value })}
            >
              <option value="CLEANLINESS">Cleanliness</option>
              <option value="DAMAGE">Existing Damage</option>
              <option value="EQUIPMENT">Missing Equipment</option>
            </Select>
          </div>
          <Input
            placeholder="Photo URL (optional demo link)"
            value={evidenceForm.fileUrl}
            onChange={(e) => setEvidenceForm({ ...evidenceForm, fileUrl: e.target.value })}
          />
          <Textarea
            required
            placeholder="Describe desk condition..."
            value={evidenceForm.comment}
            onChange={(e) => setEvidenceForm({ ...evidenceForm, comment: e.target.value })}
          />
          <Button type="submit" variant="navy" className="w-full">
            Submit Evidence
          </Button>
        </form>
      </Dialog>

      {/* Raise Dispute Dialog */}
      <Dialog
        open={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title="Raise Booking Dispute"
        description="Marks the booking as DISPUTED and alerts the workspace provider."
      >
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!disputeTarget) return;
            try {
              await apiRequest(`/ops/bookings/${disputeTarget.id}/disputes`, {
                method: 'POST',
                body: JSON.stringify(disputeForm),
              });
              showToast('Dispute submitted to provider.');
              setDisputeTarget(null);
              loadData();
            } catch (err) {
              showToast((err as Error).message);
            }
          }}
        >
          <Select
            value={disputeForm.reason}
            onChange={(e) => setDisputeForm({ ...disputeForm, reason: e.target.value })}
          >
            <option value="DESK_CONDITION">Desk Condition / Cleanliness</option>
            <option value="ACCESS_ISSUE">Access / QR Gate Issue</option>
            <option value="BILLING_DISPUTE">Billing / Late Fee Dispute</option>
            <option value="NOISE_OR_WIFI">Noise or WiFi Issue</option>
          </Select>
          <Textarea
            required
            placeholder="Explain the issue clearly..."
            value={disputeForm.description}
            onChange={(e) => setDisputeForm({ ...disputeForm, description: e.target.value })}
          />
          <Button type="submit" variant="navy" className="w-full">
            Submit Dispute
          </Button>
        </form>
      </Dialog>
        </div>
      </div>
    </div>
  );
}
