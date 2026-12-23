import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Save, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';

interface Branch { id: string; name: string; address: string; city: string; isActive: boolean; desksCount: number }

export function CompanyProfilePage() {
  const [form, setForm] = useState({ name: '', industry: '', size: '11-50', website: '', description: '', location: '' });
  const [isVerified, setIsVerified] = useState(false);
  const [completionPct, setCompletionPct] = useState(0);
  const [checks, setChecks] = useState<{ label: string; done: boolean }[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{
      company: typeof form & { isVerified: boolean };
      branches: Branch[];
      completionPct: number;
      checks: { label: string; done: boolean }[];
    }>('/company/profile')
      .then((res) => {
        setForm({
          name: res.company.name || '',
          industry: res.company.industry || '',
          size: res.company.size || '11-50',
          website: res.company.website || '',
          description: res.company.description || '',
          location: res.company.location || '',
        });
        setIsVerified(res.company.isVerified);
        setCompletionPct(res.completionPct);
        setChecks(res.checks);
        setBranches(res.branches);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await apiRequest('/company/profile', { method: 'PATCH', body: JSON.stringify(form) });
      setMsg('Company profile updated successfully.');
      load();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading company profile...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge className="bg-sticky text-ink">Company Profile</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Build your company&apos;s presence on WORKVERSE.
          </h1>
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 text-xs font-extrabold ${isVerified ? 'bg-mint text-ink' : 'bg-sticky text-ink'}`}>
          <ShieldCheck className="h-3.5 w-3.5" /> {isVerified ? 'Verified' : 'Verification Pending'}
        </span>
      </div>

      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-8">
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Company Name</label>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Industry</label>
                <Input required value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Company Size</label>
                <Select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
                  <option value="1-10">1–10 employees</option>
                  <option value="11-50">11–50 employees</option>
                  <option value="51-200">51–200 employees</option>
                  <option value="201-500">201–500 employees</option>
                  <option value="500+">500+ employees</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Headquarters</label>
                <Input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">Website URL</label>
              <Input type="url" placeholder="https://example.com" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">Company Description</label>
              <Textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <Button type="submit" variant="navy" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Profile
            </Button>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-4">
          <Card className="bg-cream-50 p-5">
            <h2 className="font-display text-base font-extrabold text-ink">Profile Completion: {completionPct}%</h2>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cream-200">
              <div className="h-full rounded-full bg-cobalt" style={{ width: `${completionPct}%` }} />
            </div>
            <ul className="mt-3 space-y-1.5 text-xs">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2 font-semibold text-ink">
                  <CheckCircle2 className={`h-3.5 w-3.5 ${c.done ? 'text-emerald-700' : 'text-slate-300'}`} />
                  {c.label}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink">Linked Offices ({branches.length})</h2>
            <div className="mt-2 space-y-2 text-xs">
              {branches.length === 0 ? (
                <p className="text-slate-500">No office locations linked yet.</p>
              ) : (
                branches.map((b) => (
                  <div key={b.id} className="rounded-lg border border-ink/15 bg-cream-50 p-2.5">
                    <p className="font-bold text-ink">{b.name}</p>
                    <p className="text-slate-600">{b.city} · {b.desksCount} desks</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
