import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface Conv {
  invitationId: string;
  roleTitle: string;
  status: string;
  candidateName: string;
  headline: string;
  lastMessage: { body: string; createdAt: string };
}

interface Msg { id: string; body: string; senderId: string; createdAt: string }

export function RecruiterMessagesPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conv[]>([]);
  const [activeId, setActiveId] = useState<string | null>(searchParams.get('invitation'));
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    apiRequest<{ conversations: Conv[] }>('/recruiter/conversations')
      .then((res) => {
        const list = res.conversations || [];
        setConversations(list);
        if (!activeId && list.length > 0) setActiveId(list[0].invitationId);
      })
      .finally(() => setLoading(false));
  }, []);

  const loadMsgs = (id: string) => {
    apiRequest<{ messages: Msg[] }>(`/recruitment/invitations/${id}/messages`)
      .then((res) => setMessages(res.messages || []))
      .catch(() => setMessages([]));
  };

  useEffect(() => {
    if (activeId) loadMsgs(activeId);
  }, [activeId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      await apiRequest(`/recruitment/invitations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      setDraft('');
      loadMsgs(activeId);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Recruiter Messages</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">Candidate conversations</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="min-w-0 space-y-2 overflow-hidden p-4 lg:col-span-4">
          {loading ? (
            <p className="flex items-center gap-2 p-3 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...</p>
          ) : conversations.length === 0 ? (
            <p className="p-4 text-xs text-slate-500">No conversations yet. Send an invitation to start chatting.</p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.invitationId}
                type="button"
                onClick={() => setActiveId(c.invitationId)}
                className={`w-full rounded-xl border-2 p-3 text-left text-xs ${activeId === c.invitationId ? 'border-ink bg-sticky shadow-brutal-sm' : 'border-ink/15 bg-cream-50'}`}
              >
                <p className="font-display text-sm font-extrabold text-ink">{c.candidateName}</p>
                <p className="font-bold text-cobalt">{c.roleTitle}</p>
                <p className="mt-1 truncate text-slate-600">{c.lastMessage.body}</p>
              </button>
            ))
          )}
        </Card>

        <Card className="flex min-h-[380px] min-w-0 flex-col overflow-hidden p-5 lg:col-span-8">
          {!activeId ? (
            <div className="flex flex-1 flex-col items-center justify-center text-sm text-slate-500">
              <MessageSquare className="mb-2 h-8 w-8 text-slate-300" /> Select a thread to view messages.
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto pb-4">
                {messages.map((m) => {
                  const mine = m.senderId === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] break-words rounded-2xl border-2 border-ink px-3.5 py-2 text-xs sm:max-w-[75%] ${mine ? 'bg-cobalt text-white' : 'bg-cream-50 text-ink'}`}>
                        <p>{m.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={send} className="flex min-w-0 gap-2 border-t border-ink/15 pt-3">
                <Input placeholder="Reply to candidate..." value={draft} onChange={(e) => setDraft(e.target.value)} className="min-w-0 flex-1" />
                <Button type="submit" variant="navy" className="shrink-0" disabled={sending || !draft.trim()}>
                  <Send className="h-4 w-4" /> Send
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
