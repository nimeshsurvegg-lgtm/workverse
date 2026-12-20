import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Bell,
  ChevronDown,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Home,
  Calendar,
  Compass,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/services/api';
import { NotificationItem } from '@/types';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const discoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (discoverRef.current && !discoverRef.current.contains(e.target as Node)) {
        setDiscoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    apiRequest<{ notifications: NotificationItem[] }>('/dashboard/notifications')
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    await apiRequest('/dashboard/notifications/read-all', { method: 'PATCH' }).catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap text-sm font-bold transition-colors ${
      isActive ? 'text-cobalt underline decoration-2 underline-offset-4' : 'text-ink hover:text-cobalt'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-cream-50/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-ink shadow-brutal-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-ink">
              WORK<span className="text-cobalt">VERSE</span>
            </span>
          </Link>

          {/* Centre: Core Public Navigation */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/how-it-works" className={navLinkClass}>
              How It Works
            </NavLink>
            <NavLink to="/pricing" className={navLinkClass}>
              Pricing
            </NavLink>
            {user && (
              <NavLink to="/dashboard" className={navLinkClass}>
                <span className="inline-flex items-center gap-1">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </span>
              </NavLink>
            )}
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </span>
              </NavLink>
            )}
          </nav>

          {/* Right: Discover Dropdown + Auth Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <div className="relative" ref={discoverRef}>
              <button
                type="button"
                onClick={() => setDiscoverOpen((v) => !v)}
                aria-expanded={discoverOpen}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-ink bg-white px-3 py-1.5 text-xs font-extrabold text-ink shadow-brutal-sm hover:bg-cream-100"
              >
                <Compass className="h-3.5 w-3.5 text-cobalt" />
                Discover
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${discoverOpen ? 'rotate-180' : ''}`} />
              </button>
              {discoverOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border-2 border-ink bg-cream-50 p-2 shadow-brutal">
                  {[
                    { to: '/talent', label: 'Discover Talent', sub: 'Reverse recruitment', icon: Briefcase, color: 'text-ink' },
                    { to: user ? '/dashboard' : '/register?role=CANDIDATE', label: 'Find Opportunities', sub: 'Build profile & get invited', icon: Sparkles, color: 'text-cobalt' },
                    { to: '/workspaces', label: 'Find a Workspace', sub: 'DeskShare desks & rooms', icon: Building2, color: 'text-cobalt' },
                    { to: '/ecosystem', label: 'Explore Events', sub: 'Hiring drives & meetups', icon: Calendar, color: 'text-emerald-700' },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setDiscoverOpen(false)}
                      className="flex items-start gap-2.5 rounded-xl p-2.5 transition-colors hover:bg-sticky/50"
                    >
                      <item.icon className={`mt-0.5 h-4 w-4 shrink-0 ${item.color}`} />
                      <div>
                        <p className="text-xs font-extrabold text-ink">{item.label}</p>
                        <p className="text-[11px] text-slate-600">{item.sub}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {user ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    className="relative rounded-xl border-2 border-ink bg-white p-2 text-ink shadow-brutal-sm hover:bg-cream-100"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-ink bg-sticky text-[10px] font-extrabold text-ink">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border-2 border-ink bg-cream-50 p-3 shadow-brutal">
                      <div className="mb-2 flex items-center justify-between px-1">
                        <Link
                          to="/notifications"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-extrabold uppercase tracking-wider text-ink hover:text-cobalt"
                        >
                          Notifications →
                        </Link>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllRead}
                            className="text-xs font-bold text-cobalt hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 space-y-2 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="py-6 text-center text-xs text-slate-500">No notifications yet.</p>
                        ) : (
                          notifications.slice(0, 6).map((n) => (
                            <div
                              key={n.id}
                              className={`rounded-xl border border-ink/20 p-2.5 text-xs ${
                                n.isRead ? 'bg-white text-slate-600' : 'bg-sticky/40 text-ink'
                              }`}
                            >
                              <p className="font-bold">{n.title}</p>
                              <p className="mt-0.5 text-slate-600">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 rounded-full border-2 border-ink bg-white px-2.5 py-1 text-xs font-bold text-ink shadow-brutal-sm hover:bg-cream-100"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-ink bg-mint text-[11px] font-extrabold text-ink">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[100px] truncate lg:inline">{user.fullName}</span>
                </Link>

                <Link
                  to="/settings"
                  className="hidden rounded-xl border-2 border-ink bg-white px-2.5 py-1.5 text-xs font-bold text-ink shadow-brutal-sm hover:bg-cream-100 lg:inline-flex"
                >
                  Settings
                </Link>

                <Button variant="outline" size="icon" onClick={handleLogout} title="Sign out">
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">Login</Button>
                </Link>
                <Link to="/register">
                  <Button variant="sticky" size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            className="rounded-xl border-2 border-ink bg-white p-1.5 text-ink shadow-brutal-sm md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t-2 border-ink bg-cream-50 px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3 font-bold">
              <Link to="/" onClick={() => setMobileOpen(false)} className="text-sm text-ink">Home</Link>
              <Link to="/about" onClick={() => setMobileOpen(false)} className="text-sm text-ink">About WORKVERSE</Link>
              <Link to="/how-it-works" onClick={() => setMobileOpen(false)} className="text-sm text-ink">How It Works</Link>
              <Link to="/pricing" onClick={() => setMobileOpen(false)} className="text-sm text-ink">Pricing</Link>
              <div className="border-t border-ink/15 pt-2 flex flex-col space-y-2 text-xs text-navy-700">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Discover</p>
                <Link to="/talent" onClick={() => setMobileOpen(false)}>Discover Talent</Link>
                <Link to={user ? '/dashboard' : '/register?role=CANDIDATE'} onClick={() => setMobileOpen(false)}>Find Opportunities</Link>
                <Link to="/workspaces" onClick={() => setMobileOpen(false)}>Find a Workspace</Link>
                <Link to="/ecosystem" onClick={() => setMobileOpen(false)}>Explore Events</Link>
              </div>
              {user ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="text-sm text-cobalt">Dashboard</Link>
                  <Button variant="outline" onClick={handleLogout} className="w-full justify-start">
                    Sign Out
                  </Button>
                </>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">Login</Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="sticky" className="w-full">Get Started</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t-2 border-ink bg-cream-50 py-2 md:hidden">
        <NavLink to="/" end className={({ isActive }) => `flex flex-col items-center gap-0.5 text-[11px] font-bold ${isActive ? 'text-cobalt' : 'text-ink'}`}>
          <Home className="h-4 w-4" /> Home
        </NavLink>
        <NavLink to="/how-it-works" className={({ isActive }) => `flex flex-col items-center gap-0.5 text-[11px] font-bold ${isActive ? 'text-cobalt' : 'text-ink'}`}>
          <Sparkles className="h-4 w-4" /> How It Works
        </NavLink>
        <NavLink to="/workspaces" className={({ isActive }) => `flex flex-col items-center gap-0.5 text-[11px] font-bold ${isActive ? 'text-cobalt' : 'text-ink'}`}>
          <Building2 className="h-4 w-4" /> DeskShare
        </NavLink>
        <NavLink to="/pricing" className={({ isActive }) => `flex flex-col items-center gap-0.5 text-[11px] font-bold ${isActive ? 'text-cobalt' : 'text-ink'}`}>
          <Briefcase className="h-4 w-4" /> Pricing
        </NavLink>
      </nav>
    </>
  );
}
