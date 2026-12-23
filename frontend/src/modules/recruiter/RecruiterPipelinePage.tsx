import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';

const STAGES = [
  'DISCOVERED',
  'SHORTLISTED',
  'INVITED',
  'ACCEPTED',
  'INTERVIEW_SCHEDULED',
  'INTERVIEW_COMPLETED',
  'SELECTED',
  'REJECTED',
];

interface PipelineRow {
  id: string;
  candidateId: string;
  stage: string;
  updatedAt: string;
  candidate: { id: string; headline: string; user: { fullName: string } };
}

export function RecruiterPipelinePage() {
  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [rows, setRows] = useState<PipelineRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ pipeline: PipelineRow[] }>('/recruiter/pipeline')
      .then((res) => setRows(res.pipeline || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const moveStage = async (candidateId: string, stage: string) => {
    await apiRequest('/recruiter/pipeline/transition', {
      method: 'POST',
      body: JSON.stringify({ candidateId, stage }),
    });
    setMsg(`Moved candidate to ${stage.replace(/_/g, ' ')}.`);
    load();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="cobalt">Recruitment Pipeline</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">Move great talent forward.</h1>
        </div>
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-0.5 text-xs font-extrabold">
          {(['kanban', 'table'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-full px-3.5 py-1 capitalize ${view === v ? 'bg-sticky text-ink' : 'text-ink'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading pipeline...</div>
      ) : view === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageRows = rows.filter((r) => r.stage === stage);
            return (
              <div key={stage} className="w-64 shrink-0 space-y-2.5 rounded-2xl border-2 border-ink bg-cream-100 p-3">
                <div className="flex items-center justify-between px-1">
                  <p className="font-display text-xs font-extrabold text-ink">{stage.replace(/_/g, ' ')}</p>
                  <span className="rounded-full border border-ink bg-white px-2 py-0.5 text-[10px] font-extrabold">{stageRows.length}</span>
                </div>
                {stageRows.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-ink/20 bg-white/60 p-3 text-center text-[11px] text-slate-400">Empty</p>
                ) : (
                  stageRows.map((r) => (
                    <div key={r.id} className="space-y-2 rounded-xl border-2 border-ink bg-white p-3 text-xs shadow-brutal-sm">
                      <Link to={`/recruiter/candidates/${r.candidateId}`} className="font-display font-extrabold text-ink hover:text-cobalt">
                        {r.candidate.user.fullName}
                      </Link>
                      <p className="truncate text-[11px] text-slate-600">{r.candidate.headline}</p>
                      <Select value={r.stage} onChange={(e) => moveStage(r.candidateId, e.target.value)} className="h-8 text-[11px]">
                        {STAGES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                      </Select>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b-2 border-ink bg-cream-100 font-display font-extrabold">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Move To</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 bg-white">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-bold text-ink">{r.candidate.user.fullName}</td>
                  <td className="px-4 py-3"><Badge className="bg-sticky text-ink">{r.stage}</Badge></td>
                  <td className="px-4 py-3 text-slate-500">{new Date(r.updatedAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="outline" onClick={() => moveStage(r.candidateId, 'SHORTLISTED')}>Reset</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
