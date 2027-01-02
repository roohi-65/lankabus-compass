// Converts the open "sri-lanka-bus-network" CSV files into this app's data files.
// Data: https://github.com/kavindadimuthu/sri-lanka-bus-network  (ODbL 1.0)
// Usage:  node scripts/import-network.js <folder containing the unzipped CSV files>
const fs = require('fs');
const path = require('path');

const src = process.argv[2];
if (!src) { console.error('Usage: node scripts/import-network.js <csv folder>'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'src', 'data');

// small CSV reader that understands quoted fields
function readCsv(file) {
  const text = fs.readFileSync(path.join(src, file), 'utf8').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const stopRows = readCsv('stops.csv');
const routeRows = readCsv('routes.csv');
const routeStops = readCsv('route_stops.csv');
const trips = readCsv('trips.csv');
const scale = readCsv('fare_scale.csv');

const stops = stopRows.map((s) => {
  const out = {
    id: s.stop_id, name: s.name_en, si: s.name_si,
    district: s.district.replace(/ District$/, ''), province: s.province.replace(/ Province$/, ''),
    lat: +(+s.lat).toFixed(5), lng: +(+s.lon).toFixed(5),
  };
  if (s.name_ta) out.ta = s.name_ta;
  return out;
});
const stopById = Object.fromEntries(stops.map((s) => [s.id, s]));

const byRoute = {};
for (const r of routeStops) (byRoute[r.route_id] = byRoute[r.route_id] || []).push(r);

const pad = (t) => (t.length === 4 ? '0' + t : t);
const times = (list) => {
  const normal = list.filter((t) => t.service === 'normal');
  return [...new Set((normal.length ? normal : list).map((t) => pad(t.departure)))].sort();
};
const tripsByRoute = {};
for (const t of trips) if (t.days !== 'special_day' && t.departure) (tripsByRoute[t.route_id] = tripsByRoute[t.route_id] || []).push(t);

const number = (id) => id.split('/').map((p) => p.split('-').map((n) => n.replace(/^0+(?=\d)/, '')).join('-')).join('/');

const routes = routeRows.map((r) => {
  const list = (byRoute[r.route_id] || []).sort((a, b) => a.stage - b.stage).filter((x) => stopById[x.stop_id]);
  const ids = list.map((x) => x.stop_id);
  const all = tripsByRoute[r.route_id] || [];
  const out = {
    id: r.route_id, number: number(r.route_id),
    name: `${r.origin_en} - ${r.destination_en}`, nameSi: `${r.origin_si} - ${r.destination_si}`,
    via: r.via_en, operator: 'SLTB / Private',
    distanceKm: Math.round(+r.length_km), fare: Math.round(+r.full_fare_lkr),
    fareSemi: Math.round(+r.full_fare_semi_luxury_lkr), fareAC: Math.round(+r.full_fare_luxury_lkr),
    durationMin: Math.round(+r.journey_min),
    stops: ids, stages: list.map((x) => +x.stage),
    departures: times(all.filter((t) => t.from_stop_id === ids[0])),
    returns: times(all.filter((t) => t.from_stop_id === ids[ids.length - 1])),
  };
  const a = stopById[ids[0]], b = stopById[ids[ids.length - 1]];
  if (a && b && a.ta && b.ta) out.nameTa = `${a.ta} - ${b.ta}`;
  return out;
}).filter((r) => r.stops.length > 1);

const fareScale = [];
for (const row of scale) fareScale[+row.stages_travelled] = Math.round(+row.fare_lkr);

const used = new Set(routes.flatMap((r) => r.stops));
const keptStops = stops.filter((s) => used.has(s.id));
const write = (f, v) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(v));
const verified = Object.fromEntries(routes.map((r) => [r.id, { source: 'NTC fare table', checked: '2026-07-06' }]));
write('stops.json', keptStops);
write('routes.json', routes);
write('fareScale.json', fareScale);
write('verified.json', verified);
fs.writeFileSync(path.join(OUT, 'DATA_LICENSE.md'),
  '# Data licence\n\nSri Lanka bus network dataset (https://github.com/kavindadimuthu/sri-lanka-bus-network), ' +
  'contains data (c) OpenStreetMap contributors. Licensed under the Open Database License (ODbL) 1.0: ' +
  'https://opendatacommons.org/licenses/odbl/1-0/\n\nThe JSON files in this folder are adapted from it and stay under the ODbL.\n' +
  'Route, stop and fare content comes from the National Transport Commission. Some stop positions and English names come from Google Maps Platform.\n');

console.log(`${routes.length} routes, ${keptStops.length} stops, ${routes.filter((r) => r.departures.length).length} routes with a timetable.`);
