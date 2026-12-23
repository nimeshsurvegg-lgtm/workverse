import { useEffect, useState } from 'react';
import { CalendarDays, Check, EyeOff, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface ModerationResponse {
  reports: Array<{
    id: string;
    targetType: string;
    reason: string;
    status: string;
    createdAt: string;
    reporter: { fullName: string };
  }>;
  disputes: Array<{
    id: string;
    reason: string;
    description: string;
    status: string;
    resolution?: string | null;
    raisedBy: { fullName: string };
    booking: { bookingRef?: string | null; totalPrice: number; status: string };
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    moderationStatus: string;
    user: { fullName: string };
    workspace: { name: string; city: string };
  }>;
  events: Array<{
    id: string;
    title: string;
    city: string;
    category: string;
    eventDate: string;
    organizer: { fullName: string };
    _count: { registrations: number };
  }>;
}

export function AdminModerationPage() {
  const [tab, setTab] = useState<'REPORTS' | 'DISPUTES' | 'REVIEWS' | 'EVENTS'>('REPORTS');
  const [data, setData] = useState<ModerationResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    const res = await apiRequest<ModerationResponse>('/admin/moderation/overview');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const resolveReport = async (id: string, status: 'RESOLVED' | 'DISMISSED') => {
    await apiRequest(`/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setNotice(`Report marked ${status}.`);
    load();
  };

  const moderateReview = async (id: string, moderationStatus: 'VISIBLE' | 'HIDDEN' | 'REMOVED') => {
    await apiRequest(`/admin/moderation/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        moderationStatus,
        reason: `Moderator action: ${moderationStatus} after policy review.`,
      }),
    });
    setNotice(`Review status set to ${moderationStatus}.`);
    load();
  };

  const resolveDispute = async (id: string) => {
    await apiRequest(`/admin/moderation/disputes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'RESOLVED',
        resolution: 'Reviewed evidence; financial refunds routed through Financial Operations.',
      }),
    });
    setNotice('Dispute resolved and logged.');
    load();
  };

  return (
    <AdminShell
      screenNumber="56"
      title="Marketplace Moderation"
      subtitle="Protect marketplace quality, investigate reports and disputes, and enforce documented policy standards."
    >
      {notice && (
        <div className="mb-4 rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
          {notice}
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {[
          ['REPORTS', `Reports (${data?.reports.length || 0})`],
          ['DISPUTES', `Disputes (${data?.disputes.length || 0})`],
          ['REVIEWS', `Reviews (${data?.reviews.length || 0})`],
          ['EVENTS', `Events (${data?.events.length || 0})`],
        ].map(([k, lbl]) => (
          <Button
            key={k}
            size="sm"
            variant={tab === k ? 'navy' : 'outline'}
            onClick={() => setTab(k as typeof tab)}
          >
            {lbl}
          </Button>
        ))}
      </div>

      {data && tab === 'REPORTS' && (
        <div className="space-y-3">
          {data.reports.length === 0 ? (
            <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              No moderation reports in the queue.
            </Card>
          ) : (
            data.reports.map((rep) => (
              <Card key={rep.id} className="border-2 border-navy-900 bg-white p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-amber-600" />
                      <span className="font-bold text-navy-900">{rep.targetType}</span>
                      <Badge variant={rep.status === 'OPEN' ? 'destructive' : 'warning'}>
                        {rep.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-700">{rep.reason}</p>
                    <p className="mt-1 text-slate-400">
                      Reporter identity restricted · {new Date(rep.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  {rep.status === 'OPEN' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="navy" onClick={() => resolveReport(rep.id, 'RESOLVED')}>
                        <Check className="h-3 w-3" /> Resolve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => resolveReport(rep.id, 'DISMISSED')}>
                        Dismiss
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {data && tab === 'DISPUTES' && (
        <div className="space-y-3">
          {data.disputes.length === 0 ? (
            <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              No booking disputes recorded.
            </Card>
          ) : (
            data.disputes.map((d) => (
              <Card key={d.id} className="border-2 border-navy-900 bg-white p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy-900">
                        {d.reason} · {d.booking.bookingRef || 'Booking'}
                      </span>
                      <Badge variant={d.status === 'OPEN' ? 'destructive' : 'success'}>
                        {d.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-700">{d.description}</p>
                    <p className="mt-1 text-slate-500">
                      Raised by {d.raisedBy.fullName} · Value: ₹{d.booking.totalPrice.toLocaleString('en-IN')}
                    </p>
                    {d.resolution && (
                      <p className="mt-1 font-medium text-emerald-700">Resolution: {d.resolution}</p>
                    )}
                  </div>
                  {d.status !== 'RESOLVED' && (
                    <Button size="sm" variant="navy" onClick={() => resolveDispute(d.id)}>
                      Resolve Case
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {data && tab === 'REVIEWS' && (
        <div className="space-y-3">
          {data.reviews.length === 0 ? (
            <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              No reviews to moderate.
            </Card>
          ) : (
            data.reviews.map((r) => (
              <Card key={r.id} className="border-2 border-navy-900 bg-white p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy-900">
                        {r.workspace.name} ({r.rating}/5)
                      </span>
                      <Badge variant={r.moderationStatus === 'VISIBLE' ? 'success' : 'warning'}>
                        {r.moderationStatus}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-700">{r.comment}</p>
                    <p className="mt-1 text-slate-400">
                      By {r.user.fullName} · {r.workspace.city}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {r.moderationStatus !== 'VISIBLE' && (
                      <Button size="sm" variant="outline" onClick={() => moderateReview(r.id, 'VISIBLE')}>
                        <RotateCcw className="h-3 w-3" /> Restore
                      </Button>
                    )}
                    {r.moderationStatus !== 'HIDDEN' && (
                      <Button size="sm" variant="outline" onClick={() => moderateReview(r.id, 'HIDDEN')}>
                        <EyeOff className="h-3 w-3" /> Hide
                      </Button>
                    )}
                    {r.moderationStatus !== 'REMOVED' && (
                      <Button size="sm" variant="destructive" onClick={() => moderateReview(r.id, 'REMOVED')}>
                        <Trash2 className="h-3 w-3" /> Remove
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {data && tab === 'EVENTS' && (
        <div className="space-y-3">
          {data.events.map((ev) => (
            <Card key={ev.id} className="border-2 border-navy-900 bg-white p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-cobalt-600" />
                    <span className="font-bold text-navy-900">{ev.title}</span>
                    <Badge variant="outline">{ev.category}</Badge>
                  </div>
                  <p className="mt-1 text-slate-600">
                    {ev.city} · Organizer: {ev.organizer.fullName} · {ev._count.registrations} registered ·{' '}
                    {new Date(ev.eventDate).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <Badge variant="success">Published</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
