import React, { useLayoutEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Linking, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RoutePlate, SectionTitle, HeartButton, DataBadge } from '../components/ui';
import { routesById, stopsById, verifiedById } from '../data';
import { FEEDBACK_EMAIL } from '../config';
import { useApp } from '../context/AppContext';
import { useLang } from '../i18n/LanguageContext';
import { fmtClock, fmtDuration, stopOffset, toMin, useNow, whenLabel, nextTimesAtStop } from '../utils/time';
import { colors, radius } from '../theme';

export default function RouteDetailsScreen({ route: nav, navigation }) {
  const route = routesById[nav.params.routeId];
  const now = useNow();
  const { isFavorite, toggleFavorite, getNote, setNote } = useApp();
  const { placeName, routeName, t } = useLang();
  const [showAll, setShowAll] = useState(false);
  const [note, setNoteText] = useState(getNote('route', route.id));
  const fav = isFavorite('route', route.id);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: t('route.title', { n: route.number }),
      headerRight: () => <HeartButton light active={fav} onPress={() => toggleFavorite('route', route.id)} />,
    });
  }, [navigation, fav, route.id, t]);

  const origin = stopsById[route.stops[0]];
  const next = nextTimesAtStop(route, 0, now, 1)[0];
  const upcoming = route.departures.filter((d) => toMin(d) >= now);
  const timetable = showAll ? route.departures : upcoming.slice(0, 8);

  const facts = [
    { icon: 'cash-outline', label: t('route.fare'), value: t('common.money', { n: route.fare }) },
    { icon: 'time-outline', label: t('route.journey'), value: fmtDuration(route.durationMin) },
    { icon: 'navigate-outline', label: t('route.distance'), value: `${route.distanceKm} km` },
  ];

  return (
    <ScrollView style={s.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={s.head}>
        <RoutePlate number={route.number} size="lg" />
        <Text style={s.name}>{routeName(route)}</Text>
        <View style={s.headMeta}>
          <Text style={s.operator}>{route.operator}</Text>
        </View>
      </View>

      <View style={s.facts}>
        {facts.map((f) => (
          <View key={f.label} style={s.fact}>
            <Ionicons name={f.icon} size={20} color={colors.maroon} />
            <Text style={s.factValue}>{f.value}</Text>
            <Text style={s.factLabel}>{f.label}</Text>
          </View>
        ))}
      </View>

      <Text style={s.otherFares}>{t('route.otherFares', { semi: route.fareSemi, ac: route.fareAC })}</Text>

      <View style={s.nextBox}>
        <Text style={s.nextLabel}>{t('route.nextFrom', { name: placeName(origin.name) })}</Text>
        <Text style={s.nextValue}>{next ? `${fmtClock(next)}  (${whenLabel(next, now, t)})` : t(route.departures.length ? 'route.noMore' : 'route.noTimetable')}</Text>
      </View>

      <SectionTitle>{t('route.stopsInOrder')}</SectionTitle>
      <View style={s.timeline}>
        {route.stops.map((id, i) => {
          const st = stopsById[id];
          const last = i === route.stops.length - 1;
          return (
            <Pressable
              key={`${id}-${i}`}
              style={s.stopRow}
              onPress={() => navigation.navigate('StopDetails', { stopId: id })}
            >
              <View style={s.rail}>
                <View style={[s.dot, (i === 0 || last) && s.dotEnd]} />
                {!last && <View style={s.line} />}
              </View>
              <View style={s.stopText}>
                <Text style={s.stopName}>{placeName(st.name)}</Text>
                <Text style={s.stopSub}>
                  {i === 0 ? t('route.startsHere') : t('route.after', { d: fmtDuration(stopOffset(route, i)) })}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.faint} />
            </Pressable>
          );
        })}
      </View>

      <SectionTitle action={t(showAll ? 'route.showUpcoming' : 'route.fullTimetable')} onAction={() => setShowAll(!showAll)}>
        {t('route.departuresFrom', { name: placeName(origin.name) })}
      </SectionTitle>
      <View style={s.times}>
        {timetable.length === 0 ? (
          <Text style={s.hint}>{t(route.departures.length ? 'route.noMoreToday' : 'route.noTimetable')}</Text>
        ) : (
          timetable.map((d) => (
            <View key={d} style={[s.time, toMin(d) === (upcoming[0] && toMin(upcoming[0])) && s.timeNext]}>
              <Text style={[s.timeText, toMin(d) === (upcoming[0] && toMin(upcoming[0])) && s.timeTextNext]}>
                {fmtClock(toMin(d))}
              </Text>
            </View>
          ))
        )}
      </View>

      {route.distanceKm >= 100 && (
        <Pressable style={s.reserve} onPress={() => navigation.navigate('Booking', { routeId: route.id })}>
          <Ionicons name="ticket-outline" size={20} color={colors.ink} />
          <Text style={s.reserveText}>{t('route.reserve')}</Text>
        </Pressable>
      )}

      <SectionTitle>{t('route.myNote')}</SectionTitle>
      <View style={{ paddingHorizontal: 16 }}>
        <TextInput
          style={s.note}
          value={note}
          onChangeText={setNoteText}
          onEndEditing={() => setNote('route', route.id, note)}
          placeholder={t('route.notePlaceholder')}
          placeholderTextColor={colors.faint}
          multiline
        />
      </View>
      <View style={s.status}>
        <DataBadge verified={!!verifiedById[route.id]} />
        <Text style={s.statusText}>
          {verifiedById[route.id]
            ? t('route.verifiedNote', { date: verifiedById[route.id].checked })
            : t('route.estimatedNote')}
        </Text>
      </View>
      <Pressable
        style={s.report}
        onPress={() =>
          Linking.openURL(
            `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`LankaBus Compass: correction for route ${route.number} ${route.name}`)}&body=${encodeURIComponent('What is wrong or missing (fare, time, stops)?\n\nWhat is correct?\n')}`
          )
        }
      >
        <Ionicons name="flag-outline" size={18} color={colors.maroon} />
        <Text style={s.reportText}>{t('route.report')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  head: { backgroundColor: colors.ink, padding: 20, paddingTop: 8, gap: 12, alignItems: 'flex-start' },
  name: { color: '#fff', fontSize: 24, fontWeight: '800' },
  headMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  operator: { color: '#B8C7D6', fontSize: 14 },
  facts: { flexDirection: 'row', backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.line },
  fact: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 2 },
  factValue: { fontSize: 17, fontWeight: '800', color: colors.text },
  factLabel: { fontSize: 12, color: colors.muted },
  otherFares: { fontSize: 13, color: colors.muted, paddingHorizontal: 16, paddingTop: 10 },
  nextBox: {
    margin: 16,
    marginBottom: 0,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.plate,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  nextLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
  nextValue: { fontSize: 20, fontWeight: '900', color: colors.ink, marginTop: 2 },
  timeline: {
    marginHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
  },
  stopRow: { flexDirection: 'row', alignItems: 'stretch', minHeight: 58 },
  rail: { width: 22, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.inkSoft, marginTop: 20 },
  dotEnd: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.maroon, marginTop: 18 },
  line: { flex: 1, width: 3, backgroundColor: colors.line, marginTop: 2 },
  stopText: { flex: 1, paddingVertical: 11, paddingLeft: 8, justifyContent: 'center' },
  stopName: { fontSize: 16, fontWeight: '700', color: colors.text },
  stopSub: { fontSize: 13, color: colors.muted, marginTop: 1 },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  time: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  timeNext: { backgroundColor: colors.ink, borderColor: colors.ink },
  timeText: { fontSize: 14, fontWeight: '700', color: colors.text },
  timeTextNext: { color: '#fff' },
  hint: { color: colors.muted, fontSize: 14 },
  note: {
    minHeight: 70,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: 'top',
  },
  reserve: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 16, marginTop: 16, height: 48, borderRadius: radius.md, backgroundColor: colors.plate, borderWidth: 2, borderColor: colors.ink },
  reserveText: { color: colors.ink, fontWeight: '900', fontSize: 15 },
  status: { margin: 16, marginBottom: 8, gap: 8, alignItems: 'flex-start' },
  statusText: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  report: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 4, paddingVertical: 10 },
  reportText: { color: colors.maroon, fontWeight: '800', fontSize: 14 },
});
