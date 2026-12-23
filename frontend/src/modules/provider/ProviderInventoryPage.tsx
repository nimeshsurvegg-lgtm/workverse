import { useEffect, useState } from 'react';
import { CheckCircle2, Layers, Loader2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Input';

interface DeskItem { id: string; code: string; zone: string; seatType: string; pricePerDay: number; status: string }
interface WsInv { id: string; name: string; city: string; floors: { id: string; name: string }[]; desks: DeskItem[] }

export function ProviderInventoryPage() {
  const [workspaces, setWorkspaces] = useState<WsInv[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ workspaces: WsInv[] }>('/provider/inventory')
      .then((res) => setWorkspaces(res.workspaces || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateDesk = async (deskId: string, status: string) => {
    setError('');
    setMsg('');
    try {
      await apiRequest(`/provider/inventory/${deskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMsg(`Desk status updated to ${status}. Customer availability synced immediately.`);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Inventory &amp; Floor Maps</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Know every space you manage.
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Connected to the exact same desk inventory used by the customer Floor Map.
        </p>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading inventory...</div>
      ) : workspaces.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-600">No workspace inventory found.</Card>
      ) : (
        workspaces.map((ws) => (
          <Card key={ws.id} className="space-y-4 bg-cream-50 p-6">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-cobalt" />
              <h2 className="font-display text-xl font-extrabold text-ink">
                {ws.name} ({ws.city}) — {ws.desks.length} desks
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ws.desks.map((d) => (
                <div
                  key={d.id}
                  className={`space-y-2 rounded-2xl border-2 border-ink p-4 text-xs ${
                    d.status === 'AVAILABLE'
                      ? 'bg-white'
                      : d.status === 'MAINTENANCE' || d.status === 'BLOCKED'
                        ? 'bg-amber-50'
                        : 'bg-cream-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold text-ink">{d.code}</span>
                    <span className="rounded bg-sticky px-1.5 py-0.5 text-[10px] font-extrabold">₹{d.pricePerDay}/d</span>
                  </div>
                  <p className="text-slate-600">{d.zone} · {d.seatType}</p>
                  <Select value={d.status} onChange={(e) => updateDesk(d.id, e.target.value)} className="h-8 text-[11px]">
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="BLOCKED">BLOCKED</option>
                    <option value="MAINTENANCE">MAINTENANCE</option>
                    <option value="RESERVED">RESERVED</option>
                  </Select>
                </div>
              ))}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
