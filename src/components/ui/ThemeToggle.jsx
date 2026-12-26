import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';

/**
 * Dedicated global Dark / Light mode toggle button used across every portal.
 * Triggers a smooth expanding circular ripple from the clicked button via
 * View Transitions API + spring-rotating Sun/Moon icon morph.
 */
export const ThemeToggle = ({ variant = 'surface', className = '' }) => {
  const { theme, toggleTheme } = useDashboard();
  const isDark = theme === 'dark';

  const variantClasses = {
    hero:
      'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-black/45 text-white backdrop-blur-md transition-all hover:scale-105 hover:border-amber-300/70 hover:bg-black/65',
    cockpit:
      'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-card text-fp-muted transition-all hover:scale-105 hover:border-fp-amber/50 hover:text-fp-amber',
    storefront:
      'inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-2 text-slate-700 transition-all hover:scale-105 hover:border-brand/40 hover:text-brand dark:border-white/[0.08] dark:bg-[#171B26] dark:text-amber-300 dark:hover:border-amber-400/50',
    surface:
      'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-card text-fp-text transition-all hover:scale-105 hover:border-fp-amber/50 hover:text-fp-amber',
  };

  const label = isDark ? 'Theme: Switch to Light' : 'Theme: Switch to Dark';
  const moonColorClass =
    variant === 'hero' ? 'text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.45)]' : 'text-slate-700 dark:text-slate-200';

  return (
    <button
      type="button"
      onClick={(event) => toggleTheme(event)}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={`group relative overflow-hidden ${variantClasses[variant] ?? variantClasses.surface} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="sun"
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center justify-center"
          >
            <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={{ rotate: 90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center justify-center"
          >
            <Moon className={`h-4 w-4 ${moonColorClass}`} aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
};
