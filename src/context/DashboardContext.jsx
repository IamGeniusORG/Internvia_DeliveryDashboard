import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, savePartnerProfile, seedFleetDbIfEmpty } from '@/db/fleetDb';
import { DEFAULT_RIDER_SETTINGS } from '@/domain/profit';
import { checkCodLimit } from '@/domain/cod';
import {
  commitOrderStock,
  drainIngredientToZero,
  InsufficientStockError,
  logSpoilage,
  releaseOrderStock,
  reserveOrderStock,
  resetDemoDatabase,
  restockIngredient,
} from '@/domain/inventoryTransactions';
import { computeMaxServings } from '@/domain/inventory';
import {
  clearResolvedOutboxOps,
  enqueueOutboxOp,
  replayOutboxQueue,
  simulateOutboxConflict,
} from '@/domain/outbox';
import { scoreDemandZones } from '@/domain/heatmap';
import { aggregateSlowestKitchens } from '@/domain/waitRisk';
import { getBaselineDemandMap, getBaselineRidersMap, getZoneById } from '@/domain/zones';
import { DashboardContext } from '@/context/context';
import { createSeedState } from '@/data/mockData';
import { RESTAURANTS } from '@/data/restaurants';
import {
  buildDailyChartData,
  buildWeeklyChartData,
  calculateEarningsSummary,
  calculateIncentiveState,
  calculatePartnerMetrics,
  getOrderCounts,
  getOrderPayout,
} from '@/utils/calculations';
import { calculateCartTotals } from '@/utils/cart';
import {
  APP_MODES,
  CHEF_MENU_STORAGE_KEY,
  CHEF_PAYOUT_STORAGE_KEY,
  DELIVERY_ZONES,
  FAVORITES_STORAGE_KEY,
  LIVE_GPS_STORAGE_KEY,
  NEXT_STATUS_MAP,
  ORDER_STATUS,
  REALTIME_CHANNEL_NAME,
  STORAGE_VERSION,
} from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { findNearestZone, reverseGeocodeCoords } from '@/utils/geo';
import {
  canAdvanceOrder,
  canEditOrderContact,
  canExecuteMove,
  canSkipOrder,
  getRiderById,
  isCashPayment,
  mergeOrderDiffs,
  ORDER_STAGES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  runOptimisticAction,
  STAGE_LABELS,
} from '@/shared/orderWorkflow';
import { createRealtimeBus } from '@/utils/realtime';
import {
  clearDashboardState,
  isValidDashboardPayload,
  loadCartState,
  loadDashboardState,
  loadUserState,
  saveCartState,
  saveDashboardState,
  saveUserState,
} from '@/utils/storage';
import {
  ACTION_TYPES,
  createInitialState,
  dashboardReducer,
} from '@/context/dashboardReducer';

const TOAST_TTL_MS = 3500;
const AUTO_DISPATCH_MS = 18000;
const TRACKED_KEY = 'internvia_tracked_ids_v1';

const loadTrackedIds = () => {
  try {
    const raw = window.localStorage.getItem(TRACKED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const loadFavorites = () => {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const loadChefMenuState = () => {
  try {
    const raw = window.localStorage.getItem(CHEF_MENU_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : { customItems: [], unavailableIds: [] };
    return {
      customItems: Array.isArray(parsed?.customItems) ? parsed.customItems : [],
      unavailableIds: Array.isArray(parsed?.unavailableIds) ? parsed.unavailableIds : [],
    };
  } catch {
    return { customItems: [], unavailableIds: [] };
  }
};

const loadChefWithdrawn = () => {
  try {
    const raw = window.localStorage.getItem(CHEF_PAYOUT_STORAGE_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
};

const loadLiveLocation = () => {
  try {
    const raw = window.localStorage.getItem(LIVE_GPS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (
      parsed &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng) &&
      typeof parsed.label === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

const EMPTY_CART = {
  restaurantId: null,
  restaurantName: '',
  restaurantAddress: '',
  items: [],
};

export const DashboardProvider = ({ children }) => {
  const [state, dispatch] = useReducer(
    dashboardReducer,
    undefined,
    () => createInitialState(loadDashboardState(createSeedState()))
  );

  const [cart, setCart] = useState(loadCartState);
  const [user, setUser] = useState(loadUserState);
  const [selectedZoneId, setSelectedZoneId] = useState(DELIVERY_ZONES[0].id);
  const [storefrontPreset, setStorefrontPreset] = useState({
    storeTab: 'Delivery',
    pureVeg: false,
    offersOnly: false,
    dishFilter: '',
    searchQuery: '',
  });
  const [trackedOrderIds, setTrackedOrderIds] = useState(loadTrackedIds);
  const [autoDispatch, setAutoDispatch] = useState(false);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [chefMenuState, setChefMenuState] = useState(loadChefMenuState);
  const [chefWithdrawn, setChefWithdrawn] = useState(loadChefWithdrawn);
  const [liveLocation, setLiveLocation] = useState(loadLiveLocation);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [theme, setTheme] = useState('dark');
  const [isShareOpen, setIsShareOpen] = useState(false);

  const toggleTheme = useCallback(
    (originEvent) => {
      const nextTheme = theme === 'dark' ? 'light' : 'dark';
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

      const applyDomTheme = () => {
        const root = document.documentElement;
        root.classList.toggle('dark', nextTheme === 'dark');
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
          meta.setAttribute('content', nextTheme === 'dark' ? '#0B0D12' : '#F4F6FA');
        }
        setTheme(nextTheme);
      };

      // Use native View Transitions API for a silky circular ripple reveal from the clicked button
      if (
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function' &&
        !prefersReduced
      ) {
        let x = window.innerWidth / 2;
        let y = window.innerHeight / 2;
        if (originEvent?.currentTarget?.getBoundingClientRect) {
          const rect = originEvent.currentTarget.getBoundingClientRect();
          x = rect.left + rect.width / 2;
          y = rect.top + rect.height / 2;
        } else if (
          Number.isFinite(originEvent?.clientX) &&
          Number.isFinite(originEvent?.clientY)
        ) {
          x = originEvent.clientX;
          y = originEvent.clientY;
        }

        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        const transition = document.startViewTransition(() => {
          flushSync(() => {
            applyDomTheme();
          });
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 520,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {
            // Safe ignore if transition aborted
          });
        return;
      }

      applyDomTheme();
    },
    [theme]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0B0D12' : '#F4F6FA');
    }
  }, [theme]);

  const openShareCard = useCallback(() => setIsShareOpen(true), []);
  const closeShareCard = useCallback(() => setIsShareOpen(false), []);

  useEffect(() => {
    try {
      if (liveLocation) {
        window.localStorage.setItem(
          LIVE_GPS_STORAGE_KEY,
          JSON.stringify(liveLocation)
        );
      } else {
        window.localStorage.removeItem(LIVE_GPS_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors in restricted browsers
    }
  }, [liveLocation]);

  const timersRef = useRef(new Map());
  const busRef = useRef(null);
  const suppressBroadcastRef = useRef(false);

  const {
    isOnline,
    kitchenOpen = true,
    activeStaffRole = 'delivery',
    activeRiderId = 'rider-tanmay',
    codDepositedAmount = 0,
    shiftStartedAt,
    orders,
    rejectedCount,
    dailyTargetOrders,
    weeklyEarnings,
    notifications = [],
  } = state;

  // Boot & idempotently seed Dexie FleetPulseDB once on mount
  useEffect(() => {
    seedFleetDbIfEmpty().catch(() => {
      // Safe fallback in restricted private browsing modes without IndexedDB
    });
  }, []);

  const settingsRows = useLiveQuery(async () => {
    try {
      return await db.settings.toArray();
    } catch {
      return null;
    }
  }, [], null);
  const ingredientsList = useLiveQuery(async () => {
    try {
      return await db.ingredients.toArray();
    } catch {
      return [];
    }
  }, [], []);
  const recipesList = useLiveQuery(async () => {
    try {
      return await db.recipes.toArray();
    } catch {
      return [];
    }
  }, [], []);
  const stockLedger = useLiveQuery(async () => {
    try {
      return await db.stock_ledger.orderBy('id').reverse().limit(150).toArray();
    } catch {
      return [];
    }
  }, [], []);
  const waitLogsList = useLiveQuery(async () => {
    try {
      return await db.wait_logs.toArray();
    } catch {
      return [];
    }
  }, [], []);
  const outboxOps = useLiveQuery(async () => {
    try {
      return await db.outbox.toArray();
    } catch {
      return [];
    }
  }, [], []);

  const riderSettings = useMemo(() => {
    if (!settingsRows || settingsRows.length === 0) return DEFAULT_RIDER_SETTINGS;
    const map = {};
    for (const row of settingsRows) {
      map[row.key] = row.value;
    }
    return { ...DEFAULT_RIDER_SETTINGS, ...map };
  }, [settingsRows]);

  const ingredientsMap = useMemo(
    () => new Map((ingredientsList ?? []).map((ing) => [ing.id, ing])),
    [ingredientsList]
  );

  const updateRiderSettings = useCallback(async (patch = {}) => {
    const entries = Object.entries(patch).map(([key, value]) => ({ key, value }));
    if (entries.length === 0) return;
    try {
      await db.settings.bulkPut(entries);
    } catch {
      // Ignore IndexedDB quota/privacy failures
    }
  }, []);

  const prevOrdersRef = useRef(orders);

  const selectedZone = useMemo(
    () =>
      DELIVERY_ZONES.find((zone) => zone.id === selectedZoneId) ??
      DELIVERY_ZONES[0],
    [selectedZoneId]
  );

  // Persist operational state & broadcast across browser tabs in real time
  useEffect(() => {
    const payload = {
      version: STORAGE_VERSION,
      isOnline,
      kitchenOpen,
      activeStaffRole,
      activeRiderId,
      codDepositedAmount,
      shiftStartedAt,
      orders,
      rejectedCount,
      dailyTargetOrders,
      weeklyEarnings,
      notifications,
    };
    saveDashboardState(payload);

    if (suppressBroadcastRef.current) {
      suppressBroadcastRef.current = false;
      prevOrdersRef.current = orders;
      return;
    }
    busRef.current?.post({ type: 'SYNC_STORAGE', payload });
  }, [
    isOnline,
    kitchenOpen,
    activeStaffRole,
    activeRiderId,
    codDepositedAmount,
    shiftStartedAt,
    orders,
    rejectedCount,
    dailyTargetOrders,
    weeklyEarnings,
    notifications,
  ]);

  useEffect(() => {
    saveCartState(cart);
  }, [cart]);

  useEffect(() => {
    saveUserState(user);
  }, [user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TRACKED_KEY, JSON.stringify(trackedOrderIds));
    } catch {
      // Ignore storage quota issues.
    }
  }, [trackedOrderIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota issues.
    }
  }, [favorites]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHEF_MENU_STORAGE_KEY,
        JSON.stringify(chefMenuState)
      );
    } catch {
      // Ignore storage quota issues.
    }
  }, [chefMenuState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHEF_PAYOUT_STORAGE_KEY, String(chefWithdrawn));
    } catch {
      // Ignore storage quota issues.
    }
  }, [chefWithdrawn]);

  const dismissToast = useCallback((id) => {
    const timerId = timersRef.current.get(id);
    if (timerId) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    dispatch({ type: ACTION_TYPES.DISMISS_TOAST, payload: id });
  }, []);

  const pushToast = useCallback(
    (title, message, tone = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      dispatch({
        type: ACTION_TYPES.ADD_TOAST,
        payload: { id, title, message, tone },
      });
      const timerId = window.setTimeout(() => {
        dismissToast(id);
      }, TOAST_TTL_MS);
      timersRef.current.set(id, timerId);
    },
    [dismissToast]
  );

  // Listen for live cross-tab updates (Customer tab <-> Partner tab!)
  useEffect(() => {
    const bus = createRealtimeBus(REALTIME_CHANNEL_NAME, (message) => {
      if (message.type === 'SYNC_STORAGE' && isValidDashboardPayload(message.payload)) {
        suppressBroadcastRef.current = true;
        dispatch({
          type: ACTION_TYPES.SYNC_EXTERNAL_STATE,
          payload: message.payload,
        });
      }
      if (message.type === 'NEW_ORDER_ALERT' && message.order) {
        pushToast(
          'New live order!',
          `${message.order.restaurantName} · ${formatCurrency(getOrderPayout(message.order))}`,
          'info'
        );
      }
    });
    busRef.current = bus;
    return () => {
      bus.close();
      busRef.current = null;
    };
  }, [pushToast]);

  // Optional real-time incoming order generator inside Partner Portal
  useEffect(() => {
    if (!autoDispatch || !isOnline) return undefined;
    const intervalId = window.setInterval(() => {
      const openRestaurants = RESTAURANTS.filter((rest) => rest.isOpen);
      const picked =
        openRestaurants[Math.floor(Math.random() * openRestaurants.length)];
      const names = [
        'Soham Chatterjee',
        'Ishita Dutta',
        'Arjun Kapoor',
        'Nandini Sen',
        'Rishabh Paul',
      ];
      const addresses = [
        'Block CF, Salt Lake',
        'Action Area II, New Town',
        'Park Mansions, Park Street',
        'Gariahat Road, Ballygunge',
      ];
      const id = `ORD-${Math.floor(8500 + Math.random() * 1400)}`;
      const newOrder = {
        id,
        restaurantName: picked.name,
        pickupAddress: picked.address,
        customerName: names[Math.floor(Math.random() * names.length)],
        dropoffAddress: addresses[Math.floor(Math.random() * addresses.length)],
        distanceKm: picked.distanceKm,
        estimatedMins: picked.baseEtaMins,
        actualMins: null,
        itemsCount: Math.floor(1 + Math.random() * 4),
        baseFare: Math.round(45 + picked.distanceKm * 10),
        tip: [0, 10, 20, 30][Math.floor(Math.random() * 4)],
        rating: null,
        status: ORDER_STATUS.PENDING,
        createdAt: new Date().toISOString(),
        deliveredAt: null,
        source: 'live-stream',
      };
      dispatch({ type: ACTION_TYPES.PLACE_ORDER, payload: newOrder });
      pushToast(
        'Incoming live order',
        `${picked.name} (${formatCurrency(newOrder.baseFare + newOrder.tip)})`,
        'info'
      );
    }, AUTO_DISPATCH_MS);

    return () => window.clearInterval(intervalId);
  }, [autoDispatch, isOnline, pushToast]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const toggleKitchenOpen = useCallback(() => {
    const nextOpen = !kitchenOpen;
    dispatch({ type: ACTION_TYPES.TOGGLE_KITCHEN_OPEN });
    pushToast(
      nextOpen ? 'Kitchen is now Open' : 'Kitchen Closed for tonight',
      nextOpen
        ? 'Customers in crave can place live orders again.'
        : 'New checkouts are paused across crave until reopened.',
      nextOpen ? 'success' : 'warning'
    );
  }, [kitchenOpen, pushToast]);

  const setActiveStaffRole = useCallback((roleId) => {
    dispatch({ type: ACTION_TYPES.SET_STAFF_ROLE, payload: roleId });
  }, []);

  const setActiveRiderId = useCallback((riderId) => {
    dispatch({ type: ACTION_TYPES.SET_ACTIVE_RIDER, payload: riderId });
  }, []);

  const markNotificationsRead = useCallback(() => {
    dispatch({ type: ACTION_TYPES.MARK_NOTIFICATIONS_READ });
  }, []);

  // Diff-based notification detector (emits inbox alerts whenever orders move)
  useEffect(() => {
    const prev = prevOrdersRef.current;
    if (prev !== orders) {
      const diffs = mergeOrderDiffs(prev, orders);
      prevOrdersRef.current = orders;
      if (diffs.length > 0) {
        dispatch({ type: ACTION_TYPES.PUSH_NOTIFICATIONS, payload: diffs });
      }
    }
  }, [orders]);

  const executeWorkflowMove = useCallback(
    (orderId, targetStage, { riderId = null } = {}) => {
      const order = orders.find((item) => item.id === orderId);
      const check = canExecuteMove(order, targetStage, activeStaffRole, activeRiderId, riderId);
      if (!check.allowed) {
        pushToast('Action blocked', check.reason, 'warning');
        return { ok: false, reason: check.reason };
      }

      dispatch({
        type: ACTION_TYPES.EXECUTE_WORKFLOW_MOVE,
        payload: {
          orderId,
          targetStage,
          role: activeStaffRole,
          actorId: activeRiderId,
          riderId,
          nowIso: new Date().toISOString(),
        },
      });

      const rider = riderId ? getRiderById(riderId) : null;
      const stageLabel = STAGE_LABELS[targetStage] ?? targetStage;
      if (riderSettings.simulateOffline) {
        enqueueOutboxOp({
          orderId,
          action: stageLabel,
          payload: { type: 'workflow_move', targetStage, riderId },
        }).catch(() => {});
        pushToast(
          'Saved offline — queued for sync',
          `${order.id} → ${stageLabel} added to Dexie outbox.`,
          'warning'
        );
        return { ok: true, queuedOffline: true };
      }
      if (targetStage === ORDER_STAGES.PACKED) {
        commitOrderStock(orderId, 'Leo Park').catch(() => {});
      }
      if (targetStage === ORDER_STAGES.PICKED_UP && order?.arrivedAtRestaurantAt) {
        const arrivedMs = new Date(order.arrivedAtRestaurantAt).getTime();
        const pickedUpIso = new Date().toISOString();
        const pickMs = new Date(pickedUpIso).getTime();
        const waitMinutes =
          Number.isFinite(arrivedMs) && pickMs >= arrivedMs
            ? Math.max(1, Math.round((pickMs - arrivedMs) / 60000))
            : 1;
        db.wait_logs
          .add({
            orderId: order.id,
            restaurantId: order.restaurantId || order.restaurantName.toLowerCase().replace(/\W+/g, '-'),
            restaurantName: order.restaurantName,
            waitMinutes,
            arrivedAt: order.arrivedAtRestaurantAt,
            pickedUpAt: pickedUpIso,
          })
          .catch(() => {});
      }
      if (targetStage === ORDER_STAGES.ASSIGNED && rider) {
        pushToast(
          `Assigned to ${rider.name}`,
          `${order.id} dispatched · least-busy queue updated.`,
          'info'
        );
      } else if (targetStage === ORDER_STAGES.DELIVERED) {
        const codNote = isCashPayment(order) ? ' · cash marked paid' : '';
        pushToast(
          'Delivery completed!',
          `${order.id} settled${codNote}. Earnings & KPIs updated.`,
          'success'
        );
      } else if (targetStage === ORDER_STAGES.CANCELLED) {
        releaseOrderStock(orderId, 'Order cancelled — stock released', activeStaffRole).catch(() => {});
        pushToast(
          'Order cancelled',
          `${order.id} removed from active queues and stock released.`,
          'warning'
        );
      } else {
        pushToast(
          `${order.id} → ${stageLabel}`,
          `${order.restaurantName} updated live across all views.`,
          'success'
        );
      }
      return { ok: true };
    },
    [orders, activeStaffRole, activeRiderId, riderSettings.simulateOffline, pushToast]
  );

  const updateOrderContact = useCallback(
    (orderId, { dropoffAddress, contactPhone, deliveryNote }) => {
      const order = orders.find((item) => item.id === orderId);
      if (!canEditOrderContact(order, activeStaffRole)) {
        pushToast(
          'Locked after packing',
          'Only Call Center / Admin can edit contact details before an order is packed.',
          'warning'
        );
        return false;
      }
      if (!String(dropoffAddress || '').trim()) {
        pushToast('Address required', 'Please enter a valid street address.', 'warning');
        return false;
      }
      dispatch({
        type: ACTION_TYPES.UPDATE_ORDER_CONTACT,
        payload: {
          orderId,
          dropoffAddress,
          contactPhone,
          deliveryNote,
          role: activeStaffRole,
          nowIso: new Date().toISOString(),
        },
      });
      pushToast('Contact updated', `${orderId} delivery details saved to timeline.`, 'success');
      return true;
    },
    [orders, activeStaffRole, pushToast]
  );

  const addOrderTip = useCallback(
    (orderId, tipAmount) => {
      const safe = Math.max(0, Number(tipAmount) || 0);
      if (safe <= 0) return;
      dispatch({
        type: ACTION_TYPES.ADD_ORDER_TIP,
        payload: { orderId, tipAmount: safe, nowIso: new Date().toISOString() },
      });
      pushToast('Tip sent!', `Added ${formatCurrency(safe)} to the rider's payout.`, 'success');
    },
    [pushToast]
  );

  const toggleOnline = useCallback(() => {
    const goingOnline = !isOnline;
    dispatch({
      type: ACTION_TYPES.TOGGLE_ONLINE,
      payload: { nowIso: new Date().toISOString() },
    });
    pushToast(
      goingOnline ? 'Shift Online' : 'Shift Paused',
      goingOnline
        ? 'You are now visible for incoming orders.'
        : 'New order requests paused. Active trips stay open.',
      goingOnline ? 'success' : 'warning'
    );
  }, [isOnline, pushToast]);

  const detectLiveLocation = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const msg = 'Geolocation is not supported in this browser.';
      setGpsError(msg);
      pushToast('GPS unavailable', msg, 'warning');
      return null;
    }

    setIsLocatingGps(true);
    setGpsError('');

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = Math.round(position.coords.accuracy || 0);
          const nearest = findNearestZone(lat, lng);
          const resolved = await reverseGeocodeCoords(lat, lng);

          const nextLocation = {
            lat,
            lng,
            accuracy,
            label: resolved.label,
            fullAddress: resolved.fullAddress,
            city: resolved.city,
            state: resolved.state,
            postcode: resolved.postcode,
            nearestZoneId: nearest.zoneId,
            nearestZoneDistanceKm: nearest.distanceKm,
            detectedAt: new Date().toISOString(),
          };

          setLiveLocation(nextLocation);
          if (nearest.distanceKm <= 35) {
            setSelectedZoneId(nearest.zoneId);
          }
          setIsLocatingGps(false);
          pushToast(
            'Exact GPS location locked',
            `${nextLocation.label}${accuracy > 0 ? ` (±${accuracy}m)` : ''}`,
            'success'
          );
          resolve(nextLocation);
        },
        (error) => {
          let msg = 'Could not detect your location. Please try again.';
          if (error?.code === 1) {
            msg = 'Location permission denied. Enable it in browser settings.';
          } else if (error?.code === 2) {
            msg = 'GPS position unavailable right now.';
          } else if (error?.code === 3) {
            msg = 'GPS lookup timed out. Please retry.';
          }
          setGpsError(msg);
          setIsLocatingGps(false);
          pushToast('Location lookup failed', msg, 'warning');
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
      );
    });
  }, [pushToast]);

  const clearLiveLocation = useCallback(() => {
    setLiveLocation(null);
    setGpsError('');
    pushToast('Zone mode restored', 'Switched back to selected delivery zone.', 'info');
  }, [pushToast]);

  const advanceOrderStatus = useCallback(
    (orderId) => {
      const order = orders.find((item) => item.id === orderId);
      const result = runOptimisticAction({
        snapshot: orders,
        validate: () => canAdvanceOrder(order, isOnline),
        apply: () =>
          dispatch({
            type: ACTION_TYPES.ADVANCE_ORDER_STATUS,
            payload: { orderId, nowIso: new Date().toISOString() },
          }),
        rollback: (prevOrders) =>
          dispatch({
            type: ACTION_TYPES.SYNC_EXTERNAL_STATE,
            payload: {
              isOnline,
              shiftStartedAt,
              orders: prevOrders,
              rejectedCount,
              dailyTargetOrders,
              weeklyEarnings,
            },
          }),
        onError: (reason) => pushToast('Cannot update order', reason, 'warning'),
      });
      if (!result.ok || !order) return;

      const nextStatus = NEXT_STATUS_MAP[order.status];
      if (!nextStatus) return;

      if (nextStatus === ORDER_STATUS.ACCEPTED) {
        pushToast(
          'Order accepted',
          `Head to ${order.restaurantName} for pickup.`,
          'info'
        );
      } else if (nextStatus === ORDER_STATUS.PICKED_UP) {
        commitOrderStock(orderId, 'Tanmay Dey').catch(() => {});
        pushToast(
          'Pickup confirmed',
          `En route to ${order.customerName} (${order.dropoffAddress}).`,
          'info'
        );
      } else if (nextStatus === ORDER_STATUS.DELIVERED) {
        const previousCompleted = orders.filter(
          (item) => item.status === ORDER_STATUS.DELIVERED
        ).length;
        const prevIncentive = calculateIncentiveState(previousCompleted);
        const nextIncentive = calculateIncentiveState(previousCompleted + 1);
        const earned = getOrderPayout(order);
        const codNote = isCashPayment(order) ? ' · cash marked paid' : '';

        if (
          nextIncentive.incentiveBonus > prevIncentive.incentiveBonus &&
          nextIncentive.currentTier
        ) {
          pushToast(
            `${nextIncentive.currentTier.label} unlocked!`,
            `+${formatCurrency(earned)} trip${codNote} & ${formatCurrency(nextIncentive.incentiveBonus)} total bonus.`,
            'success'
          );
        } else {
          pushToast(
            'Delivery completed',
            `${formatCurrency(earned)} added to today’s payout${codNote}.`,
            'success'
          );
        }
      }
    },
    [orders, isOnline, shiftStartedAt, rejectedCount, dailyTargetOrders, weeklyEarnings, pushToast]
  );

  const rejectOrder = useCallback(
    (orderId) => {
      const order = orders.find((item) => item.id === orderId);
      const result = runOptimisticAction({
        snapshot: orders,
        validate: () => canSkipOrder(order),
        apply: () =>
          dispatch({
            type: ACTION_TYPES.REJECT_ORDER,
            payload: { orderId },
          }),
        rollback: (prevOrders) =>
          dispatch({
            type: ACTION_TYPES.SYNC_EXTERNAL_STATE,
            payload: {
              isOnline,
              shiftStartedAt,
              orders: prevOrders,
              rejectedCount,
              dailyTargetOrders,
              weeklyEarnings,
            },
          }),
        onError: (reason) => pushToast('Cannot skip order', reason, 'warning'),
      });
      if (!result.ok || !order) return;
      releaseOrderStock(orderId, 'Skipped by rider — stock released', 'Tanmay Dey').catch(() => {});
      pushToast(
        'Order skipped',
        `${order.id} removed. Acceptance rate updated.`,
        'warning'
      );
    },
    [orders, isOnline, shiftStartedAt, rejectedCount, dailyTargetOrders, weeklyEarnings, pushToast]
  );

  const addToCart = useCallback(
    (restaurant, menuItem) => {
      setCart((prev) => {
        if (prev.restaurantId && prev.restaurantId !== restaurant.id && prev.items.length > 0) {
          return {
            restaurantId: restaurant.id,
            restaurantName: restaurant.name,
            restaurantAddress: restaurant.address,
            items: [{ ...menuItem, quantity: 1 }],
          };
        }
        const existing = prev.items.find((item) => item.id === menuItem.id);
        const nextItems = existing
          ? prev.items.map((item) =>
              item.id === menuItem.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          : [...prev.items, { ...menuItem, quantity: 1 }];
        return {
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          restaurantAddress: restaurant.address,
          items: nextItems,
        };
      });
      pushToast('Added to cart', `${menuItem.name} from ${restaurant.name}`, 'success');
    },
    [pushToast]
  );

  const updateCartItemQty = useCallback((menuItemId, delta) => {
    setCart((prev) => {
      const nextItems = prev.items
        .map((item) =>
          item.id === menuItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0);
      if (nextItems.length === 0) return EMPTY_CART;
      return { ...prev, items: nextItems };
    });
  }, []);

  const clearCart = useCallback(() => setCart(EMPTY_CART), []);

  const placeCustomerOrder = useCallback(
    async ({
      customerName,
      dropoffAddress,
      contactPhone,
      deliveryNote,
      couponCode,
      tip,
      autoDiscount = 0,
      paymentMethod = PAYMENT_METHODS.UPI,
      idempotencyKey,
    }) => {
      if (!kitchenOpen) {
        pushToast(
          'Kitchen closed',
          'Chef Studio paused orders for tonight. Reopen to place a live order.',
          'warning'
        );
        return null;
      }
      if (cart.items.length === 0) return null;
      const totals = calculateCartTotals(cart.items, couponCode, tip, autoDiscount);
      const restaurant = RESTAURANTS.find((item) => item.id === cart.restaurantId);
      const orderId = `ORD-${Math.floor(8500 + Math.random() * 1400)}`;
      const lineItems = cart.items.map((item, idx) => ({
        id: `${orderId}-li-${idx}`,
        dishId: item.id,
        name: item.name,
        quantity: item.quantity,
      }));

      // Atomic Dexie stock reservation before dispatching live order
      if (ingredientsList.length > 0 && recipesList.length > 0) {
        try {
          await reserveOrderStock(orderId, lineItems, 'Customer Checkout');
        } catch (err) {
          if (err instanceof InsufficientStockError) {
            pushToast('Insufficient stock', err.message, 'warning');
            throw err;
          }
          // Non-fatal fallback only for unexpected IndexedDB browser restrictions
        }
      }

      const safeMethod = Object.values(PAYMENT_METHODS).includes(
        String(paymentMethod || '').toLowerCase()
      )
        ? String(paymentMethod).toLowerCase()
        : PAYMENT_METHODS.UPI;
      const newOrder = {
        id: orderId,
        idempotencyKey: idempotencyKey || `${orderId}-${Date.now()}`,
        restaurantId: cart.restaurantId,
        restaurantName: cart.restaurantName,
        pickupAddress: cart.restaurantAddress || restaurant?.address || 'Kolkata Hub',
        customerName: customerName.trim() || user?.name || 'Guest Diner',
        dropoffAddress: dropoffAddress.trim() || selectedZone.name,
        contactPhone: contactPhone?.trim() || '+91 98300 44120',
        deliveryNote: deliveryNote?.trim() || '',
        distanceKm: Number(
          ((restaurant?.distanceKm ?? selectedZone.distanceKmBase) + 0.2).toFixed(1)
        ),
        estimatedMins: Math.max(
          12,
          (restaurant?.baseEtaMins ?? 24) + selectedZone.etaOffset
        ),
        actualMins: null,
        itemsCount: totals.itemCount,
        lineItems,
        baseFare: totals.partnerBaseFare,
        tip: totals.tip,
        rating: null,
        stage: ORDER_STAGES.PLACED,
        status: ORDER_STATUS.PENDING,
        assignedRiderId: null,
        createdAt: new Date().toISOString(),
        deliveredAt: null,
        source: 'storefront',
        orderSummary: cart.items.map((item) => `${item.quantity}x ${item.name}`).join(', '),
        customerPaid: totals.grandTotal,
        paymentMethod: safeMethod,
        paymentStatus:
          safeMethod === PAYMENT_METHODS.COD
            ? PAYMENT_STATUS.PENDING
            : PAYMENT_STATUS.PAID,
      };

      dispatch({ type: ACTION_TYPES.PLACE_ORDER, payload: newOrder });
      setTrackedOrderIds((prev) => [orderId, ...prev.slice(0, 4)]);
      setCart(EMPTY_CART);
      busRef.current?.post({ type: 'NEW_ORDER_ALERT', order: newOrder });
      pushToast(
        'Live order placed!',
        `${orderId} sent straight to the Partner Dashboard (stock reserved).`,
        'success'
      );
      return newOrder;
    },
    [cart, user, selectedZone, kitchenOpen, ingredientsList.length, recipesList.length, pushToast]
  );

  const rateOrder = useCallback(
    (orderId, rating, tipDelta = 0) => {
      dispatch({
        type: ACTION_TYPES.RATE_ORDER,
        payload: { orderId, rating, tipDelta, nowIso: new Date().toISOString() },
      });
      pushToast(
        'Thanks for rating!',
        tipDelta > 0
          ? `${rating}★ + ${formatCurrency(tipDelta)} tip updated Rider KPIs & earnings live.`
          : `Your ${rating}★ feedback updated the partner KPIs live.`,
        'success'
      );
    },
    [pushToast]
  );

  const setAppMode = useCallback((mode) => {
    dispatch({ type: ACTION_TYPES.SET_APP_MODE, payload: mode });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openStorefrontWithPreset = useCallback((preset = {}) => {
    setStorefrontPreset({
      storeTab: 'Delivery',
      pureVeg: false,
      offersOnly: false,
      dishFilter: '',
      searchQuery: '',
      ...preset,
    });
    dispatch({
      type: ACTION_TYPES.SET_APP_MODE,
      payload: APP_MODES.STOREFRONT,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setActiveTab = useCallback((tab) => {
    dispatch({ type: ACTION_TYPES.SET_ACTIVE_TAB, payload: tab });
  }, []);

  const setOrderFilter = useCallback((filter) => {
    dispatch({ type: ACTION_TYPES.SET_ORDER_FILTER, payload: filter });
  }, []);

  const markArrivedAtPickup = useCallback(
    (orderId) => {
      const order = orders.find((item) => item.id === orderId);
      if (!order || order.arrivedAtRestaurantAt) return;
      dispatch({
        type: ACTION_TYPES.MARK_ARRIVED_AT_PICKUP,
        payload: { orderId, nowIso: new Date().toISOString() },
      });
      if (riderSettings.simulateOffline) {
        enqueueOutboxOp({
          orderId,
          action: 'Arrived at Pickup',
          payload: { type: 'arrived' },
        }).catch(() => {});
        pushToast(
          'Saved offline — queued for sync',
          `Pickup arrival for ${order.id} queued in outbox.`,
          'warning'
        );
        return;
      }
      pushToast(
        'Wait meter started',
        `Tracking pickup wait at ${order.restaurantName}.`,
        'info'
      );
    },
    [orders, riderSettings.simulateOffline, pushToast]
  );

  const syncOutboxNow = useCallback(async () => {
    const res = await replayOutboxQueue(async () => ({ ok: true }));
    if (res.syncedCount === 0 && res.conflictCount === 0) {
      pushToast('Outbox up to date', 'No queued offline operations to replay.', 'info');
      return res;
    }
    const tone = res.conflictCount > 0 ? 'warning' : 'success';
    pushToast(
      res.conflictCount > 0 ? 'Sync completed with conflicts' : 'Outbox synced!',
      `${res.syncedCount} synced · ${res.conflictCount} conflict${res.conflictCount === 1 ? '' : 's'} isolated.`,
      tone
    );
    return res;
  }, [pushToast]);

  const toggleSimulateOffline = useCallback(async () => {
    const nextOffline = !riderSettings.simulateOffline;
    await updateRiderSettings({ simulateOffline: nextOffline });
    if (nextOffline) {
      pushToast(
        'Offline mode simulated',
        'Actions will queue in IndexedDB outbox until you reconnect.',
        'warning'
      );
    } else {
      pushToast('Back online', 'Replaying queued outbox actions FIFO…', 'info');
      await syncOutboxNow();
    }
  }, [riderSettings.simulateOffline, updateRiderSettings, syncOutboxNow, pushToast]);

  const triggerSimulatedConflict = useCallback(
    async (opId) => {
      await simulateOutboxConflict(opId);
      pushToast(
        'Conflict armed',
        'Go Online or tap Sync Now to verify clean conflict isolation.',
        'warning'
      );
    },
    [pushToast]
  );

  const clearResolvedOutbox = useCallback(async () => {
    await clearResolvedOutboxOps();
    pushToast('Outbox cleared', 'Resolved sync records removed.', 'info');
  }, [pushToast]);

  const moveRiderToZone = useCallback(
    async (zoneId) => {
      await updateRiderSettings({ currentZoneId: zoneId });
      const zone = getZoneById(zoneId);
      pushToast(
        `Relocated to ${zone.label}`,
        `Pickup distances & True Profit re-scored from ${zone.fullName}.`,
        'success'
      );
    },
    [updateRiderSettings, pushToast]
  );

  const resetDemoData = useCallback(() => {
    clearDashboardState();
    setTrackedOrderIds([]);
    resetDemoDatabase().catch(() => {});
    dispatch({
      type: ACTION_TYPES.RESET_DEMO_DATA,
      payload: createSeedState(),
    });
    pushToast(
      'Shift reset',
      'Orders, earnings, metrics, and local inventory are ready for a fresh shift.',
      'info'
    );
  }, [pushToast]);

  const loginUser = useCallback(
    (profile) => {
      setUser(profile);
      if (profile.role === 'chef') {
        setAppMode(APP_MODES.CHEF);
        pushToast(
          'Chef Studio unlocked!',
          `Welcome ${profile.name} — managing ${profile.restaurantName || 'your kitchen'}.`,
          'success'
        );
        return;
      }
      if (profile.role === 'rider') {
        setAppMode(APP_MODES.FLEETPULSE_HUB);
        setActiveStaffRole('delivery');
        pushToast(
          'Welcome to FleetPulse!',
          `Pick your preferred restaurant & shift (${profile.name}).`,
          'success'
        );
        return;
      }
      pushToast('Welcome!', `Signed in as ${profile.name}.`, 'success');
    },
    [pushToast, setAppMode, setActiveStaffRole]
  );

  const updatePartnerAssignment = useCallback(
    async ({ restaurantId, restaurantName, zone, workType, dailyHours, shifts }) => {
      const updatedProfile = {
        ...(user ?? {
          id: `rider-${Date.now()}`,
          role: 'rider',
          name: 'Rider Partner',
          email: '',
        }),
        role: 'rider',
        restaurantId,
        restaurantName,
        zone: zone || user?.zone || 'Salt Lake & New Town',
        workType: workType || 'full_time',
        dailyHours: Number(dailyHours) || 8,
        shifts: Array.isArray(shifts) ? shifts : [],
      };
      setUser(updatedProfile);
      try {
        await savePartnerProfile(updatedProfile);
      } catch {
        // Non-fatal in private browsing
      }
      pushToast(
        'Restaurant & shift updated!',
        `${restaurantName} · ${workType === 'part_time' ? 'Part-Time' : 'Full-Time'} (${updatedProfile.dailyHours} hrs/day).`,
        'success'
      );
      return updatedProfile;
    },
    [user, pushToast]
  );

  const logoutUser = useCallback(() => {
    setUser(null);
    pushToast('Signed out', 'You can browse and order as a guest anytime.', 'info');
  }, [pushToast]);

  const toggleFavorite = useCallback(
    (restaurantId) => {
      setFavorites((prev) => {
        const exists = prev.includes(restaurantId);
        const next = exists
          ? prev.filter((id) => id !== restaurantId)
          : [...prev, restaurantId];
        pushToast(
          exists ? 'Removed from favorites' : 'Saved to favorites',
          exists
            ? 'Updated your saved places list.'
            : 'Find it anytime inside your Profile drawer.',
          exists ? 'info' : 'success'
        );
        return next;
      });
    },
    [pushToast]
  );

  const addChefMenuItem = useCallback(
    (restaurantId, dish) => {
      const newDish = {
        id: `chef-${Date.now()}`,
        restaurantId,
        name: dish.name.trim(),
        price: Math.max(20, Number(dish.price) || 199),
        isVeg: Boolean(dish.isVeg),
        desc: dish.desc.trim() || 'Freshly added by our kitchen team today.',
        bestSeller: true,
        image: dish.image || '/images/dish-biryani.jpg',
      };
      setChefMenuState((prev) => ({
        ...prev,
        customItems: [newDish, ...prev.customItems],
      }));
      pushToast(
        'Dish published live!',
        `${newDish.name} is now visible in the Customer Storefront menu.`,
        'success'
      );
    },
    [pushToast]
  );

  const toggleChefDishAvailability = useCallback(
    (dishId) => {
      setChefMenuState((prev) => {
        const unavailable = prev.unavailableIds.includes(dishId);
        return {
          ...prev,
          unavailableIds: unavailable
            ? prev.unavailableIds.filter((id) => id !== dishId)
            : [...prev.unavailableIds, dishId],
        };
      });
    },
    []
  );

  const withdrawChefFunds = useCallback(
    (amount) => {
      if (amount <= 0) return;
      setChefWithdrawn((prev) => prev + amount);
      pushToast(
        'Withdrawal successful!',
        `${formatCurrency(amount)} transferred to your linked kitchen account.`,
        'success'
      );
    },
    [pushToast]
  );

  const restockItem = useCallback(
    async (ingredientId, qty) => {
      const updated = await restockIngredient(ingredientId, qty, 'Manager Desk', 'Quick restock from Chef Studio');
      if (updated) {
        pushToast(
          'Ingredient restocked',
          `${updated.name} (+${qty}${updated.unit}) updated in ledger. Auto-86 re-checked.`,
          'success'
        );
      }
    },
    [pushToast]
  );

  const logItemSpoilage = useCallback(
    async (ingredientId, qty) => {
      const updated = await logSpoilage(ingredientId, qty, 'Leo Park', 'Quick spoilage log from Chef Studio');
      if (updated) {
        pushToast(
          'Spoilage logged',
          `${updated.name} (-${qty}${updated.unit}) recorded in immutable ledger.`,
          'warning'
        );
      }
    },
    [pushToast]
  );

  const drainItemToZero = useCallback(
    async (ingredientId) => {
      const updated = await drainIngredientToZero(ingredientId, 'Manager Desk');
      if (updated) {
        pushToast(
          'Auto-86 triggered live!',
          `${updated.name} drained to 0 available — affected dishes paused on crave.`,
          'warning'
        );
      }
    },
    [pushToast]
  );

  const restaurants = useMemo(
    () =>
      RESTAURANTS.map((rest) => {
        const customForRest = chefMenuState.customItems.filter(
          (item) => item.restaurantId === rest.id
        );
        const mergedMenu = [...customForRest, ...rest.menu].map((item) => {
          const manuallyPaused = chefMenuState.unavailableIds.includes(item.id);
          const stock =
            ingredientsList.length > 0 && recipesList.length > 0
              ? computeMaxServings(item.id, ingredientsMap, recipesList)
              : { maxServings: Infinity, isAuto86: false, limitingIngredient: null, missingIngredients: [] };
          const auto86Reason = stock.isAuto86
            ? `Out of ${stock.missingIngredients[0] ?? stock.limitingIngredient?.name ?? 'ingredient'}`
            : null;
          return {
            ...item,
            maxServings: stock.maxServings,
            limitingIngredient: stock.limitingIngredient,
            isAuto86: stock.isAuto86,
            auto86Reason,
            manuallyPaused,
            isUnavailable: manuallyPaused || stock.isAuto86,
          };
        });
        return {
          ...rest,
          menu: mergedMenu,
        };
      }),
    [chefMenuState, ingredientsList.length, ingredientsMap, recipesList]
  );

  const orderCounts = useMemo(() => getOrderCounts(orders), [orders]);
  const earningsSummary = useMemo(
    () => calculateEarningsSummary(orders, weeklyEarnings),
    [orders, weeklyEarnings]
  );
  const cashHeld = useMemo(
    () => Math.max(0, earningsSummary.cashCollected - (Number(codDepositedAmount) || 0)),
    [earningsSummary.cashCollected, codDepositedAmount]
  );
  const codFloatStatus = useMemo(
    () => checkCodLimit(cashHeld, 0, riderSettings.dailyDepositCap),
    [cashHeld, riderSettings.dailyDepositCap]
  );
  const depositCodCash = useCallback(() => {
    if (cashHeld <= 0) {
      pushToast('Float already clear', 'No pending COD cash held to deposit.', 'info');
      return;
    }
    dispatch({
      type: ACTION_TYPES.DEPOSIT_COD_CASH,
      payload: { amount: cashHeld },
    });
    if (riderSettings.simulateOffline) {
      enqueueOutboxOp({
        orderId: null,
        action: `Deposit Cash (${formatCurrency(cashHeld)})`,
        payload: { type: 'deposit_cod', amount: cashHeld },
      }).catch(() => {});
      pushToast(
        'Saved offline — queued for sync',
        `${formatCurrency(cashHeld)} deposit queued in outbox.`,
        'warning'
      );
      return;
    }
    pushToast(
      'Cash deposited',
      `${formatCurrency(cashHeld)} cleared from COD drawer float.`,
      'success'
    );
  }, [cashHeld, riderSettings.simulateOffline, pushToast]);

  const queuedOutboxCount = useMemo(
    () => (outboxOps ?? []).filter((op) => op.status === 'queued').length,
    [outboxOps]
  );

  const demandZones = useMemo(() => {
    const pending = orders.filter(
      (o) => o.stage !== ORDER_STAGES.DELIVERED && o.stage !== ORDER_STAGES.CANCELLED
    );
    return scoreDemandZones(
      pending,
      getBaselineDemandMap(),
      getBaselineRidersMap(),
      riderSettings.currentZoneId
    );
  }, [orders, riderSettings.currentZoneId]);

  const slowestKitchens = useMemo(
    () => aggregateSlowestKitchens(waitLogsList ?? []),
    [waitLogsList]
  );
  const metrics = useMemo(
    () => calculatePartnerMetrics(orders, rejectedCount, dailyTargetOrders),
    [orders, rejectedCount, dailyTargetOrders]
  );
  const dailyChartData = useMemo(() => buildDailyChartData(orders), [orders]);
  const weeklyChartData = useMemo(
    () =>
      buildWeeklyChartData(
        weeklyEarnings,
        earningsSummary.totalPayout,
        earningsSummary.completedCount
      ),
    [weeklyEarnings, earningsSummary.totalPayout, earningsSummary.completedCount]
  );
  const trackedOrders = useMemo(
    () =>
      trackedOrderIds
        .map((id) => orders.find((order) => order.id === id))
        .filter(Boolean),
    [trackedOrderIds, orders]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      isOnline,
      kitchenOpen,
      activeStaffRole,
      activeRiderId,
      codDepositedAmount,
      cashHeld,
      codFloatStatus,
      riderSettings,
      updateRiderSettings,
      ingredientsList,
      ingredientsMap,
      recipesList,
      stockLedger,
      restockItem,
      logItemSpoilage,
      drainItemToZero,
      waitLogsList,
      outboxOps,
      queuedOutboxCount,
      demandZones,
      slowestKitchens,
      toggleSimulateOffline,
      syncOutboxNow,
      triggerSimulatedConflict,
      clearResolvedOutbox,
      moveRiderToZone,
      markArrivedAtPickup,
      depositCodCash,
      notifications,
      unreadNotificationsCount,
      shiftStartedAt,
      orders,
      appMode: state.appMode,
      activeTab: state.activeTab,
      activeFilter: state.activeFilter,
      toasts: state.toasts,
      orderCounts,
      earningsSummary,
      metrics,
      dailyChartData,
      weeklyChartData,
      cart,
      user,
      selectedZone,
      zones: DELIVERY_ZONES,
      storefrontPreset,
      trackedOrders,
      autoDispatch,
      favorites,
      restaurants,
      chefWithdrawn,
      liveLocation,
      isLocatingGps,
      gpsError,
      theme,
      toggleTheme,
      detectLiveLocation,
      clearLiveLocation,
      isShareOpen,
      openShareCard,
      closeShareCard,
      setSelectedZoneId,
      setStorefrontPreset,
      setAutoDispatch,
      toggleFavorite,
      addChefMenuItem,
      toggleChefDishAvailability,
      withdrawChefFunds,
      toggleOnline,
      toggleKitchenOpen,
      setActiveStaffRole,
      setActiveRiderId,
      executeWorkflowMove,
      updateOrderContact,
      addOrderTip,
      markNotificationsRead,
      advanceOrderStatus,
      rejectOrder,
      addToCart,
      updateCartItemQty,
      clearCart,
      placeCustomerOrder,
      rateOrder,
      setAppMode,
      openStorefrontWithPreset,
      setActiveTab,
      setOrderFilter,
      resetDemoData,
      dismissToast,
      loginUser,
      updatePartnerAssignment,
      logoutUser,
    }),
    [
      isOnline,
      kitchenOpen,
      activeStaffRole,
      activeRiderId,
      codDepositedAmount,
      cashHeld,
      codFloatStatus,
      riderSettings,
      updateRiderSettings,
      ingredientsList,
      ingredientsMap,
      recipesList,
      stockLedger,
      restockItem,
      logItemSpoilage,
      drainItemToZero,
      waitLogsList,
      outboxOps,
      queuedOutboxCount,
      demandZones,
      slowestKitchens,
      toggleSimulateOffline,
      syncOutboxNow,
      triggerSimulatedConflict,
      clearResolvedOutbox,
      moveRiderToZone,
      markArrivedAtPickup,
      depositCodCash,
      notifications,
      unreadNotificationsCount,
      shiftStartedAt,
      orders,
      state.appMode,
      state.activeTab,
      state.activeFilter,
      state.toasts,
      orderCounts,
      earningsSummary,
      metrics,
      dailyChartData,
      weeklyChartData,
      cart,
      user,
      selectedZone,
      storefrontPreset,
      trackedOrders,
      autoDispatch,
      favorites,
      restaurants,
      chefWithdrawn,
      liveLocation,
      isLocatingGps,
      gpsError,
      theme,
      toggleTheme,
      detectLiveLocation,
      clearLiveLocation,
      isShareOpen,
      openShareCard,
      closeShareCard,
      toggleFavorite,
      addChefMenuItem,
      toggleChefDishAvailability,
      withdrawChefFunds,
      toggleOnline,
      toggleKitchenOpen,
      setActiveStaffRole,
      setActiveRiderId,
      executeWorkflowMove,
      updateOrderContact,
      addOrderTip,
      markNotificationsRead,
      advanceOrderStatus,
      rejectOrder,
      addToCart,
      updateCartItemQty,
      clearCart,
      placeCustomerOrder,
      rateOrder,
      setAppMode,
      openStorefrontWithPreset,
      setActiveTab,
      setOrderFilter,
      resetDemoData,
      dismissToast,
      loginUser,
      updatePartnerAssignment,
      logoutUser,
    ]
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
};
