import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Share,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import { EASE_SMOOTH } from '@/utils/motion';
import { PROJECT_META } from '@/utils/constants';

const REPO_URL = PROJECT_META.repoUrl;
const LIVE_APP_URL = PROJECT_META.liveUrl;
const PWABUILDER_URL = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(LIVE_APP_URL)}`;

/**
 * Install Mobile Web App (PWA) & Android APK Packaging Guide sheet.
 * Uses native `beforeinstallprompt` on Android/Chrome when available,
 * and shows crisp iOS Home Screen + PWABuilder/Bubblewrap APK steps.
 */
export const InstallAppModal = ({
  initialTab = 'android',
  canInstallNatively = false,
  isInstalled = false,
  onPromptInstall,
  onClose,
}) => {
  const [tab, setTab] = useState(initialTab);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const origin =
    typeof window !== 'undefined' &&
    !window.location.origin.includes('localhost') &&
    !window.location.origin.includes('127.0.0.1')
      ? window.location.origin
      : LIVE_APP_URL;
  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest ${origin}/manifest.webmanifest\nnpx @bubblewrap/cli build`;

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(bubblewrapCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setStatusMsg('Copy failed — please select the command text manually.');
    }
  };

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleInstallClick = async () => {
    if (!onPromptInstall) return;
    const res = await onPromptInstall();
    if (res?.outcome === 'accepted') {
      setStatusMsg('Installed! Launch FleetPulse straight from your home screen.');
    } else if (res?.supported) {
      setStatusMsg('Install dismissed — you can install anytime from browser menu.');
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Install FleetPulse mobile app"
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border border-fp-hairline bg-fp-card text-fp-text shadow-2xl sm:rounded-[24px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 rounded-full bg-fp-outline sm:hidden" />

        <div className="flex items-center justify-between border-b border-fp-hairline px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="FleetPulse app icon"
              className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-fp-hairline"
            />
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-bold text-fp-text">
                Install FleetPulse App
              </h3>
              <p className="truncate text-[11px] text-fp-muted">
                Installable PWA · Offline-ready shell
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install modal"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface text-fp-muted hover:text-fp-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
          {/* Platform switcher */}
          <div className="grid grid-cols-2 rounded-full border border-fp-hairline bg-fp-surface p-1">
            {[
              { id: 'android', label: 'Android / APK' },
              { id: 'ios', label: 'iPhone / iPad' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[40px] rounded-full text-[12px] font-bold transition-colors ${
                  tab === item.id ? 'bg-fp-crimson text-white' : 'text-fp-muted hover:text-fp-text'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isInstalled ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-fp-emerald/40 bg-fp-emerald-tint p-3.5 text-[12px] font-semibold text-fp-on-emerald">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>FleetPulse is already installed on this device!</span>
            </div>
          ) : null}

          {statusMsg ? (
            <p className="rounded-xl border border-fp-emerald/35 bg-fp-emerald-tint/60 px-3 py-2 text-[12px] font-semibold text-fp-on-emerald">
              {statusMsg}
            </p>
          ) : null}

          {tab === 'android' ? (
            <div className="space-y-3">
              {canInstallNatively ? (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-fp-crimson text-[14px] font-bold text-white hover:bg-brand-hover"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Install Web App Now</span>
                </button>
              ) : (
                <div className="rounded-2xl border border-fp-hairline bg-fp-surface p-4">
                  <p className="inline-flex items-center gap-2 text-[12px] font-bold text-fp-text">
                    <Smartphone className="h-4 w-4 text-fp-emerald" />
                    Fastest: Install as Android Web App (PWA)
                  </p>
                  <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-[12px] text-fp-muted">
                    <li>Open the live Vercel URL in <strong className="text-fp-text">Chrome</strong> or <strong className="text-fp-text">Edge</strong> on Android.</li>
                    <li>Tap the <strong className="text-fp-text">⋮ menu</strong> in the top-right corner.</li>
                    <li>Choose <strong className="text-fp-text">Add to Home screen → Install</strong>.</li>
                  </ol>
                </div>
              )}

              <div className="rounded-2xl border border-fp-hairline bg-fp-surface p-4">
                <p className="inline-flex items-center gap-2 text-[12px] font-bold text-fp-text">
                  <Terminal className="h-4 w-4 text-fp-amber" />
                  Export a signed Android APK (TWA)
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-fp-muted">
                  This repo ships a verified <code className="rounded bg-fp-card px-1 text-[11px] text-fp-text">manifest.webmanifest</code> + <code className="rounded bg-fp-card px-1 text-[11px] text-fp-text">sw.js</code> + PNG icons ready for free APK packaging via{' '}
                  <a
                    href="https://www.pwabuilder.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-fp-crimson underline"
                  >
                    PWABuilder
                  </a>{' '}
                  or Bubblewrap CLI:
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-fp-muted">
                    Manifest target: <code className="text-fp-text">{origin}/manifest.webmanifest</code>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCmd}
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-fp-hairline bg-fp-card px-2.5 text-[11px] font-bold text-fp-text hover:border-fp-emerald/50"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-fp-emerald" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-2 overflow-x-auto rounded-xl border border-fp-hairline bg-fp-lowest p-3 text-[11px] text-emerald-300">
                  {bubblewrapCmd}
                </pre>
                <a
                  href={PWABUILDER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-fp-amber/45 bg-fp-amber-tint text-[12px] font-bold text-fp-on-amber transition-colors hover:bg-fp-amber/25"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open PWABuilder (Export APK)</span>
                  <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-fp-hairline bg-fp-surface p-4">
              <p className="inline-flex items-center gap-2 text-[12px] font-bold text-fp-text">
                <Share className="h-4 w-4 text-fp-crimson" />
                Add FleetPulse to iPhone Home Screen
              </p>
              <ol className="mt-2.5 list-decimal space-y-2 pl-4 text-[12px] text-fp-muted">
                <li>Open the live Vercel URL in <strong className="text-fp-text">Safari</strong>.</li>
                <li>Tap the <strong className="text-fp-text">Share</strong> icon at the bottom of Safari.</li>
                <li>Scroll and tap <strong className="text-fp-text">Add to Home Screen</strong>.</li>
                <li>Tap <strong className="text-fp-text">Add</strong> — FleetPulse opens full-screen without browser bars.</li>
              </ol>
            </div>
          )}
        </div>

        <div className="safe-bottom flex items-center gap-2 border-t border-fp-hairline p-4">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-fp-hairline bg-fp-surface text-[12px] font-semibold text-fp-text hover:border-fp-crimson/50"
          >
            <span>Source on GitHub</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-fp-crimson px-5 text-[12px] font-bold text-white hover:bg-brand-hover"
          >
            Done
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
};
