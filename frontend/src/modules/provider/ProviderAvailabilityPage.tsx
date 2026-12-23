import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2, Save } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface WsRules {
  id: string;
  name: string;
  city: string;
  openingHours: string;
  sameDayCutoff: string;
  bufferMinutes: number;
  graceMinutes: number;
  overtimeRatePerHour: number;
  fullRefundHoursBefore: number;
  partialRefundPercent: number;
}

export function ProviderAvailabilityPage() {
  const [workspaces, setWorkspaces] = useState<WsRules[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiRequest<{ workspaces: WsRules[] }>('/deskshare/workspaces/mine')
      .then((res) => setWorkspaces(res.workspaces || []))
      .finally(() => setLoading(false));
  }, []);

  const updateField = (id: string, key: keyof WsRules, val: string | number) => {
    setWorkspaces((prev) => prev.map((w) => (w.id === id ? { ...w, [key]: val } : w)));
  };

  const save = async (w: WsRules) => {
    await apiRequest(`/provider/availability/${w.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        openingHours: w.openingHours,
        sameDayCutoff: w.sameDayCutoff,
        bufferMinutes: Number(w.bufferMinutes),
        graceMinutes: Number(w.graceMinutes),
        overtimeRatePerHour: Number(w.overtimeRatePerHour),
        fullRefundHoursBefore: Number(w.fullRefundHoursBefore),
        partialRefundPercent: Number(w.partialRefundPercent),
      }),
    });
    setMsg(`Saved operating rules for ${w.name}. Applies to future bookings only.`);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Availability &amp; Pricing</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Set your schedule. Control your pricing.
        </h1>
        <p className="text-xs text-slate-600">Changes apply only to new future bookings; confirmed snapshots remain protected.</p>
      </div>

      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading rules...</div>
      ) : workspaces.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-600">No workspaces configured yet.</Card>
      ) : (
        workspaces.map((w) => (
          <Card key={w.id} className="space-y-4 bg-cream-50 p-6">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-cobalt" />
              <h2 className="font-display text-xl font-extrabold text-ink">{w.name} ({w.city})</h2>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-bold text-ink">Operating Hours (IST)</label>
                <Input value={w.openingHours} onChange={(e) => updateField(w.id, 'openingHours', e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block font-bold text-ink">Same-Day Cutoff</label>
                <Input value={w.sameDayCutoff} onChange={(e) => updateField(w.id, 'sameDayCutoff', e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block font-bold text-ink">Buffer Minutes</label>
                <Input type="number" value={w.bufferMinutes} onChange={(e) => updateField(w.id, 'bufferMinutes', Number(e.target.value))} />
              </div>
              <div>
                <label className="mb-1 block font-bold text-ink">Late Grace (mins)</label>
                <Input type="number" value={w.graceMinutes} onChange={(e) => updateField(w.id, 'graceMinutes', Number(e.target.value))} />
              </div>
              <div>
                <label className="mb-1 block font-bold text-ink">Overtime Rate (₹/hr)</label>
                <Input type="number" value={w.overtimeRatePerHour} onChange={(e) => updateField(w.id, 'overtimeRatePerHour', Number(e.target.value))} />
              </div>
              <div>
                <label className="mb-1 block font-bold text-ink">Full Refund Hrs Before</label>
                <Input type="number" value={w.fullRefundHoursBefore} onChange={(e) => updateField(w.id, 'fullRefundHoursBefore', Number(e.target.value))} />
              </div>
            </div>

            <Button variant="navy" size="sm" onClick={() => save(w)}>
              <Save className="h-4 w-4" /> Save Operating Rules
            </Button>
          </Card>
        ))
      )}
    </div>
  );
}
