import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { CheckCircle2 } from 'lucide-react';

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Badge>Legal</Badge>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">Terms of Service</h1>
      <Card className="mt-6 space-y-4 p-8 text-sm leading-relaxed text-slate-600">
        <p>
          Welcome to WORKVERSE. By accessing our unified Reverse Recruitment and DeskShare
          marketplace, you agree to provide accurate profile and workspace information and respect
          role-based permissions.
        </p>
        <p>
          DEMO NOTICE: Subscription tiers, demo companies, and checkout payments in this MVP use
          simulated demo records for demonstration purposes.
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
          WORKVERSE enforces strict module separation: candidate recruitment visibility controls and
          blocked-company lists apply exclusively to Reverse Recruitment.
        </p>
        <p>
          Workspace booking history is strictly private to your account and never exposed to
          recruiters or competing companies.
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
          clearly labelled as such.
        </p>
      </Card>
    </div>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <Badge>Support</Badge>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">Contact &amp; Support</h1>
      <Card className="mt-6 p-8">
        {sent ? (
          <div className="flex items-center gap-2 text-sm text-emerald-700">
            <CheckCircle2 className="h-5 w-5" /> Message received! Our support team will reply to
            your email shortly.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input required placeholder="Your Name" />
            <Input type="email" required placeholder="you@company.com" />
            <Input required placeholder="Subject" />
            <Textarea required placeholder="How can we help?" />
            <Button type="submit" variant="navy">
              Send Message
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
