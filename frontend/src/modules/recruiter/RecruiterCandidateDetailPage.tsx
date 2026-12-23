import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Lock, MapPin, Plus } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

interface DetailPayload {
  candidate: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string | null;
    headline: string;
    bio: string;
    preferredLocation: string;
    remotePreference: string;
    yearsExperience: number;
    availability: string;
    expectedSalaryMin: number | null;
    expectedSalaryMax: number | null;
    skills: { name: string; level: string }[];
    education: { institution?: string; degree?: string; endYear?: string }[];
    experience: { title?: string; company?: string; duration?: string; summary?: string }[];
    projects: { name?: string; description?: string; tech?: string; url?: string }[];
    githubUrl: string | null;
    linkedinUrl: string | null;
    portfolioUrl: string | null;
  };
  internal: {
    notes: { id: string; authorName: string; content: string; visibility: string; createdAt: string }[];
    tags: string[];
    isShortlisted: boolean;
    pipelineStage: string | null;
  };
}

export function RecruiterCandidateDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState<DetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noteText, setNoteText] = useState('');
  const [tagText, setTagText] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    if (!id) return;
    setLoading(true);
    apiRequest<DetailPayload>(`/recruiter/talent/${id}`)
      .then((res) => {
        setData(res);
        setError('');
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading candidate profile...
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <Card className="p-8 text-center">
          <p className="font-bold text-red-700">{error || 'Profile unavailable.'}</p>
          <Link to="/recruiter/talent" className="mt-4 inline-block"><Button variant="outline" size="sm">← Back to Discovery</Button></Link>
        </Card>
      </div>
    );
  }

  const c = data.candidate;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Editorial Profile */}
        <div className="space-y-5 lg:col-span-8">
          <Card className="bg-cream-50 p-6">
            <Badge className="bg-sticky text-ink">Candidate Evaluation</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">{c.fullName}</h1>
            <p className="text-sm font-bold text-cobalt">{c.headline}</p>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {c.preferredLocation}</span>
              <span>{c.remotePreference}</span>
              <span>{c.yearsExperience} yrs exp</span>
              <span>Availability: {c.availability.replace(/_/g, ' ')}</span>
            </p>
            <p className="mt-4 text-sm leading-relaxed text-navy-700">{c.bio}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/recruiter/invitations/new?candidateId=${c.id}`}>
                <Button variant="sticky" size="sm">Invite to Interview</Button>
              </Link>
              <Button
                variant={data.internal.isShortlisted ? 'accent' : 'navy'}
                size="sm"
                onClick={async () => {
                  if (data.internal.isShortlisted) {
                    await apiRequest(`/recruitment/shortlist/${c.id}`, { method: 'DELETE' });
                    setMsg('Removed from shortlist.');
                  } else {
                    await apiRequest('/recruitment/shortlist', { method: 'POST', body: JSON.stringify({ candidateId: c.id }) });
                    setMsg('Added to shortlist.');
                  }
                  load();
                }}
              >
                {data.internal.isShortlisted ? 'Shortlisted' : 'Add to Shortlist'}
              </Button>
            </div>
          </Card>

          <Card className="space-y-3 p-6">
            <h2 className="font-display text-lg font-extrabold text-ink">Skills (Self-Reported)</h2>
            <div className="flex flex-wrap gap-2">
              {c.skills.map((s) => (
                <span key={s.name} className="rounded-full border-2 border-ink bg-cream-50 px-3 py-1 text-xs font-bold">
                  {s.name} · {s.level}
                </span>
              ))}
            </div>
          </Card>

          {c.projects?.length > 0 && (
            <Card className="space-y-3 p-6">
              <h2 className="font-display text-lg font-extrabold text-ink">Projects</h2>
              {c.projects.map((p, idx) => (
                <div key={idx} className="rounded-xl border border-ink/20 bg-cream-50 p-3 text-xs">
                  <p className="font-display text-sm font-extrabold text-ink">{p.name}</p>
                  <p className="mt-0.5 text-slate-600">{p.description}</p>
                  {p.tech && <p className="mt-1 font-bold text-cobalt">{p.tech}</p>}
                </div>
              ))}
            </Card>
          )}
        </div>

        {/* Private Internal Recruiter Workspace */}
        <aside className="space-y-5 lg:col-span-4">
          <Card className="space-y-3 border-2 border-ink bg-ink p-5 text-cream-50">
            <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-sticky">
              <Lock className="h-3.5 w-3.5" /> Internal Only (Hidden from Candidate)
            </p>
            <p className="text-xs text-slate-300">
              Pipeline Stage: <strong className="text-white">{data.internal.pipelineStage || 'Not in pipeline'}</strong>
            </p>
            <p className="text-xs text-slate-300">
              Contact: {c.email || 'Protected by candidate privacy'} {c.phone ? `· ${c.phone}` : ''}
            </p>
          </Card>

          {/* Tags */}
          <Card className="space-y-3 p-5">
            <h3 className="font-display text-sm font-extrabold text-ink">Organisation Tags</h3>
            <div className="flex flex-wrap gap-1.5">
              {data.internal.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full border border-ink bg-sticky px-2.5 py-0.5 text-[10px] font-extrabold">
                  {t}
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/recruiter/candidates/${c.id}/tags/${encodeURIComponent(t)}`, { method: 'DELETE' });
                      load();
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input placeholder="Add tag..." value={tagText} onChange={(e) => setTagText(e.target.value)} />
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  if (!tagText.trim()) return;
                  await apiRequest(`/recruiter/candidates/${c.id}/tags`, { method: 'POST', body: JSON.stringify({ tag: tagText.trim() }) });
                  setTagText('');
                  load();
                }}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>

          {/* Private Notes */}
          <Card className="space-y-3 p-5">
            <h3 className="font-display text-sm font-extrabold text-ink">Private Team Notes</h3>
            <Textarea placeholder="Add internal evaluation note..." value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            <Button
              variant="navy"
              size="sm"
              className="w-full"
              onClick={async () => {
                if (!noteText.trim()) return;
                await apiRequest(`/recruiter/candidates/${c.id}/notes`, {
                  method: 'POST',
                  body: JSON.stringify({ content: noteText.trim(), visibility: 'TEAM' }),
                });
                setNoteText('');
                setMsg('Internal note saved (organisation-scoped only).');
                load();
              }}
            >
              Save Internal Note
            </Button>
            <div className="space-y-2 pt-2">
              {data.internal.notes.map((n) => (
                <div key={n.id} className="rounded-lg border border-ink/15 bg-cream-50 p-2.5 text-xs">
                  <p className="font-bold text-ink">{n.authorName}</p>
                  <p className="mt-0.5 text-slate-700">{n.content}</p>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
