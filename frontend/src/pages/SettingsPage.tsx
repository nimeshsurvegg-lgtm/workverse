import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [msg, setMsg] = useState('');

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <p className="text-sm font-bold text-ink">Sign in to manage your account settings.</p>
          <Button className="mt-4" onClick={() => navigate('/login')}>Sign In</Button>
        </Card>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ fullName, notifyEmail, notifyInApp }),
    });
    await refreshUser();
    setMsg('Account preferences updated!');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge>Account &amp; Security</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Account Settings &amp; Privacy
        </h1>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint/40 p-3 text-xs font-bold text-ink">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Full Name</label>
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Email (Unified Identity)</label>
            <Input disabled value={user.email} />
          </div>
          <div className="space-y-2 border-t border-ink/15 pt-4 text-xs font-bold text-ink">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifyInApp}
                onChange={(e) => setNotifyInApp(e.target.checked)}
              />
              Enable in-app notifications across Recruitment &amp; DeskShare
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
              />
              Enable email notification preferences (when SMTP configured)
            </label>
          </div>
          <Button type="submit" variant="navy">Save Preferences</Button>
        </form>
      </Card>

      <Card className="border-red-600 bg-red-50 p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-red-900">
          <ShieldAlert className="h-4 w-4" /> Deactivate Account
        </h2>
        <p className="mt-1 text-xs text-red-800">
          Deactivating your WORKVERSE account hides your candidate profile and disables login.
        </p>
        <Button
          variant="destructive"
          size="sm"
          className="mt-4"
          onClick={async () => {
            await apiRequest('/auth/account', { method: 'DELETE' });
            logout();
            navigate('/');
          }}
        >
          Deactivate My Account
        </Button>
      </Card>
    </div>
  );
}
