import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CornerUpLeft,
  CornerUpRight,
  ExternalLink,
  Flag,
  Layers,
  LocateFixed,
  MapPin,
  MoveUp,
  Navigation,
  Route,
  Store,
  X,
} from 'lucide-react';
import { ORDER_ACTION_LABELS, ORDER_STATUS } from '@/utils/constants';
import { getOrderPayout } from '@/utils/calculations';
import { getOrderThumbnail } from '@/utils/orderMedia';
import { formatCurrency, formatDistance, formatDuration } from '@/utils/formatters';
import {
  calculateHaversineKm,
  getOrderCoordinates,
  interpolateCoords,
} from '@/utils/geo';
import {
  buildGoogleMapsUrl,
  fetchDrivingRoute,
  formatArrivalClock,
} from '@/utils/routing';

const MAP_LAYERS = {
  dark: {
    label: 'Dark',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    invertDark: true,
  },
  street: {
    label: 'Street',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    invertDark: false,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
    invertDark: false,
  },
};

const STATUS_PROGRESS = {
  [ORDER_STATUS.PENDING]: 0.08,
  [ORDER_STATUS.ACCEPTED]: 0.34,
  [ORDER_STATUS.PICKED_UP]: 0.68,
  [ORDER_STATUS.DELIVERED]: 1,
};

const makePin = (color, label, pulse = false) =>
  L.divIcon({
    className: 'fp-leaflet-pin',
    html: `<span style="position:relative;display:flex;align-items:center;justify-content:center;width:26px;height:26px;">
      ${pulse ? `<span style="position:absolute;inset:-10px;border-radius:9999px;background:${color};opacity:0.3;animation:subtle-pulse-dot 1.8s ease-in-out infinite;"></span>` : ''}
      <span style="display:flex;width:24px;height:24px;align-items:center;justify-content:center;border-radius:9999px;background:${pulse ? '#FFFFFF' : color};border:3px solid ${pulse ? color : '#0B0D12'};color:${pulse ? color : '#FFFFFF'};font-size:11px;font-weight:800;box-shadow:0 4px 18px rgba(0,0,0,0.65);">${label}</span>
    </span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

const StepIcon = ({ modifier }) => {
  if (modifier.includes('left')) return <CornerUpLeft className="h-4 w-4 text-fp-emerald" />;
  if (modifier.includes('right')) return <CornerUpRight className="h-4 w-4 text-fp-emerald" />;
  if (modifier === 'arrive') return <Flag className="h-4 w-4 text-fp-crimson" />;
  return <MoveUp className="h-4 w-4 text-fp-amber" />;
};

export const FullScreenMapModal = ({
  order,
  initialGpsCoords,
  isOnline,
  onAdvance,
  onClose,
}) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const highlightMarkerRef = useRef(null);
  const watchRef = useRef(null);

  const [layerKey, setLayerKey] = useState('dark');
  const [gpsCoords, setGpsCoords] = useState(initialGpsCoords);
  const [gpsActive, setGpsActive] = useState(Boolean(initialGpsCoords));
  const [gpsError, setGpsError] = useState('');
  const [routeData, setRouteData] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(true);
  const [activeStepId, setActiveStepId] = useState(null);
  const [showSteps, setShowSteps] = useState(true);
  const [copiedCoords, setCopiedCoords] = useState(false);

  const { pickup, dropoff } = useMemo(() => getOrderCoordinates(order), [order]);
  const isPending = order.status === ORDER_STATUS.PENDING;
  const isDelivered = order.status === ORDER_STATUS.DELIVERED;
  const acceptBlocked = isPending && !isOnline;
  const progressPct = Math.round((STATUS_PROGRESS[order.status] ?? 0.1) * 100);

  const riderCoords = useMemo(() => {
    if (gpsCoords) return gpsCoords;
    return interpolateCoords(pickup, dropoff, STATUS_PROGRESS[order.status] ?? 0.1);
  }, [gpsCoords, order.status, pickup, dropoff]);

  const distanceToPickup = useMemo(
    () => calculateHaversineKm(riderCoords, pickup),
    [riderCoords, pickup]
  );

  const distanceToDropoff = useMemo(
    () => routeData?.distanceKm ?? calculateHaversineKm(riderCoords, dropoff),
    [routeData, riderCoords, dropoff]
  );

  const etaMins = routeData?.durationMins ?? order.estimatedMins;

  // Lock background page scroll + Escape key closes cleanly
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  // Fetch real OSRM driving route
  useEffect(() => {
    const controller = new AbortController();
    setLoadingRoute(true);
    fetchDrivingRoute(riderCoords, dropoff, controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setRouteData(result);
        setLoadingRoute(false);
      }
    });
    return () => controller.abort();
  }, [riderCoords, dropoff]);

  // Init fullscreen Leaflet map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return undefined;

    const map = L.map(mapRef.current, {
      center: riderCoords,
      zoom: 14,
      zoomControl: true,
    });

    const cfg = MAP_LAYERS.dark;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const t1 = window.setTimeout(() => map.invalidateSize(), 120);
    const t2 = window.setTimeout(() => map.invalidateSize(), 360);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      routeLayerRef.current = null;
      highlightMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tile layer (Dark | Street | Satellite)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const cfg = MAP_LAYERS[layerKey];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [layerKey]);

  // Draw route & pins + tighten zoom onto active route
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = routeLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Pickup -> Rider dashed completed leg
    L.polyline([pickup, riderCoords], {
      color: '#10B981',
      weight: 4.5,
      dashArray: '8, 8',
      opacity: 0.85,
    }).addTo(group);

    // Real driving route Rider -> Drop-off
    const polylineCoords = routeData?.coordinates ?? [riderCoords, dropoff];
    if (!isDelivered) {
      L.polyline(polylineCoords, {
        color: '#E23744',
        weight: 5.5,
        opacity: 0.96,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(group);
    }

    L.marker(pickup, { icon: makePin('#10B981', 'P') })
      .bindPopup(`<b>Pickup</b><br/>${order.restaurantName}<br/>${order.pickupAddress}`)
      .addTo(group);

    L.marker(dropoff, { icon: makePin('#E23744', 'D') })
      .bindPopup(`<b>Drop-off</b><br/>${order.customerName}<br/>${order.dropoffAddress}`)
      .addTo(group);

    L.marker(riderCoords, {
      icon: makePin('#E23744', '●', !isDelivered),
      zIndexOffset: 1000,
    })
      .bindPopup(
        gpsCoords
          ? `<b>Your Live GPS</b><br/>${gpsCoords[0].toFixed(5)}, ${gpsCoords[1].toFixed(5)}`
          : '<b>Rider Position</b>'
      )
      .addTo(group);

    map.invalidateSize();
    const bounds = L.latLngBounds([...polylineCoords, pickup, dropoff, riderCoords]);
    map.fitBounds(bounds, { padding: [80, 80], maxZoom: 16, animate: true });
  }, [routeData, pickup, dropoff, riderCoords, gpsCoords, isDelivered, order]);

  const handleSelectStep = (step) => {
    setActiveStepId(step.id);
    const map = mapInstanceRef.current;
    if (!map || !step.location) return;

    if (highlightMarkerRef.current) {
      map.removeLayer(highlightMarkerRef.current);
    }
    highlightMarkerRef.current = L.circleMarker(step.location, {
      radius: 11,
      color: '#F59E0B',
      fillColor: '#F59E0B',
      fillOpacity: 0.35,
      weight: 3,
    })
      .bindPopup(`<b>${step.instruction}</b><br/>${step.distanceText}`)
      .addTo(map)
      .openPopup();

    map.flyTo(step.location, 16, { duration: 0.65 });
  };

  const focusPoint = (coords, zoom = 16) => {
    mapInstanceRef.current?.flyTo(coords, zoom, { duration: 0.65 });
  };

  const fitFullRoute = () => {
    const coords = routeData?.coordinates ?? [pickup, dropoff, riderCoords];
    const bounds = L.latLngBounds([...coords, pickup, dropoff, riderCoords]);
    mapInstanceRef.current?.fitBounds(bounds, {
      padding: [80, 80],
      maxZoom: 16,
      animate: true,
    });
  };

  const handleCopyCoords = async () => {
    const text = `${dropoff[0].toFixed(5)}, ${dropoff[1].toFixed(5)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCoords(true);
      window.setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      // Clipboard may be blocked in insecure contexts.
    }
  };

  const handleToggleGps = () => {
    setGpsError('');
    if (gpsActive) {
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
      setGpsActive(false);
      setGpsCoords(null);
      return;
    }
    if (!navigator.geolocation) {
      setGpsError('GPS unsupported on this device.');
      return;
    }
    setGpsActive(true);
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsCoords([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {
        setGpsError('Location permission denied.');
        setGpsActive(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const googleMapsUrl = buildGoogleMapsUrl(riderCoords, dropoff);

  const modalContent = (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[9999] flex flex-col bg-fp-surface text-fp-text lg:flex-row"
      role="dialog"
      aria-modal="true"
      aria-label={`Fullscreen navigation for ${order.restaurantName}`}
    >
      {/* Left Navigation Telemetry Panel */}
      <aside className="order-2 flex max-h-[48vh] w-full flex-col border-t border-fp-hairline bg-fp-lowest lg:order-1 lg:max-h-none lg:w-[400px] lg:shrink-0 lg:border-r lg:border-t-0">
        {/* Header with Back & Esc hint */}
        <div className="flex items-center justify-between gap-3 border-b border-fp-hairline px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to dashboard"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fp-hairline bg-fp-card text-fp-text transition-colors hover:border-fp-crimson hover:text-fp-crimson"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <img
              src={getOrderThumbnail(order.restaurantName)}
              alt={order.restaurantName}
              className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-fp-hairline"
            />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-bold text-fp-text">
                {order.restaurantName}
              </p>
              <p className="truncate tabular-nums text-[11px] text-fp-muted">
                #{order.id} · {formatCurrency(getOrderPayout(order))} payout
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close fullscreen map"
            title="Close (Esc)"
            className="flex h-9 shrink-0 items-center gap-1 rounded-xl border border-fp-hairline bg-fp-card px-2.5 text-[11px] font-semibold text-fp-muted hover:text-fp-text"
          >
            <span className="hidden sm:inline">Esc</span>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live progress bar */}
        <div className="border-b border-fp-hairline bg-fp-card/60 px-4 py-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-fp-emerald">{order.status}</span>
            <span className="tabular-nums text-fp-muted">{progressPct}% complete</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-fp-high">
            <div
              className="h-full rounded-full bg-gradient-to-r from-fp-emerald via-fp-amber to-fp-crimson transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Live Distance & ETA Telemetry Cards */}
        <div className="grid grid-cols-3 gap-2 border-b border-fp-hairline p-3.5">
          <div className="rounded-xl border border-fp-hairline bg-fp-card p-2.5">
            <p className="text-[10px] font-medium text-fp-muted">To Drop-off</p>
            <p className="mt-0.5 tabular-nums text-[16px] font-bold text-fp-crimson">
              {formatDistance(distanceToDropoff)}
            </p>
          </div>
          <div className="rounded-xl border border-fp-hairline bg-fp-card p-2.5">
            <p className="text-[10px] font-medium text-fp-muted">To Pickup</p>
            <p className="mt-0.5 tabular-nums text-[16px] font-bold text-fp-emerald">
              {formatDistance(distanceToPickup)}
            </p>
          </div>
          <div className="rounded-xl border border-fp-hairline bg-fp-card p-2.5">
            <p className="text-[10px] font-medium text-fp-muted">ETA</p>
            <p className="mt-0.5 tabular-nums text-[16px] font-bold text-fp-text">
              {formatDuration(etaMins)}
            </p>
          </div>
        </div>

        {/* Scrollable route details & interactive Turn-by-Turn */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="mb-3 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-fp-emerald">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Arrives around {formatArrivalClock(etaMins)}
            </span>
            <span className="rounded-full border border-fp-hairline bg-fp-card px-2 py-0.5 text-[10px] font-bold uppercase text-fp-muted">
              {loadingRoute
                ? 'Routing…'
                : routeData?.source === 'osrm'
                  ? 'Live Road Route'
                  : 'Estimate'}
            </span>
          </div>

          <div className="space-y-2 rounded-xl border border-fp-hairline bg-fp-card p-3 text-[12px]">
            <div className="flex items-start gap-2">
              <Store className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fp-emerald" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-fp-text">{order.restaurantName}</p>
                <p className="truncate text-[11px] text-fp-muted">{order.pickupAddress}</p>
              </div>
            </div>
            <div className="flex items-start justify-between gap-2 border-t border-fp-hairline pt-2">
              <div className="flex min-w-0 items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fp-crimson" />
                <div className="min-w-0">
                  <p className="font-semibold text-fp-text">{order.customerName}</p>
                  <p className="truncate text-[11px] text-fp-muted">{order.dropoffAddress}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyCoords}
                title="Copy drop-off coordinates"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-fp-hairline bg-fp-high px-2 py-1 text-[10px] font-semibold text-fp-muted hover:text-fp-text"
              >
                {copiedCoords ? (
                  <Check className="h-3 w-3 text-fp-emerald" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedCoords ? 'Copied' : 'GPS'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Turn-by-Turn list (click any step to fly to it!) */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowSteps((prev) => !prev)}
              className="flex w-full items-center justify-between text-left text-[12px] font-bold uppercase tracking-wider text-fp-muted hover:text-fp-text"
            >
              <span className="inline-flex items-center gap-1.5">
                <Route className="h-3.5 w-3.5 text-fp-crimson" />
                Turn-by-Turn ({routeData?.steps?.length ?? 0})
              </span>
              <span className="text-[11px] font-semibold">
                {showSteps ? 'Hide' : 'Show'}
              </span>
            </button>
            <p className="mt-0.5 text-[10px] text-fp-muted">
              Tap any step to zoom directly to that turn on the map
            </p>

            {showSteps && routeData?.steps ? (
              <ol className="mt-2.5 space-y-2">
                {routeData.steps.map((step) => {
                  const selected = activeStepId === step.id;
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectStep(step)}
                        className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[12px] transition-colors ${
                          selected
                            ? 'border-fp-amber/60 bg-fp-amber-tint text-fp-on-amber'
                            : 'border-fp-hairline bg-fp-card text-fp-text hover:border-fp-outline'
                        }`}
                      >
                        <StepIcon modifier={step.modifier} />
                        <span className="min-w-0 flex-1">
                          {step.instruction}
                        </span>
                        <span className="shrink-0 tabular-nums text-[11px] font-semibold text-fp-muted">
                          {step.distanceText}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : null}
          </div>
        </div>

        {/* Sticky action footer */}
        <div className="space-y-2 border-t border-fp-hairline bg-fp-lowest p-3.5">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-fp-hairline bg-fp-card text-[12px] font-bold text-fp-text transition-colors hover:border-fp-crimson/50"
          >
            <ExternalLink className="h-4 w-4 text-fp-crimson" aria-hidden="true" />
            <span>Open Turn-by-Turn in Google Maps</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-fp-muted" />
          </a>

          {!isDelivered ? (
            <button
              type="button"
              disabled={acceptBlocked}
              onClick={() => onAdvance(order.id)}
              className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-[13px] font-bold text-white transition-colors ${
                acceptBlocked
                  ? 'cursor-not-allowed bg-fp-high text-fp-muted'
                  : 'bg-fp-crimson hover:bg-brand-hover'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {acceptBlocked
                  ? 'Go Online to Accept'
                  : ORDER_ACTION_LABELS[order.status]}
              </span>
            </button>
          ) : null}
        </div>
      </aside>

      {/* Fullscreen Interactive Map Area */}
      <div className="relative isolate order-1 flex-1 bg-[#0D1018] lg:order-2">
        <div
          ref={mapRef}
          className={`h-[52vh] w-full lg:h-full ${
            MAP_LAYERS[layerKey].invertDark ? 'fp-dark-osm' : ''
          }`}
        />

        {/* Top-right Layer Switcher (Dark | Street | Satellite) */}
        <div className="absolute right-4 top-4 z-[450] flex items-center gap-1 rounded-xl border border-fp-hairline bg-fp-surface/92 p-1 shadow-xl backdrop-blur-md">
          <Layers className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-fp-muted" aria-hidden="true" />
          {Object.entries(MAP_LAYERS).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayerKey(key)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                layerKey === key
                  ? 'bg-fp-crimson text-white'
                  : 'text-fp-muted hover:text-fp-text'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        {/* Bottom quick-focus camera controls */}
        <div className="absolute bottom-7 left-4 right-4 z-[450] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleGps}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur-md ${
                gpsActive
                  ? 'border-fp-emerald/50 bg-fp-emerald-tint text-fp-on-emerald'
                  : 'border-fp-hairline bg-fp-surface/92 text-fp-text'
              }`}
            >
              <LocateFixed
                className={`h-3.5 w-3.5 ${gpsActive ? 'animate-pulse' : 'text-fp-crimson'}`}
              />
              {gpsActive ? 'GPS Live' : 'Use My GPS'}
            </button>

            <button
              type="button"
              onClick={() => focusPoint(pickup)}
              className="rounded-full border border-fp-hairline bg-fp-surface/92 px-3 py-1.5 text-[11px] font-semibold text-fp-text shadow-lg backdrop-blur-md hover:border-fp-emerald"
            >
              Pickup
            </button>
            <button
              type="button"
              onClick={() => focusPoint(dropoff)}
              className="rounded-full border border-fp-hairline bg-fp-surface/92 px-3 py-1.5 text-[11px] font-semibold text-fp-text shadow-lg backdrop-blur-md hover:border-fp-crimson"
            >
              Drop-off
            </button>
            <button
              type="button"
              onClick={fitFullRoute}
              className="inline-flex items-center gap-1 rounded-full border border-fp-hairline bg-fp-surface/92 px-3 py-1.5 text-[11px] font-semibold text-fp-text shadow-lg backdrop-blur-md hover:border-fp-amber"
            >
              <Navigation className="h-3 w-3 text-fp-amber" />
              Fit Route
            </button>
          </div>

          {gpsError ? (
            <span className="rounded-full bg-fp-crimson-tint px-3 py-1 text-[11px] font-semibold text-fp-on-crimson-tint shadow-lg">
              {gpsError}
            </span>
          ) : null}
        </div>
      </div>
    </motion.div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
