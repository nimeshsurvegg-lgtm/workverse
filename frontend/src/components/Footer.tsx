import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t-2 border-ink bg-ink text-cream-100">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-cream-50 bg-sticky text-ink">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">WORKVERSE</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              Your Work. Your Space. Your Next Opportunity. One unified ecosystem connecting Reverse
              Recruitment and DeskShare across Mumbai, Navi Mumbai and Pune.
            </p>
          </div>
          <div>
            <h4 className="font-display text-sm font-bold text-sticky">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link to="/talent" className="hover:text-white">Reverse Recruitment</Link></li>
              <li><Link to="/workspaces" className="hover:text-white">DeskShare Spaces</Link></li>
              <li><Link to="/ecosystem" className="hover:text-white">Ecosystem &amp; Events</Link></li>
              <li><Link to="/about" className="hover:text-white">About WORKVERSE</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-sm font-bold text-sticky">Account &amp; Support</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
              <li><Link to="/onboarding" className="hover:text-white">Onboarding</Link></li>
              <li><Link to="/help" className="hover:text-white">Help Centre</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} WORKVERSE. All rights reserved.</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/cancellation-policy" className="hover:text-white">Cancellation Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
