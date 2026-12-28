import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Crown,
  Gift,
  Heart,
  Share2,
  Sparkles,
  Star,
  Ticket,
  Trophy,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  evaluateTasksProgress,
  formatExpiryCountdown,
  generateOneTimeVoucher,
} from '@/domain/rewardsTasks';
import { saveTaskVoucher } from '@/db/fleetDb';
import { EASE_SMOOTH } from '@/utils/motion';

const TASK_STYLES = {
  'first-bite': {
    Icon: UtensilsCrossed,
    iconBox: 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/35',
    badge: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
    bar: 'bg-gradient-to-r from-rose-500 to-orange-400',
    glow: 'hover:border-rose-400/45',
  },
  'heart-curator': {
    Icon: Heart,
    iconBox: 'bg-fuchsia-500/20 text-fuchsia-300 ring-1 ring-fuchsia-400/35',
    badge: 'border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-200',
    bar: 'bg-gradient-to-r from-fuchsia-500 to-pink-400',
    glow: 'hover:border-fuchsia-400/45',
  },
  'social-foodie': {
    Icon: Share2,
    iconBox: 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/35',
    badge: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
    bar: 'bg-gradient-to-r from-sky-500 to-cyan-400',
    glow: 'hover:border-sky-400/45',
  },
  'food-explorer': {
    Icon: Compass,
    iconBox: 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35',
    badge: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
    bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    glow: 'hover:border-emerald-400/45',
  },
  'verified-critic': {
    Icon: Star,
    iconBox: 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35',
    badge: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
    bar: 'bg-gradient-to-r from-amber-500 to-yellow-300',
    glow: 'hover:border-amber-400/45',
  },
  'streak-legend': {
    Icon: Crown,
    iconBox: 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/45',
    badge: 'border-violet-400/45 bg-violet-500/20 text-violet-200',
    bar: 'bg-gradient-to-r from-violet-500 via-fuchsia-400 to-amber-300',
    glow: 'hover:border-violet-400/55',
  },
};

export const CraveTasksModal = ({
  stats,
  vouchers = [],
  onApplyVoucher,
  onClose,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [justClaimed, setJustClaimed] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [activeTab, setActiveTab] = useState('tasks');

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const tick = window.setInterval(() => setNowMs(Date.now()), 30000);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.clearInterval(tick);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const tasks = evaluateTasksProgress(stats, vouchers);
  const completedCount = tasks.filter((t) => t.completed).length;
  const overallPct = Math.round((completedCount / tasks.length) * 100);
  const claimableCount = tasks.filter((t) => t.claimable).length;
  const activeVouchers = vouchers.filter(
    (v) => !v.used && new Date(v.expiresAt).getTime() > nowMs
  );

  const handleClaim = async (task) => {
    const fresh = generateOneTimeVoucher(task, Date.now());
    let saved = fresh;
    try {
      saved = await saveTaskVoucher(fresh);
    } catch {
      // Non-fatal fallback
    }
    setJustClaimed(saved);
  };

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="crave Quests & One-Time Codes"
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 36, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.24, ease: EASE_SMOOTH }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] border border-white/10 bg-[#0D1017] text-white shadow-[0_30px_90px_rgba(0,0,0,0.8)] sm:rounded-[26px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 shrink-0 rounded-full bg-white/25 sm:hidden" />

        {/* Atmospheric Gradient Header */}
        <div className="relative shrink-0 overflow-hidden border-b border-white/[0.08] bg-gradient-to-br from-[#1B1426] via-[#121622] to-[#0D1017] px-5 py-4 sm:px-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-amber-500/20 blur-3xl"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                  crave <span className="italic text-amber-300">Quests</span> &amp; Vault
                </h3>
                <p className="text-[11px] text-slate-300">
                  Real activity unlocks single-use food discount codes
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close rewards modal"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 transition-colors hover:bg-brand hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Compact Progress Summary Strip */}
          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 backdrop-blur-md">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-200">
                  {completedCount} of {tasks.length} Quests Completed
                </span>
                <span className="tabular-nums text-amber-300">{overallPct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-rose-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 tabular-nums text-[10px] font-extrabold text-emerald-300">
              {activeVouchers.length} Active Code{activeVouchers.length === 1 ? '' : 's'}
            </span>
          </div>

          {/* Segmented Sub-tabs */}
          <div className="relative mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('tasks')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'tasks'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quests ({tasks.length})</span>
              {claimableCount > 0 ? (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 tabular-nums text-[9px] font-extrabold text-white">
                  {claimableCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vault')}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'vault'
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>My Vault ({activeVouchers.length})</span>
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="fp-scrollbar safe-bottom-lg flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {justClaimed ? (
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-2xl border border-amber-400/60 bg-gradient-to-br from-amber-500/20 via-rose-500/15 to-[#171B26] p-4 text-center shadow-lg"
            >
              <p className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                One-Time Food Voucher Unlocked!
              </p>
              <p className="mt-1.5 font-mono text-2xl font-black tracking-wider text-white">
                {justClaimed.code}
              </p>
              <p className="mt-0.5 text-xs font-bold text-emerald-300">
                {justClaimed.label} · Min ₹{justClaimed.minSubtotal} food · {formatExpiryCountdown(justClaimed.expiresAt, nowMs)}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(justClaimed.code)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-bold hover:bg-white/20"
                >
                  {copiedCode === justClaimed.code ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCode === justClaimed.code ? 'Copied!' : 'Copy Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApplyVoucher?.(justClaimed.code);
                    onClose();
                  }}
                  className="min-h-[40px] flex-1 rounded-xl bg-fp-crimson text-xs font-extrabold text-white hover:bg-brand-hover"
                >
                  Apply in Cart →
                </button>
              </div>
            </motion.div>
          ) : null}

          {activeTab === 'tasks' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {tasks.map((task) => {
                const style = TASK_STYLES[task.id] ?? TASK_STYLES['first-bite'];
                const Icon = style.Icon;
                const isVip = task.id === 'streak-legend';
                return (
                  <article
                    key={task.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-2xl border p-4 transition-all ${
                      task.claimable
                        ? 'border-amber-400/60 bg-gradient-to-br from-amber-500/12 via-[#151926] to-[#12151E] shadow-lg shadow-amber-950/20'
                        : isVip
                          ? 'border-violet-500/35 bg-gradient-to-br from-violet-950/40 via-[#141724] to-[#11141E]'
                          : task.claimed
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : `border-white/[0.08] bg-[#141824] ${style.glow}`
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2.5">
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconBox}`}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${style.badge}`}>
                          {task.rewardHint}
                        </span>
                      </div>
                      <h4 className="mt-3 text-sm font-extrabold text-white">{task.title}</h4>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{task.desc}</p>
                    </div>

                    <div className="mt-3.5 border-t border-dashed border-white/10 pt-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                            style={{ width: `${task.pct}%` }}
                          />
                        </div>
                        <span className="shrink-0 tabular-nums text-[11px] font-extrabold text-slate-200">
                          {task.current}/{task.target}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-slate-400">
                        <span>Min ₹{task.minSubtotal} food</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {task.ttlHours}h valid
                        </span>
                      </div>

                      {task.claimable ? (
                        <button
                          type="button"
                          onClick={() => handleClaim(task)}
                          className="mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Claim One-Time Code →</span>
                        </button>
                      ) : task.voucher ? (
                        <div className="mt-2.5 flex items-center justify-between rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-bold text-emerald-300">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {task.voucher.code}
                          </span>
                          <span>
                            {task.voucher.used
                              ? 'Used'
                              : formatExpiryCountdown(task.voucher.expiresAt, nowMs)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : vouchers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#141824] p-8 text-center">
              <Ticket className="mx-auto h-9 w-9 text-slate-500" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-white">Your voucher vault is empty</p>
              <p className="mt-1 text-xs text-slate-400">
                Complete any quest under <strong>Quests</strong> to reveal your first single-use food discount code.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {vouchers.map((v) => {
                const expired = new Date(v.expiresAt).getTime() <= nowMs;
                const usable = !v.used && !expired;
                return (
                  <div
                    key={v.code}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${
                      usable
                        ? 'border-emerald-500/40 bg-gradient-to-r from-emerald-500/12 to-[#141824]'
                        : 'border-white/[0.08] bg-[#141824] opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-base font-black tracking-wide text-white">
                        {v.code}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-300">
                        {v.label} · Min ₹{v.minSubtotal} · {v.taskTitle}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {v.used ? 'Redeemed (one-time)' : formatExpiryCountdown(v.expiresAt, nowMs)}
                      </p>
                    </div>
                    {usable ? (
                      <button
                        type="button"
                        onClick={() => {
                          onApplyVoucher?.(v.code);
                          onClose();
                        }}
                        className="shrink-0 rounded-xl bg-fp-crimson px-3.5 py-2 text-xs font-extrabold text-white hover:bg-brand-hover"
                      >
                        Use Now
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-300">
                        {v.used ? 'Used' : 'Expired'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <p className="pt-1 text-center text-[10px] text-slate-400">
            All Quest codes &amp; flat discounts apply strictly to the <strong className="text-slate-200">main food order total</strong> — delivery fee, GST, and rider tip are never discounted.
          </p>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
};
