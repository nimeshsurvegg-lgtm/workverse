import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, Loader2, MapPin, Search, Sparkles } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

interface CandidateHit {
  id: string;
  fullName: string;
  headline: string;
  preferredLocation: string;
  remotePreference: string;
  yearsExperience: number;
  availability: string;
  expectedSalaryMin: number | null;
  expectedSalaryMax: number | null;
  profileCompletion: number;
  skills: { name: string; level: string }[];
  isShortlisted: boolean;
  matchScore: number;
  matchReasons: string[];
}

interface SavedSearch { id: string; name: string; query: string; filtersJson: Record<string, string> }

export function RecruiterTalentPage() {
  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('');
  const [location, setLocation] = useState('ALL');
  const [remotePreference, setRemotePreference] = useState('ALL');
  const [sort, setSort] = useState('relevance');
  const [candidates, setCandidates] = useState<CandidateHit[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [saveName, setSaveName] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const runSearch = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (skill.trim()) params.set('skill', skill.trim());
    if (location !== 'ALL') params.set('location', location);
    if (remotePreference !== 'ALL') params.set('remotePreference', remotePreference);
    params.set('sort', sort);

    apiRequest<{ candidates: CandidateHit[] }>(`/recruiter/talent?${params.toString()}`)
      .then((res) => {
        setCandidates(res.candidates || []);
        setError('');
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  };

  const loadSaved = () => {
    apiRequest<{ searches: SavedSearch[] }>('/recruiter/searches')
      .then((res) => setSavedSearches(res.searches || []))
      .catch(() => {});
  };

  useEffect(() => {
    runSearch();
    loadSaved();
  }, []);

  const toggleShortlist = async (c: CandidateHit) => {
    if (c.isShortlisted) {
      await apiRequest(`/recruitment/shortlist/${c.id}`, { method: 'DELETE' });
    } else {
      await apiRequest('/recruitment/shortlist', { method: 'POST', body: JSON.stringify({ candidateId: c.id }) });
    }
    setCandidates((prev) => prev.map((x) => (x.id === c.id ? { ...x, isShortlisted: !x.isShortlisted } : x)));
    setMsg(c.isShortlisted ? `Removed ${c.fullName} from shortlist.` : `Added ${c.fullName} to shortlist.`);
  };

  const saveCurrentSearch = async () => {
    if (!saveName.trim()) return;
    await apiRequest('/recruiter/searches', {
      method: 'POST',
      body: JSON.stringify({ name: saveName.trim(), query: search, filtersJson: { skill, location, remotePreference, sort } }),
    });
    setSaveName('');
    setMsg('Search saved for your team.');
    loadSaved();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Talent Discovery</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Find the people who move your team forward.
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Privacy-aware server-side search. Blocked, paused, and private profiles are excluded
          automatically on the backend.
        </p>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      {/* Search & Filters */}
      <Card className="space-y-4 bg-cream-50 p-5">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="md:col-span-2">
            <Input
              placeholder="Role, skill, keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Input placeholder="Required skill (e.g. React)" value={skill} onChange={(e) => setSkill(e.target.value)} />
          <Select value={location} onChange={(e) => setLocation(e.target.value)}>
            <option value="ALL">All Cities</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Navi Mumbai">Navi Mumbai</option>
            <option value="Pune">Pune</option>
          </Select>
          <Select value={remotePreference} onChange={(e) => setRemotePreference(e.target.value)}>
            <option value="ALL">Any Work Mode</option>
            <option value="HYBRID">Hybrid</option>
            <option value="REMOTE">Remote</option>
            <option value="ONSITE">On-site</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="navy" size="sm" onClick={runSearch}>
              <Search className="h-4 w-4" /> Search Talent
            </Button>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-40">
              <option value="relevance">Sort: Relevance</option>
              <option value="recent">Sort: Updated</option>
              <option value="experience">Sort: Experience</option>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Input placeholder="Save search name..." value={saveName} onChange={(e) => setSaveName(e.target.value)} className="w-44" />
            <Button variant="outline" size="sm" onClick={saveCurrentSearch}>
              <Bookmark className="h-3.5 w-3.5" /> Save
            </Button>
          </div>
        </div>

        {savedSearches.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-ink/15 pt-3">
            {savedSearches.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSearch(s.query || '');
                  setSkill(s.filtersJson?.skill || '');
                  setLocation(s.filtersJson?.location || 'ALL');
                  setRemotePreference(s.filtersJson?.remotePreference || 'ALL');
                }}
                className="rounded-full border border-ink/30 bg-white px-3 py-1 text-[11px] font-bold text-ink hover:bg-sticky"
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Results */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Searching discoverable talent...
        </div>
      ) : candidates.length === 0 ? (
        <Card className="p-10 text-center">
          <h2 className="font-display text-xl font-extrabold text-ink">No candidates match these filters yet.</h2>
          <p className="mt-1 text-xs text-slate-600">Try broadening your search or clearing filters.</p>
          <Button
            className="mt-4"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch('');
              setSkill('');
              setLocation('ALL');
              setRemotePreference('ALL');
            }}
          >
            Clear Filters
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {candidates.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-ink">{c.fullName}</h2>
                    <p className="text-xs font-bold text-cobalt">{c.headline}</p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-600">
                      <MapPin className="h-3.5 w-3.5" /> {c.preferredLocation} · {c.remotePreference} · {c.yearsExperience} yrs
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-sticky px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                    <Sparkles className="h-3 w-3" /> {c.matchScore}% match
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.skills.slice(0, 5).map((s) => (
                    <span key={s.name} className="rounded-md border border-ink/20 bg-cream-100 px-2 py-0.5 text-[10px] font-bold text-ink">
                      {s.name}
                    </span>
                  ))}
                </div>

                {c.matchReasons.length > 0 && (
                  <p className="mt-2.5 text-[11px] text-slate-600">
                    Relevance estimate: {c.matchReasons.join(' · ')}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link to={`/recruiter/candidates/${c.id}`} className="flex-1">
                  <Button variant="navy" size="sm" className="w-full">View Profile</Button>
                </Link>
                <Button variant={c.isShortlisted ? 'accent' : 'outline'} size="sm" onClick={() => toggleShortlist(c)}>
                  {c.isShortlisted ? 'Shortlisted' : 'Shortlist'}
                </Button>
                <Link to={`/recruiter/invitations/new?candidateId=${c.id}`}>
                  <Button variant="sticky" size="sm">Invite</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
