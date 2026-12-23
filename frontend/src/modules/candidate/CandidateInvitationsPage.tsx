import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Calendar, CheckCircle2, Loader2, MapPin, MessageSquare, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface InvitationItem {
  id: string;
  roleTitle: string;
  jobDescription: string | null;
  employmentType: string;
  salaryRange: string;
  message: string;
  interviewType: string;
  scheduledAt: string | null;
  rescheduleRequestedAt: string | null;
  meetingLink: string | null;
  location: string | null;
  status: string;
  createdAt: string;
  company: { id: string; name: string; location: string; industry: string; isVerified: boolean };
  workspace: { id: string; name: string; address: string; city: string } | null;
  sender: { fullName: string };
}

type TabKey = 'ALL' | 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'RESCHEDULE_REQUESTED' | 'COMPLETED';

export function CandidateInvitationsPage() {
  const [tab, setTab] = useState<TabKey>('ALL');
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [counts, setCounts] = useState<Record<TabKey, number>>({
    ALL: 0,
    PENDING: 0,
    ACCEPTED: 0,
    REJECTED: 0,
    RESCHEDULE_REQUESTED: 0,
    COMPLETED: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ invitations: InvitationItem[]; counts: Record<TabKey, number> }>('/candidate/invitations')
      .then((res) => {
        setInvitations(res.invitations || []);
        if (res.counts) setCounts(res.counts);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const respond = async (id: string, status: 'ACCEPTED' | 'REJECTED' | 'RESCHEDULE_REQUESTED') => {
    setBusyId(id);
    setError('');
    setMsg('');
    try {
      await apiRequest(`/recruitment/invitations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          ...(status === 'RESCHEDULE_REQUESTED'
            ? { rescheduleRequestedAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString() }
            : {}),
        }),
      });
      setMsg(`Invitation updated to ${status.replace(/_/g, ' ')}.`);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = invitations.filter((inv) => {
    if (tab === 'ALL') return true;
    if (tab === 'ACCEPTED') return inv.status === 'ACCEPTED' || inv.status === 'SCHEDULED';
    return inv.status === tab;
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Interview Invitations</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Your interview opportunities
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Review direct invitations from verified employers, respond to slots, and book nearby
          DeskShare prep spaces.
        </p>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <div className="flex flex-wrap gap-2">
        {([
          { k: 'ALL', label: 'All' },
          { k: 'PENDING', label: 'Pending' },
          { k: 'ACCEPTED', label: 'Accepted' },
          { k: 'REJECTED', label: 'Declined' },
          { k: 'RESCHEDULE_REQUESTED', label: 'Reschedule' },
          { k: 'COMPLETED', label: 'Completed' },
        ] as { k: TabKey; label: string }[]).map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k)}
            className={`rounded-full border-2 border-ink px-4 py-1.5 text-xs font-extrabold transition-all ${
              tab === t.k ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink hover:bg-cream-100'
            }`}
          >
            {t.label} ({counts[t.k] || 0})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading invitations...
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-600">
          No invitations in this tab right now.
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((inv) => (
            <Card key={inv.id} className="bg-cream-50 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/15 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-cobalt">
                      <Building2 className="h-3.5 w-3.5" /> {inv.company.name}
                    </span>
                    {inv.company.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-700/30 bg-mint/40 px-2 py-0.5 text-[10px] font-extrabold text-emerald-900">
                        <ShieldCheck className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 font-display text-xl font-extrabold text-ink">{inv.roleTitle}</h2>
                  <p className="text-xs text-slate-600">
                    {inv.employmentType.replace(/_/g, ' ')} · {inv.company.location} · Invited by {inv.sender.fullName}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-lg border-2 border-ink bg-sticky px-2.5 py-1 text-xs font-extrabold text-ink">
                    {inv.salaryRange}
                  </span>
                  <p className="mt-1 text-[10px] font-extrabold uppercase text-cobalt">
                    {inv.status.replace(/_/g, ' ')}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-navy-700">{inv.message}</p>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-bold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-cobalt" />
                  {inv.scheduledAt ? new Date(inv.scheduledAt).toLocaleString('en-IN') : 'Flexible slot'} ({inv.interviewType})
                </span>
                {inv.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-cobalt" /> {inv.location}
                  </span>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {inv.status === 'PENDING' && (
                    <>
                      <Button variant="accent" size="sm" disabled={busyId === inv.id} onClick={() => respond(inv.id, 'ACCEPTED')}>
                        Accept Invite
                      </Button>
                      <Button variant="outline" size="sm" disabled={busyId === inv.id} onClick={() => respond(inv.id, 'RESCHEDULE_REQUESTED')}>
                        Request Reschedule
                      </Button>
                      <Button variant="destructive" size="sm" disabled={busyId === inv.id} onClick={() => respond(inv.id, 'REJECTED')}>
                        Decline
                      </Button>
                    </>
                  )}
                  <Link to={`/candidate/messages?invitation=${inv.id}`}>
                    <Button variant="outline" size="sm">
                      <MessageSquare className="h-3.5 w-3.5" /> Message Recruiter
                    </Button>
                  </Link>
                </div>

                <Link to="/workspaces" className="text-xs font-extrabold text-cobalt hover:underline">
                  Book nearby prep desk →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
