import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { PageTransition } from '@/components/MotionPrimitives';
import { apiRequest } from '@/services/api';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  QrCode,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { CommandSearch } from '@/components/CommandSearch';
import { ContextSwitcher } from '@/components/ContextSwitcher';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeCaps, setActiveCaps] = useState<{ candidate: boolean; deskshare: boolean }>({
    candidate: true,
    deskshare: true,
  });

  useEffect(() => {
    if (!user || user.role !== 'CANDIDATE') return;
    apiRequest<{ capabilities: Array<{ key: string; status: string }> }>('/auth/capabilities')
      .then((res) => {
        const map = new Map((res.capabilities || []).map((c) => [c.key, c.status]));
        const candStatus = map.get('CANDIDATE');
        const dsStatus = map.get('WORKSPACE_CUSTOMER');
        setActiveCaps({
          candidate: candStatus !== 'SUSPENDED',
          deskshare: dsStatus !== 'SUSPENDED',
        });
      })
      .catch(() => {});
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isAdmin = user?.role === 'ADMIN';
  const isCandidate = user?.role === 'CANDIDATE';
  const isCompany = user?.role === 'COMPANY';
  const isProvider = user?.role === 'PROVIDER';

  const mainNav = isCandidate
    ? [
        ...(activeCaps.candidate
          ? [
              { to: '/candidate/dashboard', label: 'Overview', icon: LayoutDashboard },
              { to: '/candidate/profile', label: 'My Profile', icon: Briefcase },
              { to: '/candidate/preferences', label: 'Career Preferences', icon: ShieldCheck },
              { to: '/candidate/resume', label: 'Resume & Portfolio', icon: FileText },
              { to: '/candidate/invitations', label: 'Invitations', icon: Calendar },
              { to: '/candidate/activity', label: 'Career Activity', icon: BarChart3 },
              { to: '/candidate/messages', label: 'Messages & Discover', icon: MessageSquare },
            ]
          : []),
        ...(activeCaps.deskshare
          ? [
              { to: '/deskshare', label: 'DeskShare Marketplace', icon: Building2 },
              { to: '/deskshare/my-bookings', label: 'My Bookings & Passes', icon: QrCode },
            ]
          : []),
      ]
    : [];

  const businessNav = isAdmin
    ? [
        { to: '/admin/dashboard', label: 'Admin Overview', icon: ShieldCheck },
        { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
        { to: '/admin/users', label: 'User Management', icon: Users },
        { to: '/admin/organizations', label: 'Company Verification', icon: Building2 },
        { to: '/admin/moderation', label: 'Marketplace Moderation', icon: FileText },
        { to: '/admin/finance', label: 'Finance & Bookings', icon: Wallet },
        { to: '/admin/audit-logs', label: 'Audit Logs', icon: Layers },
        { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
      ]
    : isCompany
      ? [
          { to: '/company/dashboard', label: 'Company Overview', icon: Building2 },
          { to: '/company/profile', label: 'Company Profile', icon: FileText },
          { to: '/company/team', label: 'Team & Permissions', icon: Users },
          { to: '/company/spaces', label: 'Office & Unused Space', icon: Wallet },
          { to: '/company/analytics', label: 'Business Analytics', icon: BarChart3 },
          { to: '/recruiter/dashboard', label: 'Recruiter Overview', icon: LayoutDashboard },
          { to: '/recruiter/talent', label: 'Talent Discovery', icon: Users },
          { to: '/recruiter/shortlists', label: 'Shortlists', icon: FileText },
          { to: '/recruiter/interviews', label: 'Interviews', icon: Calendar },
          { to: '/recruiter/pipeline', label: 'Hiring Pipeline', icon: Layers },
          { to: '/recruiter/analytics', label: 'Recruitment Analytics', icon: BarChart3 },
          { to: '/recruiter/messages', label: 'Recruiter Messages', icon: MessageSquare },
          { to: '/recruiter/team-settings', label: 'Team & Settings', icon: Settings },
        ]
      : isProvider
        ? [
            { to: '/provider/dashboard', label: 'Provider Overview', icon: LayoutDashboard },
            { to: '/provider/listings', label: 'Workspace Listings', icon: Building2 },
            { to: '/provider/listings/new', label: 'Add Workspace', icon: Sparkles },
            { to: '/provider/inventory', label: 'Inventory & Floor Maps', icon: Layers },
            { to: '/provider/pricing-availability', label: 'Availability & Pricing', icon: Calendar },
            { to: '/provider/bookings', label: 'Bookings', icon: FileText },
            { to: '/provider/check-in', label: 'Check-In & Access', icon: QrCode },
            { to: '/provider/operations', label: 'Ops, Visitors & Parking', icon: ShieldCheck },
            { to: '/provider/analytics', label: 'Analytics & Reviews', icon: BarChart3 },
          ]
        : [];

  const businessSectionTitle = isAdmin
    ? 'Platform Governance'
    : isCompany
      ? 'Company & Recruitment'
      : isProvider
        ? 'Workspace Provider'
        : 'Business & Ops';

  const systemNav = [
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/settings/account', label: 'Account Settings', icon: Settings },
    { to: '/settings/privacy-security', label: 'Privacy & Security', icon: ShieldCheck },
    { to: '/support', label: 'Help & Disputes', icon: MessageSquare },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
      isActive
        ? 'border-ink bg-sticky text-ink shadow-brutal-sm'
        : 'border-transparent text-ink hover:border-ink/20 hover:bg-cream-100'
    }`;

  const renderNavSection = (title: string, items: typeof mainNav, onClick?: () => void) => (
    <div className="space-y-1">
      <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
        {title}
      </p>
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} onClick={onClick} className={linkClass}>
          <item.icon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{item.label}</span>
        </NavLink>
      ))}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r-2 border-ink bg-white p-4 lg:flex">
        <Link to="/" className="flex items-center gap-2.5 border-b-2 border-dashed border-ink/20 px-2 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-ink shadow-brutal-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-lg font-extrabold leading-none tracking-tight text-ink">
              WORK<span className="text-cobalt">VERSE</span>
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Unified Platform
            </p>
          </div>
        </Link>

        <nav className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1" aria-label="Dashboard navigation">
          {mainNav.length > 0 && renderNavSection('Candidate & DeskShare', mainNav)}
          {businessNav.length > 0 && renderNavSection(businessSectionTitle, businessNav)}
          {renderNavSection('Account & Support', systemNav)}
        </nav>

        <div className="mt-4 space-y-2.5 border-t-2 border-dashed border-ink/20 pt-3">
          {user && (
            <div className="flex items-center gap-2.5 rounded-xl border-2 border-ink bg-cream-50 p-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-mint text-xs font-extrabold text-ink">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-ink">{user.fullName}</p>
                <p className="truncate text-[10px] font-semibold text-slate-500">{user.email}</p>
              </div>
            </div>
          )}
          <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 min-w-0 items-center justify-between gap-2 border-b-2 border-ink bg-cream-50/95 px-3 backdrop-blur-md sm:gap-3 sm:px-4 lg:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="shrink-0 rounded-xl border-2 border-ink bg-white p-1.5 text-ink lg:hidden"
              aria-label="Toggle dashboard menu"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="min-w-0 flex-1">
              <CommandSearch />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ContextSwitcher />
            <Link
              to="/notifications"
              className="shrink-0 rounded-xl border-2 border-ink bg-white p-1.5 text-ink shadow-brutal-sm hover:bg-cream-100"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
          </div>
        </header>

        {drawerOpen && (
          <div className="fixed inset-x-0 top-14 z-40 max-h-[calc(100vh-3.5rem)] overflow-y-auto border-b-2 border-ink bg-white p-4 space-y-4 shadow-brutal lg:hidden">
            {mainNav.length > 0 && renderNavSection('Candidate & DeskShare', mainNav, () => setDrawerOpen(false))}
            {businessNav.length > 0 && renderNavSection(businessSectionTitle, businessNav, () => setDrawerOpen(false))}
            {renderNavSection('Account & Support', systemNav, () => setDrawerOpen(false))}
          </div>
        )}

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border-2 focus:border-ink focus:bg-sticky focus:px-4 focus:py-2 focus:text-xs focus:font-extrabold focus:text-ink"
        >
          Skip to main content
        </a>
        <main id="main-content" className="min-w-0 flex-1 overflow-x-clip pb-6">
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
