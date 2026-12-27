import React, { createContext, useContext, useEffect, useState } from 'react';
import * as Crypto from 'expo-crypto';
import { loadJSON, saveJSON } from '../utils/storage';

const USER_KEY = 'lbc:user';
const SESSION_KEY = 'lbc:session';

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isPhone = (v) => /^(?:\+94|0)?\d{9}$/.test(v.replace(/[\s-]/g, ''));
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

// ---- Password hashing -------------------------------------------------
// We never store the password itself. We store a random salt and the
// SHA-256 hash of (salt + password), repeated many times to slow guessing.
const HASH_ROUNDS = 1000;

const toHex = (bytes) => Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');

const makeSalt = async () => toHex(await Crypto.getRandomBytesAsync(16));

const hashPassword = async (password, salt) => {
  const sha = Crypto.CryptoDigestAlgorithm.SHA256;
  let h = await Crypto.digestStringAsync(sha, salt + password);
  for (let i = 1; i < HASH_ROUNDS; i++) {
    h = await Crypto.digestStringAsync(sha, h + salt + password);
  }
  return h;
};

// compares two strings without stopping at the first difference
const safeEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null); // { name, contact, id, salt, hash }
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    (async () => {
      let saved = await loadJSON(USER_KEY, null);
      if (saved && !saved.id) saved = null;
      const session = await loadJSON(SESSION_KEY, false);
      setUser(saved);
      setLoggedIn(!!saved && session === true);
      setReady(true);
    })();
  }, []);

  const register = async (name, contact, password) => {
    const salt = await makeSalt();
    const hash = await hashPassword(password, salt);
    const account = { name: name.trim(), contact: contact.trim(), id: normalizeId(contact), salt, hash };
    await saveJSON(USER_KEY, account);
    await saveJSON(SESSION_KEY, true);
    setUser(account);
    setLoggedIn(true);
  };

  // returns an error message, or null when the login succeeds
  const login = async (contact, password) => {
    const wrong = 'Wrong email/phone or password.';
    if (!user) return 'No account found. Please create one.';
    if (user.id !== normalizeId(contact)) return wrong;

    let ok = false;
    if (user.hash) {
      ok = safeEqual(await hashPassword(password, user.salt), user.hash);
    } else if (user.password) {
      // account saved by an older version with a plain-text password:
      // check it once, then upgrade it to a salted hash
      ok = user.password === password;
      if (ok) {
        const salt = await makeSalt();
        const upgraded = {
          name: user.name,
          contact: user.contact,
          id: user.id,
          salt,
          hash: await hashPassword(password, salt),
        };
        await saveJSON(USER_KEY, upgraded);
        setUser(upgraded);
      }
    }
    if (!ok) return wrong;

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