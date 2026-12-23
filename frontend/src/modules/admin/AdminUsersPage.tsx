import { useEffect, useState } from 'react';
import { Eye, KeyRound, Search, ShieldOff, UserCheck, X } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  isVerified: boolean;
  accountStatus: string;
  suspensionReason?: string | null;
  mfaEnabled: boolean;
  createdAt: string;
  companyMemberships: Array<{ title: string; company: { name: string } }>;
  _count: { sessions: number; bookings: number; reportsFiled: number };
}

interface UserDetailResponse {
  user: AdminUserRow & {
    sessions: Array<{ id: string; deviceLabel: string; lastActivityAt: string; revokedAt: string | null }>;
    securityEvents: Array<{ id: string; eventType: string; createdAt: string }>;
  };
  auditHistory: Array<{ id: string; action: string; reason: string | null; createdAt: string }>;
}

const CATEGORIES = [
  { key: 'ALL', label: 'All Users' },
  { key: 'CANDIDATE', label: 'Candidates' },
  { key: 'COMPANY', label: 'Recruiters' },
  { key: 'PROVIDER', label: 'Providers' },
  { key: 'SUSPENDED', label: 'Suspended' },
  { key: 'PENDING_VERIFICATION', label: 'Pending Verification' },
];

export function AdminUsersPage() {
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetailResponse | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<AdminUserRow | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendCategory, setSuspendCategory] = useState('POLICY_VIOLATION');
  const [durationDays, setDurationDays] = useState('');
  const [restrictScope, setRestrictScope] = useState<'GLOBAL' | 'BOOKING' | 'RECRUITMENT' | 'PROVIDER' | 'MESSAGING'>('BOOKING');
  const [restrictType, setRestrictType] = useState<'WARNING' | 'CAPABILITY_RESTRICT' | 'TEMP_SUSPEND'>('CAPABILITY_RESTRICT');
  const [restrictReason, setRestrictReason] = useState('');
  const [userRestrictions, setUserRestrictions] = useState<Array<{ id: string; scope: string; restrictionType: string; reasonCategory: string; explanation: string; status: string; createdAt: string }>>([]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (roleFilter !== 'ALL') qs.set('role', roleFilter);
      if (query.trim()) qs.set('q', query.trim());
      const res = await apiRequest<{ users: AdminUserRow[] }>(`/admin/users?${qs.toString()}`);
      setUsers(res.users);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter]);

  const openDetail = async (id: string) => {
    const [res, restRes] = await Promise.all([
      apiRequest<UserDetailResponse>(`/admin/users/${id}`),
      apiRequest<{ restrictions: typeof userRestrictions }>(`/admin/restrictions?userId=${id}`).catch(() => ({ restrictions: [] })),
    ]);
    setDetail(res);
    setUserRestrictions(restRes.restrictions || []);
  };

  const handleApplyRestriction = async (userId: string) => {
    if (restrictReason.trim().length < 5) return;
    await apiRequest(`/admin/users/${userId}/restrict`, {
      method: 'POST',
      body: JSON.stringify({
        scope: restrictScope,
        restrictionType: restrictType,
        reasonCategory: 'POLICY_VIOLATION',
        explanation: restrictReason.trim(),
      }),
    });
    setRestrictReason('');
    setNotice(`Applied ${restrictScope} restriction (${restrictType}).`);
    openDetail(userId);
    loadUsers();
  };

  const handleLiftRestriction = async (restrictionId: string, userId: string) => {
    await apiRequest(`/admin/restrictions/${restrictionId}/restore`, {
      method: 'POST',
      body: JSON.stringify({ note: 'Restriction lifted via Admin Console.' }),
    });
    setNotice('Restriction restored.');
    openDetail(userId);
    loadUsers();
  };

  const handleSuspend = async () => {
    if (!suspendTarget || suspendReason.trim().length < 5) return;
    await apiRequest(`/admin/users/${suspendTarget.id}/suspend`, {
      method: 'POST',
      body: JSON.stringify({
        category: suspendCategory,
        reason: suspendReason.trim(),
        durationDays: durationDays ? Number(durationDays) : undefined,
      }),
    });
    setNotice(`Suspended ${suspendTarget.fullName} and revoked active sessions.`);
    setSuspendTarget(null);
    setSuspendReason('');
    setDurationDays('');
    loadUsers();
    if (detail?.user.id === suspendTarget.id) openDetail(suspendTarget.id);
  };

  const handleReactivate = async (u: AdminUserRow) => {
    await apiRequest(`/admin/users/${u.id}/reactivate`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Account reviewed and reactivated via Admin Console.' }),
    });
    setNotice(`Reactivated ${u.fullName}. Original suspension history preserved.`);
    loadUsers();
    if (detail?.user.id === u.id) openDetail(u.id);
  };

  const handleRevokeSessions = async (userId: string) => {
    const res = await apiRequest<{ revokedCount: number }>(`/admin/users/${userId}/revoke-sessions`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Admin security revocation' }),
    });
    setNotice(`Revoked ${res.revokedCount} active session(s).`);
    openDetail(userId);
  };

  return (
    <AdminShell
      screenNumber="54"
      title="User Management"
      subtitle="Manage platform accounts, review account activity, revoke sessions and respond to security or policy concerns."
    >
      {notice && (
        <div className="mb-4 flex items-center justify-between rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setRoleFilter(c.key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                roleFilter === c.key
                  ? 'border-navy-900 bg-navy-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-cream-100'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            loadUsers();
          }}
        >
          <Input
            placeholder="Search name, email or ID..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-64"
          />
          <Button type="submit" size="sm" variant="navy">
            <Search className="h-3.5 w-3.5" /> Search
          </Button>
        </form>
      </div>

      {/* Table */}
      <Card className="overflow-x-auto border-2 border-navy-900 bg-white">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b-2 border-navy-900 bg-cream-50 text-[11px] font-bold uppercase tracking-wider text-navy-900">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Org</th>
              <th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading accounts…
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No users match the selected filters.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-cream-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-navy-900">{u.fullName}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">{u.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.isActive ? 'success' : 'destructive'}>
                      {u.isActive ? 'ACTIVE' : u.accountStatus}
                    </Badge>
                    {!u.isVerified && (
                      <Badge variant="warning" className="ml-1">
                        Unverified
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {u.companyMemberships[0]?.company.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {u._count.bookings} bookings · {u._count.sessions} sessions
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => openDetail(u.id)}>
                        <Eye className="h-3 w-3" /> Details
                      </Button>
                      {u.isActive ? (
                        <Button size="sm" variant="destructive" onClick={() => setSuspendTarget(u)}>
                          <ShieldOff className="h-3 w-3" /> Suspend
                        </Button>
                      ) : (
                        <Button size="sm" variant="navy" onClick={() => handleReactivate(u)}>
                          <UserCheck className="h-3 w-3" /> Reactivate
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {/* Suspend Confirmation Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4">
          <Card className="w-full max-w-md border-2 border-navy-900 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Suspend {suspendTarget.fullName}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Suspending revokes active sessions and blocks login and new bookings. Existing bookings and financial records are preserved.
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-navy-900">Policy Category</label>
                <select
                  value={suspendCategory}
                  onChange={(e) => setSuspendCategory(e.target.value)}
                  className="w-full rounded-xl border-2 border-navy-900 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="POLICY_VIOLATION">Marketplace policy violation</option>
                  <option value="SUSPECTED_FRAUD">Suspected fraud</option>
                  <option value="ABUSE">Abuse or harassment</option>
                  <option value="SECURITY_COMPROMISE">Security compromise</option>
                  <option value="PAYMENT_ABUSE">Payment-related abuse</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy-900">Duration (days, optional)</label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Leave blank for permanent"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy-900">Required Reason *</label>
                <textarea
                  rows={3}
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Describe the evidence and reason for suspension..."
                  className="w-full rounded-xl border-2 border-navy-900 p-2.5 text-xs"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setSuspendTarget(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={suspendReason.trim().length < 5}
                onClick={handleSuspend}
              >
                Confirm Suspension
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* User Detail Drawer */}
      {detail && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-900/40">
          <div className="h-full w-full max-w-lg overflow-y-auto border-l-2 border-navy-900 bg-white p-6">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <Badge variant="outline">{detail.user.role}</Badge>
                <h2 className="mt-1 font-display text-xl font-bold text-navy-900">
                  {detail.user.fullName}
                </h2>
                <p className="text-xs text-slate-500">{detail.user.email}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="mt-4 space-y-5 text-xs">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => handleRevokeSessions(detail.user.id)}>
                  <KeyRound className="h-3.5 w-3.5" /> Revoke All Sessions
                </Button>
                {detail.user.isActive ? (
                  <Button size="sm" variant="destructive" onClick={() => setSuspendTarget(detail.user)}>
                    Suspend Account
                  </Button>
                ) : (
                  <Button size="sm" variant="navy" onClick={() => handleReactivate(detail.user)}>
                    Reactivate Account
                  </Button>
                )}
              </div>

              <div>
                <h3 className="font-bold uppercase tracking-wider text-slate-500">Active Sessions</h3>
                <div className="mt-2 space-y-2">
                  {detail.user.sessions.length === 0 ? (
                    <p className="text-slate-400">No recorded sessions.</p>
                  ) : (
                    detail.user.sessions.map((s) => (
                      <div key={s.id} className="flex items-center justify-between rounded-lg border p-2.5">
                        <span>{s.deviceLabel}</span>
                        <Badge variant={s.revokedAt ? 'warning' : 'success'}>
                          {s.revokedAt ? 'Revoked' : 'Active'}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-cream-50 p-3 space-y-2">
                <h3 className="font-bold uppercase tracking-wider text-slate-600">Granular Capability Restriction</h3>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={restrictScope}
                    onChange={(e) => setRestrictScope(e.target.value as typeof restrictScope)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="BOOKING">BOOKING</option>
                    <option value="RECRUITMENT">RECRUITMENT</option>
                    <option value="PROVIDER">PROVIDER</option>
                    <option value="MESSAGING">MESSAGING</option>
                    <option value="GLOBAL">GLOBAL</option>
                  </select>
                  <select
                    value={restrictType}
                    onChange={(e) => setRestrictType(e.target.value as typeof restrictType)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="CAPABILITY_RESTRICT">Restrict Capability</option>
                    <option value="WARNING">Warning</option>
                    <option value="TEMP_SUSPEND">Temp Suspend</option>
                  </select>
                </div>
                <Input
                  placeholder="Required explanation (min 5 chars)..."
                  value={restrictReason}
                  onChange={(e) => setRestrictReason(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={restrictReason.trim().length < 5}
                  onClick={() => handleApplyRestriction(detail.user.id)}
                >
                  Apply Restriction
                </Button>
                {userRestrictions.length > 0 && (
                  <div className="mt-2 space-y-1.5 pt-2 border-t border-slate-200">
                    {userRestrictions.map((r) => (
                      <div key={r.id} className="flex items-start justify-between gap-2 rounded-lg border bg-white p-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant={r.status === 'ACTIVE' ? 'warning' : 'success'}>{r.status}</Badge>
                            <Badge variant="outline">{r.scope}</Badge>
                            <Badge variant="outline">{r.restrictionType}</Badge>
                          </div>
                          <p className="mt-1 text-slate-600">{r.explanation}</p>
                        </div>
                        {r.status === 'ACTIVE' && (
                          <Button size="sm" variant="outline" onClick={() => handleLiftRestriction(r.id, detail.user.id)}>
                            Restore
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold uppercase tracking-wider text-slate-500">Admin Audit History</h3>
                <div className="mt-2 space-y-2">
                  {detail.auditHistory.length === 0 ? (
                    <p className="text-slate-400">No admin actions recorded for this account.</p>
                  ) : (
                    detail.auditHistory.map((h) => (
                      <div key={h.id} className="rounded-lg border bg-cream-50 p-2.5">
                        <p className="font-bold text-navy-900">{h.action}</p>
                        {h.reason && <p className="mt-0.5 text-slate-600">{h.reason}</p>}
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {new Date(h.createdAt).toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
