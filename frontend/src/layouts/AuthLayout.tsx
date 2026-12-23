import { Link, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Briefcase, Building2, CheckCircle2, Lock, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { EASE_OUT } from '@/components/MotionPrimitives';

export function AuthLayout() {
  const location = useLocation();
  const isVerify = location.pathname.startsWith('/verify');
  const isRegister = location.pathname.startsWith('/register');

  return (
    <div className="flex min-h-screen flex-col bg-cream-100">
      <header className="border-b-2 border-ink bg-cream-50/95 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-ink shadow-brutal-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-ink">
              WORK<span className="text-cobalt">VERSE</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/help"
              className="hidden rounded-xl border-2 border-ink/30 bg-white px-3 py-1.5 text-xs font-bold text-ink hover:bg-cream-100 sm:inline-flex"
            >
              Help
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-white px-3 py-1.5 text-xs font-extrabold text-ink shadow-brutal-sm hover:bg-cream-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to site
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full items-stretch gap-8 lg:grid-cols-12">
          {/* Left / Main Form Column */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right / Branded Ecosystem Visual Panel */}
          <aside className="hidden flex-col justify-between overflow-hidden rounded-3xl border-2 border-ink bg-ink p-7 text-cream-50 shadow-brutal lg:col-span-5 lg:flex">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sticky/60 bg-sticky px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-ink">
                <ShieldCheck className="h-3.5 w-3.5" />
                {isVerify ? 'Dual-Channel Verification' : isRegister ? 'One Unified Identity' : 'Secure Access'}
              </span>
              <h2 className="font-display text-2xl font-extrabold leading-tight text-white">
                {isVerify
                  ? 'Confirm your contact details to protect your account.'
                  : 'One account. Two marketplaces. Strict privacy.'}
              </h2>
              <p className="text-xs leading-relaxed text-slate-300">
                Your Work. Your Space. Your Next Opportunity. Move between Reverse Recruitment and
                DeskShare across Mumbai, Navi Mumbai, and Pune without creating duplicate logins.
              </p>
            </div>

            {/* Editorial Visual + Floating Cards */}
            <div className="my-6 space-y-3">
              <div className="overflow-hidden rounded-2xl border-2 border-cream-50/20">
                <img
                  src={isRegister ? '/images/recruitment-hero.jpg' : '/images/deskshare-hero.jpg'}
                  alt="WORKVERSE workspace and opportunity ecosystem"
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="rounded-xl border border-slate-700 bg-slate-900/90 p-3">
                  <Briefcase className="h-4 w-4 text-sticky" />
                  <p className="mt-1.5 font-extrabold text-white">Reverse Recruitment</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">Direct invites &amp; privacy</p>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-900/90 p-3">
                  <Building2 className="h-4 w-4 text-mint" />
                  <p className="mt-1.5 font-extrabold text-white">DeskShare</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">Floor maps &amp; QR passes</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-4 text-[11px] font-semibold text-slate-300">
              <p className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-mint" /> HttpOnly session cookies &amp; revocation
              </p>
              <p className="flex items-center gap-2">
                <QrCode className="h-3.5 w-3.5 text-sticky" /> Server-enforced roles &amp; permissions
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Never grants admin or host access automatically
              </p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t-2 border-ink/15 bg-cream-50 py-4 text-center text-xs font-semibold text-slate-500">
        One account for Reverse Recruitment &amp; DeskShare · Mumbai, Navi Mumbai &amp; Pune
      </footer>
    </div>
  );
}
