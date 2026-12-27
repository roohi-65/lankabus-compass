import stopsData from './stops.json';
import routesData from './routes.json';
import verifiedData from './verified.json';

export const stops = stopsData;
export const routes = routesData;

export const stopsById = Object.fromEntries(stops.map((s) => [s.id, s]));
export const routesById = Object.fromEntries(routes.map((r) => [r.id, r]));

export const routesByStop = {};
routes.forEach((route) => {
  route.stops.forEach((stopId, index) => {
    (routesByStop[stopId] = routesByStop[stopId] || []).push({ route, index });
  });
});

export const provinces = [...new Set(stops.map((s) => s.province))].sort();
export const routeTypes = ['Normal', 'Semi-Luxury', 'Luxury (AC)', 'Expressway'];
export const districtCount = new Set(stops.map((s) => s.district)).size;
// Routes whose fare, timing and stops were checked against an official source.
export const verifiedById = verifiedData;
export const isVerified = (routeId) => !!verifiedData[routeId];
export const verifiedCount = Object.keys(verifiedData).length;