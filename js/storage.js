/**
 * storage.js
 * Persistensi localStorage, validasi skema, serta fitur Export/Import/Reset JSON.
 */
(function (global) {
  'use strict';

  const AppModules = (global.AppModules = global.AppModules || {});
  const Config = AppModules.Config;

  function normalizeState(raw) {
    const fallback = Config.createDefaultState();
    if (!raw || typeof raw !== 'object') {
      return fallback;
    }

    const rawPlayer = raw.player && typeof raw.player === 'object' ? raw.player : {};
    const rawStats = rawPlayer.stats && typeof rawPlayer.stats === 'object' ? rawPlayer.stats : {};
    const rawAvatar = raw.avatar && typeof raw.avatar === 'object' ? raw.avatar : {};

    const unlockedItems = Array.isArray(rawAvatar.unlockedItems)
      ? Array.from(new Set(['outfit_basic', 'acc_none', 'bg_forest'].concat(rawAvatar.unlockedItems)))
      : fallback.avatar.unlockedItems.slice();

    const quests = Array.isArray(raw.quests)
      ? raw.quests.filter(function (q) {
          return q && typeof q.id === 'string' && typeof q.title === 'string';
        }).map(function (q) {
          const cat = Config.QUEST_CATEGORIES[q.category] ? q.category : 'daily';
          const catMeta = Config.QUEST_CATEGORIES[cat];
          return {
            id: q.id,
            title: q.title,
            category: cat,
            xpReward: typeof q.xpReward === 'number' ? q.xpReward : catMeta.xp,
            coinReward: typeof q.coinReward === 'number' ? q.coinReward : catMeta.coins,
            completed: Boolean(q.completed),
            penaltyApplied: Boolean(q.penaltyApplied),
            dueDate: typeof q.dueDate === 'string' ? q.dueDate : '',
            createdAt: typeof q.createdAt === 'string' ? q.createdAt : new Date().toISOString()
          };
        })
      : [];

    const schedules = Array.isArray(raw.schedules)
      ? raw.schedules.filter(function (s) {
          return s && typeof s.id === 'string' && typeof s.title === 'string';
        }).map(function (s) {
          return {
            id: s.id,
            title: s.title,
            date: typeof s.date === 'string' ? s.date : Config.getLocalDateString(),
            startTime: typeof s.startTime === 'string' ? s.startTime : '09:00',
            endTime: typeof s.endTime === 'string' ? s.endTime : '10:00',
            type: Config.SCHEDULE_TYPES[s.type] ? s.type : 'study',
            linkedQuestId: typeof s.linkedQuestId === 'string' ? s.linkedQuestId : '',
            countedInStats: Boolean(s.countedInStats),
            penaltyApplied: Boolean(s.penaltyApplied)
          };
        })
      : [];

    const maxHp = Math.max(1, Number(rawPlayer.maxHp) || fallback.player.maxHp);
    const rawHp = typeof rawPlayer.hp === 'number' ? rawPlayer.hp : fallback.player.hp;

    return {
      player: {
        name: typeof rawPlayer.name === 'string' && rawPlayer.name.trim() ? rawPlayer.name.trim() : fallback.player.name,
        level: Math.max(1, Number(rawPlayer.level) || 1),
        currentXp: Math.max(0, Number(rawPlayer.currentXp) || 0),
        coins: Math.max(0, Number(rawPlayer.coins) || 0),
        hp: Math.min(maxHp, Math.max(0, rawHp)),
        maxHp: maxHp,
        streakDays: Math.max(0, Number(rawPlayer.streakDays) || 0),
        lastActiveDate: typeof rawPlayer.lastActiveDate === 'string' ? rawPlayer.lastActiveDate : '',
        lastPenaltyCheckDate: typeof rawPlayer.lastPenaltyCheckDate === 'string' ? rawPlayer.lastPenaltyCheckDate : '',
        unlockedBadges: Array.isArray(rawPlayer.unlockedBadges) ? rawPlayer.unlockedBadges.slice() : [],
        penaltyLog: Array.isArray(rawPlayer.penaltyLog) ? rawPlayer.penaltyLog.slice(0, 15) : [],
        stats: {
          totalQuestsCompleted: Math.max(0, Number(rawStats.totalQuestsCompleted) || 0),
          totalStudyMinutes: Math.max(0, Number(rawStats.totalStudyMinutes) || 0)
        }
      },
      avatar: {
        skinColor: typeof rawAvatar.skinColor === 'string' ? rawAvatar.skinColor : fallback.avatar.skinColor,
        hairStyle: typeof rawAvatar.hairStyle === 'string' ? rawAvatar.hairStyle : fallback.avatar.hairStyle,
        hairColor: typeof rawAvatar.hairColor === 'string' ? rawAvatar.hairColor : fallback.avatar.hairColor,
        outfit: typeof rawAvatar.outfit === 'string' ? rawAvatar.outfit : fallback.avatar.outfit,
        accessory: typeof rawAvatar.accessory === 'string' ? rawAvatar.accessory : fallback.avatar.accessory,
        background: typeof rawAvatar.background === 'string' ? rawAvatar.background : fallback.avatar.background,
        unlockedItems: unlockedItems
      },
      quests: quests,
      schedules: schedules
    };
  }

  function getUserStorageKey(userId) {
    const safeId = userId && typeof userId === 'string' ? userId : 'guest';
    return Config.STORAGE_KEY + '_' + safeId;
  }

  function migrateLegacyStateToGuest() {
    try {
      const legacy = global.localStorage.getItem(Config.STORAGE_KEY);
      const guestKey = getUserStorageKey('guest');
      if (legacy && !global.localStorage.getItem(guestKey)) {
        global.localStorage.setItem(guestKey, legacy);
      }
    } catch (err) {
      /* Abaikan jika akses localStorage dibatasi */
    }
  }

  function loadState(userId, defaultPlayerName) {
    if (!userId || userId === 'guest') {
      migrateLegacyStateToGuest();
    }
    const key = getUserStorageKey(userId);
    try {
      const serialized = global.localStorage.getItem(key);
      if (!serialized) {
        const initial = Config.createDefaultState();
        if (defaultPlayerName) {
          initial.player.name = defaultPlayerName;
        }
        saveState(initial, userId);
        return initial;
      }
      const parsed = JSON.parse(serialized);
      return normalizeState(parsed);
    } catch (err) {
      console.warn('Gagal memuat state dari localStorage, memakai default:', err);
      const fallback = Config.createDefaultState();
      if (defaultPlayerName) {
        fallback.player.name = defaultPlayerName;
      }
      return fallback;
    }
  }

  function saveState(state, userId) {
    const key = getUserStorageKey(userId);
    try {
      global.localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error('Gagal menyimpan state ke localStorage:', err);
      return false;
    }
  }

  function resetState(userId, defaultPlayerName) {
    const fresh = Config.createDefaultState();
    if (defaultPlayerName) {
      fresh.player.name = defaultPlayerName;
    }
    saveState(fresh, userId);
    return fresh;
  }

  function exportState(state, usernameLabel) {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const suffix = usernameLabel ? '-' + usernameLabel.replace(/[^a-z0-9_-]/gi, '') : '';
    link.href = url;
    link.download = 'gamified-learning-backup' + suffix + '-' + Config.getLocalDateString() + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function validateImportedPayload(parsed) {
    if (!parsed || typeof parsed !== 'object') {
      return false;
    }
    return Boolean(
      parsed.player &&
      parsed.avatar &&
      Array.isArray(parsed.quests) &&
      Array.isArray(parsed.schedules)
    );
  }

  function importStateFromFile(file, userId) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error('File tidak dipilih.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = function (event) {
        try {
          const parsed = JSON.parse(String(event.target.result));
          if (!validateImportedPayload(parsed)) {
            reject(new Error('Format JSON tidak sesuai skema Gamified Learning.'));
            return;
          }
          const normalized = normalizeState(parsed);
          saveState(normalized, userId);
          resolve(normalized);
        } catch (err) {
          reject(new Error('File JSON tidak valid atau rusak.'));
        }
      };
      reader.onerror = function () {
        reject(new Error('Gagal membaca file.'));
      };
      reader.readAsText(file);
    });
  }

  AppModules.Storage = {
    getUserStorageKey: getUserStorageKey,
    loadState: loadState,
    saveState: saveState,
    resetState: resetState,
    exportState: exportState,
    importStateFromFile: importStateFromFile,
    normalizeState: normalizeState
  };
})(window);
