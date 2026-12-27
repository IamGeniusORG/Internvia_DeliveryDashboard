import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Fuel, Gauge, Home, RotateCcw, Wallet, X } from 'lucide-react';
import { DEFAULT_RIDER_SETTINGS } from '@/domain/profit';
import { KOLKATA_ZONES } from '@/domain/zones';
import { EASE_SMOOTH } from '@/utils/motion';

/**
 * Rider Bike Profile, Fuel Burn & "Heading Home / Return Zone" Preferences sheet.
 * Persisted live to Dexie FleetPulseDB.settings so every order re-scores immediately.
 */
export const RiderSettingsModal = ({ settings, onSave, onClose }) => {
  const [draft, setDraft] = useState({ ...DEFAULT_RIDER_SETTINGS, ...settings });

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

  const updateField = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = (event) => {
    event.preventDefault();
    onSave(draft);
    onClose();
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_RIDER_SETTINGS });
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
      aria-label="Bike and True Profit settings"
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.form
        initial={{ y: 40, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSave}
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border border-fp-hairline bg-fp-card text-fp-text shadow-2xl sm:rounded-[24px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 shrink-0 rounded-full bg-fp-outline sm:hidden" />
        <div className="flex shrink-0 items-center justify-between border-b border-fp-hairline bg-fp-card px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fp-crimson-tint text-fp-crimson">
              <Fuel className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-[15px] font-bold text-fp-text">
                Bike &amp; Profit Engine
              </h3>
              <p className="text-[11px] text-fp-muted">
                Live fuel math, ₹/hr target &amp; return bias
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bike settings"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
          {/* Heading Home / Return Zone Bias */}
          <div className="rounded-2xl border border-fp-hairline bg-fp-surface p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Home className="h-4 w-4 shrink-0 text-fp-emerald" aria-hidden="true" />
                <div>
                  <p className="text-[13px] font-bold text-fp-text">
                    Heading Home Bias
                  </p>
                  <p className="text-[11px] text-fp-muted">
                    Penalize dead-end return trips
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(draft.returnZoneBiasEnabled)}
                onClick={() =>
                  updateField('returnZoneBiasEnabled', !draft.returnZoneBiasEnabled)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  draft.returnZoneBiasEnabled ? 'bg-fp-emerald' : 'bg-fp-high'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    draft.returnZoneBiasEnabled ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
            <label className="mt-3 block">
              <span className="mb-1 block text-[11px] font-semibold text-fp-muted">
                Preferred Return Zone
              </span>
              <select
                value={draft.returnZoneId}
                onChange={(e) => updateField('returnZoneId', e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-card px-3 text-base font-semibold text-fp-text outline-none focus:border-fp-emerald sm:text-[13px]"
              >
                {KOLKATA_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.fullName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Mileage Slider */}
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-fp-text">
                <Gauge className="h-3.5 w-3.5 text-fp-amber" aria-hidden="true" />
                Bike Mileage
              </span>
              <span className="tabular-nums font-bold text-fp-amber">
                {draft.mileageKmpl} km/L
              </span>
            </div>
            <input
              type="range"
              min="20"
              max="85"
              step="1"
              value={draft.mileageKmpl}
              onChange={(e) => updateField('mileageKmpl', Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-fp-crimson"
            />
          </label>

          {/* Fuel Price & Wear */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-fp-muted">
                Petrol Price (₹/L)
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max="200"
                step="1"
                value={draft.fuelPricePerLiter}
                onChange={(e) =>
                  updateField('fuelPricePerLiter', Math.max(0, Number(e.target.value) || 0))
                }
                className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-surface px-3 tabular-nums text-base font-bold text-fp-text outline-none focus:border-fp-crimson sm:text-[13px]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-fp-muted">
                Wear &amp; Tear (₹/km)
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max="10"
                step="0.1"
                value={draft.wearCostPerKm}
                onChange={(e) =>
                  updateField('wearCostPerKm', Math.max(0, Number(e.target.value) || 0))
                }
                className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-surface px-3 tabular-nums text-base font-bold text-fp-text outline-none focus:border-fp-crimson sm:text-[13px]"
              />
            </label>
          </div>

          {/* Target Hourly & COD Cap */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-fp-muted">
                Target Rate (₹/hr)
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="50"
                max="600"
                step="10"
                value={draft.targetHourlyRate}
                onChange={(e) =>
                  updateField('targetHourlyRate', Math.max(50, Number(e.target.value) || 140))
                }
                className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-surface px-3 tabular-nums text-base font-bold text-fp-text outline-none focus:border-fp-crimson sm:text-[13px]"
              />
            </label>
            <label className="block">
              <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-fp-muted">
                <Wallet className="h-3 w-3" aria-hidden="true" />
                COD Float Cap (₹)
              </span>
              <input
                type="number"
                inputMode="numeric"
                min="500"
                max="10000"
                step="100"
                value={draft.dailyDepositCap}
                onChange={(e) =>
                  updateField('dailyDepositCap', Math.max(500, Number(e.target.value) || 2000))
                }
                className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-surface px-3 tabular-nums text-base font-bold text-fp-text outline-none focus:border-fp-crimson sm:text-[13px]"
              />
            </label>
          </div>
        </div>

        <div className="safe-bottom-lg flex shrink-0 items-center gap-2.5 border-t border-fp-hairline p-4">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-fp-hairline bg-fp-surface px-3.5 text-[12px] font-semibold text-fp-muted hover:text-fp-text"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Defaults</span>
          </button>
          <button
            type="submit"
            className="min-h-[44px] flex-1 rounded-xl bg-fp-crimson text-[13px] font-bold text-white hover:bg-brand-hover"
          >
            Save &amp; Re-Score Orders
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body
  );
};
