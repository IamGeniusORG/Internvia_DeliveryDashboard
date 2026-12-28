import { useState } from 'react';
import {
  Bike,
  ChefHat,
  Heart,
  LogOut,
  MapPin,
  Package,
  Share2,
  Star,
  User,
  X,
} from 'lucide-react';
import { APP_MODES } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { BackdropOverlay, SlideDrawer } from '@/components/ui/MotionPrimitives';

export const ProfileDrawer = ({
  user,
  favorites,
  restaurants,
  trackedOrders,
  selectedZone,
  liveLocation,
  onSelectRestaurant,
  onToggleFavorite,
  onShareRestaurant,
  onSwitchMode,
  onLogout,
  onOpenAuth,
  onClose,
}) => {
  const [tab, setTab] = useState('orders');
  const favoriteRestaurants = restaurants.filter((rest) =>
    favorites.includes(rest.id)
  );

  return (
    <BackdropOverlay
      onClose={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
    >
      <SlideDrawer className="flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl dark:bg-[#0B0D12] dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-white/[0.08] dark:bg-[#13161F]">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand dark:bg-brand/15 dark:text-rose-400">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold italic tracking-tight text-slate-900 dark:text-white">
                {user ? user.name : 'Guest Foodie'} <span className="not-italic text-brand">✦</span>
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user ? user.email : 'Sign in to sync your profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Portal Switches */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 bg-white p-3 dark:border-white/[0.08] dark:bg-[#13161F]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSwitchMode(APP_MODES.CHEF);
            }}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-50 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-1 dark:ring-amber-500/25 dark:hover:bg-amber-500/25"
          >
            <ChefHat className="h-4 w-4" aria-hidden="true" />
            <span>Chef Studio</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onSwitchMode(APP_MODES.PARTNER);
            }}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-50 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-500/25 dark:hover:bg-emerald-500/25"
          >
            <Bike className="h-4 w-4" aria-hidden="true" />
            <span>Rider Portal</span>
          </button>
        </div>

        {/* Inner tabs */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-white px-2 dark:border-white/[0.08] dark:bg-[#13161F]">
          {[
            { id: 'orders', label: 'My Orders', count: trackedOrders.length },
            { id: 'favs', label: 'Favorites', count: favoriteRestaurants.length },
            { id: 'address', label: 'Addresses', count: 2 },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] border-b-2 text-xs font-bold transition-colors ${
                tab === item.id
                  ? 'border-brand text-brand dark:text-rose-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'orders' ? (
            trackedOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-white/15 dark:bg-[#13161F]">
                <Package className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  No orders yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Place a live order from any restaurant to track it here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {trackedOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#13161F]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {order.restaurantName}
                        </p>
                        <p className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                          {order.id} · {order.itemsCount} items
                        </p>
                      </div>
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand dark:bg-brand/15 dark:text-rose-300">
                        {order.status}
                      </span>
                    </div>
                    {order.orderSummary ? (
                      <p className="mt-2 truncate text-xs text-slate-600 dark:text-slate-300">
                        {order.orderSummary}
                      </p>
                    ) : null}
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="tabular-nums font-bold text-slate-900 dark:text-white">
                        {formatCurrency(order.customerPaid ?? order.baseFare + order.tip)}
                      </span>
                      {order.rating ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {order.rating}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {tab === 'favs' ? (
            favoriteRestaurants.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-white/15 dark:bg-[#13161F]">
                <Heart className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  No favorites saved
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Tap the heart icon on any restaurant card to save it here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {favoriteRestaurants.map((rest) => (
                  <div
                    key={rest.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-white/[0.08] dark:bg-[#13161F]"
                  >
                    <img
                      src={rest.image}
                      alt={rest.name}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectRestaurant(rest);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {rest.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {rest.cuisines.join(', ')}
                      </p>
                    </button>
                    {onShareRestaurant ? (
                      <button
                        type="button"
                        onClick={() => onShareRestaurant(rest)}
                        aria-label={`Share ${rest.name}`}
                        title={`Share ${rest.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:border-brand/50 hover:text-brand dark:border-white/10 dark:bg-[#1B1F2B] dark:text-slate-300 dark:hover:text-rose-300"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(rest.id)}
                      aria-label={`Remove ${rest.name} from favorites`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-brand dark:bg-rose-500/15 dark:text-rose-400"
                    >
                      <Heart className="h-4 w-4 fill-brand" />
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {tab === 'address' ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-brand/25 bg-brand-soft/60 p-4 dark:border-brand/35 dark:bg-brand/15">
                <div className="flex items-center gap-2 text-xs font-bold text-brand dark:text-rose-300">
                  <MapPin className="h-4 w-4" />
                  Home (Active Zone)
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {liveLocation ? liveLocation.fullAddress : `Near ${selectedZone.name}`}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-300">
                  {liveLocation
                    ? 'Detected via live GPS positioning'
                    : 'Tap the GPS pin in the header to set your exact address'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#13161F]">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  Saved Location
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">
                  {liveLocation ? liveLocation.label : 'No work address saved yet'}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#13161F]">
          {user ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth('login');
              }}
              className="min-h-[44px] w-full rounded-xl bg-brand text-sm font-bold text-white hover:bg-brand-hover"
            >
              Log in / Sign up
            </button>
          )}
        </div>
      </SlideDrawer>
    </BackdropOverlay>
  );
};
