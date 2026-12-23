import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Loader2, MapPin } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/format';

interface SpaceRow {
  id: string;
  name: string;
  address: string;
  city: string;
  isActive: boolean;
  isVerified: boolean;
  floorsCount: number;
  totalDesks: number;
  availableDesks: number;
  bookedDesks: number;
  blockedDesks: number;
}

export function CompanySpacesPage() {
  const [companyName, setCompanyName] = useState('');
  const [credits, setCredits] = useState(0);
  const [spaces, setSpaces] = useState<SpaceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ company: { name: string; workspaceCredits: number }; spaces: SpaceRow[] }>('/company/spaces')
      .then((res) => {
        setCompanyName(res.company.name);
        setCredits(res.company.workspaceCredits);
        setSpaces(res.spaces);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (id: string) => {
    const res = await apiRequest<{ space: { isActive: boolean } }>(`/company/spaces/${id}/toggle`, {
      method: 'POST',
    });
    setMsg(
      res.space.isActive
        ? 'Marketplace bookings enabled for this office.'
        : 'External DeskShare bookings paused. Existing confirmed reservations remain protected.'
    );
    load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge className="bg-sticky text-ink">Office &amp; Unused Space</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Make every square foot work smarter.
          </h1>
          <p className="text-xs text-slate-600">
            {companyName} · Corporate Workspace Credits: <strong className="text-cobalt">{formatCurrency(credits, 'INR')}</strong>
          </p>
        </div>
        <Link to="/provider/listings/new">
          <Button variant="sticky" size="sm">+ List Unused Space</Button>
        </Link>
      </div>

      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      {loading ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading office capacity...</div>
      ) : spaces.length === 0 ? (
        <Card className="space-y-3 p-10 text-center">
          <Building2 className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm font-bold text-ink">No company office spaces linked yet.</p>
          <p className="text-xs text-slate-600">
            Companies can use Reverse Recruitment independently, or list spare desks on DeskShare once provider-enabled.
          </p>
          <Link to="/provider/listings/new" className="inline-block">
            <Button variant="navy" size="sm">Add Office Space →</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {spaces.map((s) => (
            <Card key={s.id} className="space-y-4 bg-cream-50 p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-ink">{s.name}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5" /> {s.address}, {s.city}
                  </p>
                </div>
                <Badge className={s.isActive ? 'bg-mint text-ink' : 'bg-cream-200 text-slate-600'}>
                  {s.isActive ? 'Marketplace Live' : 'Paused'}
                </Badge>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded-xl border border-ink/15 bg-white p-2"><p className="font-bold">{s.totalDesks}</p><p className="text-[10px] text-slate-500">Total</p></div>
                <div className="rounded-xl border border-ink/15 bg-white p-2"><p className="font-bold text-emerald-700">{s.availableDesks}</p><p className="text-[10px] text-slate-500">Open</p></div>
                <div className="rounded-xl border border-ink/15 bg-white p-2"><p className="font-bold text-cobalt">{s.bookedDesks}</p><p className="text-[10px] text-slate-500">Booked</p></div>
                <div className="rounded-xl border border-ink/15 bg-white p-2"><p className="font-bold text-amber-700">{s.blockedDesks}</p><p className="text-[10px] text-slate-500">Blocked</p></div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant={s.isActive ? 'outline' : 'navy'} size="sm" onClick={() => toggle(s.id)}>
                  {s.isActive ? 'Pause External Bookings' : 'Enable Marketplace'}
                </Button>
                <Link to="/provider/inventory"><Button variant="outline" size="sm">Manage Desks</Button></Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
