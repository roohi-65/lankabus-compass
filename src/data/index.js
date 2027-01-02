// Local dataset (no internet needed). Built into lookup tables once at start-up.
import stopsData from './stops.json';
import routesData from './routes.json';
import verifiedData from './verified.json';
import fareData from './fareScale.json';

export const stops = stopsData;
export const routes = routesData;
export const fareScale = fareData; // fare by number of stages travelled

export const stopsById = Object.fromEntries(stops.map((s) => [s.id, s]));
export const routesById = Object.fromEntries(routes.map((r) => [r.id, r]));

// stopId -> [{ route, index }]  (which routes serve a stop, and at what position)
export const routesByStop = {};
routes.forEach((route) => {
  route.stops.forEach((stopId, index) => {
    (routesByStop[stopId] = routesByStop[stopId] || []).push({ route, index });
  });
});

export const provinces = [...new Set(stops.map((s) => s.province))].sort();
export const districtCount = new Set(stops.map((s) => s.district)).size;

export const verifiedById = verifiedData;
export const isVerified = (routeId) => !!verifiedData[routeId];
export const verifiedCount = Object.keys(verifiedData).length;
