import { useMemo, useState } from 'react';
import {
  Clock,
  MapPin,
  Minus,
  Plus,
  Scale,
  Search,
  Share2,
  ShoppingBag,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { findDishAlternatives } from '@/domain/priceCompare';
import { formatCurrency } from '@/utils/formatters';
import { BackdropOverlay, SlideDrawer } from '@/components/ui/MotionPrimitives';

export const MenuDrawer = ({
  restaurant,
  allRestaurants = [],
  originCoords = null,
  zoneEtaOffset,
  cart,
  onAddItem,
  onUpdateQty,
  onSwitchRestaurant,
  onOpenCart,
  onShareDish,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [compareDishId, setCompareDishId] = useState(null);

  const eta = Math.max(12, restaurant.baseEtaMins + zoneEtaOffset);

  const filteredMenu = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurant.menu.filter((item) => {
      if (vegOnly && !item.isVeg) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.desc.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [restaurant.menu, query, vegOnly]);

  const getItemQty = (menuItemId) => {
    if (cart.restaurantId !== restaurant.id) return 0;
    return cart.items.find((item) => item.id === menuItemId)?.quantity ?? 0;
  };

  const cartCount =
    cart.restaurantId === restaurant.id
      ? cart.items.reduce((sum, item) => sum + item.quantity, 0)
      : 0;
  const cartSubtotal =
    cart.restaurantId === restaurant.id
      ? cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
      : 0;

  return (
    <BackdropOverlay
      onClose={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
    >
      <SlideDrawer className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-[#0B0D12] dark:text-slate-100">
        {/* Banner image header */}
        <div className="relative h-44 shrink-0 overflow-hidden bg-slate-900">
          <img
            src={restaurant.image}
            alt={restaurant.name}
            className="h-full w-full object-cover opacity-90"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-md hover:bg-white dark:bg-black/70 dark:text-white dark:ring-1 dark:ring-white/15 dark:hover:bg-black"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-5 bottom-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="menu-drawer-title"
                  className="truncate font-display text-2xl font-bold italic tracking-tight"
                >
                  {restaurant.name}
                </h2>
                <p className="truncate text-xs text-white/85">
                  {restaurant.cuisines.join(', ')} · {restaurant.address}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
                <span className="tabular-nums">{restaurant.rating.toFixed(1)}</span>
                <Star className="h-3 w-3 fill-white" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs font-medium text-white/90">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {eta}–{eta + 5} min
              </span>
              {restaurant.offerTag ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold">
                  <Tag className="h-3 w-3" aria-hidden="true" />
                  {restaurant.offerTag}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Search & veg toggle inside menu */}
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/[0.08] dark:bg-[#13161F]">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search dishes in menu..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-base text-slate-900 outline-none focus:border-brand focus:bg-white dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-[#1B1F2B] sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setVegOnly((prev) => !prev)}
            className={`min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-bold transition-colors ${
              vegOnly
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#1B1F2B] dark:text-slate-300'
            }`}
          >
            Veg Only
          </button>
        </div>

        {/* Menu list */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!restaurant.isOpen ? (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300">
              Currently not accepting orders. Check back during opening hours.
            </div>
          ) : null}

          <ul className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {filteredMenu.map((item) => {
              const qty = getItemQty(item.id);
              return (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-4 first:pt-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                          item.isVeg ? 'border-emerald-600 dark:border-emerald-400' : 'border-rose-600 dark:border-rose-400'
                        }`}
                        aria-label={item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            item.isVeg ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-rose-600 dark:bg-rose-400'
                          }`}
                        />
                      </span>
                      {item.bestSeller && !item.isAuto86 ? (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                          Bestseller
                        </span>
                      ) : null}
                      {item.isAuto86 ? (
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                          Auto-86: {item.auto86Reason ?? 'Out of stock'}
                        </span>
                      ) : Number.isFinite(item.maxServings) && item.maxServings <= 5 ? (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 tabular-nums text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                          Only {item.maxServings} left
                        </span>
                      ) : null}
                      {onShareDish ? (
                        <button
                          type="button"
                          onClick={() => onShareDish(restaurant, item)}
                          aria-label={`Share ${item.name}`}
                          title={`Share ${item.name}`}
                          className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:border-brand/50 hover:text-brand dark:border-white/10 dark:bg-[#1B1F2B] dark:text-slate-400 dark:hover:text-rose-300"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 tabular-nums text-sm font-bold text-slate-800 dark:text-slate-100">
                      {formatCurrency(item.price)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </p>
                    {allRestaurants.length > 1 ? (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCompareDishId((prev) =>
                              prev === item.id ? null : item.id
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                            compareDishId === item.id
                              ? 'border-amber-400 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-400/60 hover:text-amber-700 dark:border-white/10 dark:bg-[#1B1F2B] dark:text-slate-300 dark:hover:text-amber-300'
                          }`}
                        >
                          <Scale className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {compareDishId === item.id
                              ? 'Hide price compare'
                              : 'Compare cheapest & nearest'}
                          </span>
                        </button>
                        {compareDishId === item.id ? (() => {
                          const { family, matches } = findDishAlternatives(
                            item.name,
                            allRestaurants,
                            originCoords
                          );
                          return (
                            <div className="mt-2 space-y-1.5 rounded-xl border border-amber-400/30 bg-amber-50/60 p-2.5 dark:bg-[#171A24]">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                {matches.length} kitchens serving “{family}”
                              </p>
                              {matches.slice(0, 5).map((alt) => (
                                <div
                                  key={`${alt.restaurantId}-${alt.dishId}`}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px] dark:border-white/[0.08] dark:bg-[#11141E]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1">
                                      <span className="truncate font-bold text-slate-900 dark:text-white">
                                        {alt.restaurantName}
                                      </span>
                                      {alt.isCheapest ? (
                                        <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                          CHEAPEST
                                        </span>
                                      ) : null}
                                      {alt.isClosest ? (
                                        <span className="rounded bg-sky-500/20 px-1 py-0.5 text-[9px] font-extrabold text-sky-700 dark:text-sky-300">
                                          NEAREST
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="inline-flex items-center gap-1.5 truncate text-[10px] text-slate-500 dark:text-slate-400">
                                      <span className="truncate">{alt.dishName}</span>
                                      <span className="inline-flex shrink-0 items-center gap-0.5 tabular-nums">
                                        <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                                        {alt.distanceKm} km
                                      </span>
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <span className="tabular-nums font-extrabold text-slate-900 dark:text-white">
                                      {formatCurrency(alt.price)}
                                    </span>
                                    {alt.restaurantId !== restaurant.id && onSwitchRestaurant ? (
                                      <button
                                        type="button"
                                        onClick={() => onSwitchRestaurant(alt.restaurantId)}
                                        className="rounded-md bg-brand px-2 py-1 text-[9px] font-bold text-white hover:bg-brand-hover"
                                      >
                                        Switch
                                      </button>
                                    ) : null}
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })() : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-col items-center gap-2">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className={`h-24 w-28 rounded-2xl object-cover shadow-sm ring-1 ring-slate-200/80 dark:ring-white/10 ${
                          item.isUnavailable || !restaurant.isOpen ? 'grayscale opacity-70' : ''
                        }`}
                      />
                    ) : null}
                    {!restaurant.isOpen || item.isUnavailable ? (
                      <span className="inline-flex min-h-[34px] min-w-[88px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-400 dark:border-white/10 dark:bg-[#1B1F2B] dark:text-slate-500">
                        {item.isAuto86 ? 'Auto-86' : item.isUnavailable ? 'Paused' : 'Closed'}
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddItem(restaurant, item)}
                        className="inline-flex min-h-[36px] min-w-[92px] items-center justify-center rounded-xl border border-brand/40 bg-brand-soft px-4 text-xs font-extrabold uppercase tracking-wide text-brand shadow-sm transition-colors hover:bg-brand hover:text-white dark:border-brand/45 dark:bg-brand/15 dark:text-rose-300 dark:hover:bg-brand dark:hover:text-white"
                      >
                        Add +
                      </button>
                    ) : (
                      <div className="inline-flex min-h-[36px] items-center rounded-xl bg-brand text-white shadow-sm">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Remove one ${item.name}`}
                          className="flex h-[36px] w-8 items-center justify-center hover:bg-brand-hover"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[24px] text-center tabular-nums text-xs font-bold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          disabled={Number.isFinite(item.maxServings) && qty >= item.maxServings}
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Add one more ${item.name}`}
                          className="flex h-[36px] w-8 items-center justify-center hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Sticky cart CTA */}
        {cartCount > 0 ? (
          <div className="safe-bottom-lg border-t border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#13161F]">
            <button
              type="button"
              onClick={onOpenCart}
              className="flex min-h-[50px] w-full items-center justify-between rounded-2xl bg-brand px-5 text-sm font-bold text-white shadow-lg shadow-brand/25 transition-colors hover:bg-brand-hover active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-2 tabular-nums">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {cartCount} {cartCount === 1 ? 'item' : 'items'} · {formatCurrency(cartSubtotal)}
              </span>
              <span>View Cart →</span>
            </button>
          </div>
        ) : null}
      </SlideDrawer>
    </BackdropOverlay>
  );
};
