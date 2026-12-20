import {
  Check,
  Clock,
  Lock,
  Ban,
  Wrench,
  UserCheck,
  Monitor,
  Plug,
  Accessibility,
  DoorOpen,
  Coffee,
  Users,
  ShieldAlert,
} from 'lucide-react';
import { DeskItem } from '@/types';
import { formatCurrency } from '@/utils/format';

export interface FloorDesk extends DeskItem {
  computedStatus?: string;
  hasMonitor?: boolean;
  hasPower?: boolean;
  accessible?: boolean;
  restrictions?: string | null;
  holdExpiresAt?: string;
  heldByMe?: boolean;
}

interface OfficeFloorMapProps {
  floorName: string;
  buildingName?: string;
  desks: FloorDesk[];
  selectedDeskId?: string | null;
  onSelectDesk: (desk: FloorDesk) => void;
  summary?: {
    total: number;
    available: number;
    booked: number;
    occupied: number;
    held: number;
    unavailable: number;
  };
}

const STATUS_STYLE: Record<
  string,
  { label: string; bg: string; text: string; icon: typeof Check }
> = {
  AVAILABLE: { label: 'Available', bg: 'bg-cobalt', text: 'text-white', icon: Check },
  HELD: { label: 'Held', bg: 'bg-amber-400', text: 'text-ink', icon: Clock },
  BOOKED: { label: 'Booked', bg: 'bg-mint', text: 'text-ink', icon: UserCheck },
  OCCUPIED: { label: 'Occupied', bg: 'bg-slate-600', text: 'text-white', icon: Lock },
  RESERVED: { label: 'Reserved', bg: 'bg-sticky', text: 'text-ink', icon: Clock },
  MAINTENANCE: { label: 'Maintenance', bg: 'bg-orange-200', text: 'text-orange-950', icon: Wrench },
  BLOCKED: { label: 'Blocked', bg: 'bg-red-200', text: 'text-red-900', icon: Ban },
  UNAVAILABLE: { label: 'Unavailable', bg: 'bg-slate-300', text: 'text-ink', icon: Ban },
};

export function OfficeFloorMap({
  floorName,
  buildingName,
  desks,
  selectedDeskId,
  onSelectDesk,
  summary,
}: OfficeFloorMapProps) {
  const zones = Array.from(new Set(desks.map((d) => d.zone)));
  const selected = desks.find((d) => d.id === selectedDeskId);

  return (
    <div className="space-y-4 rounded-2xl border-2 border-ink bg-cream-50 p-4 shadow-brutal sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink/15 pb-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            {buildingName || 'Main Tower'} · Interactive Floor Plan
          </p>
          <h3 className="font-display text-base font-extrabold text-ink">{floorName}</h3>
        </div>
        {summary && (
          <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold">
            <span className="rounded-full border border-ink bg-cobalt px-2 py-0.5 text-white">
              {summary.available} open
            </span>
            <span className="rounded-full border border-ink bg-mint px-2 py-0.5 text-ink">
              {summary.booked} booked
            </span>
            <span className="rounded-full border border-ink bg-amber-300 px-2 py-0.5 text-ink">
              {summary.held} held
            </span>
            <span className="rounded-full border border-ink bg-white px-2 py-0.5 text-ink">
              {summary.unavailable} unavailable
            </span>
          </div>
        )}
      </div>

      {/* Office Spatial Blueprint */}
      <div className="space-y-3 rounded-xl border-2 border-ink bg-white p-3 sm:p-4">
        {/* Top Row: Entrance + Reception + Meeting Room */}
        <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
          <div className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-emerald-700 bg-emerald-50 p-2 text-emerald-900">
            <DoorOpen className="h-3.5 w-3.5" /> Entrance / Exit
          </div>
          <div className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-ink bg-sticky/40 p-2 text-ink">
            Reception &amp; QR Gate
          </div>
          <div className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-ink bg-slate-100 p-2 text-ink">
            <Users className="h-3.5 w-3.5" /> Meeting Room
          </div>
        </div>

        {/* Zones & Individual Numbered Desks */}
        <div className="space-y-3 py-1">
          {zones.map((zone) => {
            const zoneDesks = desks.filter((d) => d.zone === zone);
            return (
              <div key={zone} className="rounded-xl border-2 border-ink/20 bg-cream-50/70 p-3">
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                  {zone}
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {zoneDesks.map((desk) => {
                    const st = desk.computedStatus || desk.status;
                    const meta = STATUS_STYLE[st] || STATUS_STYLE.UNAVAILABLE;
                    const Icon = meta.icon;
                    const isSelected = desk.id === selectedDeskId;
                    const isAvailable = st === 'AVAILABLE' || (st === 'HELD' && desk.heldByMe);

                    return (
                      <button
                        key={desk.id}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => onSelectDesk(desk)}
                        className={`flex flex-col items-start rounded-xl border-2 border-ink p-2.5 text-left transition-all ${
                          isSelected
                            ? 'bg-sticky shadow-brutal-sm ring-2 ring-cobalt'
                            : isAvailable
                            ? 'bg-white hover:-translate-y-0.5 hover:shadow-brutal-sm'
                            : 'cursor-not-allowed bg-cream-100 opacity-75'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="font-display text-xs font-extrabold text-ink">
                            {desk.code}
                          </span>
                          <span
                            className={`inline-flex h-5 w-5 items-center justify-center rounded border border-ink ${meta.bg} ${meta.text}`}
                            title={meta.label}
                          >
                            <Icon className="h-3 w-3" />
                          </span>
                        </div>
                        <span className="mt-1 text-[10px] font-bold text-slate-500">
                          {meta.label} · {formatCurrency(desk.pricePerDay, 'INR')}
                        </span>
                        <div className="mt-1.5 flex items-center gap-1.5 text-slate-500">
                          {desk.hasMonitor && <Monitor className="h-3 w-3" />}
                          {desk.hasPower !== false && <Plug className="h-3 w-3" />}
                          {desk.accessible !== false && <Accessibility className="h-3 w-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Row: Pantry + Washrooms + Emergency Exit */}
        <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
          <div className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-ink bg-cream-100 p-2 text-ink">
            <Coffee className="h-3.5 w-3.5" /> Pantry / Coffee
          </div>
          <div className="flex items-center justify-center rounded-lg border-2 border-ink bg-slate-100 p-2 text-ink">
            Washrooms
          </div>
          <div className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-red-600 bg-red-50 p-2 text-red-900">
            <ShieldAlert className="h-3.5 w-3.5" /> Emergency Exit
          </div>
        </div>
      </div>

      {/* Selected Desk Detail Panel */}
      {selected && (
        <div className="rounded-xl border-2 border-ink bg-white p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-display text-sm font-extrabold text-ink">
                {selected.code} — {selected.seatType}
              </p>
              <p className="text-slate-600">
                {floorName} · {selected.zone} · {formatCurrency(selected.pricePerDay, 'INR')}/day
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {selected.hasMonitor && (
                <span className="rounded border border-ink bg-cream-100 px-2 py-0.5">4K Monitor</span>
              )}
              {selected.hasPower !== false && (
                <span className="rounded border border-ink bg-cream-100 px-2 py-0.5">Power Socket</span>
              )}
              {selected.accessible !== false && (
                <span className="rounded border border-ink bg-cream-100 px-2 py-0.5">Accessible</span>
              )}
            </div>
          </div>
          {selected.restrictions && (
            <p className="mt-1.5 font-semibold text-red-700">Note: {selected.restrictions}</p>
          )}
        </div>
      )}

      {/* Full Accessible Legend */}
      <div className="flex flex-wrap gap-2.5 text-[11px] font-bold">
        {Object.entries(STATUS_STYLE).map(([k, m]) => {
          const Icon = m.icon;
          return (
            <span key={k} className="inline-flex items-center gap-1 text-ink">
              <span
                className={`inline-flex h-4 w-4 items-center justify-center rounded border border-ink ${m.bg} ${m.text}`}
              >
                <Icon className="h-2.5 w-2.5" />
              </span>
              {m.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
