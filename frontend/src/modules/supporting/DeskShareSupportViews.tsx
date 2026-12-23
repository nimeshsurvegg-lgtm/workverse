import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, Calendar, CheckCircle2, MapPin } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { SupportingShell } from './SupportingShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QrCodeDisplay } from '@/components/QrCodeDisplay';
import { HoloTiltCard } from '@/components/CoolEffects';

interface BookingRow {
  id: string;
  bookingRef?: string;
  checkInCode?: string;
  deskLabel?: string;
  floorName?: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  status: string;
  refundStatus: string;
  refundAmount: number;
  accessRevoked?: boolean;
  listing?: { workspace?: { name: string; city: string; address: string } };
  payment?: { status: string; provider: string };
}

function useBookingById(bookingId?: string) {
  const [booking, setBooking] = useState<BookingRow | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiRequest<{ bookings: BookingRow[] }>('/deskshare/bookings/mine')
      .then((r) => {
        const match = (r.bookings || []).find((b) => b.id === bookingId || b.bookingRef === bookingId) || r.bookings?.[0] || null;
        setBooking(match);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [bookingId]);
  return { booking, loading };
}

// Booking Details
export function BookingDetailSupportPage() {
  const { bookingId } = useParams();
  const { booking, loading } = useBookingById(bookingId);

  return (
    <SupportingShell
      screen="72"
      moduleLabel="DeskShare"
      backTo="/deskshare/my-bookings"
      backLabel="Back to My Bookings"
      title="Booking Details"
      subtitle="Single source of truth for your DeskShare reservation, pricing snapshot and access pass."
    >
      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading booking…</Card>
      ) : !booking ? (
        <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Booking not found for this account.
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="border-2 border-navy-900 bg-white p-6 lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-cobalt-700">{booking.bookingRef || booking.id.slice(0, 8)}</p>
                <h2 className="font-display text-2xl font-extrabold text-navy-900">
                  {booking.listing?.workspace?.name || 'Workspace Booking'}
                </h2>
                <p className="flex items-center gap-1 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5" /> {booking.listing?.workspace?.address}, {booking.listing?.workspace?.city}
                </p>
              </div>
              <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'warning'}>{booking.status}</Badge>
            </div>
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <p className="flex items-center gap-1.5"><Calendar className="h-4 w-4 text-cobalt-700" /> {new Date(booking.bookingDate).toLocaleDateString('en-IN')} · {booking.startTime}–{booking.endTime}</p>
              <p><strong>Seat:</strong> {booking.deskLabel || 'Assigned'} · {booking.floorName || 'Main Floor'}</p>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link to={`/workspace/bookings/${booking.id}/access-pass`}><Button size="sm" variant="navy">Open QR Access Pass</Button></Link>
              <Link to={`/workspace/bookings/${booking.id}/refund`}><Button size="sm" variant="outline">Refund Status</Button></Link>
              <Link to={`/workspace/bookings/${booking.id}/cancellation`}><Button size="sm" variant="destructive">Cancel Booking</Button></Link>
            </div>
          </Card>

          <Card className="border-2 border-navy-900 bg-cream-50 p-5 text-xs space-y-2.5">
            <h3 className="font-display text-base font-bold text-navy-900">Pricing Snapshot</h3>
            <div className="flex justify-between"><span>Total Amount</span><strong>₹{booking.totalPrice.toLocaleString('en-IN')}</strong></div>
            <div className="flex justify-between"><span>Payment Status</span><Badge variant={booking.payment?.status === 'PAID' ? 'success' : 'warning'}>{booking.payment?.status || 'DEMO'}</Badge></div>
            <div className="flex justify-between"><span>Method</span><span>{booking.payment?.provider || 'DEMO_CARD'}</span></div>
            <div className="flex justify-between"><span>Refund Status</span><span>{booking.refundStatus}</span></div>
          </Card>
        </div>
      )}
    </SupportingShell>
  );
}

// Booking Cancellation
export function BookingCancellationPage() {
  const { bookingId } = useParams();
  const { booking } = useBookingById(bookingId);
  const [reason, setReason] = useState('Change of plans');
  const [done, setDone] = useState(false);

  const handleCancel = async () => {
    if (!booking) return;
    await apiRequest(`/deskshare/bookings/${booking.id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
    setDone(true);
  };

  return (
    <SupportingShell
      screen="73"
      moduleLabel="DeskShare"
      backTo={booking ? `/workspace/bookings/${booking.id}` : '/deskshare/my-bookings'}
      backLabel="Back to Booking Details"
      title="Cancel your booking?"
      subtitle="Review cancellation policy and refund eligibility before confirming."
    >
      <Card className="max-w-xl border-2 border-navy-900 bg-white p-6 space-y-4">
        {done ? (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2 font-bold text-emerald-800">
              <CheckCircle2 className="h-5 w-5" /> Cancellation request processed.
            </div>
            <p className="text-xs text-slate-600">
              QR access has been revoked. Refund status is tracked separately under Refund Status (DEMO payments never trigger live bank transfers).
            </p>
            <Link to="/deskshare/my-bookings"><Button size="sm" variant="navy">Return to My Bookings</Button></Link>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-2 rounded-xl border border-amber-400 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Cancelling revokes your QR Access Pass immediately and releases the desk back to availability.
            </div>
            <div className="text-xs">
              <label className="mb-1 block font-bold text-navy-900">Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border-2 border-navy-900 p-2.5"
              >
                <option>Change of plans</option>
                <option>Incorrect booking details</option>
                <option>Workspace issue</option>
                <option>Duplicate booking</option>
                <option>Other</option>
              </select>
            </div>
            <Button variant="destructive" onClick={handleCancel} disabled={!booking}>Confirm Cancellation</Button>
          </>
        )}
      </Card>
    </SupportingShell>
  );
}

// Refund Status
export function BookingRefundStatusPage() {
  const { bookingId } = useParams();
  const { booking } = useBookingById(bookingId);

  return (
    <SupportingShell
      screen="74"
      moduleLabel="DeskShare"
      backTo={booking ? `/workspace/bookings/${booking.id}` : '/deskshare/my-bookings'}
      backLabel="Back to Booking Details"
      title="Refund Status"
      subtitle="Authoritative refund tracking separated from booking status."
    >
      <Card className="max-w-xl border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        {!booking ? (
          <p className="text-slate-500">No booking selected.</p>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-cobalt-700">{booking.bookingRef || booking.id.slice(0, 8)}</span>
              <Badge variant={booking.refundStatus === 'REFUNDED' ? 'success' : 'warning'}>{booking.refundStatus}</Badge>
            </div>
            <p><strong>Amount Paid:</strong> ₹{booking.totalPrice.toLocaleString('en-IN')} ({booking.payment?.status || 'DEMO'})</p>
            <p><strong>Refund Amount:</strong> ₹{booking.refundAmount.toLocaleString('en-IN')}</p>
            <p className="rounded-xl bg-cream-50 p-3 text-slate-600">
              DEMO_CARD bookings are clearly marked DEMO and do not initiate live bank refunds. Contact Support for disputes.
            </p>
            <Link to="/support/tickets/create"><Button size="sm" variant="outline">Open Refund Support Ticket →</Button></Link>
          </>
        )}
      </Card>
    </SupportingShell>
  );
}

// QR Access Pass
export function QrAccessPassPage() {
  const { bookingId } = useParams();
  const { booking } = useBookingById(bookingId);
  const code = booking?.checkInCode || booking?.bookingRef || 'WV-PASS';

  return (
    <SupportingShell
      screen="75"
      moduleLabel="DeskShare"
      backTo={booking ? `/workspace/bookings/${booking.id}` : '/deskshare/my-bookings'}
      backLabel="Back to Booking Details"
      title="WORKVERSE Access Pass"
      subtitle="Present this verifiable QR credential at reception for authorised check-in."
    >
      {!booking ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading access pass…</Card>
      ) : (
        <HoloTiltCard className="mx-auto max-w-md rounded-2xl border-2 border-navy-900 bg-white p-6 text-center shadow-[5px_5px_0_#101828] space-y-4">
          <div className="flex items-center justify-between">
            <Badge variant="navy">WORKVERSE ACCESS PASS</Badge>
            <Badge variant={booking.accessRevoked || booking.status === 'CANCELLED' ? 'destructive' : 'success'}>
              {booking.accessRevoked || booking.status === 'CANCELLED' ? 'REVOKED' : 'ACTIVE'}
            </Badge>
          </div>
          <h2 className="font-display text-xl font-extrabold text-navy-900">
            {booking.listing?.workspace?.name || 'Workspace'}
          </h2>
          <p className="text-xs text-slate-600">
            {booking.floorName || 'Main Floor'} · {booking.deskLabel || 'Seat'} · {new Date(booking.bookingDate).toLocaleDateString('en-IN')} ({booking.startTime}–{booking.endTime})
          </p>
          <div className="flex justify-center py-2">
            <QrCodeDisplay value={code} size={180} />
          </div>
          <p className="font-mono text-xs font-bold tracking-wider text-navy-900">{code}</p>
        </HoloTiltCard>
      )}
    </SupportingShell>
  );
}
