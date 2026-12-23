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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <div className="flex flex-col gap-6 sm:gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
          <div className="max-w-xs shrink-0 space-y-2.5 sm:space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 sm:gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-cream-50 bg-sticky text-ink shadow-[2px_2px_0_#FFFDF8] sm:h-9 sm:w-9">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
                WORK<span className="text-sticky">VERSE</span>
              </span>
            </Link>
            <p className="text-xs font-semibold leading-relaxed text-cream-100 sm:text-sm">
              Your Work. Your Space. Your Next Opportunity.
            </p>
            <p className="hidden text-xs leading-relaxed text-slate-300 sm:block">
              One account connecting Reverse Recruitment and DeskShare across Mumbai, Navi Mumbai,
              and Pune. Emerging platform — demo payment &amp; verification flows are clearly
              labelled.
            </p>
            <div className="flex items-end gap-2 pt-0.5 sm:pt-1">
              <FestiveTreeIcon className="h-8 w-8 sm:h-11 sm:w-11" />
              <FestiveGiftIcon className="h-5 w-5 sm:h-7 sm:w-7" />
              <span className="pb-0.5 text-[10px] font-bold text-[#FFD43B] sm:pb-1 sm:text-[11px]">
                Season&apos;s Greetings from WORKVERSE
              </span>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 sm:gap-8 lg:grid-cols-6">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h4 className="font-display text-[11px] font-extrabold uppercase tracking-wider text-sticky sm:text-xs">
                  {col.heading}
                </h4>
                <ul className="mt-2 space-y-1.5 text-[11px] text-slate-300 sm:mt-3 sm:space-y-2 sm:text-xs">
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

        <div className="mt-7 flex flex-col items-start justify-between gap-2.5 border-t border-slate-800 pt-4 text-[11px] text-slate-400 sm:mt-12 sm:flex-row sm:items-center sm:gap-4 sm:pt-6 sm:text-xs">
          <p>© {new Date().getFullYear()} WORKVERSE. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300 sm:px-2.5 sm:text-[11px]">
              Mumbai · Navi Mumbai · Pune
            </span>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/cancellation-policy" className="hover:text-white">Cancellation</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
