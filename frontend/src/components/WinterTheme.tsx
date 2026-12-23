import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Snowflake, Sparkles } from 'lucide-react';

const SNOW_PREF_KEY = 'workverse_snow_enabled';

export function useSnowPreference() {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem(SNOW_PREF_KEY);
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setEnabled(Boolean(custom.detail));
    };
    window.addEventListener('workverse-snow-toggle', handler);
    return () => window.removeEventListener('workverse-snow-toggle', handler);
  }, []);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    try {
      window.localStorage.setItem(SNOW_PREF_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('workverse-snow-toggle', { detail: next }));
  };

  return { enabled, toggle };
}

/**
 * Rich, silky HTML5 canvas snowfall — mix of soft snow dots and delicate 6-point crystal flakes.
 */
export function SnowfallCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { enabled } = useSnowPreference();

  useEffect(() => {
    if (!enabled) return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = window.innerWidth < 768 ? 38 : 78;
    const flakes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.8 + Math.random() * 4.2,
      speedY: 0.55 + Math.random() * 1.15,
      drift: (Math.random() - 0.5) * 0.55,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.015,
      isCrystal: i % 6 === 0,
      color:
        i % 5 === 0
          ? 'rgba(147, 197, 253, 0.72)'
          : i % 3 === 0
          ? 'rgba(203, 213, 225, 0.8)'
          : 'rgba(255, 255, 255, 0.92)',
    }));

    const drawCrystal = (x: number, y: number, r: number, rot: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;
      for (let a = 0; a < 3; a++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r * 1.6, 0);
        ctx.lineTo(r * 1.6, 0);
        ctx.stroke();
      }
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.phase += 0.014;
        f.rotation += f.rotSpeed;
        f.y += f.speedY;
        f.x += f.drift + Math.sin(f.phase) * 0.35;

        if (f.y > canvas.height + 10) {
          f.y = -10;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + 10) f.x = -10;
        if (f.x < -10) f.x = canvas.width + 10;

        if (f.isCrystal) {
          drawCrystal(f.x, f.y, f.r, f.rotation, f.color);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = f.color;
          ctx.fill();
        }
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[35]"
    />
  );
}

/**
 * Festive draped fairy-light garland along the top edge of the header.
 */
export function FairyLightsBar() {
  const bulbs = Array.from({ length: 24 }, (_, i) => i);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative flex h-4 w-full items-center justify-around overflow-hidden bg-gradient-to-b from-slate-200/80 via-blue-50/40 to-transparent"
    >
      <svg
        viewBox="0 0 1440 16"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M0 3 Q60 14 120 3 T240 3 T360 3 T480 3 T600 3 T720 3 T840 3 T960 3 T1080 3 T1200 3 T1320 3 T1440 3"
          stroke="#14532D"
          strokeWidth="1.6"
          strokeOpacity="0.45"
          fill="none"
        />
      </svg>
      {bulbs.map((idx) => {
        const color =
          idx % 5 === 0
            ? '#F59E0B' // warm gold
            : idx % 5 === 1
            ? '#60A5FA' // icy blue
            : idx % 5 === 2
            ? '#FFD43B' // workverse yellow
            : idx % 5 === 3
            ? '#DC2626' // tiny festive red accent
            : '#2DD4BF'; // workverse mint
        const drop = idx % 2 === 0 ? 'translate-y-[2px]' : '-translate-y-[2px]';
        return (
          <span
            key={idx}
            className={`relative z-10 h-2 w-2 rounded-full ${drop} animate-[wv-twinkle_2.8s_ease-in-out_infinite]`}
            style={{
              backgroundColor: color,
              boxShadow: `0 0 8px 1px ${color}`,
              animationDelay: `${(idx % 7) * 0.35}s`,
            }}
          />
        );
      })}
    </div>
  );
}

/**
 * Stylized frosted evergreen Christmas tree SVG with golden star & twinkling lights.
 */
export function FestiveTreeIcon({ className = 'h-12 w-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Golden star */}
      <path
        d="M32 4 L34.2 9.6 L40 10 L35.5 13.7 L37 19.4 L32 16.2 L27 19.4 L28.5 13.7 L24 10 L29.8 9.6 Z"
        fill="#FFD43B"
        stroke="#101828"
        strokeWidth="1.5"
      />
      {/* Tree tiers */}
      <path d="M32 16 L46 31 H18 Z" fill="#166534" stroke="#101828" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M32 25 L50 42 H14 Z" fill="#15803D" stroke="#101828" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M32 34 L54 52 H10 Z" fill="#14532D" stroke="#101828" strokeWidth="1.8" strokeLinejoin="round" />
      {/* Subtle frost snow tips */}
      <path d="M22 30 Q27 28 32 30 T42 30" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 41 Q25 38.5 32 41 T46 41" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14 51 Q23 48.5 32 51 T50 51" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
      {/* Trunk */}
      <rect x="28" y="52" width="8" height="8" rx="1.5" fill="#78350F" stroke="#101828" strokeWidth="1.5" />
      {/* Minimal ornaments */}
      <circle cx="28" cy="26" r="2" fill="#FFD43B" className="animate-[wv-twinkle_2.4s_ease-in-out_infinite]" />
      <circle cx="38" cy="36" r="2.2" fill="#93C5FD" className="animate-[wv-twinkle_2.9s_ease-in-out_infinite]" />
      <circle cx="24" cy="45" r="2.2" fill="#DC2626" className="animate-[wv-twinkle_2.2s_ease-in-out_infinite]" />
      <circle cx="42" cy="46" r="2" fill="#FFD43B" className="animate-[wv-twinkle_3.1s_ease-in-out_infinite]" />
    </svg>
  );
}

/**
 * Tiny gift box decorative SVG accent.
 */
export function FestiveGiftIcon({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="8" y="18" width="32" height="24" rx="3" fill="#FFD43B" stroke="#101828" strokeWidth="2" />
      <rect x="6" y="13" width="36" height="7" rx="2" fill="#1D4ED8" stroke="#101828" strokeWidth="2" />
      <rect x="21" y="13" width="6" height="29" fill="#FFFFFF" stroke="#101828" strokeWidth="1.5" />
      <path d="M24 13 C18 6 12 8 15 13 Z" fill="#DC2626" stroke="#101828" strokeWidth="1.5" />
      <path d="M24 13 C30 6 36 8 33 13 Z" fill="#DC2626" stroke="#101828" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Discreet toggle button to enable/disable seasonal snowfall.
 */
export function SnowToggleButton() {
  const { enabled, toggle } = useSnowPreference();
  return (
    <button
      type="button"
      onClick={toggle}
      title={enabled ? 'Disable seasonal snowfall' : 'Enable seasonal snowfall'}
      aria-label={enabled ? 'Disable seasonal snowfall' : 'Enable seasonal snowfall'}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-ink transition-colors ${
        enabled ? 'bg-blue-50 text-[#1D4ED8]' : 'bg-white text-slate-400'
      } hover:bg-blue-100`}
    >
      <Snowflake className="h-4 w-4" />
    </button>
  );
}

/**
 * Rich, luxurious seasonal winter banner for the public homepage (no fake discounts).
 */
export function SeasonalBanner() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.42 }}
        className="relative overflow-hidden rounded-2xl border-2 border-ink bg-gradient-to-r from-[#EFF6FF] via-white to-[#FEFCE8] p-4 shadow-brutal-sm sm:rounded-3xl sm:px-8 sm:py-6 sm:shadow-brutal"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 left-10 h-32 w-32 rounded-full bg-amber-200/35 blur-3xl" />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex shrink-0 items-end gap-1">
              <FestiveTreeIcon className="h-11 w-11 drop-shadow-sm sm:h-14 sm:w-14" />
              <FestiveGiftIcon className="-ml-2.5 h-7 w-7 sm:-ml-3 sm:h-8 sm:w-8" />
            </div>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                <Snowflake className="h-3 w-3 shrink-0" /> Merry Christmas &amp; Happy New Year
              </p>
              <p className="mt-1.5 font-display text-base font-extrabold leading-snug text-ink sm:text-xl">
                Celebrate the season. Keep discovering what&apos;s next.
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-navy-700 sm:text-sm">
                Find your next opportunity and your perfect winter workspace with WORKVERSE.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-[#FFD43B] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-ink shadow-brutal-sm sm:px-3.5 sm:py-1.5 sm:text-xs">
              <Snowflake className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Winter Edition
            </span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/**
 * Large, elegant frosted evergreen tree watermark placed behind hero text.
 */
export function HeroBackdropTree({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 380"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Soft ambient winter glow behind tree */}
      <ellipse cx="160" cy="210" rx="130" ry="145" fill="#93C5FD" fillOpacity="0.16" />
      {/* Golden star */}
      <path
        d="M160 12 L168 34 L191 35 L173 49 L179 71 L160 58 L141 71 L147 49 L129 35 L152 34 Z"
        fill="#FFD43B"
        fillOpacity="0.85"
        stroke="#101828"
        strokeOpacity="0.25"
        strokeWidth="2"
      />
      {/* Layered frosted evergreen tiers */}
      <path d="M160 66 L232 146 H88 Z" fill="#166534" fillOpacity="0.22" />
      <path d="M160 112 L256 216 H64 Z" fill="#15803D" fillOpacity="0.2" />
      <path d="M160 164 L280 290 H40 Z" fill="#14532D" fillOpacity="0.18" />
      <path d="M160 220 L298 340 H22 Z" fill="#14532D" fillOpacity="0.14" />
      {/* Snow-frosted branch highlights */}
      <path d="M108 142 Q134 134 160 142 T212 142" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="6" strokeLinecap="round" />
      <path d="M84 212 Q122 200 160 212 T236 212" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="7" strokeLinecap="round" />
      <path d="M60 286 Q110 272 160 286 T260 286" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="8" strokeLinecap="round" />
      <path d="M40 336 Q100 322 160 336 T280 336" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="8" strokeLinecap="round" />
      {/* Trunk */}
      <rect x="142" y="340" width="36" height="32" rx="4" fill="#78350F" fillOpacity="0.25" />
      {/* Twinkling fairy light dots */}
      <circle cx="135" cy="126" r="5" fill="#FFD43B" className="animate-[wv-twinkle_2.6s_ease-in-out_infinite]" />
      <circle cx="192" cy="168" r="5.5" fill="#60A5FA" className="animate-[wv-twinkle_3.1s_ease-in-out_infinite]" />
      <circle cx="118" cy="238" r="5" fill="#DC2626" fillOpacity="0.65" className="animate-[wv-twinkle_2.4s_ease-in-out_infinite]" />
      <circle cx="206" cy="264" r="6" fill="#FFD43B" className="animate-[wv-twinkle_2.9s_ease-in-out_infinite]" />
      <circle cx="152" cy="306" r="5.5" fill="#2DD4BF" className="animate-[wv-twinkle_2.7s_ease-in-out_infinite]" />
      <circle cx="96" cy="316" r="4.5" fill="#FFD43B" className="animate-[wv-twinkle_3.3s_ease-in-out_infinite]" />
      <circle cx="228" cy="318" r="4.5" fill="#93C5FD" className="animate-[wv-twinkle_2.5s_ease-in-out_infinite]" />
    </svg>
  );
}

/**
 * Rich frosted snow-drift wave + mini evergreen silhouette band along the footer edge.
 */
export function WinterFooterAccent() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative -mt-6 h-8 w-full overflow-hidden">
      <svg
        viewBox="0 0 1440 36"
        fill="none"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <path
          d="M0 36 L0 20 Q120 4 240 20 T480 20 T720 20 T960 20 T1200 20 T1440 20 L1440 36 Z"
          fill="#E2E8F0"
          fillOpacity="0.92"
        />
        <path
          d="M0 36 L0 25 Q180 12 360 25 T720 25 T1080 25 T1440 25 L1440 36 Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
      </svg>
    </div>
  );
}
