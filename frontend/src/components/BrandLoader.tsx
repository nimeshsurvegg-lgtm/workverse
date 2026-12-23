import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Snowflake, Sparkles } from 'lucide-react';

interface BrandLoaderProps {
  /** Minimum display duration in ms on initial boot */
  durationMs?: number;
}

export function BrandLoader({ durationMs = 650 }: BrandLoaderProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="workverse-loader"
          role="status"
          aria-live="polite"
          aria-label="Loading WORKVERSE"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAF6EE] px-6"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(16, 24, 40, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 24, 40, 0.05) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        >
          {/* Animated Logo Tile + Orbiting Accents */}
          <div className="relative flex h-28 w-28 items-center justify-center">
            <motion.span
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 rounded-3xl border-2 border-dashed border-ink/25"
            />
            <motion.span
              aria-hidden="true"
              animate={{ scale: [1, 1.35, 1], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-2 border-ink bg-[#1D4ED8]"
            />
            <motion.span
              aria-hidden="true"
              animate={{ scale: [1, 1.25, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 1.4, delay: 0.45, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-1 -left-1 h-3.5 w-3.5 rounded-full border-2 border-ink bg-[#2DD4BF]"
            />

            <motion.div
              initial={{ scale: 0.72, rotate: -10, opacity: 0 }}
              animate={{ scale: [0.96, 1.05, 1], rotate: 0, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-20 w-20 items-center justify-center rounded-2xl border-[3px] border-ink bg-[#FFD43B] shadow-[5px_5px_0_#101828]"
            >
              <motion.div
                animate={{ rotate: [0, 18, -12, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Sparkles className="h-9 w-9 text-ink" strokeWidth={2.5} />
              </motion.div>
            </motion.div>
          </div>

          {/* Wordmark */}
          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.14, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 text-center"
          >
            <p className="inline-flex items-center gap-1.5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              <Snowflake className="h-5 w-5 text-[#93C5FD]" aria-hidden="true" />
              <span>WORK<span className="text-[#1D4ED8]">VERSE</span></span>
              <Snowflake className="h-5 w-5 text-[#93C5FD]" aria-hidden="true" />
            </p>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
              Talent · Workspaces · Winter Edition
            </p>
          </motion.div>

          {/* Animated Progress Bar */}
          <div className="mt-6 h-3 w-56 overflow-hidden rounded-full border-2 border-ink bg-white shadow-[3px_3px_0_#101828]">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: Math.max(0.6, durationMs / 1000 - 0.18), ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full"
              style={{
                background: 'linear-gradient(90deg, #1D4ED8 0%, #2DD4BF 55%, #FFD43B 100%)',
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
