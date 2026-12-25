import { useState } from 'react';
import { X } from 'lucide-react';
import { BackdropOverlay, PopModal } from '@/components/ui/MotionPrimitives';

export const AuthModal = ({ mode = 'login', onClose, onAuthenticate }) => {
  const [authMode, setAuthMode] = useState(mode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    const cleanName =
      authMode === 'signup'
        ? name.trim()
        : name.trim() || cleanEmail.split('@')[0] || 'Foodie';

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (authMode === 'signup' && cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }

    onAuthenticate({
      name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
      email: cleanEmail,
      phone: phone.trim(),
    });
    onClose();
  };

  return (
    <BackdropOverlay
      onClose={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <PopModal className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-bold text-slate-900"
            >
              {authMode === 'signup' ? 'Sign up' : 'Log in'}
            </h2>
            <p className="text-[11px] font-medium text-slate-500">
              Saved locally in your browser storage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {authMode === 'signup' ? (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1 block text-xs font-semibold text-slate-600"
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
                placeholder="e.g. Aarav Sen"
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-semibold text-slate-600"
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
              className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>

          {authMode === 'signup' ? (
            <div>
              <label
                htmlFor="auth-phone"
                className="mb-1 block text-xs font-semibold text-slate-600"
              >
                Phone (optional)
              </label>
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 98765 43210"
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
          ) : null}

          {error ? (
            <p className="text-xs font-semibold text-rose-600" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-hover"
          >
            {authMode === 'signup' ? 'Create account' : 'Continue'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-slate-500">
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
