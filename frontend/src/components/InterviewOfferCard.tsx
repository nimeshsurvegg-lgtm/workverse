import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Calendar, MessageSquare } from 'lucide-react';
import { InterviewInvitation } from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface InterviewOfferCardProps {
  invitation: InterviewInvitation;
  role: 'CANDIDATE' | 'COMPANY';
  onUpdateStatus?: (id: string, status: string) => void;
  onOpenMessages?: (id: string) => void;
}

export function InterviewOfferCard({
  invitation,
  role,
  onUpdateStatus,
  onOpenMessages,
}: InterviewOfferCardProps) {
  const interviewCity = invitation.location || invitation.company?.location || 'Mumbai';
  const dateParam = invitation.scheduledAt
    ? new Date(invitation.scheduledAt).toISOString().split('T')[0]
    : '';

  return (
    <div className="relative pt-2">
      <div className="relative z-10 mx-auto -mb-2.5 h-4 w-16 border-2 border-ink bg-cream-100" />
      <div
        className={`rounded-2xl border-2 border-ink p-5 shadow-brutal ${
          invitation.status === 'PENDING' ? 'bg-sticky' : 'bg-white'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink/70">
              {role === 'CANDIDATE'
                ? `${invitation.company?.name || 'Company'} wants to interview you`
                : `Invited ${invitation.candidate?.user.fullName || 'Candidate'}`}
            </p>
            <h3 className="mt-1 font-display text-lg font-extrabold text-ink">
              {invitation.roleTitle} · {invitation.salaryRange}
            </h3>
          </div>
          <Badge
            variant={
              invitation.status === 'ACCEPTED' || invitation.status === 'SCHEDULED'
                ? 'success'
                : invitation.status === 'REJECTED'
                ? 'destructive'
                : 'outline'
            }
          >
            {invitation.status}
          </Badge>
        </div>

        <p className="mt-2 text-xs font-medium text-ink/85">{invitation.message}</p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-bold text-ink/80">
          <span>Mode: {invitation.interviewType}</span>
          {invitation.scheduledAt && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(invitation.scheduledAt).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          )}
          {invitation.workspace && (
            <span className="inline-flex items-center gap-1 text-cobalt">
              <Building2 className="h-3.5 w-3.5" />
              Venue: {invitation.workspace.name} ({invitation.workspace.city})
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/15 pt-3">
          {role === 'CANDIDATE' && invitation.status === 'PENDING' && onUpdateStatus && (
            <>
              <Button size="sm" variant="default" onClick={() => onUpdateStatus(invitation.id, 'ACCEPTED')}>
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUpdateStatus(invitation.id, 'RESCHEDULE_REQUESTED')}
              >
                Request New Time
              </Button>
              <Button size="sm" variant="outline" onClick={() => onUpdateStatus(invitation.id, 'REJECTED')}>
                Decline
              </Button>
            </>
          )}

          {role === 'COMPANY' && invitation.status === 'ACCEPTED' && onUpdateStatus && (
            <Button size="sm" variant="default" onClick={() => onUpdateStatus(invitation.id, 'SCHEDULED')}>
              Mark Scheduled
            </Button>
          )}

          {onOpenMessages && (
            <Button size="sm" variant="outline" onClick={() => onOpenMessages(invitation.id)}>
              <MessageSquare className="h-3.5 w-3.5" /> Messages
            </Button>
          )}

          {role === 'CANDIDATE' && (
            <Link
              to={`/workspaces?city=${encodeURIComponent(interviewCity)}${dateParam ? `&date=${dateParam}` : ''}`}
              className="ml-auto inline-flex items-center gap-1 text-xs font-extrabold text-ink underline decoration-2 underline-offset-4 hover:text-cobalt"
            >
              Find a Desk Near Interview <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
