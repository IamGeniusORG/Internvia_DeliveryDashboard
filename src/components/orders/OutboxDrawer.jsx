import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { formatTime } from '@/utils/formatters';
import { EASE_SMOOTH } from '@/utils/motion';

const STATUS_STYLE = {
  queued: 'border-fp-amber/40 bg-fp-amber-tint text-fp-on-amber',
  synced: 'border-fp-emerald/35 bg-fp-emerald-tint text-fp-on-emerald',
  conflict: 'border-fp-crimson/45 bg-fp-crimson-tint text-fp-on-crimson-tint',
};

/**
 * Offline-First Weak-Signal Outbox Inspector Drawer.
 * Lets reviewers simulate basement/lift-lobby offline drops, queue actions in Dexie,
 * trigger an external conflict, and watch FIFO replay sync valid ops while isolating conflicts.
 */
export const OutboxDrawer = ({
  simulateOffline,
  outboxOps = [],
  onToggleOffline,
  onSyncNow,
  onSimulateConflict,
  onClearResolved,
  onClose,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const queuedOps = outboxOps.filter((o) => o.status === 'queued');
  const resolvedCount = outboxOps.length - queuedOps.length;
  const firstConflictCandidate = queuedOps.find((o) => !o.payload?.simulatedConflict);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Offline Outbox Inspector"
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-stretch sm:justify-end"
    >
      <motion.div
        initial={{ y: 40, opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.24, ease: EASE_SMOOTH }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-[24px] border-t border-fp-hairline bg-fp-card text-fp-text shadow-2xl sm:h-dvh sm:max-h-dvh sm:rounded-none sm:border-l sm:border-t-0"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 shrink-0 rounded-full bg-fp-outline sm:hidden" />
        <div className="flex items-center justify-between border-b border-fp-hairline px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                simulateOffline
                  ? 'bg-fp-amber-tint text-fp-on-amber'
                  : 'bg-fp-emerald-tint text-fp-on-emerald'
              }`}
            >
              {simulateOffline ? (
                <WifiOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Wifi className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <h3 className="text-[15px] font-bold text-fp-text">
                Offline Sync Outbox
              </h3>
              <p className="text-[11px] text-fp-muted">
                IndexedDB FIFO queue · {queuedOps.length} queued
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close outbox drawer"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Network simulator controls */}
        <div className="space-y-3 border-b border-fp-hairline bg-fp-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-bold text-fp-text">
                {simulateOffline ? 'Offline Mode Active' : 'Network Online'}
              </p>
              <p className="text-[11px] text-fp-muted">
                {simulateOffline
                  ? 'Actions queue in Dexie until reconnected'
                  : 'Simulate basement parking / weak signal drops'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={simulateOffline}
              onClick={onToggleOffline}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition-colors ${
                simulateOffline
                  ? 'border-fp-amber bg-fp-amber text-slate-950'
                  : 'border-fp-emerald/40 bg-fp-emerald-tint text-fp-on-emerald'
              }`}
            >
              {simulateOffline ? (
                <>
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Go Online</span>
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Go Offline</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={queuedOps.length === 0}
              onClick={onSyncNow}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-fp-crimson px-3 text-[12px] font-bold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync Now ({queuedOps.length})</span>
            </button>
            <button
              type="button"
              disabled={!firstConflictCandidate}
              onClick={() =>
                firstConflictCandidate && onSimulateConflict(firstConflictCandidate.opId)
              }
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-fp-amber/40 bg-fp-amber-tint px-3 text-[11px] font-bold text-fp-on-amber hover:bg-fp-amber/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simulate Conflict</span>
            </button>
          </div>
        </div>

        {/* Outbox Queue Log */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {outboxOps.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-fp-hairline bg-fp-surface p-8 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-fp-emerald" />
              <p className="mt-2 text-[13px] font-bold text-fp-text">
                Outbox is clean
              </p>
              <p className="mt-1 text-[11px] text-fp-muted">
                Toggle Offline Mode above, advance a couple of trips, then
                replay them back online.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {[...outboxOps].reverse().map((op) => (
                <li
                  key={op.id ?? op.opId}
                  className="rounded-2xl border border-fp-hairline bg-fp-surface p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-bold text-fp-text">
                        {op.action}
                        {op.orderId ? ` · #${op.orderId}` : ''}
                      </p>
                      <p className="tabular-nums text-[10px] text-fp-muted">
                        {formatTime(op.clientTimestamp)} · {op.opId.slice(-6)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        STATUS_STYLE[op.status] ?? STATUS_STYLE.queued
                      }`}
                    >
                      {op.status}
                    </span>
                  </div>
                  {op.payload?.simulatedConflict && op.status === 'queued' ? (
                    <p className="mt-1.5 rounded-lg bg-fp-amber-tint/70 px-2 py-1 text-[10px] font-semibold text-fp-on-amber">
                      Conflict armed — will be isolated cleanly on replay.
                    </p>
                  ) : null}
                  {op.errorReason ? (
                    <p className="mt-1.5 rounded-lg bg-fp-crimson-tint/70 px-2 py-1 text-[10px] font-semibold text-fp-on-crimson-tint">
                      {op.errorReason}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        {resolvedCount > 0 ? (
          <div className="safe-bottom-lg border-t border-fp-hairline p-4">
            <button
              type="button"
              onClick={onClearResolved}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-fp-hairline bg-fp-surface text-[12px] font-semibold text-fp-muted hover:text-fp-text"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear {resolvedCount} resolved log{resolvedCount === 1 ? '' : 's'}</span>
            </button>
          </div>
        ) : null}
      </motion.div>
    </motion.div>,
    document.body
  );
};
