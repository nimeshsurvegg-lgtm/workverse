import { CheckCircle2, Printer, XCircle } from 'lucide-react';
import { Booking } from '@/types';
import { QrCodeDisplay, printDeskPassPdf } from '@/components/QrCodeDisplay';
import { formatCurrency } from '@/utils/format';

interface DeskPassCardProps {
  booking: Booking;
  onCancel?: (id: string) => void;
}

export function DeskPassCard({ booking, onCancel }: DeskPassCardProps) {
  const isConfirmed = booking.status === 'CONFIRMED';
  const isCancelled = booking.status === 'CANCELLED';

  return (
    <div className="rounded-2xl border-2 border-ink bg-white p-5 shadow-brutal">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            {isConfirmed ? "TODAY'S DESK PASS" : `BOOKING · ${booking.bookingRef || ''}`}
          </p>
          <h3 className="mt-1 font-display text-xl font-extrabold text-ink">
            {booking.listing.workspace.name}
          </h3>
          <p className="text-xs font-medium text-slate-500">
            {booking.listing.workspace.address} · {booking.listing.workspace.city}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 text-xs font-extrabold text-ink shadow-brutal-sm ${
            isCancelled ? 'bg-red-100' : isConfirmed ? 'bg-mint' : 'bg-sticky'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> {booking.status}
        </span>
      </div>

      {/* Perforated Ticket Divider */}
      <div className="relative my-4 border-t-2 border-dashed border-ink/40">
        <span className="absolute -left-7 -top-2.5 h-5 w-5 rounded-full border-2 border-ink bg-cream-100" />
        <span className="absolute -right-7 -top-2.5 h-5 w-5 rounded-full border-2 border-ink bg-cream-100" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              SEAT
            </p>
            <p className="font-display text-sm font-extrabold text-ink">
              {booking.deskLabel || booking.listing.title}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              PASS
            </p>
            <p className="font-display text-sm font-extrabold text-ink">
              {new Date(booking.bookingDate).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
              })}{' '}
              · {booking.startTime}–{booking.endTime}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              AMOUNT
            </p>
            <p className="font-display text-sm font-extrabold text-ink">
              {formatCurrency(booking.totalPrice, booking.currency)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {booking.checkInCode && (
            <div className="text-right">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">CHECK-IN</p>
              <p className="font-mono text-xs font-extrabold text-ink">{booking.checkInCode}</p>
            </div>
          )}
          <QrCodeDisplay
            value={booking.checkInCode || booking.bookingRef || booking.id}
            size={68}
            alt={`QR Pass ${booking.checkInCode || ''}`}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-ink/10 pt-2.5">
        <button
          type="button"
          onClick={() =>
            printDeskPassPdf({
              bookingRef: booking.bookingRef || booking.id,
              checkInCode: booking.checkInCode || booking.bookingRef || booking.id,
              status: booking.status,
              paymentStatus: booking.payment?.status || 'DEMO',
              workspaceName: booking.listing.workspace.name,
              address: booking.listing.workspace.address,
              city: booking.listing.workspace.city,
              deskLabel: booking.deskLabel || booking.listing.title,
              bookingDate: new Date(booking.bookingDate).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }),
              startTime: booking.startTime,
              endTime: booking.endTime,
              totalFormatted: formatCurrency(booking.totalPrice, booking.currency),
            })
          }
          className="inline-flex items-center gap-1 text-xs font-bold text-cobalt hover:underline"
        >
          <Printer className="h-3.5 w-3.5" /> Print / PDF Pass
        </button>
        {isConfirmed && onCancel && (
          <button
            type="button"
            onClick={() => onCancel(booking.id)}
            className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
          >
            <XCircle className="h-3.5 w-3.5" /> Cancel Booking
          </button>
        )}
      </div>
    </div>
  );
}
