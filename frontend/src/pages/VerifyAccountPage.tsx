import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface VerifyStatus {
  emailMasked: string;
  emailVerified: boolean;
  phoneMasked: string | null;
  phonePresent: boolean;
  phoneVerified: boolean;
  mockMode: boolean;
}

function OtpBoxes({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (val: string) => void;
  label: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const handleChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = digits.slice();
      next[idx] = '';
      onChange(next.join(''));
      return;
    }
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6);
      onChange(pasted);
      refs.current[Math.min(5, pasted.length - 1)]?.focus();
      return;
    }
    const next = digits.slice();
    next[idx] = clean;
    onChange(next.join(''));
    if (idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  return (
    <div className="flex gap-2" role="group" aria-label={label}>
      {digits.map((d, idx) => (
        <input
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={6}
          aria-label={`${label} digit ${idx + 1}`}
          value={d}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          className="h-12 w-11 rounded-xl border-2 border-ink bg-white text-center font-display text-lg font-extrabold text-ink shadow-brutal-sm transition-all focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/30 sm:w-12"
        />
      ))}
    </div>
  );
}

export function VerifyAccountPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState<VerifyStatus | null>(null);
  const [channel, setChannel] = useState<'EMAIL' | 'PHONE'>('EMAIL');
  const [phoneInput, setPhoneInput] = useState('');
  const [code, setCode] = useState('');
  const [mockHint, setMockHint] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const loadStatus = () => {
    apiRequest<VerifyStatus>('/auth/verify/status')
      .then((res) => setStatus(res))
      .catch(() => {});
  };

  useEffect(() => {
    if (!user) return;
    loadStatus();
  }, [user]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  if (!user) {
    return (
      <Card className="bg-cream-50 p-8 text-center">
        <h1 className="font-display text-2xl font-extrabold text-ink">Sign in to verify</h1>
        <p className="mt-2 text-sm text-navy-700">
          Log in with your WORKVERSE account to confirm your email or mobile number.
        </p>
        <Link to="/login" className="mt-5 inline-block">
          <Button variant="navy">Go to Sign In →</Button>
        </Link>
      </Card>
    );
  }

  const handleRequestOtp = async () => {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const res = await apiRequest<{
        destinationMasked: string;
        devMockCode?: string;
        mockMode: boolean;
        message: string;
      }>('/auth/verify/request', {
        method: 'POST',
        body: JSON.stringify({
          destinationType: channel,
          phone: channel === 'PHONE' ? phoneInput : undefined,
          countryCode: '+91',
        }),
      });
      setCode('');
      setMockHint(res.devMockCode || null);
      setMessage(`Code sent to ${res.destinationMasked}.`);
      setCooldown(30);
      loadStatus();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await apiRequest('/auth/verify/confirm', {
        method: 'POST',
        body: JSON.stringify({ destinationType: channel, code }),
      });
      setMockHint(null);
      setCode('');
      setMessage(`${channel === 'EMAIL' ? 'Email' : 'Mobile number'} verified successfully!`);
      await refreshUser();
      loadStatus();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const progressCount = (status?.emailVerified ? 1 : 0) + (status?.phoneVerified ? 1 : 0);

  return (
    <Card className="w-full bg-cream-50 p-7 sm:p-9">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-sticky px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink">
          <ShieldCheck className="h-3.5 w-3.5" /> Step 2 of 3 · Verify Contact
        </span>
        <span className="text-[11px] font-extrabold text-cobalt">
          {progressCount}/2 Verified
        </span>
      </div>

      <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
        Let&apos;s verify your account.
      </h1>
      <p className="mt-1 text-sm text-navy-700">
        Confirm your contact details to secure your WORKVERSE account and continue setting up your
        profile.
      </p>

      {/* Channel selector */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[
          {
            key: 'EMAIL' as const,
            label: 'Email Address',
            sub: status?.emailMasked || user.email,
            done: Boolean(status?.emailVerified),
            icon: Mail,
          },
          {
            key: 'PHONE' as const,
            label: 'Mobile Number',
            sub: status?.phoneMasked || 'Optional (+91)',
            done: Boolean(status?.phoneVerified),
            icon: Smartphone,
          },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setChannel(item.key);
              setError('');
              setMessage('');
              setMockHint(null);
            }}
            className={`rounded-2xl border-2 p-3.5 text-left transition-all ${
              channel === item.key
                ? 'border-ink bg-sticky shadow-brutal-sm'
                : 'border-ink/25 bg-white hover:border-ink'
            }`}
          >
            <div className="flex items-center justify-between">
              <item.icon className="h-4 w-4 text-ink" />
              {item.done ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-mint px-2 py-0.5 text-[10px] font-extrabold text-ink">
                  <CheckCircle2 className="h-3 w-3" /> Verified
                </span>
              ) : (
                <span className="rounded-full border border-ink/20 bg-cream-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  Pending
                </span>
              )}
            </div>
            <p className="mt-2 font-display text-sm font-extrabold text-ink">{item.label}</p>
            <p className="truncate text-[11px] font-semibold text-slate-600">{item.sub}</p>
          </button>
        ))}
      </div>

      {status?.mockMode && (
        <div className="mt-4 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2.5 text-[11px] font-semibold text-amber-900">
          <strong>Development Mock Mode:</strong> Live SMTP/SMS OTP providers are not configured yet.
          Verification codes are generated server-side with SHA-256 HMAC hashing and shown below for
          local testing only (never returned in production).
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border-2 border-red-400 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800" role="alert">
          {error}
        </div>
      )}
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 rounded-xl border-2 border-ink bg-mint px-3.5 py-2.5 text-xs font-bold text-ink"
        >
          {message}
          {mockHint && (
            <span className="ml-2 inline-block rounded-md border border-ink bg-white px-2 py-0.5 font-mono text-xs">
              DEV OTP: {mockHint}
            </span>
          )}
        </motion.div>
      )}

      <form onSubmit={handleConfirmOtp} className="mt-5 space-y-4">
        {channel === 'PHONE' && !status?.phonePresent && (
          <div>
            <label htmlFor="verify-phone" className="mb-1 block text-xs font-extrabold text-ink">
              Mobile number (+91)
            </label>
            <Input
              id="verify-phone"
              type="tel"
              required
              placeholder="+919820012345"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-ink">Enter 6-digit verification code</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || cooldown > 0}
            onClick={handleRequestOtp}
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Send / Resend Code'}
          </Button>
        </div>

        <OtpBoxes
          value={code}
          onChange={setCode}
          label={`${channel} verification code`}
        />

        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" variant="navy" disabled={busy || code.length !== 6}>
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
              </span>
            ) : (
              'Confirm Code'
            )}
          </Button>
          <Button
            type="button"
            variant="sticky"
            onClick={() => navigate('/onboarding')}
          >
            Continue to Onboarding →
          </Button>
        </div>
      </form>
    </Card>
  );
}
