import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';

const DEMO_ACCOUNTS = [
  { label: 'Candidate (Mumbai)', email: 'alex@workverse.io', pass: 'Password123!' },
  { label: 'Company (Mumbai)', email: 'recruiter@banyantech.io', pass: 'Password123!' },
  { label: 'Provider (Mumbai)', email: 'host@kintsugilab.io', pass: 'Password123!' },
  { label: 'Admin', email: 'admin@workverse.io', pass: 'Password123!' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(fromPath || (user.role === 'ADMIN' ? '/admin' : '/dashboard'), { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
    setLoading(true);
    try {
      const user = await login(demoEmail, demoPass);
      navigate(fromPath || (user.role === 'ADMIN' ? '/admin' : '/dashboard'), { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-8">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-ink">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-display text-xl font-extrabold text-ink">WORKVERSE</span>
        </div>

        {resetMode ? (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/auth/request-password-reset', {
                method: 'POST',
                body: JSON.stringify({ email: resetEmail }),
              }).catch(() => {});
              setResetMsg('If an account exists, reset instructions have been queued.');
            }}
          >
            <h1 className="font-display text-2xl font-extrabold text-ink">Reset Password</h1>
            {resetMsg && <p className="rounded-xl border border-ink/20 bg-mint p-3 text-xs font-bold text-ink">{resetMsg}</p>}
            <Input
              type="email"
              required
              placeholder="you@example.com"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
            />
            <Button type="submit" variant="navy" className="w-full">Send Reset Link</Button>
            <button
              type="button"
              className="w-full text-center text-xs font-bold text-cobalt hover:underline"
              onClick={() => { setResetMode(false); setResetMsg(''); }}
            >
              ← Back to Sign In
            </button>
          </form>
        ) : (
          <>
            <h1 className="font-display text-2xl font-extrabold text-ink">Sign In</h1>
            <p className="mt-1 text-sm text-navy-700">Access Recruitment and DeskShare with one account.</p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <Input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button type="submit" variant="navy" className="w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-3 flex justify-between text-xs">
              <button type="button" onClick={() => setResetMode(true)} className="font-bold text-cobalt hover:underline">
                Forgot password?
              </button>
              <Link to="/register" className="font-bold text-ink hover:underline">Create account →</Link>
            </div>

            <div className="mt-6 border-t-2 border-dashed border-ink/20 pt-4">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Quick Demo Login (Password123!)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((d) => (
                  <button
                    key={d.email}
                    type="button"
                    onClick={() => handleQuickLogin(d.email, d.pass)}
                    className="rounded-xl border border-ink/30 bg-white px-2.5 py-1.5 text-left text-[11px] font-bold text-ink hover:bg-sticky/50"
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preset = searchParams.get('role');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: (preset === 'COMPANY' || preset === 'PROVIDER' ? preset : 'CANDIDATE') as
      | 'CANDIDATE'
      | 'COMPANY'
      | 'PROVIDER',
    companyName: '',
    industry: 'Software & Technology',
    location: 'Mumbai',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/onboarding');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-8">
        <h1 className="font-display text-2xl font-extrabold text-ink">Create Account</h1>
        <p className="mt-1 text-sm text-navy-700">One WORKVERSE account for Recruitment &amp; DeskShare.</p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <Input
            required
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <Input
            type="email"
            required
            placeholder="Email address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            type="password"
            required
            minLength={8}
            placeholder="Password (min 8 chars)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Select
            value={form.role}
            onChange={(e) =>
              setForm({ ...form, role: e.target.value as 'CANDIDATE' | 'COMPANY' | 'PROVIDER' })
            }
          >
            <option value="CANDIDATE">Candidate / Professional</option>
            <option value="COMPANY">Company / Recruiter</option>
            <option value="PROVIDER">Workspace Provider</option>
          </Select>

          {form.role === 'COMPANY' && (
            <Input
              required
              placeholder="Company Name"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
          )}

          <Button type="submit" variant="sticky" className="w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-600">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-cobalt hover:underline">Sign In</Link>
        </p>
      </Card>
    </div>
  );
}
