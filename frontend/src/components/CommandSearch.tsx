import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Building2, Calendar, Search, X } from 'lucide-react';
import { apiRequest } from '@/services/api';

interface SearchResults {
  workspaces: { id: string; name: string; city: string }[];
  candidates: { id: string; headline: string; user: { fullName: string } }[];
  events: { id: string; title: string; city: string }[];
}

export function CommandSearch() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || q.trim().length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(() => {
      setLoading(true);
      apiRequest<SearchResults>(`/ecosystem/search?q=${encodeURIComponent(q.trim())}`)
        .then((res) => setResults(res))
        .catch(() => setResults(null))
        .finally(() => setLoading(false));
    }, 220);
    return () => clearTimeout(t);
  }, [q, open]);

  const go = (path: string) => {
    setOpen(false);
    setQ('');
    navigate(path);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden items-center gap-2 rounded-xl border-2 border-ink bg-white px-3 py-1.5 text-xs font-bold text-slate-500 shadow-brutal-sm hover:bg-cream-100 md:inline-flex"
        aria-label="Open global search"
      >
        <Search className="h-3.5 w-3.5 text-ink" />
        <span>Search...</span>
        <kbd className="rounded border border-ink/25 bg-cream-50 px-1.5 py-0.5 text-[10px] font-extrabold text-ink">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-ink/50 px-4 pt-20 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border-2 border-ink bg-cream-50 shadow-brutal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b-2 border-ink bg-white px-4 py-3">
              <Search className="h-4 w-4 text-cobalt" />
              <input
                autoFocus
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search workspaces, candidates, events..."
                className="flex-1 bg-transparent text-sm font-semibold text-ink placeholder:text-slate-400 focus:outline-none"
              />
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-3 text-xs space-y-2">
              {loading && <p className="py-4 text-center text-slate-500">Searching...</p>}

              {!loading && q.trim().length < 2 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Quick Jumps
                  </p>
                  {[
                    { label: 'DeskShare Search', path: '/deskshare/search', icon: Building2 },
                    { label: 'Recruiter Talent Discovery', path: '/recruiter/discover', icon: Briefcase },
                    { label: 'Interview-to-Workspace Sync', path: '/ecosystem/interview-spaces', icon: Calendar },
                  ].map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => go(item.path)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-bold text-ink hover:bg-sticky/60"
                    >
                      <item.icon className="h-4 w-4 text-cobalt" /> {item.label}
                    </button>
                  ))}
                </div>
              )}

              {!loading && results && (
                <>
                  {results.workspaces.length === 0 &&
                  results.candidates.length === 0 &&
                  results.events.length === 0 ? (
                    <p className="py-6 text-center text-slate-500">No matches found for &ldquo;{q}&rdquo;.</p>
                  ) : (
                    <>
                      {results.workspaces.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => go(`/deskshare/workspaces/${w.id}`)}
                          className="flex w-full items-center justify-between rounded-xl border border-ink/20 bg-white px-3 py-2 text-left hover:bg-sticky/40"
                        >
                          <span className="font-bold text-ink">
                            <span className="text-cobalt">DeskShare:</span> {w.name}
                          </span>
                          <span className="text-slate-500">{w.city}</span>
                        </button>
                      ))}
                      {results.candidates.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => go(`/recruiter/candidates/${c.id}`)}
                          className="flex w-full items-center justify-between rounded-xl border border-ink/20 bg-white px-3 py-2 text-left hover:bg-sticky/40"
                        >
                          <span className="font-bold text-ink">
                            <span>Talent:</span> {c.user.fullName}
                          </span>
                          <span className="truncate max-w-[200px] text-slate-500">{c.headline}</span>
                        </button>
                      ))}
                      {results.events.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => go('/events')}
                          className="flex w-full items-center justify-between rounded-xl border border-ink/20 bg-white px-3 py-2 text-left hover:bg-sticky/40"
                        >
                          <span className="font-bold text-ink">
                            <span className="text-emerald-700">Event:</span> {ev.title}
                          </span>
                          <span className="text-slate-500">{ev.city}</span>
                        </button>
                      ))}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
