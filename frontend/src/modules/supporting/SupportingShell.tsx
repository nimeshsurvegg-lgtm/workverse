import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

interface SupportingShellProps {
  screen: string;
  moduleLabel: string;
  backTo: string;
  backLabel: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function SupportingShell({
  screen,
  moduleLabel,
  backTo,
  backLabel,
  title,
  subtitle,
  actions,
  children,
}: SupportingShellProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-cobalt-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {backLabel}
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{moduleLabel}</Badge>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 border-b-2 border-navy-900 pb-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            {title}
          </h1>
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>}
        </div>
        {actions && <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:justify-end">{actions}</div>}
      </div>

      {children}
    </div>
  );
}
