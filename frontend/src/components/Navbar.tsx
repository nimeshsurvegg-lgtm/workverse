import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Bell,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Home,
  Search,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/services/api';
import { NotificationItem } from '@/types';
import { FairyLightsBar, SnowToggleButton } from '@/components/WinterTheme';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<{
    workspaces: { id: string; name: string; city: string }[];
    candidates: { id: string; headline: string; user: { fullName: string } }[];
    events: { id: string; title: string; city: string }[];
  } | null>(null);

  useEffect(() => {
    const q = searchQ.trim();
    if (q.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<NonNullable<typeof searchResults>>(`/ecosystem/search?q=${encodeURIComponent(q)}`)
        .then((r) => setSearchResults(r))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQ]);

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
    `whitespace-nowrap text-[13px] xl:text-sm font-bold transition-colors ${
      isActive ? 'text-cobalt underline decoration-2 underline-offset-4' : 'text-ink hover:text-cobalt'
    }`;

  const isRecruitment = location.pathname.startsWith('/talent');
  const isDeskShare = location.pathname.startsWith('/workspaces');

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-cream-50/95 backdrop-blur-md">
        <FairyLightsBar />
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-4">
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-ink shadow-brutal-sm sm:h-9 sm:w-9">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl">
                WORK<span className="text-cobalt">VERSE</span>
              </span>
            </Link>
          </div>

          <nav className="hidden items-center gap-2.5 lg:flex xl:gap-3.5">
            <NavLink to="/" end className={navLinkClass}>Home</NavLink>
            <NavLink to="/talent" className={navLinkClass}>{user ? 'Talent' : 'Reverse Recruitment'}</NavLink>
            <NavLink to="/workspaces" className={navLinkClass}>DeskShare</NavLink>
            <NavLink to="/about" className={navLinkClass}>About</NavLink>
            <NavLink to="/how-it-works" className={navLinkClass}>How It Works</NavLink>
            <NavLink to="/pricing" className={navLinkClass}>Pricing</NavLink>
            {user && user.role !== 'ADMIN' && (
              <NavLink to="/dashboard" className={navLinkClass}>
                <span className="inline-flex items-center gap-1">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </span>
              </NavLink>
            )}
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin/dashboard" className={navLinkClass}>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </span>
              </NavLink>
            )}
          </nav>

          {/* Unified Ecosystem Search */}
          <div className="relative hidden 2xl:block">
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-ink bg-white px-2.5 py-1 shadow-brutal-sm">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search..."
                className="w-28 bg-transparent text-xs font-medium text-ink placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            {searchResults && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border-2 border-ink bg-cream-50 p-3 shadow-brutal text-xs space-y-2">
                {searchResults.workspaces.length === 0 &&
                searchResults.candidates.length === 0 &&
                searchResults.events.length === 0 ? (
                  <p className="py-2 text-center text-slate-500">No matches found.</p>
                ) : (
                  <>
                    {searchResults.workspaces.map((w) => (
                      <Link
                        key={w.id}
                        to={`/workspaces/${w.id}`}
                        onClick={() => setSearchQ('')}
                        className="block rounded-lg border border-ink/20 bg-white p-2 hover:bg-sticky/30"
                      >
                        <span className="font-extrabold text-cobalt">DeskShare:</span> {w.name} ({w.city})
                      </Link>
                    ))}
                    {searchResults.candidates.map((c) => (
                      <Link
                        key={c.id}
                        to={`/talent/${c.id}`}
                        onClick={() => setSearchQ('')}
                        className="block rounded-lg border border-ink/20 bg-white p-2 hover:bg-sticky/30"
                      >
                        <span className="font-extrabold text-ink">Talent:</span> {c.user.fullName} — {c.headline}
                      </Link>
                    ))}
                    {searchResults.events.map((ev) => (
                      <Link
                        key={ev.id}
                        to="/ecosystem"
                        onClick={() => setSearchQ('')}
                        className="block rounded-lg border border-ink/20 bg-white p-2 hover:bg-sticky/30"
                      >
                        <span className="font-extrabold text-emerald-700">Event:</span> {ev.title} ({ev.city})
                      </Link>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            <SnowToggleButton />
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
                  <span className="max-w-[100px] truncate">{user.fullName}</span>
                  <span className="rounded-full border border-ink bg-sticky px-2 py-0.5 text-[10px] font-extrabold text-ink">
                    {user.role}
                  </span>
                </Link>

                <Link
                  to="/settings"
                  className="hidden rounded-xl border-2 border-ink bg-white px-2.5 py-1.5 text-xs font-bold text-ink shadow-brutal-sm hover:bg-cream-100 2xl:inline-flex"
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
                  <Button variant="outline" size="sm">Log In</Button>
                </Link>
                <Link to="/register">
                  <Button variant="sticky" size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <SnowToggleButton />
            <button
              type="button"
              className="rounded-xl border-2 border-ink bg-white p-1.5 text-ink shadow-brutal-sm active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t-2 border-ink bg-cream-50/98 px-4 py-4 shadow-brutal backdrop-blur-md lg:hidden">
            <div className="flex flex-col gap-1.5 font-bold">
              {[
                { to: '/', label: 'Home' },
                { to: '/talent', label: 'Reverse Recruitment' },
                { to: '/workspaces', label: 'DeskShare' },
                { to: '/about', label: 'About' },
                { to: '/how-it-works', label: 'How It Works' },
                { to: '/pricing', label: 'Pricing' },
                { to: '/help', label: 'Help Centre' },
              ].map((item) => {
                const isActive =
                  item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl border-2 px-3.5 py-2.5 text-sm transition-colors ${
                      isActive
                        ? 'border-ink bg-sticky text-ink shadow-brutal-sm'
                        : 'border-transparent text-ink hover:border-ink/20 hover:bg-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-2 border-t-2 border-dashed border-ink/15 pt-3">
                {user ? (
                  <div className="space-y-2">
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-xl border-2 border-ink bg-cobalt px-3.5 py-2.5 text-center text-sm font-extrabold text-white shadow-brutal-sm"
                    >
                      Open Dashboard ({user.role})
                    </Link>
                    <Button variant="outline" onClick={handleLogout} className="w-full justify-center">
                      <LogOut className="h-4 w-4" /> Sign Out
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full">Sign In</Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      <Button variant="sticky" className="w-full">Get Started</Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t-2 border-ink bg-cream-50/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-4px_14px_rgba(16,24,40,0.08)] backdrop-blur-md md:hidden">
        {[
          { to: '/', label: 'Home', icon: Home, end: true },
          { to: '/talent', label: 'Talent', icon: Briefcase, end: false },
          { to: '/workspaces', label: 'DeskShare', icon: Building2, end: false },
          { to: user ? '/dashboard' : '/login', label: user ? 'Dashboard' : 'Sign In', icon: LayoutDashboard, end: false },
        ].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-extrabold transition-colors ${
                isActive ? 'bg-sticky/70 text-ink border border-ink/20' : 'text-slate-600'
              }`
            }
          >
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
