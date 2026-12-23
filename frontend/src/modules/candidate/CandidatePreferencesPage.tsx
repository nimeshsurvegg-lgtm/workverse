import { useEffect, useState } from 'react';
import { Ban, CheckCircle2, EyeOff, Loader2, Save, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

const DOMAINS = [
  'Software Engineering',
  'Backend Development',
  'Frontend Development',
  'Full Stack Development',
  'Data Engineering',
  'AI and Machine Learning',
  'Cloud and DevOps',
  'Product and Design',
];

const CITIES = ['Mumbai', 'Navi Mumbai', 'Pune', 'Bengaluru', 'Hyderabad', 'Delhi NCR'];

interface CompanyLite { id: string; name: string; location: string; industry: string }
interface BlockedItem { id: string; companyId: string; createdAt: string; company: CompanyLite }

export function CandidatePreferencesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [preferredLocation, setPreferredLocation] = useState('Mumbai');
  const [remotePreference, setRemotePreference] = useState('HYBRID');
  const [expectedSalaryMin, setExpectedSalaryMin] = useState('');
  const [expectedSalaryMax, setExpectedSalaryMax] = useState('');
  const [availability, setAvailability] = useState('IMMEDIATE');
  const [visibility, setVisibility] = useState('COMPANIES_ONLY');
  const [discoveryPaused, setDiscoveryPaused] = useState(false);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>(['Mumbai']);
  const [privacySettings, setPrivacySettings] = useState({
    discoverable: true,
    showEmail: false,
    showPhone: false,
    showResume: true,
    showSalary: true,
  });

  const [allCompanies, setAllCompanies] = useState<CompanyLite[]>([]);
  const [blocked, setBlocked] = useState<BlockedItem[]>([]);
  const [blockSelect, setBlockSelect] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      apiRequest<{
        preferences: {
          preferredLocation: string;
          remotePreference: string;
          expectedSalaryMin: number | null;
          expectedSalaryMax: number | null;
          availability: string;
          visibility: string;
          discoveryPaused: boolean;
          careerPreferences?: { domains?: string[]; cities?: string[] };
        };
        privacySettings: typeof privacySettings;
        blockedCompanies: BlockedItem[];
      }>('/candidate/preferences'),
      apiRequest<{ companies: CompanyLite[] }>('/recruitment/companies').catch(() => ({ companies: [] })),
    ])
      .then(([prefRes, compRes]) => {
        const p = prefRes.preferences;
        setPreferredLocation(p.preferredLocation || 'Mumbai');
        setRemotePreference(p.remotePreference || 'HYBRID');
        setExpectedSalaryMin(p.expectedSalaryMin ? String(p.expectedSalaryMin) : '');
        setExpectedSalaryMax(p.expectedSalaryMax ? String(p.expectedSalaryMax) : '');
        setAvailability(p.availability || 'IMMEDIATE');
        setVisibility(p.visibility || 'COMPANIES_ONLY');
        setDiscoveryPaused(Boolean(p.discoveryPaused));
        setSelectedDomains(p.careerPreferences?.domains || []);
        setSelectedCities(p.careerPreferences?.cities || [p.preferredLocation || 'Mumbai']);
        setPrivacySettings({ ...privacySettings, ...(prefRes.privacySettings || {}) });
        setBlocked(prefRes.blockedCompanies || []);
        setAllCompanies(compRes.companies || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await apiRequest('/candidate/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          preferredLocation,
          remotePreference,
          expectedSalaryMin: expectedSalaryMin ? Number(expectedSalaryMin) : null,
          expectedSalaryMax: expectedSalaryMax ? Number(expectedSalaryMax) : null,
          salaryCurrency: 'INR',
          availability,
          visibility,
          discoveryPaused,
          careerPreferences: { domains: selectedDomains, cities: selectedCities },
          privacySettings,
        }),
      });
      setMsg('Career preferences and privacy controls saved.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleBlock = async () => {
    if (!blockSelect) return;
    try {
      await apiRequest('/recruitment/blocked-companies', {
        method: 'POST',
        body: JSON.stringify({ companyId: blockSelect, reason: 'Candidate privacy preference' }),
      });
      setBlockSelect('');
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUnblock = async (companyId: string) => {
    await apiRequest(`/recruitment/blocked-companies/${companyId}`, { method: 'DELETE' });
    load();
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading preferences...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="cobalt">Career Preferences &amp; Privacy</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            What kind of opportunity are you looking for?
          </h1>
        </div>
        <Button variant="navy" size="sm" disabled={saving} onClick={handleSave}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Changes
        </Button>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      {/* Pause Discovery Banner */}
      <Card className={`flex flex-wrap items-center justify-between gap-4 p-5 ${discoveryPaused ? 'bg-sticky' : 'bg-cream-50'}`}>
        <div className="flex items-start gap-3">
          <EyeOff className="mt-0.5 h-5 w-5 text-ink" />
          <div>
            <h2 className="font-display text-base font-extrabold text-ink">
              {discoveryPaused ? 'Recruiter discovery is paused' : 'Take a break from recruiter discovery'}
            </h2>
            <p className="text-xs text-ink/80">
              Your profile stays saved, but new employer discovery is paused until you resume.
            </p>
          </div>
        </div>
        <Button
          variant={discoveryPaused ? 'navy' : 'outline'}
          size="sm"
          onClick={() => setDiscoveryPaused((v) => !v)}
        >
          {discoveryPaused ? 'Resume Discovery' : 'Pause Discovery'}
        </Button>
      </Card>

      {/* Domains & Cities */}
      <Card className="space-y-4 p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Target Domains &amp; Locations</h2>
        <div>
          <p className="mb-2 text-xs font-bold text-slate-600">Domains</p>
          <div className="flex flex-wrap gap-2">
            {DOMAINS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggle(selectedDomains, setSelectedDomains, d)}
                className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${selectedDomains.includes(d) ? 'border-ink bg-sticky text-ink' : 'border-ink/20 bg-white text-slate-700'}`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold text-slate-600">Preferred Cities (India-first)</p>
          <div className="flex flex-wrap gap-2">
            {CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggle(selectedCities, setSelectedCities, c)}
                className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${selectedCities.includes(c) ? 'border-ink bg-cobalt text-white' : 'border-ink/20 bg-white text-slate-700'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Work Arrangement</label>
            <Select value={remotePreference} onChange={(e) => setRemotePreference(e.target.value)}>
              <option value="HYBRID">Hybrid</option>
              <option value="REMOTE">Remote</option>
              <option value="ONSITE">On-site</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Notice Period</label>
            <Select value={availability} onChange={(e) => setAvailability(e.target.value)}>
              <option value="IMMEDIATE">Immediately available</option>
              <option value="15_DAYS">Within 15 days</option>
              <option value="30_DAYS">Within 30 days</option>
              <option value="60_DAYS">Within 60 days</option>
              <option value="90_DAYS">Within 90 days</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Profile Visibility</label>
            <Select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="PUBLIC">Discoverable (Public)</option>
              <option value="COMPANIES_ONLY">Verified Employers Only</option>
              <option value="PRIVATE">Private</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* INR Salary */}
      <Card className="space-y-3 p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Salary Expectations (INR / Year)</h2>
        <p className="text-xs text-slate-600">
          Helps match you with relevant roles. Your exact expectations are never exposed publicly by default.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Minimum acceptable (₹/yr)</label>
            <Input type="number" min={0} placeholder="e.g. 800000" value={expectedSalaryMin} onChange={(e) => setExpectedSalaryMin(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Expected annual CTC (₹/yr)</label>
            <Input type="number" min={0} placeholder="e.g. 1200000" value={expectedSalaryMax} onChange={(e) => setExpectedSalaryMax(e.target.value)} />
          </div>
        </div>
      </Card>

      {/* Privacy Flags */}
      <Card className="space-y-3 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <ShieldCheck className="h-5 w-5 text-cobalt" /> Contact &amp; Field Visibility
        </h2>
        <div className="grid gap-2 text-xs font-bold sm:grid-cols-2">
          {[
            { key: 'showEmail', label: 'Show email to authorised recruiters' },
            { key: 'showPhone', label: 'Show mobile only after permitted interaction' },
            { key: 'showResume', label: 'Allow resume preview on consent' },
            { key: 'showSalary', label: 'Include expected CTC in matches' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-2 rounded-xl border border-ink/15 bg-cream-50 p-3">
              <input
                type="checkbox"
                checked={Boolean(privacySettings[item.key as keyof typeof privacySettings])}
                onChange={(e) => setPrivacySettings({ ...privacySettings, [item.key]: e.target.checked })}
                className="accent-cobalt"
              />
              {item.label}
            </label>
          ))}
        </div>
      </Card>

      {/* Blocked Companies */}
      <Card className="space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <Ban className="h-5 w-5 text-red-600" /> Blocked Organisations
        </h2>
        <div className="flex flex-wrap gap-2">
          <Select value={blockSelect} onChange={(e) => setBlockSelect(e.target.value)} className="max-w-xs">
            <option value="">Select company to block...</option>
            {allCompanies
              .filter((c) => !blocked.some((b) => b.companyId === c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.location})</option>
              ))}
          </Select>
          <Button variant="destructive" size="sm" disabled={!blockSelect} onClick={handleBlock}>
            Block Company
          </Button>
        </div>
        {blocked.length === 0 ? (
          <p className="text-xs text-slate-500">No organisations blocked.</p>
        ) : (
          <div className="space-y-2">
            {blocked.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl border border-ink/20 bg-cream-50 px-3 py-2 text-xs">
                <span className="font-bold text-ink">{b.company.name} · {b.company.location}</span>
                <Button variant="outline" size="sm" onClick={() => handleUnblock(b.companyId)}>Remove</Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
