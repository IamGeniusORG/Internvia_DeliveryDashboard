import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Bike,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { PROMO_COUPONS } from '@/utils/constants';
import { calculateCartTotals } from '@/utils/cart';
import { computeDynamicDiscountAmount } from '@/domain/dynamicPricing';
import { validateOneTimeVoucher } from '@/domain/rewardsTasks';
import { redeemOneTimeVoucher } from '@/db/fleetDb';
import { formatCurrency } from '@/utils/formatters';
import { BackdropOverlay, SlideDrawer } from '@/components/ui/MotionPrimitives';

const TIP_OPTIONS = [0, 20, 30, 50];
const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', Icon: Smartphone },
  { id: 'card', label: 'Card', Icon: CreditCard },
  { id: 'cod', label: 'Cash', Icon: Wallet },
];

export const CartDrawer = ({
  cart,
  user,
  selectedZone,
  dynamicOffer = null,
  earnedVouchers = [],
  initialCouponCode = '',
  kitchenOpen = true,
  onUpdateQty,
  onClearCart,
  onPlaceOrder,
  onClose,
}) => {
  const [couponInput, setCouponInput] = useState(initialCouponCode || '');
  const [appliedCode, setAppliedCode] = useState(initialCouponCode || '');
  const [couponError, setCouponError] = useState('');
  const [tip, setTip] = useState(20);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [dropoffAddress, setDropoffAddress] = useState(
    `Block B, ${selectedZone.name}`
  );
  const [placedOrder, setPlacedOrder] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const attemptKeyRef = useRef(null);

  const rawSubtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const oneTimeCheck = appliedCode
    ? validateOneTimeVoucher(appliedCode, earnedVouchers, rawSubtotal)
    : null;
  const activeOneTimeVoucher = oneTimeCheck?.valid ? oneTimeCheck : null;
  const autoDiscountAmt = activeOneTimeVoucher
    ? activeOneTimeVoucher.discount
    : dynamicOffer?.bestOffer
      ? computeDynamicDiscountAmount(rawSubtotal, dynamicOffer.bestOffer)
      : 0;
  const totals = calculateCartTotals(
    cart.items,
    activeOneTimeVoucher ? '' : appliedCode,
    tip,
    autoDiscountAmt
  );
  const usableVouchers = (earnedVouchers ?? []).filter(
    (v) => !v.used && new Date(v.expiresAt).getTime() > Date.now()
  );
  const auto86CartItems = cart.items.filter((item) => item.isAuto86 || item.isUnavailable);
  const freeDeliveryTarget = 499;
  const amountForFreeDelivery = Math.max(0, freeDeliveryTarget - totals.subtotal);
  const freeDeliveryPct = Math.min(
    100,
    Math.round((totals.subtotal / freeDeliveryTarget) * 100)
  );

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    // Check earned one-time task vouchers first!
    const vCheck = validateOneTimeVoucher(code, earnedVouchers, totals.subtotal);
    if (vCheck.voucher) {
      if (!vCheck.valid) {
        setCouponError(vCheck.error);
        setAppliedCode('');
        return;
      }
      setAppliedCode(code);
      setCouponError('');
      return;
    }
    const coupon = PROMO_COUPONS[code];
    if (!coupon) {
      setCouponError('Invalid code. Try SAVE100, WELCOME30, FLAT50, or a Quest voucher.');
      setAppliedCode('');
      return;
    }
    if (totals.subtotal < coupon.minSubtotal) {
      setCouponError(
        `Add ${formatCurrency(coupon.minSubtotal - totals.subtotal)} more to use ${code}.`
      );
      setAppliedCode('');
      return;
    }
    setAppliedCode(code);
    setCouponError('');
  };

  const handleSubmitOrder = async (event) => {
    event.preventDefault();
    if (!kitchenOpen || placedOrder || isSubmitting) return;
    setCheckoutError('');
    setIsSubmitting(true);
    if (!attemptKeyRef.current) {
      attemptKeyRef.current = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    }
    try {
      const order = await onPlaceOrder({
        customerName: customerName.trim() || user?.name || 'Guest Diner',
        dropoffAddress: dropoffAddress.trim() || selectedZone.name,
        couponCode: appliedCode,
        tip,
        autoDiscount: autoDiscountAmt,
        paymentMethod,
        idempotencyKey: attemptKeyRef.current,
      });
      if (order) {
        if (activeOneTimeVoucher?.voucher?.code) {
          try {
            await redeemOneTimeVoucher(activeOneTimeVoucher.voucher.code, order.id);
          } catch {
            // Non-fatal in restricted private browsing
          }
        }
        attemptKeyRef.current = null;
        setPlacedOrder(order);
      }
    } catch (err) {
      setCheckoutError(err?.message || 'Unable to reserve stock for this order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BackdropOverlay
      onClose={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
    >
      <SlideDrawer className="flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl dark:bg-[#0B0D12] dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-white/[0.08] dark:bg-[#13161F]">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold italic tracking-tight text-slate-900 dark:text-white">
              {placedOrder ? '✦ Order Confirmed!' : 'Your Cart ✦'}
            </h2>
            {!placedOrder && cart.restaurantName ? (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                From {cart.restaurantName}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-1">
            {!placedOrder && cart.items.length > 0 ? (
              <button
                type="button"
                onClick={onClearCart}
                aria-label="Clear cart"
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Order confirmation celebration state */}
        {placedOrder ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 16 }}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-1 dark:ring-emerald-500/30"
            >
              <CheckCircle2 className="h-11 w-11" />
            </motion.span>
            <h3 className="mt-5 text-2xl font-black text-slate-900 dark:text-white">
              Congratulations!
            </h3>
            <p className="mt-2 max-w-xs text-sm text-slate-600 dark:text-slate-300">
              Your live order <span className="font-bold text-brand dark:text-rose-400">{placedOrder.id}</span>{' '}
              is now streaming to <strong>Chef Studio</strong> &amp; the{' '}
              <strong>FleetPulse Rider Dashboard</strong>.
            </p>
            <div className="mt-5 w-full rounded-2xl border border-slate-200 bg-white p-4 text-left text-xs dark:border-white/[0.08] dark:bg-[#13161F]">
              <p className="font-bold text-slate-900 dark:text-white">{placedOrder.restaurantName}</p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">{placedOrder.orderSummary}</p>
              <div className="mt-3 flex justify-between border-t border-slate-100 pt-2 font-bold dark:border-white/[0.08]">
                <span className="dark:text-slate-300">ETA</span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  ~{placedOrder.estimatedMins} mins
                </span>
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>Payment ({String(placedOrder.paymentMethod || 'upi').toUpperCase()})</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  {placedOrder.paymentMethod === 'cod'
                    ? 'Due on Delivery'
                    : `Sandbox OK · ${placedOrder.idempotencyKey?.slice(-6).toUpperCase() || 'VERIFIED'}`}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 min-h-[48px] w-full rounded-2xl bg-brand text-sm font-extrabold text-white shadow-lg shadow-brand/25 hover:bg-brand-hover"
            >
              Track Order Live →
            </button>
          </div>
        ) : cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white text-slate-400 shadow-sm dark:border dark:border-white/[0.08] dark:bg-[#13161F]">
              <ShoppingBag className="h-8 w-8" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Your cart is empty
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add dishes from any restaurant to place a real-time order linked
              directly to Chef Studio &amp; Rider Portal.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 min-h-[44px] rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover"
            >
              Browse Restaurants
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitOrder}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* Kitchen closed guard banner */}
              {!kitchenOpen ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Kitchen is closed for tonight. Reopen the switch inside{' '}
                    <strong>Chef Studio</strong> to place live orders.
                  </span>
                </div>
              ) : null}

              {auto86CartItems.length > 0 ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>
                    Unavailable right now: {auto86CartItems.map((i) => i.name).join(', ')}. Remove or adjust before checkout.
                  </span>
                </div>
              ) : null}

              {checkoutError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>
                    {checkoutError} Please reduce quantity or remove the item to continue.
                  </span>
                </div>
              ) : null}

              {/* Free-Delivery Progress Bar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-white/[0.08] dark:bg-[#13161F]">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-100">
                    <Bike className="h-4 w-4 text-brand" aria-hidden="true" />
                    {amountForFreeDelivery === 0 ? (
                      <span className="text-emerald-700 dark:text-emerald-400">Free delivery unlocked!</span>
                    ) : (
                      <span>
                        Add <strong>{formatCurrency(amountForFreeDelivery)}</strong> more for free delivery
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                    {freeDeliveryPct}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${freeDeliveryPct}%` }}
                    transition={{ duration: 0.35 }}
                    className={`h-full rounded-full ${
                      amountForFreeDelivery === 0 ? 'bg-emerald-500' : 'bg-brand'
                    }`}
                  />
                </div>
              </div>

              {/* Items */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#13161F]">
                <ul className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {cart.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {item.name}
                        </p>
                        <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                          {formatCurrency(item.price)} each
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <div className="inline-flex h-8 items-center rounded-lg border border-brand/30 bg-brand-soft text-brand dark:border-brand/40 dark:bg-brand/15 dark:text-rose-300">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, -1)}
                            aria-label={`Decrease ${item.name}`}
                            className="flex h-8 w-7 items-center justify-center hover:bg-brand/10"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[20px] text-center tabular-nums text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, 1)}
                            aria-label={`Increase ${item.name}`}
                            className="flex h-8 w-7 items-center justify-center hover:bg-brand/10"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="min-w-[48px] text-right tabular-nums text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Coupon */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#13161F]">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Tag className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                  Apply Promo Code
                </p>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(event) => {
                      setCouponInput(event.target.value.toUpperCase());
                      setCouponError('');
                    }}
                    placeholder="SAVE100 / WELCOME30"
                    className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base font-semibold uppercase tracking-wide text-slate-900 outline-none focus:border-brand focus:bg-white dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-[#1B1F2B] sm:text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="min-h-[44px] rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 dark:bg-brand dark:hover:bg-brand-hover"
                  >
                    Apply
                  </button>
                </div>
                {activeOneTimeVoucher ? (
                  <p className="mt-2 text-xs font-semibold text-amber-600 dark:text-amber-300">
                    ★ One-time Quest code {activeOneTimeVoucher.voucher.code} applied — saved{' '}
                    {formatCurrency(activeOneTimeVoucher.discount)}!
                  </p>
                ) : totals.appliedCoupon ? (
                  <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    ✓ {totals.appliedCoupon.code} applied — saved{' '}
                    {formatCurrency(totals.discount)}!
                  </p>
                ) : couponError ? (
                  <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {couponError}
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {usableVouchers.map((v) => (
                      <button
                        key={v.code}
                        type="button"
                        onClick={() => {
                          setCouponInput(v.code);
                          setAppliedCode(v.code);
                          setCouponError('');
                        }}
                        className="rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300"
                      >
                        ★ {v.code} ({v.label})
                      </button>
                    ))}
                    {Object.keys(PROMO_COUPONS).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setCouponInput(code);
                          setCouponError('');
                        }}
                        className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-1 dark:ring-sky-500/25 dark:hover:bg-sky-500/25"
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment method + delivery details */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#13161F]">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Payment Method
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map(({ id, label, Icon }) => {
                    const selected = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors ${
                          selected
                            ? 'border-brand bg-brand-soft text-brand dark:border-brand/50 dark:bg-brand/15 dark:text-rose-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-[#1B1F2B] dark:text-slate-300 dark:hover:bg-[#232838]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                {paymentMethod === 'upi' ? (
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="UPI ID (e.g. name@oksbi) · Sandbox mode"
                      className="min-h-[40px] w-full rounded-xl border border-emerald-300/60 bg-emerald-50/40 px-3 text-base text-slate-900 outline-none focus:border-emerald-500 dark:border-emerald-500/30 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 sm:text-xs"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Sandbox checkout — no real money charged. Instant receipt generated.
                    </p>
                  </div>
                ) : paymentMethod === 'card' ? (
                  <div className="space-y-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="Card last 4 digits (demo) e.g. 4242"
                      className="min-h-[40px] w-full rounded-xl border border-sky-300/60 bg-sky-50/40 px-3 text-base text-slate-900 outline-none focus:border-sky-500 dark:border-sky-500/30 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 sm:text-xs"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Test gateway — never enter a real card number.
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border border-amber-300/50 bg-amber-50/60 px-3 py-2 text-[11px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                    Pay cash at the doorstep. Automatically guarded by the Rider&apos;s COD Float Limit &amp; Change Calculator.
                  </p>
                )}

                <input
                  type="text"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Your name (optional)"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-900 outline-none focus:border-brand focus:bg-white dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-[#1B1F2B] sm:text-sm"
                />
                <input
                  type="text"
                  value={dropoffAddress}
                  onChange={(event) => setDropoffAddress(event.target.value)}
                  placeholder="Drop-off address"
                  required
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-900 outline-none focus:border-brand focus:bg-white dark:border-white/10 dark:bg-[#1B1F2B] dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-[#1B1F2B] sm:text-sm"
                />
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Tip your delivery partner
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {TIP_OPTIONS.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setTip(amount)}
                        className={`min-h-[36px] rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                          tip === amount
                            ? 'border-brand bg-brand-soft text-brand dark:border-brand/50 dark:bg-brand/15 dark:text-rose-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-[#1B1F2B] dark:text-slate-300 dark:hover:bg-[#232838]'
                        }`}
                      >
                        {amount === 0 ? 'None' : `₹${amount}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bill */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-white/[0.08] dark:bg-[#13161F]">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Main order (food items)</span>
                  <span className="tabular-nums font-semibold">
                    {formatCurrency(totals.subtotal)}
                  </span>
                </div>
                {totals.discount > 0 ? (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span className="truncate pr-2">
                      {activeOneTimeVoucher
                        ? `One-Time Quest (${activeOneTimeVoucher.voucher.code})`
                        : totals.appliedCoupon
                          ? `Promo (${totals.appliedCoupon.code}) · food only`
                          : `Auto ${dynamicOffer?.bestOffer?.title ?? 'Offer'} (${dynamicOffer?.bestOffer?.code ?? ''})`}
                    </span>
                    <span className="shrink-0 tabular-nums font-bold">
                      -{formatCurrency(totals.discount)}
                    </span>
                  </div>
                ) : null}
                {totals.discount > 0 ? (
                  <p className="rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                    Applied on main food items only — excludes delivery fee, GST &amp; rider tip.
                  </p>
                ) : null}
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Delivery fee</span>
                  <span className="tabular-nums font-semibold">
                    {totals.deliveryFee === 0 ? 'FREE' : formatCurrency(totals.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>GST &amp; charges (5%)</span>
                  <span className="tabular-nums font-semibold">
                    {formatCurrency(totals.taxes)}
                  </span>
                </div>
                {totals.tip > 0 ? (
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Partner tip</span>
                    <span className="tabular-nums font-semibold">
                      {formatCurrency(totals.tip)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-extrabold text-slate-900 dark:border-white/[0.08] dark:text-white">
                  <span>To Pay</span>
                  <span className="tabular-nums">
                    {formatCurrency(totals.grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="safe-bottom-lg border-t border-slate-200 bg-white p-4 dark:border-white/[0.08] dark:bg-[#13161F]">
              <button
                type="submit"
                disabled={!kitchenOpen || isSubmitting}
                className="flex min-h-[50px] w-full items-center justify-between rounded-2xl bg-brand px-5 text-sm font-bold text-white shadow-lg shadow-brand/25 transition-colors hover:bg-brand-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55"
              >
                <span className="tabular-nums">{formatCurrency(totals.grandTotal)}</span>
                <span>{isSubmitting ? 'Reserving Stock…' : 'Pay & Place Live Order →'}</span>
              </button>
            </div>
          </form>
        )}
      </SlideDrawer>
    </BackdropOverlay>
  );
};
