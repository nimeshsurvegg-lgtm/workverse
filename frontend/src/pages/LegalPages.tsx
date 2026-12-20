import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { CheckCircle2 } from 'lucide-react';

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Badge>Legal</Badge>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">Terms of Service</h1>
      <Card className="mt-6 space-y-4 p-8 text-sm leading-relaxed text-slate-600">
        <p>
          Welcome to WORKVERSE. By creating an account or booking a workspace, you agree to use
          both the Reverse Recruitment and DeskShare marketplaces responsibly and lawfully.
        </p>
        <p>
          Candidates are never charged to receive interview invitations. Companies and workspace
          providers represent that all role details, salary ranges, and workspace availability are
          accurate.
        </p>
      </Card>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Badge>Privacy</Badge>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">Privacy Policy</h1>
      <Card className="mt-6 space-y-4 p-8 text-sm leading-relaxed text-slate-600">
        <p>
          WORKVERSE maintains strict data separation between Reverse Recruitment and DeskShare.
          Your workspace booking history is private and never exposed to recruiters or companies.
        </p>
        <p>
          Candidates control profile visibility (Public, Companies Only, or Private) and may block
          specific companies at any time.
        </p>
      </Card>
    </div>
  );
}

export function CancellationPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Badge>DeskShare Policy</Badge>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">
        Workspace Cancellation Policy
      </h1>
      <Card className="mt-6 space-y-4 p-8 text-sm leading-relaxed text-slate-600">
        <p>
          Standard DeskShare bookings follow each workspace&apos;s published cancellation window and
          refund eligibility rules shown before checkout. In demo mode, refunds are simulated and
          clearly labelled as such — no real payment gateway charge or refund occurs.
        </p>
      </Card>
    </div>
  );
}

import { apiRequest } from '@/services/api';
import { Select } from '@/components/ui/Input';

export function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    category: 'GENERAL',
    message: '',
    consent: false,
    website: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentMsg, setSentMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ message: string }>('/v1/public/enquiries', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSentMsg(res.message);
    } catch (err) {
      setError((err as Error).message || 'Could not submit enquiry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <Badge>Support &amp; Enquiries</Badge>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">Contact WORKVERSE</h1>
      <p className="mt-1 text-sm text-slate-600">
        Enquiries are stored securely in the database for review.
      </p>
      <Card className="mt-6 p-8">
        {sentMsg ? (
          <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-4 text-sm font-bold text-ink">
            <CheckCircle2 className="h-5 w-5 shrink-0" /> {sentMsg}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {error}
              </p>
            )}
            <Input
              required
              placeholder="Your Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              type="email"
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Mobile (optional)"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              />
              <Select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="GENERAL">General</option>
                <option value="EMPLOYER">Employer</option>
                <option value="WORKSPACE_PROVIDER">Workspace Provider</option>
                <option value="PARTNERSHIP">Partnership</option>
                <option value="SUPPORT">Support</option>
              </Select>
            </div>
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
            <Textarea
              required
              placeholder="How can we help? (at least 10 characters)"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
            <label className="flex items-start gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                required
                checked={form.consent}
                onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                className="mt-0.5"
              />
              I consent to WORKVERSE storing my enquiry details so the team can respond.
            </label>
            <Button type="submit" variant="navy" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Enquiry'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
