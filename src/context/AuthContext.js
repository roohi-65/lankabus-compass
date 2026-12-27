import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../utils/storage';

const USER_KEY = 'lbc:user';
const SESSION_KEY = 'lbc:session';

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

// Sri Lankan mobile/landline: 0771234567, +94771234567 or 771234567
export const isPhone = (v) => /^(?:\+94|0)?\d{9}$/.test(v.replace(/[\s-]/g, ''));

// One canonical form so "0771234567" and "+94 77 123 4567" count as the same login.
export const normalizeId = (v) => {
  const t = v.trim();
  if (isEmail(t)) return t.toLowerCase();
  let d = t.replace(/\D/g, '');
  if (d.startsWith('94') && d.length === 11) d = d.slice(2);
  else if (d.startsWith('0') && d.length === 10) d = d.slice(1);
  return d;
};
// Password rules used when CREATING an account.
export const passwordRules = [
  { key: 'len', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { key: 'upper', label: 'One uppercase letter (A-Z)', test: (v) => /[A-Z]/.test(v) },
  { key: 'lower', label: 'One lowercase letter (a-z)', test: (v) => /[a-z]/.test(v) },
  { key: 'num', label: 'One number (0-9)', test: (v) => /\d/.test(v) },
  { key: 'sym', label: 'One special character (! @ # $ % ...)', test: (v) => /[^A-Za-z0-9\s]/.test(v) },
  {
    key: 'common',
    label: 'No spaces or common words like password',
    test: (v) => !/\s/.test(v) && !/password|qwerty|12345|letmein/i.test(v),
  },
];

// returns the rules the password does not meet yet
export const passwordIssues = (v) => passwordRules.filter((r) => !r.test(v));

// 0 = weak, 1 = fair, 2 = good, 3 = strong
export const passwordStrength = (v) => {
  if (!v) return -1;
  const passed = passwordRules.filter((r) => r.test(v)).length;
  if (passed <= 3) return 0;
  if (passed === 4) return 1;
  if (passed === 5) return 2;
  return 3;
};
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Local-only account stored on the device (no server, works offline).
export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null); // { name, contact, id, password }
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    (async () => {
      let saved = await loadJSON(USER_KEY, null);
      // ignore an old PIN-style account from an earlier version
      if (saved && !saved.id) saved = null;
      const session = await loadJSON(SESSION_KEY, false);
      setUser(saved);
      setLoggedIn(!!saved && session === true);
      setReady(true);
    })();
  }, []);

  const register = async (name, contact, password) => {
    const account = { name: name.trim(), contact: contact.trim(), id: normalizeId(contact), password };
    await saveJSON(USER_KEY, account);
    await saveJSON(SESSION_KEY, true);
    setUser(account);
    setLoggedIn(true);
  };

  // returns an error message, or null when the login succeeds
  const login = async (contact, password) => {
    if (!user) return 'No account found. Please create one.';
    if (user.id !== normalizeId(contact) || user.password !== password) {
      return 'Wrong email/phone or password.';
    }
    await saveJSON(SESSION_KEY, true);
    setLoggedIn(true);
    return null;
  };

  const logout = async () => {
    await saveJSON(SESSION_KEY, false);
    setLoggedIn(false);
  };

  const resetAccount = async () => {
    await saveJSON(USER_KEY, null);
    await saveJSON(SESSION_KEY, false);
    setUser(null);
    setLoggedIn(false);
  };

  return (
    <AuthContext.Provider value={{ ready, user, loggedIn, register, login, logout, resetAccount }}>
      {children}
    </AuthContext.Provider>
  );
}