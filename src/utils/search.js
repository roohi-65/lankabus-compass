import { routes, stops, stopsById, routesByStop } from '../data';
import { placeNames } from '../i18n/places';

const norm = (s) => s.toLowerCase().trim();

// one lower-case search string per stop: English, Sinhala and Tamil names plus district
const stopText = {};
const textFor = (stop) => {
  if (!stopText[stop.id]) {
    const extra = placeNames[stop.name] || {};
    const district = placeNames[stop.district] || {};
    stopText[stop.id] = norm(
      [stop.name, stop.si, stop.ta, extra.si, extra.ta, stop.district, district.si, district.ta, stop.province]
        .filter(Boolean)
        .join('|')
    );
  }
  return stopText[stop.id];
};

export const matchStop = (stop, q) => textFor(stop).includes(norm(q));

const routeText = {};
export const matchRoute = (route, q) => {
  const query = norm(q);
  if (!query) return true;
  if (norm(route.number) === query) return true;
  if (!routeText[route.id]) {
    routeText[route.id] = norm(
      [route.name, route.nameSi, route.nameTa, ...route.stops.map((id) => textFor(stopsById[id]))]
        .filter(Boolean)
        .join('|')
    );
  }
  return routeText[route.id].includes(query);
};

const stagesBetween = (route, i, k) => Math.abs(route.stages[k] - route.stages[i]);

// Every stop you can reach from `stopId` on one bus, with the shortest such ride.
// toward = false: ride starts at stopId.  toward = true: ride ends at stopId.
function oneRide(stopId, toward) {
  const best = new Map();
  (routesByStop[stopId] || []).forEach(({ route, index }) => {
    route.stops.forEach((other, k) => {
      if (other === stopId) return;
      const len = stagesBetween(route, index, k);
      const current = best.get(other);
      if (!current || len < current.len) {
        best.set(other, { route, len, from: toward ? k : index, to: toward ? index : k });
      }
    });
  });
  return best;
}

// Direct buses, then one change, then two changes (only when nothing simpler exists).
// Buses are assumed to run both ways.
export function findTrips(fromId, toId) {
  const direct = [];
  (routesByStop[fromId] || []).forEach(({ route, index }) => {
    const j = route.stops.indexOf(toId);
    if (j !== -1 && j !== index) direct.push({ route, from: index, to: j });
  });
  direct.sort((a, b) => stagesBetween(a.route, a.from, a.to) - stagesBetween(b.route, b.from, b.to));

  const first = oneRide(fromId, false);
  const last = oneRide(toId, true);

  const found = new Map();
  if (direct.length === 0) {
    first.forEach((a, viaId) => {
      const b = last.get(viaId);
      if (!b || a.route.id === b.route.id || viaId === toId) return;
      const key = `${a.route.id}>${b.route.id}`;
      const total = a.len + b.len;
      if (!found.has(key) || total < found.get(key).total) {
        found.set(key, { viaIds: [viaId], total, legs: [a, b] });
      }
    });
  }
  const transfers = [...found.values()].sort((x, y) => x.total - y.total).slice(0, 5);

  const twoChanges = [];
  if (direct.length === 0 && transfers.length === 0) {
    routes.forEach((middle) => {
      let board = null;
      let leave = null;
      middle.stops.forEach((id, k) => {
        const a = first.get(id);
        if (a && a.route.id !== middle.id && (!board || a.len < board.a.len)) board = { a, k, id };
        const b = last.get(id);
        if (b && b.route.id !== middle.id && (!leave || b.len < leave.b.len)) leave = { b, k, id };
      });
      if (!board || !leave || board.k === leave.k) return;
      twoChanges.push({
        viaIds: [board.id, leave.id],
        total: board.a.len + stagesBetween(middle, board.k, leave.k) + leave.b.len,
        legs: [board.a, { route: middle, from: board.k, to: leave.k }, leave.b],
      });
    });
    twoChanges.sort((x, y) => x.total - y.total);
  }
  return { direct: direct.slice(0, 15), transfers, twoChanges: twoChanges.slice(0, 5) };
}

export function searchAll(q, limit = 6) {
  return {
    routes: routes.filter((r) => matchRoute(r, q)).slice(0, limit),
    stops: stops.filter((s) => matchStop(s, q)).slice(0, limit),
  };
}
