import React, { useEffect, useState } from 'react';
import { Car, CheckCircle2, ShieldAlert, UserPlus, Wifi, Zap } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { SupportingShell } from '@/modules/supporting/SupportingShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

interface OpsOverview {
  workspaces: Array<{ id: string; name: string; city: string }>;
  selectedWorkspace: { id: string; name: string; city: string } | null;
  occupancy: {
    totalDesks: number;
    availableNow: number;
    occupiedNow: number;
    reservedOrBooked: number;
    maintenanceOrBlocked: number;
    desks: Array<{ id: string; code: string; zone: string; status: string }>;
  } | null;
  facility: {
    bookingPolicy: string;
    earlyCheckInAllowed: boolean;
    earlyCheckInMinutes: number;
    extensionAllowed: boolean;
    waitlistOfferMinutes: number;
    wifiAvailable: boolean;
    wifiSpeedMbps?: number;
    wifiDeviceLimit: number;
    wifiAccessMethod: string;
    wifiManualNote?: string;
    powerAvailable: boolean;
    powerBackupAvailable: boolean;
  } | null;
  waitlists: Array<{ id: string; status: string; requestedDate: string; startTime: string; endTime: string }>;
  visitors: Array<{ id: string; visitorName: string; visitorContact: string; purpose: string; passCode: string; status: string; visitDate: string }>;
  parking: Array<{ id: string; code: string; vehicleType: string; pricePerDay: number; isIncluded: boolean }>;
  incidents: Array<{ id: string; category: string; description: string; status: string; createdAt: string }>;
}

export function AdvancedDeskOpsPage() {
  const [data, setData] = useState<OpsOverview | null>(null);
  const [tab, setTab] = useState<'OCCUPANCY' | 'FACILITIES' | 'VISITORS' | 'PARKING' | 'NETWORK'>('OCCUPANCY');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [visitorForm, setVisitorForm] = useState({
    visitorName: '',
    visitorContact: '',
    purpose: 'Client meeting',
    visitDate: new Date().toISOString().slice(0, 10),
  });
  const [parkingForm, setParkingForm] = useState({ code: '', vehicleType: 'CAR', pricePerDay: 150 });
  const [incidentForm, setIncidentForm] = useState({ category: 'SUSPICIOUS_TRAFFIC', description: '' });

  const load = async (workspaceId?: string) => {
    const qs = workspaceId ? `?workspaceId=${workspaceId}` : '';
    const res = await apiRequest<OpsOverview>(`/deskops/overview${qs}`);
    setData(res);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const flash = (msg: string) => {
    setError('');
    setNotice(msg);
  };

  const wsId = data?.selectedWorkspace?.id;

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsId || !data?.facility) return;
    try {
      await apiRequest(`/deskops/facility/${wsId}`, {
        method: 'PUT',
        body: JSON.stringify(data.facility),
      });
      flash('Booking policy, Wi-Fi & power facility configuration saved.');
      load(wsId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save configuration.');
    }
  };

  const handleCreateVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsId) return;
    try {
      const res = await apiRequest<{ pass: { passCode: string } }>('/deskops/visitors', {
        method: 'POST',
        body: JSON.stringify({ ...visitorForm, workspaceId: wsId }),
      });
      flash(`Visitor QR pass issued: ${res.pass.passCode}`);
      setVisitorForm({ ...visitorForm, visitorName: '', visitorContact: '' });
      load(wsId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue visitor pass.');
    }
  };

  const handleVisitorStatus = async (id: string, status: 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED') => {
    try {
      await apiRequest(`/deskops/visitors/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      flash(`Visitor status updated to ${status}.`);
      load(wsId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleAddParking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsId) return;
    try {
      await apiRequest('/deskops/parking', {
        method: 'POST',
        body: JSON.stringify({ ...parkingForm, workspaceId: wsId }),
      });
      flash(`Parking slot ${parkingForm.code.toUpperCase()} added.`);
      setParkingForm({ code: '', vehicleType: 'CAR', pricePerDay: 150 });
      load(wsId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add parking slot.');
    }
  };

  const handleReportIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsId) return;
    try {
      await apiRequest('/deskops/network-incidents', {
        method: 'POST',
        body: JSON.stringify({ ...incidentForm, workspaceId: wsId }),
      });
      flash('Guest network incident logged and audited.');
      setIncidentForm({ category: 'SUSPICIOUS_TRAFFIC', description: '' });
      load(wsId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to report incident.');
    }
  };

  return (
    <SupportingShell
      screen="OPS"
      moduleLabel="DeskShare Operations"
      backTo="/provider/dashboard"
      backLabel="Back to Provider Portal"
      title="Advanced DeskShare Operations"
      subtitle="Live occupancy, booking policies, visitor passes, optional parking, Wi-Fi/power facilities and guest network incidents."
      actions={
        data && data.workspaces.length > 1 ? (
          <Select
            value={wsId || ''}
            onChange={(e) => load(e.target.value)}
            className="min-h-[40px] w-full py-2 md:w-auto md:min-w-[270px]"
          >
            {data.workspaces.map((w) => (
              <option key={w.id} value={w.id}>{w.name} ({w.city})</option>
            ))}
          </Select>
        ) : undefined
      }
    >
      {error && <div className="mb-4 rounded-xl border-2 border-red-500 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {notice && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {[
          ['OCCUPANCY', 'Live Occupancy'],
          ['FACILITIES', 'Policies · Wi-Fi · Power'],
          ['VISITORS', `Visitors (${data?.visitors.length || 0})`],
          ['PARKING', `Parking (${data?.parking.length || 0})`],
          ['NETWORK', `Network Incidents (${data?.incidents.length || 0})`],
        ].map(([k, lbl]) => (
          <Button key={k} size="sm" variant={tab === k ? 'navy' : 'outline'} onClick={() => setTab(k as typeof tab)}>
            {lbl}
          </Button>
        ))}
      </div>

      {data && tab === 'OCCUPANCY' && data.occupancy && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Total Desks', data.occupancy.totalDesks],
              ['Available Now', data.occupancy.availableNow],
              ['Occupied Now', data.occupancy.occupiedNow],
              ['Reserved / Booked', data.occupancy.reservedOrBooked],
            ].map(([lbl, val]) => (
              <Card key={lbl as string} className="border-2 border-navy-900 bg-white p-4">
                <p className="text-[11px] font-bold uppercase text-slate-500">{lbl}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">{val}</p>
              </Card>
            ))}
          </div>
          <Card className="border-2 border-navy-900 bg-white p-5">
            <h2 className="font-display text-lg font-bold text-navy-900">Physical Inventory Status</h2>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {data.occupancy.desks.map((d) => (
                <div
                  key={d.id}
                  className={`rounded-xl border-2 border-navy-900 p-3 text-center text-xs font-bold ${
                    d.status === 'AVAILABLE' ? 'bg-mint/40' : d.status === 'OCCUPIED' ? 'bg-sticky-300' : 'bg-cream-100'
                  }`}
                >
                  <p>{d.code}</p>
                  <p className="text-[10px] font-medium text-slate-700">{d.status}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {data && tab === 'FACILITIES' && data.facility && (
        <Card className="border-2 border-navy-900 bg-white p-6">
          <form onSubmit={handleSaveFacility} className="space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-navy-900">Booking Policy</label>
                <Select
                  value={data.facility.bookingPolicy}
                  onChange={(e) => setData({ ...data, facility: { ...data.facility!, bookingPolicy: e.target.value } })}
                >
                  <option value="INSTANT_BOOKING">Instant Booking</option>
                  <option value="APPROVAL_REQUIRED">Provider Approval Required</option>
                  <option value="CONDITIONAL_INSTANT_BOOKING">Conditional Instant Booking</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy-900">Early Check-in Window (mins)</label>
                <Input
                  type="number"
                  value={data.facility.earlyCheckInMinutes}
                  onChange={(e) => setData({ ...data, facility: { ...data.facility!, earlyCheckInMinutes: Number(e.target.value) } })}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-5 pt-1 font-bold">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={data.facility.earlyCheckInAllowed}
                  onChange={(e) => setData({ ...data, facility: { ...data.facility!, earlyCheckInAllowed: e.target.checked } })}
                />
                Allow Early Check-in
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={data.facility.extensionAllowed}
                  onChange={(e) => setData({ ...data, facility: { ...data.facility!, extensionAllowed: e.target.checked } })}
                />
                Allow Booking Extensions
              </label>
              <label className="flex items-center gap-2">
                <Wifi className="h-3.5 w-3.5 text-cobalt-700" />
                <input
                  type="checkbox"
                  checked={data.facility.wifiAvailable}
                  onChange={(e) => setData({ ...data, facility: { ...data.facility!, wifiAvailable: e.target.checked } })}
                />
                Guest Wi-Fi Available
              </label>
              <label className="flex items-center gap-2">
                <Zap className="h-3.5 w-3.5 text-amber-600" />
                <input
                  type="checkbox"
                  checked={data.facility.powerBackupAvailable}
                  onChange={(e) => setData({ ...data, facility: { ...data.facility!, powerBackupAvailable: e.target.checked } })}
                />
                Backup Power Available
              </label>
            </div>
            <p className="rounded-xl border border-cobalt-700/30 bg-blue-50 p-3 text-navy-900">
              <strong>Guest Wi-Fi Notice:</strong> Automatic captive-portal / voucher activation requires an external network controller adapter. Never expose raw Wi-Fi passwords on public listings.
            </p>
            <Button type="submit" size="sm" variant="navy">Save Facility &amp; Policy Settings</Button>
          </form>
        </Card>
      )}

      {data && tab === 'VISITORS' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-2 border-navy-900 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
              <UserPlus className="h-4 w-4 text-cobalt-700" /> Issue Visitor QR Pass
            </h2>
            <form onSubmit={handleCreateVisitor} className="mt-4 space-y-3 text-xs">
              <Input required placeholder="Visitor full name" value={visitorForm.visitorName} onChange={(e) => setVisitorForm({ ...visitorForm, visitorName: e.target.value })} />
              <Input required placeholder="Contact email or +91 phone" value={visitorForm.visitorContact} onChange={(e) => setVisitorForm({ ...visitorForm, visitorContact: e.target.value })} />
              <Input required placeholder="Purpose of visit" value={visitorForm.purpose} onChange={(e) => setVisitorForm({ ...visitorForm, purpose: e.target.value })} />
              <Input type="date" required value={visitorForm.visitDate} onChange={(e) => setVisitorForm({ ...visitorForm, visitDate: e.target.value })} />
              <Button type="submit" size="sm" variant="navy">Issue Signed Visitor Pass</Button>
            </form>
          </Card>
          <Card className="border-2 border-navy-900 bg-white p-5 space-y-2 text-xs">
            <h2 className="font-display text-lg font-bold text-navy-900">Registered Visitors</h2>
            {data.visitors.length === 0 ? (
              <p className="text-slate-500">No visitor passes issued yet.</p>
            ) : (
              data.visitors.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
                  <div>
                    <p className="font-bold text-navy-900">{v.visitorName} · <span className="font-mono text-cobalt-700">{v.passCode}</span></p>
                    <p className="text-slate-500">{v.purpose} · {new Date(v.visitDate).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={v.status === 'CHECKED_IN' ? 'success' : 'warning'}>{v.status}</Badge>
                    {v.status === 'PASS_ISSUED' && <Button size="sm" variant="navy" onClick={() => handleVisitorStatus(v.id, 'CHECKED_IN')}>Check In</Button>}
                    {v.status === 'CHECKED_IN' && <Button size="sm" variant="outline" onClick={() => handleVisitorStatus(v.id, 'CHECKED_OUT')}>Check Out</Button>}
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {data && tab === 'PARKING' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-2 border-navy-900 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
              <Car className="h-4 w-4 text-cobalt-700" /> Add Optional Parking Slot
            </h2>
            <form onSubmit={handleAddParking} className="mt-4 space-y-3 text-xs">
              <Input required placeholder="Slot Code (e.g. P-01)" value={parkingForm.code} onChange={(e) => setParkingForm({ ...parkingForm, code: e.target.value })} />
              <Select value={parkingForm.vehicleType} onChange={(e) => setParkingForm({ ...parkingForm, vehicleType: e.target.value })}>
                <option value="CAR">Car</option>
                <option value="TWO_WHEELER">Two-Wheeler</option>
                <option value="EV">EV Charging</option>
                <option value="ACCESSIBLE">Accessible</option>
              </Select>
              <Input type="number" min={0} placeholder="Price per day (₹)" value={parkingForm.pricePerDay} onChange={(e) => setParkingForm({ ...parkingForm, pricePerDay: Number(e.target.value) })} />
              <Button type="submit" size="sm" variant="navy">Add Parking Slot</Button>
            </form>
          </Card>
          <Card className="border-2 border-navy-900 bg-white p-5 space-y-2 text-xs">
            <h2 className="font-display text-lg font-bold text-navy-900">Configured Parking Slots</h2>
            {data.parking.length === 0 ? (
              <p className="text-slate-500">No optional parking configured for this workspace.</p>
            ) : (
              data.parking.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border p-3">
                  <span className="font-bold text-navy-900">{p.code} ({p.vehicleType})</span>
                  <Badge variant="outline">₹{p.pricePerDay}/day</Badge>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {data && tab === 'NETWORK' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-2 border-navy-900 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
              <ShieldAlert className="h-4 w-4 text-amber-600" /> Report Guest Network Incident
            </h2>
            <form onSubmit={handleReportIncident} className="mt-4 space-y-3 text-xs">
              <Select value={incidentForm.category} onChange={(e) => setIncidentForm({ ...incidentForm, category: e.target.value })}>
                <option value="SUSPICIOUS_TRAFFIC">Suspicious Traffic</option>
                <option value="POLICY_VIOLATION">Acceptable-Use Violation</option>
                <option value="UNAUTHORIZED_DEVICE">Unauthorized Device</option>
                <option value="OTHER">Other</option>
              </Select>
              <textarea
                required
                minLength={5}
                rows={3}
                placeholder="Describe the incident (no raw passwords or packet contents)..."
                value={incidentForm.description}
                onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })}
                className="w-full rounded-xl border-2 border-navy-900 p-2.5 text-xs"
              />
              <Button type="submit" size="sm" variant="destructive">Log Incident</Button>
            </form>
          </Card>
          <Card className="border-2 border-navy-900 bg-white p-5 space-y-2 text-xs">
            <h2 className="font-display text-lg font-bold text-navy-900">Recorded Incidents</h2>
            {data.incidents.length === 0 ? (
              <p className="text-slate-500">No guest network incidents recorded.</p>
            ) : (
              data.incidents.map((inc) => (
                <div key={inc.id} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-900">{inc.category}</span>
                    <Badge variant="warning">{inc.status}</Badge>
                  </div>
                  <p className="mt-1 text-slate-600">{inc.description}</p>
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </SupportingShell>
  );
}
