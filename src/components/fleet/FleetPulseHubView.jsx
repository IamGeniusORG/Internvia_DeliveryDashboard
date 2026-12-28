import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import { APP_MODES, INCENTIVE_TIERS, ORDER_STATUS } from '@/utils/constants';
import { computeMaxServings } from '@/domain/inventory';
import { formatCurrency } from '@/utils/formatters';
import { useDashboard } from '@/hooks/useDashboard';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ORDER_STAGES } from '@/shared/orderWorkflow';

const FULL_TIME_HOURS = [6, 8, 10, 12];
const PART_TIME_SHIFTS = [
  { id: 'morning', label: 'Morning', time: '8 AM – 12 PM', hrs: 4 },
  { id: 'lunch', label: 'Lunch Peak', time: '12 PM – 4 PM', hrs: 4 },
  { id: 'evening', label: 'Evening Rush', time: '4 PM – 8 PM', hrs: 4 },
  { id: 'night', label: 'Late Night', time: '8 PM – 12 AM', hrs: 4 },
];

const computeRiderOffer = (restaurant, orders, ingredientsMap, recipesList) => {
  const avgDishPrice =
    restaurant.menu && restaurant.menu.length > 0
      ? restaurant.menu.reduce((sum, item) => sum + Number(item.price || 0), 0) /
        restaurant.menu.length
      : 260;
  const basePerOrder = Math.round(32 + (restaurant.distanceKm || 2) * 5 + avgDishPrice * 0.04);
  const qaScore = Math.min(99, Math.round(68 + restaurant.rating * 6.2));
  const peakBonus =
    restaurant.rating >= 4.6
      ? INCENTIVE_TIERS[2].bonus
      : restaurant.rating >= 4.4
        ? INCENTIVE_TIERS[1].bonus
        : INCENTIVE_TIERS[0].bonus;
  const liveOrdersCount = orders.filter(
    (order) =>
      (order.restaurantId === restaurant.id || order.restaurantName === restaurant.name) &&
      order.status !== ORDER_STATUS.DELIVERED &&
      order.stage !== ORDER_STAGES.CANCELLED
  ).length;
  let auto86Count = 0;
  for (const dish of restaurant.menu ?? []) {
    if (computeMaxServings(dish.id, ingredientsMap, recipesList).isAuto86) {
      auto86Count += 1;
    }
  }
  const avgPrepMins = Math.max(10, Math.round((restaurant.baseEtaMins || 24) * 0.55));
  const expectedOrdersPerHr = Number((1.9 + (restaurant.isOpen ? 0.5 : 0) + (liveOrdersCount > 0 ? 0.3 : 0)).toFixed(1));
  return {
    basePerOrder,
    peakBonus,
    qaScore,
    liveOrdersCount,
    auto86Count,
    avgPrepMins,
    expectedOrdersPerHr,
  };
};

export const FleetPulseHubView = () => {
  const {
    user,
    restaurants,
    orders,
    ingredientsMap,
    recipesList,
    setAppMode,
    updatePartnerAssignment,
    logoutUser,
  } = useDashboard();

  const [search, setSearch] = useState('');
  const [sortFilter, setSortFilter] = useState('all');
  const [editingRest, setEditingRest] = useState(null);
  const [workType, setWorkType] = useState(user?.workType || 'full_time');
  const [fullTimeHours, setFullTimeHours] = useState(user?.dailyHours || 8);
  const [selectedShifts, setSelectedShifts] = useState(
    Array.isArray(user?.shifts) && user.shifts.length > 0
      ? user.shifts
      : ['lunch', 'evening']
  );

  const enriched = useMemo(
    () =>
      restaurants.map((rest) => ({
        ...rest,
        offer: computeRiderOffer(rest, orders, ingredientsMap, recipesList),
      })),
    [restaurants, orders, ingredientsMap, recipesList]
  );

  const activeAssignment = useMemo(() => {
    const matchId = user?.restaurantId;
    const matchName = user?.restaurantName;
    return (
      enriched.find((r) => (matchId && r.id === matchId) || (matchName && r.name === matchName)) ??
      null
    );
  }, [enriched, user]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enriched.filter((rest) => {
      if (sortFilter === 'open' && !rest.isOpen) return false;
      if (!q) return true;
      return (
        rest.name.toLowerCase().includes(q) ||
        rest.address.toLowerCase().includes(q) ||
        rest.cuisines.some((c) => c.toLowerCase().includes(q))
      );
    });
    if (sortFilter === 'incentive') {
      return [...list].sort((a, b) => b.offer.basePerOrder + b.offer.peakBonus - (a.offer.basePerOrder + a.offer.peakBonus));
    }
    if (sortFilter === 'qa') {
      return [...list].sort((a, b) => b.offer.qaScore - a.offer.qaScore);
    }
    if (sortFilter === 'fast') {
      return [...list].sort((a, b) => a.offer.avgPrepMins - b.offer.avgPrepMins);
    }
    return [...list].sort((a, b) => (a.isOpen === b.isOpen ? b.offer.basePerOrder - a.offer.basePerOrder : a.isOpen ? -1 : 1));
  }, [enriched, search, sortFilter]);

  const openAssignmentModal = (restaurant) => {
    setEditingRest(restaurant);
    if (user?.restaurantId === restaurant.id) {
      setWorkType(user?.workType || 'full_time');
      setFullTimeHours(user?.dailyHours || 8);
      setSelectedShifts(user?.shifts?.length ? user.shifts : ['lunch', 'evening']);
    }
  };

  const toggleShift = (shiftId) => {
    setSelectedShifts((prev) =>
      prev.includes(shiftId)
        ? prev.length > 1
          ? prev.filter((id) => id !== shiftId)
          : prev
        : [...prev, shiftId]
    );
  };

  const effectiveHours =
    workType === 'full_time'
      ? fullTimeHours
      : selectedShifts.reduce(
          (sum, id) => sum + (PART_TIME_SHIFTS.find((s) => s.id === id)?.hrs ?? 4),
          0
        );

  const handleConfirmAssignment = async () => {
    if (!editingRest) return;
    await updatePartnerAssignment({
      restaurantId: editingRest.id,
      restaurantName: editingRest.name,
      zone: editingRest.address,
      workType,
      dailyHours: effectiveHours,
      shifts: workType === 'part_time' ? selectedShifts : [],
    });
    setEditingRest(null);
  };

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-fp-surface text-fp-text">
      {/* Dedicated FleetPulse Partner Header */}
      <header className="safe-top sticky top-0 z-30 border-b border-fp-hairline bg-fp-surface/95 backdrop-blur-xl">
        <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-fp-crimson text-white shadow-lg shadow-fp-crimson/30">
              <Bike className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-extrabold leading-tight tracking-tight text-fp-text">
                FleetPulse <span className="text-fp-crimson">✦</span>
              </h1>
              <p className="text-[11px] font-medium text-fp-muted">
                Rider Partner Hub · Choose Restaurant &amp; Shift
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle variant="surface" />
            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.CHEF)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300"
            >
              <ChefHat className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Kitchen Console</span>
            </button>
            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.PARTNER)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-fp-crimson px-3.5 text-xs font-bold text-white shadow-sm hover:bg-brand-hover"
            >
              <span>Rider Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                logoutUser();
                setAppMode(APP_MODES.LANDING);
              }}
              title="Switch to crave Customer App"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-fp-hairline bg-fp-card px-3 text-xs font-semibold text-fp-muted hover:text-fp-text"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">crave App</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 pb-16 sm:px-6 lg:px-10">
        {/* Rider Current Assignment Hero Banner */}
        <section className="rounded-3xl border border-fp-crimson/35 bg-gradient-to-br from-fp-crimson-tint via-fp-card to-fp-card p-5 shadow-xl sm:p-7">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-fp-emerald/40 bg-fp-emerald-tint px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-fp-on-emerald">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {activeAssignment ? 'Active Restaurant Assignment' : 'Welcome Partner — Pick Your Kitchen'}
              </span>
              <h2 className="font-display text-2xl font-bold tracking-tight text-fp-text sm:text-4xl">
                {activeAssignment
                  ? activeAssignment.name
                  : `Hello ${user?.name || 'Rider'} — choose where you want to ride`}
              </h2>
              <p className="max-w-2xl text-xs text-fp-muted sm:text-sm">
                {activeAssignment
                  ? `${user?.workType === 'part_time' ? 'Part-Time Shifts' : 'Full-Time Shift'} · ${user?.dailyHours || 8} hrs/day${user?.shifts?.length ? ` (${user.shifts.join(', ')})` : ''} · You can switch to any partner restaurant anytime below.`
                  : 'Compare real partner base pay, peak bonus incentives, QA reliability score, and kitchen prep speed. Lock in Full-Time hours or Part-Time shifts — switch anytime.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeAssignment ? (
                <button
                  type="button"
                  onClick={() => openAssignmentModal(activeAssignment)}
                  className="min-h-[46px] rounded-xl border border-fp-hairline bg-fp-surface px-4 text-xs font-bold text-fp-text hover:border-fp-amber"
                >
                  Change Shift / Hours
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setAppMode(APP_MODES.PARTNER)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-fp-crimson px-5 text-xs font-extrabold text-white shadow-lg shadow-fp-crimson/30 hover:bg-brand-hover"
              >
                <Bike className="h-4 w-4" aria-hidden="true" />
                <span>Go to Live Dispatch Queue</span>
              </button>
            </div>
          </div>
        </section>

        {/* Search & Comparison Sort Controls */}
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fp-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search partner restaurant, area, or cuisine…"
              className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-card pl-10 pr-4 text-base text-fp-text placeholder:text-fp-muted focus:border-fp-crimson focus:outline-none sm:text-sm"
            />
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: 'All Kitchens' },
              { id: 'incentive', label: 'Best Incentives' },
              { id: 'qa', label: 'Highest QA' },
              { id: 'fast', label: 'Fastest Prep' },
              { id: 'open', label: 'Open Now' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSortFilter(chip.id)}
                className={`min-h-[38px] shrink-0 rounded-full border px-3.5 text-xs font-bold transition-colors ${
                  sortFilter === chip.id
                    ? 'border-fp-crimson bg-fp-crimson text-white'
                    : 'border-fp-hairline bg-fp-card text-fp-muted hover:text-fp-text'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>

        {/* Partner Restaurants Grid (Incentives, QA, Prep Speed, Stock Alerts) */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredList.map((rest) => {
            const isAssigned = activeAssignment?.id === rest.id;
            return (
              <article
                key={rest.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-fp-card transition-all ${
                  isAssigned
                    ? 'border-fp-emerald ring-1 ring-fp-emerald/40'
                    : 'border-fp-hairline hover:border-fp-outline'
                }`}
              >
                <div>
                  <div className="relative h-36 w-full overflow-hidden bg-fp-high">
                    <img
                      src={rest.image}
                      alt={rest.name}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.src = '/images/dish-biryani.jpg';
                      }}
                      className={`h-full w-full object-cover ${!rest.isOpen ? 'grayscale opacity-70' : ''}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute left-3 top-3 flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          rest.isOpen
                            ? 'bg-emerald-500/90 text-white'
                            : 'bg-rose-600/90 text-white'
                        }`}
                      >
                        {rest.isOpen ? 'Hiring · Open' : 'Closed'}
                      </span>
                      {isAssigned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> Your Kitchen
                        </span>
                      ) : null}
                    </div>
                    <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-extrabold">{rest.name}</h3>
                        <p className="truncate text-[11px] text-white/80">{rest.address}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-emerald-600 px-2 py-0.5 tabular-nums text-xs font-bold">
                        {rest.rating.toFixed(1)}
                        <Star className="h-3 w-3 fill-white" />
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3.5 text-center">
                    <div className="rounded-xl bg-fp-surface p-2">
                      <p className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase text-fp-muted">
                        <Wallet className="h-3 w-3 text-fp-emerald" /> Base/Order
                      </p>
                      <p className="mt-0.5 tabular-nums text-sm font-extrabold text-fp-text">
                        {formatCurrency(rest.offer.basePerOrder)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-fp-surface p-2">
                      <p className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase text-fp-muted">
                        <Award className="h-3 w-3 text-fp-amber" /> Peak Bonus
                      </p>
                      <p className="mt-0.5 tabular-nums text-sm font-extrabold text-fp-amber">
                        +{formatCurrency(rest.offer.peakBonus)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-fp-surface p-2">
                      <p className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase text-fp-muted">
                        <ShieldCheck className="h-3 w-3 text-sky-400" /> QA Score
                      </p>
                      <p className="mt-0.5 tabular-nums text-sm font-extrabold text-sky-500 dark:text-sky-300">
                        {rest.offer.qaScore}%
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pb-3 text-[11px] text-fp-muted">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      ~{rest.offer.avgPrepMins}m prep
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Flame className="h-3.5 w-3.5 text-fp-amber" aria-hidden="true" />
                      {rest.offer.liveOrdersCount} live · {rest.offer.expectedOrdersPerHr}/hr
                    </span>
                    {rest.offer.auto86Count > 0 ? (
                      <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-500 dark:text-rose-300">
                        <AlertTriangle className="h-3 w-3" /> {rest.offer.auto86Count} 86&apos;d
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="border-t border-fp-hairline p-3">
                  <button
                    type="button"
                    onClick={() => openAssignmentModal(rest)}
                    className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                      isAssigned
                        ? 'border border-fp-emerald/45 bg-fp-emerald-tint text-fp-on-emerald hover:bg-fp-emerald/25'
                        : 'bg-fp-crimson text-white hover:bg-brand-hover'
                    }`}
                  >
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAssigned ? 'Edit Shift / Hours' : 'Select Restaurant & Shift →'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      </main>

      {/* Full-Time / Part-Time Assignment Sheet */}
      <AnimatePresence>
        {editingRest ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setEditingRest(null);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Configure shift and hours"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              className="safe-bottom-lg w-full max-w-md overflow-hidden rounded-t-3xl border border-fp-hairline bg-fp-card p-5 text-fp-text shadow-2xl sm:rounded-3xl"
            >
              <div className="flex items-start justify-between gap-2 border-b border-fp-hairline pb-3.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-fp-emerald">
                    Partner Assignment
                  </p>
                  <h3 className="truncate text-lg font-extrabold">{editingRest.name}</h3>
                  <p className="truncate text-xs text-fp-muted">
                    Base {formatCurrency(editingRest.offer.basePerOrder)}/order · Peak +{formatCurrency(editingRest.offer.peakBonus)} · QA {editingRest.offer.qaScore}%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingRest(null)}
                  aria-label="Close modal"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-fp-hairline text-fp-muted hover:text-fp-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {/* Full-Time vs Part-Time toggle */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWorkType('full_time')}
                    className={`min-h-[46px] rounded-xl border text-xs font-extrabold transition-colors ${
                      workType === 'full_time'
                        ? 'border-fp-emerald bg-fp-emerald-tint text-fp-on-emerald'
                        : 'border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text'
                    }`}
                  >
                    Full Time (Daily Hrs)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkType('part_time')}
                    className={`min-h-[46px] rounded-xl border text-xs font-extrabold transition-colors ${
                      workType === 'part_time'
                        ? 'border-fp-amber bg-fp-amber-tint text-fp-on-amber'
                        : 'border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text'
                    }`}
                  >
                    Part Time (Shifts)
                  </button>
                </div>

                {workType === 'full_time' ? (
                  <div>
                    <p className="mb-2 text-xs font-bold text-fp-muted">
                      Working Hours Per Day
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {FULL_TIME_HOURS.map((hrs) => (
                        <button
                          key={hrs}
                          type="button"
                          onClick={() => setFullTimeHours(hrs)}
                          className={`min-h-[44px] rounded-xl border tabular-nums text-xs font-extrabold ${
                            fullTimeHours === hrs
                              ? 'border-fp-emerald bg-fp-emerald-tint text-fp-on-emerald'
                              : 'border-fp-hairline bg-fp-surface text-fp-muted'
                          }`}
                        >
                          {hrs} hrs
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="mb-2 text-xs font-bold text-fp-muted">
                      Select Shift Slot(s)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {PART_TIME_SHIFTS.map((shift) => {
                        const active = selectedShifts.includes(shift.id);
                        return (
                          <button
                            key={shift.id}
                            type="button"
                            onClick={() => toggleShift(shift.id)}
                            className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-fp-amber bg-fp-amber-tint text-fp-on-amber'
                                : 'border-fp-hairline bg-fp-surface text-fp-muted'
                            }`}
                          >
                            <p className="text-xs font-extrabold">{shift.label}</p>
                            <p className="text-[10px] opacity-85">{shift.time}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Estimated Daily Take-Home */}
                <div className="rounded-2xl border border-fp-hairline bg-fp-surface p-3.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-fp-muted">Committed schedule</span>
                    <span className="tabular-nums font-bold text-fp-text">
                      {workType === 'full_time' ? 'Full Time' : 'Part Time'} · {effectiveHours} hrs/day
                    </span>
                  </div>
                  <div className="mt-1.5 flex justify-between">
                    <span className="text-fp-muted">Estimated daily take-home*</span>
                    <span className="tabular-nums text-sm font-extrabold text-fp-emerald">
                      {formatCurrency(
                        Math.round(
                          editingRest.offer.basePerOrder *
                            editingRest.offer.expectedOrdersPerHr *
                            effectiveHours +
                            (effectiveHours >= 6 ? editingRest.offer.peakBonus : 0)
                        )
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-fp-muted">
                    *Based on {editingRest.offer.expectedOrdersPerHr} avg orders/hr × base pay + bonus tier.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmAssignment}
                  className="min-h-[48px] w-full rounded-xl bg-fp-crimson text-sm font-extrabold text-white hover:bg-brand-hover"
                >
                  Lock In Restaurant &amp; Shift →
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
