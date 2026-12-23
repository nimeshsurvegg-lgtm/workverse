import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface ContextData {
  activeContext: string;
  activeCompanyId: string | null;
  contexts: {
    key: string;
    label: string;
    marketplace: string;
    status: string;
    authorized: boolean;
  }[];
  companies: {
    id: string;
    name: string;
    location: string;
    isVerified: boolean;
    title: string;
    isOwner: boolean;
  }[];
  providers: {
    id: string;
    name: string;
    city: string;
    isVerified: boolean;
  }[];
}

export function SwitchContextPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ContextData | null>(null);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadContext = () => {
    setLoading(true);
    apiRequest<ContextData>('/auth/context')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadContext();
  }, []);

  const handleSwitch = async (context: string, companyId?: string) => {
    setSwitching(`${context}:${companyId || ''}`);
    setError('');
    setMsg('');
    try {
      await apiRequest('/auth/context/switch', {
        method: 'POST',
        body: JSON.stringify({ context, companyId }),
      });
      await refreshUser();
      setMsg(`Active context switched to ${context.replace(/_/g, ' ')}.`);
      loadContext();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSwitching(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="cobalt">Account &amp; Role Switching</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            Your WORKVERSE. Your different workspaces.
          </h1>
          <p className="mt-1 text-sm text-navy-700">
            Move between the experiences and organisations you are authorised to access — all with{' '}
            <strong>{user?.email}</strong>.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border-2 border-red-400 bg-red-50 px-4 py-3 text-xs font-bold text-red-800">
          {error}
        </div>
      )}
      {msg && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint px-4 py-3 text-xs font-bold text-ink"
        >
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </motion.div>
      )}

      {loading || !data ? (
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Validating authorised contexts...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.contexts.map((ctx) => {
              const isActive = data.activeContext === ctx.key;
              return (
                <Card
                  key={ctx.key}
                  className={`flex flex-col justify-between p-5 transition-all ${
                    isActive ? 'bg-sticky' : 'bg-cream-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                        {ctx.marketplace}
                      </span>
                      <span
                        className={`rounded-full border border-ink px-2.5 py-0.5 text-[10px] font-extrabold ${
                          ctx.authorized ? 'bg-mint text-ink' : 'bg-cream-200 text-slate-600'
                        }`}
                      >
                        {isActive ? 'ACTIVE' : ctx.authorized ? ctx.status : 'LOCKED'}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl font-extrabold text-ink">{ctx.label}</h2>
                    <p className="mt-1 text-xs text-navy-700">
                      {ctx.authorized
                        ? 'Authorised on the server for your account.'
                        : 'Requires onboarding and verification before switching.'}
                    </p>
                  </div>

                  <div className="mt-4">
                    {ctx.authorized ? (
                      <Button
                        variant={isActive ? 'navy' : 'outline'}
                        size="sm"
                        className="w-full"
                        disabled={isActive || switching !== null}
                        onClick={() => handleSwitch(ctx.key)}
                      >
                        {switching === `${ctx.key}:` ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isActive ? (
                          'Currently Active'
                        ) : (
                          'Switch Context →'
                        )}
                      </Button>
                    ) : (
                      <Link to="/onboarding" className="block">
                        <Button variant="outline" size="sm" className="w-full">
                          <Lock className="h-3.5 w-3.5" /> Complete Onboarding
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Company Memberships */}
          <Card className="bg-cream-50 p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
              <Building2 className="h-5 w-5 text-cobalt" /> Authorised Company Memberships
            </h2>
            {data.companies.length === 0 ? (
              <p className="mt-2 text-xs text-slate-600">
                No company memberships yet. Set up a company account inside{' '}
                <Link to="/onboarding" className="font-bold text-cobalt hover:underline">
                  Onboarding →
                </Link>
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {data.companies.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border-2 border-ink bg-white p-3.5 text-xs">
                    <div>
                      <p className="font-display text-sm font-extrabold text-ink">{c.name}</p>
                      <p className="text-slate-600">
                        {c.title} · {c.location}
                      </p>
                      <span className="mt-1 inline-block rounded-full border border-ink/20 bg-cream-100 px-2 py-0.5 text-[10px] font-bold">
                        {c.isVerified ? 'Verified' : 'Pending Verification'}
                      </span>
                    </div>
                    <Button
                      variant={data.activeCompanyId === c.id ? 'sticky' : 'outline'}
                      size="sm"
                      onClick={() => handleSwitch('RECRUITER', c.id)}
                    >
                      {data.activeCompanyId === c.id ? 'Active' : 'Use'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="flex items-center gap-2 rounded-2xl border-2 border-ink bg-white p-4 text-xs font-semibold text-navy-700">
            <ShieldCheck className="h-4 w-4 shrink-0 text-cobalt" />
            Every switch is validated server-side against your memberships and permissions. Platform
            Admin can never be self-selected.
            <Link to="/settings/security" className="ml-auto inline-flex shrink-0 items-center gap-1 font-extrabold text-cobalt hover:underline">
              Security Settings <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
