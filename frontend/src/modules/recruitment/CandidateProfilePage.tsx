import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Send,
  ShieldCheck,
  Bookmark,
  GraduationCap,
  FolderGit2,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { CandidateProfile } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Dialog } from '@/components/ui/Dialog';
import { formatSalaryRange } from '@/utils/format';

export function CandidateProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shortlisted, setShortlisted] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    roleTitle: '',
    salaryRange: '',
    message: '',
    interviewType: 'VIDEO' as 'VIDEO' | 'ONSITE' | 'PHONE',
    scheduledAt: '',
  });
  const [inviteMsg, setInviteMsg] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<{ candidate: CandidateProfile }>(`/recruitment/candidates/${id}`)
      .then((res) => setCandidate(res.candidate))
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  const canInvite = user?.role === 'COMPANY' || user?.role === 'ADMIN';

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate) return;
    try {
      await apiRequest('/recruitment/invitations', {
        method: 'POST',
        body: JSON.stringify({ candidateId: candidate.id, ...inviteForm }),
      });
      setInviteMsg(`Invitation sent to ${candidate.user.fullName}!`);
      setInviteForm({ roleTitle: '', salaryRange: '', message: '', interviewType: 'VIDEO', scheduledAt: '' });
    } catch (err) {
      setInviteMsg((err as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Card className="h-80 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (error || !candidate) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Card className="p-10">
          <p className="text-sm font-medium text-slate-600">{error || 'Candidate profile not found.'}</p>
          <Link to="/talent">
            <Button variant="outline" className="mt-4">
              <ArrowLeft className="h-4 w-4" /> Back to Talent
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/talent"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Discover Talent
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Profile Column */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand font-display text-xl font-bold text-white shadow-sm">
                  {candidate.user.fullName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-2xl font-bold text-navy-900">
                      {candidate.user.fullName}
                    </h1>
                    {candidate.user.isVerified && (
                      <Badge variant="success" className="gap-1">
                        <ShieldCheck className="h-3 w-3" /> Verified
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-medium text-brand">{candidate.headline}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {candidate.preferredLocation}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" /> {candidate.yearsExperience} yrs experience
                    </span>
                    <Badge variant="outline">{candidate.remotePreference}</Badge>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400">
                About
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-navy-700">{candidate.bio}</p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400">
                Skills &amp; Proficiency
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {candidate.skills.map((s) => (
                  <Badge
                    key={s.skill.id}
                    variant={(s as { isVerified?: boolean }).isVerified ? 'success' : 'default'}
                    className="px-3 py-1 text-xs"
                  >
                    {s.skill.name} · {s.level}
                    {(s as { isVerified?: boolean }).isVerified ? ' ✓' : ''}
                  </Badge>
                ))}
              </div>
            </div>
          </Card>

          {/* Experience */}
          <Card className="p-6 sm:p-8">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
              <Briefcase className="h-5 w-5 text-brand" /> Work Experience
            </h2>
            <div className="mt-5 space-y-5 border-l-2 border-slate-200 pl-5">
              {(candidate.experience || []).length === 0 ? (
                <p className="text-sm text-slate-500">No experience entries added yet.</p>
              ) : (
                candidate.experience.map((exp, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand" />
                    <h3 className="font-semibold text-navy-900">{exp.title}</h3>
                    <p className="text-xs font-medium text-brand">
                      {exp.company} · <span className="text-slate-500">{exp.duration}</span>
                    </p>
                    {exp.summary && <p className="mt-1.5 text-sm text-navy-700">{exp.summary}</p>}
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Education & Projects */}
          <div className="grid gap-6 sm:grid-cols-2">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900">
                <GraduationCap className="h-4 w-4 text-brand" /> Education
              </h2>
              <div className="mt-4 space-y-3 text-sm">
                {(candidate.education || []).map((edu, i) => (
                  <div key={i} className="rounded-xl bg-slate-50 p-3">
                    <p className="font-semibold text-navy-900">{edu.degree}</p>
                    <p className="text-xs text-slate-500">
                      {edu.institution} · {edu.year}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-6">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900">
                <FolderGit2 className="h-4 w-4 text-brand" /> Projects
              </h2>
              <div className="mt-4 space-y-3 text-sm">
                {(candidate.projects || []).map((proj, i) => (
                  <div key={i} className="rounded-xl bg-slate-50 p-3">
                    <p className="font-semibold text-navy-900">{proj.name}</p>
                    <p className="mt-0.5 text-xs text-navy-700">{proj.description}</p>
                    {proj.tech && <p className="mt-1 text-[11px] font-medium text-brand">{proj.tech}</p>}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Sticky Recruiter / Summary Sidebar */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24 p-6 shadow-card">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Expected Compensation
                </span>
                <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
                  {formatSalaryRange(
                    candidate.expectedSalaryMin,
                    candidate.expectedSalaryMax,
                    candidate.salaryCurrency
                  )}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <span className="text-slate-400">Availability</span>
                  <p className="font-semibold text-navy-900">{candidate.availability}</p>
                </div>
                <div>
                  <span className="text-slate-400">Profile Score</span>
                  <p className="font-semibold text-emerald-600">
                    {candidate.profileCompletion ?? 85}%
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4 text-xs">
                {candidate.resumeUrl && (
                  <a href={candidate.resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                    Resume <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {candidate.portfolioUrl && (
                  <a href={candidate.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                    Portfolio <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {candidate.githubUrl && (
                  <a href={candidate.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                    GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {candidate.linkedinUrl && (
                  <a href={candidate.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {canInvite ? (
                <div className="space-y-2.5 pt-2">
                  <Button variant="default" className="w-full" onClick={() => setInviteOpen(true)}>
                    <Send className="h-4 w-4" /> Send Interview Invitation
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={async () => {
                      await apiRequest('/recruitment/shortlist', {
                        method: 'POST',
                        body: JSON.stringify({ candidateId: candidate.id }),
                      });
                      setShortlisted(true);
                    }}
                  >
                    <Bookmark className="h-4 w-4" />
                    {shortlisted ? 'Shortlisted ✓' : 'Save to Shortlist'}
                  </Button>
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                  Sign in as a verified Company to invite or shortlist {candidate.user.fullName}.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Dialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={`Invite ${candidate.user.fullName}`}
        description="Send a structured reverse-recruitment interview invitation."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          {inviteMsg && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {inviteMsg}
            </div>
          )}
          <Input
            required
            placeholder="Job Role Title"
            value={inviteForm.roleTitle}
            onChange={(e) => setInviteForm({ ...inviteForm, roleTitle: e.target.value })}
          />
          <Input
            required
            placeholder="Salary Range (e.g. ₹22L - ₹30L / yr)"
            value={inviteForm.salaryRange}
            onChange={(e) => setInviteForm({ ...inviteForm, salaryRange: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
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
            <Input
              type="datetime-local"
              value={inviteForm.scheduledAt}
              onChange={(e) => setInviteForm({ ...inviteForm, scheduledAt: e.target.value })}
            />
          </div>
          <Textarea
            required
            placeholder="Message to candidate..."
            value={inviteForm.message}
            onChange={(e) => setInviteForm({ ...inviteForm, message: e.target.value })}
          />
          <Button type="submit" variant="navy" className="w-full">
            Send Invitation
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
