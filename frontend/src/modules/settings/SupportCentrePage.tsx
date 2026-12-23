import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  MessageSquare,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { SettingsShell } from './SettingsShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/Input';

interface HelpArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  content: string;
}

interface SupportTicket {
  id: string;
  reference: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
  messages?: Array<{ id: string; authorName: string; content: string; createdAt: string }>;
}

const TICKET_CATEGORIES = [
  'ACCOUNT',
  'RECRUITMENT',
  'BOOKING',
  'PROVIDER',
  'PAYMENT',
  'REFUND',
  'EVENT',
  'NETWORKING',
  'BENEFITS',
  'PRIVACY',
  'SECURITY',
  'OTHER',
];

export function SupportCentrePage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [articles, setArticles] = useState<HelpArticle[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ category: 'BOOKING', subject: '', description: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadArticles = async (q = query, cat = selectedCategory) => {
    const qs = new URLSearchParams();
    if (q.trim()) qs.set('q', q.trim());
    if (cat !== 'ALL') qs.set('category', cat);
    const res = await apiRequest<{ articles: HelpArticle[]; categories: string[] }>(
      `/support/help/articles?${qs.toString()}`
    );
    setArticles(res.articles);
    setCategories(res.categories);
  };

  const loadTickets = async () => {
    if (!user) return;
    const res = await apiRequest<{ tickets: SupportTicket[] }>('/support/tickets');
    setTickets(res.tickets);
  };

  useEffect(() => {
    loadArticles();
    loadTickets();
  }, [user]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ ticket: SupportTicket }>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setNotice(`Support ticket created: ${res.ticket.reference}`);
      setShowCreate(false);
      setForm({ category: 'BOOKING', subject: '', description: '' });
      loadTickets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket.');
    }
  };

  const openTicketDetail = async (id: string) => {
    const res = await apiRequest<{ ticket: SupportTicket }>(`/support/tickets/${id}`);
    setActiveTicket(res.ticket);
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    await apiRequest(`/support/tickets/${activeTicket.id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content: replyText.trim() }),
    });
    setReplyText('');
    openTicketDetail(activeTicket.id);
    loadTickets();
  };

  return (
    <SettingsShell
      screenNumber="62"
      title="How can we help you today?"
      subtitle="Search published help articles, review FAQs or create a traceable support ticket for your WORKVERSE account."
      actions={
        user && (
          <Button size="sm" variant="navy" onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" /> Create Support Request
          </Button>
        )
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border-2 border-red-500 bg-red-50 p-3 text-xs font-bold text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
          {notice}
        </div>
      )}

      {/* Search Bar */}
      <Card className="mb-6 border-2 border-navy-900 bg-cream-50 p-5">
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            loadArticles(query, selectedCategory);
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search help articles, FAQs and common questions..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            className="sm:w-56"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              loadArticles(query, e.target.value);
            }}
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Button type="submit" variant="navy">Search</Button>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* DB-backed Help Articles / FAQs */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-navy-900">
            Published Help Articles &amp; FAQs ({articles.length})
          </h2>
          {articles.length === 0 ? (
            <Card className="border-2 border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
              No help articles matched your search. Try different keywords or create a support ticket.
            </Card>
          ) : (
            articles.map((art) => {
              const isOpen = openArticleId === art.id;
              return (
                <Card key={art.id} className="border-2 border-navy-900 bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenArticleId(isOpen ? null : art.id)}
                    className="flex w-full items-center justify-between gap-3 p-4 text-left"
                  >
                    <div>
                      <Badge variant="outline">{art.category}</Badge>
                      <p className="mt-1 font-display text-sm font-bold text-navy-900">{art.title}</p>
                      <p className="text-xs text-slate-500">{art.summary}</p>
                    </div>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-cream-50 px-4 py-3 text-xs leading-relaxed text-slate-700">
                      {art.content}
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>

        {/* My Support Requests */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-navy-900">
            My Support Requests ({tickets.length})
          </h2>
          {!user ? (
            <Card className="border-2 border-navy-900 bg-white p-6 text-center text-xs text-slate-600">
              Sign in to view or submit private support requests.
            </Card>
          ) : tickets.length === 0 ? (
            <Card className="border-2 border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              You haven&apos;t submitted a support request yet.
            </Card>
          ) : (
            tickets.map((t) => (
              <Card key={t.id} className="border-2 border-navy-900 bg-white p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-cobalt-700">{t.reference}</span>
                      <Badge variant={t.priority === 'URGENT' || t.priority === 'HIGH' ? 'destructive' : 'warning'}>
                        {t.priority}
                      </Badge>
                      <Badge variant="outline">{t.status}</Badge>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-navy-900">{t.subject}</p>
                    <p className="mt-0.5 text-slate-500">
                      {t.category} · {t._count?.messages || 0} message(s) ·{' '}
                      {new Date(t.updatedAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openTicketDetail(t.id)}>
                    <MessageSquare className="h-3 w-3" /> Open
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4">
          <Card className="w-full max-w-lg border-2 border-navy-900 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-900">Create Support Request</h2>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Never submit passwords, CVV values, or OTP codes inside support requests.
            </p>
            <form onSubmit={handleCreateTicket} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-navy-900">Category</label>
                <Select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {TICKET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy-900">Subject *</label>
                <Input
                  required
                  minLength={4}
                  placeholder="Short summary of your issue"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy-900">Description *</label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  placeholder="Describe what happened, relevant dates, and booking/payment references..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border-2 border-navy-900 p-2.5 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="navy">Submit Request</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Ticket Detail Drawer */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-900/40">
          <div className="flex h-full w-full max-w-lg flex-col border-l-2 border-navy-900 bg-white p-6">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cobalt-700">{activeTicket.reference}</span>
                  <Badge variant="outline">{activeTicket.status}</Badge>
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-navy-900">{activeTicket.subject}</h2>
              </div>
              <button type="button" onClick={() => setActiveTicket(null)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="my-4 flex-1 space-y-3 overflow-y-auto text-xs">
              {(activeTicket.messages || []).map((m) => (
                <div key={m.id} className="rounded-xl border border-navy-900/15 bg-cream-50 p-3">
                  <div className="flex items-center justify-between font-bold text-navy-900">
                    <span>{m.authorName}</span>
                    <span className="text-[10px] font-normal text-slate-400">
                      {new Date(m.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{m.content}</p>
                </div>
              ))}
            </div>

            <form onSubmit={sendReply} className="flex gap-2 border-t pt-3">
              <Input
                placeholder="Write a reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <Button type="submit" size="sm" variant="navy">
                <Send className="h-3.5 w-3.5" /> Send
              </Button>
            </form>
          </div>
        </div>
      )}
    </SettingsShell>
  );
}
