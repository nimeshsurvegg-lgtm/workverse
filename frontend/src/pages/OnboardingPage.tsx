import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';

export function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [city, setCity] = useState('Mumbai');
  const [headline, setHeadline] = useState('');
  const [saved, setSaved] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <Card className="p-8 space-y-5">
        <div>
          <Badge>Onboarding</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Welcome to WORKVERSE{user ? `, ${user.fullName}` : ''}
          </h1>
          <p className="mt-1 text-sm text-navy-700">
            Quick setup to personalize your Reverse Recruitment and DeskShare experience.
          </p>
        </div>

        {saved ? (
          <div className="space-y-4 rounded-2xl border-2 border-ink bg-mint p-5 text-ink">
            <p className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-5 w-5" /> Setup complete!
            </p>
            <Button variant="navy" onClick={() => navigate('/dashboard')}>Go to Dashboard →</Button>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSaved(true);
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-extrabold text-ink">Preferred City</label>
              <Select value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="Mumbai">Mumbai</option>
                <option value="Navi Mumbai">Navi Mumbai</option>
                <option value="Pune">Pune</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-ink">Headline / Focus</label>
              <Input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Frontend Engineer or Coworking Studio Host"
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" variant="sticky">
                <Sparkles className="h-4 w-4" /> Finish Setup
              </Button>
              <Link to="/dashboard">
                <Button type="button" variant="outline">Skip to Dashboard</Button>
              </Link>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
