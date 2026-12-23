import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { WinterFooterAccent, FestiveTreeIcon, FestiveGiftIcon } from '@/components/WinterTheme';

const FOOTER_COLUMNS = [
  {
    heading: 'WORKVERSE',
    links: [
      { label: 'About', to: '/about' },
      { label: 'How It Works', to: '/how-it-works' },
      { label: 'Pricing', to: '/pricing' },
    ],
  },
  {
    heading: 'Opportunities',
    links: [
      { label: 'Discover Talent', to: '/talent' },
      { label: 'Candidate Registration', to: '/register?intent=candidate' },
    ],
  },
  {
    heading: 'DeskShare',
    links: [
      { label: 'Find Workspaces', to: '/workspaces' },
      { label: 'Become a Provider', to: '/register?intent=provider' },
    ],
  },
  {
    heading: 'Businesses',
    links: [
      { label: 'Employer Registration', to: '/register?intent=company' },
      { label: 'Provider Registration', to: '/register?intent=provider' },
    ],
  },
  {
    heading: 'Support',
    links: [
      { label: 'Help Centre', to: '/help' },
      { label: 'Contact', to: '/contact' },
      { label: 'FAQs', to: '/how-it-works#faqs' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms', to: '/terms' },
      { label: 'Cancellation & Refund Policy', to: '/cancellation-policy' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative border-t-2 border-ink bg-ink text-cream-100">
      <WinterFooterAccent />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xs shrink-0 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-cream-50 bg-sticky text-ink shadow-[2px_2px_0_#FFFDF8]">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                WORK<span className="text-sticky">VERSE</span>
              </span>
            </Link>
            <p className="text-sm font-semibold leading-relaxed text-cream-100">
              Your Work. Your Space. Your Next Opportunity.
            </p>
            <p className="text-xs leading-relaxed text-slate-300">
              One account connecting Reverse Recruitment and DeskShare across Mumbai, Navi Mumbai,
              and Pune. Emerging platform — demo payment &amp; verification flows are clearly
              labelled.
            </p>
            <div className="flex items-end gap-2 pt-1">
              <FestiveTreeIcon className="h-11 w-11" />
              <FestiveGiftIcon className="h-7 w-7" />
              <span className="pb-1 text-[11px] font-bold text-[#FFD43B]">
                Season&apos;s Greetings from WORKVERSE
              </span>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-sticky">
                  {col.heading}
                </h4>
                <ul className="mt-3 space-y-2 text-xs text-slate-300">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="transition-colors hover:text-white hover:underline hover:underline-offset-4"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} WORKVERSE. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              Phase 1: Mumbai · Navi Mumbai · Pune
            </span>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/cancellation-policy" className="hover:text-white">Cancellation Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
