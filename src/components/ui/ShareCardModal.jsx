import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Github,
  Link2,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { PROJECT_META } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { EASE_SMOOTH } from '@/utils/motion';
import { useDashboard } from '@/hooks/useDashboard';

const getActiveOriginUrl = () => {
  if (typeof window === 'undefined') return PROJECT_META.repoUrl;
  return window.location.origin;
};

export const ShareCardModal = () => {
  const {
    isShareOpen,
    closeShareCard,
    restaurants,
    orderCounts,
    earningsSummary,
  } = useDashboard();

  const [copiedKey, setCopiedKey] = useState(null);
  const [shareFeedback, setShareFeedback] = useState('');

  const liveUrl = useMemo(() => {
    const origin = getActiveOriginUrl();
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      return PROJECT_META.liveUrl;
    }
    return origin;
  }, []);
  const isLocalHost = false;
  const primaryShareUrl = liveUrl;

  const shareSummaryText = useMemo(
    () =>
      [
        `✦ ${PROJECT_META.headline}`,
        `"${PROJECT_META.tagline}"`,
        '',
        PROJECT_META.description,
        '',
        `• Live 3-Portals: Customer Storefront · Chef Studio · FleetPulse Rider Cockpit`,
        `• Free Maps & Routing: Leaflet + OpenStreetMap + Esri Satellite + OSRM Turn-by-Turn`,
        `• Stack: ${PROJECT_META.stack.join(' · ')}`,
        `• Built by: ${PROJECT_META.author} (${PROJECT_META.handle}) — ${PROJECT_META.program}`,
        '',
        `App Link: ${liveUrl}`,
        `GitHub Repo: ${PROJECT_META.repoUrl}`,
      ].join('\n'),
    [liveUrl]
  );

  const shortTweetText = `Check out ${PROJECT_META.headline} — "${PROJECT_META.tagline}" A local-first 3-sided food delivery ecosystem with live Leaflet GPS & OSRM routing by @${PROJECT_META.handle}`;

  useEffect(() => {
    if (!isShareOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeShareCard();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isShareOpen, closeShareCard]);

  useEffect(() => {
    if (!copiedKey) return undefined;
    const id = window.setTimeout(() => setCopiedKey(null), 2200);
    return () => window.clearTimeout(id);
  }, [copiedKey]);

  useEffect(() => {
    if (!shareFeedback) return undefined;
    const id = window.setTimeout(() => setShareFeedback(''), 2600);
    return () => window.clearTimeout(id);
  }, [shareFeedback]);

  const copyText = async (text, key, message) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (message) setShareFeedback(message);
    } catch {
      const input = document.createElement('textarea');
      input.value = text;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        setCopiedKey(key);
        if (message) setShareFeedback(message);
      } catch {
        setShareFeedback('Could not copy automatically — please select and copy the URL.');
      }
      document.body.removeChild(input);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: PROJECT_META.headline,
          text: `${PROJECT_META.tagline} — Built by ${PROJECT_META.author} (${PROJECT_META.handle}).`,
          url: primaryShareUrl,
        });
        setShareFeedback('Share sheet opened.');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await copyText(
      shareSummaryText,
      'summary',
      'Project share card text copied to clipboard.'
    );
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareSummaryText)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortTweetText)}&url=${encodeURIComponent(primaryShareUrl)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(primaryShareUrl)}`;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isShareOpen ? (
        <motion.div
          key="share-card-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={closeShareCard}
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-card-title"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#050609]/85 p-3 backdrop-blur-md sm:p-5"
        >
          <motion.div
            key="share-card-panel"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.28, ease: EASE_SMOOTH }}
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#11141C] text-slate-100 shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
          >
            {/* Top preview banner using uploaded screenshot */}
            <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[#0B0D12]">
              <img
                src={PROJECT_META.previewImage}
                alt={PROJECT_META.previewAlt}
                className="h-full w-full object-cover object-center"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#11141C] via-[#11141C]/25 to-black/35"
                aria-hidden="true"
              />

              {/* Floating top badges & close */}
              <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[11px] font-semibold text-amber-200 backdrop-blur-md">
                    <Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />
                    <span>Project Share Card</span>
                  </span>
                  <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-950/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300 backdrop-blur-md sm:inline-flex">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Local-First · Live Sync
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closeShareCard}
                  aria-label="Close share card"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md transition-colors hover:border-fp-crimson hover:bg-fp-crimson"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Bottom caption anchored over gradient */}
              <div className="absolute inset-x-0 bottom-0 px-4 pb-3 pt-6 sm:px-6 sm:pb-4">
                <p className="font-accent text-xs italic tracking-wide text-amber-200/95 sm:text-sm">
                  {PROJECT_META.program}
                </p>
                <h2
                  id="share-card-title"
                  className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  {PROJECT_META.name}
                </h2>
              </div>
            </div>

            {/* Scrollable details body */}
            <div className="overflow-y-auto px-4 pb-5 pt-3 sm:px-6 sm:pb-6">
              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                {PROJECT_META.description}
              </p>

              {/* Live project metrics strip */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl border border-white/[0.08] bg-[#171B26] px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Kitchens
                  </p>
                  <p className="mt-0.5 tabular-nums text-base font-bold text-white">
                    {restaurants.length} Live
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#171B26] px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Delivered
                  </p>
                  <p className="mt-0.5 tabular-nums text-base font-bold text-emerald-400">
                    {orderCounts.Delivered} Orders
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#171B26] px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Rider Payout
                  </p>
                  <p className="mt-0.5 tabular-nums text-base font-bold text-amber-300">
                    {formatCurrency(earningsSummary.totalPayout)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#171B26] px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Portals
                  </p>
                  <p className="mt-0.5 tabular-nums text-base font-bold text-rose-400">
                    3 Synced
                  </p>
                </div>
              </div>

              {/* Stack badges */}
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {PROJECT_META.stack.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300"
                  >
                    {item}
                  </span>
                ))}
              </div>

              {/* Author & repository card */}
              <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#171B26] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fp-crimson font-display text-sm font-bold text-white shadow-lg shadow-fp-crimson/25">
                    TD
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {PROJECT_META.author}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      @{PROJECT_META.handle} · Standalone Capstone Repo
                    </p>
                  </div>
                </div>
                <a
                  href={PROJECT_META.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 text-xs font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/[0.12]"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View on GitHub</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              </div>

              {/* Live URL copy field */}
              <div className="mt-3.5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {isLocalHost ? 'App Link' : 'Live App URL'}
                  </span>
                  {shareFeedback ? (
                    <span className="text-[11px] font-medium text-emerald-400">
                      {shareFeedback}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0D12] p-1.5 pl-3">
                  <Link2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-200">
                    {liveUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(liveUrl, 'live', 'App link copied to clipboard.')
                    }
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-fp-crimson px-3 text-xs font-bold text-white transition-colors hover:bg-fp-crimson/90"
                  >
                    {copiedKey === 'live' ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Direct Share Actions */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-slate-950 transition-transform hover:-translate-y-0.5 hover:bg-slate-100"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share</span>
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-500/25"
                >
                  <span>WhatsApp</span>
                  <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                </a>
                <a
                  href={twitterUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 px-3 text-xs font-bold text-sky-300 transition-colors hover:bg-sky-500/25"
                >
                  <span>Post on X</span>
                  <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                </a>
                <a
                  href={linkedInUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 text-xs font-bold text-indigo-300 transition-colors hover:bg-indigo-500/25"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                </a>
              </div>

              {/* Utility row: copy formatted summary + download screenshot */}
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      shareSummaryText,
                      'summary',
                      'Full project summary copied!'
                    )
                  }
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.09]"
                >
                  {copiedKey === 'summary' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  )}
                  <span>
                    {copiedKey === 'summary'
                      ? 'Project Summary Copied'
                      : 'Copy Submission Summary'}
                  </span>
                </button>
                <a
                  href={PROJECT_META.previewImage}
                  download="crave-fleetpulse-share-card.jpg"
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.09]"
                >
                  <Download className="h-3.5 w-3.5 text-fp-crimson" aria-hidden="true" />
                  <span>Download Preview Card</span>
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
};
