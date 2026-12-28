import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  Bike,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Clock,
  Flame,
  Package,
  Plus,
  Power,
  Search,
  Share2,
  Star,
  Store,
  Timer,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { APP_MODES, ORDER_STATUS } from '@/utils/constants';
import { formatCurrency, formatTime } from '@/utils/formatters';
import {
  getAllowedMoves,
  ORDER_STAGES,
  STAGE_LABELS,
} from '@/shared/orderWorkflow';
import {
  computeKitchenStats,
  getKitchenDishImage,
} from '@/utils/chefStats';
import { useDashboard } from '@/hooks/useDashboard';
import { BackdropOverlay, PopModal } from '@/components/ui/MotionPrimitives';
import { ExploreFooter } from '@/components/shared/ExploreFooter';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { InventoryPanel } from '@/components/chef/InventoryPanel';
import { computeMaxServings, getAvailableQty } from '@/domain/inventory';

const CHEF_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
  { id: 'orders', label: 'Kitchen Queue', icon: Flame },
  { id: 'menu', label: 'My Food Menu', icon: UtensilsCrossed },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'payouts', label: 'Payouts', icon: Wallet },
];

const ROLE_SWITCHER = [
  { id: APP_MODES.STOREFRONT, label: 'Customer', icon: Store },
  { id: APP_MODES.CHEF, label: 'Chef Studio', icon: ChefHat },
  { id: APP_MODES.PARTNER, label: 'Rider', icon: Bike },
];

const DISH_IMAGE_OPTIONS = [
  { label: 'Biryani', src: '/images/dish-biryani.jpg' },
  { label: 'Pizza', src: '/images/dish-pizza.jpg' },
  { label: 'Pasta', src: '/images/dish-pasta.jpg' },
  { label: 'Burger', src: '/images/dish-burger.jpg' },
  { label: 'Sushi', src: '/images/dish-sushi.jpg' },
  { label: 'Paneer', src: '/images/dish-paneer.jpg' },
  { label: 'Momos', src: '/images/dish-momos.jpg' },
  { label: 'Fried Rice', src: '/images/dish-friedrice.jpg' },
  { label: 'Chicken', src: '/images/dish-chicken.jpg' },
  { label: 'Salad', src: '/images/dish-salad.jpg' },
  { label: 'Thali', src: '/images/dish-thali.jpg' },
  { label: 'Brownie', src: '/images/dish-brownie.jpg' },
  { label: 'Pancake', src: '/images/dish-pancake.jpg' },
  { label: 'Kathi Roll', src: '/images/dish-roll.jpg' },
  { label: 'Waffle', src: '/images/dish-dessert.jpg' },
];

export const ChefView = () => {
  const {
    appMode,
    orders,
    restaurants,
    kitchenOpen,
    toggleKitchenOpen,
    executeWorkflowMove,
    setActiveStaffRole,
    addChefMenuItem,
    toggleChefDishAvailability,
    ingredientsList,
    ingredientsMap,
    recipesList,
    stockLedger,
    restockItem,
    logItemSpoilage,
    drainItemToZero,
    resetDemoData,
    setAppMode,
    openShareCard,
  } = useDashboard();

  const lowStockAlertCount = useMemo(
    () =>
      (ingredientsList ?? []).filter(
        (ing) => getAvailableQty(ing) <= Number(ing.reorderThreshold || 0)
      ).length,
    [ingredientsList]
  );

  const [chefTab, setChefTab] = useState('dashboard');
  const [selectedRestId, setSelectedRestId] = useState(restaurants[0].id);
  const [showKitchenMenu, setShowKitchenMenu] = useState(false);
  const [kitchenSearch, setKitchenSearch] = useState('');
  const [kitchenFilter, setKitchenFilter] = useState('all');
  const kitchenMenuRef = useRef(null);
  const [queueScope, setQueueScope] = useState('all');
  const [showAddDish, setShowAddDish] = useState(false);
  const [withdrawnByKitchen, setWithdrawnByKitchen] = useState({});
  const [withdrawDone, setWithdrawDone] = useState(false);

  // Close Kitchen Switcher on outside click or Escape
  useEffect(() => {
    if (!showKitchenMenu) return undefined;
    const onPointerDown = (event) => {
      if (kitchenMenuRef.current && !kitchenMenuRef.current.contains(event.target)) {
        setShowKitchenMenu(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setShowKitchenMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showKitchenMenu]);

  // Live per-kitchen telemetry (open/active tickets + real Dexie Auto-86 / low-stock dish alerts)
  const kitchenMetaMap = useMemo(() => {
    const map = new Map();
    for (const rest of restaurants) {
      const liveTickets = orders.filter(
        (order) =>
          (order.restaurantId === rest.id || order.restaurantName === rest.name) &&
          order.status !== ORDER_STATUS.DELIVERED &&
          order.stage !== ORDER_STAGES.CANCELLED
      ).length;
      let auto86Dishes = 0;
      let lowStockDishes = 0;
      for (const dish of rest.menu ?? []) {
        const res = computeMaxServings(dish.id, ingredientsMap, recipesList);
        if (res.isAuto86) auto86Dishes += 1;
        else if (Number.isFinite(res.maxServings) && res.maxServings <= 5) {
          lowStockDishes += 1;
        }
      }
      map.set(rest.id, { liveTickets, auto86Dishes, lowStockDishes });
    }
    return map;
  }, [restaurants, orders, ingredientsMap, recipesList]);

  const filteredKitchens = useMemo(() => {
    const q = kitchenSearch.trim().toLowerCase();
    return restaurants.filter((rest) => {
      const meta = kitchenMetaMap.get(rest.id) ?? {
        liveTickets: 0,
        auto86Dishes: 0,
        lowStockDishes: 0,
      };
      if (kitchenFilter === 'open' && !rest.isOpen) return false;
      if (kitchenFilter === 'live' && meta.liveTickets === 0) return false;
      if (
        kitchenFilter === 'alerts' &&
        meta.auto86Dishes === 0 &&
        meta.lowStockDishes === 0
      ) {
        return false;
      }
      if (!q) return true;
      return (
        rest.name.toLowerCase().includes(q) ||
        rest.cuisines.some((c) => c.toLowerCase().includes(q)) ||
        rest.address.toLowerCase().includes(q)
      );
    });
  }, [restaurants, kitchenMetaMap, kitchenSearch, kitchenFilter]);

  // Add new dish form state
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState('249');
  const [dishDesc, setDishDesc] = useState('');
  const [dishIsVeg, setDishIsVeg] = useState(true);
  const [dishImage, setDishImage] = useState(DISH_IMAGE_OPTIONS[0].src);

  const activeKitchen =
    restaurants.find((rest) => rest.id === selectedRestId) ?? restaurants[0];

  // Dynamic per-kitchen stats (changes EVERY metric, bar & payout when switching!)
  const stats = useMemo(
    () => computeKitchenStats(activeKitchen, orders),
    [activeKitchen, orders]
  );

  const maxChartRev = useMemo(
    () => Math.max(100, ...stats.chartData.map((slot) => slot.revenue)),
    [stats.chartData]
  );

  const withdrawnForKitchen = withdrawnByKitchen[activeKitchen.id] ?? 0;
  const availableBalance = Math.max(0, stats.totalRevenue - withdrawnForKitchen);

  const allPending = useMemo(
    () => orders.filter((order) => order.status === ORDER_STATUS.PENDING),
    [orders]
  );
  const allRunning = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status === ORDER_STATUS.ACCEPTED ||
          order.status === ORDER_STATUS.PICKED_UP
      ),
    [orders]
  );

  const queueOrders = useMemo(() => {
    if (queueScope === 'kitchen') {
      return [...stats.livePending, ...stats.liveRunning];
    }
    return [...allPending, ...allRunning];
  }, [queueScope, stats.livePending, stats.liveRunning, allPending, allRunning]);

  const kitchenReviews = useMemo(() => {
    const live = stats.liveDelivered
      .filter((order) => typeof order.rating === 'number')
      .map((order) => ({
        id: order.id,
        customer: order.customerName,
        rating: order.rating,
        note: `Ordered from ${order.restaurantName} · ${order.orderSummary || `${order.itemsCount} items`}`,
        time: formatTime(order.deliveredAt),
      }));
    const seeded = [
      {
        id: `${activeKitchen.id}-r1`,
        customer: 'Soham Chatterjee',
        rating: activeKitchen.rating,
        note: `“Loved the ${stats.topSellerName} — arrived piping hot & fresh!”`,
        time: 'Today, 1:12 pm',
      },
      {
        id: `${activeKitchen.id}-r2`,
        customer: 'Ananya Banerjee',
        rating: Math.min(5, Number((activeKitchen.rating + 0.2).toFixed(1))),
        note: `Packaging was spotless and delivery took ~${stats.avgPrepMins} min prep.`,
        time: 'Yesterday',
      },
    ];
    return [...live, ...seeded];
  }, [stats, activeKitchen]);

  const handlePublishDish = (event) => {
    event.preventDefault();
    if (!dishName.trim()) return;
    addChefMenuItem(selectedRestId, {
      name: dishName,
      price: Number(dishPrice),
      desc: dishDesc,
      isVeg: dishIsVeg,
      image: dishImage,
    });
    setDishName('');
    setDishDesc('');
    setDishPrice('249');
    setShowAddDish(false);
  };

  const handleWithdraw = () => {
    if (availableBalance <= 0) return;
    setWithdrawnByKitchen((prev) => ({
      ...prev,
      [activeKitchen.id]: (prev[activeKitchen.id] ?? 0) + availableBalance,
    }));
    setWithdrawDone(true);
    window.setTimeout(() => setWithdrawDone(false), 3000);
  };

  return (
    <div className="theme-chef min-h-dvh w-full overflow-x-clip bg-fp-surface text-fp-text transition-colors duration-200">
      {/* Adaptive Chef Studio Header */}
      <header className="safe-top sticky top-0 z-30 border-b border-fp-hairline bg-fp-surface/90 backdrop-blur-xl">
        <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10 xl:px-12">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25">
              <ChefHat className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold italic tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                Chef Studio <span className="not-italic text-amber-500 dark:text-amber-400">✦</span>
              </h1>
              <p className="truncate font-accent text-sm italic text-slate-500 dark:text-slate-400">
                Live Kitchen · {activeKitchen.name}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Kitchen Open/Closed Tonight Switch (blocks crave checkout live!) */}
            <button
              type="button"
              role="switch"
              aria-checked={kitchenOpen}
              onClick={toggleKitchenOpen}
              title="Toggle kitchen open or closed for tonight across crave"
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors ${
                kitchenOpen
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  kitchenOpen ? 'animate-pulse bg-emerald-500 dark:bg-emerald-400' : 'bg-rose-500 dark:bg-rose-400'
                }`}
              />
              <span className="hidden sm:inline">
                {kitchenOpen ? 'Open Tonight' : 'Kitchen Closed'}
              </span>
            </button>

            <ThemeToggle variant="surface" />

            <button
              type="button"
              onClick={openShareCard}
              aria-label="Share project card"
              title="Share project card"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-card text-fp-muted transition-colors hover:border-amber-400/60 hover:text-amber-500 dark:hover:text-amber-300"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Upgraded Kitchen Command Switcher Dropdown */}
            <div ref={kitchenMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={showKitchenMenu}
                aria-haspopup="listbox"
                onClick={() => setShowKitchenMenu((prev) => !prev)}
                className="inline-flex min-h-[40px] max-w-[225px] items-center gap-2 rounded-xl border border-amber-400/50 bg-fp-card px-2.5 text-xs font-semibold text-fp-text transition-colors hover:border-amber-500 dark:border-amber-500/35 dark:hover:border-amber-400/60"
              >
                <img
                  src={activeKitchen.image}
                  alt={activeKitchen.name}
                  onError={(event) => {
                    event.currentTarget.src = '/images/dish-biryani.jpg';
                  }}
                  className="h-6 w-6 shrink-0 rounded-lg object-cover"
                />
                <span className="hidden truncate sm:inline">
                  {activeKitchen.name}
                </span>
                {(kitchenMetaMap.get(activeKitchen.id)?.auto86Dishes ?? 0) > 0 ? (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-rose-500"
                    title="Has Auto-86 dishes"
                  />
                ) : null}
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-amber-500 transition-transform duration-200 dark:text-amber-400 ${
                    showKitchenMenu ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {showKitchenMenu ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-full z-50 mt-2 w-[310px] overflow-hidden rounded-2xl border border-fp-hairline bg-fp-card shadow-2xl sm:w-[340px]"
                  >
                    {/* Header & Instant Search */}
                    <div className="space-y-2 border-b border-fp-hairline bg-fp-surface/70 p-2.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-fp-muted">
                          Switch Kitchen · {filteredKitchens.length}/{restaurants.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowKitchenMenu(false)}
                          aria-label="Close kitchen switcher"
                          className="rounded-lg p-1 text-fp-muted hover:bg-fp-high hover:text-fp-text"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 rounded-xl border border-fp-hairline bg-fp-card px-2.5">
                        <Search className="h-3.5 w-3.5 shrink-0 text-fp-muted" aria-hidden="true" />
                        <input
                          type="search"
                          value={kitchenSearch}
                          onChange={(event) => setKitchenSearch(event.target.value)}
                          placeholder="Search kitchen or cuisine…"
                          className="min-h-[36px] w-full bg-transparent text-base text-fp-text placeholder:text-fp-muted focus:outline-none sm:text-xs"
                        />
                        {kitchenSearch ? (
                          <button
                            type="button"
                            onClick={() => setKitchenSearch('')}
                            aria-label="Clear search"
                            className="text-fp-muted hover:text-fp-text"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                      {/* Filter Chips */}
                      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                        {[
                          { id: 'all', label: 'All' },
                          { id: 'open', label: 'Open' },
                          { id: 'live', label: 'Live Queue' },
                          { id: 'alerts', label: 'Stock Alerts' },
                        ].map((chip) => {
                          const active = kitchenFilter === chip.id;
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => setKitchenFilter(chip.id)}
                              className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold transition-colors ${
                                active
                                  ? 'border-amber-400 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                  : 'border-fp-hairline bg-fp-card text-fp-muted hover:text-fp-text'
                              }`}
                            >
                              {chip.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Sleek Scrollable List */}
                    <div
                      role="listbox"
                      className="fp-scrollbar max-h-72 space-y-1 overflow-y-auto p-1.5"
                    >
                      {filteredKitchens.length === 0 ? (
                        <div className="px-3 py-6 text-center text-xs text-fp-muted">
                          No kitchens match this filter.
                        </div>
                      ) : (
                        filteredKitchens.map((rest) => {
                          const isCurrent = rest.id === selectedRestId;
                          const meta = kitchenMetaMap.get(rest.id) ?? {
                            liveTickets: 0,
                            auto86Dishes: 0,
                            lowStockDishes: 0,
                          };
                          return (
                            <button
                              key={rest.id}
                              type="button"
                              role="option"
                              aria-selected={isCurrent}
                              onClick={() => {
                                setSelectedRestId(rest.id);
                                setShowKitchenMenu(false);
                              }}
                              className={`flex min-h-[50px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                                isCurrent
                                  ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200'
                                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]'
                              }`}
                            >
                              <img
                                src={rest.image}
                                alt={rest.name}
                                onError={(event) => {
                                  event.currentTarget.src = '/images/dish-biryani.jpg';
                                }}
                                className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-fp-hairline"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold">
                                  {rest.name}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-fp-muted">
                                  <span className="tabular-nums">
                                    ★ {rest.rating.toFixed(1)} · {rest.cuisines[0]}
                                  </span>
                                  <span>· {rest.menu.length} dishes</span>
                                </div>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <span className="inline-flex items-center gap-1">
                                  {meta.liveTickets > 0 ? (
                                    <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 tabular-nums text-[9px] font-extrabold text-amber-700 dark:text-amber-300">
                                      {meta.liveTickets} live
                                    </span>
                                  ) : null}
                                  <span
                                    className={`h-2 w-2 rounded-full ${
                                      rest.isOpen
                                        ? 'bg-emerald-500 dark:bg-emerald-400'
                                        : 'bg-rose-500 dark:bg-rose-400'
                                    }`}
                                    title={rest.isOpen ? 'Open' : 'Closed'}
                                  />
                                </span>
                                {meta.auto86Dishes > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/15 px-1.5 py-0.5 tabular-nums text-[9px] font-bold text-rose-600 dark:text-rose-300">
                                    <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                                    {meta.auto86Dishes} 86&apos;d
                                  </span>
                                ) : meta.lowStockDishes > 0 ? (
                                  <span className="tabular-nums text-[9px] font-semibold text-amber-600 dark:text-amber-300">
                                    {meta.lowStockDishes} low
                                  </span>
                                ) : null}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Quick Command Footer */}
                    <div className="grid grid-cols-3 gap-1 border-t border-fp-hairline bg-fp-surface/75 p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowKitchenMenu(false);
                          setChefTab('menu');
                          setShowAddDish(true);
                        }}
                        className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-fp-hairline bg-fp-card px-1.5 text-[10px] font-bold text-fp-text hover:border-amber-400/50 hover:text-amber-500 dark:hover:text-amber-300"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>Add Dish</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowKitchenMenu(false);
                          setChefTab('inventory');
                        }}
                        className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-fp-hairline bg-fp-card px-1.5 text-[10px] font-bold text-fp-text hover:border-amber-400/50 hover:text-amber-500 dark:hover:text-amber-300"
                      >
                        <Package className="h-3 w-3" aria-hidden="true" />
                        <span>Inventory</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleKitchenOpen();
                          setShowKitchenMenu(false);
                        }}
                        className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border px-1.5 text-[10px] font-bold ${
                          kitchenOpen
                            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-rose-400/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        <Power className="h-3 w-3" aria-hidden="true" />
                        <span>{kitchenOpen ? 'Close' : 'Open'}</span>
                      </button>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Unified 3-way portal switcher */}
            <nav
              aria-label="Switch portal"
              className="hidden items-center rounded-xl border border-fp-hairline bg-fp-card p-1 lg:flex"
            >
              {ROLE_SWITCHER.map(({ id, label, icon: Icon }) => {
                const isCurrent = appMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAppMode(id)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all ${
                      isCurrent
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'text-fp-muted hover:bg-slate-100 hover:text-fp-text dark:hover:bg-white/[0.05] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Mobile/Tablet 3-way strip */}
        <div className="flex items-center gap-1 border-t border-fp-hairline px-4 py-1.5 lg:hidden">
          {ROLE_SWITCHER.map(({ id, label, icon: Icon }) => {
            const isCurrent = appMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAppMode(id)}
                className={`flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold ${
                  isCurrent
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-fp-card-high text-fp-muted'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Chef studio tabs */}
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2.5 pt-1">
            {CHEF_TABS.map(({ id, label, icon: Icon }) => {
              const active = chefTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setChefTab(id)}
                  className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-colors sm:text-sm ${
                    active
                      ? 'text-slate-950'
                      : 'text-fp-muted hover:bg-slate-100 hover:text-fp-text dark:hover:bg-white/[0.05] dark:hover:text-white'
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="chef-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-amber-400 shadow-sm"
                    />
                  ) : null}
                  <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                  {id === 'orders' && allPending.length > 0 ? (
                    <span
                      className={`relative z-10 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 tabular-nums text-[10px] font-extrabold ${
                        active
                          ? 'bg-slate-950 text-amber-300'
                          : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {allPending.length}
                    </span>
                  ) : null}
                  {id === 'inventory' && lowStockAlertCount > 0 ? (
                    <span
                      className={`relative z-10 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 tabular-nums text-[10px] font-extrabold ${
                        active
                          ? 'bg-slate-950 text-rose-300'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {lowStockAlertCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="w-full px-4 py-6 sm:px-6 lg:px-10 xl:px-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${chefTab}-${activeKitchen.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.26 }}
          >
            {/* Kitchen Banner */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-slate-50 p-4 dark:border-amber-500/20 dark:from-[#1A140D] dark:via-[#151722] dark:to-[#111520] sm:p-5">
              <div className="flex min-w-0 items-center gap-4">
                <img
                  src={activeKitchen.image}
                  alt={activeKitchen.name}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-amber-400/40"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                      {activeKitchen.name}
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        activeKitchen.isOpen
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                      }`}
                    >
                      {activeKitchen.isOpen ? 'Kitchen Open' : 'Currently Closed'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                    {activeKitchen.address} · {activeKitchen.cuisines.join(', ')} · Avg prep{' '}
                    <span className="tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                      {stats.avgPrepMins} min
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Timer className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                <span>Top Seller:</span>
                <span className="text-slate-900 dark:text-white">{stats.topSellerName}</span>
              </div>
            </div>

            {/* TAB 1: DASHBOARD */}
            {chefTab === 'dashboard' ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="rounded-2xl border border-fp-hairline bg-fp-card p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-fp-muted">
                      Running Orders
                    </p>
                    <p className="mt-2 tabular-nums text-4xl font-black text-fp-text">
                      {String(stats.runningCount).padStart(2, '0')}
                    </p>
                    <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Active in kitchen &amp; transit
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-500/30 dark:bg-amber-500/10">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      Order Requests
                    </p>
                    <p className="mt-2 tabular-nums text-4xl font-black text-amber-600 dark:text-amber-400">
                      {String(stats.pendingCount).padStart(2, '0')}
                    </p>
                    <p className="mt-1 text-xs font-medium text-amber-700/80 dark:text-amber-200/80">
                      Live for {activeKitchen.name.split(' ')[0]}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-fp-hairline bg-fp-card p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-fp-muted">
                      Total Revenue
                    </p>
                    <p className="mt-2 tabular-nums text-3xl font-black text-fp-text">
                      {formatCurrency(stats.totalRevenue)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-fp-muted">
                      {stats.fulfilledCount} fulfilled today
                    </p>
                  </div>
                  <div className="rounded-2xl border border-fp-hairline bg-fp-card p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-fp-muted">
                      Kitchen Rating
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 tabular-nums text-3xl font-black text-fp-text">
                      <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
                      {stats.avgRating.toFixed(1)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-fp-muted">
                      From {stats.reviewCount} verified reviews
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                  {/* Dynamic per-kitchen Sales Trend */}
                  <div className="rounded-2xl border border-fp-hairline bg-fp-card p-5 lg:col-span-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-lg font-bold text-fp-text">
                          ◈ Today&apos;s Sales — {activeKitchen.name}
                        </h3>
                        <p className="text-xs text-fp-muted">
                          Unique hourly demand curve + real-time completed orders
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setChefTab('payouts')}
                        className="text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
                      >
                        See payouts →
                      </button>
                    </div>
                    <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-3">
                      {stats.chartData.map((slot) => {
                        const pct = Math.max(
                          10,
                          Math.round((slot.revenue / maxChartRev) * 100)
                        );
                        return (
                          <div
                            key={slot.label}
                            className="flex flex-col items-center gap-2"
                          >
                            <span className="tabular-nums text-[10px] font-bold text-fp-muted">
                              ₹{slot.revenue}
                            </span>
                            <div className="flex h-40 w-full items-end justify-center">
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: `${pct}%` }}
                                transition={{ duration: 0.55 }}
                                className="w-full max-w-[40px] rounded-t-xl bg-gradient-to-t from-amber-600 to-amber-400 shadow-lg shadow-amber-500/15"
                              />
                            </div>
                            <span className="truncate text-[10px] font-semibold text-fp-muted">
                              {slot.shortLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Popular Dishes with distinct food imagery */}
                  <div className="rounded-2xl border border-fp-hairline bg-fp-card p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-bold text-fp-text">
                        ✦ Popular Dishes
                      </h3>
                      <button
                        type="button"
                        onClick={() => setChefTab('menu')}
                        className="text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
                      >
                        Manage
                      </button>
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {activeKitchen.menu.slice(0, 4).map((dish) => (
                        <div
                          key={dish.id}
                          className="flex items-center gap-3 rounded-xl border border-fp-hairline bg-fp-surface p-2.5"
                        >
                          <img
                            src={getKitchenDishImage(dish, activeKitchen.image)}
                            alt={dish.name}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-white/10"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-fp-text">
                              {dish.name}
                            </p>
                            <p className="tabular-nums text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                              {formatCurrency(dish.price)}
                            </p>
                          </div>
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              dish.isVeg ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-rose-500 dark:bg-rose-400'
                            }`}
                            title={dish.isVeg ? 'Veg' : 'Non-veg'}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* TAB 2: LIVE KITCHEN ORDERS QUEUE */}
            {chefTab === 'orders' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-fp-hairline bg-fp-card p-1">
                    {[
                      { id: 'all', label: `All Live (${allPending.length + allRunning.length})` },
                      {
                        id: 'kitchen',
                        label: `${activeKitchen.name.split(' ')[0]} Only (${stats.livePending.length + stats.liveRunning.length})`,
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setQueueScope(opt.id)}
                        className={`min-h-[36px] rounded-lg px-3.5 text-xs font-bold transition-colors ${
                          queueScope === opt.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-fp-muted hover:text-fp-text'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {queueOrders.length === 0 ? (
                    <div className="col-span-full rounded-2xl border border-dashed border-fp-hairline bg-fp-card p-12 text-center">
                      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500 dark:text-emerald-400" />
                      <h3 className="mt-3 text-base font-bold text-fp-text">
                        No open tickets here
                      </h3>
                      <p className="mt-1 text-xs text-fp-muted">
                        Place a live order from Customer (crave) or switch to All
                        Live to view incoming orders across kitchens.
                      </p>
                    </div>
                  ) : (
                    queueOrders.map((order) => (
                      <motion.article
                        layout
                        key={order.id}
                        className="rounded-2xl border border-fp-hairline bg-fp-card p-5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="tabular-nums text-xs font-bold text-fp-muted">
                              {order.id}
                            </span>
                            <h3 className="font-display text-lg font-bold text-fp-text">
                              {order.restaurantName}
                            </h3>
                            <p className="text-xs text-fp-muted">
                              For {order.customerName} · {order.itemsCount} items
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-bold ${
                              order.stage === ORDER_STAGES.PLACED
                                ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                                : order.stage === ORDER_STAGES.CONFIRMED ||
                                    order.stage === ORDER_STAGES.PACKED
                                  ? 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300'
                                  : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                            }`}
                          >
                            {STAGE_LABELS[order.stage] ?? order.status}
                          </span>
                        </div>
                        {order.orderSummary ? (
                          <p className="mt-3 rounded-xl border border-fp-hairline bg-fp-surface px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
                            {order.orderSummary}
                          </p>
                        ) : null}
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {order.stage === ORDER_STAGES.PLACED ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveStaffRole('call_center');
                                executeWorkflowMove(order.id, ORDER_STAGES.CONFIRMED);
                              }}
                              className="min-h-[42px] flex-1 rounded-xl bg-amber-400 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                            >
                              Confirm Order (Call Center)
                            </button>
                          ) : order.stage === ORDER_STAGES.CONFIRMED ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveStaffRole('packer');
                                executeWorkflowMove(order.id, ORDER_STAGES.PACKED);
                              }}
                              className="min-h-[42px] flex-1 rounded-xl bg-sky-400 text-xs font-extrabold text-slate-950 hover:bg-sky-300"
                            >
                              Mark Packed (Kitchen)
                            </button>
                          ) : order.stage === ORDER_STAGES.PACKED ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveStaffRole('warehouse');
                                setAppMode(APP_MODES.PARTNER);
                              }}
                              className="min-h-[42px] flex-1 rounded-xl bg-emerald-500 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                            >
                              Assign Rider in FleetPulse →
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveStaffRole('delivery');
                                setAppMode(APP_MODES.PARTNER);
                              }}
                              className="min-h-[42px] flex-1 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                            >
                              Track / Finish in FleetPulse ({getAllowedMoves(order, 'delivery', 'rider-tanmay', true)[0]?.label ?? 'Live'}) →
                            </button>
                          )}
                        </div>
                      </motion.article>
                    ))
                  )}
                </div>
              </div>
            ) : null}

            {/* TAB 3: LIVE FOOD MENU */}
            {chefTab === 'menu' ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fp-hairline bg-fp-card p-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-fp-text">
                      ❖ Live Menu · {activeKitchen.name}
                    </h2>
                    <p className="text-xs text-fp-muted">
                      Dishes added or paused here sync straight into the Customer
                      Storefront menu.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddDish(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Dish</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {activeKitchen.menu.map((dish) => (
                    <div
                      key={dish.id}
                      className={`flex flex-col rounded-2xl border border-fp-hairline bg-fp-card p-4 transition-opacity ${
                        dish.isUnavailable ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={getKitchenDishImage(dish, activeKitchen.image)}
                          alt={dish.name}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="truncate text-sm font-bold text-fp-text">
                              {dish.name}
                            </h3>
                            {dish.isAuto86 ? (
                              <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-600 dark:text-rose-300">
                                Auto-86
                              </span>
                            ) : Number.isFinite(dish.maxServings) && dish.maxServings <= 5 ? (
                              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 tabular-nums text-[9px] font-bold text-amber-700 dark:text-amber-300">
                                {dish.maxServings} left
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 tabular-nums text-sm font-bold text-amber-600 dark:text-amber-400">
                            {formatCurrency(dish.price)}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-fp-muted">
                            {dish.isAuto86 ? dish.auto86Reason : dish.desc}
                          </p>
                        </div>
                      </div>
                      {dish.isAuto86 ? (
                        <button
                          type="button"
                          onClick={() => setChefTab('inventory')}
                          className="mt-4 min-h-[38px] w-full rounded-xl border border-rose-300 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                        >
                          {dish.auto86Reason} · Restock →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleChefDishAvailability(dish.id)}
                          className={`mt-4 min-h-[38px] w-full rounded-xl border text-xs font-bold transition-colors ${
                            dish.manuallyPaused
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
                              : 'border-fp-hairline bg-fp-surface text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-300 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/15 dark:hover:text-rose-300'
                          }`}
                        >
                          {dish.manuallyPaused ? 'Mark In Stock' : 'Pause Item'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* TAB 4: RECIPE INVENTORY & AUTO-86 LEDGER */}
            {chefTab === 'inventory' ? (
              <InventoryPanel
                ingredientsList={ingredientsList}
                ingredientsMap={ingredientsMap}
                recipesList={recipesList}
                stockLedger={stockLedger}
                restaurants={restaurants}
                onRestock={restockItem}
                onLogSpoilage={logItemSpoilage}
                onDrainToZero={drainItemToZero}
                onResetDemo={resetDemoData}
              />
            ) : null}

            {/* TAB 5: REVIEWS */}
            {chefTab === 'reviews' ? (
              <div className="space-y-3">
                {kitchenReviews.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-fp-hairline bg-fp-card p-12 text-center">
                    <Bell className="mx-auto h-10 w-10 text-fp-muted" />
                    <p className="mt-3 text-sm font-bold text-fp-text">
                      No reviews yet
                    </p>
                  </div>
                ) : (
                  kitchenReviews.map((review) => (
                    <div
                      key={review.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-fp-hairline bg-fp-card p-5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-fp-text">
                          {review.customer}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {review.note}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-fp-muted">
                          <Clock className="h-3.5 w-3.5" />
                          {review.time}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 tabular-nums text-sm font-extrabold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {Number(review.rating).toFixed(1)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            {/* TAB 5: PAYOUTS */}
            {chefTab === 'payouts' ? (
              <div className="mx-auto max-w-lg">
                <div className="overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500 to-orange-600 p-8 text-center text-slate-950 shadow-2xl">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-900/75">
                    {activeKitchen.name} · Available Balance
                  </p>
                  <p className="mt-2 tabular-nums text-5xl font-black">
                    {formatCurrency(availableBalance)}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-slate-900/80">
                    Total earned {formatCurrency(stats.totalRevenue)} · Withdrawn{' '}
                    {formatCurrency(withdrawnForKitchen)}
                  </p>
                  <button
                    type="button"
                    disabled={availableBalance <= 0}
                    onClick={handleWithdraw}
                    className="mt-6 min-h-[48px] w-full rounded-2xl bg-slate-950 px-6 text-sm font-extrabold text-white shadow-md transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {availableBalance > 0 ? 'Withdraw to Bank' : 'All Caught Up'}
                  </button>
                </div>

                <AnimatePresence>
                  {withdrawDone ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-sm font-bold text-emerald-300"
                    >
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      Withdraw Successful for {activeKitchen.name}!
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Add Dish Modal */}
      <AnimatePresence>
        {showAddDish ? (
          <BackdropOverlay
            onClose={() => setShowAddDish(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <PopModal className="w-full max-w-md rounded-3xl border border-fp-hairline bg-fp-card p-6 text-fp-text shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-fp-text">
                  Add New Dish ✦
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddDish(false)}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-fp-muted hover:bg-slate-100 hover:text-fp-text dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handlePublishDish} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-fp-muted">
                    Dish Name
                  </label>
                  <input
                    required
                    value={dishName}
                    onChange={(event) => setDishName(event.target.value)}
                    placeholder="e.g. Smoked Malai Paneer Tikka"
                    className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-surface px-3 text-base text-fp-text outline-none focus:border-amber-400 sm:text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-fp-muted">
                      Price (₹)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="20"
                      required
                      value={dishPrice}
                      onChange={(event) => setDishPrice(event.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-surface px-3 text-base text-fp-text outline-none focus:border-amber-400 sm:text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => setDishIsVeg((prev) => !prev)}
                      className={`min-h-[44px] w-full rounded-xl border text-xs font-bold ${
                        dishIsVeg
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                      }`}
                    >
                      {dishIsVeg ? '● Pure Veg' : '● Non-Veg'}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-fp-muted">
                    Description
                  </label>
                  <textarea
                    rows="2"
                    value={dishDesc}
                    onChange={(event) => setDishDesc(event.target.value)}
                    placeholder="Short appetizing description..."
                    className="w-full rounded-xl border border-fp-hairline bg-fp-surface p-3 text-base text-fp-text outline-none focus:border-amber-400 sm:text-sm"
                  />
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-bold text-fp-muted">
                    Choose Photo
                  </p>
                  <div className="grid max-h-36 grid-cols-5 gap-2 overflow-y-auto pr-1">
                    {DISH_IMAGE_OPTIONS.map((opt) => (
                      <button
                        key={opt.src}
                        type="button"
                        onClick={() => setDishImage(opt.src)}
                        className={`overflow-hidden rounded-xl border-2 ${
                          dishImage === opt.src
                            ? 'border-amber-400'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={opt.src}
                          alt={opt.label}
                          className="h-12 w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  className="min-h-[46px] w-full rounded-xl bg-amber-400 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  Publish to Live Menu
                </button>
              </form>
            </PopModal>
          </BackdropOverlay>
        ) : null}
      </AnimatePresence>

      <ExploreFooter showAccordions={false} />
    </div>
  );
};
