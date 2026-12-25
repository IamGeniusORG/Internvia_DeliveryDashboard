import { useState } from 'react';
import { motion } from 'framer-motion';
import {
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
  onUpdateQty,
  onClearCart,
  onPlaceOrder,
  onClose,
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [tip, setTip] = useState(20);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [dropoffAddress, setDropoffAddress] = useState(
    `Block B, ${selectedZone.name}`
  );
  const [placedOrder, setPlacedOrder] = useState(null);

  const totals = calculateCartTotals(cart.items, appliedCode, tip);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const coupon = PROMO_COUPONS[code];
    if (!coupon) {
      setCouponError('Invalid code. Try SAVE100, WELCOME30, or FLAT50.');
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

  const handleSubmitOrder = (event) => {
    event.preventDefault();
    const order = onPlaceOrder({
      customerName: customerName.trim() || user?.name || 'Guest Diner',
      dropoffAddress: dropoffAddress.trim() || selectedZone.name,
      couponCode: appliedCode,
      tip,
      paymentMethod,
    });
    if (order) {
      setPlacedOrder(order);
    }
  };

  return (
    <BackdropOverlay
      onClose={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
    >
      <SlideDrawer className="flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold italic tracking-tight text-slate-900">
              {placedOrder ? '✦ Order Confirmed!' : 'Your Cart ✦'}
            </h2>
            {!placedOrder && cart.restaurantName ? (
              <p className="truncate text-xs text-slate-500">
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
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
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
              className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"
            >
              <CheckCircle2 className="h-11 w-11" />
            </motion.span>
            <h3 className="mt-5 text-2xl font-black text-slate-900">
              Congratulations!
            </h3>
            <p className="mt-2 max-w-xs text-sm text-slate-600">
              Your live order <span className="font-bold text-brand">{placedOrder.id}</span>{' '}
              is now streaming to <strong>Chef Studio</strong> &amp; the{' '}
              <strong>FleetPulse Rider Dashboard</strong>.
            </p>
            <div className="mt-5 w-full rounded-2xl border border-slate-200 bg-white p-4 text-left text-xs">
              <p className="font-bold text-slate-900">{placedOrder.restaurantName}</p>
              <p className="mt-1 text-slate-500">{placedOrder.orderSummary}</p>
              <div className="mt-3 flex justify-between border-t border-slate-100 pt-2 font-bold">
                <span>ETA</span>
                <span className="text-emerald-700">
                  {placedOrder.estimatedMins} mins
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
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white text-slate-400 shadow-sm">
              <ShoppingBag className="h-8 w-8" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Your cart is empty
            </h3>
            <p className="mt-1 text-xs text-slate-500">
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
              {/* Items */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <ul className="divide-y divide-slate-100">
                  {cart.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="tabular-nums text-xs text-slate-500">
                          {formatCurrency(item.price)} each
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <div className="inline-flex h-8 items-center rounded-lg border border-brand/30 bg-brand-soft text-brand">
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
                        <span className="min-w-[48px] text-right tabular-nums text-sm font-bold text-slate-900">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Coupon */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Tag className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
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
                    className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold uppercase tracking-wide outline-none focus:border-brand focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    Apply
                  </button>
                </div>
                {totals.appliedCoupon ? (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    ✓ {totals.appliedCoupon.code} applied — saved{' '}
                    {formatCurrency(totals.discount)}!
                  </p>
                ) : couponError ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {couponError}
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.keys(PROMO_COUPONS).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setCouponInput(code);
                          setCouponError('');
                        }}
                        className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100"
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment method + delivery details */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold text-slate-800">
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
                            ? 'border-brand bg-brand-soft text-brand'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Your name (optional)"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-brand focus:bg-white"
                />
                <input
                  type="text"
                  value={dropoffAddress}
                  onChange={(event) => setDropoffAddress(event.target.value)}
                  placeholder="Drop-off address"
                  required
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-brand focus:bg-white"
                />
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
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
                            ? 'border-brand bg-brand-soft text-brand'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {amount === 0 ? 'None' : `₹${amount}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bill */}
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Item total</span>
                  <span className="tabular-nums font-semibold">
                    {formatCurrency(totals.subtotal)}
                  </span>
                </div>
                {totals.discount > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span>Promo discount ({totals.appliedCoupon?.code})</span>
                    <span className="tabular-nums font-bold">
                      -{formatCurrency(totals.discount)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery fee</span>
                  <span className="tabular-nums font-semibold">
                    {totals.deliveryFee === 0 ? 'FREE' : formatCurrency(totals.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST &amp; charges (5%)</span>
                  <span className="tabular-nums font-semibold">
                    {formatCurrency(totals.taxes)}
                  </span>
                </div>
                {totals.tip > 0 ? (
                  <div className="flex justify-between text-slate-600">
                    <span>Partner tip</span>
                    <span className="tabular-nums font-semibold">
                      {formatCurrency(totals.tip)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-extrabold text-slate-900">
                  <span>To Pay</span>
                  <span className="tabular-nums">
                    {formatCurrency(totals.grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 bg-white p-4">
              <button
                type="submit"
                className="flex min-h-[50px] w-full items-center justify-between rounded-2xl bg-brand px-5 text-sm font-bold text-white shadow-lg shadow-brand/25 transition-colors hover:bg-brand-hover"
              >
                <span className="tabular-nums">{formatCurrency(totals.grandTotal)}</span>
                <span>Pay &amp; Place Live Order →</span>
              </button>
            </div>
          </form>
        )}
      </SlideDrawer>
    </BackdropOverlay>
  );
};
