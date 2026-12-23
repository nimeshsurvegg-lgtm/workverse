import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

// Forgot Password
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/auth/request-password-reset', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }).catch(() => {});
    } finally {
      setBusy(false);
      // Always generic acknowledgement to prevent account enumeration
      setSubmitted(true);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card className="border-2 border-navy-900 bg-white p-7">
        <Badge variant="warning">Auth Recovery</Badge>
        {submitted ? (
          <div className="mt-4 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-navy-900 bg-mint">
              <Mail className="h-6 w-6 text-navy-900" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-navy-900">Check your inbox</h1>
            <p className="text-sm text-slate-600">
              If an account matches the information provided, you&apos;ll receive instructions to reset your password.
            </p>
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              Note: Outbound SMTP delivery is in demo/local mode until SMTP credentials are configured.
            </p>
            <div className="flex gap-2">
              <Link to="/login" className="flex-1">
                <Button variant="navy" className="w-full">Back to Sign In</Button>
              </Link>
              <Button variant="outline" onClick={() => setSubmitted(false)}>Resend</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <h1 className="font-display text-2xl font-extrabold text-navy-900">Forgot your password?</h1>
            <p className="text-sm text-slate-600">
              Enter the email address associated with your WORKVERSE account and we&apos;ll help you securely reset your password.
            </p>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-900">Email Address</label>
              <Input
                type="email"
                required
                placeholder="you@company.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" variant="navy" className="w-full" disabled={busy}>
              {busy ? 'Sending…' : 'Send Reset Link'}
            </Button>
            <Link to="/login" className="block text-center text-xs font-bold text-cobalt-700 hover:underline">
              ← Back to Sign In
            </Link>
          </form>
        )}
      </Card>
    </div>
  );
}

// Reset Password
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const strength =
    password.length >= 12 && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password)
      ? 'Strong'
      : password.length >= 8
      ? 'Moderate'
      : 'Weak';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!token) {
      setError('Missing or invalid reset token. Please request a new reset link.');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card className="border-2 border-navy-900 bg-white p-7">
        <Badge variant="warning">Password Reset</Badge>
        {done ? (
          <div className="mt-4 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-navy-900 bg-mint">
              <CheckCircle2 className="h-6 w-6 text-navy-900" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-navy-900">Password successfully updated.</h1>
            <Link to="/login" className="block">
              <Button variant="navy" className="w-full">Sign In Securely</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold text-navy-900">
              <KeyRound className="h-5 w-5 text-cobalt-700" /> Create a new password
            </h1>
            {error && (
              <div className="rounded-xl border-2 border-red-500 bg-red-50 p-3 text-xs font-bold text-red-800">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-900">New Password</label>
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {password && (
                <p className="mt-1 text-[11px] font-semibold text-slate-600">
                  Strength: <span className={strength === 'Strong' ? 'text-emerald-700' : strength === 'Moderate' ? 'text-amber-700' : 'text-red-600'}>{strength}</span>
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-900">Confirm New Password</label>
              <Input
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <Button type="submit" variant="navy" className="w-full" disabled={busy}>
              {busy ? 'Updating…' : 'Update Password'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

// MFA Verification
export function MfaVerificationPage() {
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'TOTP' | 'RECOVERY'>('TOTP');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiRequest('/auth/security/mfa/confirm', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim() }),
      });
      setMsg('Verification code accepted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired verification code.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Card className="border-2 border-navy-900 bg-white p-7">
        <Badge variant="warning">MFA Verification</Badge>
        <div className="mt-4 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-cobalt-700" />
          <h1 className="font-display text-2xl font-extrabold text-navy-900">Verify it&apos;s really you</h1>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {mode === 'TOTP'
            ? 'Enter the 6-digit verification code from your authenticator app.'
            : 'Enter one of your single-use recovery codes.'}
        </p>

        {error && (
          <div className="mt-3 rounded-xl border-2 border-red-500 bg-red-50 p-3 text-xs font-bold text-red-800">{error}</div>
        )}
        {msg && (
          <div className="mt-3 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">{msg}</div>
        )}

        <form onSubmit={handleVerify} className="mt-4 space-y-4">
          <Input
            required
            placeholder={mode === 'TOTP' ? '000000' : 'ABCD-EFGH'}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="text-center font-mono text-lg tracking-widest"
          />
          <Button type="submit" variant="navy" className="w-full">Verify</Button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs font-bold">
          <button
            type="button"
            className="text-cobalt-700 hover:underline"
            onClick={() => {
              setMode(mode === 'TOTP' ? 'RECOVERY' : 'TOTP');
              setCode('');
            }}
          >
            {mode === 'TOTP' ? 'Use recovery code' : 'Use authenticator app'}
          </button>
          <Link to="/settings/privacy-security" className="text-slate-600 hover:underline">
            Manage MFA →
          </Link>
        </div>
      </Card>
    </div>
  );
}
