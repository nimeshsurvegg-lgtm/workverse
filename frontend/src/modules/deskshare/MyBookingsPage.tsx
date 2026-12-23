import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Loader2, MapPin, Printer, XCircle } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QrCodeDisplay, printDeskPassPdf } from '@/components/QrCodeDisplay';
import { formatCurrency } from '@/utils/format';

interface BookingItem {
  id: string;
  bookingRef: string | null;
  checkInCode: string | null;
  bookingDate: string;
  startTime: string;
  endTime: string;
  deskLabel: string | null;
  floorName: string | null;
  totalPrice: number;
  currency: string;
  status: string;
  payment?: { status: string; provider: string } | null;
  listing: {
    id: string;
    title: string;
    workspace: { id: string; name: string; address: string; city: string };
  };
}

export function MyBookingsPage() {
  const [tab, setTab] = useState<'ALL' | 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ bookings: BookingItem[] }>('/deskshare/bookings/mine')
      .then((res) => setBookings(res.bookings || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (id: string) => {
    setBusyId(id);
    setError('');
    setMsg('');
    try {
      await apiRequest(`/deskshare/bookings/${id}/cancel`, { method: 'PATCH' });
      setMsg('Booking cancelled. Demo refund eligibility updated per stored policy.');
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = bookings.filter((b) => {
    if (tab === 'ALL') return true;
    if (tab === 'UPCOMING') return ['CONFIRMED', 'PENDING', 'HELD'].includes(b.status);
    if (tab === 'ACTIVE') return b.status === 'CHECKED_IN';
    if (tab === 'COMPLETED') return ['COMPLETED', 'CHECKED_OUT'].includes(b.status);
    if (tab === 'CANCELLED') return ['CANCELLED', 'REFUNDED'].includes(b.status);
    return true;
  });

  const upcomingCount = bookings.filter((b) => ['CONFIRMED', 'PENDING', 'HELD'].includes(b.status)).length;
  const activeCount = bookings.filter((b) => b.status === 'CHECKED_IN').length;
  const completedCount = bookings.filter((b) => ['COMPLETED', 'CHECKED_OUT'].includes(b.status)).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="bg-sticky text-ink">My Bookings &amp; Passes</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Your workspace, all in one place.
          </h1>
        </div>
        <Link to="/deskshare">
          <Button variant="navy" size="sm">+ Book a Desk</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Upcoming', count: upcomingCount },
          { label: 'Active (Checked In)', count: activeCount },
          { label: 'Completed', count: completedCount },
        ].map((m) => (
          <Card key={m.label} className="bg-cream-50 p-4">
            <p className="text-[11px] font-bold text-slate-500">{m.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-cobalt">{m.count}</p>
          </Card>
        ))}
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full border-2 border-ink px-3.5 py-1 text-xs font-extrabold ${tab === t ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink hover:bg-cream-100'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading bookings...</div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-600">
          No bookings found in this category.
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <Card key={b.id} className="bg-cream-50 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/15 pb-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-ink">{b.listing.workspace.name}</h2>
                  <p className="flex items-center gap-1 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5" /> {b.listing.workspace.address}, {b.listing.workspace.city}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-xs font-bold text-ink">
                    <Calendar className="h-3.5 w-3.5 text-cobalt" />
                    {new Date(b.bookingDate).toLocaleDateString('en-IN')} · {b.startTime}–{b.endTime} IST
                    {b.deskLabel ? ` · ${b.deskLabel}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-extrabold text-cobalt">{formatCurrency(b.totalPrice, b.currency)}</p>
                  <div className="mt-1 flex flex-wrap justify-end gap-1.5">
                    <Badge className="bg-sticky text-ink">{b.status}</Badge>
                    {b.payment?.status && <Badge variant="cobalt">{b.payment.status}</Badge>}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  {['CONFIRMED', 'CHECKED_IN'].includes(b.status) && b.checkInCode && (
                    <div className="flex items-center gap-3 rounded-xl border-2 border-ink bg-white p-2">
                      <QrCodeDisplay value={b.checkInCode} size={64} alt={`QR Pass ${b.checkInCode}`} />
                      <div>
                        <p className="text-[10px] font-extrabold uppercase text-slate-400">QR Access Pass</p>
                        <p className="font-mono text-sm font-extrabold text-ink">{b.checkInCode}</p>
                        {b.bookingRef && <p className="font-mono text-[10px] text-slate-500">Ref: {b.bookingRef}</p>}
                      </div>
                    </div>
                  )}
                  {!['CONFIRMED', 'CHECKED_IN'].includes(b.status) && b.bookingRef && (
                    <span className="font-mono font-bold text-slate-600">Ref: {b.bookingRef}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {['CONFIRMED', 'CHECKED_IN'].includes(b.status) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        printDeskPassPdf({
                          bookingRef: b.bookingRef || b.id,
                          checkInCode: b.checkInCode || b.bookingRef || b.id,
                          status: b.status,
                          paymentStatus: b.payment?.status || 'DEMO',
                          workspaceName: b.listing.workspace.name,
                          address: b.listing.workspace.address,
                          city: b.listing.workspace.city,
                          floorName: b.floorName || undefined,
                          deskLabel: b.deskLabel || b.listing.title,
                          bookingDate: new Date(b.bookingDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          }),
                          startTime: b.startTime,
                          endTime: b.endTime,
                          totalFormatted: formatCurrency(b.totalPrice, b.currency),
                        })
                      }
                    >
                      <Printer className="h-3.5 w-3.5" /> Print / PDF
                    </Button>
                  )}
                  <Link to={`/deskshare/workspaces/${b.listing.workspace.id}`}>
                    <Button variant="outline" size="sm">View Space</Button>
                  </Link>
                  {['CONFIRMED', 'PENDING'].includes(b.status) && (
                    <Button variant="destructive" size="sm" disabled={busyId === b.id} onClick={() => handleCancel(b.id)}>
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </Button>
                  )}
                  {['COMPLETED', 'CHECKED_OUT'].includes(b.status) && (
                    <Link to={`/deskshare/reviews?workspaceId=${b.listing.workspace.id}`}>
                      <Button variant="sticky" size="sm">Leave Review</Button>
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
