/**
 * auth.js
 * Sistem registrasi, login, logout, mode tamu, dan isolasi akun multi-user di sisi klien.
 */
(function (global) {
  'use strict';

  const AppModules = (global.AppModules = global.AppModules || {});
  const Config = AppModules.Config;
  const Storage = AppModules.Storage;

  /* Fallback SHA-256 murni JS agar hashing bekerja baik di HTTPS, localhost, maupun file:// */
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }

    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    const result = [];
    const asciiBitLength = ascii.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};

    for (let candidate = 2; primeCounter < 64; candidate += 1) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) {
          isComposite[i] = candidate;
        }
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        primeCounter += 1;
      }
    }

    let padded = ascii + '\x80';
    while ((padded.length % 64) - 56) padded += '\x00';
    for (let i = 0; i < padded.length; i += 1) {
      const j = padded.charCodeAt(i);
      result[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    result[result.length] = (asciiBitLength / maxWord) | 0;
    result[result.length] = asciiBitLength;

    for (let j = 0; j < result.length; ) {
      const w = result.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i += 1) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i += 1) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }

    let hex = '';
    for (let i = 0; i < 8; i += 1) {
      for (let j = 3; j >= 0; j -= 1) {
        const b = (hash[i] >> (j * 8)) & 255;
        hex += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return hex;
  }

  async function hashPassword(salt, password) {
    const input = salt + ':' + password;
    if (global.crypto && global.crypto.subtle && global.TextEncoder) {
      try {
        const encoded = new global.TextEncoder().encode(input);
        const buffer = await global.crypto.subtle.digest('SHA-256', encoded);
        return Array.from(new Uint8Array(buffer))
          .map(function (b) {
            return b.toString(16).padStart(2, '0');
          })
          .join('');
      } catch (err) {
        /* Fallback ke JS SHA-256 jika konteks tidak aman */
      }
    }
    const utf8 = unescape(encodeURIComponent(input));
    return sha256Fallback(utf8);
  }

  function generateSalt() {
    if (global.crypto && global.crypto.getRandomValues) {
      const arr = new Uint8Array(12);
      global.crypto.getRandomValues(arr);
      return Array.from(arr)
        .map(function (b) {
          return b.toString(16).padStart(2, '0');
        })
        .join('');
    }
    return String(Date.now()) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function loadUsers() {
    try {
      const raw = global.localStorage.getItem(Config.AUTH_USERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveUsers(users) {
    global.localStorage.setItem(Config.AUTH_USERS_KEY, JSON.stringify(users));
  }

  function saveSession(session) {
    global.localStorage.setItem(Config.AUTH_SESSION_KEY, JSON.stringify(session));
  }

  function getCurrentSession() {
    try {
      const raw = global.localStorage.getItem(Config.AUTH_SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.userId) return null;
      if (session.isGuest) return session;

      const users = loadUsers();
      const exists = users.some(function (u) {
        return u.id === session.userId;
      });
      return exists ? session : null;
    } catch (err) {
      return null;
    }
  }

  function logout() {
    try {
      global.localStorage.removeItem(Config.AUTH_SESSION_KEY);
    } catch (err) {
      /* Abaikan */
    }
  }

  function loginAsGuest() {
    const session = {
      userId: 'guest',
      username: 'tamu',
      displayName: 'Petualang Tamu',
      email: '',
      isGuest: true,
      loggedInAt: new Date().toISOString()
    };
    saveSession(session);
    return session;
  }

  async function register(payload) {
    const displayName = String(payload.displayName || '').trim();
    const username = String(payload.username || '').trim().toLowerCase();
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const confirmPassword = String(payload.confirmPassword || '');

    if (displayName.length < 2 || displayName.length > 28) {
      return { ok: false, message: 'Nama karakter harus antara 2–28 karakter.' };
    }
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      return { ok: false, message: 'Username harus 3–20 karakter (huruf kecil, angka, atau _).' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, message: 'Format email tidak valid.' };
    }
    if (password.length < 6) {
      return { ok: false, message: 'Kata sandi minimal 6 karakter.' };
    }
    if (password !== confirmPassword) {
      return { ok: false, message: 'Konfirmasi kata sandi tidak cocok.' };
    }

    const users = loadUsers();
    const duplicate = users.find(function (u) {
      return u.username === username || u.email === email;
    });
    if (duplicate) {
      return {
        ok: false,
        message: duplicate.username === username
          ? 'Username sudah digunakan oleh player lain.'
          : 'Email sudah terdaftar.'
      };
    }

    const userId = 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    const salt = generateSalt();
    const passwordHash = await hashPassword(salt, password);

    const newUser = {
      id: userId,
      username: username,
      email: email,
      displayName: displayName,
      salt: salt,
      passwordHash: passwordHash,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    /* Inisialisasi data game terisolasi untuk player baru */
    Storage.loadState(userId, displayName);

    const session = {
      userId: userId,
      username: username,
      displayName: displayName,
      email: email,
      isGuest: false,
      loggedInAt: new Date().toISOString()
    };
    saveSession(session);

    return { ok: true, session: session };
  }

  async function login(payload) {
    const identifier = String(payload.identifier || '').trim().toLowerCase();
    const password = String(payload.password || '');

    if (!identifier || !password) {
      return { ok: false, message: 'Masukkan username/email dan kata sandi.' };
    }

    const users = loadUsers();
    const user = users.find(function (u) {
      return u.username === identifier || u.email === identifier;
    });

    if (!user) {
      return { ok: false, message: 'Akun tidak ditemukan. Silakan periksa kembali atau daftar.' };
    }

    const attemptHash = await hashPassword(user.salt, password);
    if (attemptHash !== user.passwordHash) {
      return { ok: false, message: 'Kata sandi salah.' };
    }

    const session = {
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      isGuest: false,
      loggedInAt: new Date().toISOString()
    };
    saveSession(session);

    return { ok: true, session: session };
  }

  function updateDisplayName(userId, newName) {
    const clean = String(newName || '').trim();
    if (!clean) return;

    const session = getCurrentSession();
    if (session && session.userId === userId) {
      session.displayName = clean;
      saveSession(session);
    }

    if (userId === 'guest') return;
    const users = loadUsers();
    const target = users.find(function (u) {
      return u.id === userId;
    });
    if (target) {
      target.displayName = clean;
      saveUsers(users);
    }
  }

  AppModules.Auth = {
    getCurrentSession: getCurrentSession,
    register: register,
    login: login,
    loginAsGuest: loginAsGuest,
    logout: logout,
    updateDisplayName: updateDisplayName
  };
})(window);
