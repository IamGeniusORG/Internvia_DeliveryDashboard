import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const SPLASH_DURATION_MS = 1280;
const REDUCED_SPLASH_MS = 180;

const SPARK_DOTS = [
  { id: 's1', x: -58, y: -38, size: 4, delay: 0.28, color: '#FFD166' },
  { id: 's2', x: 62, y: -26, size: 3.5, delay: 0.34, color: '#FF6B78' },
  { id: 's3', x: -46, y: 48, size: 3, delay: 0.38, color: '#10B981' },
  { id: 's4', x: 54, y: 42, size: 4, delay: 0.42, color: '#FFD166' },
];

/**
 * Refined ~1.28s flagship launch animation shown once on app boot.
 * Features a drawing orbital arc, specular sheen sweep across the crave/FleetPulse
 * emblem, radiant spark twinkle, thin progress hairline, and tap-to-skip.
 */
export const LaunchSplash = () => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const ms = prefersReduced ? REDUCED_SPLASH_MS : SPLASH_DURATION_MS;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timerId = window.setTimeout(() => {
      setVisible(false);
    }, ms);

    return () => {
      window.clearTimeout(timerId);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      document.body.style.overflow = '';
    }
  }, [visible]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="launch-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.045, filter: 'blur(6px)' }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setVisible(false)}
          role="status"
          aria-live="polite"
          aria-label="Loading crave and FleetPulse"
          className="fixed inset-0 z-[10000] flex min-h-dvh w-full cursor-pointer select-none flex-col items-center justify-center overflow-hidden bg-[#07080C] px-6 text-white"
        >
          {/* Ambient radial crimson + amber glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0.22, 0.55, 0.38], scale: [0.85, 1.08, 1] }}
            transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="pointer-events-none absolute h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(226,55,68,0.34)_0%,rgba(245,158,11,0.12)_45%,transparent_72%)] blur-3xl sm:h-[420px] sm:w-[420px]"
          />

          {/* Center Emblem Stage */}
          <div className="relative flex items-center justify-center">
            {/* Expanding sonar pulse ring */}
            <motion.span
              initial={{ opacity: 0.6, scale: 0.85 }}
              animate={{ opacity: 0, scale: 2.05 }}
              transition={{ duration: 1.05, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
              className="pointer-events-none absolute h-24 w-24 rounded-full border border-[#E23744]/55"
            />

            {/* Precision SVG orbital arc drawing smoothly around logo */}
            <svg
              viewBox="0 0 132 132"
              className="pointer-events-none absolute h-[132px] w-[132px] -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="66"
                cy="66"
                r="60"
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="1.2"
              />
              <motion.circle
                cx="66"
                cy="66"
                r="60"
                fill="none"
                stroke="url(#splash-arc-grad)"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.92, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              />
              <defs>
                <linearGradient id="splash-arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E23744" />
                  <stop offset="55%" stopColor="#FFD166" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
            </svg>

            {/* Micro-sparks radiating outward */}
            {SPARK_DOTS.map((dot) => (
              <motion.span
                key={dot.id}
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0, 1.15, 0.4],
                  x: dot.x,
                  y: dot.y,
                }}
                transition={{ duration: 0.72, delay: dot.delay, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  width: dot.size,
                  height: dot.size,
                  backgroundColor: dot.color,
                  boxShadow: `0 0 10px ${dot.color}`,
                }}
                className="pointer-events-none absolute rounded-full"
              />
            ))}

            {/* Glossy App Icon Tile with diagonal specular shimmer */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="relative flex h-[84px] w-[84px] items-center justify-center overflow-hidden rounded-[22px] bg-gradient-to-br from-[#F04754] via-[#E23744] to-[#B91C28] shadow-[0_18px_46px_rgba(226,55,68,0.45),inset_0_1px_1px_rgba(255,255,255,0.35)]"
            >
              {/* Glass sheen sweep */}
              <motion.span
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: '160%' }}
                transition={{ duration: 0.78, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 w-10 -skew-x-[20deg] bg-gradient-to-r from-transparent via-white/45 to-transparent"
              />

              {/* Italic serif brand 'c' matching favicon.svg */}
              <span
                className="relative -ml-2 -mt-1 font-display text-[56px] font-bold italic leading-none text-white drop-shadow-sm"
                aria-hidden="true"
              >
                c
              </span>

              {/* Radiant 4-point golden spark */}
              <motion.svg
                viewBox="0 0 24 24"
                initial={{ scale: 0, rotate: -70, opacity: 0 }}
                animate={{ scale: [0, 1.25, 1], rotate: 0, opacity: 1 }}
                transition={{ duration: 0.56, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-3.5 top-3 h-5 w-5 drop-shadow-[0_0_8px_rgba(255,209,102,0.8)]"
                aria-hidden="true"
              >
                <path
                  d="M12 2L14.2 9.2L21.5 11.5L14.2 13.8L12 21L9.8 13.8L2.5 11.5L9.8 9.2Z"
                  fill="#FFD166"
                />
              </motion.svg>
            </motion.div>
          </div>

          {/* Wordmark Lockup */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-7 flex flex-col items-center text-center"
          >
            <p className="font-display text-[30px] font-bold lowercase italic leading-none tracking-tight text-white">
              crave
              <span className="ml-1 align-super font-sans text-xs not-italic text-[#FFD166]">
                ✦
              </span>
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.26em] text-slate-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
              FleetPulse Rider OS
            </p>
          </motion.div>

          {/* Ultra-slim luminous progress bar */}
          <div className="relative mt-7 h-[2px] w-36 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.98, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full rounded-full bg-gradient-to-r from-[#E23744] via-[#FFD166] to-[#10B981]"
            />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
