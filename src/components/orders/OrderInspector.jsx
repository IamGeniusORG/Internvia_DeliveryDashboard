import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Banknote,
  Bike,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  Fuel,
  Navigation,
  Package,
  Pencil,
  Phone,
  Square,
  Timer,
  X,
} from 'lucide-react';
import {
  canEditOrderContact,
  computeOrderEtaMins,
  getAllowedMoves,
  getPaymentLabel,
  getRiderById,
  getRiderLoadList,
  isCashPayment,
  ORDER_STAGES,
  STAGE_LABELS,
} from '@/shared/orderWorkflow';
import { checkCodLimit } from '@/domain/cod';
import {
  aggregateOrderIngredientNeeds,
  getAvailableQty,
} from '@/domain/inventory';
import { getOrderPayout } from '@/utils/calculations';
import { getOrderThumbnail } from '@/utils/orderMedia';
import { formatCurrency, formatTime } from '@/utils/formatters';
import { getOrderCoordinates } from '@/utils/geo';
import { buildGoogleMapsUrl } from '@/utils/routing';
import { useConfirmTap } from '@/hooks/useConfirmTap';
import { RouteMap } from '@/components/orders/RouteMap';
import { FullScreenMapModal } from '@/components/orders/FullScreenMapModal';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { RiderPicker } from '@/components/orders/RiderPicker';
import { CodChangeCalculator } from '@/components/orders/CodChangeCalculator';

const PIPELINE_STEPS = [
  { id: ORDER_STAGES.PLACED, label: 'Placed' },
  { id: ORDER_STAGES.CONFIRMED, label: 'Confirmed' },
  { id: ORDER_STAGES.PACKED, label: 'Packed' },
  { id: ORDER_STAGES.ASSIGNED, label: 'Assigned' },
  { id: ORDER_STAGES.PICKED_UP, label: 'Picked Up' },
  { id: ORDER_STAGES.DELIVERED, label: 'Delivered' },
];

export const OrderInspector = ({
  order,
  allOrders = [],
  profitInfo = null,
  waitRisk = null,
  ingredientsMap = null,
  recipesList = [],
  cashHeld = 0,
  dailyDepositCap = 2000,
  activeRole = 'delivery',
  activeRiderId = 'rider-tanmay',
  isOnline,
  onMarkArrived,
  onOpenInventory,
  onExecuteMove,
  onUpdateContact,
  onClose,
}) => {
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [sharedGps, setSharedGps] = useState(null);
  const [riderPickerOpen, setRiderPickerOpen] = useState(false);
  const [packedChecks, setPackedChecks] = useState({});
  const [editingContact, setEditingContact] = useState(false);
  const [draftAddress, setDraftAddress] = useState('');
  const [draftPhone, setDraftPhone] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [waitNowMs, setWaitNowMs] = useState(() => Date.now());

  const cancelConfirm = useConfirmTap(() => {
    if (order) onExecuteMove(order.id, ORDER_STAGES.CANCELLED);
  }, 3000);

  const arrivedAt = order?.arrivedAtRestaurantAt;
  const stageForTimer = order?.stage;
  useEffect(() => {
    if (!arrivedAt || stageForTimer !== ORDER_STAGES.ASSIGNED) return undefined;
    const id = window.setInterval(() => setWaitNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [arrivedAt, stageForTimer]);

  const orderId = order?.id;
  const { reset: resetCancelConfirm } = cancelConfirm;
  useEffect(() => {
    resetCancelConfirm();
    setEditingContact(false);
    setPackedChecks({});
  }, [orderId, resetCancelConfirm]);

  const coords = useMemo(
    () => (order ? getOrderCoordinates(order) : null),
    [order]
  );

  const ridersSorted = useMemo(() => getRiderLoadList(allOrders), [allOrders]);

  const ingredientChecks = useMemo(() => {
    if (!order || !ingredientsMap || !Array.isArray(recipesList) || recipesList.length === 0) {
      return [];
    }
    const items = (order.lineItems ?? []).map((li) => ({
      dishId: li.dishId ?? li.id,
      quantity: li.quantity ?? 1,
    }));
    const needs = aggregateOrderIngredientNeeds(items, recipesList);
    const list = [];
    for (const [ingredientId, needed] of needs.entries()) {
      const ing =
        ingredientsMap instanceof Map
          ? ingredientsMap.get(ingredientId)
          : ingredientsMap?.[ingredientId];
      if (!ing) continue;
      const available = getAvailableQty(ing);
      const reserved = Math.max(0, Number(ing.reservedQty || 0));
      const threshold = Math.max(0, Number(ing.reorderThreshold || 0));
      const status =
        available <= 0 ? 'out' : available <= threshold ? 'low' : 'ok';
      list.push({
        id: ing.id,
        name: ing.name,
        unit: ing.unit,
        needed,
        available,
        reserved,
        status,
      });
    }
    return list;
  }, [order, ingredientsMap, recipesList]);

  if (!order) return null;

  const stage = order.stage ?? ORDER_STAGES.PLACED;
  const isDelivered = stage === ORDER_STAGES.DELIVERED;
  const isCancelled = stage === ORDER_STAGES.CANCELLED;
  const isCod = isCashPayment(order);
  const cashDue = isCod && order.paymentStatus !== 'paid' && !isCancelled;
  const codAmount = order.customerPaid ?? getOrderPayout(order);
  const codCheck = cashDue ? checkCodLimit(cashHeld, codAmount, dailyDepositCap) : null;
  const waitElapsedSecs = arrivedAt
    ? Math.max(0, Math.floor((waitNowMs - new Date(arrivedAt).getTime()) / 1000))
    : 0;
  const waitMinsDisplay = Math.floor(waitElapsedSecs / 60);
  const waitSecsDisplay = waitElapsedSecs % 60;
  const canShowArrivalMeter =
    (activeRole === 'delivery' || activeRole === 'admin') &&
    stage === ORDER_STAGES.ASSIGNED &&
    (!order.assignedRiderId || activeRole === 'admin' || order.assignedRiderId === activeRiderId);
  const totalPayout = getOrderPayout(order);
  const thumb = getOrderThumbnail(order.restaurantName);
  const pipelineIdx = PIPELINE_STEPS.findIndex((step) => step.id === stage);
  const assignedRider = getRiderById(order.assignedRiderId);
  const etaMins = computeOrderEtaMins(order);
  const lineItems = Array.isArray(order.lineItems) ? order.lineItems : [];
  const packedCount = lineItems.filter((item) => packedChecks[item.id]).length;
  const showChecklist =
    (activeRole === 'packer' || activeRole === 'admin') &&
    (stage === ORDER_STAGES.CONFIRMED || stage === ORDER_STAGES.PACKED);
  const canEditContact = canEditOrderContact(order, activeRole);

  const allowedMoves = getAllowedMoves(order, activeRole, activeRiderId, isOnline);
  const primaryMoves = allowedMoves.filter((m) => !m.danger);
  const cancelMove = allowedMoves.find((m) => m.danger);

  const telHref = order.contactPhone
    ? `tel:${order.contactPhone.replace(/[^\d+]/g, '')}`
    : null;
  const mapsUrl = coords
    ? buildGoogleMapsUrl(coords.pickup, coords.dropoff)
    : null;

  const openContactEditor = () => {
    setDraftAddress(order.dropoffAddress || '');
    setDraftPhone(order.contactPhone || '');
    setDraftNote(order.deliveryNote || '');
    setEditingContact(true);
  };

  const handleSaveContact = (event) => {
    event.preventDefault();
    const ok = onUpdateContact?.(order.id, {
      dropoffAddress: draftAddress,
      contactPhone: draftPhone,
      deliveryNote: draftNote,
    });
    if (ok) setEditingContact(false);
  };

  const handleMoveClick = (move) => {
    if (move.requiresRider) {
      setRiderPickerOpen(true);
      return;
    }
    onExecuteMove(order.id, move.to);
  };

  return (
    <div className="overflow-hidden rounded-[16px] border border-fp-hairline bg-fp-card">
      {/* Edge-to-edge animated dark route map (with offline SVG fallback) */}
      <div className="relative">
        <RouteMap
          order={order}
          onExpand={(gps) => {
            setSharedGps(gps);
            setFullMapOpen(true);
          }}
        />
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trip inspector"
            className="absolute right-3 top-12 flex h-11 w-11 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface/90 text-fp-text backdrop-blur-md active:scale-[0.95]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Restaurant header + Trip Payout */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img
              src={thumb}
              alt={order.restaurantName}
              onError={(event) => {
                event.currentTarget.src = '/images/dish-biryani.jpg';
              }}
              className="h-12 w-12 shrink-0 rounded-[12px] object-cover ring-1 ring-fp-hairline"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate text-[16px] font-bold text-fp-text">
                  {order.restaurantName}
                </h2>
                <span className="rounded-full border border-fp-hairline bg-fp-high px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-fp-amber">
                  {STAGE_LABELS[stage] ?? order.status}
                </span>
              </div>
              <p className="truncate text-[12px] text-fp-muted">
                <span className="tabular-nums">#{order.id}</span> · {order.customerName}
                {etaMins > 0 ? ` · ~${etaMins}m ETA` : ''}
              </p>
            </div>
          </div>

          <div className="shrink-0 pl-1 text-right">
            <p className="text-[10px] font-medium text-fp-muted">Trip Payout</p>
            <p className="tabular-nums text-[20px] font-bold leading-tight text-fp-text">
              {formatCurrency(totalPayout)}
            </p>
          </div>
        </div>

        {/* 6-Stage Ember Workflow Pipeline */}
        <div className="grid grid-cols-6 gap-1">
          {PIPELINE_STEPS.map((step, index) => {
            const done = !isCancelled && index <= pipelineIdx;
            const current = !isCancelled && index === pipelineIdx;
            return (
              <div key={step.id} className="min-w-0">
                <div
                  className={`h-1.5 w-full rounded-full transition-colors duration-250 ${
                    isCancelled
                      ? 'bg-fp-crimson/35'
                      : done
                        ? 'bg-fp-emerald'
                        : 'bg-fp-high'
                  }`}
                />
                <p
                  className={`mt-1 truncate text-center text-[9px] font-semibold sm:text-[10px] ${
                    current
                      ? 'text-fp-emerald'
                      : done
                        ? 'text-fp-text'
                        : 'text-fp-muted'
                  }`}
                >
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Contact & Maps action row — visible on BOTH mobile & desktop (>= 44px touch targets) */}
        <div className="flex flex-wrap items-center gap-2">
          {telHref ? (
            <a
              href={telHref}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[12px] border border-fp-hairline bg-fp-high px-3 text-[12px] font-semibold text-fp-text transition-colors hover:border-fp-emerald/45 hover:text-fp-emerald"
            >
              <Phone className="h-4 w-4 shrink-0 text-fp-emerald" aria-hidden="true" />
              <span className="truncate">Call {order.customerName.split(' ')[0]}</span>
            </a>
          ) : null}
          {mapsUrl ? (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-fp-hairline bg-fp-high px-3 text-[12px] font-semibold text-fp-text transition-colors hover:border-fp-crimson/45 hover:text-fp-crimson dark:hover:text-white"
            >
              <Navigation className="h-4 w-4 shrink-0 text-fp-crimson" aria-hidden="true" />
              <span className="truncate">Open in Maps</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-65" aria-hidden="true" />
            </a>
          ) : null}
          {canEditContact && !editingContact ? (
            <button
              type="button"
              onClick={openContactEditor}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-fp-amber/35 bg-fp-amber-tint px-3 text-[12px] font-semibold text-fp-on-amber hover:bg-fp-amber/25"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Contact</span>
            </button>
          ) : null}
        </div>

        {/* Inline Call Center Contact Editor */}
        {editingContact ? (
          <form
            onSubmit={handleSaveContact}
            className="space-y-2.5 rounded-[12px] border border-fp-amber/35 bg-fp-surface p-3.5"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-fp-amber">
              Call Center · Edit Address / Phone
            </p>
            <input
              type="text"
              value={draftAddress}
              onChange={(event) => setDraftAddress(event.target.value)}
              placeholder="Drop-off street address"
              className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-card px-3 text-base text-fp-text outline-none focus:border-fp-amber sm:text-xs"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="tel"
                inputMode="tel"
                value={draftPhone}
                onChange={(event) => setDraftPhone(event.target.value)}
                placeholder="Customer phone"
                className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-card px-3 text-base text-fp-text outline-none focus:border-fp-amber sm:text-xs"
              />
              <input
                type="text"
                value={draftNote}
                onChange={(event) => setDraftNote(event.target.value)}
                placeholder="Delivery note (buzzer/gate)"
                className="min-h-[44px] w-full rounded-xl border border-fp-hairline bg-fp-card px-3 text-base text-fp-text outline-none focus:border-fp-amber sm:text-xs"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingContact(false)}
                className="min-h-[42px] rounded-xl border border-fp-hairline px-3.5 text-xs font-semibold text-fp-muted hover:text-fp-text"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-fp-amber px-4 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Save Update
              </button>
            </div>
          </form>
        ) : null}

        {/* True Profit & Wait Risk Decision Breakdown */}
        {profitInfo && !isDelivered && !isCancelled ? (
          <div className="rounded-[12px] border border-fp-hairline bg-fp-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Fuel className="h-4 w-4 text-fp-crimson" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-fp-muted">
                  True Profit Engine
                </span>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  profitInfo.verdict === 'accept'
                    ? 'border-fp-emerald/40 bg-fp-emerald-tint text-fp-on-emerald'
                    : profitInfo.verdict === 'skip'
                      ? 'border-fp-crimson/40 bg-fp-crimson-tint text-fp-on-crimson-tint'
                      : 'border-fp-amber/40 bg-fp-amber-tint text-fp-on-amber'
                }`}
              >
                {profitInfo.verdict} · ₹{profitInfo.hourlyRate}/hr
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-fp-card p-2">
                <p className="text-[9px] font-medium text-fp-muted">Gross</p>
                <p className="tabular-nums text-[13px] font-bold text-fp-text">
                  {formatCurrency(profitInfo.grossPayout)}
                </p>
              </div>
              <div className="rounded-lg bg-fp-card p-2">
                <p className="text-[9px] font-medium text-fp-muted">Fuel</p>
                <p className="tabular-nums text-[13px] font-bold text-fp-crimson">
                  -{formatCurrency(Math.round(profitInfo.fuelCost))}
                </p>
              </div>
              <div className="rounded-lg bg-fp-card p-2">
                <p className="text-[9px] font-medium text-fp-muted">Wear</p>
                <p className="tabular-nums text-[13px] font-bold text-fp-amber">
                  -{formatCurrency(Math.round(profitInfo.wearCost))}
                </p>
              </div>
              <div className="rounded-lg border border-fp-emerald/30 bg-fp-emerald-tint/60 p-2">
                <p className="text-[9px] font-semibold text-fp-on-emerald">Net</p>
                <p className="tabular-nums text-[13px] font-extrabold text-fp-on-emerald">
                  {formatCurrency(Math.round(profitInfo.netProfit))}
                </p>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-fp-muted">
              <span>{profitInfo.reason}</span>
              <span className="tabular-nums">
                {profitInfo.pickupKm} + {profitInfo.dropKm}
                {profitInfo.returnDeadKm > 0 ? ` + ${profitInfo.returnDeadKm} ret` : ''} ={' '}
                <strong className="text-fp-text">{profitInfo.totalKm} km</strong>
              </span>
            </div>
          </div>
        ) : null}

        {/* Unpaid Kitchen-Wait Meter & Delay Risk Index */}
        {waitRisk && !isDelivered && !isCancelled ? (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-[12px] ${
              canShowArrivalMeter && arrivedAt && waitMinsDisplay >= 10
                ? 'border-fp-crimson/45 bg-fp-crimson-tint text-fp-on-crimson-tint'
                : waitRisk.level === 'jammed'
                  ? 'border-fp-crimson/35 bg-fp-crimson-tint/70 text-fp-on-crimson-tint'
                  : waitRisk.level === 'busy'
                    ? 'border-fp-amber/35 bg-fp-amber-tint/70 text-fp-on-amber'
                    : 'border-fp-hairline bg-fp-surface text-fp-muted'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              {canShowArrivalMeter && arrivedAt ? (
                <Timer className="h-4 w-4 shrink-0 animate-pulse" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="truncate font-bold">
                  {canShowArrivalMeter && arrivedAt
                    ? `Waiting: ${waitMinsDisplay}:${String(waitSecsDisplay).padStart(2, '0')}${waitMinsDisplay >= 10 ? ' · Unpaid Wait Alert!' : ''}`
                    : waitRisk.label}
                </p>
                <p className="truncate text-[10px] opacity-85">{waitRisk.reason}</p>
              </div>
            </div>
            {canShowArrivalMeter && !arrivedAt && onMarkArrived ? (
              <button
                type="button"
                onClick={() => onMarkArrived(order.id)}
                className="min-h-[44px] shrink-0 rounded-lg border border-fp-amber/50 bg-fp-card px-3.5 text-[12px] font-bold text-fp-text hover:bg-fp-amber-tint hover:text-fp-on-amber active:scale-[0.97]"
              >
                Arrived at Pickup
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Live Dexie Kitchen Stock Check (links Rider straight to real Inventory Ledger) */}
        {ingredientChecks.length > 0 && !isDelivered && !isCancelled ? (
          <div className="rounded-[12px] border border-fp-hairline bg-fp-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-fp-amber" aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-fp-muted">
                  Live Kitchen Stock Check
                </span>
              </div>
              {onOpenInventory ? (
                <button
                  type="button"
                  onClick={onOpenInventory}
                  className="text-[11px] font-bold text-fp-amber hover:underline"
                >
                  Open Inventory →
                </button>
              ) : null}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {ingredientChecks.map((ing) => (
                <span
                  key={ing.id}
                  title={`Order needs ${ing.needed} ${ing.unit} · ${ing.reserved} ${ing.unit} currently reserved`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 tabular-nums text-[10px] font-bold ${
                    ing.status === 'out'
                      ? 'border-fp-crimson/45 bg-fp-crimson-tint text-fp-on-crimson-tint'
                      : ing.status === 'low'
                        ? 'border-fp-amber/45 bg-fp-amber-tint text-fp-on-amber'
                        : 'border-fp-emerald/30 bg-fp-emerald-tint/60 text-fp-on-emerald'
                  }`}
                >
                  <span>{ing.name}</span>
                  <span className="opacity-85">
                    {ing.available} {ing.unit}
                  </span>
                  {ing.reserved > 0 ? (
                    <span className="opacity-70">({ing.reserved} held)</span>
                  ) : null}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {/* COD Cash Collection Banner + Float Warning */}
        <div
          className={`flex items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2.5 text-[12px] font-semibold ${
            isCancelled
              ? 'border-fp-crimson/35 bg-fp-crimson-tint text-fp-on-crimson-tint'
              : codCheck?.exceedsCap
                ? 'border-fp-crimson/45 bg-fp-crimson-tint text-fp-on-crimson-tint'
                : cashDue
                  ? 'border-fp-amber/40 bg-fp-amber-tint text-fp-on-amber'
                  : 'border-fp-emerald/30 bg-fp-emerald-tint/70 text-fp-on-emerald'
          }`}
        >
          <span className="inline-flex min-w-0 items-center gap-2">
            <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isCancelled
                ? 'Order cancelled — no collection due'
                : codCheck?.exceedsCap
                  ? `${codCheck.warning} — deposit cash soon`
                  : cashDue
                    ? `Collect ${formatCurrency(codAmount)} in cash on delivery`
                    : isCod
                      ? `Cash collected · ${formatCurrency(codAmount)} paid`
                      : `Paid online via ${getPaymentLabel(order)}`}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            {isCancelled ? 'Cancelled' : cashDue ? 'COD Due' : 'Paid'}
          </span>
        </div>

        {/* Doorstep COD Quick Bill Change Calculator (key resets input on order switch) */}
        {cashDue ? <CodChangeCalculator key={order.id} codAmount={codAmount} /> : null}

        {/* Assigned Rider Card */}
        {assignedRider ? (
          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-fp-hairline bg-fp-surface px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fp-emerald-tint text-[11px] font-bold text-fp-on-emerald">
                {assignedRider.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-bold text-fp-text">
                  {assignedRider.name}
                  {assignedRider.isCurrentUser ? ' (You)' : ''}
                </p>
                <p className="truncate text-[11px] text-fp-muted">
                  Assigned Rider · {assignedRider.vehicle}
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-fp-emerald-tint px-2.5 py-1 text-[10px] font-bold text-fp-on-emerald">
              <Bike className="h-3 w-3" aria-hidden="true" />
              On Trip
            </span>
          </div>
        ) : null}

        {/* Two-column details: Pickup/Drop-off + Items / Packer Checklist */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="space-y-3 sm:col-span-6">
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-fp-emerald"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-fp-muted">Pickup</p>
                <p className="text-[13px] font-medium text-fp-text">
                  {order.pickupAddress}
                </p>
              </div>
            </div>
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-fp-crimson"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-fp-muted">Drop-off</p>
                <p className="text-[13px] font-medium text-fp-text">
                  {order.dropoffAddress}
                </p>
                {order.deliveryNote ? (
                  <p className="mt-1 text-[11px] italic text-fp-amber">
                    Note: {order.deliveryNote}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-[12px] border border-fp-hairline bg-fp-surface p-3 sm:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-fp-muted">
                Order Items ({order.itemsCount})
              </p>
              {showChecklist ? (
                <span className="tabular-nums text-[10px] font-bold text-fp-emerald">
                  {packedCount}/{lineItems.length} packed
                </span>
              ) : null}
            </div>
            {showChecklist ? (
              <ul className="mt-2 space-y-1.5">
                {lineItems.map((item) => {
                  const checked = Boolean(packedChecks[item.id]);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() =>
                          setPackedChecks((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[12px] transition-colors hover:bg-fp-card-high"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-fp-emerald" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-fp-muted" />
                        )}
                        <span
                          className={`truncate ${
                            checked ? 'text-fp-muted line-through' : 'text-fp-text'
                          }`}
                        >
                          {item.quantity}× {item.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1.5 text-[12px] leading-relaxed text-fp-text">
                {order.orderSummary ||
                  lineItems.map((li) => `${li.quantity}× ${li.name}`).join(', ') ||
                  `${order.itemsCount}× Signature kitchen combo`}
              </p>
            )}
            <p className="mt-2 tabular-nums text-[11px] text-fp-muted">
              Base {formatCurrency(order.baseFare)} · Tip {formatCurrency(order.tip)}
            </p>
          </div>
        </div>

        {/* Role-Accurate Action Buttons (powered directly by getAllowedMoves) */}
        {isDelivered ? (
          <div className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-fp-emerald/30 bg-fp-emerald-tint px-4 text-[13px] font-semibold text-fp-on-emerald">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Completed at {formatTime(order.deliveredAt)}
            </span>
            {order.rating ? (
              <span className="tabular-nums font-bold text-fp-amber">
                ★ {order.rating.toFixed(1)}
              </span>
            ) : null}
          </div>
        ) : isCancelled ? (
          <div className="flex min-h-[48px] items-center justify-center rounded-[12px] border border-fp-crimson/35 bg-fp-crimson-tint px-4 text-[13px] font-semibold text-fp-on-crimson-tint">
            Cancelled at {formatTime(order.deliveredAt)}
          </div>
        ) : allowedMoves.length === 0 ? (
          <div className="rounded-[12px] border border-fp-hairline bg-fp-surface px-4 py-3 text-center text-[12px] font-medium text-fp-muted">
            Waiting on another team role to advance{' '}
            <span className="font-bold text-fp-text">
              ({STAGE_LABELS[stage] ?? stage})
            </span>
            . Switch roles above to continue this order!
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            {cancelMove ? (
              <button
                type="button"
                onClick={cancelConfirm.trigger}
                className={`inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-[12px] border px-4 text-[13px] font-semibold transition-all duration-150 ${
                  cancelConfirm.armed
                    ? 'border-fp-amber bg-fp-amber-tint text-fp-on-amber shadow-sm'
                    : 'border-fp-hairline bg-fp-high text-fp-text hover:border-fp-crimson/40 hover:bg-fp-crimson-tint hover:text-fp-on-crimson-tint'
                }`}
              >
                {cancelConfirm.armed ? (
                  <>
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>Tap to Cancel</span>
                  </>
                ) : (
                  <span>Cancel</span>
                )}
              </button>
            ) : null}
            {primaryMoves.map((move) => (
              <button
                key={`${move.from}-${move.to}-${move.label}`}
                type="button"
                disabled={move.disabled}
                onClick={() => handleMoveClick(move)}
                className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[12px] px-5 text-[14px] font-semibold transition-all duration-150 ${
                  move.disabled
                    ? 'cursor-not-allowed border border-fp-hairline bg-fp-high text-fp-muted'
                    : 'bg-fp-crimson text-white hover:bg-brand-hover active:scale-[0.99]'
                }`}
              >
                {move.requiresRider ? (
                  <Bike className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{move.disabled ? 'Go Online to Start' : move.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Audit Timeline */}
        <OrderTimeline timeline={order.timeline} />
      </div>

      <AnimatePresence>
        {fullMapOpen ? (
          <FullScreenMapModal
            order={order}
            initialGpsCoords={sharedGps}
            isOnline={isOnline}
            onAdvance={() => {
              const first = primaryMoves[0];
              if (first && !first.requiresRider) {
                onExecuteMove(order.id, first.to);
              }
            }}
            onClose={() => setFullMapOpen(false)}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {riderPickerOpen ? (
          <RiderPicker
            order={order}
            riders={ridersSorted}
            onSelectRider={(riderId) => {
              setRiderPickerOpen(false);
              onExecuteMove(order.id, ORDER_STAGES.ASSIGNED, { riderId });
            }}
            onClose={() => setRiderPickerOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
};
