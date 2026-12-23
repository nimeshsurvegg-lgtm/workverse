import { useEffect, useState } from 'react';
import { Loader2, ShieldCheck, Users } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface Member { id: string; fullName: string; email: string; title: string; isOwner: boolean; isActive: boolean; joinedAt: string }

export function CompanyTeamPage() {
  const [companyName, setCompanyName] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ company: { name: string; isVerified: boolean }; members: Member[] }>('/company/team')
      .then((res) => {
        setCompanyName(res.company.name);
        setIsVerified(res.company.isVerified);
        setMembers(res.members);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading team...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="cobalt">Team &amp; Permissions</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            The right people. The right access.
          </h1>
          <p className="text-xs text-slate-600">Organisation: <strong>{companyName}</strong></p>
        </div>
        {isVerified && (
          <Badge className="bg-mint text-ink"><ShieldCheck className="mr-1 h-3 w-3" /> Verified</Badge>
        )}
      </div>

      <Card className="overflow-x-auto p-0">
        <div className="flex items-center gap-2 border-b-2 border-ink bg-cream-100 px-5 py-3">
          <Users className="h-4 w-4 text-cobalt" />
          <h2 className="font-display text-base font-extrabold text-ink">Authorised Members ({members.length})</h2>
        </div>
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-ink/20 bg-white font-display font-extrabold">
            <tr>
              <th className="px-5 py-3">Member</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 bg-white">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3 font-bold text-ink">
                  {m.fullName} {m.isOwner && <span className="ml-1 rounded bg-sticky px-1.5 py-0.5 text-[10px]">Owner</span>}
                </td>
                <td className="px-5 py-3 text-slate-600">{m.email}</td>
                <td className="px-5 py-3 font-semibold">{m.title}</td>
                <td className="px-5 py-3"><Badge className={m.isActive ? 'bg-mint text-ink' : 'bg-red-100 text-red-700'}>{m.isActive ? 'Active' : 'Suspended'}</Badge></td>
                <td className="px-5 py-3 text-slate-500">{new Date(m.joinedAt).toLocaleDateString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto p-6">
        <h2 className="mb-3 font-display text-base font-extrabold text-ink">Organisation Permission Matrix</h2>
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b-2 border-ink bg-cream-50 font-display font-extrabold">
            <tr>
              <th className="px-3 py-2">Capability</th>
              <th className="px-3 py-2">Owner</th>
              <th className="px-3 py-2">HR Director</th>
              <th className="px-3 py-2">Recruiter</th>
              <th className="px-3 py-2">Workspace Mgr</th>
              <th className="px-3 py-2">Finance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {[
              ['Company Profile', 'Manage', 'View', 'None', 'View', 'View'],
              ['Candidate Discovery', 'Manage', 'Manage', 'Assigned', 'None', 'None'],
              ['Interviews', 'Manage', 'Manage', 'Assigned', 'None', 'None'],
              ['Office Inventory', 'Manage', 'None', 'None', 'Manage', 'View'],
              ['External Bookings', 'Manage', 'None', 'None', 'Manage', 'View'],
              ['Financial Reports', 'Manage', 'None', 'None', 'Limited', 'Manage'],
            ].map((row) => (
              <tr key={row[0]}>
                <td className="px-3 py-2 font-bold text-ink">{row[0]}</td>
                {row.slice(1).map((cell, idx) => (
                  <td key={idx} className="px-3 py-2 text-slate-600">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
