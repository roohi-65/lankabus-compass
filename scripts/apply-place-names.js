// Switches every place name in the app to the chosen language (English, Sinhala, Tamil).
// Run from the project root:   node scripts/apply-place-names.js
// Safe to run more than once. It prints any spot it could not find so you can edit it by hand.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const problems = [];
let touched = 0;

// steps: [find, replace, label]. A step is skipped when `replace` is already in the file.
function edit(file, steps) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) { problems.push(`${file}: file not found`); return; }
  let text = fs.readFileSync(full, 'utf8');
  let changed = false;
  for (const [find, replace, label] of steps) {
    if (text.includes(replace)) continue;
    if (!text.includes(find)) { problems.push(`${file}: could not find "${label || find.slice(0, 50)}"`); continue; }
    text = text.replace(find, replace);
    changed = true;
  }
  if (changed) { fs.writeFileSync(full, text); touched++; console.log('updated  ' + file); }
  else console.log('no change ' + file);
}

const IMPORT = "import { useLang } from '../i18n/LanguageContext';\n";
const addImport = (after) => [after, after + '\n' + IMPORT.trimEnd(), 'import line'];

// ---------- components ----------
edit('src/components/ui.js', [
  ['export function FilterChips({ options, value, onChange }) {', 'export function FilterChips({ options, value, onChange, labelFor }) {', 'FilterChips signature'],
  ['<Text style={[s.chipText, active && s.chipTextActive]}>{opt}</Text>', '<Text style={[s.chipText, active && s.chipTextActive]}>{labelFor ? labelFor(opt) : opt}</Text>', 'chip label'],
]);

edit('src/components/StopRow.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['  const { isFavorite } = useApp();', '  const { isFavorite } = useApp();\n  const { t, placeName } = useLang();', 'hook'],
  ['<Text style={s.name}>{stop.name}</Text>', '<Text style={s.name}>{placeName(stop.name)}</Text>', 'stop name'],
  ['`${stop.district}, ${stop.province} Province`', "t('place.districtProvince', { d: placeName(stop.district), p: placeName(stop.province) })", 'district line'],
]);

edit('src/components/RouteCard.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['  const { isFavorite } = useApp();', '  const { isFavorite } = useApp();\n  const { routeName } = useLang();', 'hook'],
  ['{route.name}', '{routeName(route)}', 'route name'],
]);

// ---------- screens ----------
edit('src/screens/HomeScreen.js', [
  ['  const { t } = useLang();', '  const { t, placeName, routeName } = useLang();', 'hook'],
  ['{routesById[item.id].number}  {routesById[item.id].name}', '{routesById[item.id].number}  {routeName(routesById[item.id])}', 'recent route'],
  ['<Text style={s.recentText}>{stopsById[item.id].name}</Text>', '<Text style={s.recentText}>{placeName(stopsById[item.id].name)}</Text>', 'recent stop'],
]);

edit('src/screens/RouteDetailsScreen.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['  const { isFavorite, toggleFavorite, getNote, setNote } = useApp();', '  const { isFavorite, toggleFavorite, getNote, setNote } = useApp();\n  const { placeName, routeName } = useLang();', 'hook'],
  ['<Text style={s.name}>{route.name}</Text>', '<Text style={s.name}>{routeName(route)}</Text>', 'route title'],
  ['Next bus from {origin.name}', 'Next bus from {placeName(origin.name)}', 'next bus label'],
  ['Departures from {origin.name}', 'Departures from {placeName(origin.name)}', 'departures title'],
  ['<Text style={s.stopName}>{st.name}</Text>', '<Text style={s.stopName}>{placeName(st.name)}</Text>', 'timeline stop'],
]);

edit('src/screens/StopDetailsScreen.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['  const { isFavorite, toggleFavorite, getNote, setNote, setTrip, addRecent } = useApp();', '  const { isFavorite, toggleFavorite, getNote, setNote, setTrip, addRecent } = useApp();\n  const { t, placeName } = useLang();', 'hook'],
  ['<Text style={s.name}>{stop.name}</Text>', '<Text style={s.name}>{placeName(stop.name)}</Text>', 'stop title'],
  ['{stop.district} District, {stop.province} Province', "{t('place.districtProvince', { d: placeName(stop.district), p: placeName(stop.province) })}", 'district line'],
  ['to: stopsById[route.stops[last]].name,', 'to: placeName(stopsById[route.stops[last]].name),', 'direction label (end)'],
  ['to: stopsById[route.stops[0]].name,', 'to: placeName(stopsById[route.stops[0]].name),', 'direction label (start)'],
]);

edit('src/screens/StopsScreen.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['  const { addRecent } = useApp();', '  const { addRecent } = useApp();\n  const { t, placeName } = useLang();', 'hook'],
  ["<FilterChips options={['All provinces', ...provinces]} value={province} onChange={setProvince} />",
   "<FilterChips\n          options={['All provinces', ...provinces]}\n          value={province}\n          onChange={setProvince}\n          labelFor={(o) => (o === 'All provinces' ? t('filter.allProvinces') : placeName(o))}\n        />", 'province chips'],
  ['<Text style={s.headerText}>{section.title}</Text>', '<Text style={s.headerText}>{placeName(section.title)}</Text>', 'district header'],
]);

edit('src/screens/RoutesScreen.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['  const { addRecent } = useApp();', '  const { addRecent } = useApp();\n  const { t, placeName } = useLang();', 'hook'],
  ["<FilterChips options={['All provinces', ...provinces]} value={province} onChange={setProvince} />",
   "<FilterChips\n          options={['All provinces', ...provinces]}\n          value={province}\n          onChange={setProvince}\n          labelFor={(o) => (o === 'All provinces' ? t('filter.allProvinces') : placeName(o))}\n        />", 'province chips'],
]);

edit('src/screens/TripFinderScreen.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['function StopPickRow({ icon, label, stop, onPress }) {', 'function StopPickRow({ icon, label, stop, onPress }) {\n  const { placeName } = useLang();', 'row hook'],
  ["{stop ? stop.name : 'Choose a stop'}", "{stop ? placeName(stop.name) : 'Choose a stop'}", 'picked stop'],
]);

edit('src/screens/NearbyScreen.js', [
  addImport("import { useApp } from '../context/AppContext';"),
  ['  const { setTrip, addRecent } = useApp();', '  const { setTrip, addRecent } = useApp();\n  const { placeName } = useLang();', 'hook'],
  ['<Text style={s.name}>{stop.name}</Text>', '<Text style={s.name}>{placeName(stop.name)}</Text>', 'stop name'],
]);

// ---------- search: find places by their Sinhala or Tamil name too ----------
edit('src/utils/search.js', [
  ["import { routes, stops, stopsById, routesByStop } from '../data';", "import { routes, stops, stopsById, routesByStop } from '../data';\nimport { placeNames } from '../i18n/places';", 'import'],
  ['const norm = (s) => s.toLowerCase().trim();',
   "const norm = (s) => s.toLowerCase().trim();\n\n// true when the query appears in the English, Sinhala or Tamil version of a place name\nconst nameHit = (english, query) => {\n  const p = placeNames[english];\n  return [english, p && p.si, p && p.ta].some((n) => n && norm(n).includes(query));\n};", 'helper'],
  ['    norm(stop.name).includes(query) ||\n    norm(stop.district).includes(query) ||\n    norm(stop.province).includes(query)',
   '    nameHit(stop.name, query) || nameHit(stop.district, query) || nameHit(stop.province, query)', 'matchStop'],
  ['  return route.stops.some((id) => norm(stopsById[id].name).includes(query));', '  return route.stops.some((id) => nameHit(stopsById[id].name, query));', 'matchRoute'],
]);

console.log(problems.length ? '\nCould not apply (edit these by hand):\n  ' + problems.join('\n  ') : '\nAll edits applied. ' + touched + ' file(s) changed.');