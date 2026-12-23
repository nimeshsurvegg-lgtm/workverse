import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

/**
 * Smooth count-up number animation for KPIs & live metrics.
 */
export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  locale = 'en-IN',
  durationMs = 650,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  durationMs?: number;
}) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = 0;
    const target = Number.isFinite(value) ? value : 0;
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (target - startVal) * eased));
      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [value, durationMs]);

  return (
    <span>
      {prefix}
      {display.toLocaleString(locale)}
      {suffix}
    </span>
  );
}

/**
 * Infinite pause-on-hover marquee ticker for WORKVERSE hubs & features.
 */
const DEFAULT_MARQUEE_ITEMS = [
  'Mumbai · BKC',
  'Reverse Recruitment',
  'Bandra West',
  'DeskShare Floor Maps',
  'Navi Mumbai · Vashi',
  'QR Access Passes',
  'Pune · Baner',
  'One Account · Two Marketplaces',
  'Hinjewadi Phase 1',
  'INR Pricing · IST',
];

export function HubMarquee({ items = DEFAULT_MARQUEE_ITEMS }: { items?: string[] }) {
  const track = [...items, ...items];
  return (
    <div
      className="group relative overflow-hidden border-y-2 border-ink bg-[#FFD43B] py-3"
      aria-label="Supported hubs and platform highlights"
    >
      <div className="flex w-max animate-[wv-marquee_28s_linear_infinite] items-center gap-8 group-hover:[animation-play-state:paused]">
        {track.map((label, idx) => (
          <span
            key={`${label}-${idx}`}
            className="inline-flex shrink-0 items-center gap-3 font-display text-xs font-extrabold uppercase tracking-[0.14em] text-ink sm:text-sm"
          >
            <span>{label}</span>
            <span className="h-2 w-2 rounded-full bg-[#1D4ED8]" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Holographic 3D tilt card with diagonal sheen sweep (ideal for QR Access Passes).
 */
export function HoloTiltCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 220, damping: 22 });
  const springY = useSpring(y, { stiffness: 220, damping: 22 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-7, 7]);
  const sheenX = useTransform(springX, [-0.5, 0.5], ['0%', '100%']);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d', perspective: 900 }}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
      <motion.div
        aria-hidden="true"
        style={{ left: sheenX }}
        className="pointer-events-none absolute -inset-y-10 -translate-x-1/2 w-24 rotate-12 bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-60 transition-opacity"
      />
    </motion.div>
  );
}
