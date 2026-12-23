import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Briefcase, Eye, FileText, Loader2, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface TimelineItem {
  id: string;
  category: 'INTERVIEW' | 'VISIBILITY' | 'DOCUMENT' | 'PROFILE';
  title: string;
  detail: string;
  timestamp: string;
  link: string;
}

export function CandidateActivityPage() {
  const [filter, setFilter] = useState('ALL');
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ timeline: TimelineItem[] }>('/candidate/activity')
      .then((res) => setTimeline(res.timeline || []))
      .finally(() => setLoading(false));
  }, []);

  const iconFor = (cat: string) => {
    if (cat === 'INTERVIEW') return Briefcase;
    if (cat === 'VISIBILITY') return Eye;
    if (cat === 'DOCUMENT') return FileText;
    return ShieldCheck;
  };

  const filtered = filter === 'ALL' ? timeline : timeline.filter((t) => t.category === filter);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Career Activity</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Your chronological career timeline
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Real recorded invitations, visibility events, document uploads, and profile updates.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'INTERVIEW', 'VISIBILITY', 'DOCUMENT', 'PROFILE'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`rounded-full border-2 border-ink px-3.5 py-1 text-xs font-extrabold ${
              filter === cat ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink hover:bg-cream-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading activity...
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-600">
          <Activity className="mx-auto mb-2 h-6 w-6 text-slate-400" />
          No career activity recorded for this filter yet.
        </Card>
      ) : (
        <div className="space-y-3 border-l-2 border-ink/25 pl-5">
          {filtered.map((item) => {
            const Icon = iconFor(item.category);
            return (
              <Link
                key={item.id}
                to={item.link}
                className="relative block rounded-2xl border-2 border-ink bg-cream-50 p-4 shadow-brutal-sm transition-all hover:bg-white"
              >
                <span className="absolute -left-[31px] top-4 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink bg-sticky">
                  <Icon className="h-3 w-3 text-ink" />
                </span>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-sm font-extrabold text-ink">{item.title}</p>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {new Date(item.timestamp).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{item.detail}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
