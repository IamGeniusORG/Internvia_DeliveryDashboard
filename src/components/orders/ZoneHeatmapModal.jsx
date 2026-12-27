import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Flame, MapPin, Navigation, Users, X } from 'lucide-react';
import { EASE_SMOOTH } from '@/utils/motion';

const HEAT_STYLE = {
  hot: {
    fill: '#10B981',
    ring: 'rgba(16,185,129,0.28)',
    badge: 'border-fp-emerald/45 bg-fp-emerald-tint text-fp-on-emerald',
    label: 'High Demand',
  },
  warm: {
    fill: '#F59E0B',
    ring: 'rgba(245,158,11,0.25)',
    badge: 'border-fp-amber/45 bg-fp-amber-tint text-fp-on-amber',
    label: 'Balanced',
  },
  quiet: {
    fill: '#64748B',
    ring: 'rgba(100,116,139,0.2)',
    badge: 'border-fp-hairline bg-fp-high text-fp-muted',
    label: 'Quiet',
  },
};

/**
 * Zero-API-key dark SVG "Where to Park Next" Demand-to-Rider Heatmap modal.
 * Plots Kolkata micro-zones scored by (pending orders / active riders) minus travel distance.
 */
export const ZoneHeatmapModal = ({
  zones = [],
  currentZoneId,
  onSelectParkZone,
  onClose,
}) => {
  const [focusedId, setFocusedId] = useState(zones[0]?.id ?? currentZoneId);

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

  const bestZone = zones[0] ?? null;
  const focusedZone = zones.find((z) => z.id === focusedId) ?? bestZone;
  const isCurrentParked = focusedZone?.id === currentZoneId;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Where to Park Next demand heatmap"
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 36, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[24px] border border-fp-hairline bg-fp-card text-fp-text shadow-2xl sm:rounded-[24px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 shrink-0 rounded-full bg-fp-outline sm:hidden" />
        <div className="flex shrink-0 items-center justify-between border-b border-fp-hairline bg-fp-card px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fp-emerald-tint text-fp-on-emerald">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[15px] font-bold text-fp-text">
                Where to Park Next
              </h3>
              <p className="text-[11px] text-fp-muted">
                Live demand-to-rider saturation across Kolkata zones
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close heatmap"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="safe-bottom-lg flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {/* Best Spot Recommendation Banner */}
          {bestZone ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-fp-emerald/40 bg-fp-emerald-tint/60 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-fp-on-emerald">
                  Best Spot Right Now
                </p>
                <p className="truncate text-[14px] font-bold text-fp-text">
                  {bestZone.fullName} · Score {bestZone.heatScore}/100
                </p>
              </div>
              <span className="shrink-0 tabular-nums text-[12px] font-bold text-fp-on-emerald">
                ~{bestZone.expectedWaitMin}m to ping
              </span>
            </div>
          ) : null}

          {/* Interactive SVG Kolkata Demand Heatmap */}
          <div className="overflow-hidden rounded-2xl border border-fp-hairline bg-[#0B0E16] p-2">
            <svg
              viewBox="0 0 100 96"
              className="h-64 w-full sm:h-72"
              role="img"
              aria-label="Interactive Kolkata demand heatmap"
            >
              {/* Subtle grid lines */}
              {[20, 40, 60, 80].map((pos) => (
                <g key={pos} opacity="0.12">
                  <line x1={pos} y1="0" x2={pos} y2="96" stroke="#94A3B8" strokeWidth="0.3" />
                  <line x1="0" y1={pos} x2="100" y2={pos} stroke="#94A3B8" strokeWidth="0.3" />
                </g>
              ))}

              {/* Connecting arterial corridors */}
              <path
                d="M16 68 L36 48 L56 38 L74 28 M36 48 L20 32 M36 48 L46 16 M56 38 L84 64 M16 68 L34 82"
                fill="none"
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="0.8"
                strokeDasharray="2 2"
              />

              {/* Zone Heat Nodes */}
              {zones.map((zone) => {
                const style = HEAT_STYLE[zone.level] ?? HEAT_STYLE.quiet;
                const isSelected = focusedZone?.id === zone.id;
                const isCurrent = zone.id === currentZoneId;
                const radius = 5 + (zone.heatScore / 100) * 5;
                return (
                  <g
                    key={zone.id}
                    onClick={() => setFocusedId(zone.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={zone.mapX}
                      cy={zone.mapY}
                      r={radius + (isSelected ? 4 : 2.5)}
                      fill={style.ring}
                    />
                    <circle
                      cx={zone.mapX}
                      cy={zone.mapY}
                      r={radius}
                      fill={style.fill}
                      stroke={isSelected ? '#FFFFFF' : isCurrent ? '#E23744' : 'transparent'}
                      strokeWidth={isSelected ? '1.3' : '1.1'}
                    />
                    <text
                      x={zone.mapX}
                      y={zone.mapY + 0.8}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#07080C"
                      fontSize="3.4"
                      fontWeight="800"
                    >
                      {zone.heatScore}
                    </text>
                    <text
                      x={zone.mapX}
                      y={zone.mapY + radius + 4.4}
                      textAnchor="middle"
                      fill="#E2E8F0"
                      fontSize="3.2"
                      fontWeight="700"
                    >
                      {zone.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Focused Zone Inspector Card */}
          {focusedZone ? (
            <div className="rounded-2xl border border-fp-hairline bg-fp-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-[15px] font-bold text-fp-text">
                      {focusedZone.fullName}
                    </h4>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        HEAT_STYLE[focusedZone.level]?.badge ?? HEAT_STYLE.quiet.badge
                      }`}
                    >
                      {HEAT_STYLE[focusedZone.level]?.label}
                    </span>
                  </div>
                  <p className="mt-1 tabular-nums text-[12px] text-fp-muted">
                    {focusedZone.pendingCount} demand · {focusedZone.activeRiders} riders ·{' '}
                    {focusedZone.ordersPerRider}x ratio · {focusedZone.travelKm} km away
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isCurrentParked}
                  onClick={() => {
                    onSelectParkZone(focusedZone.id);
                    onClose();
                  }}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-fp-crimson px-4 text-[12px] font-bold text-white hover:bg-brand-hover disabled:cursor-default disabled:bg-fp-emerald-tint disabled:text-fp-on-emerald"
                >
                  {isCurrentParked ? (
                    <>
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Parked Here</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Move / Park Here</span>
                    </>
                  )}
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-fp-card p-2">
                  <p className="text-[10px] text-fp-muted">Est. Wait</p>
                  <p className="tabular-nums text-[14px] font-bold text-fp-text">
                    ~{focusedZone.expectedWaitMin}m
                  </p>
                </div>
                <div className="rounded-xl bg-fp-card p-2">
                  <p className="text-[10px] text-fp-muted">Live Queue</p>
                  <p className="tabular-nums text-[14px] font-bold text-fp-emerald">
                    {focusedZone.livePendingCount} live
                  </p>
                </div>
                <div className="rounded-xl bg-fp-card p-2">
                  <p className="inline-flex items-center gap-1 text-[10px] text-fp-muted">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    Riders
                  </p>
                  <p className="tabular-nums text-[14px] font-bold text-fp-text">
                    {focusedZone.activeRiders}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
};
