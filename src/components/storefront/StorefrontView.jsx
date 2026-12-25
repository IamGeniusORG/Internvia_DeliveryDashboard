import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Bike,
  ChefHat,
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
import { useDashboard } from '@/hooks/useDashboard';
import { AuthModal } from '@/components/storefront/AuthModal';
import { FilterModal } from '@/components/storefront/FilterModal';
import { MenuDrawer } from '@/components/storefront/MenuDrawer';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { LiveOrderTracker } from '@/components/storefront/LiveOrderTracker';
import { ProfileDrawer } from '@/components/storefront/ProfileDrawer';
import { ExploreFooter } from '@/components/shared/ExploreFooter';
import { EASE_SMOOTH } from '@/utils/motion';

const CATEGORY_TABS = [
  { id: STORE_TABS.DINING, label: 'Dining Out', icon: Utensils },
  { id: STORE_TABS.DELIVERY, label: 'Delivery', icon: Bike },
  { id: STORE_TABS.NIGHTLIFE, label: 'Nightlife', icon: Sparkles },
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
    orderCounts,
    addToCart,
    updateCartItemQty,
    clearCart,
    placeCustomerOrder,
    rateOrder,
    setAppMode,
    loginUser,
    logoutUser,
    openShareCard,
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
  const [showScrollTop, setShowScrollTop] = useState(false);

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

  const visibleRestaurants = useMemo(
    () =>
      filterRestaurants(restaurants, {
        searchQuery,
        storeTab,
        pureVeg,
        cuisine,
        dishFilter,
        minRating,
        offersOnly,
        sortBy,
        zoneEtaOffset: selectedZone.etaOffset,
      }),
    [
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
    ]
  );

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

  const activeFilterCount =
    (sortBy !== 'recommended' ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (offersOnly ? 1 : 0) +
    (pureVeg ? 1 : 0);

  return (
    <div id="top" className="min-h-screen w-full overflow-x-hidden bg-white text-slate-900">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap">
          <button
            type="button"
            onClick={() => setAppMode(APP_MODES.LANDING)}
            className="shrink-0 font-display text-3xl font-bold lowercase italic tracking-tight text-slate-950 transition-colors hover:text-brand sm:text-4xl"
          >
            crave<span className="ml-0.5 align-super text-base not-italic text-brand">✦</span>
          </button>

          <div className="order-3 flex w-full min-w-0 items-center rounded-xl border border-slate-200 bg-white shadow-sm lg:order-2 lg:flex-1">
            <div className="relative shrink-0 border-r border-slate-200">
              <button
                type="button"
                onClick={() => setShowZoneMenu((prev) => !prev)}
                className="flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-semibold text-slate-700 sm:text-sm"
              >
                {isLocatingGps ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand" aria-hidden="true" />
                ) : liveLocation ? (
                  <LocateFixed className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                )}
                <span className="max-w-[100px] truncate sm:max-w-[140px]">
                  {isLocatingGps
                    ? 'Locating…'
                    : liveLocation
                      ? liveLocation.label
                      : selectedZone.name.replace(', Kolkata', '')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <AnimatePresence>
                {showZoneMenu ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute left-0 top-full z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        detectLiveLocation();
                        setShowZoneMenu(false);
                      }}
                      className="mb-1 flex min-h-[42px] w-full items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft px-3 text-left text-xs font-bold text-brand transition-colors hover:bg-brand/15"
                    >
                      <LocateFixed className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate">
                          {liveLocation ? 'Refresh exact GPS' : 'Detect exact GPS location'}
                        </p>
                        {liveLocation ? (
                          <p className="truncate text-[10px] font-medium text-brand/80">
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
                        className="mb-1 flex min-h-[32px] w-full items-center justify-center rounded-lg px-3 text-[11px] font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                      >
                        Switch back to manual zone
                      </button>
                    ) : null}
                    <div className="my-1 border-t border-slate-100" />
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
                            ? 'bg-brand-soft text-brand'
                            : 'text-slate-700 hover:bg-slate-50'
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
                className="min-h-[44px] w-full bg-transparent pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="order-2 ml-auto flex shrink-0 items-center gap-2 lg:order-3">
            <button
              type="button"
              onClick={openShareCard}
              aria-label="Share project card"
              title="Share project card"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xl:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.CHEF)}
              title="Open Chef Studio"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100"
            >
              <ChefHat className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xl:inline">Chef</span>
            </button>

            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.PARTNER)}
              className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
            >
              <Bike className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Partner</span>
              {orderCounts.Pending > 0 ? (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 tabular-nums text-[10px] font-bold text-white">
                  {orderCounts.Pending}
                </span>
              ) : null}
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <User className="h-4 w-4 text-brand" aria-hidden="true" />
              <span className="hidden max-w-[70px] truncate sm:inline">
                {user ? user.name : 'Account'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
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
          <span className="text-slate-600">{selectedZone.name}</span>
        </nav>

        {/* Animated Category Tabs with sliding underline */}
        <div
          className="no-scrollbar mt-4 flex items-center gap-6 overflow-x-auto border-b border-slate-200 sm:gap-10"
          role="tablist"
          aria-label="Dining mode"
        >
          {CATEGORY_TABS.map(({ id, label, icon: Icon }) => {
            const isActive = storeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStoreTab(id)}
                className={`relative flex shrink-0 items-center gap-3 pb-4 pt-2 text-sm font-semibold transition-colors sm:text-lg ${
                  isActive ? 'text-brand' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors sm:h-14 sm:w-14 ${
                    isActive
                      ? 'bg-amber-50 text-brand ring-1 ring-amber-200'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                </span>
                <span>{label}</span>
                {isActive ? (
                  <motion.span
                    layoutId="store-tab-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-brand"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Filter pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFilterModal(true)}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
              activeFilterCount > 0
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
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

          <button
            type="button"
            onClick={() => setPureVeg((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
              pureVeg
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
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
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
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
                  className="absolute left-0 top-full z-40 mt-2 max-h-64 w-48 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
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
                          ? 'bg-brand-soft text-brand'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => setOffersOnly((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center rounded-lg border px-3 text-xs font-semibold transition-colors sm:text-sm ${
              offersOnly
                ? 'border-blue-300 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Offers
          </button>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-brand hover:bg-brand-soft"
            >
              <X className="h-3.5 w-3.5" />
              Clear all
            </button>
          ) : null}
        </div>

        {/* Hurry Offers interactive promo banner (Figma User kit inspiration) */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.008 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setOffersOnly(true)}
          className="mt-6 flex w-full flex-col items-start justify-between gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-amber-400 via-orange-500 to-brand p-5 text-left text-white shadow-lg shadow-brand/15 sm:flex-row sm:items-center sm:px-7"
        >
          <div>
            <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">
              Hurry Offers!
            </span>
            <p className="mt-1.5 text-lg font-black tracking-tight sm:text-2xl">
              Use code FLAT50 or SAVE100 on your next live order
            </p>
            <p className="text-xs font-medium text-white/90">
              Tap to view all kitchens with active discounts in {selectedZone.name.replace(', Kolkata', '')}
            </p>
          </div>
          <span className="shrink-0 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-brand shadow-sm">
            Shop Offers →
          </span>
        </motion.button>
      </div>

      {/* Inspiration strip */}
      <section className="bg-slate-50/90 py-8">
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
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
                      className={`h-24 w-24 overflow-hidden rounded-full bg-white shadow-sm ring-2 transition-all sm:h-32 sm:w-32 ${
                        isSelected
                          ? 'ring-brand ring-offset-2'
                          : 'ring-transparent group-hover:ring-brand/40'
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
                        isSelected ? 'font-bold text-brand' : 'text-slate-700'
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
              className="absolute -right-1 top-10 hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:bg-slate-50 md:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Top brands strip */}
      <section className="bg-white py-9">
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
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
                      className={`flex h-24 w-24 items-center justify-center rounded-full text-2xl font-black shadow-md ring-1 ring-slate-200 sm:h-28 sm:w-28 ${brand.bg}`}
                    >
                      {brand.monogram}
                    </span>
                    <span className="text-sm font-semibold text-slate-800">
                      {brand.name}
                    </span>
                    <span className="tabular-nums text-xs text-slate-500">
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
              className="absolute -right-1 top-10 hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md hover:bg-slate-50 md:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Main 3-column Restaurants Grid */}
      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            <span className="italic text-brand">{storeTab}</span> in{' '}
            {selectedZone.name.replace(', Kolkata', '')}
          </h2>
          <p className="text-xs font-medium text-slate-500">
            <span className="tabular-nums font-bold">{visibleRestaurants.length}</span>{' '}
            restaurants found
          </p>
        </div>

        {visibleRestaurants.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
            <p className="text-base font-bold text-slate-900">
              No matching restaurants
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search or switching cuisines to see all live
              kitchens.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-4 min-h-[44px] rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <motion.div
            layout
            className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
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
                  className={`group cursor-pointer overflow-hidden rounded-2xl border border-transparent bg-white p-2.5 transition-shadow hover:border-slate-200 hover:shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    !restaurant.isOpen ? 'opacity-80' : ''
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-slate-100">
                    <img
                      src={restaurant.image}
                      alt={restaurant.name}
                      loading="lazy"
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        !restaurant.isOpen ? 'grayscale' : ''
                      }`}
                    />
                    {restaurant.isPromoted ? (
                      <span className="absolute left-3 top-3 rounded bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                        Promoted
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleFavorite(restaurant.id);
                      }}
                      aria-label={isFav ? `Remove ${restaurant.name} from favorites` : `Save ${restaurant.name} to favorites`}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition-transform hover:scale-110"
                    >
                      <Heart
                        className={`h-4 w-4 ${isFav ? 'fill-brand text-brand' : 'text-slate-600'}`}
                      />
                    </button>
                    {restaurant.offerTag ? (
                      <span className="absolute bottom-3 left-0 rounded-r-md bg-blue-600 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm">
                        ✦ {restaurant.offerTag}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-2 px-1">
                    <h3 className="truncate font-display text-lg font-bold tracking-tight text-slate-900">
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

                  <div className="mt-1 flex items-center justify-between gap-3 px-1 text-xs text-slate-500">
                    <span className="truncate">
                      {restaurant.cuisines.join(', ')}
                    </span>
                    <span className="shrink-0 tabular-nums font-medium">
                      {formatCurrency(restaurant.priceForOne)} for one
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between px-1 text-xs">
                    {restaurant.isOpen ? (
                      <span className="tabular-nums font-semibold text-slate-700">
                        {eta}–{eta + 5} min
                      </span>
                    ) : (
                      <span className="font-semibold text-rose-600">
                        Currently not accepting orders
                      </span>
                    )}
                    {restaurant.isPureVeg ? (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        PURE VEG
                      </span>
                    ) : null}
                  </div>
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
            zoneEtaOffset={selectedZone.etaOffset}
            cart={cart}
            onAddItem={addToCart}
            onUpdateQty={updateCartItemQty}
            onOpenCart={() => {
              setActiveRestaurantId(null);
              setShowCartDrawer(true);
            }}
            onClose={() => setActiveRestaurantId(null)}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showCartDrawer ? (
          <CartDrawer
            cart={cart}
            user={user}
            selectedZone={selectedZone}
            onUpdateQty={updateCartItemQty}
            onClearCart={clearCart}
            onPlaceOrder={placeCustomerOrder}
            onClose={() => setShowCartDrawer(false)}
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
            onSelectRestaurant={(rest) => setActiveRestaurantId(rest.id)}
            onToggleFavorite={toggleFavorite}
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
