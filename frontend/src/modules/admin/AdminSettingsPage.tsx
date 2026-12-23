import { useEffect, useState } from 'react';
import { CheckCircle2, Globe2, Lock, Save, ShieldCheck, Sliders } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

interface PlatformSettings {
  bookingFeePercent: number;
  taxPercent: number;
  supportEmail: string;
}

interface AdminContext {
  adminRole: string;
  permissions: string[];
  rolesCatalog: string[];
  timezone: string;
  currency: string;
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<PlatformSettings>({
    bookingFeePercent: 5,
    taxPercent: 0,
    supportEmail: 'support@workverse.io',
  });
  const [ctx, setCtx] = useState<AdminContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<{ settings: PlatformSettings }>('/admin/settings'),
      apiRequest<AdminContext>('/admin/context'),
    ])
      .then(([sRes, cRes]) => {
        if (sRes.settings) setSettings(sRes.settings);
        setCtx(cRes);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load admin settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await apiRequest<{ settings: PlatformSettings }>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          bookingFeePercent: Number(settings.bookingFeePercent),
          taxPercent: Number(settings.taxPercent),
          supportEmail: settings.supportEmail.trim(),
        }),
      });
      setSettings(res.settings);
      setNotice('Platform settings saved and recorded in the admin audit log.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save platform settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      screenNumber="58B"
      title="Platform Settings & Governance"
      subtitle="Configure marketplace commission, tax rates, support contacts, regional standards, and review Admin RBAC permissions."
    >
      {notice && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-xs font-bold text-red-900">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="border-2 border-navy-900 bg-white p-8 text-center text-sm text-slate-500">
          Loading platform settings...
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Commercial & Support Settings */}
          <Card className="border-2 border-navy-900 bg-white p-6 lg:col-span-7">
            <div className="mb-5 flex items-center gap-2 border-b border-slate-200 pb-3">
              <Sliders className="h-5 w-5 text-cobalt" />
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Marketplace & Commercial Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Changes apply to new DeskShare bookings and platform finance calculations.
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-navy-900">
                    Booking Platform Fee (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={settings.bookingFeePercent}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, bookingFeePercent: Number(e.target.value) }))
                    }
                    required
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Applied to completed DeskShare transactions for live revenue calculation.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-navy-900">
                    Default Tax / GST (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={28}
                    step={0.5}
                    value={settings.taxPercent}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, taxPercent: Number(e.target.value) }))
                    }
                    required
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Set to 18% for standard Indian GST invoicing when enabled.
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-navy-900">
                  Official Support Email
                </label>
                <Input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings((s) => ({ ...s, supportEmail: e.target.value }))}
                  placeholder="support@workverse.io"
                  required
                />
              </div>

              <div className="pt-2">
                <Button type="submit" variant="navy" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Platform Settings'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Regional & Security Policy Card */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="border-2 border-navy-900 bg-white p-6">
              <div className="mb-3 flex items-center gap-2">
                <Globe2 className="h-5 w-5 text-cobalt" />
                <h2 className="font-display text-base font-bold text-navy-900">
                  Regional Standards
                </h2>
              </div>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="font-semibold text-slate-500">Timezone</dt>
                  <dd className="font-extrabold text-navy-900">{ctx?.timezone || 'Asia/Kolkata'}</dd>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="font-semibold text-slate-500">Currency</dt>
                  <dd className="font-extrabold text-navy-900">{ctx?.currency || 'INR'} (₹)</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-semibold text-slate-500">Active Cities</dt>
                  <dd className="font-extrabold text-navy-900">Mumbai, Navi Mumbai, Pune</dd>
                </div>
              </dl>
            </Card>

            <Card className="border-2 border-navy-900 bg-white p-6">
              <div className="mb-3 flex items-center gap-2">
                <Lock className="h-5 w-5 text-emerald-700" />
                <h2 className="font-display text-base font-bold text-navy-900">
                  Governance Controls
                </h2>
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Badge variant="success">ENFORCED</Badge> Strict Admin Role Separation
                </li>
                <li className="flex items-center gap-2">
                  <Badge variant="success">ENFORCED</Badge> Manual Company Verification
                </li>
                <li className="flex items-center gap-2">
                  <Badge variant="success">ENFORCED</Badge> Change-Request Approval Queue
                </li>
                <li className="flex items-center gap-2">
                  <Badge variant="success">ENFORCED</Badge> SHA-256 Hash-Chained Audit Log
                </li>
              </ul>
            </Card>
          </div>

          {/* Admin Roles & Permissions Matrix */}
          {ctx && (
            <Card className="border-2 border-navy-900 bg-white p-6 lg:col-span-12">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-cobalt" />
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    Admin Roles & Granular Permissions
                  </h2>
                </div>
                <Badge variant="navy">Current Role: {ctx.adminRole}</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Roles Catalog ({ctx.rolesCatalog.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ctx.rolesCatalog.map((r) => (
                      <Badge key={r} variant="outline">{r}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Active Permissions ({ctx.permissions.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ctx.permissions.map((p) => (
                      <span
                        key={p}
                        className="rounded-md border border-slate-200 bg-cream-50 px-2 py-0.5 font-mono text-[10px] font-bold text-navy-900"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </AdminShell>
  );
}
