import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  RotateCcw,
  X,
} from 'lucide-react';
import { formatCoordsPair } from '@/utils/geo';
import { EASE_SMOOTH } from '@/utils/motion';
import { useDashboard } from '@/hooks/useDashboard';

/**
 * Interactive GPS Location trigger & popover matching the hero / cockpit dark theme.
 * Tapping the pin button immediately detects the user's real browser GPS location
 * (reverse-geocoded via free OpenStreetMap Nominatim) and opens the exact-location card.
 */
export const LocationTrigger = ({ variant = 'hero' }) => {
  const {
    zones,
    selectedZone,
    setSelectedZoneId,
    liveLocation,
    isLocatingGps,
    gpsError,
    detectLiveLocation,
    clearLiveLocation,
  } = useDashboard();

  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return undefined;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  const displayLabel = liveLocation
    ? liveLocation.label
    : variant === 'cockpit'
      ? 'Use GPS'
      : 'Locate me';

  const coordsText = liveLocation
    ? formatCoordsPair(liveLocation.lat, liveLocation.lng)
    : '';

  const mapsUrl = liveLocation
    ? `https://www.google.com/maps?q=${liveLocation.lat},${liveLocation.lng}`
    : null;

  const handlePrimaryTap = () => {
    setOpen(true);
    if (!isLocatingGps) {
      detectLiveLocation();
    }
  };

  const handleCopyCoords = async () => {
    if (!liveLocation) return;
    const text = `${liveLocation.lat.toFixed(6)}, ${liveLocation.lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const buttonClass =
    variant === 'cockpit'
      ? 'inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-fp-hairline bg-fp-card px-3 py-1 text-[12px] font-semibold text-fp-text transition-colors hover:border-fp-crimson/50 hover:bg-fp-card-high'
      : 'group inline-flex min-h-[40px] max-w-[230px] items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3 text-xs font-medium text-white/95 backdrop-blur-md transition-all hover:border-brand/60 hover:bg-black/55 sm:max-w-[300px] sm:text-sm';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handlePrimaryTap}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Tap to detect your exact GPS location"
        className={buttonClass}
      >
        <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
          {isLocatingGps ? (
            <Loader2
              className="h-4 w-4 animate-spin text-amber-300"
              aria-hidden="true"
            />
          ) : liveLocation ? (
            <>
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/50"
                aria-hidden="true"
              />
              <LocateFixed
                className="relative h-4 w-4 text-emerald-400"
                aria-hidden="true"
              />
            </>
          ) : (
            <MapPin
              className="h-4 w-4 text-brand transition-transform group-hover:scale-110"
              aria-hidden="true"
            />
          )}
        </span>
        <span className="truncate">
          {isLocatingGps ? 'Locating GPS…' : displayLabel}
        </span>
        {liveLocation && !isLocatingGps ? (
          <span
            className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 sm:inline-flex"
            aria-label="GPS active"
          />
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_SMOOTH }}
            role="dialog"
            aria-label="Your exact GPS location"
            className="fixed left-3 right-3 top-16 z-50 rounded-2xl border border-fp-hairline bg-fp-card/95 p-4 text-fp-text shadow-2xl backdrop-blur-xl sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2.5 sm:w-[340px]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isLocatingGps
                      ? 'bg-fp-amber-tint text-fp-on-amber'
                      : liveLocation
                        ? 'bg-fp-emerald-tint text-fp-on-emerald'
                        : 'bg-fp-card-high text-fp-muted'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isLocatingGps
                        ? 'animate-pulse bg-fp-amber'
                        : liveLocation
                          ? 'animate-pulse bg-fp-emerald'
                          : 'bg-brand'
                    }`}
                  />
                  {isLocatingGps
                    ? 'Acquiring GPS'
                    : liveLocation
                      ? 'Exact GPS Live'
                      : 'Location Needed'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close location popup"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-fp-muted transition-colors hover:bg-fp-card-high hover:text-fp-text"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {liveLocation ? (
              <div className="mt-3 rounded-xl border border-fp-emerald/30 bg-fp-emerald-tint/60 p-3">
                <p className="text-sm font-bold text-fp-text">
                  {liveLocation.label}
                </p>
                <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-fp-muted">
                  {liveLocation.fullAddress}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-fp-text">
                  <span className="rounded-md bg-fp-card px-2 py-0.5 font-mono tabular-nums text-fp-on-emerald ring-1 ring-fp-emerald/25">
                    {coordsText}
                  </span>
                  {liveLocation.accuracy > 0 ? (
                    <span className="rounded-md bg-fp-card px-2 py-0.5 tabular-nums text-fp-muted">
                      ±{liveLocation.accuracy}m
                    </span>
                  ) : null}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCoords}
                    className="inline-flex min-h-[32px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-fp-hairline bg-fp-card px-2.5 text-[11px] font-semibold text-fp-text transition-colors hover:bg-fp-card-high"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy GPS</span>
                      </>
                    )}
                  </button>
                  {mapsUrl ? (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[32px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 text-[11px] font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/25 dark:text-emerald-200"
                    >
                      <span>Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-fp-hairline bg-fp-surface p-3">
                <p className="text-sm font-bold text-fp-text">
                  Enable GPS location
                </p>
                <p className="mt-1 text-[11px] text-fp-muted">
                  Allow browser location access to lock onto your exact GPS coordinates and street address.
                </p>
              </div>
            )}

            {gpsError ? (
              <p className="mt-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                {gpsError}
              </p>
            ) : null}

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={detectLiveLocation}
                disabled={isLocatingGps}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-3 text-xs font-bold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {isLocatingGps ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Detecting GPS…</span>
                  </>
                ) : (
                  <>
                    <LocateFixed className="h-3.5 w-3.5" />
                    <span>{liveLocation ? 'Refresh Exact GPS' : 'Use My Exact GPS'}</span>
                  </>
                )}
              </button>
              {liveLocation ? (
                <button
                  type="button"
                  onClick={clearLiveLocation}
                  title="Clear GPS and use selected zone"
                  aria-label="Clear GPS location"
                  className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-surface text-fp-muted transition-colors hover:bg-fp-card-high hover:text-fp-text"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div className="mt-3 border-t border-fp-hairline pt-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-fp-muted">
                Or switch delivery zone
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {zones.map((zone) => {
                  const active = !liveLocation && zone.id === selectedZone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        setSelectedZoneId(zone.id);
                        if (liveLocation) clearLiveLocation();
                        setOpen(false);
                      }}
                      className={`truncate rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-brand/50 bg-brand/15 text-brand dark:text-white'
                          : 'border-fp-hairline bg-fp-surface text-fp-text hover:bg-fp-card-high'
                      }`}
                    >
                      {zone.name.replace(', Kolkata', '')}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
