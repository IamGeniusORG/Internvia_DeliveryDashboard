import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Bell,
  Bike,
  Cake,
  Calendar,
  ChevronDown,
  ChevronRight,
  Heart,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  User,
  Utensils,
  X,
} from 'lucide-react';
import {
  ALL_CUISINES,
  INSPIRATION_DISHES,
  TOP_BRANDS,
} from '@/data/restaurants';
import { APP_MODES, STORE_TABS } from '@/utils/constants';
import { calculateCartTotals, filterRestaurants } from '@/utils/cart';
import { formatCurrency } from '@/utils/formatters';
import { ZONE_COORDS, rankRestaurantsByNearest } from '@/utils/geo';
import {
  SEASONAL_CALENDAR_RULES,
  computeDynamicOffer,
} from '@/domain/dynamicPricing';
import { useDashboard } from '@/hooks/useDashboard';
import { AuthModal } from '@/components/storefront/AuthModal';
import { FilterModal } from '@/components/storefront/FilterModal';
import { MenuDrawer } from '@/components/storefront/MenuDrawer';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { LiveOrderTracker } from '@/components/storefront/LiveOrderTracker';
import { ProfileDrawer } from '@/components/storefront/ProfileDrawer';
import { ExploreFooter } from '@/components/shared/ExploreFooter';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { EASE_SMOOTH } from '@/utils/motion';
import {
  CollectionsSection,
  DiningCashbackBanner,
  QuickPassModal,
  RestaurantSkeletonGrid,
} from '@/components/storefront/ModeExperience';
import { FoodShareModal } from '@/components/storefront/FoodShareModal';
import { CraveTasksModal } from '@/components/storefront/CraveTasksModal';
import { evaluateTasksProgress } from '@/domain/rewardsTasks';
import { db } from '@/db/fleetDb';

const PASSES_STORAGE_KEY = 'internvia_passes_v1';
const SHARES_COUNT_KEY = 'crave_shares_count_v1';

const loadSavedPasses = () => {
  try {
    const raw = window.localStorage.getItem(PASSES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const CATEGORY_TABS = [
  {
    id: STORE_TABS.DINING,
    label: 'Dining Out',
    icon: Utensils,
    activeText: 'text-amber-600 dark:text-amber-400',
    activeIcon: 'bg-amber-50 text-amber-600 ring-1 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/40',
    underline: 'bg-amber-500',
  },
  {
    id: STORE_TABS.DELIVERY,
    label: 'Delivery',
    icon: Bike,
    activeText: 'text-brand dark:text-rose-400',
    activeIcon: 'bg-rose-50 text-brand ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/35',
    underline: 'bg-brand',
  },
  {
    id: STORE_TABS.NIGHTLIFE,
    label: 'Nightlife',
    icon: Sparkles,
    activeText: 'text-fuchsia-600 dark:text-fuchsia-400',
    activeIcon: 'bg-fuchsia-50 text-fuchsia-600 ring-1 ring-fuchsia-300 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:ring-fuchsia-400/40',
    underline: 'bg-fuchsia-500',
  },
];

export const StorefrontView = () => {
  const {
    zones,
    selectedZone,
    setSelectedZoneId,
    liveLocation,
    isLocatingGps,
    detectLiveLocation,
    clearLiveLocation,
    storefrontPreset,
    restaurants,
    favorites,
    toggleFavorite,
    cart,
    user,
    trackedOrders,
    addToCart,
    updateCartItemQty,
    clearCart,
    placeCustomerOrder,
    rateOrder,
    setAppMode,
    loginUser,
    logoutUser,
    openShareCard,
    kitchenOpen,
    notifications,
    unreadNotificationsCount,
    markNotificationsRead,
  } = useDashboard();

  const [storeTab, setStoreTab] = useState(
    storefrontPreset.storeTab || STORE_TABS.DELIVERY
  );
  const [searchQuery, setSearchQuery] = useState(
    storefrontPreset.searchQuery || ''
  );
  const [pureVeg, setPureVeg] = useState(Boolean(storefrontPreset.pureVeg));
  const [offersOnly, setOffersOnly] = useState(
    Boolean(storefrontPreset.offersOnly)
  );
  const [cuisine, setCuisine] = useState('All');
  const [dishFilter, setDishFilter] = useState(
    storefrontPreset.dishFilter || ''
  );
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('recommended');

  const [showZoneMenu, setShowZoneMenu] = useState(false);
  const [showCuisineMenu, setShowCuisineMenu] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState(null);
  const [activeRestaurantId, setActiveRestaurantId] = useState(null);
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showCalendarMenu, setShowCalendarMenu] = useState(false);
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [quickCouponCode, setQuickCouponCode] = useState('');
  const [sharesCount, setSharesCount] = useState(() => {
    try {
      return Number.parseInt(window.localStorage.getItem(SHARES_COUNT_KEY) || '0', 10) || 0;
    } catch {
      return 0;
    }
  });
  const [previewDateIso, setPreviewDateIso] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [diningCollectionId, setDiningCollectionId] = useState(null);
  const [outdoorOnly, setOutdoorOnly] = useState(false);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [pubsOnly, setPubsOnly] = useState(false);
  const [nearestFirst, setNearestFirst] = useState(false);
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [savedPasses, setSavedPasses] = useState(loadSavedPasses);
  const [passTarget, setPassTarget] = useState(null);
  const [foodShareTarget, setFoodShareTarget] = useState(null);
  const [likedPrompt, setLikedPrompt] = useState(null);
  const gridRef = useRef(null);
  const likedTimerRef = useRef(null);

  const handleToggleFavoriteWithPrompt = (restaurant) => {
    const wasLiked = favorites.includes(restaurant.id);
    toggleFavorite(restaurant.id);
    if (likedTimerRef.current) window.clearTimeout(likedTimerRef.current);
    if (!wasLiked) {
      setLikedPrompt(restaurant);
      likedTimerRef.current = window.setTimeout(() => setLikedPrompt(null), 5000);
    } else if (likedPrompt?.id === restaurant.id) {
      setLikedPrompt(null);
    }
  };

  useEffect(
    () => () => {
      if (likedTimerRef.current) window.clearTimeout(likedTimerRef.current);
    },
    []
  );

  const handleModeSwitch = (nextTab) => {
    if (nextTab === storeTab) return;
    setStoreTab(nextTab);
    setDiningCollectionId(null);
    setOutdoorOnly(false);
    setOpenNowOnly(false);
    setPubsOnly(false);
    setIsTabLoading(true);
    window.setTimeout(() => setIsTabLoading(false), 260);
  };

  const activeAreaLabel =
    liveLocation?.label || selectedZone.name.replace(', Kolkata', '');

  const handleCollectionPick = (col) => {
    const nextId = diningCollectionId === col.id ? null : col.id;
    setDiningCollectionId(nextId);
    // Clear conflicting mode/search pills so every collection always matches its exact live count
    setOutdoorOnly(false);
    setOpenNowOnly(false);
    setPubsOnly(false);
    setCuisine('All');
    setDishFilter('');
    setSearchQuery('');
    if (!nextId) {
      setMinRating(0);
      setPureVeg(false);
      setOffersOnly(false);
      return;
    }
    setMinRating(col.minRating ?? 0);
    setPureVeg(Boolean(col.pureVeg));
    setOffersOnly(Boolean(col.offersOnly));
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSavePass = (pass) => {
    setSavedPasses((prev) => {
      const next = [pass, ...prev.slice(0, 19)];
      try {
        window.localStorage.setItem(PASSES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const diningBookingCount = savedPasses.filter((p) => p.mode === 'dining').length;
  const nightlifePassCount = savedPasses.filter((p) => p.mode === 'nightlife').length;

  const dishScrollRef = useRef(null);
  const brandScrollRef = useRef(null);

  const activeRestaurant = useMemo(
    () => restaurants.find((item) => item.id === activeRestaurantId) ?? null,
    [restaurants, activeRestaurantId]
  );

  useEffect(() => {
    setStoreTab(storefrontPreset.storeTab || STORE_TABS.DELIVERY);
    setPureVeg(Boolean(storefrontPreset.pureVeg));
    setOffersOnly(Boolean(storefrontPreset.offersOnly));
    setDishFilter(storefrontPreset.dishFilter || '');
    setSearchQuery(storefrontPreset.searchQuery || '');
  }, [storefrontPreset]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const userOriginCoords = useMemo(() => {
    if (liveLocation && Number.isFinite(liveLocation.lat) && Number.isFinite(liveLocation.lng)) {
      return [liveLocation.lat, liveLocation.lng];
    }
    return ZONE_COORDS[selectedZone.id] ?? null;
  }, [liveLocation, selectedZone.id]);

  const visibleRestaurants = useMemo(() => {
    const base = filterRestaurants(restaurants, {
      searchQuery,
      storeTab,
      pureVeg,
      cuisine,
      dishFilter,
      minRating,
      offersOnly,
      sortBy,
      zoneEtaOffset: selectedZone.etaOffset,
    });
    const filtered = base.filter((rest) => {
      if (openNowOnly && !rest.isOpen) return false;
      if (outdoorOnly && rest.rating < 4.2) return false;
      if (pubsOnly && rest.distanceKm > 5 && rest.rating < 4.1) return false;
      return true;
    });
    return nearestFirst || liveLocation
      ? rankRestaurantsByNearest(filtered, userOriginCoords)
      : filtered;
  }, [
    restaurants,
    searchQuery,
    storeTab,
    pureVeg,
    cuisine,
    dishFilter,
    minRating,
    offersOnly,
    sortBy,
    selectedZone.etaOffset,
    openNowOnly,
    outdoorOnly,
    pubsOnly,
    nearestFirst,
    liveLocation,
    userOriginCoords,
  ]);

  const cartSummary = useMemo(
    () => calculateCartTotals(cart.items),
    [cart.items]
  );

  const hasActiveFilters =
    pureVeg ||
    offersOnly ||
    cuisine !== 'All' ||
    Boolean(dishFilter) ||
    minRating > 0 ||
    sortBy !== 'recommended' ||
    Boolean(searchQuery.trim());

  const clearAllFilters = () => {
    setPureVeg(false);
    setOffersOnly(false);
    setCuisine('All');
    setDishFilter('');
    setMinRating(0);
    setSortBy('recommended');
    setSearchQuery('');
  };

  const scrollStrip = (ref) => {
    ref.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  const earnedVouchersRaw = useLiveQuery(async () => {
    try {
      return await db.vouchers.orderBy('createdAt').reverse().toArray();
    } catch {
      return [];
    }
  }, []);
  const earnedVouchers = useMemo(() => earnedVouchersRaw ?? [], [earnedVouchersRaw]);
  const savedReviewsCount =
    useLiveQuery(async () => {
      try {
        return await db.reviews.count();
      } catch {
        return 0;
      }
    }, []) ?? 0;

  const questStats = useMemo(() => {
    const uniqueRest = new Set(
      trackedOrders.map((o) => o.restaurantId || o.restaurantName).filter(Boolean)
    ).size;
    return {
      ordersCount: trackedOrders.length,
      favoritesCount: favorites.length,
      sharesCount,
      uniqueRestaurantsCount: uniqueRest,
      reviewsCount: savedReviewsCount,
    };
  }, [trackedOrders, favorites.length, sharesCount, savedReviewsCount]);

  const claimableQuestsCount = useMemo(
    () => evaluateTasksProgress(questStats, earnedVouchers).filter((t) => t.claimable).length,
    [questStats, earnedVouchers]
  );

  const incrementSharesCount = () => {
    setSharesCount((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem(SHARES_COUNT_KEY, String(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
  };

  const dynamicOffer = useMemo(
    () =>
      computeDynamicOffer({
        orderCount: trackedOrders.length,
        birthday: user?.birthday || '',
        date: previewDateIso ? new Date(`${previewDateIso}T12:00:00`) : new Date(),
      }),
    [trackedOrders.length, user?.birthday, previewDateIso]
  );

  const activeFilterCount =
    (sortBy !== 'recommended' ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (offersOnly ? 1 : 0) +
    (pureVeg ? 1 : 0);

  return (
    <div id="top" className="theme-page min-h-dvh w-full overflow-x-clip bg-white text-slate-900 dark:bg-[#0B0D12] dark:text-slate-100">
      {/* Sticky header */}
      <header className="theme-header sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0B0D12]/90">
        <div className="flex w-full flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-10 xl:px-14">
          <button
            type="button"
            onClick={() => setAppMode(APP_MODES.LANDING)}
            className="shrink-0 font-display text-3xl font-bold lowercase italic tracking-tight text-slate-950 transition-colors hover:text-brand dark:text-white dark:hover:text-brand sm:text-4xl"
          >
            crave<span className="ml-0.5 align-super text-base not-italic text-brand">✦</span>
          </button>

          <div className="order-3 flex w-full min-w-0 items-center rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#13161F] lg:order-2 lg:flex-1">
            <div className="relative shrink-0 border-r border-slate-200 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setShowZoneMenu((prev) => !prev)}
                className="flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm"
              >
                {isLocatingGps ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand" aria-hidden="true" />
                ) : liveLocation ? (
                  <LocateFixed className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                )}
                <span className="max-w-[100px] truncate sm:max-w-[140px]">
                  {isLocatingGps
                    ? 'Locating…'
                    : liveLocation
                      ? liveLocation.label
                      : 'Locate me'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <AnimatePresence>
                {showZoneMenu ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute left-0 top-full z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#13161F] dark:shadow-black/60"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        detectLiveLocation();
                        setShowZoneMenu(false);
                      }}
                      className="mb-1 flex min-h-[42px] w-full items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft px-3 text-left text-xs font-bold text-brand transition-colors hover:bg-brand/15 dark:border-brand/35 dark:bg-brand/15 dark:text-rose-300"
                    >
                      <LocateFixed className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate">
                          {liveLocation ? 'Refresh exact GPS' : 'Detect exact GPS location'}
                        </p>
                        {liveLocation ? (
                          <p className="truncate text-[10px] font-medium text-brand/80 dark:text-rose-200/80">
                            ±{liveLocation.accuracy}m · {liveLocation.label}
                          </p>
                        ) : null}
                      </div>
                    </button>
                    {liveLocation ? (
                      <button
                        type="button"
                        onClick={() => {
                          clearLiveLocation();
                          setShowZoneMenu(false);
                        }}
                        className="mb-1 flex min-h-[32px] w-full items-center justify-center rounded-lg px-3 text-[11px] font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                      >
                        Switch back to manual zone
                      </button>
                    ) : null}
                    <div className="my-1 border-t border-slate-100 dark:border-white/[0.08]" />
                    {zones.map((zone) => (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() => {
                          setSelectedZoneId(zone.id);
                          if (liveLocation) clearLiveLocation();
                          setShowZoneMenu(false);
                        }}
                        className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 text-left text-xs font-semibold ${
                          !liveLocation && zone.id === selectedZone.id
                            ? 'bg-brand-soft text-brand dark:bg-brand/15 dark:text-rose-300'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <span>{zone.name}</span>
                        <span className="tabular-nums text-[10px] opacity-75">
                          {zone.etaOffset >= 0 ? `+${zone.etaOffset}` : zone.etaOffset}m
                        </span>
                      </button>
                    ))}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className="relative flex min-w-0 flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search for restaurant, cuisine or a dish"
                aria-label="Search for restaurant, cuisine or a dish"
                className="min-h-[44px] w-full bg-transparent pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="order-2 ml-auto flex shrink-0 items-center gap-2 lg:order-3">
            {/* Live Order Notification Inbox */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifMenu((prev) => !prev);
                  if (unreadNotificationsCount > 0) markNotificationsRead();
                }}
                aria-label="Order notifications"
                title="Live order updates"
                className="relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700 transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand dark:border-white/[0.08] dark:bg-[#171B26] dark:text-slate-200 dark:hover:border-brand/45 dark:hover:bg-brand/15 dark:hover:text-rose-300"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotificationsCount > 0 ? (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 tabular-nums text-[10px] font-bold text-white">
                    {unreadNotificationsCount}
                  </span>
                ) : null}
              </button>
              <AnimatePresence>
                {showNotifMenu ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="fixed left-3 right-3 top-16 z-40 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-white/10 dark:bg-[#13161F] dark:shadow-black/70 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80"
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-white/[0.08]">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Live Order Updates
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifMenu(false);
                          setAppMode(APP_MODES.PARTNER);
                        }}
                        className="text-[11px] font-bold text-brand hover:underline dark:text-rose-400"
                      >
                        Team Console →
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                        No updates yet. Place or move an order to see live alerts.
                      </p>
                    ) : (
                      <ul className="max-h-72 space-y-1.5 overflow-y-auto">
                        {notifications.slice(0, 8).map((n) => (
                          <li
                            key={n.id}
                            className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-left dark:border-white/[0.06] dark:bg-[#1B1F2B]"
                          >
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {n.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                              {n.message}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Quests & One-Time Rewards Button */}
            <button
              type="button"
              onClick={() => setShowTasksModal(true)}
              aria-label="Open Quests & One-Time Discount Codes"
              title="Complete quests to earn random one-time discount codes"
              className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300/70 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Quests</span>
              {claimableQuestsCount > 0 ? (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 tabular-nums text-[10px] font-bold text-white">
                  {claimableQuestsCount}
                </span>
              ) : null}
            </button>

            {/* Calendar Seasonal & Usage Dynamic Offers Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCalendarMenu((prev) => !prev)}
                aria-label="Seasonal & dynamic offers calendar"
                title={`Active offer: ${dynamicOffer.bestOffer.code} (${dynamicOffer.bestOffer.percent}% OFF)`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300/70 bg-amber-50 px-2.5 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
              >
                {dynamicOffer.birthdayActive ? (
                  <Cake className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden tabular-nums xl:inline">
                  {dynamicOffer.bestOffer.percent}% OFF
                </span>
              </button>
              <AnimatePresence>
                {showCalendarMenu ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="fixed left-3 right-3 top-16 z-40 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl dark:border-white/10 dark:bg-[#13161F] dark:shadow-black/70 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-white/[0.08]">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                          Dynamic Offers Calendar
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {previewDateIso ? `Previewing ${previewDateIso}` : 'Auto-triggered by live date & usage'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCalendarMenu(false)}
                        aria-label="Close calendar offers"
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Active Best Offer Card */}
                    <div className="mt-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-2.5 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        Active Auto-Discount
                      </p>
                      <p className="mt-0.5 font-extrabold text-slate-900 dark:text-white">
                        {dynamicOffer.bestOffer.title} · {dynamicOffer.bestOffer.percent}% OFF ({dynamicOffer.bestOffer.code})
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                        Your usage tier: <strong>{dynamicOffer.usageTier.label}</strong> ({dynamicOffer.usageTier.orderCount} orders → {dynamicOffer.usageTier.percent}% base)
                      </p>
                    </div>

                    {/* Calendar Rules */}
                    <div className="fp-scrollbar mt-2.5 max-h-40 space-y-1 overflow-y-auto">
                      {SEASONAL_CALENDAR_RULES.map((rule) => {
                        const active = dynamicOffer.seasonalOffer.id === rule.id;
                        return (
                          <button
                            key={rule.id}
                            type="button"
                            onClick={() => setPreviewDateIso(rule.previewIso)}
                            className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                              active
                                ? 'border-amber-400 bg-amber-500/15 font-bold text-amber-800 dark:text-amber-200'
                                : 'border-slate-100 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/[0.06] dark:bg-[#1B1F2B] dark:text-slate-300'
                            }`}
                          >
                            <span className="truncate">
                              {rule.title} <span className="opacity-70">({rule.season})</span>
                            </span>
                            <span className="ml-2 shrink-0 tabular-nums font-extrabold">
                              {rule.percent}%
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Quick Preview Switcher */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 dark:border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => setPreviewDateIso('')}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          !previewDateIso
                            ? 'bg-brand text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                        }`}
                      >
                        Live Today
                      </button>
                      {user?.birthday ? (
                        <button
                          type="button"
                          onClick={() => {
                            const [, m, d] = user.birthday.split('-');
                            const yr = new Date().getFullYear();
                            setPreviewDateIso(`${yr}-${m}-${d}`);
                          }}
                          className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-300"
                        >
                          🎂 Test Birthday
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setShowCalendarMenu(false);
                            setAuthModalMode('signup');
                          }}
                          className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-300"
                        >
                          + Add Birthday (40% OFF)
                        </button>
                      )}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <ThemeToggle variant="storefront" />

            <button
              type="button"
              onClick={openShareCard}
              aria-label="Share project card"
              title="Share project card"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand dark:border-white/[0.08] dark:bg-[#171B26] dark:text-slate-200 dark:hover:border-brand/45 dark:hover:bg-brand/15 dark:hover:text-rose-300"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xl:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCartDrawer(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-brand-hover"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">
                {cartSummary.itemCount > 0 ? `${cartSummary.itemCount}` : 'Cart'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowProfileDrawer(true)}
              aria-label="Open customer profile"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#171B26] dark:text-slate-200 dark:hover:bg-[#1E2331]"
            >
              <User className="h-4 w-4 text-brand" aria-hidden="true" />
              <span className="hidden max-w-[70px] truncate sm:inline">
                {user ? user.name : 'Account'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Kitchen Closed Banner synced live from Chef Studio */}
      {!kitchenOpen ? (
        <div
          role="alert"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-bold text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200"
        >
          Kitchen is currently closed for tonight in Chef Studio — live checkout is paused.{' '}
          <button
            type="button"
            onClick={() => setAppMode(APP_MODES.CHEF)}
            className="ml-1 underline hover:text-amber-700 dark:hover:text-amber-100"
          >
            Reopen in Chef Studio →
          </button>
        </div>
      ) : null}

      <div className="w-full px-4 pb-8 sm:px-6 lg:px-10 xl:px-14">
        <nav
          className="mt-4 flex items-center gap-1.5 text-xs text-slate-400"
          aria-label="Breadcrumb"
        >
          <button
            type="button"
            onClick={() => setAppMode(APP_MODES.LANDING)}
            className="hover:text-brand"
          >
            Home
          </button>
          <span>/</span>
          <span>India</span>
          <span>/</span>
          <span className="text-slate-600 dark:text-slate-300">{selectedZone.name}</span>
        </nav>

        {/* Animated Category Tabs with sliding underline */}
        <div
          className="no-scrollbar mt-4 flex items-center gap-6 overflow-x-auto border-b border-slate-200 dark:border-white/[0.08] sm:gap-10"
          role="tablist"
          aria-label="Dining mode"
        >
          {CATEGORY_TABS.map(({ id, label, icon: Icon, activeText, activeIcon, underline }) => {
            const isActive = storeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleModeSwitch(id)}
                className={`relative flex shrink-0 items-center gap-3 pb-4 pt-2 text-sm font-semibold transition-colors sm:text-lg ${
                  isActive
                    ? activeText
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors sm:h-14 sm:w-14 ${
                    isActive
                      ? activeIcon
                      : 'bg-slate-100 text-slate-400 dark:bg-[#171B26] dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                </span>
                <span>{label}</span>
                {isActive ? (
                  <motion.span
                    layoutId="store-tab-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-x-0 bottom-0 h-[2.5px] rounded-full ${underline}`}
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Collections appear ABOVE filters on Dining Out & Nightlife (matching Zomato flow) */}
        {storeTab !== STORE_TABS.DELIVERY ? (
          <div className="-mx-4 sm:-mx-6 lg:-mx-10 xl:-mx-14">
            <CollectionsSection
              zoneShort={activeAreaLabel}
              restaurants={restaurants}
              storeTab={storeTab}
              activeId={diningCollectionId}
              onSelect={handleCollectionPick}
              onResetAll={() => {
                setDiningCollectionId(null);
                setMinRating(0);
                setPureVeg(false);
                setOffersOnly(false);
                setOutdoorOnly(false);
                setOpenNowOnly(false);
                setPubsOnly(false);
                setCuisine('All');
                setDishFilter('');
                setSearchQuery('');
              }}
            />
          </div>
        ) : null}

        {/* Mode-specific Filter Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFilterModal(true)}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
              activeFilterCount > 0
                ? 'border-brand bg-brand-soft text-brand dark:border-brand/50 dark:bg-brand/15 dark:text-rose-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>

          {storeTab === STORE_TABS.DELIVERY ? (
            <>
              <button
                type="button"
                onClick={() => setPureVeg((prev) => !prev)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                  pureVeg
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
                }`}
              >
                Pure Veg
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCuisineMenu((prev) => !prev)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                    cuisine !== 'All'
                      ? 'border-brand bg-brand-soft text-brand dark:border-brand/50 dark:bg-brand/15 dark:text-rose-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
                  }`}
                >
                  <span>{cuisine === 'All' ? 'Cuisines' : cuisine}</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <AnimatePresence>
                  {showCuisineMenu ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className="absolute left-0 top-full z-40 mt-2 max-h-64 w-48 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#13161F] dark:shadow-black/60"
                    >
                      {['All', ...ALL_CUISINES].map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setCuisine(item);
                            setShowCuisineMenu(false);
                          }}
                          className={`flex min-h-[36px] w-full items-center rounded-xl px-3 text-left text-xs font-semibold ${
                            cuisine === item
                              ? 'bg-brand-soft text-brand dark:bg-brand/15 dark:text-rose-300'
                              : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMinRating((prev) => (prev >= 4.5 ? 0 : 4.5))}
                className={`inline-flex min-h-[38px] items-center rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                  minRating >= 4.5
                    ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
                }`}
              >
                Rating: 4.5+
              </button>

              {storeTab === STORE_TABS.DINING ? (
                <>
                  <button
                    type="button"
                    onClick={() => setOutdoorOnly((prev) => !prev)}
                    className={`inline-flex min-h-[38px] items-center rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                      outdoorOnly
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
                    }`}
                  >
                    Outdoor Seating
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenNowOnly((prev) => !prev)}
                    className={`inline-flex min-h-[38px] items-center rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                      openNowOnly
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
                    }`}
                  >
                    Open Now
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setPubsOnly((prev) => !prev)}
                  className={`inline-flex min-h-[38px] items-center rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                    pubsOnly
                      ? 'border-fuchsia-400 bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
                  }`}
                >
                  Pubs &amp; Bars
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => {
              if (!liveLocation) detectLiveLocation();
              setNearestFirst((prev) => !prev);
            }}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
              nearestFirst || liveLocation
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
            }`}
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nearest GPS</span>
          </button>

          <button
            type="button"
            onClick={() => setOffersOnly((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
              offersOnly
                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#13161F] dark:text-slate-300 dark:hover:bg-[#1B1F2B]'
            }`}
          >
            Offers
          </button>

          {hasActiveFilters || outdoorOnly || openNowOnly || pubsOnly ? (
            <button
              type="button"
              onClick={() => {
                clearAllFilters();
                setDiningCollectionId(null);
                setOutdoorOnly(false);
                setOpenNowOnly(false);
                setPubsOnly(false);
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-brand hover:bg-brand-soft dark:text-rose-400 dark:hover:bg-brand/15"
            >
              <X className="h-3.5 w-3.5" />
              Clear all
            </button>
          ) : null}
        </div>

        {/* Mode-Adaptive Promo Banner */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`hero-${storeTab}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_SMOOTH }}
          >
            {storeTab !== STORE_TABS.DELIVERY ? (
              <DiningCashbackBanner
                isNightlife={storeTab === STORE_TABS.NIGHTLIFE}
                savedCount={
                  storeTab === STORE_TABS.NIGHTLIFE ? nightlifePassCount : diningBookingCount
                }
                onExplore={() => {
                  setOffersOnly(true);
                  gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            ) : (
              <motion.button
                type="button"
                whileHover={{ scale: 1.008 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setOffersOnly(true)}
                className="mt-6 flex w-full flex-col items-start justify-between gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-amber-400 via-orange-500 to-brand p-5 text-left text-white shadow-lg shadow-brand/15 sm:flex-row sm:items-center sm:px-7"
              >
                <div>
                  <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">
                    {dynamicOffer.birthdayActive
                      ? '🎂 Birthday Offer Unlocked!'
                      : `${dynamicOffer.seasonalOffer.season} · Auto Calendar Offer`}
                  </span>
                  <p className="mt-1.5 text-lg font-black tracking-tight sm:text-2xl">
                    {dynamicOffer.bestOffer.title}: {dynamicOffer.bestOffer.percent}% OFF ({dynamicOffer.bestOffer.code})
                  </p>
                  <p className="text-xs font-medium text-white/90">
                    Usage tier: {dynamicOffer.usageTier.label} ({dynamicOffer.usageTier.orderCount} orders · {dynamicOffer.usageTier.percent}% base) · Auto-applied in Cart
                  </p>
                </div>
                <span className="shrink-0 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-brand shadow-sm">
                  Shop Offers →
                </span>
              </motion.button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Delivery-Only Strips (Inspiration + Top Brands) */}
      {storeTab === STORE_TABS.DELIVERY ? (
        <AnimatePresence mode="wait">
          <motion.div
            key="delivery-strips"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: EASE_SMOOTH }}
          >
              {/* Inspiration strip */}
              <section className="bg-slate-50/90 py-8 dark:border-y dark:border-white/[0.05] dark:bg-[#0E1118]">
                <div className="relative w-full px-4 sm:px-6 lg:px-10 xl:px-14">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    <span className="mr-1.5 text-brand" aria-hidden="true">✦</span>
                    Inspiration for your first order
                  </h2>
                  <div className="relative mt-5">
                    <div
                      ref={dishScrollRef}
                      className="no-scrollbar flex gap-5 overflow-x-auto pb-2 sm:gap-7"
                    >
                      {INSPIRATION_DISHES.map((dish) => {
                        const isSelected = dishFilter === dish.id;
                        return (
                          <motion.button
                            key={dish.id}
                            type="button"
                            whileHover={{ y: -4 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() =>
                              setDishFilter((prev) => (prev === dish.id ? '' : dish.id))
                            }
                            className="group flex shrink-0 flex-col items-center gap-2.5 focus-visible:outline-none"
                          >
                            <span
                              className={`h-24 w-24 overflow-hidden rounded-full bg-white shadow-sm ring-2 transition-all dark:bg-[#13161F] dark:shadow-black/40 sm:h-32 sm:w-32 ${
                                isSelected
                                  ? 'ring-brand ring-offset-2 dark:ring-offset-[#0E1118]'
                                  : 'ring-transparent group-hover:ring-brand/40 dark:ring-white/10'
                              }`}
                            >
                              <img
                                src={dish.image}
                                alt={dish.label}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                              />
                            </span>
                            <span
                              className={`text-sm font-medium sm:text-base ${
                                isSelected
                                  ? 'font-bold text-brand dark:text-rose-400'
                                  : 'text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {dish.label}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => scrollStrip(dishScrollRef)}
                      aria-label="Scroll dishes right"
                      className="absolute -right-1 top-10 hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:bg-slate-50 dark:border-white/10 dark:bg-[#171B26] dark:text-slate-200 dark:hover:bg-[#1F2534] md:flex"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Top brands strip */}
              <section className="bg-white py-9 dark:bg-[#0B0D12]">
                <div className="relative w-full px-4 sm:px-6 lg:px-10 xl:px-14">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    <span className="mr-1.5 text-amber-500" aria-hidden="true">◈</span>
                    Top brands for you
                  </h2>
                  <div className="relative mt-5">
                    <div
                      ref={brandScrollRef}
                      className="no-scrollbar flex gap-5 overflow-x-auto pb-2 sm:gap-8"
                    >
                      {TOP_BRANDS.map((brand) => {
                        const eta = Math.max(12, brand.baseEta + selectedZone.etaOffset);
                        return (
                          <motion.button
                            key={brand.id}
                            type="button"
                            whileHover={{ y: -4, scale: 1.03 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setActiveRestaurantId(brand.id)}
                            className="group flex shrink-0 flex-col items-center gap-2 focus-visible:outline-none"
                          >
                            <span
                              className={`flex h-24 w-24 items-center justify-center rounded-full text-2xl font-black shadow-md ring-1 ring-slate-200 dark:shadow-black/50 dark:ring-white/15 sm:h-28 sm:w-28 ${brand.bg}`}
                            >
                              {brand.monogram}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                              {brand.name}
                            </span>
                            <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                              {eta} min
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => scrollStrip(brandScrollRef)}
                      aria-label="Scroll brands right"
                      className="absolute -right-1 top-10 hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:bg-slate-50 dark:border-white/10 dark:bg-[#171B26] dark:text-slate-200 dark:hover:bg-[#1F2534] md:flex"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </section>
          </motion.div>
        </AnimatePresence>
      ) : null}

      {/* Main Restaurants Grid */}
      <main ref={gridRef} className="mt-6 w-full scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-10 xl:px-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {storeTab === STORE_TABS.DINING ? (
              <>
                Trending dining restaurants in{' '}
                <span className="italic text-amber-500">{activeAreaLabel}</span>
              </>
            ) : storeTab === STORE_TABS.NIGHTLIFE ? (
              <>
                Nightlife: Night clubs, pubs and bars in{' '}
                <span className="italic text-fuchsia-500">{activeAreaLabel}</span>
              </>
            ) : (
              <>
                <span className="italic text-brand">{activeAreaLabel}</span>{' '}
                Restaurants
              </>
            )}
          </h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="tabular-nums font-bold">{visibleRestaurants.length}</span>{' '}
            {storeTab === STORE_TABS.DINING
              ? 'dine-in venues'
              : storeTab === STORE_TABS.NIGHTLIFE
                ? 'after-hours spots'
                : 'restaurants found'}
          </p>
        </div>

        {isTabLoading ? (
          <RestaurantSkeletonGrid />
        ) : visibleRestaurants.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center dark:border-white/15 dark:bg-[#13161F]">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              No matching restaurants
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try clearing your search or switching cuisines to see all live
              kitchens.
            </p>
            <button
              type="button"
              onClick={() => {
                clearAllFilters();
                setDiningCollectionId(null);
                setOutdoorOnly(false);
                setOpenNowOnly(false);
                setPubsOnly(false);
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <motion.div
            layout
            className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {visibleRestaurants.map((restaurant, idx) => {
              const eta = Math.max(12, restaurant.baseEtaMins + selectedZone.etaOffset);
              const isFav = favorites.includes(restaurant.id);
              return (
                <motion.article
                  key={restaurant.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.04, 0.3),
                    ease: EASE_SMOOTH,
                  }}
                  whileHover={{ y: -4 }}
                  onClick={() => setActiveRestaurantId(restaurant.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setActiveRestaurantId(restaurant.id);
                    }
                  }}
                  className={`group cursor-pointer overflow-hidden rounded-2xl border border-transparent bg-white p-2.5 transition-shadow hover:border-slate-200 hover:shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:border-white/[0.06] dark:bg-[#13161F] dark:hover:border-white/15 dark:hover:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)] ${
                    !restaurant.isOpen ? 'opacity-80' : ''
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-slate-100 dark:bg-[#1B1F2B]">
                    <img
                      src={restaurant.image}
                      alt={restaurant.name}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.src = '/images/dish-biryani.jpg';
                      }}
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        !restaurant.isOpen ? 'grayscale' : ''
                      }`}
                    />
                    {restaurant.isPromoted ? (
                      <span className="absolute left-3 top-3 rounded bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                        Promoted
                      </span>
                    ) : null}
                    <div className="absolute right-3 top-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          incrementSharesCount();
                          setFoodShareTarget({ restaurant, dish: null });
                        }}
                        aria-label={`Share ${restaurant.name}`}
                        title={`Share ${restaurant.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition-transform hover:scale-110 hover:text-brand dark:bg-black/65 dark:text-slate-100 dark:ring-1 dark:ring-white/15 dark:hover:text-amber-300"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleToggleFavoriteWithPrompt(restaurant);
                        }}
                        aria-label={isFav ? `Remove ${restaurant.name} from favorites` : `Save ${restaurant.name} to favorites`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition-transform hover:scale-110 dark:bg-black/65 dark:text-slate-100 dark:ring-1 dark:ring-white/15"
                      >
                        <Heart
                          className={`h-4 w-4 ${isFav ? 'fill-brand text-brand' : 'text-slate-600 dark:text-slate-200'}`}
                        />
                      </button>
                    </div>
                    {restaurant.offerTag ? (
                      <span className="absolute bottom-3 left-0 rounded-r-md bg-blue-600 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm">
                        ✦ {restaurant.offerTag}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-2 px-1">
                    <h3 className="truncate font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                      {restaurant.name}
                    </h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-bold text-white ${
                        restaurant.rating >= 4.4 ? 'bg-emerald-700' : 'bg-emerald-600'
                      }`}
                    >
                      <span className="tabular-nums">
                        {restaurant.rating.toFixed(1)}
                      </span>
                      <Star className="h-2.5 w-2.5 fill-white" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-3 px-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {restaurant.cuisines.join(', ')}
                    </span>
                    <span className="shrink-0 tabular-nums font-medium">
                      {storeTab === STORE_TABS.DINING
                        ? `${formatCurrency(restaurant.priceForOne * 2)} for two`
                        : storeTab === STORE_TABS.NIGHTLIFE
                          ? `${formatCurrency(restaurant.priceForOne * 2)} couple`
                          : `${formatCurrency(restaurant.priceForOne)} for one`}
                    </span>
                  </div>

                  {storeTab === STORE_TABS.DINING ? (
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 px-1 text-xs dark:border-white/[0.06]">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {restaurant.isOpen ? 'Tables Open' : 'Next slot 7 PM'}
                      </span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setPassTarget({ restaurant, mode: 'dining' });
                        }}
                        className="min-h-[34px] rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 text-[11px] font-bold text-amber-700 transition-colors hover:bg-amber-400 hover:text-slate-950 dark:text-amber-300 dark:hover:bg-amber-400 dark:hover:text-slate-950"
                      >
                        Reserve Table
                      </button>
                    </div>
                  ) : storeTab === STORE_TABS.NIGHTLIFE ? (
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 px-1 text-xs dark:border-white/[0.06]">
                      <span className="inline-flex items-center gap-1 font-semibold text-fuchsia-600 dark:text-fuchsia-300">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-fuchsia-400" />
                        {restaurant.rating >= 4.4 ? 'Live DJ · till 2 AM' : 'Open till 1:30 AM'}
                      </span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setPassTarget({ restaurant, mode: 'nightlife' });
                        }}
                        className="min-h-[34px] rounded-lg border border-fuchsia-400/50 bg-fuchsia-500/15 px-3 text-[11px] font-bold text-fuchsia-700 transition-colors hover:bg-fuchsia-500 hover:text-white dark:text-fuchsia-300"
                      >
                        Guestlist Pass
                      </button>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center justify-between px-1 text-xs">
                      {restaurant.isOpen ? (
                        <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                          {eta}–{eta + 5} min
                        </span>
                      ) : (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          Currently not accepting orders
                        </span>
                      )}
                      {restaurant.isPureVeg ? (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-500/25">
                          PURE VEG
                        </span>
                      ) : null}
                    </div>
                  )}
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </main>

      {/* Zomato-style Accordions + Light Multi-Column Footer (matching Screenshot 3) */}
      <ExploreFooter showAccordions />

      {/* Red Scroll-to-Top FAB */}
      <AnimatePresence>
        {showScrollTop ? (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll to top"
            className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-xl hover:bg-brand-hover"
          >
            <ArrowUp className="h-5 w-5" />
          </motion.button>
        ) : null}
      </AnimatePresence>

      {/* Floating real-time order tracker */}
      <LiveOrderTracker
        trackedOrders={trackedOrders}
        onRateOrder={rateOrder}
        onOpenPartner={setAppMode}
      />

      {/* Quick "Liked! Share with friends" floating invite pill */}
      <AnimatePresence>
        {likedPrompt ? (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className="safe-bottom fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-[#13161F]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-xl sm:bottom-6"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Heart className="h-4 w-4 shrink-0 fill-rose-500 text-rose-500" aria-hidden="true" />
              <p className="truncate text-xs font-semibold">
                Liked <strong className="text-white">{likedPrompt.name}</strong>!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFoodShareTarget({ restaurant: likedPrompt, dish: null });
                setLikedPrompt(null);
              }}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-fp-crimson px-3 text-xs font-bold text-white hover:bg-brand-hover"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Card</span>
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {foodShareTarget ? (
          <FoodShareModal
            restaurant={foodShareTarget.restaurant}
            dish={foodShareTarget.dish}
            zoneLabel={selectedZone.name}
            userName={user?.name ?? ''}
            isFavorite={favorites.includes(foodShareTarget.restaurant.id)}
            onToggleFavorite={toggleFavorite}
            onClose={() => setFoodShareTarget(null)}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {passTarget ? (
          <QuickPassModal
            restaurant={passTarget.restaurant}
            mode={passTarget.mode}
            onConfirm={handleSavePass}
            onClose={() => setPassTarget(null)}
          />
        ) : null}
      </AnimatePresence>

      {/* Animated Drawers & Modals */}
      <AnimatePresence>
        {authModalMode ? (
          <AuthModal
            mode={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onAuthenticate={loginUser}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showFilterModal ? (
          <FilterModal
            initial={{ sortBy, minRating, offersOnly, pureVeg }}
            onClose={() => setShowFilterModal(false)}
            onApply={(next) => {
              setSortBy(next.sortBy);
              setMinRating(next.minRating);
              setOffersOnly(next.offersOnly);
              setPureVeg(next.pureVeg);
            }}
            onClear={clearAllFilters}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {activeRestaurant ? (
          <MenuDrawer
            restaurant={activeRestaurant}
            allRestaurants={restaurants}
            originCoords={userOriginCoords}
            zoneEtaOffset={selectedZone.etaOffset}
            cart={cart}
            onAddItem={addToCart}
            onUpdateQty={updateCartItemQty}
            onSwitchRestaurant={(restId) => setActiveRestaurantId(restId)}
            onShareDish={(rest, dish) => setFoodShareTarget({ restaurant: rest, dish })}
            onOpenCart={() => {
              setActiveRestaurantId(null);
              setShowCartDrawer(true);
            }}
            onClose={() => setActiveRestaurantId(null)}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showTasksModal ? (
          <CraveTasksModal
            stats={questStats}
            vouchers={earnedVouchers}
            onApplyVoucher={(code) => {
              setQuickCouponCode(code);
              setShowCartDrawer(true);
            }}
            onClose={() => setShowTasksModal(false)}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showCartDrawer ? (
          <CartDrawer
            cart={cart}
            user={user}
            selectedZone={selectedZone}
            dynamicOffer={dynamicOffer}
            earnedVouchers={earnedVouchers}
            initialCouponCode={quickCouponCode}
            kitchenOpen={kitchenOpen}
            onUpdateQty={updateCartItemQty}
            onClearCart={clearCart}
            onPlaceOrder={placeCustomerOrder}
            onClose={() => {
              setQuickCouponCode('');
              setShowCartDrawer(false);
            }}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showProfileDrawer ? (
          <ProfileDrawer
            user={user}
            favorites={favorites}
            restaurants={restaurants}
            trackedOrders={trackedOrders}
            selectedZone={selectedZone}
            liveLocation={liveLocation}
            onSelectRestaurant={(rest) => setActiveRestaurantId(rest.id)}
            onToggleFavorite={toggleFavorite}
            onShareRestaurant={(rest) => {
              setShowProfileDrawer(false);
              setFoodShareTarget({ restaurant: rest, dish: null });
            }}
            onSwitchMode={setAppMode}
            onLogout={logoutUser}
            onOpenAuth={setAuthModalMode}
            onClose={() => setShowProfileDrawer(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
};
