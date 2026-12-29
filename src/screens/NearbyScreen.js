import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, Linking, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { stops } from '../data';
import { nearestStops, compassWord, fmtDistance } from '../utils/geo';
import { useApp } from '../context/AppContext';
import { useLang } from '../i18n/LanguageContext';
import { colors, radius } from '../theme';

export default function NearbyScreen({ navigation }) {
  const { setTrip, addRecent } = useApp();
  const { placeName } = useLang();
  const [status, setStatus] = useState('idle'); // idle | loading | denied | error | ready
  const [accuracy, setAccuracy] = useState(null);
  const [results, setResults] = useState([]);

  const locate = async () => {
    setStatus('loading');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setStatus('denied');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setAccuracy(pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null);
      setResults(nearestStops(stops, pos.coords.latitude, pos.coords.longitude, 10));
      setStatus('ready');
    } catch (e) {
      setStatus('error');
    }
  };

  const openDirections = (stop) =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}&travelmode=driving`);

  const travelFrom = (stop) => {
    setTrip({ fromId: stop.id });
    navigation.navigate('Tabs', { screen: 'Trip' });
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={s.intro}>
        <Ionicons name="locate" size={34} color={colors.plate} />
        <Text style={s.introTitle}>Stops near you</Text>
        <Text style={s.introText}>
          Uses your phone's GPS to find the closest stops. Your location is used on your phone only and is never saved
          or sent anywhere.
        </Text>
        <Pressable style={s.button} onPress={locate} disabled={status === 'loading'}>
          {status === 'loading' ? (
            <ActivityIndicator color={colors.ink} />
          ) : (
            <Text style={s.buttonText}>{status === 'ready' ? 'Refresh my location' : 'Find stops near me'}</Text>
          )}
        </Pressable>
      </View>

      {status === 'denied' && (
        <View style={s.notice}>
          <Text style={s.noticeText}>
            Location permission was not given, so I can't find stops near you. You can allow it in your phone settings.
          </Text>
          <Pressable onPress={() => Linking.openSettings()}>
            <Text style={s.link}>Open settings</Text>
          </Pressable>
        </View>
      )}

      {status === 'error' && (
        <View style={s.notice}>
          <Text style={s.noticeText}>
            Couldn't get your location. Check that GPS is on and try again, ideally outdoors or near a window.
          </Text>
        </View>
      )}

      {status === 'ready' && (
        <View>
          <Text style={s.heading}>Nearest stops{accuracy ? ` (GPS accurate to about ${accuracy} m)` : ''}</Text>
          {results.map(({ stop, km, bearing }) => (
            <View key={stop.id} style={s.card}>
              <Pressable
                onPress={() => {
                  addRecent('stop', stop.id);
                  navigation.navigate('StopDetails', { stopId: stop.id });
                }}
                style={s.cardTop}
              >
                <Ionicons name="location" size={22} color={colors.maroon} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{placeName(stop.name)}</Text>
                  <Text style={s.sub}>
                    {fmtDistance(km)} to the {compassWord(bearing)}, {stop.district} District
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.faint} />
              </Pressable>
              <View style={s.actions}>
                <Pressable style={s.chip} onPress={() => openDirections(stop)}>
                  <Ionicons name="navigate" size={16} color={colors.ink} />
                  <Text style={s.chipText}>Directions</Text>
                </Pressable>
                <Pressable style={s.chip} onPress={() => travelFrom(stop)}>
                  <Ionicons name="trending-up" size={16} color={colors.ink} />
                  <Text style={s.chipText}>Travel from here</Text>
                </Pressable>
              </View>
            </View>
          ))}
          <Text style={s.footnote}>
            Each stop is marked at its town centre, so distances show the nearest town in the app, not an exact bus halt.
            Distances are in a straight line, so the road is longer.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  intro: { backgroundColor: colors.ink, borderRadius: radius.lg, padding: 18, alignItems: 'flex-start', gap: 8 },
  introTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  introText: { color: '#B8C7D6', fontSize: 14, lineHeight: 20 },
  button: {
    marginTop: 8,
    alignSelf: 'stretch',
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.plate,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  notice: { marginTop: 14, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 8 },
  noticeText: { color: colors.text, fontSize: 14, lineHeight: 20 },
  link: { color: colors.maroon, fontWeight: '800' },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 20, marginBottom: 8 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, marginBottom: 10, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingBottom: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.plate, borderRadius: 18, borderWidth: 2, borderColor: colors.ink, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { color: colors.ink, fontWeight: '800', fontSize: 13 },
  footnote: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 6 },
});