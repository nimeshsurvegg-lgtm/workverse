import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Scale, Send, ShieldAlert, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { SupportingShell } from './SupportingShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

// Admin Verification Details
export function AdminVerificationDetailPage() {
  const { verificationId } = useParams();
  return (
    <SupportingShell
      screen="89"
      moduleLabel="Admin"
      backTo="/admin/organizations"
      backLabel="Back to Companies & Providers"
      title={`Verification Review (${verificationId?.slice(0, 8) || 'Case'})`}
      subtitle="Authorised review workspace separating company and workspace provider verification."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-cobalt-700" />
          <p className="font-display text-base font-bold text-navy-900">Verification ID: {verificationId}</p>
        </div>
        <p className="text-slate-600">All approval, rejection, and info-required decisions are recorded inside the SHA-256 hash-chained AuditEvent trail.</p>
        <Link to="/admin/organizations"><Button size="sm" variant="navy">Open Verification Queue</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Admin Dispute Details
export function AdminDisputeDetailPage() {
  const { disputeId } = useParams();
  return (
    <SupportingShell
      screen="90"
      moduleLabel="Admin"
      backTo="/admin/moderation"
      backLabel="Back to Moderation"
      title={`Dispute Case (${disputeId?.slice(0, 8) || 'Case'})`}
      subtitle="Dispute resolution kept separate from verified financial refund execution."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-cobalt-700" />
          <p className="font-display text-base font-bold text-navy-900">Dispute Reference: {disputeId}</p>
        </div>
        <p className="text-slate-600">Dispute outcomes do not automatically mark refunds completed; financial actions route through Financial Operations (Screen 57).</p>
        <Link to="/admin/finance"><Button size="sm" variant="outline">Open Financial Operations</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Admin Moderation Case
export function AdminModerationCasePage() {
  const { caseId } = useParams();
  return (
    <SupportingShell
      screen="91"
      moduleLabel="Admin"
      backTo="/admin/moderation"
      backLabel="Back to Moderation"
      title={`Moderation Case (${caseId?.slice(0, 8) || 'Case'})`}
      subtitle="Evidence-based trust & safety investigation record."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          <p className="font-display text-base font-bold text-navy-900">Case ID: {caseId}</p>
        </div>
        <p className="text-slate-600">Reporter identities remain restricted; decisions require documented policy rationale and write directly to the audit chain.</p>
        <Link to="/admin/moderation"><Button size="sm" variant="navy">Return to Moderation Queue</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Support Ticket Details
export function SupportTicketDetailPage() {
  const { ticketId } = useParams();
  const [ticket, setTicket] = useState<{ id: string; reference: string; subject: string; category: string; priority: string; status: string; description: string; createdAt: string } | null>(null);

  useEffect(() => {
    if (!ticketId) return;
    apiRequest<{ ticket: typeof ticket }>(`/support/tickets/${ticketId}`)
      .then((r) => setTicket(r.ticket))
      .catch(() => {});
  }, [ticketId]);

  return (
    <SupportingShell
      screen="92"
      moduleLabel="Support"
      backTo="/support"
      backLabel="Back to Help Centre"
      title={ticket?.reference || 'Ticket Details'}
      subtitle={ticket?.subject || 'Support ticket overview'}
      actions={ticket && <Link to={`/support/tickets/${ticket.id}/conversation`}><Button size="sm" variant="navy">Open Conversation →</Button></Link>}
    >
      {!ticket ? (
        <Card className="p-8 text-center text-sm text-slate-500">Ticket not found or access denied.</Card>
      ) : (
        <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{ticket.category}</Badge>
            <Badge variant="warning">{ticket.priority}</Badge>
            <Badge variant="success">{ticket.status}</Badge>
          </div>
          <p className="text-sm text-slate-700">{ticket.description}</p>
          <p className="text-slate-400">Created {new Date(ticket.createdAt).toLocaleString('en-IN')}</p>
        </Card>
      )}
    </SupportingShell>
  );
}

// Create Support Ticket
export function SupportCreateTicketPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ category: 'BOOKING', subject: '', description: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ ticket: { id: string } }>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      navigate(`/support/tickets/${res.ticket.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket.');
    }
  };

  return (
    <SupportingShell
      screen="93"
      moduleLabel="Support"
      backTo="/support"
      backLabel="Back to Help Centre"
      title="Create Support Ticket"
      subtitle="Submit a structured request linked to your WORKVERSE account."
    >
      <Card className="max-w-xl border-2 border-navy-900 bg-white p-6">
        {error && <div className="mb-3 rounded-xl border border-red-500 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-bold text-navy-900">Category</label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="ACCOUNT">Account</option>
              <option value="BOOKING">Workspace Booking</option>
              <option value="PAYMENT">Payment / Refund</option>
              <option value="RECRUITMENT">Recruitment</option>
              <option value="SECURITY">Security / Privacy</option>
              <option value="OTHER">Other</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy-900">Subject *</label>
            <Input required minLength={4} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy-900">Description *</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border-2 border-navy-900 p-2.5 text-xs"
            />
          </div>
          <Button type="submit" variant="navy">Submit Request</Button>
        </form>
      </Card>
    </SupportingShell>
  );
}

// Ticket Conversation
export function SupportTicketConversationPage() {
  const { ticketId } = useParams();
  const [messages, setMessages] = useState<Array<{ id: string; authorName: string; content: string; createdAt: string }>>([]);
  const [text, setText] = useState('');

  const load = () => {
    if (!ticketId) return;
    apiRequest<{ ticket: { messages: typeof messages } }>(`/support/tickets/${ticketId}`)
      .then((r) => setMessages(r.ticket.messages || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [ticketId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketId || !text.trim()) return;
    await apiRequest(`/support/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content: text.trim() }),
    });
    setText('');
    load();
  };

  return (
    <SupportingShell
      screen="94"
      moduleLabel="Support"
      backTo={ticketId ? `/support/tickets/${ticketId}` : '/support'}
      backLabel="Back to Ticket Details"
      title="Ticket Conversation"
      subtitle="External messages only — internal staff notes are never visible to customers."
    >
      <Card className="max-w-2xl border-2 border-navy-900 bg-white p-6 space-y-4">
        <div className="max-h-96 space-y-3 overflow-y-auto text-xs">
          {messages.length === 0 ? (
            <p className="text-slate-500">No messages yet.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-navy-900/15 bg-cream-50 p-3">
                <div className="flex justify-between font-bold text-navy-900">
                  <span>{m.authorName}</span>
                  <span className="text-[10px] font-normal text-slate-400">{new Date(m.createdAt).toLocaleString('en-IN')}</span>
                </div>
                <p className="mt-1 text-slate-700">{m.content}</p>
              </div>
            ))
          )}
        </div>
        <form onSubmit={send} className="flex gap-2 border-t pt-3">
          <Input placeholder="Write a reply…" value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" size="sm" variant="navy"><Send className="h-3.5 w-3.5" /> Send</Button>
        </form>
      </Card>
    </SupportingShell>
  );
}
