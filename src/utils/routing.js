import { calculateHaversineKm } from '@/utils/geo';

const formatStepInstruction = (step) => {
  const maneuver = step?.maneuver || {};
  const type = maneuver.type || 'continue';
  const modifier = maneuver.modifier ? ` ${maneuver.modifier}` : '';
  const road = step?.name ? ` onto ${step.name}` : '';

  if (type === 'depart') return `Head${modifier}${road || ' toward route'}`;
  if (type === 'arrive') return 'Arrive at destination';
  if (type === 'roundabout' || type === 'rotary') {
    return `Take the roundabout${modifier}${road}`;
  }
  if (type === 'turn') return `Turn${modifier}${road}`;
  if (type === 'merge') return `Merge${modifier}${road}`;
  if (type === 'fork') return `Keep${modifier}${road}`;
  if (type === 'new name') return `Continue${road}`;
  return `Continue${modifier}${road}`;
};

export const formatStepDistance = (meters) => {
  const value = Number(meters) || 0;
  if (value >= 1000) return `${(value / 1000).toFixed(1)} km`;
  return `${Math.max(10, Math.round(value / 10) * 10)} m`;
};

export const buildGoogleMapsUrl = (origin, destination) => {
  const params = new URLSearchParams({
    api: '1',
    origin: `${origin[0]},${origin[1]}`,
    destination: `${destination[0]},${destination[1]}`,
    travelmode: 'driving',
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
};

export const formatArrivalClock = (durationMins) => {
  const arrival = new Date(Date.now() + Math.max(1, durationMins) * 60000);
  return arrival.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Fetches real turn-by-turn road geometry & ETA from free public OSRM API
 * (zero API key required). Falls back cleanly to haversine straight-line
 * estimation when offline or rate-limited.
 */
export const fetchDrivingRoute = async (origin, destination, signal) => {
  const fallbackKm = calculateHaversineKm(origin, destination);
  const fallbackMins = Math.max(4, Math.round(fallbackKm * 2.8));

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin[1]},${origin[0]};${destination[1]},${destination[0]}?overview=full&geometries=geojson&steps=true`;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('OSRM unavailable');
    const json = await response.json();
    const route = json?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) {
      throw new Error('Empty route');
    }

    const coordinates = route.geometry.coordinates.map(([lng, lat]) => [
      lat,
      lng,
    ]);
    const rawSteps = route.legs?.[0]?.steps ?? [];
    const steps = rawSteps.map((step, index) => ({
      id: `step-${index}`,
      instruction: formatStepInstruction(step),
      distanceText: formatStepDistance(step.distance),
      modifier: step?.maneuver?.modifier || step?.maneuver?.type || 'straight',
      location: Array.isArray(step?.maneuver?.location)
        ? [step.maneuver.location[1], step.maneuver.location[0]]
        : null,
    }));

    return {
      coordinates,
      distanceKm: Number((route.distance / 1000).toFixed(1)),
      durationMins: Math.max(1, Math.round(route.duration / 60)),
      steps,
      source: 'osrm',
    };
  } catch {
    return {
      coordinates: [origin, destination],
      distanceKm: fallbackKm,
      durationMins: fallbackMins,
      steps: [
        {
          id: 'fallback-1',
          instruction: 'Head directly toward drop-off point',
          distanceText: `${fallbackKm.toFixed(1)} km`,
          modifier: 'straight',
        },
        {
          id: 'fallback-2',
          instruction: 'Arrive at destination',
          distanceText: '0 m',
          modifier: 'arrive',
        },
      ],
      source: 'estimate',
    };
  }
};
