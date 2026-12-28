// Applies NTC-checked fares and route numbers to src/data/routes.json
// and records them in src/data/verified.json.
//
// Run from the project root:   node scripts/apply-ntc-fares.js
//
// Source: NTC inter-provincial and expressway full-route fares, in force from 6 July 2026.
// Only routes where NTC publishes a matching full-route fare are touched.
// Every other route stays marked Estimated.

const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'src', 'data');
const routesFile = path.join(DATA, 'routes.json');
const verifiedFile = path.join(DATA, 'verified.json');
const stopsFile = path.join(DATA, 'stops.json');

const CHECKED = '2026-12-27';
const FARE = 'Fare and route number match the NTC inter-provincial fare list effective 6 July 2026. Times are estimates.';
const EXPRESS = 'Fare and route number match the NTC expressway fare list effective 6 July 2026. Times are estimates.';
const SHEET = 'Fare matches the NTC fare list effective 6 July 2026. Distance and running time match NTC route 01. Departure times are estimates.';

// builds ['03:30', '03:50', ...]
const times = (fh, fm, lh, lm, step) => {
  const out = [];
  for (let t = fh * 60 + fm; t <= lh * 60 + lm; t += step) {
    out.push(String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'));
  }
  return out;
};

// id -> fields to set. fare = NTC full-route fare for that class.
const updates = [
  { id: 'R001', source: SHEET, set: { number: '1', type: 'Normal', distanceKm: 116, fare: 521, durationMin: 250,
      stops: ['S001', 'S015', 'S078', 'S079', 'S034', 'S035', 'S028', 'S027', 'S026'], departures: times(3, 30, 23, 0, 20) } },
  { id: 'R002', source: SHEET, set: { number: '1', type: 'Luxury (AC)', distanceKm: 116, fare: 1018, durationMin: 240,
      stops: ['S001', 'S015', 'S078', 'S079', 'S034', 'S027', 'S026'], departures: times(5, 0, 20, 0, 30) } },
  { id: 'R003', source: FARE, set: { number: '2', type: 'Semi-Luxury', fare: 1022 } },
  { id: 'R004', source: EXPRESS, set: { number: 'EX1-18', type: 'Expressway', fare: 1320 } },
  { id: 'R010', source: FARE, set: { number: '122', type: 'Normal', fare: 453 } },
  { id: 'R011', source: FARE, set: { number: '6', type: 'Normal', fare: 413 } },
  { id: 'R012', source: FARE, set: { number: '4-7', type: 'Normal', fare: 555 } },
  { id: 'R013', source: FARE, set: { number: '15-1-1', type: 'Semi-Luxury', fare: 1433 } },
  { id: 'R014', source: FARE, set: { number: '87', type: 'Luxury (AC)', fare: 3256 } },
  { id: 'R015', source: FARE, set: { number: '49', type: 'Semi-Luxury', fare: 1688 } },
  { id: 'R016', source: FARE, set: { number: '48-1', type: 'Semi-Luxury', fare: 2012 } },
  { id: 'R018', source: FARE, set: { number: '32', type: 'Semi-Luxury', fare: 1868 } },
  { id: 'R019', source: FARE, set: { number: '122/210', type: 'Normal', fare: 793 } },
  { id: 'R020', source: FARE, set: { number: '22-8', type: 'Semi-Luxury', fare: 2111 } },
  { id: 'R021', source: FARE, set: { number: '98-2', type: 'Normal', fare: 1157 } },
  { id: 'R023', source: FARE, set: { number: '92-4', type: 'Normal', fare: 376 } },
  { id: 'R026', source: FARE, set: { number: '21', type: 'Normal', fare: 590 } },
  { id: 'R027', source: FARE, set: { number: '602', type: 'Normal', fare: 223 } },
  { id: 'R037', source: FARE, set: { number: '1-3', type: 'Normal', fare: 268,
      stops: ['S001', 'S077', 'S015', 'S078', 'S079'] } },
  { id: 'R039', source: FARE, set: { number: '86', type: 'Semi-Luxury', fare: 2492 } },
  { id: 'R040', source: FARE, set: { number: '88', type: 'Semi-Luxury', fare: 1638 } },
  { id: 'R044', source: FARE, set: { number: '83', type: 'Normal', fare: 361 } },
];

// routes to add if they are not there yet
const additions = [
  { id: 'R045', source: EXPRESS, route: { id: 'R045', number: 'EX03', name: 'Colombo - Kandy (Expressway)', type: 'Expressway',
      operator: 'SLTB / Private', distanceKm: 140, fare: 1230, durationMin: 210,
      stops: ['S001', 'S015', 'S059', 'S026'], departures: times(5, 0, 20, 0, 30) } },
];

const routes = JSON.parse(fs.readFileSync(routesFile, 'utf8'));
const stopIds = new Set(JSON.parse(fs.readFileSync(stopsFile, 'utf8')).map((s) => s.id));
const verified = JSON.parse(fs.readFileSync(verifiedFile, 'utf8'));
const byId = Object.fromEntries(routes.map((r) => [r.id, r]));

const missing = [];
let changed = 0;
for (const u of updates) {
  const r = byId[u.id];
  if (!r) { missing.push(u.id); continue; }
  Object.assign(r, u.set);
  verified[u.id] = { source: u.source, checked: CHECKED };
  changed++;
}
for (const a of additions) {
  if (!byId[a.id]) { routes.push(a.route); byId[a.id] = a.route; }
  else Object.assign(byId[a.id], a.route);
  verified[a.id] = { source: a.source, checked: CHECKED };
  changed++;
}

// safety check: every stop id used by a route must exist
const bad = [];
for (const r of routes) for (const id of r.stops) if (!stopIds.has(id)) bad.push(`${r.id} uses missing stop ${id}`);
if (bad.length) {
  console.error('Nothing was written. Problems found:\n  ' + bad.join('\n  '));
  process.exit(1);
}

// one route per line keeps the file readable and the Git diff small
fs.writeFileSync(routesFile, '[\n' + routes.map((r) => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n');
fs.writeFileSync(verifiedFile, JSON.stringify(verified, null, 2) + '\n');

const estimated = routes.filter((r) => !verified[r.id]).map((r) => `${r.id} ${r.name}`);
console.log(`Updated ${changed} routes. Fare-verified routes: ${Object.keys(verified).length} of ${routes.length}.`);
if (missing.length) console.log('Not found in routes.json (skipped): ' + missing.join(', '));
console.log('\nStill Estimated (NTC publishes no matching full-route fare):\n  ' + estimated.join('\n  '));