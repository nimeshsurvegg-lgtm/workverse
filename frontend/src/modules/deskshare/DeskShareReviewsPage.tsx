import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Star } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/Input';

interface BookingLite {
  id: string;
  status: string;
  listing: { workspace: { id: string; name: string; city: string } };
}

export function DeskShareReviewsPage() {
  const [searchParams] = useSearchParams();
  const [bookings, setBookings] = useState<BookingLite[]>([]);
  const [workspaceId, setWorkspaceId] = useState(searchParams.get('workspaceId') || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ bookings: BookingLite[] }>('/deskshare/bookings/mine')
      .then((res) => {
        const eligible = (res.bookings || []).filter((b) =>
          ['COMPLETED', 'CHECKED_OUT', 'CONFIRMED'].includes(b.status)
        );
        setBookings(eligible);
        if (!workspaceId && eligible.length > 0) {
          setWorkspaceId(eligible[0].listing.workspace.id);
        }
      })
      .catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiRequest('/deskshare/reviews', {
        method: 'POST',
        body: JSON.stringify({ workspaceId, rating, comment }),
      });
      setComment('');
      setMsg('Thank you! Your verified review has been saved.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge className="bg-sticky text-ink">Reviews &amp; Feedback</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          How was your workspace experience?
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Verified reviews help professionals choose dependable workspaces across Mumbai, Navi
          Mumbai, and Pune.
        </p>
      </div>

      {error && <div className="rounded-xl border-2 border-red-400 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>}
      {msg && <div className="flex items-center gap-2 rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink"><CheckCircle2 className="h-4 w-4" /> {msg}</div>}

      <Card className="bg-cream-50 p-6">
        {bookings.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-600">
            <p>You can review workspaces after completing a DeskShare booking.</p>
            <Link to="/deskshare" className="mt-4 inline-block">
              <Button variant="navy" size="sm">Explore Workspaces →</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">Workspace</label>
              <Select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)}>
                {Array.from(new Map(bookings.map((b) => [b.listing.workspace.id, b.listing.workspace])).values()).map((ws) => (
                  <option key={ws.id} value={ws.id}>{ws.name} ({ws.city})</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-ink">Overall Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`rounded-xl border-2 border-ink p-2 ${n <= rating ? 'bg-sticky text-ink' : 'bg-white text-slate-300'}`}
                  >
                    <Star className="h-5 w-5 fill-current" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-ink">Your feedback</label>
              <Textarea
                required
                placeholder="Share cleanliness, Wi-Fi reliability, quietness, and check-in experience..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            <Button type="submit" variant="navy">Submit Verified Review</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
