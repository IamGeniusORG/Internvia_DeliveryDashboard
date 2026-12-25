import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Clock, LocateFixed, Maximize2, Route } from 'lucide-react';
import { ORDER_STATUS } from '@/utils/constants';
import { formatDistance, formatDuration } from '@/utils/formatters';
import {
  calculateHaversineKm,
  getOrderCoordinates,
  interpolateCoords,
} from '@/utils/geo';
import { fetchDrivingRoute } from '@/utils/routing';

const STATUS_META = {
  [ORDER_STATUS.PENDING]: {
    badge: 'PENDING',
    badgeClass: 'bg-fp-amber-tint text-fp-on-amber border-fp-amber/35',
    progress: 0.08,
  },
  [ORDER_STATUS.ACCEPTED]: {
    badge: 'ACCEPTED',
    badgeClass: 'bg-fp-emerald-tint text-fp-on-emerald border-fp-emerald/35',
    progress: 0.34,
  },
  [ORDER_STATUS.PICKED_UP]: {
    badge: 'PICKED UP',
    badgeClass: 'bg-fp-emerald-tint text-fp-on-emerald border-fp-emerald/35',
    progress: 0.68,
  },
  [ORDER_STATUS.DELIVERED]: {
    badge: 'DELIVERED',
    badgeClass: 'bg-fp-emerald-tint text-fp-on-emerald border-fp-emerald/35',
    progress: 1,
  },
};

const makePinIcon = (color, size = 14, pulse = false) =>
  L.divIcon({
    className: 'fp-leaflet-pin',
    html: `<span style="position:relative;display:flex;width:${size}px;height:${size}px;align-items:center;justify-content:center;">
      ${pulse ? `<span style="position:absolute;inset:-8px;border-radius:9999px;background:${color};opacity:0.28;animation:subtle-pulse-dot 1.8s ease-in-out infinite;"></span>` : ''}
      <span style="width:${size}px;height:${size}px;border-radius:9999px;background:${pulse ? '#FFFFFF' : color};border:3px solid ${pulse ? color : '#0B0D12'};box-shadow:0 0 12px ${color};"></span>
    </span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

export const RouteMap = ({ order, onExpand }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const watchIdRef = useRef(null);

  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [routeLine, setRouteLine] = useState(null);
  const [liveEtaMins, setLiveEtaMins] = useState(null);
  const [liveRoadKm, setLiveRoadKm] = useState(null);

  const meta = STATUS_META[order.status] ?? STATUS_META[ORDER_STATUS.PENDING];
  const isDelivered = order.status === ORDER_STATUS.DELIVERED;

  const { pickup, dropoff } = useMemo(
    () => getOrderCoordinates(order),
    [order]
  );

  const riderCoords = useMemo(() => {
    if (gpsCoords) return gpsCoords;
    return interpolateCoords(pickup, dropoff, meta.progress);
  }, [gpsCoords, pickup, dropoff, meta.progress]);

  const displayedDistanceKm = useMemo(() => {
    if (liveRoadKm !== null) return liveRoadKm;
    if (gpsCoords) return calculateHaversineKm(gpsCoords, dropoff);
    return order.distanceKm;
  }, [liveRoadKm, gpsCoords, dropoff, order.distanceKm]);

  // Fetch real free OSRM road route
  useEffect(() => {
    const controller = new AbortController();
    fetchDrivingRoute(riderCoords, dropoff, controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setRouteLine(result.coordinates);
        setLiveRoadKm(result.distanceKm);
        setLiveEtaMins(result.durationMins);
      }
    });
    return () => controller.abort();
  }, [riderCoords, dropoff]);

  // Initialize Leaflet map with FREE OpenStreetMap tiles (zero API key!)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      center: pickup,
      zoom: 13,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 280);

    return () => {
      window.clearTimeout(resizeTimer);
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw live pickup, drop-off, real OSRM road route & rider beacon
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    L.polyline([pickup, riderCoords], {
      color: '#10B981',
      weight: 4,
      dashArray: '7, 7',
      opacity: 0.9,
    }).addTo(group);

    if (!isDelivered) {
      L.polyline(routeLine ?? [riderCoords, dropoff], {
        color: '#E23744',
        weight: 4.5,
        opacity: 0.96,
      }).addTo(group);
    }

    L.marker(pickup, { icon: makePinIcon('#10B981', 14) })
      .bindTooltip(`Pickup · ${order.restaurantName}`, {
        direction: 'top',
        offset: [0, -8],
      })
      .addTo(group);

    L.marker(dropoff, { icon: makePinIcon('#E23744', 15) })
      .bindTooltip(`Drop-off · ${order.customerName}`, {
        direction: 'top',
        offset: [0, -8],
      })
      .addTo(group);

    L.marker(riderCoords, {
      icon: makePinIcon('#E23744', 16, !isDelivered),
      zIndexOffset: 1000,
    })
      .bindTooltip(gpsCoords ? 'Your Live GPS' : 'Rider Position', {
        direction: 'top',
        offset: [0, -10],
      })
      .addTo(group);

    const bounds = L.latLngBounds([
      ...(routeLine ?? []),
      pickup,
      dropoff,
      riderCoords,
    ]);
    map.invalidateSize();
    map.fitBounds(bounds, { padding: [58, 58], maxZoom: 14, animate: true });
  }, [
    pickup,
    dropoff,
    riderCoords,
    routeLine,
    isDelivered,
    gpsCoords,
    order.restaurantName,
    order.customerName,
  ]);

  const handleToggleGps = () => {
    setGpsError('');
    if (gpsActive) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setGpsActive(false);
      setGpsCoords(null);
      return;
    }

    if (!navigator.geolocation) {
      setGpsError('GPS unsupported in this browser.');
      return;
    }

    setGpsActive(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setGpsCoords([position.coords.latitude, position.coords.longitude]);
      },
      () => {
        setGpsError('Location permission denied.');
        setGpsActive(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="relative isolate z-0 overflow-hidden rounded-t-[16px] border-b border-fp-hairline bg-[#0D1018]">
      <div
        ref={mapContainerRef}
        className="fp-dark-osm h-72 w-full sm:h-80 lg:h-[360px]"
        aria-label={`Live Kolkata map route for ${order.restaurantName}`}
      />

      {/* Top overlay status + telemetry capsules */}
      <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-[400] flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${meta.badgeClass}`}
        >
          {meta.badge} · #{order.id}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-fp-hairline bg-fp-surface/90 px-2.5 py-1 tabular-nums text-[11px] font-semibold text-fp-text backdrop-blur-md">
            <Route className="h-3 w-3 text-fp-crimson" aria-hidden="true" />
            {formatDistance(displayedDistanceKm)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-fp-hairline bg-fp-surface/90 px-2.5 py-1 tabular-nums text-[11px] font-semibold text-fp-text backdrop-blur-md">
            <Clock className="h-3 w-3 text-fp-emerald" aria-hidden="true" />
            {isDelivered
              ? formatDuration(order.actualMins ?? order.estimatedMins)
              : `${formatDuration(liveEtaMins ?? order.estimatedMins)} ETA`}
          </span>
        </div>
      </div>

      {/* Bottom-right: Expand Pop-up Map Button + Live GPS Toggle */}
      <div className="absolute bottom-7 right-3 z-[400] flex items-center gap-2">
        {gpsError ? (
          <span className="rounded-full bg-fp-crimson-tint px-2.5 py-1 text-[10px] font-semibold text-fp-on-crimson-tint">
            {gpsError}
          </span>
        ) : null}
        <button
          type="button"
          onClick={handleToggleGps}
          aria-pressed={gpsActive}
          title={gpsActive ? 'Stop Live GPS' : 'Use real browser GPS'}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-colors ${
            gpsActive
              ? 'border-fp-emerald/50 bg-fp-emerald-tint text-fp-on-emerald'
              : 'border-fp-hairline bg-fp-surface/90 text-fp-text hover:border-fp-crimson/50'
          }`}
        >
          <LocateFixed
            className={`h-3.5 w-3.5 ${gpsActive ? 'animate-pulse text-fp-emerald' : 'text-fp-crimson'}`}
            aria-hidden="true"
          />
          <span>{gpsActive ? 'GPS Live' : 'Use GPS'}</span>
        </button>

        {onExpand ? (
          <button
            type="button"
            onClick={() => onExpand(gpsCoords)}
            aria-label="Open fullscreen navigation map"
            title="Expand Map Console"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-fp-hairline bg-fp-surface/95 text-fp-text shadow-lg backdrop-blur-md transition-colors hover:border-fp-crimson hover:bg-fp-crimson hover:text-white"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
};
