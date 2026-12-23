import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, HelpCircle, ShieldCheck, UserCog } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

const SETTINGS_NAV = [
  { to: '/settings/account', label: 'Account Settings', icon: UserCog, screen: '59' },
  { to: '/settings/privacy-security', label: 'Privacy & Security', icon: ShieldCheck, screen: '60' },
  { to: '/notifications', label: 'Notifications', icon: Bell, screen: '61' },
  { to: '/support', label: 'Help & Support', icon: HelpCircle, screen: '62' },
];

interface SettingsShellProps {
  screenNumber: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function SettingsShell({ screenNumber, title, subtitle, actions, children }: SettingsShellProps) {
  const { pathname } = useLocation();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b-2 border-navy-900 pb-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">WORKVERSE Settings &amp; Support</Badge>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>
        </div>
        {actions && <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:justify-end">{actions}</div>}
      </div>

      <nav aria-label="Settings sections" className="mb-6 flex flex-wrap gap-2 pb-1">
        {SETTINGS_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.to ||
            (item.to === '/settings/account' && pathname === '/settings') ||
            (item.to === '/settings/privacy-security' &&
              (pathname === '/settings/security' || pathname === '/onboarding/security'));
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
                  layoutId="settings-nav-active-pill"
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
