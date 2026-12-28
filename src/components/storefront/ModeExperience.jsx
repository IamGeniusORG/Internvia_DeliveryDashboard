import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { EASE_SMOOTH } from '@/utils/motion';

const DINING_COLLECTIONS = [
  {
    id: 'dining-heritage',
    label: 'Fine heritage dining',
    image: '/images/dish-mutton-biryani.jpg',
    minRating: 4.6,
    offersOnly: false,
    pureVeg: false,
  },
  {
    id: 'dining-cafes',
    label: 'Must visit cafes',
    image: '/images/dish-pancake.jpg',
    minRating: 0,
    offersOnly: false,
    pureVeg: true,
  },
  {
    id: 'dining-thalis',
    label: 'Family dining classics',
    image: '/images/dish-thali.jpg',
    minRating: 4.4,
    offersOnly: false,
    pureVeg: false,
  },
  {
    id: 'dining-italian',
    label: 'Artisan Italian & pasta',
    image: '/images/dish-pasta.jpg',
    minRating: 4.5,
    offersOnly: false,
    pureVeg: false,
  },
];

const NIGHTLIFE_COLLECTIONS = [
  {
    id: 'night-pubs',
    label: 'Best pubs & bars',
    image: '/images/dish-sushi.jpg',
    minRating: 4.2,
    offersOnly: true,
    pureVeg: false,
  },
  {
    id: 'night-ramen',
    label: 'After-hours ramen & wok',
    image: '/images/dish-jp-ramen.jpg',
    minRating: 4.5,
    offersOnly: false,
    pureVeg: false,
  },
  {
    id: 'night-sweets',
    label: 'Midnight sweet cravings',
    image: '/images/hero-cake.jpg',
    minRating: 0,
    offersOnly: false,
    pureVeg: true,
  },
  {
    id: 'night-grills',
    label: 'Rooftop grills & tacos',
    image: '/images/dish-tacos.jpg',
    minRating: 0,
    offersOnly: true,
    pureVeg: false,
  },
];

const TABLE_SLOTS = ['7:00 PM', '7:45 PM', '8:30 PM', '9:15 PM'];
const GUESTLIST_SLOTS = ['9:30 PM', '10:30 PM', '11:30 PM', '12:30 AM'];

export const CollectionsSection = ({
  zoneShort,
  restaurants = [],
  storeTab = 'Dining Out',
  activeId,
  onSelect,
  onResetAll,
}) => {
  const isNightlife = storeTab === 'Nightlife';
  const collectionList = isNightlife ? NIGHTLIFE_COLLECTIONS : DINING_COLLECTIONS;
  const modeRestaurants = restaurants.filter((rest) =>
    Array.isArray(rest.categories) ? rest.categories.includes(storeTab) : true
  );

  return (
    <section className="w-full px-4 pt-6 sm:px-6 lg:px-10 xl:px-14">
      <div className="flex flex-wrap items-end justify-between gap-2">
      <div
        key={`col-head-${storeTab}`}
      >
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, ease: EASE_SMOOTH }}
        >
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {isNightlife ? (
              <>
                Nightlife <span className="italic text-fuchsia-400">Curations</span>
              </>
            ) : (
              <>
                Dining <span className="italic text-amber-400">Collections</span>
              </>
            )}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            {isNightlife
              ? `Explore curated pubs, lounges, late-night ramen & midnight spots in ${zoneShort}`
              : `Explore heritage dining, cozy cafes, family classics & Italian tables in ${zoneShort}`}
          </p>
        </motion.div>
      </div>
        <button
          type="button"
          onClick={onResetAll}
          className={`inline-flex items-center gap-0.5 text-xs font-semibold hover:underline sm:text-sm ${
            isNightlife
              ? 'text-fuchsia-500 dark:text-fuchsia-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          <span>All {isNightlife ? 'nightlife' : 'dining'} in {zoneShort}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div
        key={`col-grid-${storeTab}`}
        className="no-scrollbar mt-5 grid grid-flow-col auto-cols-[72%] gap-3.5 overflow-x-auto pb-2 sm:grid-flow-row sm:auto-cols-auto sm:grid-cols-2 lg:grid-cols-4"
      >
          {collectionList.map((col, idx) => {
            const active = activeId === col.id;
            const liveCount = modeRestaurants.filter((rest) => {
              if (col.minRating > 0 && rest.rating < col.minRating) return false;
              if (col.pureVeg && !rest.isPureVeg) return false;
              if (col.offersOnly && !rest.offerTag) return false;
              return true;
            }).length;
            return (
              <motion.button
                key={col.id}
                type="button"
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.34,
                  delay: idx * 0.055,
                  ease: EASE_SMOOTH,
                }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelect(col)}
                className={`group relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-slate-900 text-left shadow-md transition-shadow sm:aspect-[3/3.6] ${
                  active
                    ? isNightlife
                      ? 'ring-2 ring-fuchsia-400 ring-offset-2 dark:ring-offset-[#0B0D12]'
                      : 'ring-2 ring-amber-400 ring-offset-2 dark:ring-offset-[#0B0D12]'
                    : 'ring-1 ring-white/10'
                }`}
              >
                <img
                  src={col.image}
                  alt={col.label}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.src = '/images/dish-biryani.jpg';
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 ${
                    isNightlife
                      ? 'bg-gradient-to-t from-[#1A082A]/95 via-black/25 to-fuchsia-950/15'
                      : 'bg-gradient-to-t from-[#1C1205]/95 via-black/25 to-amber-950/10'
                  }`}
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="font-display text-lg font-bold leading-tight drop-shadow-sm">
                    {col.label}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-white/90">
                    <span className="tabular-nums">
                      {liveCount} {liveCount === 1 ? 'Place' : 'Places'}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </p>
                </div>
              </motion.button>
            );
          })}
      </div>
    </section>
  );
};

export const DiningCashbackBanner = ({ isNightlife, savedCount, onExplore }) => (
  <div
    className={`mt-5 flex w-full flex-col items-start justify-between gap-4 overflow-hidden rounded-3xl border p-5 text-white shadow-xl sm:flex-row sm:items-center sm:px-8 sm:py-6 ${
      isNightlife
        ? 'border-fuchsia-400/30 bg-gradient-to-r from-[#2D1460] via-[#6B1D7F] to-[#1E1B4B] shadow-fuchsia-950/35'
        : 'border-amber-400/35 bg-gradient-to-r from-[#3D2006] via-[#78350F] to-[#1C1917] shadow-amber-950/35'
    }`}
  >
    <div>
      <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white/95 backdrop-blur-sm">
        {isNightlife ? 'Nightlife Gold Perks' : 'Dining Out Gold Offer'}
      </span>
      <p className="mt-2 flex flex-wrap items-baseline gap-2 font-display text-xl font-black tracking-tight sm:text-3xl">
        <span>UP TO 50% OFF</span>
        <span className="text-sm font-semibold uppercase text-white/75">or</span>
        <span>UP TO ₹250 OFF</span>
      </p>
      <p className="mt-1 text-xs font-medium text-white/85 sm:text-sm">
        + 20% cashback on your first {isNightlife ? 'night out' : 'dining'} bill
        {savedCount > 0
          ? ` · ${savedCount} ${isNightlife ? 'guestlist pass' : 'table booking'}${savedCount === 1 ? '' : 's'} saved tonight`
          : ''}
      </p>
    </div>
    <button
      type="button"
      onClick={onExplore}
      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-white px-5 text-xs font-extrabold shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] ${
        isNightlife ? 'text-[#4C1D95]' : 'text-[#78350F]'
      }`}
    >
      <span>Explore restaurants</span>
      <ChevronRight className="h-4 w-4" aria-hidden="true" />
    </button>
  </div>
);

export const RestaurantSkeletonGrid = () => (
  <div
    className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    aria-label="Loading restaurants"
  >
    {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
      <div
        key={idx}
        className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-2.5 dark:border-white/[0.06] dark:bg-[#13161F]"
      >
        <div className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-slate-200 dark:bg-[#1D2230]" />
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-[#1D2230]" />
          <div className="h-5 w-11 animate-pulse rounded bg-slate-200 dark:bg-[#1D2230]" />
        </div>
        <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-200 px-1 dark:bg-[#1D2230]" />
        <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-slate-200 px-1 dark:bg-[#1D2230]" />
      </div>
    ))}
  </div>
);

export const QuickPassModal = ({ restaurant, mode = 'dining', onConfirm, onClose }) => {
  const isNightlife = mode === 'nightlife';
  const slots = isNightlife ? GUESTLIST_SLOTS : TABLE_SLOTS;
  const [guests, setGuests] = useState(2);
  const [slot, setSlot] = useState(slots[1]);
  const [confirmed, setConfirmed] = useState(null);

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

  const handleConfirm = () => {
    const pass = {
      id: `${isNightlife ? 'VIP' : 'TBL'}-${Math.floor(1000 + Math.random() * 8999)}`,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      guests,
      slot,
      mode,
      createdAt: new Date().toISOString(),
    };
    setConfirmed(pass);
    onConfirm?.(pass);
  };

  if (typeof document === 'undefined' || !restaurant) return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isNightlife ? 'Claim guestlist pass' : 'Reserve a table'}
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 36, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-t-[24px] border border-fp-hairline bg-fp-card text-fp-text shadow-2xl sm:rounded-[24px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 rounded-full bg-fp-outline sm:hidden" />
        <div className="flex items-center justify-between border-b border-fp-hairline px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isNightlife
                  ? 'bg-fuchsia-500/20 text-fuchsia-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {isNightlife ? <Ticket className="h-4 w-4" /> : <CalendarClock className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-bold text-fp-text">
                {isNightlife ? 'Guestlist Entry Pass' : 'Reserve a Table'}
              </h3>
              <p className="truncate text-[11px] text-fp-muted">{restaurant.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="safe-bottom-lg space-y-4 p-5">
          {confirmed ? (
            <div className="space-y-3 text-center">
              <span
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                  isNightlife ? 'bg-fuchsia-500/20 text-fuchsia-300' : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h4 className="font-display text-xl font-bold text-fp-text">
                {isNightlife ? 'You’re on the Guestlist!' : 'Table Reserved!'}
              </h4>
              <div className="rounded-2xl border border-fp-hairline bg-fp-surface p-4 text-left text-xs">
                <p className="font-mono text-[11px] font-bold text-fp-muted">
                  PASS ID: <span className="text-fp-text">{confirmed.id}</span>
                </p>
                <p className="mt-1.5 font-bold text-fp-text">{confirmed.restaurantName}</p>
                <p className="mt-0.5 text-fp-muted">
                  {confirmed.guests} Guests · Tonight at {confirmed.slot}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] w-full rounded-xl bg-fp-crimson text-sm font-bold text-white hover:bg-brand-hover"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div>
                <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-fp-muted">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Party Size
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[2, 4, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setGuests(num)}
                      className={`min-h-[44px] rounded-xl border text-sm font-bold transition-colors ${
                        guests === num
                          ? isNightlife
                            ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                            : 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text'
                      }`}
                    >
                      {num} Guests
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-fp-muted">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Tonight&apos;s Time Slot
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {slots.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSlot(s)}
                      className={`min-h-[44px] rounded-xl border tabular-nums text-sm font-bold transition-colors ${
                        slot === s
                          ? isNightlife
                            ? 'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
                            : 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className={`min-h-[48px] w-full rounded-xl text-sm font-extrabold transition-transform active:scale-[0.98] ${
                  isNightlife
                    ? 'bg-fuchsia-600 text-white hover:bg-fuchsia-500'
                    : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                {isNightlife ? 'Claim Free Entry Pass →' : 'Confirm Table Booking →'}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
};
