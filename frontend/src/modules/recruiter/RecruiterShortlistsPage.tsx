import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Trash2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface ShortlistRow {
  id: string;
  candidateId: string;
  stage: string;
  tags: string[];
  createdAt: string;
  candidate: {
    id: string;
    fullName: string;
    headline: string;
    preferredLocation: string;
    remotePreference: string;
    yearsExperience: number;
    availability: string;
    skills: string[];
  };
}

export function RecruiterShortlistsPage() {
  const [rows, setRows] = useState<ShortlistRow[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<{ shortlist: ShortlistRow[] }>('/recruiter/shortlists')
      .then((res) => setRows(res.shortlist || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleCompare = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const comparedRows = rows.filter((r) => selected.includes(r.candidateId));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Shortlists</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">Your talent, organised.</h1>
        <p className="mt-1 text-sm text-navy-700">Select up to 4 candidates to compare side by side.</p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading shortlists...
        </div>
      ) : rows.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm text-slate-600">No shortlisted candidates yet.</p>
          <Link to="/recruiter/talent" className="mt-4 inline-block"><Button variant="sticky" size="sm">Explore Talent →</Button></Link>
        </Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b-2 border-ink bg-cream-100 font-display font-extrabold text-ink">
              <tr>
                <th className="px-4 py-3">Compare</th>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Experience</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 bg-white">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.includes(r.candidateId)}
                      onChange={() => toggleCompare(r.candidateId)}
                      className="h-4 w-4 accent-cobalt"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/recruiter/candidates/${r.candidateId}`} className="font-display font-extrabold text-ink hover:text-cobalt">
                      {r.candidate.fullName}
                    </Link>
                    <p className="text-[11px] text-slate-600">{r.candidate.headline}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold">{r.candidate.preferredLocation}</td>
                  <td className="px-4 py-3 font-semibold">{r.candidate.yearsExperience} yrs</td>
                  <td className="px-4 py-3"><Badge className="bg-sticky text-ink">{r.stage}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link to={`/recruiter/invitations/new?candidateId=${r.candidateId}`}>
                        <Button variant="navy" size="sm">Invite</Button>
                      </Link>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={async () => {
                          await apiRequest(`/recruitment/shortlist/${r.candidateId}`, { method: 'DELETE' });
                          load();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {comparedRows.length >= 2 && (
        <Card className="overflow-x-auto bg-cream-50 p-6">
          <h2 className="font-display text-lg font-extrabold text-ink">Side-by-Side Comparison ({comparedRows.length})</h2>
          <div className="mt-4 grid min-w-[600px] gap-4" style={{ gridTemplateColumns: `repeat(${comparedRows.length}, minmax(0, 1fr))` }}>
            {comparedRows.map((r) => (
              <div key={r.candidateId} className="space-y-2 rounded-xl border-2 border-ink bg-white p-4 text-xs">
                <p className="font-display text-sm font-extrabold text-ink">{r.candidate.fullName}</p>
                <p className="text-cobalt font-bold">{r.candidate.headline}</p>
                <p><strong>City:</strong> {r.candidate.preferredLocation}</p>
                <p><strong>Mode:</strong> {r.candidate.remotePreference}</p>
                <p><strong>Exp:</strong> {r.candidate.yearsExperience} yrs</p>
                <p><strong>Skills:</strong> {r.candidate.skills.join(', ') || '—'}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
