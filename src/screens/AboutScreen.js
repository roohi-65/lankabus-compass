import React from 'react';
import { View, Text, ScrollView, Pressable, Image, Linking, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { APP_VERSION, FEEDBACK_EMAIL, REPO_URL } from '../config';
import { routes, stops, districtCount } from '../data';

function Block({ title, children }) {
  return (
    <View style={s.block}>
      <Text style={s.blockTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function AboutScreen() {
  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={s.head}>
        <Image source={require('../../assets/icon.png')} style={s.logo} />
        <Text style={s.title}>LankaBus Compass</Text>
        <Text style={s.version}>Version {APP_VERSION}</Text>
      </View>

      <Block title="What it does">
        <Text style={s.text}>
          An offline bus guide for Sri Lanka. Search {routes.length} routes and {stops.length} stops across all{' '}
          {districtCount} districts, see NTC fares and journey times, and find journeys between any two stops,
          including trips with a change.
        </Text>
      </Block>

      <Block title="About the data">
        <Text style={s.text}>
          This is an independent app and is not run by SLTB, NTC or any government body. It covers the NTC
          inter-provincial network; routes that stay inside one province are not included yet. Fares come from the NTC
          table effective 6 July 2026. Timetables exist only for some routes, times at middle stops are estimated, and
          some stop positions are approximate.
        </Text>
        <Text style={s.text}>
          Data: Sri Lanka bus network dataset by Kavinda Dewmith, containing data (c) OpenStreetMap contributors,
          under the Open Database License (ODbL).
        </Text>
        <Pressable onPress={() => Linking.openURL('https://github.com/kavindadimuthu/sri-lanka-bus-network')}>
          <Text style={{ color: colors.maroon, fontWeight: '800' }}>View the dataset and licence</Text>
        </Pressable>
      </Block>

      <Block title="Your privacy">
        <Text style={s.text}>
          There is no account, no ads and no tracking. The app works without internet and sends nothing anywhere.
          Your favourites, notes and recent items stay on your phone only. If you use Near me, your location is read
          on your phone to sort stops by distance. It is never saved or sent anywhere.
        </Text>
      </Block>

      <Pressable
        style={s.button}
        onPress={() =>
          Linking.openURL(`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent('LankaBus Compass feedback')}`)
        }
      >
        <Ionicons name="mail-outline" size={20} color={colors.ink} />
        <Text style={s.buttonText}>Send feedback or a correction</Text>
      </Pressable>

      <Pressable style={s.link} onPress={() => Linking.openURL(REPO_URL)}>
        <Ionicons name="logo-github" size={18} color={colors.muted} />
        <Text style={s.linkText}>View the source code</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  head: { alignItems: 'center', paddingVertical: 12 },
  logo: { width: 80, height: 80, borderRadius: 20, borderWidth: 3, borderColor: colors.plate },
  title: { fontSize: 24, fontWeight: '900', color: colors.text, marginTop: 12 },
  version: { fontSize: 13, color: colors.muted, marginTop: 2 },
  block: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14, marginTop: 12, gap: 8 },
  blockTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  text: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 20, height: 50, borderRadius: radius.md, backgroundColor: colors.plate, borderWidth: 2, borderColor: colors.ink },
  buttonText: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, padding: 8 },
  linkText: { color: colors.muted, fontWeight: '700' },
});
