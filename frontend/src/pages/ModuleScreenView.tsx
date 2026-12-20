import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface ModuleScreenProps {
  screenNumber: string;
  moduleName: string;
  title: string;
  purpose: string;
  status: 'LIVE' | 'CONNECTED_VIA_HUB' | 'PLANNED_BACKEND';
  capabilities: string[];
  primaryAction?: { label: string; to: string };
  secondaryAction?: { label: string; to: string };
  note?: string;
}

export function ModuleScreenView({
  screenNumber,
  moduleName,
  title,
  purpose,
  status,
  capabilities,
  primaryAction,
  secondaryAction,
  note,
}: ModuleScreenProps) {
  const statusMeta = {
    LIVE: { label: 'Live & DB-Backed', icon: CheckCircle2, cls: 'bg-mint text-ink' },
    CONNECTED_VIA_HUB: { label: 'Active via Shared Workspace', icon: ShieldCheck, cls: 'bg-sticky text-ink' },
    PLANNED_BACKEND: { label: 'UI Scaffold · Backend Migration Pending', icon: Clock, cls: 'bg-slate-200 text-ink' },
  }[status];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="cobalt">Screen {screenNumber}</Badge>
        <Badge variant="outline">{moduleName}</Badge>
        <span className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-0.5 text-[11px] font-extrabold ${statusMeta.cls}`}>
          <statusMeta.icon className="h-3.5 w-3.5" />
          {statusMeta.label}
        </span>
      </div>

      <div>
        <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-700 sm:text-base">{purpose}</p>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="font-display text-lg font-extrabold text-ink">Specified Capabilities</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {capabilities.map((cap) => (
            <div key={cap} className="flex items-start gap-2 rounded-xl border border-ink/20 bg-cream-50 p-3 text-xs font-semibold text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cobalt" />
              <span>{cap}</span>
            </div>
          ))}
        </div>

        {note && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
            {note}
          </p>
        )}

        {(primaryAction || secondaryAction) && (
          <div className="flex flex-wrap gap-3 pt-2">
            {primaryAction && (
              <Link to={primaryAction.to}>
                <Button variant="sticky">
                  {primaryAction.label} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
            {secondaryAction && (
              <Link to={secondaryAction.to}>
                <Button variant="outline">{secondaryAction.label}</Button>
              </Link>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
