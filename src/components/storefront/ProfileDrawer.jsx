import { useState } from 'react';
import {
  Bike,
  ChefHat,
  Heart,
  LogOut,
  MapPin,
  Package,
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
  onSelectRestaurant,
  onToggleFavorite,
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
      <SlideDrawer className="flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold italic tracking-tight text-slate-900">
                {user ? user.name : 'Guest Foodie'} <span className="not-italic text-brand">✦</span>
              </h2>
              <p className="truncate text-xs text-slate-500">
                {user ? user.email : 'Sign in to sync your profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Portal Switches */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 bg-white p-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSwitchMode(APP_MODES.CHEF);
            }}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-50 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100"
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
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-50 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            <Bike className="h-4 w-4" aria-hidden="true" />
            <span>Rider Portal</span>
          </button>
        </div>

        {/* Inner tabs */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-white px-2">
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
                  ? 'border-brand text-brand'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'orders' ? (
            trackedOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <Package className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-bold text-slate-900">
                  No orders yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Place a live order from any restaurant to track it here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {trackedOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {order.restaurantName}
                        </p>
                        <p className="tabular-nums text-[11px] text-slate-500">
                          {order.id} · {order.itemsCount} items
                        </p>
                      </div>
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand">
                        {order.status}
                      </span>
                    </div>
                    {order.orderSummary ? (
                      <p className="mt-2 truncate text-xs text-slate-600">
                        {order.orderSummary}
                      </p>
                    ) : null}
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="tabular-nums font-bold text-slate-900">
                        {formatCurrency(order.customerPaid ?? order.baseFare + order.tip)}
                      </span>
                      {order.rating ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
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
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <Heart className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-bold text-slate-900">
                  No favorites saved
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tap the heart icon on any restaurant card to save it here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {favoriteRestaurants.map((rest) => (
                  <div
                    key={rest.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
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
                      <p className="truncate text-sm font-bold text-slate-900">
                        {rest.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {rest.cuisines.join(', ')}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(rest.id)}
                      aria-label={`Remove ${rest.name} from favorites`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-brand"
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
              <div className="rounded-2xl border border-brand/25 bg-brand-soft/60 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-brand">
                  <MapPin className="h-4 w-4" />
                  Home (Active Zone)
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  Block B, {selectedZone.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Default drop-off address for live checkout
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  Work
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  Technopolis Tower, Sector 5, Salt Lake
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-slate-200 bg-white p-4">
          {user ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-700 hover:bg-rose-100"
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
