import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency } from '@/utils/format';

interface ProviderBooking {
  id: string;
  bookingRef: string | null;
  deskLabel: string | null;
  bookingDate: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  currency: string;
  status: string;
  user: { fullName: string };
  payment: { status: string; provider: string } | null;
  disputes: { id: string; reason: string; status: string }[];
  listing: { title: string; workspace: { name: string; city: string } };
}

export function ProviderBookingsPage() {
  const [tab, setTab] = useState('ALL');
  const [rows, setRows] = useState<ProviderBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ bookings: ProviderBooking[] }>('/provider/bookings')
      .then((res) => setRows(res.bookings || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = rows.filter((b) => {
    if (tab === 'ALL') return true;
    if (tab === 'DISPUTED') return b.disputes.length > 0 || b.status === 'DISPUTED';
    return b.status === tab;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Booking Management</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">Every booking, under control.</h1>
        <p className="text-xs text-slate-600">Booking status and payment status remain strictly separate.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'DISPUTED'].map((t) => (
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
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading bookings...</div>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="border-b-2 border-ink bg-cream-100 font-display font-extrabold">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Workspace / Desk</th>
                <th className="px-4 py-3">Date &amp; Slot</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Booking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 bg-white">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No bookings match this filter.</td></tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-mono font-bold text-slate-600">{b.bookingRef || b.id.slice(0, 8)}</td>
                    <td className="px-4 py-3 font-bold text-ink">{b.user.fullName}</td>
                    <td className="px-4 py-3">{b.listing.workspace.name} · <strong>{b.deskLabel || b.listing.title}</strong></td>
                    <td className="px-4 py-3">{new Date(b.bookingDate).toLocaleDateString('en-IN')} · {b.startTime}–{b.endTime}</td>
                    <td className="px-4 py-3 font-bold">{formatCurrency(b.totalPrice, b.currency)}</td>
                    <td className="px-4 py-3"><Badge variant="cobalt">{b.payment?.status || 'PENDING'}</Badge></td>
                    <td className="px-4 py-3"><Badge className="bg-sticky text-ink">{b.status}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
