import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';

export function RecruiterInviteNewPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    candidateId: searchParams.get('candidateId') || '',
    roleTitle: '',
    employmentType: 'FULL_TIME',
    salaryRange: '₹10–14 LPA',
    interviewType: 'VIDEO',
    scheduledAt: '',
    meetingLink: '',
    location: 'Mumbai',
    message:
      'Hello,\n\nOur team would love to invite you to an interview on WORKVERSE. Please review the proposed schedule and let us know what works best for you.',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest('/recruiter/invitations', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
        }),
      });
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="space-y-4 bg-mint p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-ink" />
          <h1 className="font-display text-2xl font-extrabold text-ink">Invitation Sent!</h1>
          <p className="text-sm text-ink/85">The candidate has been notified and added to your pipeline.</p>
          <Button variant="navy" onClick={() => navigate('/recruiter/interviews')}>View Interviews →</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Create Interview Invitation</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Invite candidate — Step {step} of 3
        </h1>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}

      <Card className="bg-cream-50 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Candidate Profile ID *</label>
                <Input required placeholder="UUID from Talent Discovery" value={form.candidateId} onChange={(e) => setForm({ ...form, candidateId: e.target.value })} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink">Job Role Title *</label>
                  <Input required placeholder="e.g. Backend Engineer" value={form.roleTitle} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink">Salary Range (INR) *</label>
                  <Input required placeholder="e.g. ₹10–14 LPA" value={form.salaryRange} onChange={(e) => setForm({ ...form, salaryRange: e.target.value })} />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Interview Type</label>
                <Select value={form.interviewType} onChange={(e) => setForm({ ...form, interviewType: e.target.value })}>
                  <option value="VIDEO">Video Call</option>
                  <option value="ONSITE">In-Person (On-site)</option>
                  <option value="PHONE">Phone Discussion</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Proposed Date &amp; Time</label>
                <Input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
              </div>
              <Input placeholder="Meeting link (optional)" value={form.meetingLink} onChange={(e) => setForm({ ...form, meetingLink: e.target.value })} />
              <Input placeholder="Office city / location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Recruiter Message *</label>
                <Textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </div>
              <div className="rounded-xl border border-ink/20 bg-white p-3.5 text-xs">
                <p className="font-extrabold text-ink">Review: {form.roleTitle || '—'} · {form.salaryRange}</p>
                <p className="text-slate-600">{form.interviewType} · {form.location}</p>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button type="button" variant="outline" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>
              ← Back
            </Button>
            {step < 3 ? (
              <Button type="button" variant="navy" onClick={() => setStep((s) => s + 1)}>
                Next →
              </Button>
            ) : (
              <Button type="submit" variant="sticky" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send Invitation
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
