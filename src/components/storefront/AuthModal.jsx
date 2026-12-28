import { useState } from 'react';
import { Bike, Calendar, ChefHat, Store, X } from 'lucide-react';
import { BackdropOverlay, PopModal } from '@/components/ui/MotionPrimitives';
import { savePartnerProfile } from '@/db/fleetDb';

const AUTH_ROLES = [
  { id: 'customer', label: 'crave', Icon: Store, hint: 'Customers · Order Food' },
  { id: 'rider', label: 'FleetPulse', Icon: Bike, hint: 'Riders · Pick Kitchen & Shift' },
];

export const AuthModal = ({
  mode = 'login',
  subtitle = 'Choose crave (Customer) or FleetPulse (Rider Partner)',
  onContinueAsGuest = null,
  onClose,
  onAuthenticate,
}) => {
  const [authMode, setAuthMode] = useState(mode);
  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  // Rider fields
  const [vehicle, setVehicle] = useState('Electric Scooter');
  const [zone, setZone] = useState('Salt Lake & New Town');
  // Chef / Restaurant Partner fields
  const [restaurantName, setRestaurantName] = useState('');
  const [cuisine, setCuisine] = useState('North Indian');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    const cleanName =
      name.trim() || cleanEmail.split('@')[0] || 'Foodie';

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (authMode === 'signup' && cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (role === 'chef' && restaurantName.trim().length < 2) {
      setError('Enter your restaurant name to access Chef Studio.');
      return;
    }

    const profile = {
      id: `${role}-${Date.now()}`,
      role,
      name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
      email: cleanEmail,
      phone: phone.trim(),
      birthday: role === 'customer' ? birthday || null : null,
      vehicle: role === 'rider' ? vehicle : null,
      zone: role === 'rider' ? zone.trim() || 'Salt Lake & New Town' : null,
      restaurantName: role === 'chef' ? restaurantName.trim() : null,
      cuisine: role === 'chef' ? cuisine.trim() || 'Multi-Cuisine' : null,
      address: role === 'chef' ? address.trim() || 'Salt Lake, Kolkata' : null,
    };

    try {
      await savePartnerProfile(profile);
    } catch {
      // Non-fatal in restricted private browsing modes
    }

    onAuthenticate(profile);
    onClose();
  };

  return (
    <BackdropOverlay
      onClose={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <PopModal className="fp-scrollbar max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:border dark:border-white/10 dark:bg-[#13161F] dark:text-slate-100">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-bold text-slate-900 dark:text-white"
            >
              {authMode === 'signup' ? 'Create Account' : 'Sign in'}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean 2-Brand Selector: crave (Customer) vs FleetPulse (Rider Partner) */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {AUTH_ROLES.map(({ id, label, Icon, hint }) => {
            const active = role === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setRole(id);
                  setError('');
                }}
                className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition-all ${
                  active
                    ? id === 'rider'
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                      : 'border-brand bg-brand-soft text-brand dark:border-brand/60 dark:bg-brand/15 dark:text-rose-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-[#1B1F2B] dark:text-slate-300'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-sm font-extrabold">{label}</span>
                <span className="text-[10px] opacity-80">{hint}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            setRole((prev) => (prev === 'chef' ? 'customer' : 'chef'));
            setError('');
          }}
          className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border py-1.5 text-[11px] font-bold transition-colors ${
            role === 'chef'
              ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300'
              : 'border-transparent text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-300'
          }`}
        >
          <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{role === 'chef' ? 'Restaurant Partner / Chef Selected ✓' : 'Signing in as a Restaurant Kitchen / Chef?'}</span>
        </button>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Full Name
            </label>
            <input
              id="auth-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError('');
              }}
              placeholder={
                role === 'chef'
                  ? 'e.g. Chef Vikram Roy'
                  : role === 'rider'
                    ? 'e.g. Tanmay Dey'
                    : 'e.g. Aarav Sen'
              }
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-brand dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
              placeholder="you@example.com"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-brand dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="auth-phone"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Phone Number {role === 'customer' ? '(optional)' : ''}
            </label>
            <input
              id="auth-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+91 98765 43210"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-brand dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 sm:text-sm"
            />
          </div>

          {role === 'customer' ? (
            <div>
              <label
                htmlFor="auth-birthday"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>Date of Birth (optional)</span>
              </label>
              <input
                id="auth-birthday"
                type="date"
                value={birthday}
                onChange={(event) => setBirthday(event.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-brand dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:[color-scheme:dark] sm:text-sm"
              />
            </div>
          ) : null}

          {/* Rider-specific onboarding details */}
          {role === 'rider' ? (
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/5 p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  Vehicle Type
                </label>
                <select
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-emerald-300/60 bg-white px-2.5 text-xs font-semibold text-slate-900 outline-none dark:border-emerald-500/30 dark:bg-[#1B1F2B] dark:text-white"
                >
                  <option value="Electric Scooter">Electric Scooter</option>
                  <option value="Motorbike">Motorbike</option>
                  <option value="E-Bike">E-Bike</option>
                  <option value="Bicycle">Bicycle</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  Active Hub / Zone
                </label>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder="Salt Lake Sec V"
                  className="min-h-[42px] w-full rounded-xl border border-emerald-300/60 bg-white px-2.5 text-base text-slate-900 outline-none dark:border-emerald-500/30 dark:bg-[#1B1F2B] dark:text-white sm:text-xs"
                />
              </div>
            </div>
          ) : null}

          {/* Chef / Restaurant Partner onboarding details */}
          {role === 'chef' ? (
            <div className="space-y-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/5 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Restaurant Details (Chef Access)
              </p>
              <input
                type="text"
                value={restaurantName}
                onChange={(e) => {
                  setRestaurantName(e.target.value);
                  setError('');
                }}
                placeholder="Restaurant Name (e.g. Spice Route Kitchen)"
                className="min-h-[42px] w-full rounded-xl border border-amber-300/60 bg-white px-3 text-base text-slate-900 outline-none focus:border-amber-400 dark:border-amber-500/30 dark:bg-[#1B1F2B] dark:text-white sm:text-xs"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  placeholder="Primary Cuisine"
                  className="min-h-[42px] w-full rounded-xl border border-amber-300/60 bg-white px-3 text-base text-slate-900 outline-none dark:border-amber-500/30 dark:bg-[#1B1F2B] dark:text-white sm:text-xs"
                />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street / Area"
                  className="min-h-[42px] w-full rounded-xl border border-amber-300/60 bg-white px-3 text-base text-slate-900 outline-none dark:border-amber-500/30 dark:bg-[#1B1F2B] dark:text-white sm:text-xs"
                />
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-hover"
          >
            {role === 'chef'
              ? 'Open Chef Studio →'
              : role === 'rider'
                ? 'Enter FleetPulse (Pick Kitchen & Shift) →'
                : authMode === 'signup'
                  ? 'Create crave Account'
                  : 'Sign in to crave →'}
          </button>

          {onContinueAsGuest ? (
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#1B1F2B] dark:text-slate-200 dark:hover:bg-[#232838]"
            >
              Continue as guest →
            </button>
          ) : null}
        </form>

        <p className="mt-3 text-center text-[10px] text-slate-400 dark:text-slate-500">
          Stored locally in IndexedDB (Dexie.js). Switch between Customer, Chef &amp; Rider anytime.
        </p>

        <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
          {authMode === 'signup' ? 'Already have an account? ' : 'New to crave? '}
          <button
            type="button"
            onClick={() => {
              setAuthMode((prev) => (prev === 'signup' ? 'login' : 'signup'));
              setError('');
            }}
            className="font-bold text-brand hover:underline"
          >
            {authMode === 'signup' ? 'Log in' : 'Create account'}
          </button>
        </p>
      </PopModal>
    </BackdropOverlay>
  );
};
