import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Laptop,
  Loader2,
  Save,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';

type JourneyType = 'CANDIDATE' | 'EMPLOYER' | 'WORKSPACE_CUSTOMER' | 'WORKSPACE_PROVIDER' | 'COMPANY';

interface ProgressRecord {
  journeyType: string;
  currentStep: number;
  totalSteps: number;
  completionPercentage: number;
  status: string;
  draftData: Record<string, string>;
}

const JOURNEY_META: Record<
  JourneyType,
  {
    title: string;
    marketplace: string;
    icon: typeof Briefcase;
    desc: string;
    badge: string;
    totalSteps: number;
    fields: { key: string; label: string; placeholder: string; type?: 'text' | 'textarea' | 'select'; options?: string[] }[];
  }
> = {
  CANDIDATE: {
    title: 'Candidate',
    marketplace: 'Reverse Recruitment',
    icon: UserCheck,
    desc: 'Set up your profile, CTC expectations, and visibility controls.',
    badge: 'Free Forever',
    totalSteps: 5,
    fields: [
      { key: 'headline', label: 'Professional Headline', placeholder: 'e.g. Full-Stack TypeScript Engineer' },
      { key: 'preferredLocation', label: 'Preferred City', placeholder: 'Mumbai', type: 'select', options: ['Mumbai', 'Navi Mumbai', 'Pune'] },
      { key: 'yearsExperience', label: 'Years of Experience', placeholder: 'e.g. 3' },
      { key: 'expectedSalaryMin', label: 'Expected CTC Min (₹)', placeholder: 'e.g. 900000' },
      { key: 'expectedSalaryMax', label: 'Expected CTC Max (₹)', placeholder: 'e.g. 1400000' },
      { key: 'availability', label: 'Notice Period / Availability', placeholder: 'IMMEDIATE', type: 'select', options: ['IMMEDIATE', '15_DAYS', '30_DAYS', '60_DAYS'] },
      { key: 'visibility', label: 'Profile Visibility', placeholder: 'COMPANIES_ONLY', type: 'select', options: ['PUBLIC', 'COMPANIES_ONLY', 'PRIVATE'] },
      { key: 'bio', label: 'Short Summary', placeholder: 'Highlight key skills and roles you are looking for...', type: 'textarea' },
    ],
  },
  EMPLOYER: {
    title: 'Employer / Recruiter',
    marketplace: 'Reverse Recruitment',
    icon: Briefcase,
    desc: 'Request authorised recruiter access on behalf of your company.',
    badge: 'Verification Required',
    totalSteps: 4,
    fields: [
      { key: 'companyName', label: 'Company Name', placeholder: 'e.g. Banyan Technologies Pvt. Ltd.' },
      { key: 'designation', label: 'Your Designation', placeholder: 'e.g. Technical Recruiter / Hiring Manager' },
      { key: 'industry', label: 'Industry', placeholder: 'e.g. Software & SaaS' },
      { key: 'location', label: 'Office City', placeholder: 'Mumbai', type: 'select', options: ['Mumbai', 'Navi Mumbai', 'Pune'] },
      { key: 'description', label: 'Hiring Focus', placeholder: 'Roles and teams you plan to invite...', type: 'textarea' },
    ],
  },
  WORKSPACE_CUSTOMER: {
    title: 'Workspace Customer',
    marketplace: 'DeskShare',
    icon: Laptop,
    desc: 'Save preferred desk locations and booking preferences.',
    badge: 'Instant Access',
    totalSteps: 3,
    fields: [
      { key: 'preferredCity', label: 'Preferred City', placeholder: 'Mumbai', type: 'select', options: ['Mumbai', 'Navi Mumbai', 'Pune'] },
      { key: 'workspaceType', label: 'Preferred Space Type', placeholder: 'HOT_DESK', type: 'select', options: ['HOT_DESK', 'DEDICATED_DESK', 'PRIVATE_OFFICE', 'MEETING_ROOM'] },
      { key: 'notes', label: 'Booking Preferences', placeholder: 'Quiet zone, monitor, parking, etc.', type: 'textarea' },
    ],
  },
  WORKSPACE_PROVIDER: {
    title: 'Workspace Provider',
    marketplace: 'DeskShare',
    icon: Building2,
    desc: 'Submit your workspace business details for listing approval.',
    badge: 'Verification Required',
    totalSteps: 4,
    fields: [
      { key: 'businessName', label: 'Legal / Brand Name', placeholder: 'e.g. Kintsugi Design Lab' },
      { key: 'location', label: 'City', placeholder: 'Mumbai', type: 'select', options: ['Mumbai', 'Navi Mumbai', 'Pune'] },
      { key: 'address', label: 'Office Address', placeholder: 'Street, locality, floor' },
      { key: 'capacity', label: 'Approx. Desks to List', placeholder: 'e.g. 8' },
      { key: 'notes', label: 'Amenities & Operating Hours', placeholder: 'Wi-Fi, power, 09:00–20:00 IST...', type: 'textarea' },
    ],
  },
  COMPANY: {
    title: 'Company Account',
    marketplace: 'Shared Organisation',
    icon: Users,
    desc: 'Create an organisational entity to coordinate HR and facility teams.',
    badge: 'Org Setup',
    totalSteps: 4,
    fields: [
      { key: 'companyName', label: 'Organisation Name', placeholder: 'e.g. Acme India Pvt. Ltd.' },
      { key: 'industry', label: 'Business Type / Industry', placeholder: 'e.g. Fintech' },
      { key: 'location', label: 'Headquarters City', placeholder: 'Mumbai', type: 'select', options: ['Mumbai', 'Navi Mumbai', 'Pune'] },
      { key: 'designation', label: 'Authorised Representative Title', placeholder: 'e.g. Founder / Operations Head' },
      { key: 'description', label: 'Capabilities Needed', placeholder: 'Hiring, listing unused desks, or both...', type: 'textarea' },
    ],
  },
};

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [progressMap, setProgressMap] = useState<Record<string, ProgressRecord>>({});
  const [activeJourney, setActiveJourney] = useState<JourneyType | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadOnboarding = () => {
    setLoading(true);
    apiRequest<{ progress: ProgressRecord[] }>('/auth/onboarding')
      .then((res) => {
        const map: Record<string, ProgressRecord> = {};
        for (const p of res.progress || []) {
          map[p.journeyType] = p;
        }
        setProgressMap(map);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOnboarding();
  }, []);

  const openJourney = (jt: JourneyType) => {
    setActiveJourney(jt);
    setDraft((progressMap[jt]?.draftData as Record<string, string>) || {});
    setMsg('');
    setError('');
  };

  const handleSaveDraft = async () => {
    if (!activeJourney) return;
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const filled = Object.values(draft).filter((v) => String(v || '').trim().length > 0).length;
      const meta = JOURNEY_META[activeJourney];
      const step = Math.max(1, Math.min(meta.totalSteps, Math.ceil((filled / Math.max(1, meta.fields.length)) * meta.totalSteps)));
      await apiRequest(`/auth/onboarding/${activeJourney}`, {
        method: 'PUT',
        body: JSON.stringify({ currentStep: step, draftData: draft }),
      });
      setMsg('Draft saved! You can resume anytime.');
      loadOnboarding();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitJourney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJourney) return;
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const res = await apiRequest<{ message: string; status: string }>(
        `/auth/onboarding/${activeJourney}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ draftData: draft }),
        }
      );
      setMsg(res.message);
      await refreshUser();
      loadOnboarding();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const statusBadge = (status?: string) => {
    if (!status || status === 'NOT_STARTED') return { label: 'Not Started', cls: 'bg-cream-100 text-slate-600' };
    if (status === 'APPROVED') return { label: 'Approved', cls: 'bg-mint text-ink' };
    if (status === 'PENDING_VERIFICATION' || status === 'SUBMITTED') return { label: 'Pending Review', cls: 'bg-sticky text-ink' };
    return { label: status.replace(/_/g, ' '), cls: 'bg-blue-100 text-cobalt' };
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="bg-sticky text-ink">Step 3 of 3 · Multi-Role Onboarding</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            How would you like to use WORKVERSE{user ? `, ${user.fullName.split(' ')[0]}` : ''}?
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-navy-700">
            Choose one or more experiences under your single account. Progress auto-saves as drafts,
            and privileged roles stay pending until verified.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/switch-context">
            <Button variant="outline" size="sm">Account Switcher</Button>
          </Link>
          <Button variant="navy" size="sm" onClick={() => navigate('/dashboard')}>
            Go to Dashboard →
          </Button>
        </div>
      </div>

      {/* Journey Selector Grid */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your saved journeys...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Reverse Recruitment Pair */}
          <div className="grid gap-4 md:grid-cols-2">
            {(['CANDIDATE', 'EMPLOYER'] as JourneyType[]).map((jt) => {
              const meta = JOURNEY_META[jt];
              const prog = progressMap[jt];
              const badge = statusBadge(prog?.status);
              return (
                <button
                  key={jt}
                  type="button"
                  onClick={() => openJourney(jt)}
                  className={`rounded-2xl border-2 p-5 text-left transition-all ${
                    activeJourney === jt
                      ? 'border-ink bg-sticky shadow-brutal'
                      : 'border-ink bg-cream-50 shadow-brutal-sm hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                      <meta.icon className="h-4 w-4 text-ink" /> {meta.marketplace}
                    </span>
                    <span className={`rounded-full border border-ink px-2.5 py-0.5 text-[10px] font-extrabold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-extrabold text-ink">{meta.title}</h2>
                  <p className="mt-1 text-xs text-navy-700">{meta.desc}</p>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-cream-200">
                    <div
                      className="h-full rounded-full bg-cobalt transition-all"
                      style={{ width: `${prog?.completionPercentage || 0}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] font-bold text-slate-600">
                    {prog?.completionPercentage || 0}% complete · {meta.badge}
                  </p>
                </button>
              );
            })}
          </div>

          {/* DeskShare Pair */}
          <div className="grid gap-4 md:grid-cols-2">
            {(['WORKSPACE_CUSTOMER', 'WORKSPACE_PROVIDER'] as JourneyType[]).map((jt) => {
              const meta = JOURNEY_META[jt];
              const prog = progressMap[jt];
              const badge = statusBadge(prog?.status);
              return (
                <button
                  key={jt}
                  type="button"
                  onClick={() => openJourney(jt)}
                  className={`rounded-2xl border-2 p-5 text-left transition-all ${
                    activeJourney === jt
                      ? 'border-ink bg-cobalt text-white shadow-brutal'
                      : 'border-ink bg-cream-50 shadow-brutal-sm hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider ${activeJourney === jt ? 'text-blue-100' : 'text-cobalt'}`}>
                      <meta.icon className="h-4 w-4" /> {meta.marketplace}
                    </span>
                    <span className={`rounded-full border border-ink px-2.5 py-0.5 text-[10px] font-extrabold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-extrabold">{meta.title}</h2>
                  <p className={`mt-1 text-xs ${activeJourney === jt ? 'text-blue-100' : 'text-navy-700'}`}>{meta.desc}</p>
                  <div className={`mt-3 h-2 w-full overflow-hidden rounded-full ${activeJourney === jt ? 'bg-blue-900' : 'bg-cream-200'}`}>
                    <div
                      className={`h-full rounded-full transition-all ${activeJourney === jt ? 'bg-sticky' : 'bg-cobalt'}`}
                      style={{ width: `${prog?.completionPercentage || 0}%` }}
                    />
                  </div>
                  <p className={`mt-1 text-[10px] font-bold ${activeJourney === jt ? 'text-blue-100' : 'text-slate-600'}`}>
                    {prog?.completionPercentage || 0}% complete · {meta.badge}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Shared Organisation Setup */}
          <button
            type="button"
            onClick={() => openJourney('COMPANY')}
            className={`w-full rounded-2xl border-2 p-5 text-left transition-all ${
              activeJourney === 'COMPANY'
                ? 'border-ink bg-ink text-cream-50 shadow-brutal'
                : 'border-ink bg-white shadow-brutal-sm hover:bg-cream-50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Users className={`h-5 w-5 ${activeJourney === 'COMPANY' ? 'text-sticky' : 'text-ink'}`} />
                <div>
                  <h2 className="font-display text-lg font-extrabold">Company Account (Shared Organisation)</h2>
                  <p className={`text-xs ${activeJourney === 'COMPANY' ? 'text-slate-300' : 'text-navy-700'}`}>
                    Coordinate HR recruitment and unused office space under one verified organisation.
                  </p>
                </div>
              </div>
              <span className={`rounded-full border border-ink px-2.5 py-0.5 text-[10px] font-extrabold ${statusBadge(progressMap.COMPANY?.status).cls}`}>
                {statusBadge(progressMap.COMPANY?.status).label}
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Active Journey Form */}
      <AnimatePresence mode="wait">
        {activeJourney && (
          <motion.div
            key={activeJourney}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <Card className="bg-cream-50 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink/15 pb-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-cobalt">
                    {JOURNEY_META[activeJourney].marketplace}
                  </span>
                  <h3 className="font-display text-2xl font-extrabold text-ink">
                    {JOURNEY_META[activeJourney].title} Setup
                  </h3>
                </div>
                <Button variant="outline" size="sm" onClick={() => setActiveJourney(null)}>
                  Close
                </Button>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border-2 border-red-400 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800">
                  {error}
                </div>
              )}
              {msg && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border-2 border-ink bg-mint px-3.5 py-2.5 text-xs font-bold text-ink">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
                </div>
              )}

              <form onSubmit={handleSubmitJourney} className="mt-5 grid gap-4 sm:grid-cols-2">
                {JOURNEY_META[activeJourney].fields.map((field) => (
                  <div key={field.key} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                    <label className="mb-1 block text-xs font-extrabold text-ink">
                      {field.label}
                    </label>
                    {field.type === 'select' && field.options ? (
                      <Select
                        value={draft[field.key] || field.options[0]}
                        onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </Select>
                    ) : field.type === 'textarea' ? (
                      <Textarea
                        placeholder={field.placeholder}
                        value={draft[field.key] || ''}
                        onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                      />
                    ) : (
                      <Input
                        placeholder={field.placeholder}
                        value={draft[field.key] || ''}
                        onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
                      />
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap gap-3 pt-2 sm:col-span-2">
                  <Button type="button" variant="outline" disabled={saving} onClick={handleSaveDraft}>
                    <Save className="h-4 w-4" /> Save Draft
                  </Button>
                  <Button type="submit" variant="sticky" disabled={saving}>
                    {saving ? (
                      <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</span>
                    ) : (
                      <span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4" /> Submit Journey <ArrowRight className="h-4 w-4" /></span>
                    )}
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
