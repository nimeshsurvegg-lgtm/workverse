import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';

export function ProviderAddWorkspacePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '',
    description: '',
    address: '',
    city: 'Mumbai',
    latitude: '19.076',
    longitude: '72.8777',
    facilities: 'WiFi, AC, Power Backup, Coffee',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdId, setCreatedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{ workspace: { id: string } }>('/deskshare/workspaces', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          address: form.address,
          city: form.city,
          country: 'India',
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          photos: ['/images/deskshare-hero.jpg'],
          facilities: form.facilities.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      setCreatedId(res.workspace.id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (createdId) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="space-y-4 bg-mint p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-ink" />
          <h1 className="font-display text-2xl font-extrabold text-ink">Workspace Created!</h1>
          <p className="text-sm text-ink/85">
            Your listing is saved and pending verification. Add desks &amp; floor inventory next.
          </p>
          <Button variant="navy" onClick={() => navigate('/provider/listings')}>View My Listings →</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Add Workspace</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Bring your workspace to WORKVERSE — Step {step} of 3
        </h1>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}

      <Card className="bg-cream-50 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Workspace Name *</label>
                <Input required placeholder="e.g. Andheri Studio Loft" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Description *</label>
                <Textarea required minLength={10} placeholder="Describe the space, vibe, lighting, and suitability..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </>
          )}

          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-ink">Street Address *</label>
                <Input required placeholder="Building, Floor, Area" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">City</label>
                <Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                  <option value="Mumbai">Mumbai</option>
                  <option value="Navi Mumbai">Navi Mumbai</option>
                  <option value="Pune">Pune</option>
                </Select>
              </div>
              <Input placeholder="Latitude" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
              <Input placeholder="Longitude" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Facilities (comma-separated)</label>
                <Input value={form.facilities} onChange={(e) => setForm({ ...form, facilities: e.target.value })} />
              </div>
              <div className="rounded-xl border border-ink/20 bg-white p-4 text-xs">
                <p className="font-extrabold text-ink">Review: {form.name || '—'} ({form.city})</p>
                <p className="text-slate-600">{form.address}</p>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button type="button" variant="outline" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>← Back</Button>
            {step < 3 ? (
              <Button type="button" variant="navy" onClick={() => setStep((s) => s + 1)}>Continue →</Button>
            ) : (
              <Button type="submit" variant="sticky" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Submit Workspace
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
