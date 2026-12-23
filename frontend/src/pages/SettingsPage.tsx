import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  History,
  KeyRound,
  Laptop,
  Loader2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/services/api';
import { SettingsShell } from '@/modules/settings/SettingsShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

interface SessionItem {
  id: string;
  deviceLabel: string;
  remembered: boolean;
  isCurrent: boolean;
  createdAt: string;
  lastActivityAt: string;
}

interface SecurityEventItem {
  id: string;
  eventType: string;
  createdAt: string;
}

export function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);

  const [privacy, setPrivacy] = useState({
    discoverable: true,
    showEmail: false,
    showPhone: false,
    showResume: true,
    showSalary: true,
    candidateVisibility: 'COMPANIES_ONLY',
  });

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [events, setEvents] = useState<SecurityEventItem[]>([]);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [disableMfaPassword, setDisableMfaPassword] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [deletionRequestedAt, setDeletionRequestedAt] = useState<string | null>(null);

  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadSecurityData = () => {
    apiRequest<{ settings: { privacySettings?: Record<string, boolean>; mfaEnabled?: boolean; notifyEmail?: boolean; notifyInApp?: boolean; deletionRequestedAt?: string | null; candidateProfile?: { visibility?: string } } }>('/auth/security/privacy')
      .then((res) => {
        const s = res.settings;
        if (!s) return;
        setMfaEnabled(Boolean(s.mfaEnabled));
        setNotifyEmail(s.notifyEmail ?? true);
        setNotifyInApp(s.notifyInApp ?? true);
        setDeletionRequestedAt(s.deletionRequestedAt || null);
        setPrivacy({
          discoverable: s.privacySettings?.discoverable ?? true,
          showEmail: s.privacySettings?.showEmail ?? false,
          showPhone: s.privacySettings?.showPhone ?? false,
          showResume: s.privacySettings?.showResume ?? true,
          showSalary: s.privacySettings?.showSalary ?? true,
          candidateVisibility: s.candidateProfile?.visibility || 'COMPANIES_ONLY',
        });
      })
      .catch(() => {});

    apiRequest<{ sessions: SessionItem[] }>('/auth/sessions')
      .then((res) => setSessions(res.sessions || []))
      .catch(() => {});

    apiRequest<{ events: SecurityEventItem[] }>('/auth/security/events')
      .then((res) => setEvents(res.events || []))
      .catch(() => {});
  };

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    loadSecurityData();
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <p className="text-sm font-bold text-ink">Sign in to manage privacy and security settings.</p>
          <Button className="mt-4" onClick={() => navigate('/login')}>Sign In</Button>
        </Card>
      </div>
    );
  }

  const flash = (ok: string) => {
    setError('');
    setMsg(ok);
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, notifyEmail, notifyInApp }),
      });
      await refreshUser();
      flash('Account preferences updated.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSavePrivacy = async () => {
    setBusy(true);
    try {
      await apiRequest('/auth/security/privacy', {
        method: 'PATCH',
        body: JSON.stringify(privacy),
      });
      flash('Privacy controls saved and enforced server-side.');
      loadSecurityData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/security/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword }),
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      flash(res.message);
      loadSecurityData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsShell
      screenNumber="60"
      title="Privacy & Security"
      subtitle="Control how your information is shared, manage account access, sessions, MFA and protect your WORKVERSE account."
    >
      <div className="space-y-6">

      {error && (
        <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">
          {error}
        </div>
      )}
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </div>
      )}

      {/* Profile & Notifications */}
      <Card className="p-6">
        <form onSubmit={handleSavePrefs} className="space-y-4">
          <h2 className="font-display text-lg font-extrabold text-ink">Account Identity</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">Full Name</label>
              <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">Primary Email</label>
              <Input disabled value={user.email} />
            </div>
          </div>
          <div className="flex flex-wrap gap-5 pt-1 text-xs font-bold text-ink">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifyInApp} onChange={(e) => setNotifyInApp(e.target.checked)} className="accent-cobalt" />
              In-app notifications
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} className="accent-cobalt" />
              Email notifications (when SMTP configured)
            </label>
          </div>
          <Button type="submit" variant="navy" size="sm" disabled={busy}>Save Preferences</Button>
        </form>
      </Card>

      {/* Candidate & Contact Privacy Controls */}
      <Card className="p-6 space-y-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <Eye className="h-5 w-5 text-cobalt" /> Discovery &amp; Contact Privacy
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Candidate Profile Visibility</label>
            <Select
              value={privacy.candidateVisibility}
              onChange={(e) => setPrivacy({ ...privacy, candidateVisibility: e.target.value })}
            >
              <option value="PUBLIC">PUBLIC — Visible in discovery</option>
              <option value="COMPANIES_ONLY">COMPANIES_ONLY — Verified employers only</option>
              <option value="PRIVATE">PRIVATE — Hidden from discovery</option>
            </Select>
          </div>
        </div>
        <div className="grid gap-2 text-xs font-bold text-ink sm:grid-cols-2">
          {[
            { key: 'discoverable', label: 'Discoverable by eligible employers' },
            { key: 'showResume', label: 'Allow resume preview for invited teams' },
            { key: 'showSalary', label: 'Display expected CTC band (₹ LPA)' },
            { key: 'showEmail', label: 'Expose email address to recruiters' },
            { key: 'showPhone', label: 'Expose mobile number to recruiters' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-2 rounded-xl border border-ink/15 bg-cream-50 p-2.5">
              <input
                type="checkbox"
                checked={Boolean(privacy[item.key as keyof typeof privacy])}
                onChange={(e) => setPrivacy({ ...privacy, [item.key]: e.target.checked })}
                className="accent-cobalt"
              />
              {item.label}
            </label>
          ))}
        </div>
        <Button variant="sticky" size="sm" disabled={busy} onClick={handleSavePrivacy}>
          Save Privacy Controls
        </Button>
      </Card>

      {/* Active Sessions & Connected Devices */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <Laptop className="h-5 w-5 text-cobalt" /> Active Sessions &amp; Devices ({sessions.length})
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await apiRequest('/auth/logout-all', { method: 'POST' });
              logout();
              navigate('/login');
            }}
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out All Devices
          </Button>
        </div>
        <div className="space-y-2">
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-500">No tracked sessions yet. Sign in again to record device sessions.</p>
          ) : (
            sessions.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/20 bg-cream-50 p-3 text-xs">
                <div>
                  <p className="font-extrabold text-ink">
                    {s.deviceLabel}{' '}
                    {s.isCurrent && <span className="ml-1 rounded-full bg-mint px-2 py-0.5 text-[10px]">Current</span>}
                    {s.remembered && <span className="ml-1 rounded-full bg-sticky px-2 py-0.5 text-[10px]">Remembered</span>}
                  </p>
                  <p className="text-slate-500">
                    Active: {new Date(s.lastActivityAt).toLocaleString()}
                  </p>
                </div>
                {!s.isCurrent && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await apiRequest(`/auth/sessions/${s.id}`, { method: 'DELETE' });
                      flash('Session revoked.');
                      loadSecurityData();
                    }}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Password Management */}
      <Card className="p-6">
        <form onSubmit={handleChangePassword} className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <KeyRound className="h-5 w-5 text-cobalt" /> Change Password
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              type="password"
              required
              placeholder="Current password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            />
            <Input
              type="password"
              required
              minLength={8}
              placeholder="New password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            />
            <Input
              type="password"
              required
              placeholder="Confirm new password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
            />
          </div>
          <Button type="submit" variant="navy" size="sm" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update Password & Revoke Others'}
          </Button>
        </form>
      </Card>

      {/* MFA Authenticator App */}
      <Card className="p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <ShieldCheck className="h-5 w-5 text-cobalt" /> Two-Factor Authentication (TOTP)
          </h2>
          <span className={`rounded-full border border-ink px-2.5 py-0.5 text-[10px] font-extrabold ${mfaEnabled ? 'bg-mint text-ink' : 'bg-cream-200 text-slate-600'}`}>
            {mfaEnabled ? 'ENABLED' : 'NOT ENABLED'}
          </span>
        </div>

        {mfaEnabled ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="password"
              placeholder="Current password to disable MFA"
              value={disableMfaPassword}
              onChange={(e) => setDisableMfaPassword(e.target.value)}
              className="max-w-xs"
            />
            <Button
              variant="destructive"
              size="sm"
              onClick={async () => {
                try {
                  await apiRequest('/auth/security/mfa/disable', {
                    method: 'POST',
                    body: JSON.stringify({ password: disableMfaPassword }),
                  });
                  setMfaEnabled(false);
                  setDisableMfaPassword('');
                  flash('MFA disabled.');
                } catch (err) {
                  setError((err as Error).message);
                }
              }}
            >
              Disable MFA
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {!mfaSecret ? (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const res = await apiRequest<{ secret: string }>('/auth/security/mfa/setup', { method: 'POST' });
                  setMfaSecret(res.secret);
                }}
              >
                Start Authenticator Setup
              </Button>
            ) : (
              <div className="space-y-3 rounded-xl border-2 border-ink bg-cream-50 p-4 text-xs">
                <p className="font-bold text-ink">
                  Add this key to Google Authenticator / Authy:
                </p>
                <code className="block rounded-lg border border-ink bg-white p-2 font-mono text-sm font-bold tracking-wider">
                  {mfaSecret}
                </code>
                <div className="flex flex-wrap gap-2">
                  <Input
                    placeholder="Enter 6-digit app code"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    className="max-w-[200px]"
                  />
                  <Button
                    variant="navy"
                    size="sm"
                    onClick={async () => {
                      try {
                        const res = await apiRequest<{ recoveryCodes: string[] }>('/auth/security/mfa/confirm', {
                          method: 'POST',
                          body: JSON.stringify({ code: mfaCode }),
                        });
                        setMfaEnabled(true);
                        setMfaSecret(null);
                        setMfaCode('');
                        setRecoveryCodes(res.recoveryCodes);
                        flash('MFA enabled! Save your recovery codes now.');
                      } catch (err) {
                        setError((err as Error).message);
                      }
                    }}
                  >
                    Confirm &amp; Enable
                  </Button>
                </div>
              </div>
            )}
            {recoveryCodes && (
              <div className="rounded-xl border-2 border-ink bg-sticky p-4 text-xs">
                <p className="font-extrabold text-ink">One-Time Recovery Codes (copy now — shown once):</p>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono font-bold">
                  {recoveryCodes.map((rc) => (
                    <span key={rc} className="rounded border border-ink bg-white px-2 py-1 text-center">
                      {rc}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Security Event History */}
      <Card className="p-6 space-y-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <History className="h-5 w-5 text-cobalt" /> Security Event History
        </h2>
        <div className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
          {events.length === 0 ? (
            <p className="text-slate-500">No security events recorded yet.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between rounded-lg border border-ink/15 bg-cream-50 px-3 py-2">
                <span className="font-extrabold text-ink">{ev.eventType.replace(/_/g, ' ')}</span>
                <span className="text-slate-500">{new Date(ev.createdAt).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Controlled Account Deactivation / Deletion Request */}
      <Card className="border-red-600 bg-red-50 p-6 space-y-3">
        <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-red-900">
          <ShieldAlert className="h-4 w-4" /> Account Deactivation &amp; Deletion
        </h2>
        <p className="text-xs text-red-800">
          Deleting your account does not erase financial, booking, or audit records required by law
          or records owned by other organisations. Requests are reviewed and reversible before final
          execution.
        </p>
        {deletionRequestedAt ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-400 bg-white p-3 text-xs">
            <span className="font-bold text-red-800">
              Deletion request active ({new Date(deletionRequestedAt).toLocaleDateString()}).
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await apiRequest('/auth/security/deletion-request', { method: 'DELETE' });
                setDeletionRequestedAt(null);
                flash('Deletion request cancelled.');
              }}
            >
              Cancel Request
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const res = await apiRequest<{ message: string }>('/auth/security/deletion-request', {
                  method: 'POST',
                  body: JSON.stringify({ mode: 'DEACTIVATE' }),
                });
                flash(res.message);
                loadSecurityData();
              }}
            >
              Request Deactivation
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={async () => {
                const res = await apiRequest<{ message: string; requestedAt: string }>('/auth/security/deletion-request', {
                  method: 'POST',
                  body: JSON.stringify({ mode: 'DELETE' }),
                });
                setDeletionRequestedAt(res.requestedAt);
                flash(res.message);
              }}
            >
              Request Account Deletion
            </Button>
          </div>
        )}
      </Card>
      </div>
    </SettingsShell>
  );
}
