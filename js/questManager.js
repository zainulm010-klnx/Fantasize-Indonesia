/**
 * questManager.js
 * Logika CRUD quest, kalkulasi XP/Koin/Level-Up, Daily Streak, dan pembukaan Badge.
 */
(function (global) {
  'use strict';

  const AppModules = (global.AppModules = global.AppModules || {});
  const Config = AppModules.Config;

  function getXpForNextLevel(level) {
    return Math.max(1, level) * Config.XP_PER_LEVEL_MULTIPLIER;
  }

  function getPlayerTitle(level) {
    if (level >= 12) return 'Grandmaster Sage';
    if (level >= 8) return 'Arcane Researcher';
    if (level >= 5) return 'Knowledge Ranger';
    if (level >= 3) return 'Code Apprentice';
    return 'Novice Scholar';
  }

  function applyXpLoss(player, amount) {
    let remaining = Math.max(0, amount);
    while (remaining > 0) {
      if (player.currentXp >= remaining) {
        player.currentXp -= remaining;
        remaining = 0;
      } else if (player.level > 1) {
        remaining -= player.currentXp;
        player.level -= 1;
        player.currentXp = getXpForNextLevel(player.level);
      } else {
        player.currentXp = 0;
        remaining = 0;
      }
    }
  }

  function healPlayer(state, amount) {
    const player = state.player;
    const before = player.hp;
    player.hp = Math.min(player.maxHp, player.hp + Math.max(0, amount));
    return player.hp - before;
  }

  function recordPenaltyEntry(player, entry) {
    if (!Array.isArray(player.penaltyLog)) {
      player.penaltyLog = [];
    }
    player.penaltyLog.unshift(entry);
    if (player.penaltyLog.length > 15) {
      player.penaltyLog.length = 15;
    }
  }

  function applyPenaltyDamage(state, reason, hpLoss, xpLoss, coinLoss) {
    const player = state.player;
    const today = Config.getLocalDateString();

    const actualCoinsLost = Math.min(player.coins, coinLoss);
    player.coins -= actualCoinsLost;
    applyXpLoss(player, xpLoss);
    player.hp = Math.max(0, player.hp - hpLoss);

    recordPenaltyEntry(player, {
      id: 'pen_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      reason: reason,
      hpDelta: -hpLoss,
      xpDelta: -xpLoss,
      coinDelta: -actualCoinsLost,
      date: today
    });

    let fallenTriggered = false;
    if (player.hp <= 0) {
      fallenTriggered = true;
      const fallenRule = Config.PENALTY_RULES.fallen;
      const fallenCoinsLost = Math.min(player.coins, fallenRule.coins);
      player.coins -= fallenCoinsLost;
      player.currentXp = 0;
      player.hp = fallenRule.reviveHp;

      recordPenaltyEntry(player, {
        id: 'pen_fallen_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        reason: 'Avatar kelelahan (HP 0)! Energi bangkit ke ' + fallenRule.reviveHp + ' HP',
        hpDelta: fallenRule.reviveHp,
        xpDelta: 0,
        coinDelta: -fallenCoinsLost,
        date: today
      });
    }

    return {
      fallenTriggered: fallenTriggered
    };
  }

  function getDayDiff(fromDateStr, toDateStr) {
    const a = fromDateStr.split('-').map(Number);
    const b = toDateStr.split('-').map(Number);
    const utcA = Date.UTC(a[0], a[1] - 1, a[2]);
    const utcB = Date.UTC(b[0], b[1] - 1, b[2]);
    return Math.round((utcB - utcA) / 86400000);
  }

  function evaluatePenalties(state) {
    const player = state.player;
    const today = Config.getLocalDateString();
    const yesterday = Config.addDaysToLocalDate(today, -1);
    const rules = Config.PENALTY_RULES;

    let appliedCount = 0;
    let totalHpLost = 0;
    let totalXpLost = 0;
    let totalCoinsLost = 0;
    let fallenTriggered = false;
    const reasons = [];

    /* 1. Penalti Daily Streak terputus (maks 1x per hari) */
    if (
      player.lastActiveDate &&
      player.lastActiveDate < yesterday &&
      player.lastPenaltyCheckDate !== today
    ) {
      const missedDays = Math.min(
        rules.streakBroken.maxMissedDays,
        Math.max(1, getDayDiff(player.lastActiveDate, yesterday))
      );
      const hpLoss = missedDays * rules.streakBroken.hpPerDay;
      const xpLoss = rules.streakBroken.xp;
      const coinLoss = rules.streakBroken.coins;
      const res = applyPenaltyDamage(
        state,
        'Target harian terlewat (' + missedDays + ' hari)',
        hpLoss,
        xpLoss,
        coinLoss
      );
      player.streakDays = 0;
      appliedCount += 1;
      totalHpLost += hpLoss;
      totalXpLost += xpLoss;
      totalCoinsLost += coinLoss;
      if (res.fallenTriggered) fallenTriggered = true;
      reasons.push('Streak harian terputus');
    }
    player.lastPenaltyCheckDate = today;

    /* 2. Penalti Quest melewati tenggat */
    state.quests.forEach(function (q) {
      if (!q.completed && q.dueDate && q.dueDate < today && !q.penaltyApplied) {
        const qRule = rules.overdueQuest[q.category] || rules.overdueQuest.daily;
        q.penaltyApplied = true;
        const res = applyPenaltyDamage(
          state,
          'Quest terlewat tenggat: ' + q.title,
          qRule.hp,
          qRule.xp,
          qRule.coins
        );
        appliedCount += 1;
        totalHpLost += qRule.hp;
        totalXpLost += qRule.xp;
        totalCoinsLost += qRule.coins;
        if (res.fallenTriggered) fallenTriggered = true;
        reasons.push('Quest "' + q.title + '" terlewat');
      }
    });

    /* 3. Penalti Jadwal hari sebelumnya yang tidak dicatat */
    state.schedules.forEach(function (s) {
      if (s.date && s.date < today && !s.countedInStats && !s.penaltyApplied) {
        const sRule = rules.missedSchedule;
        s.penaltyApplied = true;
        const res = applyPenaltyDamage(
          state,
          'Jadwal belajar terlewat: ' + s.title,
          sRule.hp,
          sRule.xp,
          sRule.coins
        );
        appliedCount += 1;
        totalHpLost += sRule.hp;
        totalXpLost += sRule.xp;
        totalCoinsLost += sRule.coins;
        if (res.fallenTriggered) fallenTriggered = true;
        reasons.push('Jadwal "' + s.title + '" terlewat');
      }
    });

    return {
      appliedCount: appliedCount,
      totalHpLost: totalHpLost,
      totalXpLost: totalXpLost,
      totalCoinsLost: totalCoinsLost,
      fallenTriggered: fallenTriggered,
      reasons: reasons
    };
  }

  function useRecoveryPotion(state) {
    const player = state.player;
    const potion = Config.PENALTY_RULES.potion;
    if (player.hp >= player.maxHp) {
      return { ok: false, message: 'HP Avatar sudah penuh!' };
    }
    if (player.coins < potion.cost) {
      return { ok: false, message: 'Koin belum cukup (butuh ' + potion.cost + ' koin).' };
    }
    player.coins -= potion.cost;
    const healed = healPlayer(state, potion.healAmount);
    return {
      ok: true,
      healed: healed,
      message: 'Ramuan digunakan! +' + healed + ' HP dipulihkan.'
    };
  }

  function syncStreakOnLoad(state) {
    const today = Config.getLocalDateString();
    const yesterday = Config.addDaysToLocalDate(today, -1);
    const last = state.player.lastActiveDate;

    if (!last) {
      state.player.streakDays = 0;
      return;
    }

    if (last !== today && last !== yesterday && last < yesterday) {
      state.player.streakDays = 0;
    }
  }

  function updateStreakOnQuestComplete(state) {
    const today = Config.getLocalDateString();
    const yesterday = Config.addDaysToLocalDate(today, -1);
    const last = state.player.lastActiveDate;

    if (last === today) {
      return false;
    }

    if (last === yesterday) {
      state.player.streakDays += 1;
    } else {
      state.player.streakDays = 1;
    }
    state.player.lastActiveDate = today;
    return true;
  }

  function evaluateBadges(state) {
    const unlocked = state.player.unlockedBadges;
    const newlyUnlocked = [];

    function unlockIf(condition, badgeId) {
      if (condition && unlocked.indexOf(badgeId) === -1) {
        unlocked.push(badgeId);
        const badgeObj = Config.BADGES.find(function (b) {
          return b.id === badgeId;
        });
        if (badgeObj) {
          newlyUnlocked.push(badgeObj);
        }
      }
    }

    const hasCompletedBoss = state.quests.some(function (q) {
      return q.category === 'boss' && q.completed;
    });

    unlockIf(state.player.stats.totalQuestsCompleted >= 1, 'badge_first_step');
    unlockIf(state.player.streakDays >= 3, 'badge_streak_3');
    unlockIf(state.player.streakDays >= 7, 'badge_streak_7');
    unlockIf(hasCompletedBoss, 'badge_boss_slayer');
    unlockIf(state.player.level >= 5, 'badge_level_5');
    unlockIf(state.player.stats.totalStudyMinutes >= 300, 'badge_focus_5h');

    return newlyUnlocked;
  }

  function addQuest(state, payload) {
    const categoryKey = Config.QUEST_CATEGORIES[payload.category] ? payload.category : 'daily';
    const catMeta = Config.QUEST_CATEGORIES[categoryKey];
    const quest = {
      id: 'q_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      title: payload.title.trim(),
      category: categoryKey,
      xpReward: catMeta.xp,
      coinReward: catMeta.coins,
      completed: false,
      penaltyApplied: false,
      dueDate: payload.dueDate || '',
      createdAt: new Date().toISOString()
    };
    state.quests.unshift(quest);
    return quest;
  }

  function updateQuest(state, questId, payload) {
    const quest = state.quests.find(function (q) {
      return q.id === questId;
    });
    if (!quest) return null;

    const categoryKey = Config.QUEST_CATEGORIES[payload.category] ? payload.category : quest.category;
    const catMeta = Config.QUEST_CATEGORIES[categoryKey];

    quest.title = payload.title.trim();
    quest.category = categoryKey;
    quest.dueDate = payload.dueDate || '';
    if (!quest.dueDate || quest.dueDate >= Config.getLocalDateString()) {
      quest.penaltyApplied = false;
    }

    if (!quest.completed) {
      quest.xpReward = catMeta.xp;
      quest.coinReward = catMeta.coins;
    }

    return quest;
  }

  function deleteQuest(state, questId) {
    state.quests = state.quests.filter(function (q) {
      return q.id !== questId;
    });
    state.schedules.forEach(function (s) {
      if (s.linkedQuestId === questId) {
        s.linkedQuestId = '';
      }
    });
  }

  function toggleQuestCompletion(state, questId) {
    const quest = state.quests.find(function (q) {
      return q.id === questId;
    });
    if (!quest) return null;

    const player = state.player;
    const catMeta = Config.QUEST_CATEGORIES[quest.category] || Config.QUEST_CATEGORIES.daily;
    const hpHeal = catMeta.hpHeal || 10;

    if (!quest.completed) {
      quest.completed = true;
      player.currentXp += quest.xpReward;
      player.coins += quest.coinReward;
      player.stats.totalQuestsCompleted += 1;
      const hpDelta = healPlayer(state, hpHeal);

      const startLevel = player.level;
      while (player.currentXp >= getXpForNextLevel(player.level)) {
        player.currentXp -= getXpForNextLevel(player.level);
        player.level += 1;
      }

      const streakUpdated = updateStreakOnQuestComplete(state);
      const newBadges = evaluateBadges(state);

      return {
        completed: true,
        quest: quest,
        xpDelta: quest.xpReward,
        coinsDelta: quest.coinReward,
        hpDelta: hpDelta,
        leveledUp: player.level > startLevel,
        newLevel: player.level,
        streakUpdated: streakUpdated,
        newBadges: newBadges
      };
    }

    /* Membatalkan status selesai dengan pengurangan aman */
    quest.completed = false;
    player.coins = Math.max(0, player.coins - quest.coinReward);
    player.stats.totalQuestsCompleted = Math.max(0, player.stats.totalQuestsCompleted - 1);
    player.hp = Math.max(1, player.hp - hpHeal);
    applyXpLoss(player, quest.xpReward);

    return {
      completed: false,
      quest: quest,
      xpDelta: -quest.xpReward,
      coinsDelta: -quest.coinReward,
      hpDelta: -hpHeal,
      leveledUp: false,
      newLevel: player.level,
      streakUpdated: false,
      newBadges: []
    };
  }

  AppModules.QuestManager = {
    getXpForNextLevel: getXpForNextLevel,
    getPlayerTitle: getPlayerTitle,
    healPlayer: healPlayer,
    evaluatePenalties: evaluatePenalties,
    useRecoveryPotion: useRecoveryPotion,
    syncStreakOnLoad: syncStreakOnLoad,
    evaluateBadges: evaluateBadges,
    addQuest: addQuest,
    updateQuest: updateQuest,
    deleteQuest: deleteQuest,
    toggleQuestCompletion: toggleQuestCompletion
  };
})(window);
