import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Globe,
  Instagram,
  Linkedin,
  MapPin,
  Share2,
  Twitter,
  Youtube,
  Facebook,
} from 'lucide-react';
import { APP_MODES, DELIVERY_ZONES, STORE_TABS } from '@/utils/constants';
import { ALL_CUISINES } from '@/data/restaurants';
import { useDashboard } from '@/hooks/useDashboard';

const LANGUAGES = ['English', 'বাংলা', 'हिन्दी'];
const REGIONS = ['India', 'Global'];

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

  const socialIcons = [
    { label: 'LinkedIn', Icon: Linkedin },
    { label: 'Instagram', Icon: Instagram },
    { label: 'Twitter / X', Icon: Twitter },
    { label: 'YouTube', Icon: Youtube },
    { label: 'Facebook', Icon: Facebook },
  ];

  return (
    <div className="w-full bg-white text-slate-900">
      {/* Explore options near me accordions — matching Screenshot 3 */}
      {showAccordions ? (
        <section
          className="border-t border-slate-100 bg-[#FCFCFC] px-4 py-14 sm:px-6"
          aria-label="Explore options near me"
        >
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <span className="mr-1.5 text-brand" aria-hidden="true">❖</span>
              Explore options near me
            </h2>

            <div className="mt-6 space-y-3.5">
              {accordionSections.map((section) => {
                const isOpen = openAccordion === section.id;
                return (
                  <div
                    key={section.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenAccordion((prev) =>
                          prev === section.id ? null : section.id
                        )
                      }
                      aria-expanded={isOpen}
                      className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-medium text-slate-800 transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:px-6 sm:text-lg"
                    >
                      <span>{section.title}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.22 }}
                        className="shrink-0 text-slate-600"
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
                          <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-4 sm:px-6">
                            {section.items.map((item) => (
                              <button
                                key={item.label}
                                type="button"
                                onClick={item.onClick}
                                className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand sm:text-sm"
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

      {/* Clean light Zomato-style multi-column footer */}
      <footer className="border-t border-slate-200 bg-[#F8F8F8] px-4 pb-10 pt-12 text-slate-600 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setAppMode(APP_MODES.LANDING)}
              className="font-display text-4xl font-bold lowercase italic tracking-tight text-slate-950 transition-colors hover:text-brand sm:text-5xl"
            >
              crave<span className="ml-0.5 align-super text-lg not-italic text-brand">✦</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-sm">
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

              <label className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-sm">
                <Globe className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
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
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                About Crave
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500">
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.LANDING)} className="hover:text-slate-900">
                    Who We Are
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.DELIVERY })} className="hover:text-slate-900">
                    Live Ordering
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ offersOnly: true })} className="hover:text-slate-900">
                    Promo Offers
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ pureVeg: true })} className="hover:text-slate-900">
                    Pure Veg Picks
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                Craveverse
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500">
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.DELIVERY })} className="hover:text-slate-900">
                    Crave Delivery
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.CHEF)} className="hover:text-slate-900">
                    Chef Studio
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.PARTNER)} className="hover:text-slate-900">
                    FleetPulse Riders
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.DINING })} className="hover:text-slate-900">
                    Dining Out
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openStorefrontWithPreset({ storeTab: STORE_TABS.NIGHTLIFE })} className="hover:text-slate-900">
                    Nightlife
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                For Restaurants
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500">
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.CHEF)} className="hover:text-slate-900">
                    Chef Studio Dashboard
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.CHEF)} className="hover:text-slate-900">
                    Manage Live Menu
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAppMode(APP_MODES.PARTNER)} className="hover:text-slate-900">
                    Delivery Fleet App
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                Learn More
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={openShareCard}
                    className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share Project Card</span>
                  </button>
                </li>
                <li><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-slate-900">Privacy</a></li>
                <li><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-slate-900">Security</a></li>
                <li><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="hover:text-slate-900">Terms</a></li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">
                Social Links
              </h3>
              <div className="mt-3 flex items-center gap-2">
                {socialIcons.map(({ label, Icon }) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={label}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-white transition-transform hover:-translate-y-0.5 hover:bg-brand"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => openStorefrontWithPreset()}
                  className="inline-flex w-36 items-center gap-2 rounded-lg bg-[#1C2F40] px-3 py-1.5 text-left text-white transition-opacity hover:opacity-90"
                >
                  <span className="text-lg leading-none"></span>
                  <span className="leading-tight">
                    <span className="block text-[9px] text-white/75">Download on the</span>
                    <span className="block text-xs font-bold">App Store</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openStorefrontWithPreset()}
                  className="inline-flex w-36 items-center gap-2 rounded-lg bg-[#1C2F40] px-3 py-1.5 text-left text-white transition-opacity hover:opacity-90"
                >
                  <span className="text-sm leading-none text-emerald-400">▶</span>
                  <span className="leading-tight">
                    <span className="block text-[9px] uppercase text-white/75">Get it on</span>
                    <span className="block text-xs font-bold">Google Play</span>
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-6 text-xs leading-relaxed text-slate-500">
            By continuing past this page, you enjoy our real-time local-first
            food ecosystem demo powered by BroadcastChannel + localStorage.
            Customer Storefront, Chef Studio &amp; FleetPulse Partner Dashboard
            — Internvia Web Development Internship (Step 1). © 2026 Crave &amp;
            FleetPulse.
          </div>
        </div>
      </footer>
    </div>
  );
};
