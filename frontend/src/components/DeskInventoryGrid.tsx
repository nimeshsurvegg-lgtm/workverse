import { Check, Lock, Clock, Ban, UserCheck } from 'lucide-react';
import { DeskItem } from '@/types';
import { formatCurrency } from '@/utils/format';

interface DeskInventoryGridProps {
  desks: DeskItem[];
  selectedDeskId?: string | null;
  onSelectDesk?: (desk: DeskItem) => void;
  editable?: boolean;
  onChangeStatus?: (deskId: string, status: DeskItem['status']) => void;
}

const STATUS_META: Record<
  DeskItem['status'],
  { label: string; bg: string; text: string; icon: typeof Check }
> = {
  AVAILABLE: { label: 'Available', bg: 'bg-cobalt', text: 'text-white', icon: Check },
  BOOKED: { label: 'Booked', bg: 'bg-mint', text: 'text-ink', icon: UserCheck },
  OCCUPIED: { label: 'Occupied', bg: 'bg-slate-400', text: 'text-white', icon: Lock },
  RESERVED: { label: 'Reserved', bg: 'bg-sticky', text: 'text-ink', icon: Clock },
  UNAVAILABLE: { label: 'Unavailable', bg: 'bg-red-200', text: 'text-red-900', icon: Ban },
};

export function DeskInventoryGrid({
  desks,
  selectedDeskId,
  onSelectDesk,
  editable = false,
  onChangeStatus,
}: DeskInventoryGridProps) {
  if (!desks || desks.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-ink/30 bg-cream-100 p-4 text-xs font-medium text-slate-600">
        No numbered desk inventory configured for this workspace yet.
      </div>
    );
  }

  const selected = desks.find((d) => d.id === selectedDeskId);

  return (
    <div className="space-y-4 rounded-2xl border-2 border-ink bg-cream-50 p-4 shadow-brutal-sm">
      {/* Accessible Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/15 pb-3">
        <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
          Floor Desk Inventory
        </span>
        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
          {Object.entries(STATUS_META).map(([key, meta]) => {
            const Icon = meta.icon;
            return (
              <span key={key} className="inline-flex items-center gap-1">
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded border border-ink ${meta.bg} ${meta.text}`}
                >
                  <Icon className="h-2.5 w-2.5" />
                </span>
                {meta.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Desk Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {desks.map((desk) => {
          const meta = STATUS_META[desk.status];
          const Icon = meta.icon;
          const isSelected = desk.id === selectedDeskId;
          const clickable = editable || desk.status === 'AVAILABLE';

          return (
            <button
              key={desk.id}
              type="button"
              disabled={!clickable}
              onClick={() => onSelectDesk?.(desk)}
              className={`flex items-center justify-between rounded-xl border-2 border-ink p-2.5 text-left transition-all ${
                isSelected
                  ? 'bg-sticky shadow-brutal-sm ring-2 ring-cobalt'
                  : desk.status === 'AVAILABLE'
                  ? 'bg-white hover:-translate-y-0.5'
                  : 'bg-cream-100 opacity-80'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink ${meta.bg} ${meta.text}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-ink">{desk.code}</p>
                  <p className="text-[10px] font-medium text-slate-500">{desk.zone}</p>
                </div>
              </div>
              <span className="text-[11px] font-extrabold text-ink">
                {formatCurrency(desk.pricePerDay, 'INR')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Desk Details / Provider Controls */}
      {selected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-white p-3 text-xs">
          <div>
            <p className="font-extrabold text-ink">
              {selected.code} · {selected.seatType} ({selected.zone})
            </p>
            <p className="text-slate-600">
              {formatCurrency(selected.pricePerDay, 'INR')}/day ·{' '}
              {selected.amenities.join(', ')}
            </p>
          </div>
          {editable && onChangeStatus && (
            <select
              value={selected.status}
              onChange={(e) =>
                onChangeStatus(selected.id, e.target.value as DeskItem['status'])
              }
              className="rounded-lg border-2 border-ink bg-cream-50 px-2.5 py-1 text-xs font-bold text-ink"
            >
              {Object.keys(STATUS_META).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </div>
  );
}
