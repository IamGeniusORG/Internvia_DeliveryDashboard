import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';

const TOAST_THEME = {
  success: {
    light: 'border-emerald-200 bg-white text-slate-900',
    dark: 'border-emerald-500/30 bg-[#181C27] text-white',
    iconWrap: 'bg-emerald-500/15 text-emerald-500',
    Icon: CheckCircle2,
  },
  warning: {
    light: 'border-amber-200 bg-white text-slate-900',
    dark: 'border-amber-500/30 bg-[#181C27] text-white',
    iconWrap: 'bg-amber-500/15 text-amber-500',
    Icon: AlertTriangle,
  },
  info: {
    light: 'border-blue-200 bg-white text-slate-900',
    dark: 'border-sky-500/30 bg-[#181C27] text-white',
    iconWrap: 'bg-sky-500/15 text-sky-500',
    Icon: Info,
  },
};

export const ToastContainer = ({ dark = false }) => {
  const { toasts, dismissToast } = useDashboard();

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-24 z-50 flex flex-col gap-2 md:inset-x-auto md:bottom-6 md:right-6 md:w-96"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const theme = TOAST_THEME[toast.tone] ?? TOAST_THEME.info;
        const { Icon } = theme;
        return (
          <div
            key={toast.id}
            className={`animate-toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-2xl ${
              dark ? theme.dark : theme.light
            }`}
          >
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${theme.iconWrap}`}
              aria-hidden="true"
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight">
                {toast.title}
              </p>
              <p
                className={`mt-0.5 text-xs leading-relaxed ${
                  dark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                dark
                  ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
