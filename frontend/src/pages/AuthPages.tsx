import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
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

const INTEREST_OPTIONS = [
  { id: 'opportunities', label: 'Find career opportunities' },
  { id: 'hire', label: 'Hire professional talent' },
  { id: 'find_workspace', label: 'Find a workspace' },
  { id: 'list_workspace', label: 'List and manage workspaces' },
  { id: 'company_ops', label: 'Manage company workspace & hiring ops' },
];

function computePasswordStrength(password: string) {
  const common = new Set(['password', 'password123', 'password123!', '12345678', 'qwerty123', 'admin123']);
  const isCommon = common.has(password.toLowerCase());
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;
  if (isCommon) score = Math.min(score, 1);

  const label = score <= 1 ? 'Weak' : score <= 2 ? 'Fair' : score <= 3 ? 'Good' : 'Strong';
  const color = score <= 1 ? 'bg-red-500' : score <= 2 ? 'bg-amber-500' : score <= 3 ? 'bg-cobalt' : 'bg-emerald-600';
  const width = password.length === 0 ? 0 : Math.min(100, (score / 5) * 100);
  return { score, label, color, width, isCommon };
}

/* ============================================================
   SCREEN 05 — LOGIN
   ============================================================ */
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [loading, setLoading] = useState(false);

  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const routeAfterLogin = (role: string) => {
    const allowedFrom =
      fromPath &&
      ((role === 'ADMIN' && fromPath.startsWith('/admin')) ||
        (role === 'COMPANY' && (fromPath.startsWith('/company') || fromPath.startsWith('/recruiter'))) ||
        (role === 'PROVIDER' && fromPath.startsWith('/provider')) ||
        (role === 'CANDIDATE' && (fromPath.startsWith('/candidate') || fromPath.startsWith('/deskshare'))));
    if (allowedFrom && fromPath) return fromPath;
    if (role === 'ADMIN') return '/admin/dashboard';
    if (role === 'COMPANY') return '/company/dashboard';
    if (role === 'PROVIDER') return '/provider/dashboard';
    return '/candidate/dashboard';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(identifier, password, rememberDevice);
      navigate(routeAfterLogin(user.role), { replace: true });
    } catch (err) {
      setError((err as Error).message || 'Unable to sign in with those details.');
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setIdentifier(demoEmail);
    setPassword(demoPass);
    setError('');
    setLoading(true);
    try {
      const user = await login(demoEmail, demoPass, false);
      navigate(routeAfterLogin(user.role), { replace: true });
    } catch (err) {
      setError((err as Error).message || 'Unable to sign in with those details.');
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full bg-cream-50 p-7 sm:p-9">
      <div className="mb-5 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-ink shadow-brutal-sm">
          <Sparkles className="h-4 w-4" />
        </div>
        <span className="font-display text-xl font-extrabold text-ink">
          WORK<span className="text-cobalt">VERSE</span>
        </span>
      </div>

      {resetMode ? (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setResetLoading(true);
            try {
              await apiRequest('/auth/request-password-reset', {
                method: 'POST',
                body: JSON.stringify({ email: resetEmail }),
              });
              setResetMsg('If an account exists for that email, reset instructions have been queued.');
            } catch {
              setResetMsg('If an account exists for that email, reset instructions have been queued.');
            } finally {
              setResetLoading(false);
            }
          }}
        >
          <h1 className="font-display text-2xl font-extrabold text-ink">Reset your password</h1>
          <p className="text-xs leading-relaxed text-navy-700">
            Enter your registered email address. We will not disclose whether an account exists.
          </p>
          {resetMsg && (
            <div className="rounded-xl border-2 border-ink bg-mint p-3 text-xs font-bold text-ink">
              {resetMsg}
            </div>
          )}
          <div>
            <label htmlFor="reset-email" className="mb-1 block text-xs font-extrabold text-ink">
              Email address
            </label>
            <Input
              id="reset-email"
              type="email"
              required
              placeholder="you@example.com"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
            />
          </div>
          <Button type="submit" variant="navy" className="w-full" disabled={resetLoading}>
            {resetLoading ? (
              <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Sending...</span>
            ) : (
              'Send Reset Instructions'
            )}
          </Button>
          <button
            type="button"
            className="w-full text-center text-xs font-bold text-cobalt hover:underline"
            onClick={() => {
              setResetMode(false);
              setResetMsg('');
            }}
          >
            ← Back to Sign In
          </button>
        </form>
      ) : (
        <>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Welcome back to WORKVERSE.
          </h1>
          <p className="mt-1 text-sm text-navy-700">
            Your opportunities, workspaces and professional activity — all connected in one place.
          </p>

          <AnimatePresence>
            {error && (
              <motion.div
                key={shakeKey}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="mt-4 rounded-xl border-2 border-red-400 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800"
                role="alert"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-identifier" className="mb-1 block text-xs font-extrabold text-ink">
                Email address or mobile number
              </label>
              <Input
                id="login-identifier"
                type="text"
                autoComplete="username"
                required
                placeholder="you@example.com or +919820012345"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1 block text-xs font-extrabold text-ink">
                Password
              </label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-cream-100 hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-ink">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="h-4 w-4 rounded border-ink accent-cobalt"
                />
                Remember this device (30 days)
              </label>
              <button
                type="button"
                onClick={() => setResetMode(true)}
                className="font-bold text-cobalt hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" variant="navy" className="w-full" disabled={loading}>
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing in securely...
                </span>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link to="/register" className="font-extrabold text-ink hover:text-cobalt hover:underline">
              Create an account →
            </Link>
            <Link to="/help" className="font-bold text-slate-600 hover:text-ink hover:underline">
              Need help?
            </Link>
          </div>

          <p className="mt-4 flex items-center gap-1.5 rounded-xl border border-ink/15 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600">
            <Lock className="h-3.5 w-3.5 shrink-0 text-cobalt" />
            Protected by rate-limiting, HttpOnly session cookies, and revocable device sessions.
          </p>

          <div className="mt-5 border-t-2 border-dashed border-ink/20 pt-4">
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Quick Demo Login (Password123!)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickLogin(d.email, d.pass)}
                  className="rounded-xl border-2 border-ink/25 bg-white px-2.5 py-1.5 text-left text-[11px] font-bold text-ink transition-all hover:border-ink hover:bg-sticky/50 disabled:opacity-50"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

/* ============================================================
   SCREEN 06 — REGISTRATION
   ============================================================ */
export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const intentParam = searchParams.get('intent') || searchParams.get('role') || '';

  const defaultRole: 'CANDIDATE' | 'COMPANY' | 'PROVIDER' =
    intentParam === 'provider' || intentParam === 'PROVIDER'
      ? 'PROVIDER'
      : intentParam === 'company' || intentParam === 'COMPANY'
        ? 'COMPANY'
        : 'CANDIDATE';

  const defaultInterests: string[] =
    defaultRole === 'PROVIDER'
      ? ['list_workspace']
      : defaultRole === 'COMPANY'
        ? ['hire', 'company_ops']
        : ['opportunities', 'find_workspace'];

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    countryCode: '+91',
    phone: '',
    password: '',
    confirmPassword: '',
    role: defaultRole,
    companyName: '',
    industry: 'Software & Technology',
    location: 'Mumbai',
    termsAccepted: false,
    privacyAccepted: false,
    marketingOptIn: false,
    interests: defaultInterests,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = useMemo(() => computePasswordStrength(form.password), [form.password]);

  const toggleInterest = (id: string) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(id)
        ? prev.interests.filter((x) => x !== id)
        : [...prev.interests, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (strength.isCommon) {
      setError('Please avoid commonly guessed passwords.');
      return;
    }
    if (!form.termsAccepted || !form.privacyAccepted) {
      setError('Please accept the Terms & Conditions and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone.trim() || undefined,
        countryCode: form.countryCode,
        password: form.password,
        role: form.role,
        companyName: form.companyName || undefined,
        industry: form.industry,
        location: form.location,
        termsAccepted: form.termsAccepted,
        privacyAccepted: form.privacyAccepted,
        marketingOptIn: form.marketingOptIn,
        interests: form.interests,
      });
      navigate('/verify');
    } catch (err) {
      setError((err as Error).message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full bg-cream-50 p-7 sm:p-9">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-sticky px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink">
          <ShieldCheck className="h-3.5 w-3.5" /> Step 1 of 3 · Create Account
        </span>
        <span className="text-[11px] font-bold text-slate-500">One identity</span>
      </div>

      <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
        One account. More ways to work.
      </h1>
      <p className="mt-1 text-sm text-navy-700">
        Create your WORKVERSE account and explore opportunities and workspaces through one connected
        platform.
      </p>

      {error && (
        <div
          className="mt-4 rounded-xl border-2 border-red-400 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800"
          role="alert"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="reg-name" className="mb-1 block text-xs font-extrabold text-ink">
              Full legal / display name *
            </label>
            <Input
              id="reg-name"
              required
              placeholder="e.g. Ananya Deshmukh"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="reg-email" className="mb-1 block text-xs font-extrabold text-ink">
              Email address *
            </label>
            <Input
              id="reg-email"
              type="email"
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="reg-cc" className="mb-1 block text-xs font-extrabold text-ink">
              Country code
            </label>
            <Select
              id="reg-cc"
              value={form.countryCode}
              onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
            >
              <option value="+91">India (+91)</option>
              <option value="+1">US/Canada (+1)</option>
              <option value="+44">UK (+44)</option>
              <option value="+971">UAE (+971)</option>
              <option value="+65">Singapore (+65)</option>
            </Select>
          </div>
          <div>
            <label htmlFor="reg-phone" className="mb-1 block text-xs font-extrabold text-ink">
              Mobile number (optional)
            </label>
            <Input
              id="reg-phone"
              type="tel"
              placeholder="9820012345"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="reg-pass" className="mb-1 block text-xs font-extrabold text-ink">
              Password *
            </label>
            <div className="relative">
              <Input
                id="reg-pass"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                placeholder="Min 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-cream-100"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="reg-confirm" className="mb-1 block text-xs font-extrabold text-ink">
              Confirm password *
            </label>
            <Input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="Re-enter password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
          </div>
        </div>

        {/* Live Password Strength Indicator */}
        {form.password.length > 0 && (
          <div className="space-y-1.5 rounded-xl border border-ink/20 bg-white p-3 text-xs">
            <div className="flex items-center justify-between font-bold">
              <span className="text-slate-600">Password strength</span>
              <span className={strength.score <= 1 ? 'text-red-600' : strength.score <= 2 ? 'text-amber-600' : 'text-emerald-700'}>
                {strength.label}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-cream-200">
              <motion.div
                className={`h-full rounded-full ${strength.color}`}
                initial={{ width: 0 }}
                animate={{ width: `${strength.width}%` }}
                transition={{ duration: 0.25 }}
              />
            </div>
            {strength.isCommon && (
              <p className="text-[11px] font-bold text-red-600">
                Avoid common passwords. Add mixed case, digits, or symbols.
              </p>
            )}
          </div>
        )}

        {/* Primary Account Focus */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-role" className="mb-1 block text-xs font-extrabold text-ink">
              Starting experience
            </label>
            <Select
              id="reg-role"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as 'CANDIDATE' | 'COMPANY' | 'PROVIDER' })
              }
            >
              <option value="CANDIDATE">Candidate / Workspace Customer</option>
              <option value="COMPANY">Employer / Company Representative</option>
              <option value="PROVIDER">Workspace Provider</option>
            </Select>
          </div>
          <div>
            <label htmlFor="reg-city" className="mb-1 block text-xs font-extrabold text-ink">
              Phase 1 city
            </label>
            <Select
              id="reg-city"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            >
              <option value="Mumbai">Mumbai</option>
              <option value="Navi Mumbai">Navi Mumbai</option>
              <option value="Pune">Pune</option>
            </Select>
          </div>
        </div>

        {form.role === 'COMPANY' && (
          <div>
            <label htmlFor="reg-company" className="mb-1 block text-xs font-extrabold text-ink">
              Company / Organisation name *
            </label>
            <Input
              id="reg-company"
              required
              placeholder="e.g. Banyan Technologies Pvt. Ltd."
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
          </div>
        )}

        {/* Optional Platform Interests */}
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-ink">
            What would you like to explore? <span className="font-semibold text-slate-500">(Optional — personalises onboarding only)</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((opt) => {
              const active = form.interests.includes(opt.id);
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => toggleInterest(opt.id)}
                  className={`rounded-full border-2 px-3 py-1 text-[11px] font-bold transition-all ${
                    active
                      ? 'border-ink bg-sticky text-ink shadow-brutal-sm'
                      : 'border-ink/25 bg-white text-slate-700 hover:border-ink'
                  }`}
                >
                  {opt.label}
                </motion.button>
              );
            })}
          </div>
          <p className="text-[10px] font-semibold text-slate-500">
            Selecting interests never grants privileged recruiter, provider, or admin permissions automatically.
          </p>
        </div>

        {/* Explicit Separate Consents */}
        <div className="space-y-2 rounded-xl border-2 border-ink/15 bg-white p-3.5 text-xs">
          <label className="flex cursor-pointer items-start gap-2 font-semibold text-ink">
            <input
              type="checkbox"
              required
              checked={form.termsAccepted}
              onChange={(e) => setForm({ ...form, termsAccepted: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-cobalt"
            />
            <span>
              I accept the{' '}
              <Link to="/terms" className="font-bold text-cobalt hover:underline">
                Terms &amp; Conditions
              </Link>{' '}
              *
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 font-semibold text-ink">
            <input
              type="checkbox"
              required
              checked={form.privacyAccepted}
              onChange={(e) => setForm({ ...form, privacyAccepted: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-cobalt"
            />
            <span>
              I acknowledge the{' '}
              <Link to="/privacy" className="font-bold text-cobalt hover:underline">
                Privacy Policy
              </Link>{' '}
              *
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={form.marketingOptIn}
              onChange={(e) => setForm({ ...form, marketingOptIn: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-cobalt"
            />
            <span>Optional: send me product updates &amp; Mumbai/Pune event notices.</span>
          </label>
        </div>

        <Button type="submit" variant="sticky" className="w-full" disabled={loading}>
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
            </span>
          ) : (
            'Create Account & Verify →'
          )}
        </Button>
      </form>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-600">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-cobalt hover:underline">
          Sign In
        </Link>
      </p>
    </Card>
  );
}
