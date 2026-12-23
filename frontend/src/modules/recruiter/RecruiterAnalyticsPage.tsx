import { useEffect, useState } from 'react';
import { BarChart3, Download, Loader2 } from 'lucide-react';
import { apiRequest, getToken } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface AnalyticsPayload {
  kpis: {
    candidatesViewed: number;
    shortlisted: number;
    invitationsSent: number;
    acceptanceRate: number | null;
    interviewsScheduled: number;
    completionRate: number | null;
    selected: number;
  };
  funnel: { stage: string; count: number }[];
  roleBreakdown: { roleId: string; title: string; department: string; location: string; invited: number; accepted: number }[];
  hasData: boolean;
}

export function RecruiterAnalyticsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AnalyticsPayload>('/recruiter/analytics')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = async () => {
    const token = getToken();
    const res = await fetch('/api/recruiter/analytics/export', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workverse-recruitment-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !data) {
    return (
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Aggregating real analytics...
      </div>
    );
  }

  const maxFunnel = Math.max(1, ...data.funnel.map((f) => f.count));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="bg-sticky text-ink">Recruitment Analytics</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Understand the performance behind every hire.
          </h1>
          <p className="text-xs text-slate-600">Real database aggregations — zero invented percentages.</p>
        </div>
        <Button variant="navy" size="sm" onClick={exportCsv}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Profiles Viewed', value: data.kpis.candidatesViewed },
          { label: 'Shortlisted', value: data.kpis.shortlisted },
          { label: 'Invitations Sent', value: data.kpis.invitationsSent },
          { label: 'Acceptance Rate', value: data.kpis.acceptanceRate !== null ? `${data.kpis.acceptanceRate}%` : '—' },
          { label: 'Interviews Scheduled', value: data.kpis.interviewsScheduled },
          { label: 'Completion Rate', value: data.kpis.completionRate !== null ? `${data.kpis.completionRate}%` : '—' },
          { label: 'Selected', value: data.kpis.selected },
        ].map((k) => (
          <Card key={k.label} className="bg-cream-50 p-4">
            <p className="text-[11px] font-bold text-slate-500">{k.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-cobalt">{k.value}</p>
          </Card>
        ))}
      </div>

      <Card className="space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <BarChart3 className="h-5 w-5 text-cobalt" /> Recruitment Funnel
        </h2>
        <div className="space-y-3">
          {data.funnel.map((f) => (
            <div key={f.stage} className="space-y-1 text-xs">
              <div className="flex justify-between font-bold text-ink">
                <span>{f.stage}</span>
                <span>{f.count}</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full border border-ink/20 bg-cream-100">
                <div
                  className="h-full rounded-full bg-cobalt transition-all"
                  style={{ width: `${Math.round((f.count / maxFunnel) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[550px] text-left text-xs">
          <thead className="border-b-2 border-ink bg-cream-100 font-display font-extrabold">
            <tr>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Invited</th>
              <th className="px-4 py-3">Accepted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 bg-white">
            {data.roleBreakdown.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">No job roles created yet.</td></tr>
            ) : (
              data.roleBreakdown.map((r) => (
                <tr key={r.roleId}>
                  <td className="px-4 py-3 font-bold text-ink">{r.title}</td>
                  <td className="px-4 py-3">{r.department}</td>
                  <td className="px-4 py-3">{r.location}</td>
                  <td className="px-4 py-3 font-bold">{r.invited}</td>
                  <td className="px-4 py-3 font-bold text-emerald-700">{r.accepted}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
