import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MapPin, Plus, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface ListingRow {
  id: string;
  name: string;
  address: string;
  city: string;
  openingHours: string;
  isActive: boolean;
  isVerified: boolean;
  desksCount: number;
  floorsCount: number;
  totalBookings: number;
  avgRating: number | null;
}

export function ProviderListingsPage() {
  const [rows, setRows] = useState<ListingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<{ listings: ListingRow[] }>('/provider/listings')
      .then((res) => setRows(res.listings || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (id: string) => {
    await apiRequest(`/provider/listings/${id}/toggle`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge className="bg-sticky text-ink">Workspace Listings</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Manage your workspace listings
          </h1>
        </div>
        <Link to="/provider/listings/new">
          <Button variant="sticky" size="sm"><Plus className="h-4 w-4" /> Add Workspace</Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading listings...</div>
      ) : rows.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm text-slate-600">No workspaces listed yet.</p>
          <Link to="/provider/listings/new" className="mt-4 inline-block"><Button variant="navy" size="sm">Create First Workspace →</Button></Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {rows.map((w) => (
            <Card key={w.id} className="space-y-4 bg-cream-50 p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-ink">{w.name}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5" /> {w.address}, {w.city}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge className={w.isActive ? 'bg-mint text-ink' : 'bg-cream-200 text-slate-600'}>
                    {w.isActive ? 'Published' : 'Paused'}
                  </Badge>
                  {w.isVerified && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700">
                      <ShieldCheck className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-ink/15 bg-white p-2">
                  <p className="font-display text-base font-extrabold text-ink">{w.floorsCount}</p>
                  <p className="text-[10px] text-slate-500">Floors</p>
                </div>
                <div className="rounded-xl border border-ink/15 bg-white p-2">
                  <p className="font-display text-base font-extrabold text-ink">{w.desksCount}</p>
                  <p className="text-[10px] text-slate-500">Desks</p>
                </div>
                <div className="rounded-xl border border-ink/15 bg-white p-2">
                  <p className="font-display text-base font-extrabold text-cobalt">{w.totalBookings}</p>
                  <p className="text-[10px] text-slate-500">Bookings</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant={w.isActive ? 'outline' : 'navy'} size="sm" onClick={() => toggleActive(w.id)}>
                  {w.isActive ? 'Pause Listing' : 'Publish'}
                </Button>
                <Link to="/provider/inventory">
                  <Button variant="outline" size="sm">Floor Map</Button>
                </Link>
                <Link to={`/deskshare/workspaces/${w.id}`}>
                  <Button variant="outline" size="sm">Preview Public</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
