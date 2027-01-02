// Distance and direction maths. Works fully offline.
const EARTH_KM = 6371;
const rad = (d) => (d * Math.PI) / 180;

// straight-line (great-circle) distance in km
export function distanceKm(lat1, lng1, lat2, lng2) {
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(a));
}

// direction from point 1 to point 2 in degrees (0 = north, 90 = east)
export function bearingDeg(lat1, lng1, lat2, lng2) {
  const y = Math.sin(rad(lng2 - lng1)) * Math.cos(rad(lat2));
  const x =
    Math.cos(rad(lat1)) * Math.sin(rad(lat2)) -
    Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lng2 - lng1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const DIRECTIONS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compassWord = (deg) => DIRECTIONS[Math.round(deg / 45) % 8];

export const fmtDistance = (km) => {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
};

// the `count` stops closest to a position, nearest first
export function nearestStops(stops, lat, lng, count = 10) {
  return stops
    .map((stop) => ({
      stop,
      km: distanceKm(lat, lng, stop.lat, stop.lng),
      bearing: bearingDeg(lat, lng, stop.lat, stop.lng),
    }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
}
