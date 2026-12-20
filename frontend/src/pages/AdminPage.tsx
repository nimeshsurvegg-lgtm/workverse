import { useEffect, useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
}

interface AdminCompany {
  id: string;
  name: string;
  industry: string;
  location: string;
  isVerified: boolean;
}

interface AdminWorkspace {
  id: string;
  name: string;
  city: string;
  isVerified: boolean;
  owner: { fullName: string };
}

interface AdminReview {
  id: string;
  rating: number;
  comment: string;
  user: { fullName: string };
  workspace: { name: string };
}

export function AdminPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<Record<string, number>>({});
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [workspaces, setWorkspaces] = useState<AdminWorkspace[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [reports, setReports] = useState<{ id: string; targetType: string; reason: string; status: string; reporter: { fullName: string } }[]>([]);
  const [auditLogs, setAuditLogs] = useState<{ id: string; action: string; targetType: string; details?: string; createdAt: string; admin: { fullName: string } }[]>([]);
  const [settings, setSettings] = useState({ bookingFeePercent: 5, taxPercent: 0, supportEmail: 'support@workverse.io' });

  const loadAdmin = async () => {
    Promise.all([
      apiRequest<{ analytics: Record<string, number> }>('/admin/analytics').then((r) =>
        setAnalytics(r.analytics)
      ),
      apiRequest<{ users: AdminUser[] }>('/admin/users').then((r) => setUsers(r.users)),
      apiRequest<{ companies: AdminCompany[] }>('/admin/companies').then((r) =>
        setCompanies(r.companies)
      ),
      apiRequest<{ workspaces: AdminWorkspace[] }>('/admin/workspaces').then((r) =>
        setWorkspaces(r.workspaces)
      ),
      apiRequest<{ reviews: AdminReview[] }>('/admin/reviews').then((r) => setReviews(r.reviews)),
      apiRequest<{ reports: typeof reports }>('/admin/reports').then((r) => setReports(r.reports)),
      apiRequest<{ logs: typeof auditLogs }>('/admin/audit-logs').then((r) => setAuditLogs(r.logs)),
      apiRequest<{ settings: typeof settings }>('/admin/settings').then((r) => setSettings(r.settings)),
    ]).catch(() => {});
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') loadAdmin();
  }, [user]);

  if (user?.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-slate-600">Admin access required.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Badge variant="navy">Admin Control Center</Badge>
        <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">
          Platform Governance & Analytics
        </h1>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(analytics).map(([k, v]) => (
          <Card key={k} className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {k.replace(/([A-Z])/g, ' $1')}
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold text-navy-900">
              {k.toLowerCase().includes('revenue') ? `₹${Number(v).toLocaleString('en-IN')}` : v}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Companies Verification */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">
            Companies Verification
          </h2>
          <div className="mt-4 space-y-3">
            {companies.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-navy-900">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    {c.industry} · {c.location}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={c.isVerified ? 'outline' : 'navy'}
                  onClick={async () => {
                    await apiRequest(`/admin/companies/${c.id}/verify`, { method: 'PATCH' });
                    loadAdmin();
                  }}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {c.isVerified ? 'Verified' : 'Verify'}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Workspaces Verification */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">
            Workspaces Verification
          </h2>
          <div className="mt-4 space-y-3">
            {workspaces.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-navy-900">{w.name}</p>
                  <p className="text-xs text-slate-500">
                    {w.city} · Host: {w.owner.fullName}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={w.isVerified ? 'outline' : 'navy'}
                  onClick={async () => {
                    await apiRequest(`/admin/workspaces/${w.id}/verify`, { method: 'PATCH' });
                    loadAdmin();
                  }}
                >
                  {w.isVerified ? 'Verified' : 'Verify'}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Users Management */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">Users</h2>
          <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-navy-900">
                    {u.fullName} ({u.role})
                  </p>
                  <p className="text-slate-500">{u.email}</p>
                </div>
                <Button
                  size="sm"
                  variant={u.isActive ? 'outline' : 'destructive'}
                  onClick={async () => {
                    await apiRequest(`/admin/users/${u.id}/toggle`, { method: 'PATCH' });
                    loadAdmin();
                  }}
                >
                  {u.isActive ? 'Active' : 'Suspended'}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Reviews Moderation */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">Reviews Moderation</h2>
          <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between rounded-xl border border-slate-200 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-navy-900">
                    {r.workspace.name} · {r.rating}/5 by {r.user.fullName}
                  </p>
                  <p className="mt-1 text-slate-600">{r.comment}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/reviews/${r.id}`, { method: 'DELETE' });
                    loadAdmin();
                  }}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        {/* Platform Settings */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">Platform Settings</h2>
          <form
            className="mt-4 space-y-3 text-xs"
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/admin/settings', {
                method: 'PUT',
                body: JSON.stringify(settings),
              });
              loadAdmin();
            }}
          >
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                DeskShare Booking Fee (%)
              </label>
              <Input
                type="number"
                step="0.5"
                value={settings.bookingFeePercent}
                onChange={(e) =>
                  setSettings({ ...settings, bookingFeePercent: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Tax (%)</label>
              <Input
                type="number"
                step="0.5"
                value={settings.taxPercent}
                onChange={(e) => setSettings({ ...settings, taxPercent: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Support Email</label>
              <Input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              />
            </div>
            <Button type="submit" size="sm" variant="navy">
              Save Settings
            </Button>
          </form>
        </Card>

        {/* Reports Moderation */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">Reports</h2>
          <div className="mt-4 max-h-72 space-y-2 overflow-y-auto text-xs">
            {reports.length === 0 ? (
              <p className="text-slate-500">No open reports.</p>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex items-start justify-between rounded-xl border border-slate-200 p-3"
                >
                  <div>
                    <p className="font-semibold text-navy-900">
                      {rep.targetType} · {rep.status}
                    </p>
                    <p className="text-slate-600">{rep.reason}</p>
                    <p className="text-slate-400">By {rep.reporter.fullName}</p>
                  </div>
                  {rep.status === 'OPEN' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await apiRequest(`/admin/reports/${rep.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: 'RESOLVED' }),
                        });
                        loadAdmin();
                      }}
                    >
                      Resolve
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Audit Logs */}
        <Card className="p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-bold text-navy-900">Admin Audit Logs</h2>
          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-slate-500">No admin actions logged yet.</p>
            ) : (
              auditLogs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5"
                >
                  <div>
                    <span className="font-semibold text-navy-900">{l.action}</span>{' '}
                    <span className="text-slate-500">
                      ({l.targetType}) by {l.admin.fullName}
                    </span>
                    {l.details && <span className="ml-2 text-indigo-600">{l.details}</span>}
                  </div>
                  <span className="text-slate-400">
                    {new Date(l.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
