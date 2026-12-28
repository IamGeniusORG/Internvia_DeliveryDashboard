import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck,
  ChevronDown,
  Download,
  Github,
  Globe,
  Instagram,
  Linkedin,
  MapPin,
  Share2,
  Smartphone,
  Star,
  Youtube,
} from 'lucide-react';
import { db } from '@/db/fleetDb';
import { formatTime } from '@/utils/formatters';
import { APP_MODES, DELIVERY_ZONES, STORE_TABS } from '@/utils/constants';
import { ALL_CUISINES } from '@/data/restaurants';
import { useDashboard } from '@/hooks/useDashboard';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { InstallAppModal } from '@/components/shared/InstallAppModal';

const LANGUAGES = ['English', 'বাংলা', 'हिन्दी'];
const REGIONS = ['India', 'Global'];

const DevfolioIcon = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2L3 6.5V17.5L12 22L21 17.5V6.5L12 2ZM16.8 14.3C15.9 15.9 14.2 16.9 12.2 16.9H8.2V7.1H12.2C14.2 7.1 15.9 8.1 16.8 9.7C17.6 11.1 17.6 12.9 16.8 14.3ZM12.1 9.5H10.7V14.5H12.1C13.6 14.5 14.6 13.5 14.6 12C14.6 10.5 13.6 9.5 12.1 9.5Z" />
  </svg>
);

const SOCIAL_LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/tanmay-dey005/', Icon: Linkedin },
  { label: 'YouTube', href: 'https://www.youtube.com/@blox2buildofficial', Icon: Youtube },
  { label: 'Instagram', href: 'https://www.instagram.com/tdteddyorg?dmpr=MTUxODhtenMyOThhNw%3D%3D', Icon: Instagram },
  { label: 'GitHub', href: 'https://github.com/IamGeniusORG', Icon: Github },
  { label: 'Devfolio', href: 'https://devfolio.co/@TeddyOFF005', Icon: DevfolioIcon },
];

export const ExploreFooter = ({ showAccordions = true }) => {
  const {
    setAppMode,
    openStorefrontWithPreset,
    setSelectedZoneId,
    openShareCard,
  } = useDashboard();

  const [openAccordion, setOpenAccordion] = useState(null);
  const [region, setRegion] = useState('India');
  const [language, setLanguage] = useState('English');
  const [installModalTab, setInstallModalTab] = useState(null);
  const { canInstallNatively, isInstalled, promptInstall } = usePwaInstall();

  const liveReviews =
    useLiveQuery(async () => {
      try {
        return await db.reviews.orderBy('createdAt').reverse().limit(6).toArray();
      } catch {
        return [];
      }
    }, []) ?? [];

  const accordionSections = [
    {
      id: 'cuisines',
      title: 'Popular cuisines near me',
      items: ALL_CUISINES.map((cuisine) => ({
        label: `${cuisine} near me`,
        onClick: () => openStorefrontWithPreset({ searchQuery: cuisine }),
      })),
    },
    {
      id: 'types',
      title: 'Popular restaurant types near me',
      items: [
        { label: 'Pure Veg Kitchens', onClick: () => openStorefrontWithPreset({ pureVeg: true }) },
        { label: 'Biryani Houses', onClick: () => openStorefrontWithPreset({ dishFilter: 'biryani' }) },
        { label: 'Fine Dining Spots', onClick: () => openStorefrontWithPreset({ storeTab: STORE_TABS.DINING }) },
        { label: 'Late-Night Hangouts', onClick: () => openStorefrontWithPreset({ storeTab: STORE_TABS.NIGHTLIFE }) },
        { label: 'Quick Rolls & Snacks', onClick: () => openStorefrontWithPreset({ dishFilter: 'roll' }) },
        { label: 'Dessert Studios', onClick: () => openStorefrontWithPreset({ searchQuery: 'waffle' }) },
      ],
    },
    {
      id: 'zones',
      title: 'Explore Delivery Zones at Crave',
      items: DELIVERY_ZONES.map((zone) => ({
        label: zone.name,
        onClick: () => {
          setSelectedZoneId(zone.id);
          openStorefrontWithPreset({ storeTab: STORE_TABS.DELIVERY });
        },
      })),
    },
    {
      id: 'locations',
      title: 'Restaurants in Popular Locations',
      items: [
        { label: 'Salt Lake Sector 5', onClick: () => { setSelectedZoneId('kolkata-saltlake'); openStorefrontWithPreset(); } },
        { label: 'New Town Action Area', onClick: () => { setSelectedZoneId('kolkata-newtown'); openStorefrontWithPreset(); } },
        { label: 'Park Street', onClick: () => { setSelectedZoneId('kolkata-parkstreet'); openStorefrontWithPreset(); } },
        { label: 'Ballygunge', onClick: () => { setSelectedZoneId('kolkata-ballygunge'); openStorefrontWithPreset(); } },
        { label: 'Dum Dum', onClick: () => { setSelectedZoneId('kolkata-dumdum'); openStorefrontWithPreset(); } },
        { label: 'Howrah', onClick: () => { setSelectedZoneId('kolkata-howrah'); openStorefrontWithPreset(); } },
      ],
    },
    {
      id: 'fun',
      title: 'Discover More Fun',
      items: [
        { label: 'Live Offers & Deals', onClick: () => openStorefrontWithPreset({ offersOnly: true }) },
        { label: 'Chef Studio (Kitchen Portal)', onClick: () => setAppMode(APP_MODES.CHEF) },
        { label: 'FleetPulse (Delivery Partner)', onClick: () => setAppMode(APP_MODES.PARTNER) },
        { label: 'Dining Out Collections', onClick: () => openStorefrontWithPreset({ storeTab: STORE_TABS.DINING }) },
        { label: 'Nightlife Curations', onClick: () => openStorefrontWithPreset({ storeTab: STORE_TABS.NIGHTLIFE }) },
      ],
    },
  ];

  const handleAndroidInstall = async () => {
    if (canInstallNatively) {
      await promptInstall();
      return;
    }
    setInstallModalTab('android');
  };

  return (
    <div className="w-full bg-white text-slate-900 dark:bg-[#0B0D12] dark:text-slate-100">
      {/* Genuine Verified Customer Reviews (stored in Dexie IndexedDB v2) */}
      <section
        id="reviews"
        aria-label="Verified customer reviews"
        className="border-t border-slate-100 bg-white px-4 py-12 dark:border-white/[0.06] dark:bg-[#0B0D12] sm:px-6 lg:px-10 xl:px-14"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>100% Genuine Post-Delivery Reviews</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Customer &amp; Delivery Reviews
            </h2>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 tabular-nums text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-[#13161F] dark:text-slate-300">
            {liveReviews.length} verified review{liveReviews.length === 1 ? '' : 's'} in IndexedDB
          </span>
        </div>

        {liveReviews.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center dark:border-white/15 dark:bg-[#13161F]">
            <p className="text-sm font-bold text-slate-800 dark:text-white">
              No customer reviews submitted yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Complete any order across <strong>crave → Chef Studio → Rider</strong>, then submit your Food &amp; Delivery rating in the Live Order Tracker — it appears here instantly.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {liveReviews.map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/[0.08] dark:bg-[#13161F]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {review.restaurantName}
                      </h3>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        by {review.customerName} · {formatTime(review.createdAt)}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                      Verified
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300">
                      Food {review.foodRating}.0
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-0.5 text-sky-700 dark:text-sky-300">
                      Delivery {review.deliveryRating}.0
                      <Star className="h-3 w-3 fill-sky-400 text-sky-400" aria-hidden="true" />
                    </span>
                  </div>
                  {review.comment ? (
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      “{review.comment}”
                    </p>
                  ) : null}
                </div>
                {review.dishSummary ? (
                  <p className="mt-3 truncate border-t border-slate-200/70 pt-2 text-[10px] font-medium text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                    Ordered: {review.dishSummary}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Explore options near me accordions */}
      {showAccordions ? (
        <section
          className="border-t border-slate-100 bg-[#FCFCFC] px-4 py-14 dark:border-white/[0.06] dark:bg-[#0E1118] sm:px-6 lg:px-10 xl:px-14"
          aria-label="Explore options near me"
        >
          <div className="w-full">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              <span className="mr-1.5 text-brand" aria-hidden="true">❖</span>
              Explore options near me
            </h2>

            <div className="mt-6 space-y-3.5">
              {accordionSections.map((section) => {
                const isOpen = openAccordion === section.id;
                return (
                  <div
                    key={section.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-sm dark:border-white/[0.08] dark:bg-[#13161F] dark:hover:border-white/15"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenAccordion((prev) =>
                          prev === section.id ? null : section.id
                        )
                      }
                      aria-expanded={isOpen}
                      className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-medium text-slate-800 transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand dark:text-slate-100 dark:hover:text-white sm:px-6 sm:text-lg"
                    >
                      <span>{section.title}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.22 }}
                        className="shrink-0 text-slate-600 dark:text-slate-400"
                      >
                        <ChevronDown className="h-5 w-5" aria-hidden="true" />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-4 dark:border-white/[0.06] sm:px-6">
                            {section.items.map((item) => (
                              <button
                                key={item.label}
                                type="button"
                                onClick={item.onClick}
                                className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand dark:border-white/[0.08] dark:bg-[#1B1F2B] dark:text-slate-300 dark:hover:border-brand/50 dark:hover:bg-brand/15 dark:hover:text-rose-300 sm:text-sm"
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Clean multi-column footer */}
      <footer className="border-t border-slate-200 bg-[#F8F8F8] px-4 pb-10 pt-12 text-slate-600 dark:border-white/[0.08] dark:bg-[#07080C] dark:text-slate-400 sm:px-6 lg:px-10 xl:px-14">
        <div className="w-full">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.LANDING)}
              className="font-display text-4xl font-bold lowercase italic tracking-tight text-slate-950 transition-colors hover:text-brand dark:text-white dark:hover:text-brand sm:text-5xl"
            >
              crave<span className="ml-0.5 align-super text-lg not-italic text-brand">✦</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-sm dark:border-white/10 dark:bg-[#13161F] dark:text-slate-100">
                <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span className="sr-only">Region</span>
                <select
                  value={region}
                  onChange={(event) => setRegion(event.target.value)}
                  className="bg-transparent outline-none"
                >
                  {REGIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-sm dark:border-white/10 dark:bg-[#13161F] dark:text-slate-100">
                <Globe className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" aria-hidden="true" />
                <span className="sr-only">Language</span>
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  className="bg-transparent outline-none"
                >
                  {LANGUAGES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-white">
                About Crave
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.LANDING)} className="hover:text-slate-900 dark:hover:text-white">
                    Who We Are
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.DELIVERY })} className="hover:text-slate-900 dark:hover:text-white">
                    Live Ordering
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ offersOnly: true })} className="hover:text-slate-900 dark:hover:text-white">
                    Promo Offers
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ pureVeg: true })} className="hover:text-slate-900 dark:hover:text-white">
                    Pure Veg Picks
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-white">
                Craveverse
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.DELIVERY })} className="hover:text-slate-900 dark:hover:text-white">
                    Crave Delivery
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.CHEF)} className="hover:text-slate-900 dark:hover:text-white">
                    Chef Studio
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.PARTNER)} className="hover:text-slate-900 dark:hover:text-white">
                    FleetPulse Riders
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.DINING })} className="hover:text-slate-900 dark:hover:text-white">
                    Dining Out
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.NIGHTLIFE })} className="hover:text-slate-900 dark:hover:text-white">
                    Nightlife
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-white">
                For Restaurants
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.CHEF)} className="hover:text-slate-900 dark:hover:text-white">
                    Chef Studio Dashboard
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.CHEF)} className="hover:text-slate-900 dark:hover:text-white">
                    Manage Live Menu
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.PARTNER)} className="hover:text-slate-900 dark:hover:text-white">
                    Delivery Fleet App
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-white">
                Learn More
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={openShareCard}
                    className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline dark:text-rose-400"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share Project Card</span>
                  </button>
                </li>
                <li><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-slate-900 dark:hover:text-white">Privacy</a></li>
                <li><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-slate-900 dark:hover:text-white">Security</a></li>
                <li><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-slate-900 dark:hover:text-white">Terms</a></li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-white">
                Social Links
              </h3>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white transition-transform hover:-translate-y-0.5 hover:bg-brand dark:bg-white/10 dark:text-slate-200 dark:hover:bg-brand dark:hover:text-white sm:h-9 sm:w-9"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleAndroidInstall}
                  className="inline-flex min-h-[46px] w-44 items-center gap-2.5 rounded-xl bg-[#1C2F40] px-3.5 py-2 text-left text-white transition-all hover:opacity-95 active:scale-[0.98] dark:border dark:border-white/15 dark:bg-[#13161F] dark:hover:border-emerald-400/50"
                >
                  <Download className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <span className="leading-tight">
                    <span className="block text-[10px] font-medium uppercase tracking-wide text-white/75">
                      {isInstalled ? 'Installed PWA' : canInstallNatively ? 'Install Now' : 'Android / APK'}
                    </span>
                    <span className="block text-xs font-bold">Get Web App</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallModalTab('ios')}
                  className="inline-flex min-h-[46px] w-44 items-center gap-2.5 rounded-xl bg-[#1C2F40] px-3.5 py-2 text-left text-white transition-all hover:opacity-95 active:scale-[0.98] dark:border dark:border-white/15 dark:bg-[#13161F] dark:hover:border-rose-400/50"
                >
                  <Smartphone className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                  <span className="leading-tight">
                    <span className="block text-[10px] font-medium uppercase tracking-wide text-white/75">
                      iOS / iPadOS
                    </span>
                    <span className="block text-xs font-bold">Add to Home</span>
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-6 text-xs leading-relaxed text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
            By continuing past this page, you agree to our Terms of Service,
            Cookie Policy, and Privacy Policy. All trademarks are properties of
            their respective owners. © 2026 Crave &amp; FleetPulse. All rights
            reserved.
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {installModalTab ? (
          <InstallAppModal
            initialTab={installModalTab}
            canInstallNatively={canInstallNatively}
            isInstalled={isInstalled}
            onPromptInstall={promptInstall}
            onClose={() => setInstallModalTab(null)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
};
