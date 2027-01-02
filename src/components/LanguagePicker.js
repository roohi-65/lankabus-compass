import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { LANGUAGES, useLang } from '../i18n/LanguageContext';
import { colors } from '../theme';

// Three small buttons: English, Sinhala, Tamil.
export default function LanguagePicker() {
  const { lang, setLang } = useLang();
  return (
    <View style={s.row}>
      {LANGUAGES.map((l) => {
        const active = l.code === lang;
        return (
          <Pressable key={l.code} onPress={() => setLang(l.code)} style={[s.pill, active && s.pillActive]} hitSlop={4}>
            <Text style={[s.text, active && s.textActive]}>{l.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, borderWidth: 1, borderColor: colors.faint },
  pillActive: { backgroundColor: colors.plate, borderColor: colors.plate },
  text: { color: '#fff', fontSize: 13, fontWeight: '700' },
  textActive: { color: colors.ink },
});
