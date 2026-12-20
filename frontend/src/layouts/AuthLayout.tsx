import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-cream-50">
      <header className="border-b-2 border-ink bg-cream-50/95 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-ink shadow-brutal-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-ink">
              WORK<span className="text-cobalt">VERSE</span>
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-white px-3 py-1.5 text-xs font-extrabold text-ink shadow-brutal-sm hover:bg-cream-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t-2 border-ink/15 py-4 text-center text-xs font-semibold text-slate-500">
        One account for Reverse Recruitment &amp; DeskShare · Mumbai, Navi Mumbai &amp; Pune
      </footer>
    </div>
  );
}
