import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../utils/storage';
import { strings } from './strings';
import { placeNames, routeWords } from './places';

const LANG_KEY = 'lbc:lang';

// each language is always shown in its own script
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
];

// everything that can appear inside a route name, longest first so
// "Colombo Fort / Pettah" is matched before "Colombo"
const allWords = { ...placeNames, ...routeWords };
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const wordRegex = new RegExp(
  Object.keys(allWords)
    .sort((a, b) => b.length - a.length)
    .map(escapeRe)
    .join('|'),
  'g'
);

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
    const entry = placeNames[name];
    return (entry && entry[lang]) || name;
  };

  // route names such as "Colombo - Kandy (AC)", translated word by word
  const routeName = (route) => {
    if (lang === 'en') return route.name;
    return route.name.replace(wordRegex, (m) => (allWords[m] && allWords[m][lang]) || m);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, ready, placeName, routeName }}>
      {children}
    </LanguageContext.Provider>
  );
}