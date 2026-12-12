/**
 * scheduleManager.js
 * Logika manajemen jadwal harian/mingguan, penentuan status waktu, dan pencatatan fokus belajar.
 */
(function (global) {
  'use strict';

  const AppModules = (global.AppModules = global.AppModules || {});
  const Config = AppModules.Config;

  function parseTimeToMinutes(timeStr) {
    if (!timeStr || timeStr.indexOf(':') === -1) return 0;
    const parts = timeStr.split(':').map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }

  function getDurationMinutes(startTime, endTime) {
    const diff = parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime);
    return diff > 0 ? diff : 0;
  }

  function getScheduleStatus(schedule, nowDate) {
    const now = nowDate || new Date();
    const todayStr = Config.getLocalDateString(now);

    if (schedule.date < todayStr) {
      return 'completed';
    }
    if (schedule.date > todayStr) {
      return 'upcoming';
    }

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const startMinutes = parseTimeToMinutes(schedule.startTime);
    const endMinutes = parseTimeToMinutes(schedule.endTime);

    if (currentMinutes < startMinutes) {
      return 'upcoming';
    }
    if (currentMinutes >= endMinutes) {
      return 'completed';
    }
    return 'ongoing';
  }

  function sortSchedules(schedules) {
    return schedules.slice().sort(function (a, b) {
      if (a.date !== b.date) {
        return a.date < b.date ? -1 : 1;
      }
      if (a.startTime !== b.startTime) {
        return a.startTime < b.startTime ? -1 : 1;
      }
      return a.endTime < b.endTime ? -1 : 1;
    });
  }

  function addSchedule(state, payload) {
    const schedule = {
      id: 's_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      title: payload.title.trim(),
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      type: Config.SCHEDULE_TYPES[payload.type] ? payload.type : 'study',
      linkedQuestId: payload.linkedQuestId || '',
      countedInStats: false,
      penaltyApplied: false
    };
    state.schedules.push(schedule);
    return schedule;
  }

  function updateSchedule(state, scheduleId, payload) {
    const item = state.schedules.find(function (s) {
      return s.id === scheduleId;
    });
    if (!item) return null;

    item.title = payload.title.trim();
    item.date = payload.date;
    item.startTime = payload.startTime;
    item.endTime = payload.endTime;
    item.type = Config.SCHEDULE_TYPES[payload.type] ? payload.type : 'study';
    item.linkedQuestId = payload.linkedQuestId || '';
    if (item.date >= Config.getLocalDateString()) {
      item.penaltyApplied = false;
    }
    return item;
  }

  function deleteSchedule(state, scheduleId) {
    state.schedules = state.schedules.filter(function (s) {
      return s.id !== scheduleId;
    });
  }

  function markScheduleCounted(state, scheduleId) {
    const item = state.schedules.find(function (s) {
      return s.id === scheduleId;
    });
    if (!item || item.countedInStats) {
      return null;
    }

    const minutes = getDurationMinutes(item.startTime, item.endTime);
    if (minutes <= 0) {
      return null;
    }

    item.countedInStats = true;
    state.player.stats.totalStudyMinutes += minutes;
    const hpHealed = AppModules.QuestManager.healPlayer(state, Config.PENALTY_RULES.scheduleHeal);
    const newBadges = AppModules.QuestManager.evaluateBadges(state);

    return {
      minutesAdded: minutes,
      hpHealed: hpHealed,
      newBadges: newBadges
    };
  }

  AppModules.ScheduleManager = {
    getDurationMinutes: getDurationMinutes,
    getScheduleStatus: getScheduleStatus,
    sortSchedules: sortSchedules,
    addSchedule: addSchedule,
    updateSchedule: updateSchedule,
    deleteSchedule: deleteSchedule,
    markScheduleCounted: markScheduleCounted
  };
})(window);
