import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { SearchBar, FilterChips, EmptyState } from '../components/ui';
import RouteCard from '../components/RouteCard';
import { routes, routeTypes, provinces, stopsById } from '../data';
import { matchRoute } from '../utils/search';
import { useApp } from '../context/AppContext';
import { useLang } from '../i18n/LanguageContext';
import { colors } from '../theme';

// keys are language-independent; the visible label comes from strings.js (fare.any, fare.low ...)
const FARES = {
  any: () => true,
  low: (f) => f < 200,
  mid: (f) => f >= 200 && f <= 500,
  high: (f) => f > 500,
};

export default function RoutesScreen({ navigation }) {
  const { addRecent } = useApp();
  const { t, placeName } = useLang();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('All types');
  const [province, setProvince] = useState('All provinces');
  const [fare, setFare] = useState('any');

  const data = useMemo(
    () =>
      routes.filter(
        (r) =>
          matchRoute(r, query) &&
          (type === 'All types' || r.type === type) &&
          FARES[fare](r.fare) &&
          (province === 'All provinces' || r.stops.some((id) => stopsById[id].province === province))
      ),
    [query, type, province, fare]
  );

  return (
    <View style={s.screen}>
      <View style={s.filters}>
        <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
          <SearchBar value={query} onChangeText={setQuery} placeholder={t('routes.search')} />
        </View>
        <FilterChips
          options={['All types', ...routeTypes]}
          value={type}
          onChange={setType}
          labelFor={(o) => (o === 'All types' ? t('filter.allTypes') : t(`type.${o}`))}
        />
        <FilterChips options={Object.keys(FARES)} value={fare} onChange={setFare} labelFor={(o) => t(`fare.${o}`)} />
        <FilterChips
          options={['All provinces', ...provinces]}
          value={province}
          onChange={setProvince}
          labelFor={(o) => (o === 'All provinces' ? t('filter.allProvinces') : placeName(o))}
        />
        <Text style={s.count}>
          {data.length === 1 ? t('routes.foundOne') : t('routes.foundMany', { n: data.length })}
        </Text>
      </View>
      <FlatList
        data={data}
        keyExtractor={(r) => r.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 24 }}
        renderItem={({ item }) => (
          <RouteCard
            route={item}
            onPress={() => {
              addRecent('route', item.id);
              navigation.navigate('RouteDetails', { routeId: item.id });
            }}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title={t('routes.emptyTitle')}
            body={t('routes.emptyBody')}
          />
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  filters: { backgroundColor: colors.bg, borderBottomWidth: 1, borderBottomColor: colors.line },
  count: { paddingHorizontal: 16, paddingBottom: 8, color: colors.muted, fontSize: 13, fontWeight: '600' },
});
