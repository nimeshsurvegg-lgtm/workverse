import { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Loader2, Star } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatCurrency } from '@/utils/format';

interface AnalyticsPayload {
  financial: {
    grossBooked: number;
    capturedPaid: number;
    demoValue: number;
    refunds: number;
    estCommission: number;
    netEstimated: number;
    totalBookings: number;
  };
  deskPerformance: { deskId: string; code: string; workspaceName: string; status: string; bookingCount: number; revenue: number }[];
  reviewsSummary: { avgRating: number | null; totalReviews: number; distribution: { star: number; count: number }[] };
  reviews: { id: string; rating: number; comment: string; providerResponse: string | null; workspaceName: string; authorName: string; createdAt: string }[];
}

export function ProviderAnalyticsReviewsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<AnalyticsPayload>('/provider/analytics')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading provider analytics...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Analytics &amp; Reviews</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Understand your workspace business.
        </h1>
        <p className="text-xs text-slate-600">Captured paid vs. simulated DEMO transactions are strictly separated.</p>
      </div>

      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'Gross Booked Value', value: formatCurrency(data.financial.grossBooked, 'INR') },
          { label: 'Captured Real Paid', value: formatCurrency(data.financial.capturedPaid, 'INR') },
          { label: 'Simulated DEMO Value', value: formatCurrency(data.financial.demoValue, 'INR') },
          { label: 'Est. Commission (10%)', value: formatCurrency(data.financial.estCommission, 'INR') },
          { label: 'Refunds', value: formatCurrency(data.financial.refunds, 'INR') },
          { label: 'Est. Net Payout', value: formatCurrency(data.financial.netEstimated, 'INR') },
        ].map((k) => (
          <Card key={k.label} className="bg-cream-50 p-4">
            <p className="text-[11px] font-bold text-slate-500">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-cobalt">{k.value}</p>
          </Card>
        ))}
      </div>

      {/* Desk Performance */}
      <Card className="overflow-x-auto p-0">
        <div className="flex items-center gap-2 border-b-2 border-ink bg-cream-100 px-5 py-3">
          <BarChart3 className="h-4 w-4 text-cobalt" />
          <h2 className="font-display text-base font-extrabold text-ink">Per-Desk Utilization</h2>
        </div>
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-ink/20 bg-white font-display font-extrabold">
            <tr>
              <th className="px-4 py-3">Desk</th>
              <th className="px-4 py-3">Workspace</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Bookings</th>
              <th className="px-4 py-3">Booked Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 bg-white">
            {data.deskPerformance.map((d) => (
              <tr key={d.deskId}>
                <td className="px-4 py-3 font-extrabold text-ink">{d.code}</td>
                <td className="px-4 py-3">{d.workspaceName}</td>
                <td className="px-4 py-3"><Badge className="bg-cream-100 text-ink">{d.status}</Badge></td>
                <td className="px-4 py-3 font-bold">{d.bookingCount}</td>
                <td className="px-4 py-3 font-bold text-cobalt">{formatCurrency(d.revenue, 'INR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Customer Reviews */}
      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <Star className="h-5 w-5 text-amber-500" /> Verified Customer Reviews ({data.reviewsSummary.totalReviews})
          </h2>
          {data.reviewsSummary.avgRating !== null && (
            <Badge className="bg-sticky text-ink">Avg {data.reviewsSummary.avgRating}/5</Badge>
          )}
        </div>
        {data.reviews.length === 0 ? (
          <p className="text-xs text-slate-500">No verified customer reviews yet.</p>
        ) : (
          data.reviews.map((r) => (
            <div key={r.id} className="space-y-2 rounded-xl border-2 border-ink/15 bg-cream-50 p-4 text-xs">
              <div className="flex justify-between font-bold text-ink">
                <span>{r.rating}/5 · {r.authorName} — {r.workspaceName}</span>
                <span className="text-slate-500">{new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
              </div>
              <p className="text-slate-700">{r.comment}</p>
              {r.providerResponse ? (
                <p className="rounded-lg border border-ink/15 bg-white p-2 text-ink">
                  <strong>Your response:</strong> {r.providerResponse}
                </p>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="Write a polite response..."
                    value={replyText[r.id] || ''}
                    onChange={(e) => setReplyText({ ...replyText, [r.id]: e.target.value })}
                  />
                  <Button
                    size="sm"
                    variant="navy"
                    onClick={async () => {
                      if (!replyText[r.id]?.trim()) return;
                      await apiRequest(`/deskshare/reviews/${r.id}/respond`, {
                        method: 'POST',
                        body: JSON.stringify({ response: replyText[r.id].trim() }),
                      });
                      setMsg('Response published.');
                      load();
                    }}
                  >
                    Reply
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
