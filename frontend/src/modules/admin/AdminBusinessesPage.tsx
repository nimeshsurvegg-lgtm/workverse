import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface CompanyRow {
  id: string;
  name: string;
  industry: string;
  location: string;
  isVerified: boolean;
  verificationStatus: string;
  verificationNotes?: string | null;
  _count: { members: number; invitations: number; workspaces: number };
}

interface WorkspaceRow {
  id: string;
  name: string;
  city: string;
  address: string;
  isVerified: boolean;
  verificationStatus: string;
  verificationNotes?: string | null;
  owner: { fullName: string; email: string };
  _count: { desks: number; listings: number; reviews: number };
}

export function AdminBusinessesPage() {
  const [tab, setTab] = useState<'COMPANIES' | 'WORKSPACES'>('COMPANIES');
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [decisionTarget, setDecisionTarget] = useState<{
    id: string;
    name: string;
    entityType: 'COMPANY' | 'WORKSPACE';
    decision: string;
  } | null>(null);
  const [note, setNote] = useState('');

  const load = async () => {
    const res = await apiRequest<{ companies: CompanyRow[]; workspaces: WorkspaceRow[] }>('/admin/businesses');
    setCompanies(res.companies);
    setWorkspaces(res.workspaces);
  };

  useEffect(() => {
    load();
  }, []);

  const submitDecision = async () => {
    if (!decisionTarget) return;
    await apiRequest(`/admin/businesses/${decisionTarget.id}/decision`, {
      method: 'POST',
      body: JSON.stringify({
        entityType: decisionTarget.entityType,
        decision: decisionTarget.decision,
        note: note.trim(),
      }),
    });
    setNotice(`${decisionTarget.name} marked ${decisionTarget.decision}.`);
    setDecisionTarget(null);
    setNote('');
    load();
  };

  const requiresNote = decisionTarget
    ? ['REJECTED', 'ADDITIONAL_INFORMATION_REQUIRED', 'SUSPENDED', 'REVOKED'].includes(decisionTarget.decision)
    : false;

  return (
    <AdminShell
      screenNumber="55"
      title="Companies & Providers"
      subtitle="Review business applications, verify organisational identities and manage authorised marketplace participation separately."
    >
      {notice && (
        <div className="mb-4 rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
          {notice}
        </div>
      )}

      <div className="mb-5 flex gap-2">
        <Button
          size="sm"
          variant={tab === 'COMPANIES' ? 'navy' : 'outline'}
          onClick={() => setTab('COMPANIES')}
        >
          <Building2 className="h-3.5 w-3.5" /> Companies ({companies.length})
        </Button>
        <Button
          size="sm"
          variant={tab === 'WORKSPACES' ? 'navy' : 'outline'}
          onClick={() => setTab('WORKSPACES')}
        >
          Workspace Providers ({workspaces.length})
        </Button>
      </div>

      <div className="grid gap-4">
        {tab === 'COMPANIES' &&
          companies.map((c) => (
            <Card key={c.id} className="border-2 border-navy-900 bg-white p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-navy-900">{c.name}</h2>
                    <Badge variant={c.isVerified ? 'success' : 'warning'}>
                      {c.verificationStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {c.industry} · {c.location} · {c._count.members} members · {c._count.workspaces} spaces
                  </p>
                  {c.verificationNotes && (
                    <p className="mt-1 text-xs italic text-slate-500">Note: {c.verificationNotes}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="navy"
                    onClick={() =>
                      setDecisionTarget({ id: c.id, name: c.name, entityType: 'COMPANY', decision: 'APPROVED' })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDecisionTarget({
                        id: c.id,
                        name: c.name,
                        entityType: 'COMPANY',
                        decision: 'ADDITIONAL_INFORMATION_REQUIRED',
                      })
                    }
                  >
                    <ShieldAlert className="h-3.5 w-3.5" /> Request Info
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      setDecisionTarget({ id: c.id, name: c.name, entityType: 'COMPANY', decision: 'REJECTED' })
                    }
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              </div>
            </Card>
          ))}

        {tab === 'WORKSPACES' &&
          workspaces.map((w) => (
            <Card key={w.id} className="border-2 border-navy-900 bg-white p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-navy-900">{w.name}</h2>
                    <Badge variant={w.isVerified ? 'success' : 'warning'}>
                      {w.verificationStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {w.address}, {w.city} · Owner: {w.owner.fullName} · {w._count.desks} desks · {w._count.listings} listings
                  </p>
                  {w.verificationNotes && (
                    <p className="mt-1 text-xs italic text-slate-500">Note: {w.verificationNotes}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="navy"
                    onClick={() =>
                      setDecisionTarget({ id: w.id, name: w.name, entityType: 'WORKSPACE', decision: 'APPROVED' })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve Listing
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDecisionTarget({
                        id: w.id,
                        name: w.name,
                        entityType: 'WORKSPACE',
                        decision: 'ADDITIONAL_INFORMATION_REQUIRED',
                      })
                    }
                  >
                    Request Docs
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      setDecisionTarget({ id: w.id, name: w.name, entityType: 'WORKSPACE', decision: 'SUSPENDED' })
                    }
                  >
                    Suspend
                  </Button>
                </div>
              </div>
            </Card>
          ))}
      </div>

      {decisionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4">
          <Card className="w-full max-w-md border-2 border-navy-900 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-navy-900">
              {decisionTarget.decision.replace(/_/g, ' ')} — {decisionTarget.name}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Company and provider verification decisions are stored separately and logged in the tamper-evident audit chain.
            </p>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={requiresNote ? 'Required explanation...' : 'Optional reviewer notes...'}
              className="mt-4 w-full rounded-xl border-2 border-navy-900 p-2.5 text-xs"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setDecisionTarget(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="navy"
                disabled={requiresNote && note.trim().length < 5}
                onClick={submitDecision}
              >
                Confirm Decision
              </Button>
            </div>
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
