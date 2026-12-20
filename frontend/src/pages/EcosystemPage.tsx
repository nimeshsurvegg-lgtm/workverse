import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Plus, Sparkles, Users, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { EventItem, Workspace } from '@/types';
import { formatCurrency } from '@/utils/format';

export function EcosystemPage() {
  const { user } = useAuth();
  const [city, setCity] = useState('Mumbai');
  const [nearby, setNearby] = useState<Workspace[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [myWorkspaces, setMyWorkspaces] = useState<Workspace[]>([]);
  const [evForm, setEvForm] = useState({
    title: '',
    description: '',
    category: 'Hiring Drive',
    city: 'Mumbai',
    venue: '',
    eventDate: '',
    workspaceId: '',
  });
  const [msg, setMsg] = useState('');

  const loadEvents = () => {
    apiRequest<{ events: EventItem[] }>('/ecosystem/events')
      .then((r) => setEvents(r.events))
      .catch(() => {});
  };

  useEffect(() => {
    loadEvents();
    if (user && (user.role === 'COMPANY' || user.role === 'PROVIDER' || user.role === 'ADMIN')) {
      apiRequest<{ workspaces: Workspace[] }>('/deskshare/workspaces/mine')
        .then((r) => setMyWorkspaces(r.workspaces))
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    apiRequest<{ workspaces: Workspace[] }>(`/deskshare/workspaces/nearby?city=${encodeURIComponent(city)}`)
      .then((r) => setNearby(r.workspaces))
      .catch(() => {});
  }, [city]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/ecosystem/events', {
      method: 'POST',
      body: JSON.stringify({ ...evForm, workspaceId: evForm.workspaceId || null }),
    });
    setEvForm({ title: '', description: '', category: 'Hiring Drive', city: 'Mumbai', venue: '', eventDate: '', workspaceId: '' });
    setMsg('Event published!');
    loadEvents();
  };

  const canCreate = user?.role === 'COMPANY' || user?.role === 'PROVIDER' || user?.role === 'ADMIN';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div>
        <Badge>Integrated Ecosystem</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Interview-to-Workspace Discovery &amp; Hiring Events
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Connect your interview city to nearby workspaces across Mumbai, Navi Mumbai, and Pune, or RSVP to company hiring drives hosted at DeskShare studios.
        </p>
      </div>

      {/* Interview-to-Workspace Finder */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-extrabold text-ink">
              Interview-to-Workspace Finder
            </h2>
            <p className="text-xs text-slate-600">
              Select your interview region to discover nearby quiet desks &amp; meeting rooms.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['Mumbai', 'Navi Mumbai', 'Pune'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={`rounded-full border-2 border-ink px-3 py-1 text-xs font-bold ${
                  city === c ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {nearby.map((ws) => (
            <Link
              key={ws.id}
              to={`/workspaces/${ws.id}`}
              className="flex flex-col justify-between rounded-xl border-2 border-ink bg-white p-4 transition-transform hover:-translate-y-0.5"
            >
              <div>
                <p className="font-display text-sm font-extrabold text-ink">{ws.name}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0" /> {ws.city}
                </p>
              </div>
              <span className="mt-3 inline-block w-fit rounded-md border border-ink bg-sticky px-2 py-0.5 text-xs font-extrabold text-ink">
                From {formatCurrency(ws.minPricePerDay || 280, 'INR')}/day →
              </span>
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Database-backed Events & Workshops */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-ink">
            <Calendar className="h-5 w-5 text-cobalt" /> Live Events &amp; Hiring Drives
          </h2>
          {events.map((ev) => (
            <Card key={ev.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{ev.category}</Badge>
                    <Badge variant="cobalt">{ev.city}</Badge>
                  </div>
                  <h3 className="mt-2 font-display text-base font-extrabold text-ink">{ev.title}</h3>
                  <p className="mt-1 text-xs text-navy-700">{ev.description}</p>
                  <p className="mt-2 text-xs font-bold text-slate-500">
                    {new Date(ev.eventDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} · {ev.venue} · {ev.registeredCount || 0}/{ev.capacity} attending
                  </p>
                  {ev.workspace && (
                    <Link
                      to={`/workspaces/${ev.workspace.id}`}
                      className="mt-1 inline-block text-xs font-extrabold text-cobalt hover:underline"
                    >
                      DeskShare Venue: {ev.workspace.name} →
                    </Link>
                  )}
                </div>
                {user && (
                  <Button
                    size="sm"
                    variant={ev.isRegistered ? 'accent' : 'navy'}
                    onClick={async () => {
                      await apiRequest(`/ecosystem/events/${ev.id}/register`, { method: 'POST' });
                      loadEvents();
                    }}
                  >
                    {ev.isRegistered ? <><CheckCircle2 className="h-3.5 w-3.5" /> Registered</> : 'RSVP'}
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Create Event (Company / Provider / Admin) */}
        <div className="space-y-4 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-ink">
            <Users className="h-5 w-5 text-cobalt" /> Host an Event with a Venue
          </h2>
          <Card className="p-5">
            {msg && (
              <div className="mb-3 rounded-lg border border-ink bg-mint/40 p-2.5 text-xs font-bold text-ink">
                {msg}
              </div>
            )}
            {canCreate ? (
              <form onSubmit={handleCreateEvent} className="space-y-3">
                <Input required placeholder="Event Title" value={evForm.title} onChange={(e) => setEvForm({ ...evForm, title: e.target.value })} />
                <Textarea required placeholder="Event Description" value={evForm.description} onChange={(e) => setEvForm({ ...evForm, description: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Select value={evForm.city} onChange={(e) => setEvForm({ ...evForm, city: e.target.value })}>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Navi Mumbai">Navi Mumbai</option>
                    <option value="Pune">Pune</option>
                  </Select>
                  <Select value={evForm.category} onChange={(e) => setEvForm({ ...evForm, category: e.target.value })}>
                    <option value="Hiring Drive">Hiring Drive</option>
                    <option value="Networking">Networking</option>
                    <option value="Workshop">Workshop</option>
                  </Select>
                </div>
                <Input required placeholder="Venue Address" value={evForm.venue} onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })} />
                <Input type="datetime-local" required value={evForm.eventDate} onChange={(e) => setEvForm({ ...evForm, eventDate: e.target.value })} />
                {myWorkspaces.length > 0 && (
                  <Select value={evForm.workspaceId} onChange={(e) => setEvForm({ ...evForm, workspaceId: e.target.value })}>
                    <option value="">Optional: Attach DeskShare Workspace</option>
                    {myWorkspaces.map((w) => (
                      <option key={w.id} value={w.id}>{w.name} ({w.city})</option>
                    ))}
                  </Select>
                )}
                <Button type="submit" variant="sticky" className="w-full">
                  <Plus className="h-4 w-4" /> Publish Event
                </Button>
              </form>
            ) : (
              <p className="text-xs text-slate-600">
                <Sparkles className="mr-1 inline h-3.5 w-3.5 text-cobalt" />
                Sign in as a Company or Workspace Provider to publish hiring drives and attach DeskShare venues.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
