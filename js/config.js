/**
 * config.js
 * Konstanta game, formula XP, katalog kosmetik avatar, daftar badge, dan default state.
 */
(function (global) {
  'use strict';

  const AppModules = (global.AppModules = global.AppModules || {});

  const STORAGE_KEY = 'gamified_learning_state_v1';
  const AUTH_USERS_KEY = 'gamified_learning_users_v1';
  const AUTH_SESSION_KEY = 'gamified_learning_session_v1';
  const XP_PER_LEVEL_MULTIPLIER = 100;

  const QUEST_CATEGORIES = {
    daily: {
      id: 'daily',
      label: 'Daily Quest',
      shortLabel: 'Daily',
      xp: 20,
      coins: 10,
      hpHeal: 10
    },
    main: {
      id: 'main',
      label: 'Main Quest',
      shortLabel: 'Main',
      xp: 50,
      coins: 25,
      hpHeal: 20
    },
    boss: {
      id: 'boss',
      label: 'Boss / Milestone',
      shortLabel: 'Boss',
      xp: 150,
      coins: 80,
      hpHeal: 35
    }
  };

  const PENALTY_RULES = {
    overdueQuest: {
      daily: { hp: 15, xp: 10, coins: 5 },
      main: { hp: 25, xp: 20, coins: 10 },
      boss: { hp: 35, xp: 40, coins: 20 }
    },
    missedSchedule: {
      hp: 10,
      xp: 5,
      coins: 5
    },
    streakBroken: {
      hpPerDay: 15,
      maxMissedDays: 3,
      xp: 10,
      coins: 10
    },
    fallen: {
      coins: 25,
      reviveHp: 30
    },
    potion: {
      cost: 30,
      healAmount: 40
    },
    scheduleHeal: 10
  };

  const SCHEDULE_TYPES = {
    study: 'Belajar Mandiri',
    class: 'Kelas / Kuliah',
    practice: 'Praktik / Latihan',
    exam: 'Ujian / Evaluasi'
  };

  const AVATAR_CATALOG = {
    skinColors: [
      { id: 'skin_1', name: 'Persik Hangat', hex: '#f5cba7' },
      { id: 'skin_2', name: 'Cerahkan', hex: '#fdebd0' },
      { id: 'skin_3', name: 'Sawo Terang', hex: '#e0ac69' },
      { id: 'skin_4', name: 'Sawo Matang', hex: '#c68642' },
      { id: 'skin_5', name: 'Cokelat Dalam', hex: '#8d5524' },
      { id: 'skin_6', name: 'Kuning Langsat', hex: '#f1c27d' }
    ],
    hairColors: [
      { id: 'hc_1', name: 'Slate Gelap', hex: '#2c3e50' },
      { id: 'hc_2', name: 'Hitam Pekat', hex: '#141824' },
      { id: 'hc_3', name: 'Cokelat Kayu', hex: '#7f4f24' },
      { id: 'hc_4', name: 'Kastanye', hex: '#b45309' },
      { id: 'hc_5', name: 'Merah Rubi', hex: '#dc2626' },
      { id: 'hc_6', name: 'Indigo Sihir', hex: '#6366f1' },
      { id: 'hc_7', name: 'Perak Bulan', hex: '#e2e8f0' }
    ],
    hairStyles: [
      { id: 'hair_short', name: 'Pendek Rapi' },
      { id: 'hair_spiky', name: 'Spiky Petualang' },
      { id: 'hair_long', name: 'Panjang Terurai' },
      { id: 'hair_bob', name: 'Bob Klasik' },
      { id: 'hair_curly', name: 'Keriting Mengembang' }
    ],
    background: [
      { id: 'bg_forest', name: 'Hutan Penjelajah', price: 0, minLevel: 1 },
      { id: 'bg_study', name: 'Ruang Belajar', price: 30, minLevel: 1 },
      { id: 'bg_library', name: 'Perpustakaan Klasik', price: 60, minLevel: 1 },
      { id: 'bg_space', name: 'Observatorium Malam', price: 120, minLevel: 2 }
    ],
    outfit: [
      { id: 'outfit_basic', name: 'Kaos Pemula', price: 0, minLevel: 1 },
      { id: 'outfit_coder', name: 'Jaket Coder', price: 50, minLevel: 1 },
      { id: 'outfit_scholar', name: 'Jubah Peneliti', price: 100, minLevel: 2 },
      { id: 'outfit_mage', name: 'Jubah Penyihir Ilmu', price: 180, minLevel: 3 }
    ],
    accessory: [
      { id: 'acc_none', name: 'Tanpa Aksesori', price: 0, minLevel: 1 },
      { id: 'acc_glasses', name: 'Kacamata Fokus', price: 40, minLevel: 1 },
      { id: 'acc_headphones', name: 'Headphone Lo-Fi', price: 75, minLevel: 1 },
      { id: 'acc_grad_cap', name: 'Topi Wisuda', price: 150, minLevel: 2 },
      { id: 'acc_crown', name: 'Mahkota Cendekia', price: 250, minLevel: 5 }
    ]
  };

  const BADGES = [
    {
      id: 'badge_first_step',
      name: 'First Step',
      iconClass: 'fi fi-sr-seedling',
      description: 'Selesaikan 1 quest pertama'
    },
    {
      id: 'badge_streak_3',
      name: 'Consistent Scholar',
      iconClass: 'fi fi-sr-flame',
      description: 'Daily Streak 3 hari'
    },
    {
      id: 'badge_streak_7',
      name: 'Flame Keeper',
      iconClass: 'fi fi-sr-bolt',
      description: 'Daily Streak 7 hari'
    },
    {
      id: 'badge_boss_slayer',
      name: 'Boss Slayer',
      iconClass: 'fi fi-sr-trophy',
      description: 'Selesaikan 1 Boss Quest'
    },
    {
      id: 'badge_level_5',
      name: 'Level 5 Adventurer',
      iconClass: 'fi fi-sr-crown',
      description: 'Capai Level 5'
    },
    {
      id: 'badge_focus_5h',
      name: 'Deep Focus',
      iconClass: 'fi fi-sr-hourglass-end',
      description: 'Catat 5 jam belajar'
    }
  ];

  function getLocalDateString(dateObj) {
    const d = dateObj || new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function addDaysToLocalDate(dateStr, days) {
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
    return getLocalDateString(dt);
  }

  function createDefaultState() {
    const today = getLocalDateString();
    const twoDaysLater = addDaysToLocalDate(today, 2);

    return {
      player: {
        name: 'Petualang Kode',
        level: 1,
        currentXp: 40,
        coins: 50,
        hp: 100,
        maxHp: 100,
        streakDays: 1,
        lastActiveDate: today,
        lastPenaltyCheckDate: today,
        unlockedBadges: ['badge_first_step'],
        penaltyLog: [],
        stats: {
          totalQuestsCompleted: 1,
          totalStudyMinutes: 90
        }
      },
      avatar: {
        skinColor: '#f5cba7',
        hairStyle: 'hair_short',
        hairColor: '#2c3e50',
        outfit: 'outfit_basic',
        accessory: 'acc_none',
        background: 'bg_forest',
        unlockedItems: ['outfit_basic', 'acc_none', 'bg_forest']
      },
      quests: [
        {
          id: 'q_starter_1',
          title: 'Menyelesaikan Modul Dasar HTML & CSS',
          category: 'main',
          xpReward: QUEST_CATEGORIES.main.xp,
          coinReward: QUEST_CATEGORIES.main.coins,
          completed: false,
          penaltyApplied: false,
          dueDate: twoDaysLater,
          createdAt: new Date().toISOString()
        },
        {
          id: 'q_starter_2',
          title: 'Latihan 5 Soal Logika JavaScript',
          category: 'daily',
          xpReward: QUEST_CATEGORIES.daily.xp,
          coinReward: QUEST_CATEGORIES.daily.coins,
          completed: true,
          penaltyApplied: false,
          dueDate: today,
          createdAt: new Date().toISOString()
        }
      ],
      schedules: [
        {
          id: 's_starter_1',
          title: 'Sesi Praktik Layouting',
          date: today,
          startTime: '15:00',
          endTime: '16:30',
          type: 'study',
          linkedQuestId: 'q_starter_1',
          countedInStats: false,
          penaltyApplied: false
        }
      ]
    };
  }

  AppModules.Config = {
    STORAGE_KEY: STORAGE_KEY,
    AUTH_USERS_KEY: AUTH_USERS_KEY,
    AUTH_SESSION_KEY: AUTH_SESSION_KEY,
    XP_PER_LEVEL_MULTIPLIER: XP_PER_LEVEL_MULTIPLIER,
    QUEST_CATEGORIES: QUEST_CATEGORIES,
    PENALTY_RULES: PENALTY_RULES,
    SCHEDULE_TYPES: SCHEDULE_TYPES,
    AVATAR_CATALOG: AVATAR_CATALOG,
    BADGES: BADGES,
    getLocalDateString: getLocalDateString,
    addDaysToLocalDate: addDaysToLocalDate,
    createDefaultState: createDefaultState
  };
})(window);
