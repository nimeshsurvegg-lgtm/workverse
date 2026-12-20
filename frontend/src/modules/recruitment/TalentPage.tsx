import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Briefcase,
  Send,
  CheckCircle2,
  Bookmark,
  SlidersHorizontal,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { CandidateProfile } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { formatSalaryRange, getInitials } from '@/utils/format';

export function TalentPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [skill, setSkill] = useState('');
  const [location, setLocation] = useState('');
  const [remotePreference, setRemotePreference] = useState('ALL');
  const [minExp, setMinExp] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [availability, setAvailability] = useState('ALL');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [shortlistedIds, setShortlistedIds] = useState<Set<string>>(new Set());
  const [compareList, setCompareList] = useState<CandidateProfile[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [myWorkspaces, setMyWorkspaces] = useState<{ id: string; name: string; city: string }[]>([]);

  const [inviteTarget, setInviteTarget] = useState<CandidateProfile | null>(null);
  const [inviteForm, setInviteForm] = useState({
    roleTitle: '',
    salaryRange: '',
    message: '',
    interviewType: 'VIDEO' as 'VIDEO' | 'ONSITE' | 'PHONE',
    scheduledAt: '',
    meetingLink: '',
    workspaceId: '',
  });
  const [inviteStatus, setInviteStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [sending, setSending] = useState(false);

  const fetchCandidates = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (skill) params.set('skill', skill);
      if (location) params.set('location', location);
      if (remotePreference !== 'ALL') params.set('remotePreference', remotePreference);
      if (availability !== 'ALL') params.set('availability', availability);
      if (minExp) params.set('minExp', minExp);
      if (maxSalary) params.set('maxSalary', maxSalary);
      params.set('sort', sort);
      params.set('page', String(targetPage));
      params.set('limit', '8');

      const res = await apiRequest<{
        candidates: CandidateProfile[];
        pagination?: { page: number; total: number; totalPages: number };
      }>(`/recruitment/candidates?${params.toString()}`);
      setCandidates(res.candidates);
      if (res.pagination) {
        setPage(res.pagination.page);
        setTotal(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      }
    } catch {
      setCandidates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates(1);
    if (user?.role === 'COMPANY' || user?.role === 'ADMIN') {
      apiRequest<{ shortlist: { candidateId: string }[] }>('/recruitment/shortlist')
        .then((r) => setShortlistedIds(new Set(r.shortlist.map((s) => s.candidateId))))
        .catch(() => {});
      apiRequest<{ workspaces: { id: string; name: string; city: string }[] }>('/deskshare/workspaces/mine')
        .then((r) => setMyWorkspaces(r.workspaces))
        .catch(() => {});
    }
  }, [user?.role]);

  const toggleShortlist = async (candidateId: string) => {
    if (shortlistedIds.has(candidateId)) {
      await apiRequest(`/recruitment/shortlist/${candidateId}`, { method: 'DELETE' });
      setShortlistedIds((prev) => {
        const next = new Set(prev);
        next.delete(candidateId);
        return next;
      });
    } else {
      await apiRequest('/recruitment/shortlist', {
        method: 'POST',
        body: JSON.stringify({ candidateId }),
      });
      setShortlistedIds((prev) => new Set(prev).add(candidateId));
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget) return;
    setSending(true);
    setInviteStatus(null);
    try {
      await apiRequest('/recruitment/invitations', {
        method: 'POST',
        body: JSON.stringify({
          candidateId: inviteTarget.id,
          ...inviteForm,
          workspaceId: inviteForm.workspaceId || null,
        }),
      });
      setInviteStatus({ type: 'ok', msg: `Invitation sent to ${inviteTarget.user.fullName}!` });
      setInviteForm({
        roleTitle: '',
        salaryRange: '',
        message: '',
        interviewType: 'VIDEO',
        scheduledAt: '',
        meetingLink: '',
        workspaceId: '',
      });
    } catch (err) {
      setInviteStatus({ type: 'err', msg: (err as Error).message });
    } finally {
      setSending(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setSkill('');
    setLocation('');
    setRemotePreference('ALL');
    setAvailability('ALL');
    setMinExp('');
    setMaxSalary('');
  };

  const canInvite = user?.role === 'COMPANY' || user?.role === 'ADMIN';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Search */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <Badge>Reverse Recruitment Marketplace</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900">
            Discover Vetted Talent
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter professionals by skills, experience, compensation, and send direct interview invites.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchCandidates(1);
          }}
          className="flex w-full gap-2 md:w-96"
        >
          <Input
            placeholder="Search role, name, or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button type="submit" variant="default" className="shrink-0">
            <Search className="h-4 w-4" /> Search
          </Button>
        </form>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Wellfound-style Sticky Filter Sidebar */}
        <aside className="lg:col-span-3">
          <Card className="sticky top-24 space-y-5 p-5 shadow-card">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-900">
                <SlidersHorizontal className="h-3.5 w-3.5 text-brand" /> Filters
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-brand hover:underline"
              >
                Reset
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Skill</label>
              <Input
                placeholder="e.g. React, Python, Go"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {['React', 'TypeScript', 'Node.js', 'Python'].map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => setSkill(skill === sk ? '' : sk)}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      skill === sk
                        ? 'bg-brand text-white'
                        : 'bg-slate-100 text-navy-700 hover:bg-slate-200'
                    }`}
                  >
                    {sk}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Location</label>
              <Input
                placeholder="Mumbai, Navi Mumbai, Pune..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Work Mode</label>
              <Select value={remotePreference} onChange={(e) => setRemotePreference(e.target.value)}>
                <option value="ALL">All Work Modes</option>
                <option value="REMOTE">Remote</option>
                <option value="HYBRID">Hybrid</option>
                <option value="ONSITE">Onsite</option>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Min Exp (yrs)</label>
                <Input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={minExp}
                  onChange={(e) => setMinExp(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Availability</label>
                <Select value={availability} onChange={(e) => setAvailability(e.target.value)}>
                  <option value="ALL">Any</option>
                  <option value="IMMEDIATE">Immediate</option>
                  <option value="2_WEEKS">2 Weeks</option>
                  <option value="1_MONTH">1 Month</option>
                </Select>
              </div>
            </div>

            <Button
              type="button"
              variant="navy"
              className="w-full"
              onClick={() => fetchCandidates(1)}
            >
              Apply Filters
            </Button>
          </Card>
        </aside>

        {/* Main Candidate Feed */}
        <div className="space-y-4 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <span className="text-xs font-medium text-slate-600">
              Showing <strong className="text-navy-900">{candidates.length}</strong> of{' '}
              <strong className="text-navy-900">{total}</strong> professionals
            </span>
            <div className="flex items-center gap-3">
              {compareList.length > 0 && (
                <Button size="sm" variant="default" onClick={() => setCompareOpen(true)}>
                  Compare ({compareList.length})
                </Button>
              )}
              <Select
                className="h-8 w-44 text-xs"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                }}
              >
                <option value="recent">Sort: Most Recent</option>
                <option value="relevance">Sort: Best Match</option>
                <option value="experience">Sort: Experience</option>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="h-44 animate-pulse bg-slate-100" />
              ))}
            </div>
          ) : candidates.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-sm font-medium text-slate-600">
                No matching candidates found.
              </p>
              <Button variant="outline" size="sm" className="mt-3" onClick={clearFilters}>
                Clear all filters
              </Button>
            </Card>
          ) : (
            <div className="space-y-4">
              {candidates.map((c) => (
                <Card
                  key={c.id}
                  className="p-5 shadow-card transition-all hover:border-brand/40 hover:shadow-elevated sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-4">
                      <Link
                        to={`/talent/${c.id}`}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft font-display text-sm font-bold text-brand hover:bg-brand hover:text-white transition-colors"
                      >
                        {getInitials(c.user.fullName)}
                      </Link>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/talent/${c.id}`}
                            className="font-display text-lg font-bold text-navy-900 hover:text-brand"
                          >
                            {c.user.fullName}
                          </Link>
                          {c.user.isVerified && (
                            <ShieldCheck className="h-4 w-4 text-emerald-500" />
                          )}
                          <Badge variant="success">{c.remotePreference}</Badge>
                          {typeof c.matchScore === 'number' && c.matchScore > 50 && (
                            <Badge variant="default" className="gap-1">
                              <Sparkles className="h-3 w-3" /> {c.matchScore}% match
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm font-medium text-brand">{c.headline}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" /> {c.preferredLocation}
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-navy-900">
                            <Briefcase className="h-3.5 w-3.5" /> {c.yearsExperience} yrs exp
                          </span>
                          <span className="font-semibold text-navy-900">
                            {formatSalaryRange(
                              c.expectedSalaryMin,
                              c.expectedSalaryMax,
                              c.salaryCurrency
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link to={`/talent/${c.id}`}>
                        <Button variant="outline" size="sm">
                          View Profile
                        </Button>
                      </Link>
                      {canInvite && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            title={shortlistedIds.has(c.id) ? 'Remove shortlist' : 'Shortlist'}
                            onClick={() => toggleShortlist(c.id)}
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${
                                shortlistedIds.has(c.id) ? 'fill-brand text-brand' : ''
                              }`}
                            />
                          </Button>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => {
                              setInviteStatus(null);
                              setInviteTarget(c);
                            }}
                          >
                            <Send className="h-3.5 w-3.5" /> Invite
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-navy-700">{c.bio}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {c.skills.slice(0, 6).map((s) => (
                        <Badge
                          key={s.skill.id}
                          variant={(s as { isVerified?: boolean }).isVerified ? 'success' : 'outline'}
                        >
                          {s.skill.name}
                          {(s as { isVerified?: boolean }).isVerified ? ' ✓' : ''}
                        </Badge>
                      ))}
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-500">
                      <input
                        type="checkbox"
                        checked={compareList.some((x) => x.id === c.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setCompareList((prev) => [...prev.slice(-2), c]);
                          } else {
                            setCompareList((prev) => prev.filter((x) => x.id !== c.id));
                          }
                        }}
                      />
                      Compare
                    </label>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => fetchCandidates(page - 1)}
              >
                Previous
              </Button>
              <span className="text-xs font-medium text-slate-600">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => fetchCandidates(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Send Invitation Modal */}
      <Dialog
        open={Boolean(inviteTarget)}
        onClose={() => setInviteTarget(null)}
        title={`Invite ${inviteTarget?.user.fullName || ''}`}
        description="Send a direct reverse-recruitment interview invitation with transparent role & compensation."
      >
        <form onSubmit={handleSendInvite} className="space-y-4">
          {inviteStatus && (
            <div
              className={`flex items-center gap-2 rounded-lg p-3 text-xs ${
                inviteStatus.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {inviteStatus.type === 'ok' && <CheckCircle2 className="h-4 w-4" />}
              {inviteStatus.msg}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Job Role Title</label>
            <Input
              required
              placeholder="Senior Full-Stack Engineer"
              value={inviteForm.roleTitle}
              onChange={(e) => setInviteForm({ ...inviteForm, roleTitle: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Salary Range</label>
            <Input
              required
              placeholder="₹18L - ₹25L + Equity"
              value={inviteForm.salaryRange}
              onChange={(e) => setInviteForm({ ...inviteForm, salaryRange: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Format</label>
              <Select
                value={inviteForm.interviewType}
                onChange={(e) =>
                  setInviteForm({
                    ...inviteForm,
                    interviewType: e.target.value as 'VIDEO' | 'ONSITE' | 'PHONE',
                  })
                }
              >
                <option value="VIDEO">Video Call</option>
                <option value="ONSITE">Onsite</option>
                <option value="PHONE">Phone</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Proposed Date &amp; Time
              </label>
              <Input
                type="datetime-local"
                value={inviteForm.scheduledAt}
                onChange={(e) => setInviteForm({ ...inviteForm, scheduledAt: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Message</label>
            <Textarea
              required
              placeholder="Tell the candidate why they are a great fit..."
              value={inviteForm.message}
              onChange={(e) => setInviteForm({ ...inviteForm, message: e.target.value })}
            />
          </div>
          {myWorkspaces.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Optional: Attach Your DeskShare Office Venue
              </label>
              <Select
                value={inviteForm.workspaceId}
                onChange={(e) => setInviteForm({ ...inviteForm, workspaceId: e.target.value })}
              >
                <option value="">None / Remote</option>
                {myWorkspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.city})
                  </option>
                ))}
              </Select>
            </div>
          )}
          <Button type="submit" variant="navy" className="w-full" disabled={sending}>
            {sending ? 'Sending...' : 'Send Interview Invitation'}
          </Button>
        </form>
      </Dialog>

      {/* Compare Candidates Modal */}
      <Dialog
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Candidates"
        description="Side-by-side comparison of selected professionals."
      >
        <div className="grid gap-3">
          {compareList.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 p-3 text-xs">
              <p className="font-bold text-navy-900">{c.user.fullName}</p>
              <p className="text-brand">{c.headline}</p>
              <p className="mt-1 text-slate-600">
                {c.yearsExperience} yrs · {c.preferredLocation} · {c.remotePreference}
              </p>
              <p className="mt-1 text-slate-500">
                Skills: {c.skills.map((s) => s.skill.name).join(', ')}
              </p>
            </div>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
