import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  MapPin,
  Send,
  Share2,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { PROJECT_META } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { EASE_SMOOTH } from '@/utils/motion';

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const wrapCanvasText = (ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) => {
  const words = String(text || '').split(' ');
  let line = '';
  let currentY = y;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      linesDrawn += 1;
      if (linesDrawn >= maxLines) return currentY;
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, currentY);
  }
  return currentY;
};

const loadImageElement = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const buildFoodStoryBlob = async ({
  imageUrl,
  title,
  subtitle,
  metaLine,
  priceText,
  rating,
  badgeText,
  shareUrl,
}) => {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Obsidian canvas background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#07080C');
  bg.addColorStop(1, '#11141E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Full-bleed hero food photo (upper 76%)
  const img = await loadImageElement(imageUrl);
  if (img) {
    const targetH = Math.round(H * 0.78);
    const scale = Math.max(W / img.width, targetH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (W - drawW) / 2;
    const dy = (targetH - drawH) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, targetH);
    ctx.clip();
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();
  }

  // Smooth cinematic dark scrim into bottom panel
  const scrim = ctx.createLinearGradient(0, 0, 0, H);
  scrim.addColorStop(0, 'rgba(7,8,12,0.55)');
  scrim.addColorStop(0.28, 'rgba(7,8,12,0.08)');
  scrim.addColorStop(0.62, 'rgba(11,13,18,0.88)');
  scrim.addColorStop(1, '#0B0D12');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, H);

  // Top brand pill
  drawRoundedRect(ctx, 56, 56, 260, 62, 31);
  ctx.fillStyle = 'rgba(7,8,12,0.68)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic bold 34px Georgia, serif';
  ctx.fillText('crave', 94, 98);
  ctx.fillStyle = '#FFD166';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('✦', 194, 94);

  // Rating pill top-right
  if (Number.isFinite(rating) && rating > 0) {
    drawRoundedRect(ctx, W - 210, 56, 154, 62, 31);
    ctx.fillStyle = '#059669';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${rating.toFixed(1)} ★`, W - 133, 98);
    ctx.textAlign = 'left';
  }

  // Bottom crimson / amber badge
  drawRoundedRect(ctx, 64, 832, 310, 48, 24);
  ctx.fillStyle = 'rgba(226,55,68,0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226,55,68,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FF99A1';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(badgeText.toUpperCase(), 90, 864);

  // Title + Subtitle
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 64px Georgia, serif';
  const lastTitleY = wrapCanvasText(ctx, title, 64, 960, W - 128, 72, 2);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 32px sans-serif';
  wrapCanvasText(ctx, subtitle, 64, lastTitleY + 58, W - 128, 42, 2);

  // Divider + Price & Meta
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 1148);
  ctx.lineTo(W - 64, 1148);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(priceText, 64, 1218);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 28px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(metaLine, W - 64, 1216);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#E23744';
  ctx.font = '600 24px monospace';
  ctx.fillText(shareUrl, 64, 1286);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 0.94));
};

/**
 * Social Food Card Share modal for sharing liked restaurants & signature dishes
 * to WhatsApp, X, LinkedIn, Telegram, Instagram Stories (PNG export), or native Share sheet.
 */
export const FoodShareModal = ({
  restaurant,
  dish = null,
  zoneLabel = 'Kolkata',
  userName = '',
  isFavorite = false,
  onToggleFavorite,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState('');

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

  const cardData = useMemo(() => {
    const baseUrl = PROJECT_META.liveUrl;
    const isDish = Boolean(dish);
    const title = isDish ? dish.name : restaurant.name;
    const subtitle = isDish
      ? `${restaurant.name} · ${dish.desc || restaurant.cuisines.join(', ')}`
      : `${restaurant.cuisines.join(', ')} · ${restaurant.address}`;
    const imageUrl = (isDish && dish.image) ? dish.image : restaurant.image;
    const priceText = isDish
      ? formatCurrency(dish.price)
      : `${formatCurrency(restaurant.priceForOne)} for one`;
    const rating = Number(restaurant.rating || 0);
    const shareUrl = isDish
      ? `${baseUrl}/?place=${encodeURIComponent(restaurant.id)}&dish=${encodeURIComponent(dish.id)}`
      : `${baseUrl}/?place=${encodeURIComponent(restaurant.id)}`;
    const badgeText = isFavorite
      ? `♥ Loved by ${userName || 'a Foodie'}`
      : isDish
        ? 'Signature Dish Pick'
        : 'Top Pick on crave';
    const metaLine = `${zoneLabel.replace(', Kolkata', '')} · ${restaurant.baseEtaMins} min`;
    const shareMessage = [
      `Craving this on crave ✦!`,
      `${title}${isDish ? ` from ${restaurant.name}` : ''} (${priceText})`,
      rating > 0 ? `★ ${rating.toFixed(1)} · ${metaLine}` : metaLine,
      restaurant.offerTag ? `Offer: ${restaurant.offerTag}` : null,
      '',
      `Check it out live: ${shareUrl}`,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return {
      isDish,
      title,
      subtitle,
      imageUrl,
      priceText,
      rating,
      shareUrl,
      badgeText,
      metaLine,
      shareMessage,
      fileSlug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36),
    };
  }, [restaurant, dish, zoneLabel, userName, isFavorite]);

  const flashFeedback = (msg) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 2600);
  };

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(cardData.shareMessage);
      setCopied(true);
      flashFeedback('Food card link & caption copied!');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      flashFeedback('Copy failed — please copy manually.');
    }
  }, [cardData.shareMessage]);

  const handleDownloadPng = async () => {
    setIsExporting(true);
    try {
      const blob = await buildFoodStoryBlob(cardData);
      if (!blob) {
        flashFeedback('Could not generate image on this browser.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `crave-${cardData.fileSlug}-card.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      flashFeedback('Story card PNG saved — ready for Instagram & WhatsApp!');
    } finally {
      setIsExporting(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const blob = await buildFoodStoryBlob(cardData);
        if (blob) {
          const file = new File([blob], `crave-${cardData.fileSlug}.png`, { type: 'image/png' });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title: `${cardData.title} on crave`,
              text: cardData.shareMessage,
              files: [file],
            });
            flashFeedback('Shared food card!');
            return;
          }
        }
        await navigator.share({
          title: `${cardData.title} on crave`,
          text: cardData.shareMessage,
          url: cardData.shareUrl,
        });
        flashFeedback('Share sheet opened.');
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopyLink();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(cardData.shareMessage)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `${cardData.title}${cardData.isDish ? ` from ${restaurant.name}` : ''} (${cardData.priceText}) on crave ✦`
  )}&url=${encodeURIComponent(cardData.shareUrl)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(cardData.shareUrl)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(cardData.shareUrl)}&text=${encodeURIComponent(
    `${cardData.title} — ${cardData.priceText} on crave ✦`
  )}`;

  if (typeof document === 'undefined' || !restaurant) return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${cardData.title}`}
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 36, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.24, ease: EASE_SMOOTH }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border border-white/10 bg-[#11141E] text-white shadow-2xl sm:rounded-[24px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-12 shrink-0 rounded-full bg-white/25 sm:hidden" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <h3 className="text-[15px] font-bold">Share Food Card</h3>
          </div>
          <div className="flex items-center gap-1.5">
            {onToggleFavorite ? (
              <button
                type="button"
                onClick={() => onToggleFavorite(restaurant.id)}
                aria-label={isFavorite ? 'Remove favorite' : 'Like restaurant'}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                  isFavorite
                    ? 'border-rose-500/50 bg-rose-500/20 text-rose-400'
                    : 'border-white/15 bg-white/[0.06] text-white/75 hover:text-white'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-rose-400' : ''}`} />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close food share card"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 hover:bg-brand hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="safe-bottom-lg flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          {/* Live Visual Story Card Preview */}
          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#07080C] shadow-xl">
            <div className="relative aspect-[16/11] w-full overflow-hidden">
              <img
                src={cardData.imageUrl}
                alt={cardData.title}
                onError={(event) => {
                  event.currentTarget.src = '/images/dish-biryani.jpg';
                }}
                className="h-full w-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#07080C] via-[#07080C]/25 to-black/45"
                aria-hidden="true"
              />
              <div className="absolute inset-x-3.5 top-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-2.5 py-1 font-display text-xs italic text-white backdrop-blur-md">
                  crave <span className="not-italic text-amber-300">✦</span>
                </span>
                {cardData.rating > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 tabular-nums text-xs font-bold text-white shadow">
                    {cardData.rating.toFixed(1)}
                    <Star className="h-3 w-3 fill-white" aria-hidden="true" />
                  </span>
                ) : null}
              </div>
              <div className="absolute inset-x-4 bottom-3">
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-200 backdrop-blur-sm">
                  {cardData.badgeText}
                </span>
                <h4 className="mt-1.5 font-display text-xl font-bold leading-tight text-white">
                  {cardData.title}
                </h4>
              </div>
            </div>

            <div className="space-y-2 p-3.5">
              <p className="line-clamp-2 text-xs text-slate-300">{cardData.subtitle}</p>
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-2.5">
                <span className="tabular-nums text-base font-extrabold text-white">
                  {cardData.priceText}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                  <MapPin className="h-3 w-3 text-fp-crimson" aria-hidden="true" />
                  {cardData.metaLine}
                </span>
              </div>
            </div>
          </div>

          {feedback ? (
            <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-center text-xs font-semibold text-emerald-300">
              {feedback}
            </p>
          ) : null}

          {/* Primary Actions: Native Share + Download PNG Story Card */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-fp-crimson text-xs font-extrabold text-white shadow-lg shadow-fp-crimson/25 hover:bg-brand-hover active:scale-[0.98]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share Card</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadPng}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isExporting ? 'Rendering…' : 'Save Story PNG'}</span>
            </button>
          </div>

          {/* Direct Social Media Share Grid */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <span>WhatsApp</span>
              <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
            </a>
            <a
              href={twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-sky-500/35 bg-sky-500/15 px-2 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
            >
              <span>X / Post</span>
              <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
            </a>
            <a
              href={linkedInUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-2 text-xs font-bold text-indigo-300 hover:bg-indigo-500/25"
            >
              <span>LinkedIn</span>
              <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
            </a>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25"
            >
              <Send className="h-3 w-3" aria-hidden="true" />
              <span>Telegram</span>
            </a>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] text-xs font-semibold text-slate-200 hover:bg-white/[0.12]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Link &amp; Caption Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-300" aria-hidden="true" />
                <span>Copy Share Caption &amp; Link</span>
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-slate-400">
            Save Story PNG to post straight on <strong className="text-slate-200">Instagram Stories</strong> or <strong className="text-slate-200">WhatsApp Status</strong>.
          </p>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
};
