import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calendar,
  Map as MapIcon,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Workspace } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { formatCurrency } from '@/utils/format';

const POPULAR_LOCATIONS = [
  { city: 'Mumbai', areas: 'BKC · Andheri · Powai · Lower Parel' },
  { city: 'Navi Mumbai', areas: 'Vashi · Airoli · Belapur · Nerul' },
  { city: 'Pune', areas: 'Hinjawadi · Kharadi · Baner · Viman Nagar' },
];

export function DeskShareHomePage() {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState('ALL');

  useEffect(() => {
    apiRequest<{ workspaces: Workspace[] }>('/deskshare/workspaces?limit=6')
      .then((res) => setWorkspaces(res.workspaces || []))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set('city', city.trim());
    if (date) params.set('date', date);
    if (type !== 'ALL') params.set('type', type);
    navigate(`/deskshare/search?${params.toString()}`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero + Search */}
      <section className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Badge className="bg-sticky text-ink">
            <Sparkles className="mr-1 h-3 w-3" /> WORKVERSE DeskShare
          </Badge>
          <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl">
            Find your space. Make your work happen.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-navy-700">
            From a focused desk for the day to a private office for your team, discover verified
            workspaces with real floor maps across Mumbai, Navi Mumbai, and Pune.
          </p>

          <form onSubmit={handleSearch} className="rounded-2xl border-2 border-ink bg-cream-50 p-4 shadow-brutal">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-extrabold uppercase text-slate-500">
                  Location
                </label>
                <Input
                  placeholder="Mumbai, Pune..."
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-extrabold uppercase text-slate-500">
                  Date
                </label>
                <Input
                  type="date"
                  value={date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-extrabold uppercase text-slate-500">
                  Space Type
                </label>
                <Select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="ALL">All Spaces</option>
                  <option value="HOT_DESK">Hot Desk</option>
                  <option value="DEDICATED_DESK">Dedicated Desk</option>
                  <option value="PRIVATE_OFFICE">Private Office</option>
                  <option value="MEETING_ROOM">Meeting Room</option>
                </Select>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="submit" variant="navy" className="flex-1 sm:flex-none">
                <Search className="h-4 w-4" /> Explore Available Spaces
              </Button>
              <Link to="/deskshare/map">
                <Button type="button" variant="outline">
                  <MapIcon className="h-4 w-4" /> Explore on Map
                </Button>
              </Link>
              <Link to="/register?intent=provider">
                <Button type="button" variant="sticky">List Your Workspace</Button>
              </Link>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border-2 border-ink bg-cream-50 shadow-brutal">
            <img
              src="/images/deskshare-hero.jpg"
              alt="Modern flexible workspace floor"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="flex items-center justify-between border-t-2 border-ink p-4 text-xs">
              <div>
                <p className="font-extrabold text-ink">Server-Validated Desk Holds</p>
                <p className="text-slate-600">Serializable overlap checks prevent double booking.</p>
              </div>
              <ShieldCheck className="h-6 w-6 shrink-0 text-cobalt" />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Workspaces */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Badge variant="cobalt">Approved Live Inventory</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              Workspaces worth discovering.
            </h2>
          </div>
          <Link to="/deskshare/search">
            <Button variant="outline" size="sm">View All Workspaces →</Button>
          </Link>
        </div>

        {loading ? (
          <p className="text-sm font-bold text-slate-500">Loading published workspaces...</p>
        ) : workspaces.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-600">
            No approved workspaces published yet.
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => {
              const minDay = ws.listings?.length
                ? Math.min(...ws.listings.map((l) => l.pricePerDay))
                : 290;
              return (
                <Card key={ws.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-ink">{ws.name}</h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                          <MapPin className="h-3.5 w-3.5" /> {ws.address}, {ws.city}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg border-2 border-ink bg-sticky px-2 py-0.5 text-xs font-extrabold">
                        {formatCurrency(minDay, 'INR')}/day
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(ws.facilities || []).slice(0, 3).map((f) => (
                        <span key={f} className="rounded-full border border-ink/20 bg-cream-100 px-2 py-0.5 text-[10px] font-bold">
                          {f}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 flex items-center gap-1 text-xs font-bold text-ink">
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      {ws.avgRating ? `${ws.avgRating} (${ws.reviewCount || 0} reviews)` : 'New Listing'}
                    </p>
                  </div>
                  <Link to={`/deskshare/workspaces/${ws.id}`} className="mt-4 block">
                    <Button variant="navy" size="sm" className="w-full">
                      Check Floor Map &amp; Book <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Popular Locations */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-extrabold text-ink">
          Phase 1 Launch Cities
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {POPULAR_LOCATIONS.map((loc) => (
            <Link
              key={loc.city}
              to={`/deskshare/search?city=${encodeURIComponent(loc.city)}`}
              className="rounded-2xl border-2 border-ink bg-cream-50 p-5 shadow-brutal-sm transition-all hover:bg-sticky"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-extrabold text-ink">{loc.city}</h3>
                <Building2 className="h-5 w-5 text-cobalt" />
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-600">{loc.areas}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-ink bg-ink p-7 text-cream-50 shadow-brutal">
        <div>
          <h3 className="font-display text-2xl font-extrabold text-white">
            Already have a DeskShare booking?
          </h3>
          <p className="mt-1 text-sm text-slate-300">
            View your QR access pass, receipts, and manage cancellations in one dashboard.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/deskshare/my-bookings">
            <Button variant="sticky"><Calendar className="h-4 w-4" /> My Bookings</Button>
          </Link>
          <Link to="/deskshare/reviews">
            <Button variant="outline" className="text-ink">My Reviews</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
