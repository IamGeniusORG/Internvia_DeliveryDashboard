const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatCurrency = (amount) => {
  const numeric = Number.isFinite(amount) ? amount : 0;
  return inrFormatter.format(numeric);
};

export const formatDistance = (km) => {
  const numeric = Number.isFinite(km) ? km : 0;
  return `${numeric.toFixed(1)} km`;
};

export const formatDuration = (mins) => {
  const numeric = Number.isFinite(mins) ? Math.round(mins) : 0;
  return `${numeric} min`;
};

export const formatTime = (isoString) => {
  if (!isoString) return '--:--';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatRating = (rating) => {
  const numeric = Number.isFinite(rating) ? rating : 0;
  return numeric.toFixed(1);
};
