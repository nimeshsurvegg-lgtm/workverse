import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { NotificationItem } from '@/types';
import { SettingsShell } from '@/modules/settings/SettingsShell';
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

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const filtered =
    filter === 'ALL'
      ? notifications
      : filter === 'UNREAD'
      ? notifications.filter((n) => !n.isRead)
      : notifications.filter((n) => n.type === filter);

  const toggleRead = async (n: NotificationItem) => {
    await apiRequest(`/account/notifications/${n.id}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead: !n.isRead }),
    });
    load();
  };

  const removeItem = async (id: string) => {
    await apiRequest(`/account/notifications/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <SettingsShell
      screenNumber="61"
      title="Notifications"
      subtitle="Stay updated on your interviews, workspace bookings, professional connections, events and important account activity."
      actions={
        <Button
          size="sm"
          variant="outline"
          disabled={unreadCount === 0}
          onClick={async () => {
            await apiRequest('/dashboard/notifications/read-all', { method: 'PATCH' });
            load();
          }}
        >
          <CheckCheck className="h-4 w-4" /> Mark All Read ({unreadCount})
        </Button>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {['ALL', 'UNREAD', 'INVITATION', 'BOOKING', 'VERIFICATION', 'SYSTEM'].map((cat) => (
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
          <Card className="border-2 border-dashed border-slate-300 bg-white p-10 text-center text-sm font-medium text-slate-500">
            You&apos;re all caught up. New updates will appear here.
          </Card>
        ) : (
          filtered.map((n) => (
            <Card
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 border-2 border-navy-900 p-4 ${
                n.isRead ? 'bg-white' : 'bg-sticky/35'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white">
                  <Bell className="h-4 w-4 text-ink" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-sm font-extrabold text-ink">{n.title}</p>
                    <Badge variant="outline">{n.type}</Badge>
                    {!n.isRead && <Badge variant="warning">Unread</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-navy-700">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {n.link && (
                  <Link to={n.link} className="text-xs font-extrabold text-cobalt hover:underline">
                    Open →
                  </Link>
                )}
                <Button size="sm" variant="outline" onClick={() => toggleRead(n)}>
                  {n.isRead ? 'Mark Unread' : 'Mark Read'}
                </Button>
                <button
                  type="button"
                  aria-label="Delete notification"
                  onClick={() => removeItem(n.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))
        )}
      </div>
    </SettingsShell>
  );
}
