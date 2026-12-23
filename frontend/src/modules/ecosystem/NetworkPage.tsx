import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, MapPin, Search, UserPlus, Users } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface NetworkProfile {
  userId: string;
  fullName: string;
  headline: string;
  location: string;
  skills: string[];
  connectionId: string | null;
  connectionStatus: 'NOT_CONNECTED' | 'REQUEST_SENT' | 'REQUEST_RECEIVED' | 'CONNECTED' | 'DECLINED';
}

export function NetworkPage() {
  const [query, setQuery] = useState('');
  const [profiles, setProfiles] = useState<NetworkProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = (q = query) => {
    setLoading(true);
    apiRequest<{ profiles: NetworkProfile[] }>(`/ecosystem/network?q=${encodeURIComponent(q)}`)
      .then((res) => setProfiles(res.profiles || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load('');
  }, []);

  const connect = async (recipientId: string, fullName: string) => {
    await apiRequest('/ecosystem/network/requests', {
      method: 'POST',
      body: JSON.stringify({ recipientId }),
    });
    setMsg(`Connection request sent to ${fullName}.`);
    load();
  };

  const respond = async (connectionId: string, action: 'ACCEPT' | 'DECLINE') => {
    await apiRequest(`/ecosystem/network/requests/${connectionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    });
    setMsg(action === 'ACCEPT' ? 'Connection accepted!' : 'Request declined.');
    load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Professional Networking</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Build connections that move your career forward.
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Privacy-safe discovery — resumes, emails, CTC expectations, and DeskShare bookings are
          never exposed here.
        </p>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(query);
        }}
      >
        <Input
          placeholder="Search professionals, skills, or cities..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-md flex-1"
        />
        <Button type="submit" variant="navy" size="sm">
          <Search className="h-4 w-4" /> Search
        </Button>
      </form>

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading network...
        </div>
      ) : profiles.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-600">
          <Users className="mx-auto mb-2 h-6 w-6 text-slate-400" />
          No professionals found. Try another skill or city.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {profiles.map((p) => (
            <Card key={p.userId} className="flex flex-col justify-between bg-cream-50 p-5">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-sticky font-display text-sm font-extrabold text-ink">
                    {p.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-base font-extrabold text-ink">{p.fullName}</h2>
                    <p className="truncate text-xs font-bold text-cobalt">{p.headline}</p>
                  </div>
                </div>
                <p className="mt-2 flex items-center gap-1 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5" /> {p.location}
                </p>
                {p.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.skills.map((s) => (
                      <span key={s} className="rounded-md border border-ink/20 bg-white px-2 py-0.5 text-[10px] font-bold">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4">
                {p.connectionStatus === 'CONNECTED' && (
                  <Badge className="w-full justify-center bg-mint py-1.5 text-ink">Connected</Badge>
                )}
                {p.connectionStatus === 'REQUEST_SENT' && (
                  <Badge className="w-full justify-center bg-cream-200 py-1.5 text-slate-700">Request Pending</Badge>
                )}
                {p.connectionStatus === 'REQUEST_RECEIVED' && p.connectionId && (
                  <div className="flex gap-2">
                    <Button variant="accent" size="sm" className="flex-1" onClick={() => respond(p.connectionId!, 'ACCEPT')}>
                      Accept
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => respond(p.connectionId!, 'DECLINE')}>
                      Decline
                    </Button>
                  </div>
                )}
                {(p.connectionStatus === 'NOT_CONNECTED' || p.connectionStatus === 'DECLINED') && (
                  <Button variant="navy" size="sm" className="w-full" onClick={() => connect(p.userId, p.fullName)}>
                    <UserPlus className="h-3.5 w-3.5" /> Connect
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
