import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Download, Globe, ShieldCheck, UserCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { SettingsShell } from './SettingsShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/Input';

interface AccountSettingsResponse {
  user: {
    id: string;
    email: string;
    phone?: string | null;
    fullName: string;
    role: string;
    isVerified: boolean;
    accountStatus: string;
    activeContext: string;
    mfaEnabled: boolean;
    createdAt: string;
  };
  preferences: {
    timezone: string;
    dateFormat: string;
    timeFormat: string;
    theme: string;
    displayDensity: string;
    reducedMotion: boolean;
    defaultLandingPage: string;
  };
  roleGrants: Array<{ role: string; status: string }>;
  companyMemberships: Array<{
    id: string;
    title: string;
    isOwner: boolean;
    company: { id: string; name: string; industry: string; location: string; isVerified: boolean };
  }>;
  ownedWorkspaces: Array<{ id: string; name: string; city: string; isVerified: boolean }>;
}

export function AccountSettingsPage() {
  const { refreshUser } = useAuth();
  const [data, setData] = useState<AccountSettingsResponse | null>(null);
  const [fullName, setFullName] = useState('');
  const [prefs, setPrefs] = useState({
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD MMM YYYY',
    timeFormat: '12h',
    theme: 'light',
    displayDensity: 'comfortable',
    reducedMotion: false,
    defaultLandingPage: '/dashboard',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await apiRequest<AccountSettingsResponse>('/account/settings');
      setData(res);
      setFullName(res.user.fullName);
      setPrefs({
        timezone: res.preferences.timezone || 'Asia/Kolkata',
        dateFormat: res.preferences.dateFormat || 'DD MMM YYYY',
        timeFormat: res.preferences.timeFormat || '12h',
        theme: res.preferences.theme || 'light',
        displayDensity: res.preferences.displayDensity || 'comfortable',
        reducedMotion: Boolean(res.preferences.reducedMotion),
        defaultLandingPage: res.preferences.defaultLandingPage || '/dashboard',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load account settings');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMsg('');
    try {
      await apiRequest('/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName }),
      });
      await refreshUser();
      setMsg('Personal information saved to PostgreSQL.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setBusy(false);
    }
  };

  const savePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMsg('');
    try {
      await apiRequest('/account/preferences', {
        method: 'PATCH',
        body: JSON.stringify(prefs),
      });
      setMsg('Language, timezone and display preferences saved.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportData = async () => {
    setBusy(true);
    try {
      const exportPayload = await apiRequest<Record<string, unknown>>('/account/data-export', {
        method: 'POST',
      });
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `workverse-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg('Personal data export downloaded (excludes third-party private records).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsShell
      screenNumber="59"
      title="Account Settings"
      subtitle="Manage your personal information, account preferences and the organisations connected to your WORKVERSE account."
      actions={
        <Button size="sm" variant="outline" disabled={busy} onClick={handleExportData}>
          <Download className="h-3.5 w-3.5" /> Export My Data
        </Button>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border-2 border-red-500 bg-red-50 p-3 text-xs font-bold text-red-800">
          {error}
        </div>
      )}
      {msg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Compact Account Summary */}
          <Card className="border-2 border-navy-900 bg-cream-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-extrabold text-navy-900">
                    {data.user.fullName}
                  </h2>
                  <Badge variant={data.user.isVerified ? 'success' : 'warning'}>
                    {data.user.isVerified ? 'Verified' : 'Pending Verification'}
                  </Badge>
                  <Badge variant="outline">{data.user.role}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {data.user.email} · Status: {data.user.accountStatus} · Member since{' '}
                  {new Date(data.user.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>
              <Link to="/switch-context">
                <Button size="sm" variant="navy">Switch Role Context</Button>
              </Link>
            </div>
          </Card>

          {/* Personal Info & Contact */}
          <Card className="border-2 border-navy-900 bg-white p-6">
            <form onSubmit={saveProfile} className="space-y-4">
              <h2 className="font-display text-lg font-bold text-navy-900">Personal &amp; Contact Information</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">Full Name</label>
                  <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy-900">Primary Email (Read-only)</label>
                  <Input disabled value={data.user.email} />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Email changes require verification OTP when SMTP is configured.
                  </p>
                </div>
              </div>
              <Button type="submit" size="sm" variant="navy" disabled={busy}>
                Save Personal Info
              </Button>
            </form>
          </Card>

          {/* Roles & Memberships */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-2 border-navy-900 bg-white p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
                <UserCheck className="h-4 w-4 text-cobalt-600" /> Your WORKVERSE Roles
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                One global account with server-authorised marketplace access.
              </p>
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-navy-900/15 bg-cream-50 p-3">
                  <span className="font-bold text-navy-900">{data.user.role} (Primary)</span>
                  <Badge variant="success">Active</Badge>
                </div>
                {data.roleGrants.map((g) => (
                  <div
                    key={g.role}
                    className="flex items-center justify-between rounded-xl border border-navy-900/15 bg-white p-3"
                  >
                    <span className="font-semibold text-navy-900">{g.role}</span>
                    <Badge variant={g.status === 'APPROVED' ? 'success' : 'warning'}>{g.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="border-2 border-navy-900 bg-white p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
                <Building2 className="h-4 w-4 text-cobalt-600" /> Company &amp; Provider Memberships
              </h2>
              <div className="mt-4 space-y-2 text-xs">
                {data.companyMemberships.length === 0 && data.ownedWorkspaces.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-slate-500">
                    You are not currently associated with another company or workspace provider.
                  </p>
                ) : (
                  <>
                    {data.companyMemberships.map((m) => (
                      <div key={m.id} className="flex items-center justify-between rounded-xl border border-navy-900/15 bg-cream-50 p-3">
                        <div>
                          <p className="font-bold text-navy-900">{m.company.name}</p>
                          <p className="text-slate-500">{m.title} · {m.company.location}</p>
                        </div>
                        <Badge variant={m.company.isVerified ? 'success' : 'warning'}>
                          {m.isOwner ? 'Owner' : 'Member'}
                        </Badge>
                      </div>
                    ))}
                    {data.ownedWorkspaces.map((w) => (
                      <div key={w.id} className="flex items-center justify-between rounded-xl border border-navy-900/15 bg-cream-50 p-3">
                        <div>
                          <p className="font-bold text-navy-900">{w.name}</p>
                          <p className="text-slate-500">DeskShare Workspace · {w.city}</p>
                        </div>
                        <Badge variant={w.isVerified ? 'success' : 'warning'}>Provider</Badge>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </Card>
          </div>

          {/* Language, Timezone & Display */}
          <Card className="border-2 border-navy-900 bg-white p-6">
            <form onSubmit={savePreferences} className="space-y-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
                <Globe className="h-4 w-4 text-cobalt-600" /> Language, Timezone &amp; Display Preferences
              </h2>
              <div className="grid gap-4 sm:grid-cols-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-navy-900">Timezone (Display Only)</label>
                  <Select
                    value={prefs.timezone}
                    onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })}
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+5:30)</option>
                    <option value="UTC">UTC</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-navy-900">Time Format</label>
                  <Select
                    value={prefs.timeFormat}
                    onChange={(e) => setPrefs({ ...prefs, timeFormat: e.target.value })}
                  >
                    <option value="12h">12-hour (AM/PM)</option>
                    <option value="24h">24-hour</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-navy-900">Density</label>
                  <Select
                    value={prefs.displayDensity}
                    onChange={(e) => setPrefs({ ...prefs, displayDensity: e.target.value })}
                  >
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                  </Select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-navy-900">
                <input
                  type="checkbox"
                  checked={prefs.reducedMotion}
                  onChange={(e) => setPrefs({ ...prefs, reducedMotion: e.target.checked })}
                  className="accent-cobalt"
                />
                Reduce non-essential interface animations
              </label>
              <Button type="submit" size="sm" variant="navy" disabled={busy}>
                Save Preferences
              </Button>
            </form>
          </Card>

          {/* Lifecycle Pointer */}
          <Card className="flex flex-wrap items-center justify-between gap-3 border-2 border-navy-900 bg-cream-50 p-5 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-cobalt-600" />
              <span className="font-bold text-navy-900">
                Looking for Password, MFA, Active Sessions, or Account Deletion?
              </span>
            </div>
            <Link to="/settings/privacy-security">
              <Button size="sm" variant="outline">Open Privacy &amp; Security →</Button>
            </Link>
          </Card>
        </div>
      )}
    </SettingsShell>
  );
}
