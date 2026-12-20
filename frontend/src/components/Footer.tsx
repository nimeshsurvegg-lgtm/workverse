import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '@/services/api';

export function Footer() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setFeedback('');
    try {
      const res = await apiRequest<{ message: string }>('/v1/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email, consent }),
      });
      setStatus('success');
      setFeedback(res.message);
      setEmail('');
    } catch (err) {
      setStatus('error');
      setFeedback((err as Error).message || 'Could not subscribe right now.');
    }
  };

  return (
    <footer className="border-t-2 border-ink bg-ink text-cream-100">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-cream-50 bg-sticky text-ink">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">WORKVERSE</span>
            </Link>
            <p className="text-sm font-semibold text-sticky">
              Your Work. Your Space. Your Next Opportunity.
            </p>
            <p className="text-sm leading-relaxed text-slate-300">
              One interconnected ecosystem uniting Reverse Recruitment and DeskShare. Initially
              focused on <strong>Mumbai</strong>, <strong>Navi Mumbai</strong> and{' '}
              <strong>Pune</strong>.
            </p>

            {/* Launch updates newsletter (persisted in DB; no fake email sending claims) */}
            <form onSubmit={handleSubscribe} className="space-y-2 pt-2">
              <label htmlFor="footer-newsletter" className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Launch Updates (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sticky focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === 'loading' || !consent}
                  className="shrink-0 rounded-xl border-2 border-cream-50 bg-sticky px-3.5 py-2 text-xs font-extrabold text-ink transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
              <label className="flex items-start gap-2 text-[11px] text-slate-400">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-yellow-400"
                />
                I consent to storing my email for future WORKVERSE updates.
              </label>
              {status === 'success' && (
                <p className="flex items-center gap-1.5 text-[11px] text-mint">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {feedback}
                </p>
              )}
              {status === 'error' && (
                <p className="flex items-center gap-1.5 text-[11px] text-red-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {feedback}
                </p>
              )}
            </form>
          </div>

          <div className="md:col-span-2">
            <h4 className="font-display text-sm font-bold text-sticky">Product</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link to="/" className="hover:text-white">Homepage</Link></li>
              <li><Link to="/about" className="hover:text-white">About WORKVERSE</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/pricing" className="hover:text-white">Pricing</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-display text-sm font-bold text-sticky">Marketplaces</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link to="/talent" className="hover:text-white">Discover Talent (Recruitment)</Link></li>
              <li><Link to="/register?role=CANDIDATE" className="hover:text-white">Find Opportunities</Link></li>
              <li><Link to="/workspaces" className="hover:text-white">Find a Workspace (DeskShare)</Link></li>
              <li><Link to="/ecosystem" className="hover:text-white">Explore Events</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-display text-sm font-bold text-sticky">Company &amp; Support</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link to="/contact" className="hover:text-white">Contact &amp; Enquiries</Link></li>
              <li><Link to="/help" className="hover:text-white">Help Centre</Link></li>
              <li><Link to="/login" className="hover:text-white">Login</Link></li>
              <li><Link to="/register" className="hover:text-white">Get Started</Link></li>
              <li className="pt-2 text-xs text-slate-500">
                Contact email &amp; social links: [Placeholder — configure before launch]
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} WORKVERSE (Demo Project — placeholder legal entity).</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
            <Link to="/cancellation-policy" className="hover:text-white">Cancellation Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
