import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, CheckCircle2, MapPin, MessageSquare, Users } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { SupportingShell } from './SupportingShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

// Connection Requests
export function ConnectionRequestsPage() {
  const [data, setData] = useState<{ incoming?: Array<{ id: string; status: string; note?: string; requesterName?: string }> }>({});
  useEffect(() => {
    apiRequest<{ incoming: NonNullable<typeof data.incoming> }>('/ecosystem/network')
      .then((r) => setData(r))
      .catch(() => {});
  }, []);

  return (
    <SupportingShell
      screen="83"
      moduleLabel="Networking"
      backTo="/network"
      backLabel="Back to Professional Network"
      title="Connection Requests"
      subtitle="Manage incoming and outgoing connection requests while keeping recruitment data private."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 text-xs">
        {!data.incoming || data.incoming.length === 0 ? (
          <p className="text-center text-slate-500">No pending connection requests right now.</p>
        ) : (
          <div className="space-y-2">
            {data.incoming.map((req) => (
              <div key={req.id} className="flex items-center justify-between rounded-xl border p-3">
                <span>{req.requesterName || 'WORKVERSE Member'}</span>
                <Badge variant="warning">{req.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </SupportingShell>
  );
}

// Professional Profile
export function NetworkingProfilePage() {
  const { profileId } = useParams();
  return (
    <SupportingShell
      screen="84"
      moduleLabel="Networking"
      backTo="/network"
      backLabel="Back to Network"
      title="Professional Profile"
      subtitle="Privacy-safe networking profile separate from private resumes and CTC expectations."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-cobalt-700" />
          <span className="font-display text-base font-bold text-navy-900">Member Reference: {profileId}</span>
        </div>
        <p className="text-slate-600">Emails, phone numbers, resumes, and DeskShare booking histories are never exposed on networking profiles.</p>
        <Link to="/network"><Button size="sm" variant="navy">Return to Network Directory</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Conversation
export function NetworkingConversationPage() {
  const { conversationId } = useParams();
  return (
    <SupportingShell
      screen="85"
      moduleLabel="Messaging"
      backTo="/candidate/messages"
      backLabel="Back to Messages"
      title={`Conversation (${conversationId?.slice(0, 8) || 'Thread'})`}
      subtitle="Participant-restricted messaging thread. Private recruiter notes are never exposed here."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <MessageSquare className="h-6 w-6 text-cobalt-700" />
        <p className="text-slate-700">Open your authorised inbox to send or reply to messages.</p>
        <Link to="/candidate/messages"><Button size="sm" variant="navy">Open Messages Workspace</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Event Details
export function EventDetailPage() {
  const { eventId } = useParams();
  const [ev, setEv] = useState<{ id: string; title: string; description: string; city: string; venue: string; category: string; eventDate: string; capacity: number; _count?: { registrations: number } } | null>(null);

  useEffect(() => {
    apiRequest<{ events: Array<NonNullable<typeof ev>> }>('/ecosystem/events')
      .then((r) => setEv((r.events || []).find((e) => e.id === eventId) || r.events?.[0] || null))
      .catch(() => {});
  }, [eventId]);

  return (
    <SupportingShell
      screen="86"
      moduleLabel="Events"
      backTo="/events"
      backLabel="Back to Events"
      title={ev?.title || 'Event Details'}
      subtitle="Community hiring drives, workshops and networking sessions."
    >
      {!ev ? (
        <Card className="p-8 text-center text-sm text-slate-500">Event not found.</Card>
      ) : (
        <Card className="border-2 border-navy-900 bg-white p-6 space-y-4">
          <Badge variant="outline">{ev.category}</Badge>
          <p className="text-sm text-slate-700">{ev.description}</p>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4 text-cobalt-700" /> {new Date(ev.eventDate).toLocaleString('en-IN')}</span>
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-cobalt-700" /> {ev.venue}, {ev.city}</span>
            <span>{ev._count?.registrations ?? 0} / {ev.capacity} registered</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/events/${ev.id}/registration-confirmation`}><Button size="sm" variant="navy">Registration Confirmation</Button></Link>
            <Link to={`/events/${ev.id}/attendance`}><Button size="sm" variant="outline">Attendance Console</Button></Link>
          </div>
        </Card>
      )}
    </SupportingShell>
  );
}

// Registration Confirmation
export function EventRegistrationConfirmPage() {
  const { eventId } = useParams();
  return (
    <SupportingShell
      screen="87"
      moduleLabel="Events"
      backTo={`/events/${eventId}`}
      backLabel="Back to Event Details"
      title="Registration Confirmation"
      subtitle="Verified event RSVP status and attendance pass."
    >
      <Card className="max-w-lg border-2 border-navy-900 bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 font-bold text-emerald-800">
          <CheckCircle2 className="h-5 w-5" /> Check your RSVP status in Events
        </div>
        <p className="text-xs text-slate-600">
          Duplicate registrations are prevented server-side. Present your registration reference at the venue check-in desk.
        </p>
        <Link to="/events"><Button size="sm" variant="navy">View All Events</Button></Link>
      </Card>
    </SupportingShell>
  );
}

// Event Attendance
export function EventAttendancePage() {
  const { eventId } = useParams();
  return (
    <SupportingShell
      screen="88"
      moduleLabel="Events"
      backTo={`/events/${eventId}`}
      backLabel="Back to Event Details"
      title="Event Attendance"
      subtitle="Authorised organiser console for check-in validation."
    >
      <Card className="border-2 border-navy-900 bg-white p-6 space-y-3 text-xs">
        <p className="text-slate-700">
          Organiser permissions are verified server-side before allowing event check-ins. Camera QR scanning requires HTTPS in production.
        </p>
      </Card>
    </SupportingShell>
  );
}
