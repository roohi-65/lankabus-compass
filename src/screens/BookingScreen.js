import React from 'react';
import { View, Text, ScrollView, Pressable, Linking, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RoutePlate } from '../components/ui';
import { routesById } from '../data';
import { BOOKING } from '../config';
import { colors, radius } from '../theme';

function Action({ icon, label, onPress }) {
  return (
    <Pressable style={s.action} onPress={onPress}>
      <Ionicons name={icon} size={18} color={colors.ink} />
      <Text style={s.actionText}>{label}</Text>
    </Pressable>
  );
}

function Channel({ title, text, children }) {
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>{title}</Text>
      <Text style={s.text}>{text}</Text>
      <View style={s.actions}>{children}</View>
    </View>
  );
}

export default function BookingScreen({ route: nav }) {
  const route = nav.params && nav.params.routeId ? routesById[nav.params.routeId] : null;

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={s.head}>
        <Ionicons name="ticket" size={30} color={colors.plate} />
        <Text style={s.title}>Reserve a seat</Text>
        <Text style={s.headText}>
          Seat reservation is mainly offered on long-distance services. LankaBus Compass does not sell tickets. It
          points you to the official booking services.
        </Text>
      </View>

      {route && (
        <View style={s.routeBox}>
          <RoutePlate number={route.number} />
          <View style={{ flex: 1 }}>
            <Text style={s.routeName}>{route.name}</Text>
            <Text style={s.routeSub}>Estimated fare Rs {route.fare}. Booking fees may be extra.</Text>
          </View>
        </View>
      )}

      <Channel
        title="SLTB (state buses)"
        text="Reserve seats on SLTB long-distance buses on the 1315.lk website or app, by calling the 24-hour hotline, or at counters in main bus stations."
      >
        <Action icon="globe-outline" label="Open SLTB e-seat" onPress={() => Linking.openURL(BOOKING.sltbSite)} />
        <Action icon="call-outline" label={`Call ${BOOKING.sltbHotline}`} onPress={() => Linking.openURL(`tel:${BOOKING.sltbHotline}`)} />
      </Channel>

      <Channel
        title="Private long-distance buses"
        text="A government pilot started in May 2026 lets you reserve seats on private long-distance buses online, by phone, or at kiosks at the Makumbura Multimodal Transport Center. Payment is by Visa or Mastercard."
      >
        <Action icon="globe-outline" label="Open busticket.gov.lk" onPress={() => Linking.openURL(BOOKING.privateSite)} />
        <Action icon="call-outline" label={`Call ${BOOKING.privatePhoneLabel}`} onPress={() => Linking.openURL(`tel:${BOOKING.privatePhone}`)} />
      </Channel>

      <Text style={s.note}>
        Not every route or bus can be reserved, and services and fees change. Check the official site for your route and
        date. You book directly with them, and this app never sees your payment details.
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  head: { backgroundColor: colors.ink, borderRadius: radius.lg, padding: 18, gap: 8, alignItems: 'flex-start' },
  title: { color: '#fff', fontSize: 22, fontWeight: '900' },
  headText: { color: '#B8C7D6', fontSize: 14, lineHeight: 20 },
  routeBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 12, marginTop: 12 },
  routeName: { fontSize: 16, fontWeight: '800', color: colors.text },
  routeSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14, marginTop: 12, gap: 8 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  text: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.plate, borderRadius: 20, borderWidth: 2, borderColor: colors.ink, paddingHorizontal: 14, paddingVertical: 8 },
  actionText: { color: colors.ink, fontWeight: '800', fontSize: 14 },
  note: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 16 },
});
