import { useEffect, useState } from 'react';
import { BarChart3, Loader2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency } from '@/utils/format';

interface CompanyAnalytics {
  recruitment: {
    shortlisted: number;
    pipelineTotal: number;
    invitationsSent: number;
    accepted: number;
    completed: number;
  };
  workspace: {
    totalOffices: number;
    totalDesks: number;
    totalBookings: number;
    paidRevenue: number;
    demoRevenue: number;
  };
  locations: { id: string; name: string; city: string; totalDesks: number; bookingsCount: number; demoRevenue: number; paidRevenue: number }[];
}

export function CompanyAnalyticsPage() {
  const [data, setData] = useState<CompanyAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<CompanyAnalytics>('/company/analytics')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading business analytics...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Business Analytics</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          See the bigger picture.
        </h1>
        <p className="text-xs text-slate-600">
          Real database figures across hiring activity and workspace utilization — kept separately labelled.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 bg-cream-50 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <BarChart3 className="h-5 w-5 text-cobalt" /> Recruitment Performance
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            {[
              { label: 'Shortlisted', value: data.recruitment.shortlisted },
              { label: 'Invitations Sent', value: data.recruitment.invitationsSent },
              { label: 'Accepted', value: data.recruitment.accepted },
              { label: 'Completed', value: data.recruitment.completed },
              { label: 'Active Pipeline', value: data.recruitment.pipelineTotal },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-ink/20 bg-white p-3">
                <p className="text-slate-500">{k.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-ink">{k.value}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4 bg-cream-50 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <BarChart3 className="h-5 w-5 text-cobalt" /> Workspace Financial Summary
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            {[
              { label: 'Offices', value: data.workspace.totalOffices },
              { label: 'Total Desks', value: data.workspace.totalDesks },
              { label: 'Bookings', value: data.workspace.totalBookings },
              { label: 'Captured Paid', value: formatCurrency(data.workspace.paidRevenue, 'INR') },
              { label: 'Simulated DEMO', value: formatCurrency(data.workspace.demoRevenue, 'INR') },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-ink/20 bg-white p-3">
                <p className="text-slate-500">{k.label}</p>
                <p className="mt-1 font-display text-xl font-extrabold text-cobalt">{k.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="border-b-2 border-ink bg-cream-100 px-5 py-3">
          <h2 className="font-display text-base font-extrabold text-ink">Location Comparison</h2>
        </div>
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-ink/20 bg-white font-display font-extrabold">
            <tr>
              <th className="px-5 py-3">Location</th>
              <th className="px-5 py-3">City</th>
              <th className="px-5 py-3">Desks</th>
              <th className="px-5 py-3">Bookings</th>
              <th className="px-5 py-3">Paid</th>
              <th className="px-5 py-3">DEMO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 bg-white">
            {data.locations.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-6 text-center text-slate-500">No company office locations linked yet.</td></tr>
            ) : (
              data.locations.map((loc) => (
                <tr key={loc.id}>
                  <td className="px-5 py-3 font-bold text-ink">{loc.name}</td>
                  <td className="px-5 py-3">{loc.city}</td>
                  <td className="px-5 py-3">{loc.totalDesks}</td>
                  <td className="px-5 py-3 font-bold">{loc.bookingsCount}</td>
                  <td className="px-5 py-3 font-bold text-emerald-700">{formatCurrency(loc.paidRevenue, 'INR')}</td>
                  <td className="px-5 py-3 font-bold text-cobalt">{formatCurrency(loc.demoRevenue, 'INR')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
