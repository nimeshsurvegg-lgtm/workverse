import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Building2,
  CreditCard,
  FileSearch,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: Activity, screen: '53' },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3, screen: '53B' },
  { to: '/admin/users', label: 'Users', icon: Users, screen: '54' },
  { to: '/admin/organizations', label: 'Companies & Providers', icon: Building2, screen: '55' },
  { to: '/admin/moderation', label: 'Moderation', icon: ShieldAlert, screen: '56' },
  { to: '/admin/finance', label: 'Financial Ops', icon: CreditCard, screen: '57' },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: FileSearch, screen: '58' },
  { to: '/admin/settings', label: 'Platform Settings', icon: Settings, screen: '58B' },
];

interface AdminShellProps {
  title: string;
  subtitle: string;
  screenNumber: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function AdminShell({ title, subtitle, screenNumber, actions, children }: AdminShellProps) {
  const { pathname } = useLocation();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 border-b-2 border-navy-900 pb-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">
              <ShieldCheck className="mr-1 h-3 w-3" /> WORKVERSE Admin Console
            </Badge>
            <Badge variant="outline">IST · Asia/Kolkata</Badge>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>
        </div>
        {actions && <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:justify-end">{actions}</div>}
      </div>

      {/* Horizontal Admin Sub-Navigation */}
      <nav
        aria-label="Admin sections"
        className="mb-6 flex flex-wrap gap-2 pb-1"
      >
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.to ||
            (item.to === '/admin/dashboard' && pathname === '/admin');
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`relative inline-flex shrink-0 items-center gap-2 overflow-hidden rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-colors ${
                active
                  ? 'border-navy-900 text-white'
                  : 'border-navy-900 bg-cream-50 text-navy-900 hover:bg-sticky-300'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-navy-900 shadow-[3px_3px_0_#1D4ED8]"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}
