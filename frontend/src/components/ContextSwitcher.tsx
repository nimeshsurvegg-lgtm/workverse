import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Building2, ChevronDown, LayoutDashboard, LogOut, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function ContextSwitcher() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!user) return null;

  const isAdmin = user.role === 'ADMIN';
  const isCandidate = user.role === 'CANDIDATE';
  const isCompany = user.role === 'COMPANY';
  const isProvider = user.role === 'PROVIDER';

  const contexts = isAdmin
    ? [{ label: 'Platform Admin', sub: 'Governance, Analytics & Settings', path: '/admin/dashboard', icon: ShieldCheck, allowed: true }]
    : isCompany
      ? [
          { label: 'Company Portal', sub: 'Profile, Team & Analytics', path: '/company/dashboard', icon: LayoutDashboard, allowed: true },
          { label: 'Company Recruiter', sub: 'Talent & Hiring Pipeline', path: '/recruiter/dashboard', icon: Sparkles, allowed: true },
        ]
      : isProvider
        ? [{ label: 'Workspace Provider', sub: 'Inventory, Bookings & Check-In', path: '/provider/dashboard', icon: UserCheck, allowed: true }]
        : isCandidate
          ? [
              { label: 'Candidate', sub: 'Profile & Invitations', path: '/candidate/dashboard', icon: Briefcase, allowed: true },
              { label: 'Workspace Customer', sub: 'DeskShare & Passes', path: '/deskshare/my-bookings', icon: Building2, allowed: true },
            ]
          : [];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-sticky px-3 py-1.5 text-xs font-extrabold text-ink shadow-brutal-sm hover:brightness-95"
      >
        <span>{user.role} Context</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl border-2 border-ink bg-cream-50 p-2 shadow-brutal z-50">
          <p className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            Active Workspace Context
          </p>
          <div className="space-y-1">
            {contexts.map((ctx) => (
              <button
                key={ctx.path}
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate(ctx.path);
                }}
                className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-sticky/60"
              >
                <ctx.icon className="mt-0.5 h-4 w-4 shrink-0 text-cobalt" />
                <div>
                  <p className="text-xs font-extrabold text-ink">{ctx.label}</p>
                  <p className="text-[11px] text-slate-600">{ctx.sub}</p>
                </div>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate('/switch-context');
            }}
            className="mt-1 w-full rounded-xl border-t border-ink/15 px-2.5 pt-2 pb-1 text-left text-[11px] font-bold text-cobalt hover:underline"
          >
            View all memberships →
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              logout();
              navigate('/login');
            }}
            className="mt-1 flex w-full items-center gap-2 rounded-xl border-t border-ink/15 px-2.5 py-2 text-left text-xs font-extrabold text-red-700 transition-colors hover:bg-red-50"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
}
