import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  CalendarClock,
  ChefHat,
  ChevronRight,
  ChevronsDown,
  Gift,
  Leaf,
  MapPin,
  PartyPopper,
  Percent,
  Share2,
  Sparkles,
  Star,
  Store,
  TrainFront,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import { HERO_SLIDES, INSPIRATION_DISHES, RESTAURANTS } from '@/data/restaurants';
import { APP_MODES } from '@/utils/constants';
import { useDashboard } from '@/hooks/useDashboard';
import { RevealBlock } from '@/components/ui/MotionPrimitives';
import { EASE_SMOOTH } from '@/utils/motion';
import { ExploreFooter } from '@/components/shared/ExploreFooter';

const HERO_INTERVAL_MS = 3800;

const FEATURED_HERO_DISHES = [
  {
    id: 'biryani',
    name: 'Kolkata Chicken Biryani',
    place: 'Arsalan Royal Kitchen',
    price: '₹320',
    rating: '4.5',
    eta: '32 min',
    image: '/images/dish-biryani.jpg',
    tag: 'Bestseller',
  },
  {
    id: 'pizza',
    name: 'Wood-Fired Pepperoni',
    place: 'NY Pizza Factory',
    price: '₹420',
    rating: '4.3',
    eta: '24 min',
    image: '/images/dish-pizza.jpg',
    tag: '30% OFF',
  },
  {
    id: 'burger',
    name: 'Double Cheddar Smash',
    place: 'Smash & Stack Co.',
    price: '₹279',
    rating: '4.5',
    eta: '21 min',
    image: '/images/dish-burger.jpg',
    tag: 'Top Rated',
  },
  {
    id: 'momos',
    name: 'Steamed Himalayan Momos',
    place: 'Momo I Am',
    price: '₹185',
    rating: '4.6',
    eta: '22 min',
    image: '/images/dish-momos.jpg',
    tag: 'Hot Pick',
  },
  {
    id: 'fried rice',
    name: 'Schezwan Wok Fried Rice',
    place: 'Chow & Wok Express',
    price: '₹220',
    rating: '4.2',
    eta: '25 min',
    image: '/images/dish-friedrice.jpg',
    tag: 'Trending',
  },
  {
    id: 'waffle',
    name: 'Belgian Chocolate Waffle',
    place: 'Belgian Waffle Studio',
    price: '₹215',
    rating: '4.7',
    eta: '18 min',
    image: '/images/dish-dessert.jpg',
    tag: 'Sweet Deal',
  },
  {
    id: 'pasta',
    name: 'Penne Arrabbiata Basil',
    place: 'Bella Napoli Trattoria',
    price: '₹310',
    rating: '4.6',
    eta: '25 min',
    image: '/images/dish-pasta.jpg',
    tag: 'Chef Special',
  },
  {
    id: 'sushi',
    name: 'Assorted Sushi Platter',
    place: 'Sakura Zen Kitchen',
    price: '₹540',
    rating: '4.7',
    eta: '29 min',
    image: '/images/dish-sushi.jpg',
    tag: 'Signature',
  },
];

const LEFT_FEATURES = [
  { label: 'Healthy', icon: Leaf, tone: 'text-emerald-600 bg-emerald-50', preset: { pureVeg: true } },
  { label: 'Pure Veg Mode', icon: Leaf, tone: 'text-green-600 bg-green-50', preset: { pureVeg: true } },
  { label: 'Plan a Party', icon: PartyPopper, tone: 'text-amber-600 bg-amber-50', preset: { dishFilter: 'thali' } },
  { label: 'Gift Cards', icon: Gift, tone: 'text-rose-600 bg-rose-50', preset: { offersOnly: true } },
];

const RIGHT_FEATURES = [
  { label: 'Gourmet', icon: UtensilsCrossed, tone: 'text-indigo-600 bg-indigo-50', preset: { storeTab: 'Dining Out' } },
  { label: 'Live Offers', icon: Percent, tone: 'text-blue-600 bg-blue-50', preset: { offersOnly: true } },
  { label: 'Fast Express', icon: TrainFront, tone: 'text-sky-600 bg-sky-50', preset: { storeTab: 'Delivery' } },
  { label: 'Collections', icon: Sparkles, tone: 'text-purple-600 bg-purple-50', preset: { storeTab: 'Nightlife' } },
];

const AMBIENT_ORBS = [
  { id: 'orb-1', left: '12%', top: '24%', size: 10, duration: 7 },
  { id: 'orb-2', left: '28%', top: '68%', size: 6, duration: 9 },
  { id: 'orb-3', left: '72%', top: '18%', size: 8, duration: 8 },
  { id: 'orb-4', left: '84%', top: '72%', size: 12, duration: 10 },
  { id: 'orb-5', left: '54%', top: '34%', size: 5, duration: 6 },
];

export const LandingView = () => {
  const {
    setAppMode,
    openStorefrontWithPreset,
    orders,
    earningsSummary,
    isOnline,
    selectedZone,
    openShareCard,
  } = useDashboard();

  const [dishIndex, setDishIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setDishIndex((prev) => (prev + 1) % FEATURED_HERO_DISHES.length);
    }, HERO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, []);

  const activeHeroDish = FEATURED_HERO_DISHES[dishIndex];
  const activeBgSlide = HERO_SLIDES[dishIndex % HERO_SLIDES.length];
  const liveDeliveredCount = earningsSummary.completedCount;
  const openRestaurantsCount = RESTAURANTS.filter((rest) => rest.isOpen).length;

  return (
    <div id="top" className="min-h-screen w-full overflow-x-hidden bg-white text-slate-900">
      {/* Full-bleed Animated Morphing Hero */}
      <section className="relative flex min-h-[94vh] w-full flex-col justify-center overflow-hidden bg-slate-950 text-white">
        {/* Ken Burns atmospheric background crossfade */}
        <AnimatePresence mode="sync">
          <motion.div
            key={activeBgSlide.id}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1.02 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 1.35, ease: EASE_SMOOTH }}
            aria-hidden="true"
            className={`absolute inset-0 bg-gradient-to-br ${activeBgSlide.fallbackGradient}`}
          >
            <img
              src={activeBgSlide.image}
              alt=""
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
          </motion.div>
        </AnimatePresence>

        {/* Rich gradient scrim */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/75"
          aria-hidden="true"
        />

        {/* Ambient floating particles */}
        {AMBIENT_ORBS.map((orb) => (
          <motion.span
            key={orb.id}
            aria-hidden="true"
            style={{
              left: orb.left,
              top: orb.top,
              width: orb.size,
              height: orb.size,
            }}
            animate={{
              y: [-16, 16, -16],
              x: [-8, 10, -8],
              opacity: [0.18, 0.5, 0.18],
            }}
            transition={{
              duration: orb.duration,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute rounded-full bg-amber-300/60 blur-[1px]"
          />
        ))}

        {/* Floating top nav */}
        <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-2 text-xs font-medium text-white/90 sm:text-sm">
            <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
            <span className="truncate">{selectedZone.name}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={openShareCard}
              aria-label="Share project card"
              title="Share project card"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-amber-300/60 hover:bg-white/20 sm:text-sm"
            >
              <Share2 className="h-4 w-4 text-amber-200" aria-hidden="true" />
              <span className="hidden md:inline">Share</span>
            </button>
            <button
              type="button"
              onClick={() => openStorefrontWithPreset()}
              className="min-h-[40px] rounded-full px-3 text-xs font-semibold text-white/95 transition-colors hover:bg-white/15 sm:text-sm"
            >
              Order Food
            </button>
            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.CHEF)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-500/15 px-3 text-xs font-semibold text-amber-100 backdrop-blur-md transition-colors hover:bg-amber-500/25 sm:text-sm"
            >
              <ChefHat className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Chef Studio</span>
            </button>
            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.PARTNER)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:text-sm"
            >
              <Bike className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Rider Portal</span>
            </button>
          </div>
        </header>

        {/* Two-column animated hero: Copy + Orbiting Morphing Dish Stage */}
        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-5 pb-20 pt-24 lg:grid-cols-12 lg:gap-8 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_SMOOTH }}
            className="text-center lg:col-span-6 lg:text-left"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-accent text-sm italic tracking-wide text-amber-200 backdrop-blur-md sm:text-base">
              <span aria-hidden="true">✦</span>
              <span>Customer · Chef Studio · Rider Dashboard</span>
              <span aria-hidden="true">✦</span>
            </span>

            <p className="mt-5 font-display text-6xl font-bold lowercase italic tracking-tight text-white drop-shadow-sm sm:text-8xl">
              crave<span className="ml-1 text-3xl text-amber-300 not-italic align-super sm:text-4xl">✦</span>
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
              From sizzling wok to your doorstep,{' '}
              <span className="text-luxury-shimmer font-display italic">live.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl font-accent text-lg italic leading-relaxed text-white/90 sm:text-xl lg:mx-0">
              “Watch dishes transition live, order with real promo codes, cook in
              Chef Studio, &amp; deliver inside FleetPulse — synchronized in real time.”
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => openStorefrontWithPreset()}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-brand px-7 text-base font-bold text-white shadow-lg shadow-brand/35 transition-colors hover:bg-brand-hover"
              >
                <span>Order Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setAppMode(APP_MODES.CHEF)}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/20 px-5 text-sm font-bold text-amber-100 backdrop-blur-md hover:bg-amber-500/30"
              >
                <ChefHat className="h-4 w-4" aria-hidden="true" />
                <span>Chef Studio</span>
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setAppMode(APP_MODES.PARTNER)}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-white/25 bg-black/40 px-5 text-sm font-semibold text-white backdrop-blur-md hover:bg-black/60"
              >
                <Bike className="h-4 w-4" aria-hidden="true" />
                <span>Rider App</span>
              </motion.button>
            </div>
          </motion.div>

          {/* Animated circular morphing dish showcase */}
          <div className="relative flex flex-col items-center justify-center lg:col-span-6">
            <div className="relative flex h-[300px] w-[300px] items-center justify-center sm:h-[400px] sm:w-[400px]">
              {/* Rotating dashed orbital ring */}
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-dashed border-white/25"
              />
              <motion.div
                aria-hidden="true"
                animate={{ rotate: -360 }}
                transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-5 rounded-full border border-brand/40"
              />

              {/* Glow aura */}
              <div
                aria-hidden="true"
                className="absolute inset-12 rounded-full bg-brand/25 blur-3xl"
              />

              {/* Morphing active food plate */}
              <AnimatePresence mode="wait">
                <motion.button
                  key={activeHeroDish.id}
                  type="button"
                  onClick={() =>
                    openStorefrontWithPreset({ dishFilter: activeHeroDish.id })
                  }
                  initial={{ opacity: 0, scale: 0.65, rotate: -22, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 1.18, rotate: 24, filter: 'blur(8px)' }}
                  transition={{ duration: 0.65, ease: EASE_SMOOTH }}
                  className="group relative h-[220px] w-[220px] overflow-hidden rounded-full border-[6px] border-white/90 bg-slate-900 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)] sm:h-[296px] sm:w-[296px]"
                  aria-label={`Order ${activeHeroDish.name}`}
                >
                  <img
                    src={activeHeroDish.image}
                    alt={activeHeroDish.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent pb-4 pt-8 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    Tap to order →
                  </span>
                </motion.button>
              </AnimatePresence>

              {/* Floating dish badge top-right */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`tag-${activeHeroDish.id}`}
                  initial={{ opacity: 0, y: -12, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.9 }}
                  transition={{ duration: 0.4 }}
                  className="absolute right-0 top-6 rounded-2xl border border-white/20 bg-white/95 px-3.5 py-2 text-slate-900 shadow-xl backdrop-blur-md sm:right-2 sm:top-10"
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="tabular-nums">{activeHeroDish.rating}</span>
                    <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">
                      {activeHeroDish.tag}
                    </span>
                  </div>
                  <p className="mt-0.5 tabular-nums text-[11px] font-semibold text-slate-500">
                    {activeHeroDish.eta} · {activeHeroDish.price}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Floating active dish caption bottom-left */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`cap-${activeHeroDish.id}`}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.45 }}
                  className="absolute bottom-2 left-0 max-w-[210px] rounded-2xl border border-white/20 bg-slate-950/90 px-4 py-2.5 text-left text-white shadow-xl backdrop-blur-md sm:bottom-6 sm:left-0"
                >
                  <p className="truncate text-xs font-extrabold">
                    {activeHeroDish.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-300">
                    {activeHeroDish.place}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Interactive dish thumbnail selector strip */}
            <div className="mt-6 flex items-center gap-2.5">
              {FEATURED_HERO_DISHES.map((dish, idx) => {
                const isSelected = idx === dishIndex;
                return (
                  <button
                    key={dish.id}
                    type="button"
                    onClick={() => setDishIndex(idx)}
                    aria-label={`Preview ${dish.name}`}
                    className={`relative h-11 w-11 overflow-hidden rounded-full border-2 transition-all sm:h-12 sm:w-12 ${
                      isSelected
                        ? 'scale-110 border-brand ring-2 ring-white/80'
                        : 'border-white/30 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={dish.image}
                      alt={dish.name}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <a
          href="#better-food"
          className="absolute inset-x-0 bottom-5 z-10 mx-auto inline-flex w-fit flex-col items-center gap-1 text-xs font-medium text-white/80 transition-colors hover:text-white"
        >
          <span>Scroll down</span>
          <ChevronsDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
        </a>
      </section>

      {/* "Better food for more people" section */}
      <section
        id="better-food"
        className="relative overflow-hidden bg-white px-4 py-20 sm:px-8 sm:py-28"
      >
        <svg
          className="pointer-events-none absolute inset-x-0 top-6 h-48 w-full text-rose-100"
          viewBox="0 0 1440 200"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M-60 150 C 260 10, 560 220, 920 80 C 1180 -20, 1340 160, 1500 90"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </svg>

        <motion.img
          src="/images/dish-momos.jpg"
          alt=""
          aria-hidden="true"
          animate={{ y: [-8, 10, -8], rotate: [4, 8, 4] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute right-6 top-10 hidden h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white lg:block xl:right-16 xl:h-36 xl:w-36"
        />
        <motion.img
          src="/images/dish-pizza.jpg"
          alt=""
          aria-hidden="true"
          animate={{ y: [10, -8, 10], rotate: [10, 6, 10] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-10 right-6 hidden h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white lg:block xl:right-24 xl:h-36 xl:w-36"
        />
        <motion.img
          src="/images/dish-burger.jpg"
          alt=""
          aria-hidden="true"
          animate={{ y: [-6, 12, -6], rotate: [-8, -3, -8] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-6 top-20 hidden h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white lg:block xl:left-16 xl:h-36 xl:w-36"
        />

        <RevealBlock className="relative mx-auto max-w-4xl text-center">
          <div className="flourish-rule mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-rose-400">
            <span className="h-px w-10 bg-rose-200" aria-hidden="true" />
            <span>✦ Crafted with Passion ✦</span>
            <span className="h-px w-10 bg-rose-200" aria-hidden="true" />
          </div>
          <h2 className="font-display text-4xl font-bold tracking-tight text-brand sm:text-6xl">
            Better food for
            <br />
            <span className="italic">more people</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg font-accent text-xl italic leading-relaxed text-slate-600">
            “Built as a live, animated 3-sided platform: Customers order, Chefs
            cook &amp; manage menus, and Riders deliver — all in real time.”
          </p>

          <div className="mt-12 grid grid-cols-1 divide-y divide-slate-100 rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)] sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:p-8">
            <div className="flex items-center justify-center gap-3 py-4 sm:py-0">
              <div className="text-left">
                <p className="tabular-nums text-2xl font-extrabold text-slate-900">
                  {openRestaurantsCount} open now
                </p>
                <p className="text-xs font-medium text-slate-500">
                  kitchens across Kolkata
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <div className="flex items-center justify-center gap-3 py-4 sm:py-0">
              <div className="text-left">
                <p className="tabular-nums text-2xl font-extrabold text-slate-900">
                  {INSPIRATION_DISHES.length} live cravings
                </p>
                <p className="text-xs font-medium text-slate-500">
                  dynamic ETA by zone
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <div className="flex items-center justify-center gap-3 py-4 sm:py-0">
              <div className="text-left">
                <p className="tabular-nums text-2xl font-extrabold text-slate-900">
                  {liveDeliveredCount} / {orders.length}
                </p>
                <p className="text-xs font-medium text-slate-500">
                  orders delivered this shift
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* "What's waiting for you on the app?" */}
      <section className="bg-gradient-to-b from-rose-50/80 via-rose-50/40 to-white px-4 py-20 sm:px-8 sm:py-24">
        <RevealBlock className="mx-auto max-w-6xl text-center">
          <div className="flourish-rule mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-rose-400">
            <span className="h-px w-10 bg-rose-200" aria-hidden="true" />
            <span>❖ Signature Features ❖</span>
            <span className="h-px w-10 bg-rose-200" aria-hidden="true" />
          </div>
          <h2 className="font-display text-4xl font-bold tracking-tight text-brand sm:text-6xl">
            What&apos;s waiting for you
            <br />
            <span className="italic">on the app?</span>
          </h2>
          <p className="mx-auto mt-3 max-w-lg font-accent text-xl italic text-slate-600">
            Tap any feature card to jump straight into the live directory with
            that exact filter enabled.
          </p>

          <div className="mt-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_auto_1fr]">
            <div className="grid grid-cols-2 gap-3.5">
              {LEFT_FEATURES.map(({ label, icon: Icon, tone, preset }) => (
                <motion.button
                  key={label}
                  type="button"
                  whileHover={{ y: -5, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openStorefrontWithPreset(preset)}
                  className="flex min-h-[116px] flex-col items-center justify-center gap-2.5 rounded-3xl border border-rose-100 bg-white p-4 shadow-sm hover:border-brand/30 hover:shadow-md"
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-slate-800">{label}</span>
                </motion.button>
              ))}
            </div>

            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="mx-auto w-60 rounded-[2.6rem] border-[7px] border-slate-900 bg-white p-4 shadow-2xl"
            >
              <div className="mx-auto mb-5 h-1.5 w-16 rounded-full bg-slate-200" />
              <div className="rounded-2xl bg-rose-50/70 p-4 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand shadow-sm">
                  <CalendarClock className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-extrabold text-slate-900">
                  Real-time order sync
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Customer, Chef &amp; Rider stay live-synced across browser
                  tabs.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-emerald-700 shadow-sm">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isOnline ? 'animate-live-dot bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  Partner {isOnline ? 'Online' : 'Offline'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => openStorefrontWithPreset()}
                className="mt-4 min-h-[42px] w-full rounded-xl bg-brand text-xs font-bold text-white transition-colors hover:bg-brand-hover"
              >
                Explore Menu
              </button>
            </motion.div>

            <div className="grid grid-cols-2 gap-3.5">
              {RIGHT_FEATURES.map(({ label, icon: Icon, tone, preset }) => (
                <motion.button
                  key={label}
                  type="button"
                  whileHover={{ y: -5, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openStorefrontWithPreset(preset)}
                  className="flex min-h-[116px] flex-col items-center justify-center gap-2.5 rounded-3xl border border-rose-100 bg-white p-4 shadow-sm hover:border-brand/30 hover:shadow-md"
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-slate-800">{label}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* Dark curve + 3-Role Ecosystem */}
      <div className="relative h-14 overflow-hidden bg-white">
        <div
          className="absolute inset-x-0 -top-10 h-20 rounded-b-[50%] bg-slate-950"
          aria-hidden="true"
        />
      </div>

      <section className="bg-white px-4 py-16 sm:px-8 sm:py-24">
        <RevealBlock className="mx-auto max-w-6xl text-center">
          <p className="font-display text-5xl font-bold lowercase italic tracking-tight text-slate-950 sm:text-6xl">
            craveverse<span className="ml-1 align-super text-2xl not-italic text-brand">✦</span>
          </p>
          <div className="mx-auto mt-3 flex max-w-md items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="font-accent text-sm font-semibold uppercase tracking-[0.26em] text-slate-500">
              ◈ One live ecosystem ◈
            </span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'crave',
                desc: 'Browse kitchens, save favorites, apply promo codes & order live.',
                cta: 'Order now',
                bg: 'from-rose-50 to-white border-rose-200/70',
                badgeBg: 'bg-brand text-white',
                badge: <span className="text-2xl font-black italic">crave</span>,
                onClick: () => openStorefrontWithPreset({ storeTab: 'Delivery' }),
              },
              {
                title: 'chef studio',
                desc: 'Accept kitchen tickets, manage live dishes, track revenue & payouts.',
                cta: 'Open kitchen',
                bg: 'from-amber-50 to-white border-amber-200/70',
                badgeBg: 'bg-amber-500 text-white',
                badge: <ChefHat className="h-10 w-10" aria-hidden="true" />,
                onClick: () => setAppMode(APP_MODES.CHEF),
              },
              {
                title: 'nightlife',
                desc: 'Late-night pizza factories, burgers, waffles & curated hangouts.',
                cta: 'See spots',
                bg: 'from-violet-50 to-white border-violet-200/70',
                badgeBg: 'bg-violet-600 text-white',
                badge: <Sparkles className="h-10 w-10" aria-hidden="true" />,
                onClick: () => openStorefrontWithPreset({ storeTab: 'Nightlife' }),
              },
              {
                title: 'fleetpulse',
                desc: 'Delivery Partner dashboard with live orders, earnings & KPI rings.',
                cta: 'Open rider app',
                bg: 'from-emerald-50 to-white border-emerald-200/70',
                badgeBg: 'bg-slate-900 text-emerald-400',
                badge: <Bike className="h-10 w-10" aria-hidden="true" />,
                onClick: () => setAppMode(APP_MODES.PARTNER),
              },
            ].map((card) => (
              <motion.button
                key={card.title}
                type="button"
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.98 }}
                onClick={card.onClick}
                className={`group flex flex-col items-center rounded-3xl border bg-gradient-to-b p-7 text-center shadow-sm transition-shadow hover:shadow-xl ${card.bg}`}
              >
                <span className={`flex h-24 w-24 items-center justify-center rounded-3xl shadow-md ${card.badgeBg}`}>
                  {card.badge}
                </span>
                <h3 className="mt-5 text-xl font-extrabold text-slate-900">
                  {card.title}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">
                  {card.desc}
                </p>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-slate-900 group-hover:text-brand">
                  {card.cta} <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </motion.button>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* Zomato-style Accordions + Light Footer */}
      <ExploreFooter showAccordions />
    </div>
  );
};
