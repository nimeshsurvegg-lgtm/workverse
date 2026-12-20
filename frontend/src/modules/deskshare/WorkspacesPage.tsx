import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Search,
  ShieldCheck,
  Star,
  List,
  Map as MapIcon,
  Building2,
  Laptop,
  DoorClosed,
  Users,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Workspace } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { LeafletMap } from '@/components/LeafletMap';
import { formatCurrency } from '@/utils/format';

const CATEGORIES = [
  { id: 'ALL', label: 'All Spaces', icon: Sparkles },
  { id: 'HOT_DESK', label: 'Hot Desks', icon: Laptop },
  { id: 'DEDICATED_DESK', label: 'Dedicated', icon: Building2 },
  { id: 'PRIVATE_OFFICE', label: 'Private Cabins', icon: DoorClosed },
  { id: 'MEETING_ROOM', label: 'Meeting Rooms', icon: Users },
];

export function WorkspacesPage() {
  const [searchParams] = useSearchParams();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');

  const [search, setSearch] = useState('');
  const [city, setCity] = useState(() => searchParams.get('city') || '');
  const [type, setType] = useState('ALL');
  const [maxPrice, setMaxPrice] = useState('');
  const [facility, setFacility] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchWorkspaces = async (targetPage = page, overrideType = type, overrideCity = city) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (overrideCity) params.set('city', overrideCity);
      if (overrideType !== 'ALL') params.set('type', overrideType);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (facility) params.set('facility', facility);
      if (date) params.set('date', date);
      params.set('page', String(targetPage));
      params.set('limit', '9');

      const res = await apiRequest<{
        workspaces: Workspace[];
        pagination?: { page: number; totalPages: number };
      }>(`/deskshare/workspaces?${params.toString()}`);
      setWorkspaces(res.workspaces);
      if (res.pagination) {
        setPage(res.pagination.page);
        setTotalPages(res.pagination.totalPages);
      }
    } catch {
      setWorkspaces([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces(1);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + View Switcher */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="success">DeskShare Marketplace</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900">
            Find &amp; Book Flexible Workspaces
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Discover verified corporate desks, private cabins, and meeting rooms across India &amp; global hubs.
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {(['split', 'list', 'map'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                viewMode === mode ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {mode === 'map' ? <MapIcon className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Airbnb-style Segmented Search Bar */}
      <Card className="mb-5 p-4 shadow-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchWorkspaces(1);
          }}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-3">
            <Input
              placeholder="City (Mumbai, Bengaluru, Pune...)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <Input
              placeholder="Workspace name or street..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              title="Available Date"
            />
          </div>
          <div className="md:col-span-2">
            <Input
              type="number"
              placeholder="Max ₹/day"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>
          <div className="flex gap-2 md:col-span-2">
            <Input
              placeholder="WiFi, Coffee..."
              value={facility}
              onChange={(e) => setFacility(e.target.value)}
            />
            <Button type="submit" variant="default" className="shrink-0">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </form>

        {/* Hub Quick-Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Popular Hubs:
          </span>
          {['Mumbai', 'Navi Mumbai', 'Pune'].map((hub) => (
            <button
              key={hub}
              type="button"
              onClick={() => {
                const next = city === hub ? '' : hub;
                setCity(next);
                fetchWorkspaces(1, type, next);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                city === hub
                  ? 'bg-emerald-500 text-white'
                  : 'border border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
              }`}
            >
              {hub}
            </button>
          ))}
        </div>
      </Card>

      {/* Airbnb-style Category Icon Strip */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = type === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setType(cat.id);
                fetchWorkspaces(1, cat.id, city);
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'border-navy-900 bg-navy-900 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-navy-700 hover:border-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="h-72 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className={viewMode === 'split' ? 'grid gap-6 lg:grid-cols-12' : ''}>
          {viewMode !== 'map' && (
            <div
              className={
                viewMode === 'split'
                  ? 'grid gap-5 sm:grid-cols-2 lg:col-span-7'
                  : 'grid gap-6 md:grid-cols-2 lg:grid-cols-3'
              }
            >
              {workspaces.length === 0 ? (
                <Card className="col-span-full p-12 text-center text-sm text-slate-500">
                  No workspaces match your current filters.
                </Card>
              ) : (
                workspaces.map((ws) => {
                  const totalDesks = ws.listings.reduce((s, l) => s + l.capacity, 0);
                  return (
                    <Link key={ws.id} to={`/workspaces/${ws.id}`}>
                      <Card className="group overflow-hidden shadow-card transition-all hover:-translate-y-0.5 hover:shadow-elevated">
                        <div className="relative aspect-[16/10] w-full overflow-hidden">
                          <img
                            src={
                              ws.photos[0] ||
                              'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80'
                            }
                            alt={ws.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          {ws.isVerified && (
                            <Badge
                              variant="success"
                              className="absolute left-3 top-3 gap-1 bg-white/95 shadow-sm"
                            >
                              <ShieldCheck className="h-3 w-3" /> Verified
                            </Badge>
                          )}
                          <span className="absolute bottom-3 right-3 rounded-full bg-navy-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                            {totalDesks} desks
                          </span>
                        </div>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" /> {ws.city}, {ws.country}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {ws.avgRating || 'New'} ({ws.reviewCount || 0})
                            </span>
                          </div>
                          <h3 className="mt-1.5 truncate font-display text-base font-bold text-navy-900">
                            {ws.name}
                          </h3>
                          <p className="mt-0.5 truncate text-xs text-slate-500">{ws.address}</p>
                          <div className="mt-3 flex flex-wrap gap-1">
                            {ws.facilities.slice(0, 3).map((f) => (
                              <Badge key={f} variant="outline" className="text-[11px]">
                                {f}
                              </Badge>
                            ))}
                          </div>
                          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                            <span className="font-display text-sm font-extrabold text-brand">
                              From{' '}
                              {formatCurrency(
                                ws.minPricePerDay || 899,
                                ws.listings[0]?.currency || 'INR'
                              )}
                              /day
                            </span>
                            <span className="text-xs font-semibold text-navy-900 group-hover:text-brand">
                              View &amp; Book →
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })
              )}
            </div>
          )}

          {viewMode !== 'list' && (
            <div className={viewMode === 'split' ? 'lg:col-span-5' : ''}>
              <div className="sticky top-24">
                <LeafletMap
                  workspaces={workspaces}
                  height={viewMode === 'map' ? '580px' : '560px'}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => fetchWorkspaces(page - 1)}
          >
            Previous
          </Button>
          <span className="text-xs font-medium text-slate-600">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => fetchWorkspaces(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
