import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookmarkCheck, Briefcase, GitCompare } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { SupportingShell } from './SupportingShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

// Saved Searches
export function RecruiterSavedSearchesPage() {
  const [searches, setSearches] = useState<Array<{ id: string; name: string; query: string; createdAt: string }>>([]);

  useEffect(() => {
    apiRequest<{ savedSearches: typeof searches }>('/recruiter/saved-searches')
      .then((r) => setSearches(r.savedSearches || []))
      .catch(() => {});
  }, []);

  return (
    <SupportingShell
      screen="69"
      moduleLabel="Recruiter"
      backTo="/recruiter/discover"
      backLabel="Back to Talent Discovery"
      title="Saved Searches"
      subtitle="Company-scoped candidate search criteria dynamically respecting live privacy settings."
    >
      {searches.length === 0 ? (
        <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          <BookmarkCheck className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          No saved searches yet. Save a search filter from Talent Discovery.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {searches.map((s) => (
            <Card key={s.id} className="border-2 border-navy-900 bg-white p-5">
              <h2 className="font-display text-lg font-bold text-navy-900">{s.name}</h2>
              <p className="mt-1 text-xs text-slate-600">Query: {s.query || 'All eligible candidates'}</p>
              <p className="mt-1 text-[11px] text-slate-400">Saved {new Date(s.createdAt).toLocaleDateString('en-IN')}</p>
              <Link to="/recruiter/discover" className="mt-3 inline-block">
                <Button size="sm" variant="navy">Open Results →</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </SupportingShell>
  );
}

// Candidate Comparison
export function RecruiterCandidateComparisonPage() {
  const [candidates, setCandidates] = useState<Array<{
    id: string;
    headline: string;
    yearsExperience: number;
    preferredLocation: string;
    expectedSalaryMin?: number;
    expectedSalaryMax?: number;
    availability: string;
    user: { fullName: string };
    skills: Array<{ skill: { name: string } }>;
  }>>([]);

  useEffect(() => {
    apiRequest<{ candidates: typeof candidates }>('/recruiter/candidates')
      .then((r) => setCandidates((r.candidates || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <SupportingShell
      screen="70"
      moduleLabel="Recruiter"
      backTo="/recruiter/shortlists"
      backLabel="Back to Shortlists"
      title="Candidate Comparison"
      subtitle="Side-by-side evaluation using only privacy-permitted fields."
    >
      {candidates.length === 0 ? (
        <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          <GitCompare className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          No candidates available for comparison.
        </Card>
      ) : (
        <Card className="overflow-x-auto border-2 border-navy-900 bg-white">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b-2 border-navy-900 bg-cream-50">
              <tr>
                <th className="px-4 py-3 font-bold uppercase text-slate-500">Criterion</th>
                {candidates.map((c) => (
                  <th key={c.id} className="px-4 py-3 font-display text-sm font-extrabold text-navy-900">
                    {c.user.fullName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-3 font-bold text-slate-600">Headline</td>
                {candidates.map((c) => <td key={c.id} className="px-4 py-3">{c.headline}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-600">Experience</td>
                {candidates.map((c) => <td key={c.id} className="px-4 py-3">{c.yearsExperience} years</td>)}
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-600">Location</td>
                {candidates.map((c) => <td key={c.id} className="px-4 py-3">{c.preferredLocation}</td>)}
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-600">Expected CTC</td>
                {candidates.map((c) => (
                  <td key={c.id} className="px-4 py-3">
                    {c.expectedSalaryMin ? `₹${c.expectedSalaryMin}–${c.expectedSalaryMax || c.expectedSalaryMin} LPA` : 'Not disclosed'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-600">Availability</td>
                {candidates.map((c) => <td key={c.id} className="px-4 py-3"><Badge variant="outline">{c.availability}</Badge></td>)}
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-600">Skills</td>
                {candidates.map((c) => (
                  <td key={c.id} className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {c.skills.slice(0, 4).map((s) => <Badge key={s.skill.name} variant="outline">{s.skill.name}</Badge>)}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      )}
    </SupportingShell>
  );
}

// Campaign Details
export function RecruiterCampaignDetailPage() {
  const { campaignId } = useParams();
  const [stats, setStats] = useState<{ totalShortlisted?: number; totalInvitations?: number; interviewsCompleted?: number }>({});

  useEffect(() => {
    apiRequest<{ stats: typeof stats }>('/recruiter/dashboard')
      .then((r) => setStats(r.stats || {}))
      .catch(() => {});
  }, [campaignId]);

  return (
    <SupportingShell
      screen="71"
      moduleLabel="Recruiter"
      backTo="/recruiter/pipeline"
      backLabel="Back to Pipeline"
      title={`Campaign Details (${campaignId || 'Active'})`}
      subtitle="Hiring campaign overview, pipeline progress and recruiter team metrics."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-2 border-navy-900 bg-white p-5">
          <Briefcase className="h-5 w-5 text-cobalt-700" />
          <p className="mt-2 text-xs font-bold uppercase text-slate-500">Shortlisted</p>
          <p className="font-display text-2xl font-extrabold text-navy-900">{stats.totalShortlisted ?? 0}</p>
        </Card>
        <Card className="border-2 border-navy-900 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Invitations Sent</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-navy-900">{stats.totalInvitations ?? 0}</p>
        </Card>
        <Card className="border-2 border-navy-900 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Interviews Completed</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-navy-900">{stats.interviewsCompleted ?? 0}</p>
        </Card>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/recruiter/pipeline"><Button size="sm" variant="navy">Open Pipeline Board</Button></Link>
        <Link to="/recruiter/analytics"><Button size="sm" variant="outline">View Recruitment Analytics</Button></Link>
      </div>
    </SupportingShell>
  );
}
