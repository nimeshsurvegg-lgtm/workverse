import React, { useEffect, useState } from 'react';
import { CheckCircle2, History, QrCode } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface VerifiedBooking {
  id: string;
  bookingRef: string | null;
  checkInCode: string | null;
  customerName: string;
  workspaceName: string;
  city: string;
  deskLabel: string;
  floorName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: string;
  paymentStatus: string;
}

interface AccessLog {
  id: string;
  eventType: string;
  createdAt: string;
  booking: { bookingRef: string | null; deskLabel: string | null; user: { fullName: string }; listing: { workspace: { name: string } } };
}

export function ProviderCheckInPage() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<{ valid: boolean; statusLabel: string; booking?: VerifiedBooking } | null>(null);
  const [history, setHistory] = useState<AccessLog[]>([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadHistory = () => {
    apiRequest<{ events: AccessLog[] }>('/provider/access/history')
      .then((res) => setHistory(res.events || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setResult(null);
    try {
      const res = await apiRequest<{ valid: boolean; statusLabel: string; booking: VerifiedBooking }>('/provider/access/verify', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setResult(res);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const checkIn = async () => {
    if (!result?.booking) return;
    try {
      await apiRequest(`/deskshare/bookings/${result.booking.id}/checkin`, {
        method: 'POST',
        body: JSON.stringify({ checkInCode: result.booking.checkInCode || code }),
      });
      setMsg(`Checked in ${result.booking.customerName} at ${result.booking.deskLabel}!`);
      setResult(null);
      loadHistory();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const checkOut = async () => {
    if (!result?.booking) return;
    try {
      await apiRequest(`/ops/bookings/${result.booking.id}/checkout`, { method: 'POST' });
      setMsg(`Checked out ${result.booking.customerName}. Late-exit rules evaluated server-side.`);
      setResult(null);
      loadHistory();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Check-In &amp; Access</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Verify. Welcome. Keep every entry accountable.
        </h1>
        <p className="text-xs text-slate-600">
          Enter a booking reference (e.g. <code>WV-MUM-A104</code>) or QR pass code (e.g.{' '}
          <code>WV-CHK-A104</code>). Camera scanning requires HTTPS mobile device permissions.
        </p>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 bg-cream-50 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <QrCode className="h-5 w-5 text-cobalt" /> Pass / Reference Verification
          </h2>
          <form onSubmit={verify} className="space-y-3">
            <Input
              required
              placeholder="WV-MUM-A104 or WV-CHK-A104"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <Button type="submit" variant="navy" className="w-full">Verify Access Pass</Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-extrabold text-ink">Verification Result</h2>
          {!result?.booking ? (
            <p className="mt-4 text-xs text-slate-500">Enter a code on the left to validate reservation eligibility.</p>
          ) : (
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-extrabold text-ink">{result.booking.customerName}</span>
                <Badge className={result.valid ? 'bg-mint text-ink' : 'bg-red-100 text-red-700'}>{result.statusLabel}</Badge>
              </div>
              <p>{result.booking.workspaceName} · <strong>{result.booking.deskLabel}</strong> ({result.booking.floorName})</p>
              <p>{new Date(result.booking.bookingDate).toLocaleDateString('en-IN')} · {result.booking.startTime}–{result.booking.endTime} IST</p>
              <p>Payment: <strong>{result.booking.paymentStatus}</strong></p>

              <div className="flex gap-2 pt-2">
                {result.booking.status === 'CONFIRMED' && (
                  <Button variant="sticky" size="sm" onClick={checkIn}>Confirm Entry (Check In)</Button>
                )}
                {result.booking.status === 'CHECKED_IN' && (
                  <Button variant="navy" size="sm" onClick={checkOut}>Confirm Exit (Check Out)</Button>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <History className="h-5 w-5 text-cobalt" /> Recent Access History
        </h2>
        <div className="mt-3 space-y-2 text-xs">
          {history.length === 0 ? (
            <p className="text-slate-500">No check-in/out events logged yet.</p>
          ) : (
            history.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/15 bg-cream-50 px-3 py-2">
                <span><strong>{h.eventType}</strong> · {h.booking.user.fullName} ({h.booking.bookingRef || h.booking.deskLabel})</span>
                <span className="text-slate-500">{new Date(h.createdAt).toLocaleString('en-IN')}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
