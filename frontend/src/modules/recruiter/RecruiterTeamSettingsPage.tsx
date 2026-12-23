import { useEffect, useState } from 'react';
import { Building2, Loader2, ShieldCheck, Users } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface TeamPayload {
  company: { id: string; name: string; industry: string; location: string; isVerified: boolean };
  currentUserIsOwner: boolean;
  members: { id: string; fullName: string; email: string; title: string; isOwner: boolean; isActive: boolean; joinedAt: string }[];
  savedSearches: { id: string; name: string; query: string }[];
}

export function RecruiterTeamSettingsPage() {
  const [data, setData] = useState<TeamPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<TeamPayload>('/recruiter/team')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading organisation settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Team &amp; Settings</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Organisation, team &amp; permissions
        </h1>
      </div>

      <Card className="bg-cream-50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-sticky">
              <Building2 className="h-5 w-5 text-ink" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-ink">{data.company.name}</h2>
              <p className="text-xs text-slate-600">{data.company.industry} · {data.company.location}</p>
            </div>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 text-xs font-extrabold ${data.company.isVerified ? 'bg-mint text-ink' : 'bg-sticky text-ink'}`}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {data.company.isVerified ? 'Verified Organisation' : 'Verification Pending'}
          </span>
        </div>
      </Card>

      <Card className="overflow-x-auto p-0">
        <div className="flex items-center gap-2 border-b-2 border-ink bg-cream-100 px-5 py-3">
          <Users className="h-4 w-4 text-cobalt" />
          <h3 className="font-display text-base font-extrabold text-ink">Team Members ({data.members.length})</h3>
        </div>
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-ink/20 bg-white font-display font-extrabold">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Role / Title</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 bg-white">
            {data.members.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3 font-bold text-ink">{m.fullName} {m.isOwner && <span className="ml-1 rounded bg-sticky px-1.5 py-0.5 text-[10px]">Owner</span>}</td>
                <td className="px-5 py-3 text-slate-600">{m.email}</td>
                <td className="px-5 py-3 font-semibold">{m.title}</td>
                <td className="px-5 py-3"><Badge className={m.isActive ? 'bg-mint text-ink' : 'bg-red-100 text-red-700'}>{m.isActive ? 'Active' : 'Suspended'}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-3 p-6">
        <h3 className="font-display text-base font-extrabold text-ink">Role Permissions Matrix</h3>
        <div className="grid gap-3 text-xs sm:grid-cols-3">
          {[
            { role: 'Organisation Owner', perms: 'Memberships, settings, analytics, hiring & DeskShare config.' },
            { role: 'Recruiter', perms: 'Discovery, shortlists, invitations, interviews & pipeline.' },
            { role: 'Interviewer', perms: 'Assigned interviews and private feedback only.' },
          ].map((r) => (
            <div key={r.role} className="rounded-xl border border-ink/20 bg-cream-50 p-3.5">
              <p className="font-display font-extrabold text-ink">{r.role}</p>
              <p className="mt-1 text-slate-600">{r.perms}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-2 p-6">
        <h3 className="font-display text-base font-extrabold text-ink">Saved Searches ({data.savedSearches.length})</h3>
        {data.savedSearches.length === 0 ? (
          <p className="text-xs text-slate-500">No saved searches yet. Save one from Talent Discovery.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.savedSearches.map((s) => (
              <span key={s.id} className="rounded-full border border-ink bg-cream-50 px-3 py-1 text-xs font-bold">
                {s.name}
              </span>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
