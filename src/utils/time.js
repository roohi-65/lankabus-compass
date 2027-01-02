import { useEffect, useState } from 'react';
import { fareScale } from '../data';

export const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const pad = (n) => String(n).padStart(2, '0');

// 14:05 -> "2:05 PM". Values past midnight wrap around.
export const fmtClock = (min) => {
  const m = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m % 60)} ${suffix}`;
};

export const fmtDuration = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export const nowMin = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

// Re-renders every 30s so "next bus" labels stay fresh.
export function useNow() {
  const [now, setNow] = useState(nowMin());
  useEffect(() => {
    const id = setInterval(() => setNow(nowMin()), 30000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// Position of stop #index as a share (0 to 1) of the whole route, using NTC fare stages.
const along = (route, index) => {
  const s = route.stages;
  const total = s[s.length - 1] - s[0];
  return total > 0 ? (s[index] - s[0]) / total : 0;
};

// Estimated minutes after leaving the first terminal (or the last one, when reverse).
export const stopOffset = (route, index, reverse = false) =>
  Math.round(route.durationMin * (reverse ? 1 - along(route, index) : along(route, index)));

// Next `count` times a bus calls at stop #index (today, then tomorrow).
// Empty when NTC has published no timetable for that direction.
export function nextTimesAtStop(route, index, now, count = 3, reverse = false) {
  const list = reverse ? route.returns : route.departures;
  const offset = stopOffset(route, index, reverse);
  const today = list.map((d) => toMin(d) + offset);
  const all = [...today, ...today.map((t) => t + 1440)].sort((a, b) => a - b);
  return all.filter((t) => t >= now).slice(0, count);
}

// "in 12 min", "3:40 PM", or "tomorrow 5:10 AM". Pass `t` to translate the words.
export function whenLabel(min, now, t) {
  const diff = min - now;
  if (diff < 1) return t ? t('time.now') : 'now';
  if (diff < 60) return t ? t('time.inMin', { n: diff }) : `in ${diff} min`;
  if (min >= 1440) return t ? t('time.tomorrow', { time: fmtClock(min) }) : `tomorrow ${fmtClock(min)}`;
  return fmtClock(min);
}

// Time and fare of a partial ride between two stops (either direction).
export const legDuration = (route, from, to) =>
  Math.round(route.durationMin * Math.abs(along(route, to) - along(route, from)));
export const legFare = (route, from, to) => {
  const stages = Math.max(1, Math.abs(route.stages[to] - route.stages[from]));
  return fareScale[stages] || route.fare;
};
