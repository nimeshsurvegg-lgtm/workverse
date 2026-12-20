import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { NotificationItem } from '@/types';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState('ALL');

  const load = () => {
    apiRequest<{ notifications: NotificationItem[] }>('/dashboard/notifications')
      .then((r) => setNotifications(r.notifications))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered =
    filter === 'ALL' ? notifications : notifications.filter((n) => n.type === filter);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge>Unified Notification Centre</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">Notifications</h1>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await apiRequest('/dashboard/notifications/read-all', { method: 'PATCH' });
            load();
          }}
        >
          <CheckCheck className="h-4 w-4" /> Mark All Read
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'INVITATION', 'BOOKING', 'VERIFICATION', 'SYSTEM'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`rounded-full border-2 border-ink px-3 py-1 text-xs font-bold ${
              filter === cat ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card className="p-10 text-center text-sm font-medium text-slate-500">
            No notifications in this category.
          </Card>
        ) : (
          filtered.map((n) => (
            <Card
              key={n.id}
              className={`flex items-start justify-between gap-4 p-4 ${
                n.isRead ? 'bg-white' : 'bg-sticky/35'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white">
                  <Bell className="h-4 w-4 text-ink" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-sm font-extrabold text-ink">{n.title}</p>
                    <Badge variant="outline">{n.type}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-navy-700">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              {n.link && (
                <Link to={n.link} className="shrink-0 text-xs font-extrabold text-cobalt hover:underline">
                  Open →
                </Link>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
