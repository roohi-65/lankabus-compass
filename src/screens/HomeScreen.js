import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, Image, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SearchBar, SectionTitle, EmptyState } from '../components/ui';
import RouteCard from '../components/RouteCard';
import StopRow from '../components/StopRow';
import { routes, stops, routesById, stopsById, districtCount } from '../data';
import { searchAll } from '../utils/search';
import { useApp } from '../context/AppContext';
import { useLang } from '../i18n/LanguageContext';
import LanguagePicker from '../components/LanguagePicker';
import { colors, radius } from '../theme';

// Colombo to Kandy, Matara, Anuradhapura, Jaffna, Akkaraipattu and Badulla
const POPULAR = ['001', '002', '015', '087', '048-012', '099'].map((id) => routesById[id]).filter(Boolean);

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { recents, addRecent, clearRecents, favorites } = useApp();
  const { t, placeName, routeName } = useLang();
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? searchAll(query) : null), [query]);

  const openRoute = (id) => {
    addRecent('route', id);
    navigation.navigate('RouteDetails', { routeId: id });
  };
  const openStop = (id) => {
    addRecent('stop', id);
    navigation.navigate('StopDetails', { stopId: id });
  };

  const tiles = [
    { label: t('home.tileRoutes'), sub: t('home.tileRoutesSub', { n: routes.length }), icon: 'bus', go: () => navigation.navigate('Routes') },
    { label: t('home.tileStops'), sub: t('home.tileStopsSub', { n: stops.length }), icon: 'location', go: () => navigation.navigate('Stops') },
    { label: t('home.tileTrip'), sub: t('home.tileTripSub'), icon: 'swap-horizontal', go: () => navigation.navigate('Trip') },
    { label: t('home.tileNear'), sub: t('home.tileNearSub'), icon: 'locate', go: () => navigation.navigate('Nearby') },
    { label: t('home.tileBook'), sub: t('home.tileBookSub'), icon: 'ticket', go: () => navigation.navigate('Booking') },
    {
      label: t('home.tileSaved'),
      sub: t('home.tileSavedSub', { n: favorites.routes.length + favorites.stops.length }),
      icon: 'bookmark',
      go: () => navigation.navigate('Saved'),
    },
  ];

  return (
    <ScrollView style={s.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={[s.hero, { paddingTop: insets.top + 16 }]}>
        <View style={s.userRow}>
          <LanguagePicker />
          <Pressable onPress={() => navigation.navigate('About')} hitSlop={10} style={s.logout}>
            <Ionicons name="information-circle-outline" size={20} color="#fff" />
            <Text style={s.logoutText}>{t('home.about')}</Text>
          </Pressable>
        </View>
        <View style={s.brand}>
          <Image source={require('../../assets/icon.png')} style={s.logo} />
          <View style={{ flex: 1 }}>
            <Text style={s.title}>LankaBus Compass</Text>
            <Text style={s.tagline}>{t('home.tagline', { n: districtCount })}</Text>
          </View>
        </View>
        <View style={{ marginTop: 18 }}>
          <SearchBar onDark value={query} onChangeText={setQuery} placeholder={t('home.search')} />
        </View>
      </View>

      {results ? (
        <View>
          <SectionTitle>{t('home.sectionRoutes')}</SectionTitle>
          {results.routes.length === 0 ? (
            <Text style={s.none}>{t('home.noRoutes', { q: query })}</Text>
          ) : (
            results.routes.map((r) => <RouteCard key={r.id} route={r} onPress={() => openRoute(r.id)} />)
          )}
          <SectionTitle>{t('home.sectionStops')}</SectionTitle>
          {results.stops.length === 0 ? (
            <Text style={s.none}>{t('home.noStops', { q: query })}</Text>
          ) : (
            <View style={s.listBox}>
              {results.stops.map((st) => (
                <StopRow key={st.id} stop={st} showProvince onPress={() => openStop(st.id)} />
              ))}
            </View>
          )}
        </View>
      ) : (
        <View>
          <View style={s.tiles}>
            {tiles.map((t) => (
              <Pressable key={t.label} style={s.tile} onPress={t.go}>
                <Ionicons name={t.icon} size={26} color={colors.maroon} />
                <Text style={s.tileLabel}>{t.label}</Text>
                <Text style={s.tileSub}>{t.sub}</Text>
              </Pressable>
            ))}
          </View>

          {recents.length > 0 && (
            <View>
              <SectionTitle action={t('home.clear')} onAction={clearRecents}>
                {t('home.recent')}
              </SectionTitle>
              <View style={s.listBox}>
                {recents.slice(0, 5).map((item) =>
                  item.type === 'route' ? (
                    <Pressable key={`r${item.id}`} style={s.recent} onPress={() => openRoute(item.id)}>
                      <Ionicons name="bus-outline" size={18} color={colors.muted} />
                      <Text style={s.recentText}>
                        {routesById[item.id].number}  {routeName(routesById[item.id])}
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable key={`s${item.id}`} style={s.recent} onPress={() => openStop(item.id)}>
                      <Ionicons name="location-outline" size={18} color={colors.muted} />
                      <Text style={s.recentText}>{placeName(stopsById[item.id].name)}</Text>
                    </Pressable>
                  )
                )}
              </View>
            </View>
          )}

          <SectionTitle>{t('home.popular')}</SectionTitle>
          {POPULAR.map((r) => (
            <RouteCard key={r.id} route={r} onPress={() => openRoute(r.id)} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { backgroundColor: colors.ink, paddingHorizontal: 16, paddingBottom: 20, overflow: 'hidden' },
  userRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  hello: { color: colors.plate, fontWeight: '800', fontSize: 15 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logoutText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logo: { width: 64, height: 64, borderRadius: 16, borderWidth: 2, borderColor: colors.plate },
  title: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: 0.3 },
  tagline: { color: '#B8C7D6', fontSize: 15, marginTop: 4, maxWidth: 260 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 16, paddingBottom: 0 },
  tile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 2,
  },
  tileLabel: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 6 },
  tileSub: { fontSize: 13, color: colors.muted },
  listBox: {
    marginHorizontal: 16,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  recentText: { fontSize: 15, color: colors.text, flex: 1 },
  none: { marginHorizontal: 16, color: colors.muted, fontSize: 14, marginBottom: 6 },
});
