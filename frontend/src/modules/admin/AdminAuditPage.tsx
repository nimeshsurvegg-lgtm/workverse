import { useEffect, useState } from 'react';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { downloadAdminCsv } from './AdminAnalyticsPage';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

interface AuditResponse {
  events: Array<{
    id: string;
    actorId: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string;
    result: string;
    severity: string;
    reason?: string | null;
    eventHash: string;
    previousHash: string;
    createdAt: string;
  }>;
  legacyLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    details?: string | null;
    createdAt: string;
    admin: { fullName: string };
  }>;
  summary: { totalEvents: number; highSeverityCount: number; legacyLogCount: number };
}

export function AdminAuditPage() {
  const [data, setData] = useState<AuditResponse | null>(null);
  const [q, setQ] = useState('');
  const [chainResult, setChainResult] = useState<{
    valid: boolean;
    checkedCount: number;
    brokenAtId: string | null;
  } | null>(null);

  const load = async () => {
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    const res = await apiRequest<AuditResponse>(`/admin/audit${qs}`);
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const verifyChain = async () => {
    const res = await apiRequest<{ verification: typeof chainResult }>('/admin/audit/verify-chain', {
      method: 'POST',
    });
    setChainResult(res.verification);
    load();
  };

  const downloadCsv = (type: 'audit' | 'users' | 'finance') => {
    downloadAdminCsv(type).catch(() => {});
  };

  return (
    <AdminShell
      screenNumber="58"
      title="Reports & Audit Logs"
      subtitle="Investigate administrative decisions, verify the SHA-256 audit hash chain and export authorised CSV reports."
      actions={
        <>
          <Button size="sm" variant="navy" onClick={verifyChain}>
            <ShieldCheck className="h-3.5 w-3.5" /> Verify Hash Chain
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadCsv('audit')}>
            <Download className="h-3.5 w-3.5" /> Export Audit CSV
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadCsv('users')}>
            <Download className="h-3.5 w-3.5" /> Export Users CSV
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadCsv('finance')}>
            <Download className="h-3.5 w-3.5" /> Export Finance CSV
          </Button>
        </>
      }
    >
      {chainResult && (
        <div
          className={`mb-5 flex items-center gap-2 rounded-xl border-2 p-3.5 text-xs font-bold ${
            chainResult.valid
              ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
              : 'border-red-600 bg-red-50 text-red-900'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {chainResult.valid
            ? `Hash chain intact: ${chainResult.checkedCount} chained audit event(s) verified from GENESIS.`
            : `Chain break detected at event ${chainResult.brokenAtId}. Investigate immediately.`}
        </div>
      )}

      {data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Card className="border-2 border-navy-900 bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Chained Audit Events</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
              {data.summary.totalEvents}
            </p>
          </Card>
          <Card className="border-2 border-navy-900 bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">High / Critical Severity</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
              {data.summary.highSeverityCount}
            </p>
          </Card>
          <Card className="border-2 border-navy-900 bg-white p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Legacy Action Logs</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
              {data.summary.legacyLogCount}
            </p>
          </Card>
        </div>
      )}

      <form
        className="mb-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <Input
          placeholder="Filter by action, reason or target ID..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-md"
        />
        <Button type="submit" size="sm" variant="navy">
          Filter
        </Button>
      </form>

      <Card className="overflow-x-auto border-2 border-navy-900 bg-white">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b-2 border-navy-900 bg-cream-50 text-[11px] font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!data || data.events.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No chained audit events recorded yet. Click Verify Hash Chain to record the first checkpoint.
                </td>
              </tr>
            ) : (
              data.events.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                    {new Date(e.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 font-bold text-navy-900">{e.action}</td>
                  <td className="px-4 py-3 text-slate-600">{e.targetType}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        e.severity === 'HIGH' || e.severity === 'CRITICAL'
                          ? 'destructive'
                          : e.severity === 'WARNING'
                          ? 'warning'
                          : 'outline'
                      }
                    >
                      {e.severity}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{e.reason || '—'}</td>
                  <td className="px-4 py-3 font-mono text-[10px] text-slate-500">
                    {e.eventHash.slice(0, 12)}…
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </AdminShell>
  );
}
