import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface FinanceResponse {
  summary: {
    grossVolume: number;
    collectedLive: number;
    demoVolume: number;
    pendingAmount: number;
    failedCount: number;
    refundedTotal: number;
    platformCommissionLive: number;
    platformCommissionDemo: number;
    providerPayableLive: number;
    commissionPercent: number;
  };
  transactions: Array<{
    id: string;
    bookingRef: string;
    customer: string;
    workspace: string;
    amount: number;
    commission: number;
    providerAmount: number;
    provider: string;
    status: string;
    bookingStatus: string;
    refundAmount: number;
    createdAt: string;
  }>;
  payouts: Array<{
    workspace: string;
    city: string;
    bookings: number;
    gross: number;
    commission: number;
    payable: number;
  }>;
  reconciliationIssues: Array<{
    reference: string;
    issueType: string;
    expected: number;
    recorded: number;
    difference: number;
    note: string;
  }>;
}

export function AdminFinancePage() {
  const [tab, setTab] = useState<'TRANSACTIONS' | 'PAYOUTS' | 'RECONCILIATION'>('TRANSACTIONS');
  const [data, setData] = useState<FinanceResponse | null>(null);

  useEffect(() => {
    apiRequest<FinanceResponse>('/admin/finance/overview').then(setData).catch(() => {});
  }, []);

  return (
    <AdminShell
      screenNumber="57"
      title="Financial Operations"
      subtitle="Monitor transactions, reconcile bookings, review commissions and keep DEMO transactions strictly separated from live settlements."
    >
      <div className="mb-6 flex items-start gap-2 rounded-xl border-2 border-cobalt-700 bg-blue-50 p-3.5 text-xs text-navy-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cobalt-700" />
        <p>
          <strong>Payment Integrity Guard:</strong> Administrators cannot manually mark pending or failed payments as paid.{' '}
          <code>DEMO_CARD</code> transactions are tracked separately until a live gateway (Razorpay / Stripe) is configured.
        </p>
      </div>

      {data && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Gross Volume (All)', data.summary.grossVolume, 'Includes DEMO & pending'],
              ['Live Collected (PAID)', data.summary.collectedLive, 'Gateway-verified settlements'],
              ['DEMO Mode Volume', data.summary.demoVolume, 'Not live collected revenue'],
              [`Live Commission (${data.summary.commissionPercent}%)`, data.summary.platformCommissionLive, 'From PAID bookings only'],
            ].map(([label, val, hint]) => (
              <Card key={label as string} className="border-2 border-navy-900 bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-navy-900">
                  ₹{Number(val).toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
              </Card>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={tab === 'TRANSACTIONS' ? 'navy' : 'outline'}
              onClick={() => setTab('TRANSACTIONS')}
            >
              Transactions ({data.transactions.length})
            </Button>
            <Button
              size="sm"
              variant={tab === 'PAYOUTS' ? 'navy' : 'outline'}
              onClick={() => setTab('PAYOUTS')}
            >
              Provider Payouts ({data.payouts.length})
            </Button>
            <Button
              size="sm"
              variant={tab === 'RECONCILIATION' ? 'navy' : 'outline'}
              onClick={() => setTab('RECONCILIATION')}
            >
              Reconciliation ({data.reconciliationIssues.length})
            </Button>
          </div>

          {tab === 'TRANSACTIONS' && (
            <Card className="overflow-x-auto border-2 border-navy-900 bg-white">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b-2 border-navy-900 bg-cream-50 text-[11px] font-bold uppercase">
                  <tr>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Customer / Space</th>
                    <th className="px-4 py-3">Gross</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Gateway</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono font-bold text-navy-900">{t.bookingRef}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{t.customer}</p>
                        <p className="text-slate-500">{t.workspace}</p>
                      </td>
                      <td className="px-4 py-3 font-bold">₹{t.amount.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-slate-600">₹{t.commission.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-slate-600">₹{t.providerAmount.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3">{t.provider}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            t.status === 'PAID'
                              ? 'success'
                              : t.status === 'DEMO'
                              ? 'warning'
                              : t.status === 'FAILED'
                              ? 'destructive'
                              : 'outline'
                          }
                        >
                          {t.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {tab === 'PAYOUTS' && (
            <div className="grid gap-4 md:grid-cols-2">
              {data.payouts.map((p) => (
                <Card key={p.workspace} className="border-2 border-navy-900 bg-white p-5 text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold text-navy-900">{p.workspace}</h3>
                      <p className="text-slate-500">
                        {p.city} · {p.bookings} transaction(s)
                      </p>
                    </div>
                    <Badge variant="outline">CALCULATED</Badge>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-3">
                    <div>
                      <p className="text-slate-500">Gross</p>
                      <p className="font-bold text-navy-900">₹{p.gross.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Fee</p>
                      <p className="font-bold text-navy-900">₹{p.commission.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Payable</p>
                      <p className="font-bold text-emerald-700">₹{p.payable.toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {tab === 'RECONCILIATION' && (
            <div className="space-y-3">
              {data.reconciliationIssues.length === 0 ? (
                <Card className="flex items-center gap-2 border-2 border-emerald-600 bg-emerald-50 p-5 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4" /> Zero reconciliation mismatches detected.
                </Card>
              ) : (
                data.reconciliationIssues.map((iss, idx) => (
                  <Card key={idx} className="border-2 border-navy-900 bg-white p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        <span className="font-mono font-bold text-navy-900">{iss.reference}</span>
                        <Badge variant="warning">{iss.issueType}</Badge>
                      </div>
                      <span className="font-bold text-slate-700">
                        Diff: ₹{iss.difference.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{iss.note}</p>
                  </Card>
                ))
              )}
            </div>
          )}
        </>
      )}
    </AdminShell>
  );
}
