import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Phone, Printer } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { QrCodeDisplay, printDeskPassPdf } from '@/components/QrCodeDisplay';
import { formatCurrency } from '@/utils/format';

export interface ConfirmedBookingSummary {
  id: string;
  bookingRef?: string | null;
  checkInCode?: string | null;
  status: string;
  buildingName?: string | null;
  floorName?: string | null;
  zoneName?: string | null;
  deskLabel?: string | null;
  bookingDate: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  discountAmount?: number;
  currency: string;
  workspaceName: string;
  address: string;
  city: string;
  officeContact?: string;
  entryInstructions?: string;
  cancellationPolicy?: string;
  paymentStatus?: string;
}

interface Props {
  booking: ConfirmedBookingSummary | null;
  onClose: () => void;
}

export function BookingConfirmationModal({ booking, onClose }: Props) {
  if (!booking) return null;

  const downloadIcs = () => {
    const dt = booking.bookingDate.replace(/-/g, '');
    const st = booking.startTime.replace(':', '') + '00';
    const et = booking.endTime.replace(':', '') + '00';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:WORKVERSE Desk Pass — ${booking.workspaceName} (${booking.deskLabel || 'Desk'})`,
      `LOCATION:${booking.address}, ${booking.city}`,
      `DTSTART:${dt}T${st}`,
      `DTEND:${dt}T${et}`,
      `DESCRIPTION:Ref: ${booking.bookingRef} | Check-In Code: ${booking.checkInCode}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workverse-${booking.bookingRef || 'pass'}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open={Boolean(booking)}
      onClose={onClose}
      title="Booking Confirmed — Your Desk Pass"
      description="Present this QR access pass and check-in code at reception."
    >
      <div className="space-y-4">
        {/* Ticket Pass */}
        <div className="rounded-2xl border-2 border-ink bg-white p-4 shadow-brutal">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                REF: {booking.bookingRef}
              </p>
              <h4 className="font-display text-lg font-extrabold text-ink">
                {booking.workspaceName}
              </h4>
              <p className="inline-flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5" /> {booking.address}, {booking.city}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint px-2.5 py-0.5 text-xs font-extrabold text-ink">
              <CheckCircle2 className="h-3.5 w-3.5" /> {booking.status}
            </span>
          </div>

          <div className="relative my-3 border-t-2 border-dashed border-ink/40" />

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Building</p>
              <p className="font-bold text-ink">{booking.buildingName || 'Main Tower'}</p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Floor</p>
              <p className="font-bold text-ink">{booking.floorName || '1st Floor'}</p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Desk &amp; Zone</p>
              <p className="font-bold text-cobalt">
                {booking.deskLabel || 'Open Seat'} · {booking.zoneName || 'Main'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Date</p>
              <p className="font-bold text-ink">
                {new Date(booking.bookingDate).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Time (IST)</p>
              <p className="font-bold text-ink">
                {booking.startTime} – {booking.endTime}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Total ({booking.paymentStatus || 'DEMO'})</p>
              <p className="font-extrabold text-ink">
                {formatCurrency(booking.totalPrice, booking.currency)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-cream-50 p-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold uppercase text-slate-500">
                QR Check-In / Exit Code
              </p>
              <p className="font-mono text-base font-extrabold text-ink">{booking.checkInCode}</p>
              <p className="text-[10px] text-slate-500">Simulated demo payment — not a live gateway charge.</p>
            </div>
            <QrCodeDisplay
              value={booking.checkInCode || booking.bookingRef || booking.id}
              size={96}
              alt={`QR Pass for ${booking.checkInCode || booking.bookingRef}`}
            />
          </div>
        </div>

        {/* Entry Instructions & Contact */}
        <div className="space-y-2 rounded-xl border-2 border-ink bg-sticky/35 p-3 text-xs">
          <p className="font-extrabold text-ink">Entry Instructions</p>
          <p className="text-navy-700">
            {booking.entryInstructions ||
              'Present your QR Desk Pass at reception along with a valid government photo ID.'}
          </p>
          <p className="inline-flex items-center gap-1 font-bold text-ink">
            <Phone className="h-3.5 w-3.5" /> Office Contact: {booking.officeContact || '+91 98200 11223'}
          </p>
          <p className="text-[11px] text-slate-600">
            Cancellation Policy: {booking.cancellationPolicy || 'Free cancellation up to 24h before start.'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Link to="/dashboard" className="flex-1" onClick={onClose}>
            <Button variant="navy" className="w-full" size="sm">
              View in Dashboard
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={downloadIcs}>
            <Calendar className="h-3.5 w-3.5" /> Add to Calendar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              printDeskPassPdf({
                bookingRef: booking.bookingRef || booking.id,
                checkInCode: booking.checkInCode || booking.bookingRef || booking.id,
                status: booking.status,
                paymentStatus: booking.paymentStatus || 'DEMO',
                workspaceName: booking.workspaceName,
                address: booking.address,
                city: booking.city,
                buildingName: booking.buildingName || undefined,
                floorName: booking.floorName || undefined,
                deskLabel: booking.deskLabel || undefined,
                zoneName: booking.zoneName || undefined,
                bookingDate: new Date(booking.bookingDate).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                }),
                startTime: booking.startTime,
                endTime: booking.endTime,
                totalFormatted: formatCurrency(booking.totalPrice, booking.currency),
                entryInstructions: booking.entryInstructions,
                officeContact: booking.officeContact,
              })
            }
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF Pass
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
