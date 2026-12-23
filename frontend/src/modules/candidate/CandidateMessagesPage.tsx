import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Calendar, Loader2, MessageSquare, Send } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface Conversation {
  invitationId: string;
  roleTitle: string;
  status: string;
  company: { name: string; location: string; isVerified: boolean };
  recruiterName: string;
  lastMessage: { body: string; createdAt: string; isMine: boolean };
}

interface ChatMessage {
  id: string;
  body: string;
  senderId: string;
  createdAt: string;
  sender?: { fullName: string };
}

interface EventLite {
  id: string;
  title: string;
  city: string;
  category: string;
  eventDate: string;
}

export function CandidateMessagesPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialInv = searchParams.get('invitation');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialInv);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [events, setEvents] = useState<EventLite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ conversations: Conversation[] }>('/candidate/conversations').catch(() => ({ conversations: [] })),
      apiRequest<{ events: EventLite[] }>('/ecosystem/events').catch(() => ({ events: [] })),
    ])
      .then(([convRes, evRes]) => {
        const list = convRes.conversations || [];
        setConversations(list);
        if (!activeId && list.length > 0) setActiveId(list[0].invitationId);
        setEvents((evRes.events || []).slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, []);

  const loadMessages = (invId: string) => {
    apiRequest<{ messages: ChatMessage[] }>(`/recruitment/invitations/${invId}/messages`)
      .then((res) => setMessages(res.messages || []))
      .catch(() => setMessages([]));
  };

  useEffect(() => {
    if (activeId) loadMessages(activeId);
  }, [activeId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      await apiRequest(`/recruitment/invitations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      setDraft('');
      loadMessages(activeId);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Messages &amp; Discover</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Conversations &amp; career events
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Threads */}
        <Card className="min-w-0 space-y-2 overflow-hidden p-4 lg:col-span-4">
          <h2 className="px-1 font-display text-sm font-extrabold text-ink">Recruiter Threads</h2>
          {loading ? (
            <p className="flex items-center gap-2 p-3 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...</p>
          ) : conversations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-ink/20 p-4 text-xs text-slate-500">
              No message threads yet. Threads open automatically when you receive an interview invitation.
            </p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.invitationId}
                type="button"
                onClick={() => setActiveId(c.invitationId)}
                className={`w-full rounded-xl border-2 p-3 text-left text-xs transition-all ${
                  activeId === c.invitationId ? 'border-ink bg-sticky shadow-brutal-sm' : 'border-ink/15 bg-cream-50 hover:border-ink'
                }`}
              >
                <p className="font-display text-sm font-extrabold text-ink">{c.company.name}</p>
                <p className="font-bold text-cobalt">{c.roleTitle}</p>
                <p className="mt-1 truncate text-slate-600">{c.lastMessage.body}</p>
              </button>
            ))
          )}
        </Card>

        {/* Chat View */}
        <Card className="flex min-h-[380px] min-w-0 flex-col overflow-hidden p-5 lg:col-span-8">
          {!activeId ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-sm text-slate-500">
              <MessageSquare className="mb-2 h-8 w-8 text-slate-300" />
              Select a conversation thread to read and reply.
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto pb-4">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500">No messages sent yet. Say hello to start coordinating your interview!</p>
                ) : (
                  messages.map((m) => {
                    const mine = m.senderId === user?.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] break-words rounded-2xl border-2 border-ink px-3.5 py-2 text-xs sm:max-w-[75%] ${mine ? 'bg-cobalt text-white' : 'bg-cream-50 text-ink'}`}>
                          <p>{m.body}</p>
                          <p className={`mt-1 text-[10px] ${mine ? 'text-blue-100' : 'text-slate-500'}`}>
                            {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <form onSubmit={sendMessage} className="flex min-w-0 gap-2 border-t border-ink/15 pt-3">
                <Input
                  placeholder="Type a message..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="min-w-0 flex-1"
                />
                <Button type="submit" variant="navy" className="shrink-0" disabled={sending || !draft.trim()}>
                  <Send className="h-4 w-4" /> Send
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>

      {/* Discover Networking Events */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
            <Calendar className="h-5 w-5 text-cobalt" /> Discover Networking Events
          </h2>
          <Link to="/events" className="text-xs font-extrabold text-cobalt hover:underline">View all →</Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {events.length === 0 ? (
            <p className="text-xs text-slate-500 sm:col-span-3">No upcoming events loaded yet.</p>
          ) : (
            events.map((ev) => (
              <Link key={ev.id} to="/events" className="rounded-xl border-2 border-ink/20 bg-cream-50 p-3.5 text-xs hover:border-ink hover:bg-sticky/40">
                <p className="font-display text-sm font-extrabold text-ink">{ev.title}</p>
                <p className="mt-0.5 text-slate-600">{ev.city} · {ev.category}</p>
                <p className="mt-1 text-[10px] font-bold text-cobalt">{new Date(ev.eventDate).toLocaleDateString('en-IN')}</p>
              </Link>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
