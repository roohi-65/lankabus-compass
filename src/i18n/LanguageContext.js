import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../utils/storage';
import { strings } from './strings';
import { placeNames } from './places';
import { stops } from '../data';

const LANG_KEY = 'lbc:lang';

// each language is always shown in its own script
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
];

// Sinhala and Tamil names that ship with the stop data; places.js fills the gaps
// (districts, provinces and Tamil names for the bigger towns).
const dataNames = {};
stops.forEach((s) => {
  if (!dataNames[s.name]) dataNames[s.name] = { si: s.si, ta: s.ta };
});

const LanguageContext = createContext(null);
export const useLang = () => useContext(LanguageContext);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('en');
  const [ready, setReady] = useState(false);

  // remember the chosen language between launches
  useEffect(() => {
    (async () => {
      const saved = await loadJSON(LANG_KEY, 'en');
      if (strings[saved]) setLangState(saved);
      setReady(true);
    })();
  }, []);

  const setLang = (code) => {
    setLangState(code);
    saveJSON(LANG_KEY, code);
  };

  // t('home.tileRoutesSub', { n: 45 }). Falls back to English, then to the key itself.
  const t = (key, params) => {
    let text = (strings[lang] && strings[lang][key]) || strings.en[key] || key;
    if (params) {
      Object.keys(params).forEach((k) => {
        text = text.split(`{${k}}`).join(String(params[k]));
      });
    }
    return text;
  };

  // name of a stop, district or province in the chosen language
  const placeName = (name) => {
    if (lang === 'en') return name;
    const listed = placeNames[name] && placeNames[name][lang];
    return listed || (dataNames[name] && dataNames[name][lang]) || name;
  };

  const routeName = (route) => {
    if (lang === 'si') return route.nameSi || route.name;
    if (lang === 'ta') {
      return route.nameTa || route.name.split(' - ').map(placeName).join(' - ');
    }
    return route.name;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, ready, placeName, routeName }}>
      {children}
    </LanguageContext.Provider>
  );
}
