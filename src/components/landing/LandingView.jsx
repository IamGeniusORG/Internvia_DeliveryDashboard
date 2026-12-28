import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  CalendarClock,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  Gift,
  Github,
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
import { INSPIRATION_DISHES } from '@/data/restaurants';
import { computeMaxServings } from '@/domain/inventory';
import { APP_MODES } from '@/utils/constants';
import { useDashboard } from '@/hooks/useDashboard';
import { RevealBlock } from '@/components/ui/MotionPrimitives';
import { EASE_SMOOTH } from '@/utils/motion';
import { ExploreFooter } from '@/components/shared/ExploreFooter';
import { LocationTrigger } from '@/components/ui/LocationTrigger';
import { AuthModal } from '@/components/storefront/AuthModal';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const HERO_INTERVAL_MS = 3800;

const FEATURED_HERO_DISHES = [
  {
    id: 'biryani',
    restaurantId: 'rest-arsalan',
    dishId: 'ar-1',
    name: 'Kolkata Chicken Biryani',
    place: 'Arsalan Royal Kitchen',
    cuisine: 'Mughlai',
    price: 320,
    rating: 4.5,
    eta: '32 min',
    image: '/images/dish-biryani.jpg',
    bgImage: '/images/hero-biryani.jpg',
    bgGradient: 'from-[#1f1308] via-[#341f0c] to-[#0f0905]',
    tag: 'Bestseller',
  },
  {
    id: 'pizza',
    restaurantId: 'rest-nypf',
    dishId: 'ny-1',
    name: 'Wood-Fired Pepperoni',
    place: 'NY Pizza Factory',
    cuisine: 'Italian',
    price: 420,
    rating: 4.3,
    eta: '24 min',
    image: '/images/dish-pizza.jpg',
    bgImage: '/images/hero-pizza.jpg',
    bgGradient: 'from-[#230e09] via-[#3a160c] to-[#110806]',
    tag: '30% OFF',
  },
  {
    id: 'burger',
    restaurantId: 'rest-burger',
    dishId: 'sb-1',
    name: 'Double Cheddar Smash',
    place: 'Smash & Stack Co.',
    cuisine: 'American',
    price: 279,
    rating: 4.5,
    eta: '21 min',
    image: '/images/dish-burger.jpg',
    bgImage: '/images/hero-burger.jpg',
    bgGradient: 'from-[#1f1208] via-[#351e0c] to-[#0e0905]',
    tag: 'Top Rated',
  },
  {
    id: 'momos',
    restaurantId: 'rest-momo',
    dishId: 'mm-1',
    name: 'Steamed Himalayan Momos',
    place: 'Momo I Am',
    cuisine: 'Tibetan',
    price: 185,
    rating: 4.6,
    eta: '22 min',
    image: '/images/dish-momos.jpg',
    bgImage: '/images/hero-momos.jpg',
    bgGradient: 'from-[#181312] via-[#2b1a16] to-[#0d0909]',
    tag: 'Hot Pick',
  },
  {
    id: 'noodles',
    restaurantId: 'rest-chow',
    dishId: 'cw-2',
    name: 'Hakka Street Wok Noodles',
    place: 'Chow & Wok Express',
    cuisine: 'Chinese',
    price: 210,
    rating: 4.2,
    eta: '25 min',
    image: '/images/dish-friedrice.jpg',
    bgImage: '/images/hero-noodles.jpg',
    bgGradient: 'from-[#1a1815] via-[#302016] to-[#0f0c0a]',
    tag: 'Wok Special',
  },
  {
    id: 'dessert',
    restaurantId: 'rest-flurys',
    dishId: 'fl-1',
    name: 'Dark Truffle Ganache',
    place: 'Flurys Park Street Bakery',
    cuisine: 'Bakery',
    price: 230,
    rating: 4.8,
    eta: '20 min',
    image: '/images/dish-brownie.jpg',
    bgImage: '/images/hero-cake.jpg',
    bgGradient: 'from-[#23100d] via-[#3b1b13] to-[#120907]',
    tag: '4.8 ★ Icon',
  },
  {
    id: 'paneer',
    restaurantId: 'rest-paneer',
    dishId: 'ch-2',
    name: 'Punjabi Chole Bhature',
    place: 'Copper Handi Dhaba',
    cuisine: 'North Indian',
    price: 195,
    rating: 4.5,
    eta: '24 min',
    image: '/images/dish-paneer.jpg',
    bgImage: '/images/hero-chole.jpg',
    bgGradient: 'from-[#2d1a0d] via-[#4a2b12] to-[#140d07]',
    tag: 'Classic',
  },
  {
    id: 'ramen',
    restaurantId: 'rest-kyoto-ramen',
    dishId: 'kr-1',
    name: 'Signature Tonkotsu Ramen',
    place: 'Kyoto Ramen Bar',
    cuisine: 'Japanese',
    price: 440,
    rating: 4.8,
    eta: '26 min',
    image: '/images/dish-jp-ramen.jpg',
    bgImage: '/images/dish-jp-ramen.jpg',
    bgGradient: 'from-[#170f10] via-[#2c191a] to-[#0b0708]',
    darkStudio: true,
    tag: 'Chef Craft',
  },
  {
    id: 'sushi',
    restaurantId: 'rest-sushi',
    dishId: 'sz-1',
    name: 'Assorted Sushi Platter',
    place: 'Sakura Zen Kitchen',
    cuisine: 'Japanese',
    price: 540,
    rating: 4.7,
    eta: '29 min',
    image: '/images/dish-sushi.jpg',
    bgImage: '/images/dish-sushi.jpg',
    bgGradient: 'from-[#0d1117] via-[#1c2330] to-[#07090d]',
    darkStudio: true,
    tag: 'Fresh Catch',
  },
  {
    id: 'dosa',
    restaurantId: 'rest-dakshin',
    dishId: 'ds-1',
    name: 'Mysore Masala Dosa',
    place: 'Dakshin Spice Cafe',
    cuisine: 'South Indian',
    price: 185,
    rating: 4.7,
    eta: '22 min',
    image: '/images/dish-dosa.jpg',
    bgImage: '/images/dish-dosa.jpg',
    bgGradient: 'from-[#1c1608] via-[#34280e] to-[#0c0a04]',
    darkStudio: true,
    tag: 'Pure Veg',
  },
  {
    id: 'dim sum',
    restaurantId: 'rest-dimsum',
    dishId: 'cd-1',
    name: 'Har Gow & Siu Mai Basket',
    place: 'Canton Dim Sum House',
    cuisine: 'Cantonese',
    price: 325,
    rating: 4.7,
    eta: '24 min',
    image: '/images/dish-dimsum.jpg',
    bgImage: '/images/dish-dimsum.jpg',
    bgGradient: 'from-[#1b100e] via-[#331a16] to-[#0e0807]',
    darkStudio: true,
    tag: 'Trending',
  },
  {
    id: 'pasta',
    restaurantId: 'rest-pasta',
    dishId: 'bn-1',
    name: 'Penne Arrabbiata Basil',
    place: 'Bella Napoli Trattoria',
    cuisine: 'Italian',
    price: 310,
    rating: 4.6,
    eta: '25 min',
    image: '/images/dish-pasta.jpg',
    bgImage: '/images/dish-pasta.jpg',
    bgGradient: 'from-[#210f0d] via-[#361812] to-[#100807]',
    darkStudio: true,
    tag: 'Chef Special',
  },
  {
    id: 'tacos',
    restaurantId: 'rest-elcamino',
    dishId: 'ec-1',
    name: 'Chipotle Enchilada Bake',
    place: 'El Camino Taqueria',
    cuisine: 'Mexican',
    price: 335,
    rating: 4.5,
    eta: '27 min',
    image: '/images/dish-tacos.jpg',
    bgImage: '/images/dish-tacos.jpg',
    bgGradient: 'from-[#22120a] via-[#3a1d10] to-[#100805]',
    darkStudio: true,
    tag: 'Spicy Hit',
  },
  {
    id: 'thali',
    restaurantId: 'rest-6bp',
    dishId: 'bh-1',
    name: 'Maharaja Bengali Thali',
    place: 'Ballygunge Heritage Kitchen',
    cuisine: 'Bengali',
    price: 330,
    rating: 4.6,
    eta: '28 min',
    image: '/images/dish-thali.jpg',
    bgImage: '/images/dish-thali.jpg',
    bgGradient: 'from-[#241a0d] via-[#3b2912] to-[#100c07]',
    darkStudio: true,
    tag: 'Signature',
  },
];

const LEFT_FEATURES = [
  { label: 'Healthy', icon: Leaf, tone: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/15 dark:ring-1 dark:ring-emerald-500/25', preset: { pureVeg: true } },
  { label: 'Pure Veg Mode', icon: Leaf, tone: 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-500/15 dark:ring-1 dark:ring-green-500/25', preset: { pureVeg: true } },
  { label: 'Plan a Party', icon: PartyPopper, tone: 'text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/15 dark:ring-1 dark:ring-amber-500/25', preset: { dishFilter: 'thali' } },
  { label: 'Gift Cards', icon: Gift, tone: 'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-500/15 dark:ring-1 dark:ring-rose-500/25', preset: { offersOnly: true } },
];

const RIGHT_FEATURES = [
  { label: 'Gourmet', icon: UtensilsCrossed, tone: 'text-indigo-600 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/15 dark:ring-1 dark:ring-indigo-500/25', preset: { storeTab: 'Dining Out' } },
  { label: 'Live Offers', icon: Percent, tone: 'text-blue-600 bg-blue-50 dark:text-sky-300 dark:bg-sky-500/15 dark:ring-1 dark:ring-sky-500/25', preset: { offersOnly: true } },
  { label: 'Fast Express', icon: TrainFront, tone: 'text-sky-600 bg-sky-50 dark:text-cyan-300 dark:bg-cyan-500/15 dark:ring-1 dark:ring-cyan-500/25', preset: { storeTab: 'Delivery' } },
  { label: 'Collections', icon: Sparkles, tone: 'text-purple-600 bg-purple-50 dark:text-violet-300 dark:bg-violet-500/15 dark:ring-1 dark:ring-violet-500/25', preset: { storeTab: 'Nightlife' } },
];

const AMBIENT_ORBS = [
  { id: 'orb-1', left: '12%', top: '24%', size: 10, duration: 7 },
  { id: 'orb-2', left: '28%', top: '68%', size: 6, duration: 9 },
  { id: 'orb-3', left: '72%', top: '18%', size: 8, duration: 8 },
  { id: 'orb-4', left: '84%', top: '72%', size: 12, duration: 10 },
  { id: 'orb-5', left: '54%', top: '34%', size: 5, duration: 6 },
];

const LAST_HERO_DISH_KEY = 'crave_last_hero_dish_v1';

const pickRandomIndex = (length, avoidIndex = -1) => {
  if (length <= 1) return 0;
  let next = Math.floor(Math.random() * length);
  if (next === avoidIndex) {
    next = (next + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return next;
};

const getInitialHeroDishIndex = () => {
  let prevDish = -1;
  try {
    const raw = window.sessionStorage.getItem(LAST_HERO_DISH_KEY);
    if (raw !== null) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isInteger(parsed)) prevDish = parsed;
    }
  } catch {
    // Ignore storage errors in private browsing.
  }

  const dishIdx = pickRandomIndex(FEATURED_HERO_DISHES.length, prevDish);

  try {
    window.sessionStorage.setItem(LAST_HERO_DISH_KEY, String(dishIdx));
  } catch {
    // Ignore storage errors in private browsing.
  }

  return dishIdx;
};

export const LandingView = () => {
  const {
    setAppMode,
    openStorefrontWithPreset,
    orders,
    restaurants,
    ingredientsMap,
    recipesList,
    earningsSummary,
    isOnline,
    user,
    loginUser,
    openShareCard,
  } = useDashboard();

  const [dishIndex, setDishIndex] = useState(getInitialHeroDishIndex);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [pendingDish, setPendingDish] = useState(null);
  const [showSignIn, setShowSignIn] = useState(false);
  const [isHeroScrolled, setIsHeroScrolled] = useState(false);

  // Hydrate every hero slide with live restaurant price, rating, ETA & real Dexie Auto-86 stock
  const liveHeroDishes = useMemo(() => {
    return FEATURED_HERO_DISHES.map((slide) => {
      const rest = restaurants.find((r) => r.id === slide.restaurantId);
      const dish = rest?.menu?.find((m) => m.id === slide.dishId);
      const stock = dish
        ? computeMaxServings(dish.id, ingredientsMap, recipesList)
        : { isAuto86: false, maxServings: Infinity };
      return {
        ...slide,
        place: rest?.name ?? slide.place,
        priceText: `₹${dish?.price ?? slide.price}`,
        ratingText: (rest?.rating ?? slide.rating).toFixed(1),
        etaText: rest ? `~${rest.baseEtaMins} min` : `~${slide.eta}`,
        isAuto86: Boolean(stock.isAuto86),
        isLowStock:
          !stock.isAuto86 &&
          Number.isFinite(stock.maxServings) &&
          stock.maxServings <= 5,
        maxServings: stock.maxServings,
      };
    });
  }, [restaurants, ingredientsMap, recipesList]);

  useEffect(() => {
    const onScroll = () => setIsHeroScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Preload all hero backgrounds + dish thumbnails once for zero-lag synced transitions
  useEffect(() => {
    const urls = new Set();
    for (const dish of FEATURED_HERO_DISHES) {
      urls.add(dish.image);
      urls.add(dish.bgImage);
    }
    urls.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, []);

  useEffect(() => {
    if (isHeroPaused) return undefined;
    const id = window.setInterval(() => {
      setDishIndex((prev) => (prev + 1) % liveHeroDishes.length);
    }, HERO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isHeroPaused, liveHeroDishes.length]);

  const handleDishOrderClick = (dish) => {
    if (user) {
      openStorefrontWithPreset({ dishFilter: dish.id });
      return;
    }
    setPendingDish(dish);
  };

  const activeHeroDish = liveHeroDishes[dishIndex % liveHeroDishes.length];
  const activeBgSlide = {
    id: `bg-${activeHeroDish.id}`,
    image: activeHeroDish.bgImage,
    fallbackGradient: activeHeroDish.bgGradient,
    darkStudio: Boolean(activeHeroDish.darkStudio),
  };
  const liveDeliveredCount = earningsSummary.completedCount;
  const openRestaurantsCount = restaurants.filter((rest) => rest.isOpen).length;
  const totalDishesCount = useMemo(
    () => restaurants.reduce((sum, rest) => sum + (rest.menu?.length ?? 0), 0),
    [restaurants]
  );

  return (
    <div id="top" className="theme-page min-h-dvh w-full overflow-x-clip bg-white text-slate-900 dark:bg-[#0B0D12] dark:text-slate-100">
      {/* Full-bleed Animated Morphing Hero */}
      <section className="relative flex min-h-[94dvh] w-full flex-col bg-slate-950 text-white">
        {/* Clipped background layer so sticky top nav slides smoothly through the hero */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* Balanced, luminous Ken Burns background crossfade (locked to 0.72s to match foreground dish!) */}
          <AnimatePresence mode="sync">
            <motion.div
              key={activeBgSlide.id}
              initial={{ opacity: 0, scale: 1.045 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.72, ease: EASE_SMOOTH }}
              className={`absolute inset-0 bg-gradient-to-br ${activeBgSlide.fallbackGradient}`}
            >
              <img
                src={activeBgSlide.image}
                alt=""
                className={`h-full w-full object-cover object-center transition-[filter] duration-700 ${
                  activeBgSlide.darkStudio
                    ? 'brightness-[0.82] contrast-[1.08] saturate-[1.15]'
                    : 'brightness-[0.95] contrast-[1.05] saturate-[1.1]'
                }`}
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            </motion.div>
          </AnimatePresence>

          {/* Balanced left-weighted scrim keeping typography crisp while revealing full dish */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/32 to-black/48" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_62%_50%,transparent_38%,rgba(5,6,9,0.52)_100%)]" />

          {/* Breathing warm ambient spotlight halo behind the featured dish */}
          <motion.div
            animate={{
              opacity: [0.32, 0.54, 0.32],
              scale: [0.96, 1.06, 0.96],
            }}
            transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -right-24 top-1/2 h-[540px] w-[540px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.28)_0%,rgba(226,55,68,0.16)_42%,transparent_72%)] blur-2xl mix-blend-screen"
          />

          {/* Subtle cinematic light sweep on every dish transition */}
          <motion.div
            key={`sweep-${activeBgSlide.id}`}
            initial={{ x: '-110%', opacity: 0 }}
            animate={{ x: '130%', opacity: [0, 0.22, 0] }}
            transition={{ duration: 1.45, ease: EASE_SMOOTH }}
            className="absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-amber-200/25 to-transparent"
          />

          {/* Ambient floating particles */}
          {AMBIENT_ORBS.map((orb) => (
            <motion.span
              key={orb.id}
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
              className="absolute rounded-full bg-amber-300/60 blur-[1px]"
            />
          ))}
        </div>

        {/* Sticky travel track ends cleanly ABOVE the Scroll down anchor */}
        <div className="relative z-20 flex flex-1 flex-col">
          {/* Sticky top nav — slides smoothly down through the hero until reaching the Scroll down button */}
          <header
            className={`safe-top sticky top-0 z-30 flex w-full items-center justify-between gap-2 px-3 py-3 transition-all duration-300 sm:px-8 sm:py-4 lg:px-12 xl:px-16 ${
              isHeroScrolled
                ? 'border-b border-white/15 bg-black/45 shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur-xl'
                : 'border-b border-transparent bg-transparent'
            }`}
          >
            <LocationTrigger variant="hero" />
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <ThemeToggle variant="hero" />
              <a
                href="https://github.com/IamGeniusORG/Internvia_DeliveryDashboard"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Star on GitHub"
                title="Star Internvia_DeliveryDashboard on GitHub"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 bg-black/40 px-2.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-amber-300/70 hover:bg-black/60 sm:px-3 sm:text-sm"
              >
                <Github className="h-4 w-4 text-white" aria-hidden="true" />
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                <span className="hidden xl:inline">Star on GitHub</span>
                <span className="hidden md:inline xl:hidden">Star</span>
              </a>
              <button
                type="button"
                onClick={openShareCard}
                aria-label="Share project card"
                title="Share project card"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-2.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-amber-300/60 hover:bg-black/55 sm:px-3 sm:text-sm"
              >
                <Share2 className="h-4 w-4 text-amber-200" aria-hidden="true" />
                <span className="hidden md:inline">Share</span>
              </button>
              <button
                type="button"
                onClick={() => openStorefrontWithPreset()}
                className="hidden min-h-[40px] rounded-full px-3 text-xs font-semibold text-white/95 transition-colors hover:bg-white/15 sm:inline-flex sm:items-center sm:text-sm"
              >
                Order Food
              </button>
              <button
                type="button"
                onClick={() => setShowSignIn(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:text-sm"
              >
                <span>{user ? user.name.split(' ')[0] : 'Sign in'}</span>
              </button>
            </div>
          </header>

          {/* Two-column animated hero: Copy + Orbiting Morphing Dish Stage */}
          <div className="relative z-10 my-auto grid w-full grid-cols-1 items-center gap-10 px-5 pb-10 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-12 lg:py-12 xl:px-16">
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
                onClick={() => setShowSignIn(true)}
                className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-white/30 bg-black/40 px-6 text-sm font-bold text-white backdrop-blur-md hover:bg-black/60"
              >
                <span>Sign in · crave / FleetPulse</span>
              </motion.button>
            </div>
          </motion.div>

          {/* Animated circular morphing dish showcase */}
          <div
            className="relative flex flex-col items-center justify-center lg:col-span-6"
            onMouseEnter={() => setIsHeroPaused(true)}
            onMouseLeave={() => setIsHeroPaused(false)}
          >
            <div className="relative flex h-[300px] w-[300px] items-center justify-center sm:h-[400px] sm:w-[400px]">
              {/* Prev / Next dish stage arrows */}
              <button
                type="button"
                aria-label="Previous dish"
                onClick={() =>
                  setDishIndex(
                    (prev) => (prev - 1 + liveHeroDishes.length) % liveHeroDishes.length
                  )
                }
                className="absolute -left-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur-md transition-colors hover:border-amber-300/60 hover:bg-black/75 sm:-left-5"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next dish"
                onClick={() =>
                  setDishIndex((prev) => (prev + 1) % liveHeroDishes.length)
                }
                className="absolute -right-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur-md transition-colors hover:border-amber-300/60 hover:bg-black/75 sm:-right-5"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>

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

              {/* Morphing active food plate — synced frame-for-frame with background (mode="sync", 0.72s) */}
              <div className="relative h-[220px] w-[220px] sm:h-[296px] sm:w-[296px]">
                <AnimatePresence mode="sync">
                  <motion.button
                    key={activeHeroDish.id}
                    type="button"
                    onClick={() => handleDishOrderClick(activeHeroDish)}
                    initial={{ opacity: 0, scale: 0.82, rotate: -14 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 1.12, rotate: 14 }}
                    transition={{ duration: 0.72, ease: EASE_SMOOTH }}
                    className="group absolute inset-0 overflow-hidden rounded-full border-[6px] border-white/90 bg-slate-900 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)]"
                    aria-label={`Order ${activeHeroDish.name}`}
                  >
                    <img
                      src={activeHeroDish.image}
                      alt={activeHeroDish.name}
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 ${
                        activeHeroDish.isAuto86 ? 'grayscale opacity-70' : ''
                      }`}
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent pb-4 pt-8 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                      {activeHeroDish.isAuto86
                        ? 'Auto-86: Out of Stock'
                        : user
                          ? 'Tap to order →'
                          : 'Sign in & order →'}
                    </span>
                  </motion.button>
                </AnimatePresence>
              </div>

              {/* Floating dish badge top-right — synced with foreground & background */}
              <AnimatePresence mode="sync">
                <motion.div
                  key={`tag-${activeHeroDish.id}`}
                  initial={{ opacity: 0, y: -10, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.92 }}
                  transition={{ duration: 0.45, ease: EASE_SMOOTH }}
                  className="absolute right-0 top-6 rounded-2xl border border-white/20 bg-white/95 px-3.5 py-2 text-slate-900 shadow-xl backdrop-blur-md sm:right-2 sm:top-10"
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="tabular-nums">{activeHeroDish.ratingText}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        activeHeroDish.isAuto86
                          ? 'bg-rose-100 text-rose-700'
                          : activeHeroDish.isLowStock
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-brand-soft text-brand'
                      }`}
                    >
                      {activeHeroDish.isAuto86
                        ? 'Auto-86'
                        : activeHeroDish.isLowStock
                          ? `${activeHeroDish.maxServings} left`
                          : activeHeroDish.tag}
                    </span>
                  </div>
                  <p className="mt-0.5 tabular-nums text-[11px] font-semibold text-slate-500">
                    {activeHeroDish.etaText} · {activeHeroDish.priceText}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Floating active dish caption bottom-left — synced with foreground & background */}
              <AnimatePresence mode="sync">
                <motion.div
                  key={`cap-${activeHeroDish.id}`}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.45, ease: EASE_SMOOTH }}
                  className="absolute bottom-2 left-0 max-w-[225px] rounded-2xl border border-white/20 bg-slate-950/90 px-4 py-2.5 text-left text-white shadow-xl backdrop-blur-md sm:bottom-6 sm:left-0"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {activeHeroDish.cuisine} · {dishIndex + 1}/{liveHeroDishes.length}
                  </p>
                  <p className="truncate text-xs font-extrabold">
                    {activeHeroDish.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-300">
                    {activeHeroDish.place}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Close-knit 10 + 4 pyramid dish dock inside hero right column */}
            <div className="mt-4 w-fit max-w-full rounded-3xl border border-white/15 bg-black/40 px-4 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.45)] backdrop-blur-md">
              <div className="flex flex-col items-center gap-2">
                {[liveHeroDishes.slice(0, 10), liveHeroDishes.slice(10)].map(
                  (row, rowIdx) => (
                    <div
                      key={rowIdx}
                      className="flex flex-wrap items-center justify-center gap-2 sm:flex-nowrap"
                    >
                      {row.map((dish) => {
                        const idx = liveHeroDishes.findIndex((d) => d.id === dish.id);
                        const isSelected = idx === dishIndex;
                        return (
                          <button
                            key={dish.id}
                            type="button"
                            onMouseEnter={() => setDishIndex(idx)}
                            onClick={() => {
                              setDishIndex(idx);
                              handleDishOrderClick(dish);
                            }}
                            title={
                              user
                                ? `Order ${dish.name} (${dish.cuisine})`
                                : `Sign in to order ${dish.name}`
                            }
                            aria-label={
                              user
                                ? `Order ${dish.name}`
                                : `Sign in to order ${dish.name}`
                            }
                            aria-pressed={isSelected}
                            className={`relative aspect-square h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 transition-all duration-200 focus-visible:outline-none sm:h-11 sm:w-11 ${
                              isSelected
                                ? 'z-10 scale-110 border-white ring-[3px] ring-brand shadow-[0_0_16px_rgba(226,55,68,0.65)]'
                                : 'border-white/30 opacity-75 hover:scale-105 hover:border-white/75 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={dish.image}
                              alt={dish.name}
                              className={`h-full w-full object-cover ${
                                dish.isAuto86 ? 'grayscale' : ''
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  )
                )}
              </div>
            </div>
            <p className="mt-2.5 text-[11px] font-medium text-white/75">
              {isHeroPaused
                ? 'Paused on preview · Tap any circle to order'
                : `${liveHeroDishes.length} live dishes rotating · Tap any dish to order`}
            </p>
          </div>
        </div>
        </div>

        {/* Sticky nav stops cleanly above this Scroll down anchor at the end of the hero section */}
        <div className="relative z-10 flex w-full justify-center pb-5 pt-2">
          <a
            href="#better-food"
            className="inline-flex w-fit flex-col items-center gap-1 text-xs font-medium text-white/80 transition-colors hover:text-white"
          >
            <span>Scroll down</span>
            <ChevronsDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* "Better food for more people" section */}
      <section
        id="better-food"
        className="relative overflow-hidden bg-white px-4 py-20 dark:bg-[#0B0D12] sm:px-8 sm:py-28"
      >
        <svg
          className="pointer-events-none absolute inset-x-0 top-6 h-48 w-full text-rose-100 dark:text-rose-500/15"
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
          className="pointer-events-none absolute right-6 top-10 hidden h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white dark:shadow-black/60 dark:ring-white/10 lg:block xl:right-16 xl:h-36 xl:w-36"
        />
        <motion.img
          src="/images/dish-pizza.jpg"
          alt=""
          aria-hidden="true"
          animate={{ y: [10, -8, 10], rotate: [10, 6, 10] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-10 right-6 hidden h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white dark:shadow-black/60 dark:ring-white/10 lg:block xl:right-24 xl:h-36 xl:w-36"
        />
        <motion.img
          src="/images/dish-burger.jpg"
          alt=""
          aria-hidden="true"
          animate={{ y: [-6, 12, -6], rotate: [-8, -3, -8] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-6 top-20 hidden h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white dark:shadow-black/60 dark:ring-white/10 lg:block xl:left-16 xl:h-36 xl:w-36"
        />

        <RevealBlock className="relative mx-auto max-w-4xl text-center">
          <div className="flourish-rule mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-rose-400 dark:text-rose-300/80">
            <span className="h-px w-10 bg-rose-200 dark:bg-rose-500/30" aria-hidden="true" />
            <span>✦ Crafted with Passion ✦</span>
            <span className="h-px w-10 bg-rose-200 dark:bg-rose-500/30" aria-hidden="true" />
          </div>
          <h2 className="font-display text-4xl font-bold tracking-tight text-brand sm:text-6xl">
            Better food for
            <br />
            <span className="italic">more people</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg font-accent text-xl italic leading-relaxed text-slate-600 dark:text-slate-300">
            “Built as a live, animated 3-sided platform: Customers order, Chefs
            cook &amp; manage menus, and Riders deliver — all in real time.”
          </p>

          <div className="mt-12 grid grid-cols-1 divide-y divide-slate-100 rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)] dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-[#13161F] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:p-8">
            <div className="flex items-center justify-center gap-3 py-4 sm:py-0">
              <div className="text-left">
                <p className="tabular-nums text-2xl font-extrabold text-slate-900 dark:text-white">
                  {openRestaurantsCount} open now
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  kitchens across Kolkata
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-brand/15 dark:text-rose-400 dark:ring-1 dark:ring-brand/25">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <div className="flex items-center justify-center gap-3 py-4 sm:py-0">
              <div className="text-left">
                <p className="tabular-nums text-2xl font-extrabold text-slate-900 dark:text-white">
                  {totalDishesCount} dishes
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {INSPIRATION_DISHES.length} live cuisine tags
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-1 dark:ring-rose-500/25">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <div className="flex items-center justify-center gap-3 py-4 sm:py-0">
              <div className="text-left">
                <p className="tabular-nums text-2xl font-extrabold text-slate-900 dark:text-white">
                  {liveDeliveredCount} / {orders.length}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  orders delivered this shift
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-1 dark:ring-emerald-500/25">
                <Zap className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* "What's waiting for you on the app?" */}
      <section className="relative overflow-hidden bg-gradient-to-b from-rose-50/80 via-rose-50/40 to-white px-4 py-20 dark:border-y dark:border-white/[0.05] dark:from-[#0E1118] dark:via-[#111520] dark:to-[#0B0D12] sm:px-8 sm:py-24">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(226,55,68,0.12),transparent_70%)] opacity-0 dark:opacity-100"
          aria-hidden="true"
        />
        <RevealBlock className="relative w-full px-4 text-center sm:px-8 lg:px-12 xl:px-16">
          <div className="flourish-rule mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-rose-400 dark:text-rose-300/80">
            <span className="h-px w-10 bg-rose-200 dark:bg-rose-500/30" aria-hidden="true" />
            <span>❖ Signature Features ❖</span>
            <span className="h-px w-10 bg-rose-200 dark:bg-rose-500/30" aria-hidden="true" />
          </div>
          <h2 className="font-display text-4xl font-bold tracking-tight text-brand sm:text-6xl">
            What&apos;s waiting for you
            <br />
            <span className="italic">on the app?</span>
          </h2>
          <p className="mx-auto mt-3 max-w-lg font-accent text-xl italic text-slate-600 dark:text-slate-300">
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
                  className="flex min-h-[116px] flex-col items-center justify-center gap-2.5 rounded-3xl border border-rose-100 bg-white p-4 shadow-sm transition-colors hover:border-brand/30 hover:shadow-md dark:border-white/[0.08] dark:bg-[#13161F] dark:shadow-black/30 dark:hover:border-brand/45 dark:hover:bg-[#171B26]"
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{label}</span>
                </motion.button>
              ))}
            </div>

            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="mx-auto w-60 rounded-[2.6rem] border-[7px] border-slate-900 bg-white p-4 shadow-2xl dark:border-white/15 dark:bg-[#13161F] dark:shadow-[0_28px_70px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-white/[0.06]"
            >
              <div className="mx-auto mb-5 h-1.5 w-16 rounded-full bg-slate-200 dark:bg-white/15" />
              <div className="rounded-2xl bg-rose-50/70 p-4 text-center dark:border dark:border-white/[0.06] dark:bg-[#1B1F2B]">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand shadow-sm dark:bg-[#13161F] dark:ring-1 dark:ring-brand/30">
                  <CalendarClock className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-extrabold text-slate-900 dark:text-white">
                  Real-time order sync
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-300">
                  Customer, Chef &amp; Rider stay live-synced across browser
                  tabs.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-emerald-700 shadow-sm dark:bg-[#0B2920] dark:text-[#6FFBBE] dark:ring-1 dark:ring-emerald-500/30">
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
                className="mt-4 min-h-[42px] w-full rounded-xl bg-brand text-xs font-bold text-white shadow-lg shadow-brand/25 transition-colors hover:bg-brand-hover"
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
                  className="flex min-h-[116px] flex-col items-center justify-center gap-2.5 rounded-3xl border border-rose-100 bg-white p-4 shadow-sm transition-colors hover:border-brand/30 hover:shadow-md dark:border-white/[0.08] dark:bg-[#13161F] dark:shadow-black/30 dark:hover:border-brand/45 dark:hover:bg-[#171B26]"
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{label}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* Dark curve + 3-Role Ecosystem */}
      <div className="relative h-14 overflow-hidden bg-white dark:bg-[#0B0D12]">
        <div
          className="absolute inset-x-0 -top-10 h-20 rounded-b-[50%] bg-slate-950 dark:border-b dark:border-white/[0.08] dark:bg-[#13161F]"
          aria-hidden="true"
        />
      </div>

      <section className="bg-white px-4 py-16 dark:bg-[#0B0D12] sm:px-8 sm:py-24">
        <RevealBlock className="w-full px-4 text-center sm:px-8 lg:px-12 xl:px-16">
          <p className="font-display text-5xl font-bold lowercase italic tracking-tight text-slate-950 dark:text-white sm:text-6xl">
            craveverse<span className="ml-1 align-super text-2xl not-italic text-brand">✦</span>
          </p>
          <div className="mx-auto mt-3 flex max-w-md items-center gap-3">
            <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
            <span className="font-accent text-sm font-semibold uppercase tracking-[0.26em] text-slate-500 dark:text-slate-400">
              ◈ One live ecosystem ◈
            </span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'crave',
                desc: 'Browse kitchens, save favorites, apply promo codes & order live.',
                cta: 'Order now',
                bg: 'from-rose-50 to-white border-rose-200/70 dark:from-[#231217]/90 dark:to-[#13161F] dark:border-rose-500/25 dark:hover:border-rose-500/55',
                badgeBg: 'bg-brand text-white shadow-brand/30',
                badge: <span className="text-2xl font-black italic">crave</span>,
                onClick: () => openStorefrontWithPreset({ storeTab: 'Delivery' }),
              },
              {
                title: 'chef studio',
                desc: 'Accept kitchen tickets, manage live dishes, track revenue & payouts.',
                cta: 'Open kitchen',
                bg: 'from-amber-50 to-white border-amber-200/70 dark:from-[#2B1E08]/80 dark:to-[#13161F] dark:border-amber-500/25 dark:hover:border-amber-500/55',
                badgeBg: 'bg-amber-500 text-white shadow-amber-500/25',
                badge: <ChefHat className="h-10 w-10" aria-hidden="true" />,
                onClick: () => setAppMode(APP_MODES.CHEF),
              },
              {
                title: 'nightlife',
                desc: 'Late-night pizza factories, burgers, waffles & curated hangouts.',
                cta: 'See spots',
                bg: 'from-violet-50 to-white border-violet-200/70 dark:from-[#1D1530]/85 dark:to-[#13161F] dark:border-violet-500/25 dark:hover:border-violet-500/55',
                badgeBg: 'bg-violet-600 text-white shadow-violet-500/25',
                badge: <Sparkles className="h-10 w-10" aria-hidden="true" />,
                onClick: () => openStorefrontWithPreset({ storeTab: 'Nightlife' }),
              },
              {
                title: 'fleetpulse',
                desc: 'Delivery Partner dashboard with live orders, earnings & KPI rings.',
                cta: 'Open rider app',
                bg: 'from-emerald-50 to-white border-emerald-200/70 dark:from-[#0B2920]/80 dark:to-[#13161F] dark:border-emerald-500/25 dark:hover:border-emerald-500/55',
                badgeBg: 'bg-slate-900 text-emerald-400 dark:bg-[#0B2920] dark:text-[#6FFBBE] dark:ring-1 dark:ring-emerald-500/35',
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
                className={`group flex flex-col items-center rounded-3xl border bg-gradient-to-b p-7 text-center shadow-sm transition-all hover:shadow-xl dark:shadow-black/40 ${card.bg}`}
              >
                <span className={`flex h-24 w-24 items-center justify-center rounded-3xl shadow-md ${card.badgeBg}`}>
                  {card.badge}
                </span>
                <h3 className="mt-5 text-xl font-extrabold text-slate-900 dark:text-white">
                  {card.title}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {card.desc}
                </p>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-slate-900 transition-colors group-hover:text-brand dark:text-slate-100 dark:group-hover:text-rose-400">
                  {card.cta} <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </motion.button>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* Why crave × FleetPulse stands out over legacy delivery apps */}
      <section className="border-t border-slate-100 bg-slate-50 px-4 py-16 dark:border-white/[0.06] dark:bg-[#0E1118] sm:px-8">
        <RevealBlock className="mx-auto max-w-6xl">
          <div className="text-center">
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
              Built Beyond Standard Delivery Clones
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              What <span className="italic text-brand">crave × FleetPulse</span> gives you that Zomato doesn&apos;t
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'True Net Profit & Skip Score',
                legacy: 'Zomato shows gross payout only',
                ours: 'Deducts real fuel + bike wear + dead return miles and shows live ₹/hr & Accept/Skip verdict.',
              },
              {
                title: 'Cheapest & Nearest Dish Compare',
                legacy: 'Manual tab-hopping across kitchens',
                ours: 'One tap on any dish compares every kitchen serving it by lowest price and live GPS distance.',
              },
              {
                title: 'Recipe-Driven Auto-86 Inventory',
                legacy: 'Manual out-of-stock toggles',
                ours: 'Dexie.js BOM recipes reserve/commit raw ingredients atomically and auto-pause dependent dishes live.',
              },
              {
                title: 'Unpaid Kitchen-Wait Stopwatch',
                legacy: 'Hidden prep delays outside kitchens',
                ours: 'Live arrival timer tracks unpaid waiting and ranks the slowest kitchens inside Rider Metrics.',
              },
              {
                title: 'Offline-First FIFO Outbox',
                legacy: 'Actions fail in basements & lifts',
                ours: 'Queues rider actions locally in IndexedDB during weak signal and replays FIFO with conflict isolation.',
              },
              {
                title: 'COD Float Guard & Change Calc',
                legacy: 'Mental math & surprise lockouts',
                ours: 'Tracks cash held against daily deposit limit with instant doorstep bill-note change calculation.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#13161F]"
              >
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[11px] font-semibold text-rose-600/90 line-through decoration-rose-400/60 dark:text-rose-400/80">
                  {item.legacy}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.ours}
                </p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* Shared footer with Genuine Verified Reviews */}
      <ExploreFooter showAccordions />

      {/* Sign-in gate modal (crave vs FleetPulse) */}
      <AnimatePresence>
        {pendingDish || showSignIn ? (
          <AuthModal
            mode="login"
            subtitle={
              pendingDish
                ? `Sign in to continue ordering ${pendingDish.name}`
                : 'Choose crave (Customer) or FleetPulse (Rider Partner)'
            }
            onContinueAsGuest={
              pendingDish
                ? () => {
                    const target = pendingDish;
                    setPendingDish(null);
                    openStorefrontWithPreset({ dishFilter: target.id });
                  }
                : null
            }
            onAuthenticate={(profile) => {
              const target = pendingDish;
              loginUser(profile);
              setPendingDish(null);
              setShowSignIn(false);
              if (profile.role === 'customer' && target) {
                openStorefrontWithPreset({ dishFilter: target.id });
              }
            }}
            onClose={() => {
              setPendingDish(null);
              setShowSignIn(false);
            }}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
};
