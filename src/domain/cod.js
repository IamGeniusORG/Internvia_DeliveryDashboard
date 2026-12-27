/**
 * Pure COD Cash-Float Guard & Change Calculator helpers.
 */

export const COD_TENDER_CHIPS = Object.freeze([
  { id: 'exact', label: 'Exact', amount: null },
  { id: '200', label: '₹200', amount: 200 },
  { id: '500', label: '₹500', amount: 500 },
  { id: '1000', label: '₹1,000', amount: 1000 },
  { id: '2000', label: '₹2,000', amount: 2000 },
]);

export const checkCodLimit = (cashHeld = 0, orderCodAmount = 0, dailyCap = 2000) => {
  const held = Math.max(0, Number(cashHeld) || 0);
  const incoming = Math.max(0, Number(orderCodAmount) || 0);
  const cap = Math.max(100, Number(dailyCap) || 2000);
  const projected = held + incoming;
  const remainingBefore = Math.max(0, cap - held);
  const pctUsed = Math.min(100, Math.round((held / cap) * 100));
  const projectedPct = Math.round((projected / cap) * 100);
  const exceedsCap = incoming > 0 && projected > cap;
  const nearCap = !exceedsCap && held >= cap * 0.75;

  return {
    cashHeld: held,
    orderCodAmount: incoming,
    dailyCap: cap,
    projected,
    remainingBefore,
    pctUsed,
    projectedPct,
    exceedsCap,
    nearCap,
    warning: exceedsCap
      ? `Exceeds ₹${cap.toLocaleString('en-IN')} float cap by ₹${(projected - cap).toLocaleString('en-IN')}`
      : nearCap
        ? `Float nearing limit (${pctUsed}% used)`
        : null,
  };
};

export const calculateChange = (billTendered = 0, codAmount = 0) => {
  const tendered = Math.max(0, Number(billTendered) || 0);
  const due = Math.max(0, Number(codAmount) || 0);
  const change = tendered - due;
  return {
    tendered,
    due,
    change: change >= 0 ? Math.round(change) : 0,
    shortfall: change < 0 ? Math.round(Math.abs(change)) : 0,
    isExact: tendered === due,
    isShort: tendered < due,
  };
};
