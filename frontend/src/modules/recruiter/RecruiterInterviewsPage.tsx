import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Loader2, MessageSquare } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/Input';

interface FeedbackItem { id: string; authorName: string; overall: string; recommendation: string; createdAt: string }
interface InterviewItem {
  id: string;
  roleTitle: string;
  salaryRange: string;
  interviewType: string;
  scheduledAt: string | null;
  status: string;
  candidate: { id: string; user: { fullName: string } };
  feedback: FeedbackItem[];
}

export function RecruiterInterviewsPage() {
  const [tab, setTab] = useState('ALL');
  const [interviews, setInterviews] = useState<InterviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackFor, setFeedbackFor] = useState<string | null>(null);
  const [fbOverall, setFbOverall] = useState('');
  const [fbRec, setFbRec] = useState('RECOMMEND');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ interviews: InterviewItem[] }>('/recruiter/interviews')
      .then((res) => setInterviews(res.interviews || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    setError('');
    try {
      await apiRequest(`/recruitment/invitations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMsg(`Interview marked ${status}.`);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filtered = interviews.filter((i) => {
    if (tab === 'ALL') return true;
    if (tab === 'UPCOMING') return ['ACCEPTED', 'SCHEDULED'].includes(i.status);
    return i.status === tab;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="bg-sticky text-ink">Interview Management</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Every conversation, on schedule.
          </h1>
        </div>
        <Link to="/recruiter/invitations/new">
          <Button variant="sticky" size="sm">+ Create Invitation</Button>
        </Link>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <div className="flex flex-wrap gap-2">
        {['ALL', 'UPCOMING', 'PENDING', 'RESCHEDULE_REQUESTED', 'COMPLETED', 'CANCELLED'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full border-2 border-ink px-3.5 py-1 text-xs font-extrabold ${tab === t ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink hover:bg-cream-100'}`}
          >
            {t.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading interviews...</div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-600">No interviews in this tab.</Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((i) => (
            <Card key={i.id} className="space-y-3 bg-cream-50 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-ink">
                    {i.candidate.user.fullName} — {i.roleTitle}
                  </h2>
                  <p className="flex items-center gap-2 text-xs text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-cobalt" />
                    {i.scheduledAt ? new Date(i.scheduledAt).toLocaleString('en-IN') : 'Flexible'} · {i.interviewType} · {i.salaryRange}
                  </p>
                </div>
                <Badge className="bg-sticky text-ink">{i.status.replace(/_/g, ' ')}</Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {['ACCEPTED', 'SCHEDULED'].includes(i.status) && (
                  <Button variant="accent" size="sm" onClick={() => updateStatus(i.id, 'COMPLETED')}>
                    Mark Completed
                  </Button>
                )}
                {i.status !== 'CANCELLED' && i.status !== 'COMPLETED' && (
                  <Button variant="destructive" size="sm" onClick={() => updateStatus(i.id, 'CANCELLED')}>
                    Cancel
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setFeedbackFor(feedbackFor === i.id ? null : i.id)}>
                  Add Private Feedback
                </Button>
                <Link to={`/recruiter/messages?invitation=${i.id}`}>
                  <Button variant="outline" size="sm"><MessageSquare className="h-3.5 w-3.5" /> Message</Button>
                </Link>
              </div>

              {feedbackFor === i.id && (
                <div className="space-y-2 rounded-xl border-2 border-ink bg-white p-4 text-xs">
                  <p className="font-extrabold text-ink">Private Interviewer Feedback (hidden from candidate)</p>
                  <Textarea placeholder="Overall technical & role evaluation..." value={fbOverall} onChange={(e) => setFbOverall(e.target.value)} />
                  <div className="flex flex-wrap gap-2">
                    <Select value={fbRec} onChange={(e) => setFbRec(e.target.value)} className="max-w-xs">
                      <option value="STRONGLY_RECOMMEND">Strongly Recommend</option>
                      <option value="RECOMMEND">Recommend</option>
                      <option value="FURTHER_EVALUATION">Further Evaluation</option>
                      <option value="DO_NOT_RECOMMEND">Do Not Recommend</option>
                    </Select>
                    <Button
                      variant="navy"
                      size="sm"
                      onClick={async () => {
                        await apiRequest(`/recruiter/interviews/${i.id}/feedback`, {
                          method: 'POST',
                          body: JSON.stringify({ overall: fbOverall, recommendation: fbRec }),
                        });
                        setFbOverall('');
                        setFeedbackFor(null);
                        setMsg('Private interview feedback saved.');
                        load();
                      }}
                    >
                      Save Feedback
                    </Button>
                  </div>
                </div>
              )}

              {i.feedback?.length > 0 && (
                <div className="space-y-1.5 border-t border-ink/15 pt-3 text-xs">
                  {i.feedback.map((f) => (
                    <div key={f.id} className="rounded-lg border border-ink/15 bg-white px-3 py-2">
                      <span className="font-extrabold text-ink">{f.authorName}</span> · <span className="font-bold text-cobalt">{f.recommendation}</span>
                      <p className="text-slate-600">{f.overall}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
