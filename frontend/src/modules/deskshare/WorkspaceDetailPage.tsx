import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  ShieldCheck,
  Star,
  Calendar,
  Users,
  ChevronRight,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { formatCurrency } from '@/utils/format';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Workspace, WorkspaceListing } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { LeafletMap } from '@/components/LeafletMap';
import { OfficeFloorMap, FloorDesk } from '@/components/OfficeFloorMap';
import {
  BookingConfirmationModal,
  ConfirmedBookingSummary,
} from '@/components/BookingConfirmationModal';

export function WorkspaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState<(Workspace & {
    buildingName?: string;
    openingHours?: string;
    sameDayCutoff?: string;
    graceMinutes?: number;
    overtimeRatePerHour?: number;
    officeContact?: string;
    entryInstructions?: string;
    cancellationPolicy?: string;
    floors?: { id: string; number: number; name: string }[];
  }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState<WorkspaceListing | null>(null);
  const [floorDesks, setFloorDesks] = useState<FloorDesk[]>([]);
  const [availSummary, setAvailSummary] = useState<{
    total: number;
    available: number;
    booked: number;
    occupied: number;
    held: number;
    unavailable: number;
  } | undefined>(undefined);
  const [selectedDeskId, setSelectedDeskId] = useState<string | null>(null);
  const [activeHold, setActiveHold] = useState<{ id: string; expiresAt: string } | null>(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(0);

  const [bookingDate, setBookingDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split('T')[0];
  });
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('18:00');
  const [seats, setSeats] = useState(1);
  const [notes, setNotes] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [useCompanyCredits, setUseCompanyCredits] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [conflictBooking, setConflictBooking] = useState<{
    id: string;
    bookingDate: string;
    startTime: string;
    endTime: string;
    deskLabel?: string;
    floorName?: string;
    status: string;
    listing: { workspace: { name: string; address: string; city: string } };
  } | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBookingSummary | null>(null);
  const [bookingMsg, setBookingMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadWorkspace = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ workspace: NonNullable<typeof workspace> }>(`/deskshare/workspaces/${id}`);
      setWorkspace(res.workspace);
      if (res.workspace.listings.length > 0 && !selectedListing) {
        setSelectedListing(res.workspace.listings[0]);
      }
    } catch {
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailability = async () => {
    if (!id) return;
    try {
      const res = await apiRequest<{
        desks: FloorDesk[];
        summary: NonNullable<typeof availSummary>;
      }>(
        `/ops/workspaces/${id}/availability?date=${encodeURIComponent(bookingDate)}&startTime=${encodeURIComponent(startTime)}&endTime=${encodeURIComponent(endTime)}`
      );
      setFloorDesks(res.desks);
      setAvailSummary(res.summary);
    } catch {
      setFloorDesks([]);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [id]);

  useEffect(() => {
    loadAvailability();
    if (user) {
      apiRequest<{ conflict: typeof conflictBooking }>(
        `/ops/check-conflict?date=${encodeURIComponent(bookingDate)}&startTime=${encodeURIComponent(startTime)}&endTime=${encodeURIComponent(endTime)}`
      )
        .then((r) => setConflictBooking(r.conflict))
        .catch(() => setConflictBooking(null));
    }
  }, [id, bookingDate, startTime, endTime, user]);

  useEffect(() => {
    if (!activeHold) {
      setHoldSecondsLeft(0);
      return;
    }
    const tick = () => {
      const left = Math.max(
        0,
        Math.floor((new Date(activeHold.expiresAt).getTime() - Date.now()) / 1000)
      );
      setHoldSecondsLeft(left);
      if (left === 0) {
        setActiveHold(null);
        setSelectedDeskId(null);
        loadAvailability();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activeHold]);

  const handleSelectDesk = async (desk: FloorDesk) => {
    if (!workspace) return;
    if (selectedDeskId === desk.id) {
      if (activeHold) {
        await apiRequest(`/ops/holds/${activeHold.id}`, { method: 'DELETE' }).catch(() => {});
        setActiveHold(null);
      }
      setSelectedDeskId(null);
      return;
    }

    setBookingMsg(null);
    setSelectedDeskId(desk.id);
    if (!user) return;
    try {
      const res = await apiRequest<{ hold: { id: string; expiresAt: string } }>('/ops/holds', {
        method: 'POST',
        body: JSON.stringify({
          workspaceId: workspace.id,
          deskId: desk.id,
          bookingDate,
          startTime,
          endTime,
        }),
      });
      setActiveHold(res.hold);
      loadAvailability();
    } catch (err) {
      setBookingMsg({ type: 'err', text: (err as Error).message });
      setSelectedDeskId(null);
    }
  };

  const estimatedTotal = (() => {
    if (!selectedListing) return 0;
    const [sh] = startTime.split(':').map(Number);
    const [eh] = endTime.split(':').map(Number);
    const hours = Math.max(1, eh - sh);
    return hours >= 7
      ? selectedListing.pricePerDay * seats
      : selectedListing.pricePerHour * hours * seats;
  })();

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!selectedListing || !workspace) return;
    if (!termsAccepted) {
      setBookingMsg({ type: 'err', text: 'Please accept the office rules and cancellation terms before confirming.' });
      return;
    }
    setSubmitting(true);
    setBookingMsg(null);
    try {
      const res = await apiRequest<{
        booking: {
          id: string;
          bookingRef?: string;
          checkInCode?: string;
          status: string;
          buildingName?: string;
          floorName?: string;
          zoneName?: string;
          deskLabel?: string;
          bookingDate: string;
          startTime: string;
          endTime: string;
          totalPrice: number;
          discountAmount?: number;
          currency: string;
        };
        payment: { status: string };
      }>('/deskshare/bookings', {
        method: 'POST',
        body: JSON.stringify({
          listingId: selectedListing.id,
          bookingDate,
          startTime,
          endTime,
          seats,
          notes,
          couponCode: couponCode.trim() || null,
          useCompanyCredits,
          deskId: selectedDeskId,
        }),
      });

      setActiveHold(null);
      setConfirmed({
        ...res.booking,
        workspaceName: workspace.name,
        address: workspace.address,
        city: workspace.city,
        officeContact: workspace.officeContact,
        entryInstructions: workspace.entryInstructions,
        cancellationPolicy: workspace.cancellationPolicy,
        paymentStatus: res.payment?.status,
      });
      loadAvailability();
    } catch (err) {
      setBookingMsg({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    try {
      await apiRequest('/deskshare/reviews', {
        method: 'POST',
        body: JSON.stringify({
          workspaceId: workspace.id,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      setReviewComment('');
      loadWorkspace();
    } catch {
      // handled silently
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <Card className="h-96 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center">
        <p className="text-slate-600">Workspace not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 flex items-center gap-1.5 text-xs font-bold text-slate-500">
        <Link to="/" className="hover:text-ink">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/workspaces" className="hover:text-ink">DeskShare</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-ink">{workspace.name}</span>
      </nav>

      {/* Same-User Overlapping Booking Warning */}
      {conflictBooking && (
        <div className="mb-6 rounded-2xl border-2 border-ink bg-red-100 p-4 shadow-brutal">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              <div className="text-xs">
                <p className="font-display text-sm font-extrabold text-red-950">
                  YOU ALREADY HAVE AN ACTIVE WORKSPACE BOOKING
                </p>
                <p className="mt-1 font-medium text-red-900">
                  {conflictBooking.listing.workspace.name} ({conflictBooking.listing.workspace.address},{' '}
                  {conflictBooking.listing.workspace.city}) · {conflictBooking.floorName || 'Floor'}{' '}
                  · {conflictBooking.deskLabel || 'Desk'} ·{' '}
                  {new Date(conflictBooking.bookingDate).toLocaleDateString('en-IN')} ({conflictBooking.startTime}–
                  {conflictBooking.endTime}) [{conflictBooking.status}]
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to="/dashboard">
                <Button size="sm" variant="navy">View Existing Booking</Button>
              </Link>
              <Link to="/workspaces">
                <Button size="sm" variant="outline">Return to Search</Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <img
            src={
              workspace.photos[0] ||
              'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80'
            }
            alt={workspace.name}
            className="h-72 w-full rounded-2xl border-2 border-ink object-cover shadow-brutal sm:h-80"
          />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {workspace.isVerified && (
                  <Badge variant="success" className="gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Space
                  </Badge>
                )}
                {workspace.company && (
                  <Badge variant="navy">Hosted by {workspace.company.name}</Badge>
                )}
                <span className="inline-flex items-center gap-1 text-xs font-bold text-ink">
                  <Star className="h-3.5 w-3.5 fill-sticky text-ink" />
                  {workspace.avgRating || 'New'} ({workspace.reviewCount || 0} reviews)
                </span>
              </div>
              {user && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await apiRequest<{ saved: boolean }>(
                      `/deskshare/saved/${workspace.id}`,
                      { method: 'POST' }
                    );
                    setIsSaved(res.saved);
                  }}
                >
                  {isSaved ? 'Saved ♥' : 'Save Space'}
                </Button>
              )}
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-ink">{workspace.name}</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <MapPin className="h-4 w-4" />
              {workspace.buildingName ? `${workspace.buildingName}, ` : ''}
              {workspace.address}, {workspace.city}, {workspace.country}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-navy-700">{workspace.description}</p>
          </div>

          {/* Interactive Spatial Office Floor Map */}
          <div>
            <OfficeFloorMap
              floorName={workspace.floors?.[0]?.name || 'Main Floor'}
              buildingName={workspace.buildingName}
              desks={floorDesks}
              selectedDeskId={selectedDeskId}
              onSelectDesk={handleSelectDesk}
              summary={availSummary}
            />
          </div>

          {/* Office Rules & Policies */}
          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink">
              Office Rules, Hours &amp; Late-Exit Policy
            </h2>
            <div className="mt-3 grid gap-2 text-xs text-navy-700 sm:grid-cols-2">
              <p><strong>Opening Hours:</strong> {workspace.openingHours || '08:00 - 20:00'} IST</p>
              <p><strong>Same-Day Cutoff:</strong> {workspace.sameDayCutoff || '17:00'} IST</p>
              <p><strong>Exit Grace Period:</strong> {workspace.graceMinutes ?? 10} minutes</p>
              <p><strong>Overtime Rate:</strong> ₹{workspace.overtimeRatePerHour ?? 150}/hr after grace</p>
              <p><strong>Government ID:</strong> Required at reception</p>
              <p><strong>Contact:</strong> {workspace.officeContact || '+91 98200 11223'}</p>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              <strong>Cancellation Policy:</strong> {workspace.cancellationPolicy}
            </p>
          </Card>

          <div>
            <h2 className="font-display text-lg font-extrabold text-ink">Space Options</h2>
            <div className="mt-3 grid gap-3">
              {workspace.listings.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedListing(l)}
                  className={`flex items-center justify-between rounded-xl border-2 border-ink p-4 text-left transition-all ${
                    selectedListing?.id === l.id
                      ? 'bg-sticky shadow-brutal-sm'
                      : 'bg-white hover:bg-cream-50'
                  }`}
                >
                  <div>
                    <p className="font-bold text-ink">{l.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{l.description}</p>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-slate-600">
                      <Users className="h-3.5 w-3.5" /> Capacity: {l.capacity}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-extrabold text-ink">
                      {formatCurrency(l.pricePerDay, l.currency)}/day
                    </p>
                    <p className="text-xs font-bold text-slate-600">
                      {formatCurrency(l.pricePerHour, l.currency)}/hr
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-lg font-extrabold text-ink">Location on Map</h2>
            <div className="mt-3">
              <LeafletMap workspaces={[workspace]} height="240px" />
            </div>
          </div>

          {/* Reviews */}
          <div className="border-t-2 border-ink/15 pt-6">
            <h2 className="font-display text-lg font-extrabold text-ink">Verified Reviews</h2>
            <div className="mt-4 space-y-3">
              {(workspace.reviews || []).map((r) => (
                <Card key={r.id} className="bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-ink">{r.user.fullName}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-ink">
                      <Star className="h-3.5 w-3.5 fill-sticky text-ink" /> {r.rating}/5
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-navy-700">{r.comment}</p>
                </Card>
              ))}
            </div>

            {user && (
              <form onSubmit={handleReview} className="mt-5 flex flex-wrap gap-2 rounded-2xl border-2 border-ink bg-white p-4">
                <Select
                  className="w-28"
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </Select>
                <Input
                  required
                  className="flex-1"
                  placeholder="Share your experience..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                />
                <Button type="submit" variant="outline">Post</Button>
              </form>
            )}
          </div>
        </div>

        {/* Sticky Booking Panel */}
        <div id="reserve-desk-panel" className="scroll-mt-20">
          <Card className="sticky top-24 p-6">
            <h3 className="font-display text-xl font-extrabold text-ink">Reserve Your Desk</h3>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {selectedDeskId
                ? `Selected Desk: ${floorDesks.find((d) => d.id === selectedDeskId)?.code || 'Desk'}`
                : 'Select a desk on the floor map for guaranteed seat assignment'}
            </p>

            {activeHold && holdSecondsLeft > 0 && (
              <div className="mt-3 flex items-center justify-between rounded-xl border-2 border-ink bg-sticky px-3 py-2 text-xs font-extrabold text-ink">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Desk held for you
                </span>
                <span className="font-mono">
                  {Math.floor(holdSecondsLeft / 60)}:{String(holdSecondsLeft % 60).padStart(2, '0')}
                </span>
              </div>
            )}

            {bookingMsg && (
              <div
                className={`mt-3 rounded-xl border-2 border-ink p-3 text-xs font-bold ${
                  bookingMsg.type === 'ok' ? 'bg-mint/40 text-ink' : 'bg-red-100 text-red-900'
                }`}
              >
                {bookingMsg.text}
              </div>
            )}

            <form onSubmit={handleBook} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-bold text-ink">
                  <Calendar className="h-3.5 w-3.5" /> Date (IST)
                </label>
                <Input type="date" required value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink">Start</label>
                  <Input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink">End</label>
                  <Input type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Seats</label>
                <Input
                  type="number"
                  min={1}
                  max={selectedDeskId ? 1 : selectedListing?.capacity || 6}
                  value={selectedDeskId ? 1 : seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  disabled={Boolean(selectedDeskId)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Promo Code (WORKVERSE10)</label>
                <Input placeholder="WORKVERSE10" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Notes (optional)</label>
                <Textarea placeholder="Arrival time or requests..." value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              {user?.role === 'COMPANY' && (
                <label className="flex items-center gap-2 text-xs font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={useCompanyCredits}
                    onChange={(e) => setUseCompanyCredits(e.target.checked)}
                  />
                  Use Corporate Workspace Credits
                </label>
              )}

              <label className="flex items-start gap-2 rounded-xl border border-ink/20 bg-cream-100 p-2.5 text-[11px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I accept the office rules, cancellation policy, {workspace.graceMinutes ?? 10}-min
                  grace period &amp; demo payment simulation notice.
                </span>
              </label>

              <div className="flex items-center justify-between border-t-2 border-ink/15 pt-3">
                <span className="text-sm font-bold text-slate-600">Estimated Total</span>
                <span className="font-display text-2xl font-extrabold text-ink">
                  {formatCurrency(estimatedTotal, selectedListing?.currency || 'INR')}
                </span>
              </div>

              <Button
                type="submit"
                variant="default"
                className="w-full"
                disabled={submitting || !selectedListing || Boolean(conflictBooking)}
              >
                {submitting ? 'Confirming...' : user ? 'Confirm Demo Booking' : 'Sign in to Book'}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {/* Mobile Quick-Jump Booking Bar (above bottom nav) */}
      {selectedListing && !confirmed && (
        <div className="fixed bottom-16 left-3 right-3 z-30 flex items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-cream-50/95 px-4 py-2.5 shadow-brutal backdrop-blur-md lg:hidden">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              {selectedDeskId
                ? `Desk ${floorDesks.find((d) => d.id === selectedDeskId)?.code || 'Selected'}`
                : selectedListing.title}
            </p>
            <p className="font-display text-base font-extrabold text-ink">
              {formatCurrency(estimatedTotal, selectedListing.currency || 'INR')}
            </p>
          </div>
          <Button
            type="button"
            variant="sticky"
            size="sm"
            onClick={() => {
              document
                .getElementById('reserve-desk-panel')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            Book Slot ↓
          </Button>
        </div>
      )}

      <BookingConfirmationModal booking={confirmed} onClose={() => setConfirmed(null)} />
    </div>
  );
}
