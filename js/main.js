/**
 * main.js
 * Entry point aplikasi: manajemen AppState, sinkronisasi render UI, modal, dan event binding.
 */
(function (global) {
  'use strict';

  const AppModules = (global.AppModules = global.AppModules || {});
  const Config = AppModules.Config;
  const Storage = AppModules.Storage;
  const Auth = AppModules.Auth;
  const Avatar = AppModules.Avatar;
  const QuestManager = AppModules.QuestManager;
  const ScheduleManager = AppModules.ScheduleManager;

  let CurrentSession = null;
  let AppState = null;

  const UIState = {
    questCategory: 'all',
    questStatus: 'all',
    scheduleScope: 'today',
    wardrobeTab: 'background'
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatStudyHours(totalMinutes) {
    const hours = (totalMinutes || 0) / 60;
    return (Math.round(hours * 10) / 10) + 'j';
  }

  function formatDurationLabel(minutes) {
    if (!minutes || minutes <= 0) return '';
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0 && mins > 0) return hrs + 'j ' + mins + 'm';
    if (hrs > 0) return hrs + 'j';
    return mins + 'm';
  }

  function formatReadableDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return dt.toLocaleDateString('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });
  }

  function iconHtml(iconClass) {
    return '<i class="' + iconClass + '" aria-hidden="true"></i>';
  }

  function showToast(message, variant, iconClass) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast' + (variant ? ' toast--' + variant : '');
    if (iconClass) {
      const iconEl = document.createElement('i');
      iconEl.className = iconClass;
      iconEl.setAttribute('aria-hidden', 'true');
      toast.appendChild(iconEl);
    }
    const textEl = document.createElement('span');
    textEl.textContent = message;
    toast.appendChild(textEl);
    container.appendChild(toast);

    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 200ms ease, transform 200ms ease';
      setTimeout(function () {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 220);
    }, 3200);
  }

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) {
      el.hidden = false;
    }
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) {
      el.hidden = true;
    }
  }

  function commitState(skipPenaltyEval) {
    if (!CurrentSession || !AppState) return;
    if (!skipPenaltyEval) {
      const penResult = QuestManager.evaluatePenalties(AppState);
      if (penResult.appliedCount > 0) {
        showPenaltyToast(penResult);
      }
    }
    Storage.saveState(AppState, CurrentSession.userId);
    renderAll();
  }

  function showPenaltyToast(penResult) {
    showToast(
      'Target terlewat (' + penResult.appliedCount + '): -' +
        penResult.totalHpLost + ' HP, -' + penResult.totalXpLost + ' XP, -' + penResult.totalCoinsLost + ' Koin',
      'error',
      'fi fi-sr-triangle-warning icon-warn'
    );
    if (penResult.fallenTriggered) {
      showToast(
        'Avatar kelelahan! XP direset ke 0 & kehilangan koin, bangkit dengan 30 HP.',
        'error',
        'fi fi-rr-heart-crack icon-hp'
      );
    }
  }

  /* ========================================================================
     Renderers
     ======================================================================== */
  function renderHud() {
    const player = AppState.player;
    const xpNext = QuestManager.getXpForNextLevel(player.level);
    const xpPercent = Math.min(100, Math.round((player.currentXp / xpNext) * 100));
    const mood = Avatar.getMoodFromHp(player.hp, player.maxHp);

    document.getElementById('hud-username-label').textContent =
      CurrentSession && !CurrentSession.isGuest ? '@' + CurrentSession.username : 'Mode Tamu';
    document.getElementById('logout-btn-text').textContent =
      CurrentSession && CurrentSession.isGuest ? 'Masuk / Daftar' : 'Keluar';

    document.getElementById('player-name-display').textContent = player.name;
    document.getElementById('player-level-badge').textContent = 'Lv. ' + player.level;
    document.getElementById('xp-bar-fill').style.width = xpPercent + '%';
    document.getElementById('xp-text').textContent = player.currentXp + ' / ' + xpNext + ' XP';
    document.getElementById('hud-hp-count').textContent = player.hp + '/' + player.maxHp;
    document.getElementById('streak-count').textContent = player.streakDays + 'd';
    document.getElementById('coin-count').textContent = String(player.coins);

    Avatar.renderAvatarInto(document.getElementById('hud-avatar-mini'), AppState.avatar, {
      uid: 'hud',
      primary: false,
      mood: mood
    });
  }

  function renderAvatarHub() {
    const player = AppState.player;
    const mood = Avatar.getMoodFromHp(player.hp, player.maxHp);

    Avatar.renderAvatarInto(document.getElementById('avatar-main-container'), AppState.avatar, {
      uid: 'main',
      primary: true,
      mood: mood
    });

    const stats = player.stats;
    const unlockedCount = player.unlockedBadges.length;
    const hpPercent = Math.min(100, Math.round((player.hp / player.maxHp) * 100));

    const moodLabelMap = {
      happy: 'Prima',
      tired: 'Lelah',
      injured: 'Terluka'
    };

    const moodBadgeEl = document.getElementById('avatar-mood-badge');
    moodBadgeEl.textContent = moodLabelMap[mood];
    moodBadgeEl.className = 'avatar-mood-badge avatar-mood-badge--' + mood;

    document.getElementById('avatar-hp-text').textContent = player.hp + ' / ' + player.maxHp + ' HP';
    const hpFillEl = document.getElementById('avatar-hp-fill');
    hpFillEl.style.width = hpPercent + '%';
    hpFillEl.className = 'hp-bar-fill' + (mood === 'happy' ? ' is-healthy' : (mood === 'tired' ? ' is-tired' : ''));

    const potionBtn = document.getElementById('use-potion-btn');
    const potionCost = Config.PENALTY_RULES.potion.cost;
    potionBtn.disabled = player.hp >= player.maxHp || player.coins < potionCost;

    document.getElementById('penalty-log-count').textContent = String((player.penaltyLog || []).length);

    document.getElementById('player-rank-title').textContent = QuestManager.getPlayerTitle(player.level);
    document.getElementById('stat-quests-completed').textContent = String(stats.totalQuestsCompleted);
    document.getElementById('stat-study-hours').textContent = formatStudyHours(stats.totalStudyMinutes);
    document.getElementById('stat-badges-count').textContent = unlockedCount + ' / ' + Config.BADGES.length;

    const badgesContainer = document.getElementById('badges-list');
    badgesContainer.innerHTML = Config.BADGES.map(function (badge) {
      const unlocked = AppState.player.unlockedBadges.indexOf(badge.id) !== -1;
      return (
        '<div class="badge-chip ' + (unlocked ? 'is-unlocked' : 'is-locked') + '" title="' + escapeHtml(badge.description) + '">' +
          '<span class="badge-chip__icon" aria-hidden="true">' + iconHtml(badge.iconClass) + '</span>' +
          '<div class="badge-chip__info">' +
            '<span class="badge-chip__name">' + escapeHtml(badge.name) + '</span>' +
            '<span class="badge-chip__desc">' + escapeHtml(badge.description) + '</span>' +
          '</div>' +
          (unlocked ? '<span class="badge-chip__status" aria-label="Terbuka">' + iconHtml('fi fi-sr-check') + '</span>' : '') +
        '</div>'
      );
    }).join('');
  }

  function renderQuests() {
    const today = Config.getLocalDateString();
    const activeCount = AppState.quests.filter(function (q) {
      return !q.completed;
    }).length;
    document.getElementById('quest-summary-text').textContent = activeCount + ' tugas aktif';

    const filtered = AppState.quests.filter(function (q) {
      const matchCat = UIState.questCategory === 'all' || q.category === UIState.questCategory;
      const matchStatus =
        UIState.questStatus === 'all' ||
        (UIState.questStatus === 'active' && !q.completed) ||
        (UIState.questStatus === 'completed' && q.completed);
      return matchCat && matchStatus;
    }).sort(function (a, b) {
      return Number(a.completed) - Number(b.completed);
    });

    const listEl = document.getElementById('quest-list');
    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="empty-state">Belum ada quest pada filter ini. Klik <strong>+ Tambah Quest</strong> untuk memulai petualangan belajarmu!</div>';
      return;
    }

    listEl.innerHTML = filtered.map(function (q) {
      const catMeta = Config.QUEST_CATEGORIES[q.category] || Config.QUEST_CATEGORIES.daily;
      const isOverdue = !q.completed && q.dueDate && q.dueDate < today;
      const dueTag = q.dueDate
        ? '<span class="tag ' + (isOverdue ? 'tag--overdue' : 'tag--due') + '">' +
            (isOverdue ? 'Terlewat: ' : 'Tenggat: ') + escapeHtml(formatReadableDate(q.dueDate)) +
          '</span>'
        : '';

      const penaltyTag = !q.completed && q.penaltyApplied
        ? '<span class="tag tag--overdue">' + iconHtml('fi fi-sr-triangle-warning') + ' Penalti Diterapkan</span>'
        : '';

      return (
        '<article class="quest-card quest-card--' + q.category + (q.completed ? ' is-completed' : '') + '" data-quest-id="' + escapeHtml(q.id) + '">' +
          '<button type="button" class="quest-check-btn" data-action="toggle-quest" data-id="' + escapeHtml(q.id) + '" aria-label="' + (q.completed ? 'Batalkan selesai' : 'Tandai selesai') + '">' +
            (q.completed ? iconHtml('fi fi-sr-check') : '') +
          '</button>' +
          '<div class="quest-card__body">' +
            '<div class="quest-card__title">' + escapeHtml(q.title) + '</div>' +
            '<div class="quest-card__meta">' +
              '<span class="tag tag--' + q.category + '">' + escapeHtml(catMeta.shortLabel) + '</span>' +
              '<span class="tag tag--reward">+' + q.xpReward + ' XP • +' + q.coinReward + ' ' + iconHtml('fi fi-sr-coins icon-coin') + '</span>' +
              dueTag +
              penaltyTag +
            '</div>' +
          '</div>' +
          '<div class="quest-card__actions">' +
            '<button type="button" class="icon-btn" data-action="edit-quest" data-id="' + escapeHtml(q.id) + '" title="Edit Quest" aria-label="Edit Quest">' + iconHtml('fi fi-rr-pencil') + '</button>' +
            '<button type="button" class="icon-btn" data-action="delete-quest" data-id="' + escapeHtml(q.id) + '" title="Hapus Quest" aria-label="Hapus Quest">' + iconHtml('fi fi-rr-trash') + '</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderSchedules() {
    const today = Config.getLocalDateString();
    const now = new Date();
    const todayFormatted = now.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short'
    });

    const sorted = ScheduleManager.sortSchedules(AppState.schedules).filter(function (s) {
      if (UIState.scheduleScope === 'today') return s.date === today;
      if (UIState.scheduleScope === 'upcoming') return s.date >= today;
      return true;
    });

    const scopeLabelMap = {
      today: 'Hari Ini (' + todayFormatted + ')',
      upcoming: 'Jadwal Mendatang (' + sorted.length + ')',
      all: 'Semua Jadwal (' + sorted.length + ')'
    };
    document.getElementById('schedule-date-label').textContent = scopeLabelMap[UIState.scheduleScope] || todayFormatted;

    const listEl = document.getElementById('schedule-list');
    if (sorted.length === 0) {
      listEl.innerHTML = '<div class="empty-state">Tidak ada jadwal pada tampilan ini. Klik <strong>+ Tambah Jadwal</strong> untuk merencanakan sesi belajarmu.</div>';
      return;
    }

    const statusLabelMap = {
      upcoming: 'Akan Datang',
      ongoing: 'Berlangsung',
      completed: 'Selesai'
    };

    listEl.innerHTML = sorted.map(function (s) {
      const status = ScheduleManager.getScheduleStatus(s, now);
      const duration = ScheduleManager.getDurationMinutes(s.startTime, s.endTime);
      const durationText = formatDurationLabel(duration);
      const linkedQuest = s.linkedQuestId
        ? AppState.quests.find(function (q) { return q.id === s.linkedQuestId; })
        : null;
      const typeLabel = Config.SCHEDULE_TYPES[s.type] || 'Belajar';

      const datePrefix = UIState.scheduleScope !== 'today' ? formatReadableDate(s.date) + ' • ' : '';
      const questTag = linkedQuest
        ? '<span class="tag ' + (linkedQuest.completed ? 'tag--daily' : 'tag--linked') + '">' +
            iconHtml(linkedQuest.completed ? 'fi fi-sr-check' : 'fi fi-sr-sword') + ' ' + escapeHtml(linkedQuest.title) +
          '</span>'
        : '';

      const missedPenaltyTag = !s.countedInStats && s.penaltyApplied
        ? '<span class="tag tag--overdue">' + iconHtml('fi fi-sr-triangle-warning') + ' Terlewat (Penalti)</span>'
        : '';

      const focusBtn = !s.countedInStats && duration > 0
        ? '<button type="button" class="btn btn--ghost btn--sm" data-action="count-schedule" data-id="' + escapeHtml(s.id) + '" title="Tambahkan durasi ke Statistik Fokus">+ ' + durationText + ' Fokus</button>'
        : (s.countedInStats ? '<span class="tag tag--daily">' + iconHtml('fi fi-sr-check') + ' Tercatat (' + durationText + ')</span>' : '');

      return (
        '<article class="schedule-item schedule-item--' + status + '">' +
          '<div class="schedule-item__top">' +
            '<span class="schedule-time">' + escapeHtml(datePrefix + s.startTime + ' - ' + s.endTime + (durationText ? ' (' + durationText + ')' : '')) + '</span>' +
            '<span class="schedule-status schedule-status--' + status + '">' + statusLabelMap[status] + '</span>' +
          '</div>' +
          '<div class="schedule-item__title">' + escapeHtml(s.title) + '</div>' +
          '<div class="schedule-item__footer">' +
            '<div class="schedule-meta-tags">' +
              '<span class="tag tag--type">' + escapeHtml(typeLabel) + '</span>' +
              questTag +
              missedPenaltyTag +
            '</div>' +
            '<div class="schedule-actions">' +
              focusBtn +
              '<button type="button" class="icon-btn" data-action="edit-schedule" data-id="' + escapeHtml(s.id) + '" title="Edit Jadwal" aria-label="Edit Jadwal">' + iconHtml('fi fi-rr-pencil') + '</button>' +
              '<button type="button" class="icon-btn" data-action="delete-schedule" data-id="' + escapeHtml(s.id) + '" title="Hapus Jadwal" aria-label="Hapus Jadwal">' + iconHtml('fi fi-rr-trash') + '</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderWardrobeModal() {
    document.getElementById('wardrobe-coin-balance').textContent = String(AppState.player.coins);
    document.getElementById('wardrobe-player-level').textContent = String(AppState.player.level);

    const mood = Avatar.getMoodFromHp(AppState.player.hp, AppState.player.maxHp);
    Avatar.renderAvatarInto(document.getElementById('wardrobe-avatar-preview'), AppState.avatar, {
      uid: 'wardrobe',
      primary: false,
      mood: mood
    });

    const container = document.getElementById('wardrobe-items-container');
    const tab = UIState.wardrobeTab;

    if (tab === 'appearance') {
      const skinHtml = Config.AVATAR_CATALOG.skinColors.map(function (c) {
        const active = AppState.avatar.skinColor === c.hex ? ' is-active' : '';
        return '<button type="button" class="swatch-btn' + active + '" style="background:' + c.hex + ';" data-action="set-skin" data-value="' + c.hex + '" title="' + escapeHtml(c.name) + '" aria-label="Warna kulit ' + escapeHtml(c.name) + '"></button>';
      }).join('');

      const hairColorHtml = Config.AVATAR_CATALOG.hairColors.map(function (c) {
        const active = AppState.avatar.hairColor === c.hex ? ' is-active' : '';
        return '<button type="button" class="swatch-btn' + active + '" style="background:' + c.hex + ';" data-action="set-hair-color" data-value="' + c.hex + '" title="' + escapeHtml(c.name) + '" aria-label="Warna rambut ' + escapeHtml(c.name) + '"></button>';
      }).join('');

      const hairStyleHtml = Config.AVATAR_CATALOG.hairStyles.map(function (style) {
        const active = AppState.avatar.hairStyle === style.id ? ' is-active' : '';
        return '<button type="button" class="filter-pill' + active + '" data-action="set-hair-style" data-value="' + style.id + '">' + escapeHtml(style.name) + '</button>';
      }).join('');

      container.innerHTML =
        '<div class="appearance-group">' +
          '<span class="section-label">Warna Kulit</span>' +
          '<div class="swatch-row">' + skinHtml + '</div>' +
        '</div>' +
        '<div class="appearance-group">' +
          '<span class="section-label">Gaya Rambut</span>' +
          '<div class="filter-group">' + hairStyleHtml + '</div>' +
        '</div>' +
        '<div class="appearance-group">' +
          '<span class="section-label">Warna Rambut</span>' +
          '<div class="swatch-row">' + hairColorHtml + '</div>' +
        '</div>';
      return;
    }

    const items = Config.AVATAR_CATALOG[tab] || [];
    container.innerHTML = items.map(function (item) {
      const unlocked = Avatar.isItemUnlocked(AppState, item.id);
      const equipped = AppState.avatar[tab] === item.id;
      const levelLocked = !unlocked && AppState.player.level < item.minLevel;

      let actionBtnHtml = '';
      if (equipped) {
        actionBtnHtml = '<button type="button" class="btn btn--secondary btn--sm" disabled>Terpasang</button>';
      } else if (unlocked) {
        actionBtnHtml = '<button type="button" class="btn btn--primary btn--sm" data-action="equip-item" data-category="' + tab + '" data-id="' + item.id + '">Pasang</button>';
      } else if (levelLocked) {
        actionBtnHtml = '<button type="button" class="btn btn--ghost btn--sm" disabled>Butuh Lv. ' + item.minLevel + '</button>';
      } else {
        actionBtnHtml = '<button type="button" class="btn btn--primary btn--sm" data-action="buy-item" data-category="' + tab + '" data-id="' + item.id + '">Beli ' + item.price + ' ' + iconHtml('fi fi-sr-coins') + '</button>';
      }

      const thumbSvg = Avatar.renderItemThumbnailSvg(tab, item.id, AppState.avatar);

      return (
        '<div class="wardrobe-item' + (equipped ? ' is-equipped' : '') + '">' +
          '<div class="wardrobe-item__head">' +
            '<div class="wardrobe-item__thumb">' + thumbSvg + '</div>' +
            '<div>' +
              '<div class="wardrobe-item__name">' + escapeHtml(item.name) + '</div>' +
              '<div class="wardrobe-item__meta">' +
                (unlocked ? 'Dimiliki' : (item.price + ' ' + iconHtml('fi fi-sr-coins icon-coin') + ' • Min Lv. ' + item.minLevel)) +
              '</div>' +
            '</div>' +
          '</div>' +
          actionBtnHtml +
        '</div>'
      );
    }).join('');
  }

  function renderPenaltyModal() {
    const logs = AppState.player.penaltyLog || [];
    const listEl = document.getElementById('penalty-log-list');
    if (logs.length === 0) {
      listEl.innerHTML = '<div class="empty-state">Belum ada catatan hukuman. Pertahankan target belajarmu!</div>';
      return;
    }
    listEl.innerHTML = logs.map(function (entry) {
      const parts = [];
      if (entry.hpDelta) parts.push((entry.hpDelta > 0 ? '+' : '') + entry.hpDelta + ' HP');
      if (entry.xpDelta) parts.push(entry.xpDelta + ' XP');
      if (entry.coinDelta) parts.push(entry.coinDelta + ' Koin');
      return (
        '<div class="penalty-log-item">' +
          '<div class="penalty-log-item__reason">' + escapeHtml(entry.reason) + '</div>' +
          '<div class="penalty-log-item__meta">' +
            escapeHtml(formatReadableDate(entry.date)) + ' • ' + escapeHtml(parts.join(' • ')) +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderAll() {
    renderHud();
    renderAvatarHub();
    renderQuests();
    renderSchedules();

    const wardrobeModal = document.getElementById('wardrobe-modal');
    if (wardrobeModal && !wardrobeModal.hidden) {
      renderWardrobeModal();
    }

    const penaltyModal = document.getElementById('penalty-modal');
    if (penaltyModal && !penaltyModal.hidden) {
      renderPenaltyModal();
    }
  }

  /* ========================================================================
     Modal Helpers
     ======================================================================== */
  function openQuestModal(quest) {
    document.getElementById('quest-modal-title').textContent = quest ? 'Edit Quest' : 'Tambah Quest Baru';
    document.getElementById('quest-id-input').value = quest ? quest.id : '';
    document.getElementById('quest-title-input').value = quest ? quest.title : '';
    document.getElementById('quest-category-input').value = quest ? quest.category : 'daily';
    document.getElementById('quest-due-input').value = quest ? quest.dueDate : '';
    openModal('quest-modal');
    document.getElementById('quest-title-input').focus();
  }

  function populateQuestOptions(selectedQuestId) {
    const selectEl = document.getElementById('schedule-quest-input');
    const availableQuests = AppState.quests.filter(function (q) {
      return !q.completed || q.id === selectedQuestId;
    });

    selectEl.innerHTML = '<option value="">-- Tidak ditautkan --</option>' +
      availableQuests.map(function (q) {
        return '<option value="' + escapeHtml(q.id) + '">' + escapeHtml(q.title) + '</option>';
      }).join('');
    selectEl.value = selectedQuestId || '';
  }

  function openScheduleModal(schedule) {
    document.getElementById('schedule-modal-title').textContent = schedule ? 'Edit Jadwal' : 'Tambah Jadwal Baru';
    document.getElementById('schedule-id-input').value = schedule ? schedule.id : '';
    document.getElementById('schedule-title-input').value = schedule ? schedule.title : '';
    document.getElementById('schedule-date-input').value = schedule ? schedule.date : Config.getLocalDateString();
    document.getElementById('schedule-type-input').value = schedule ? schedule.type : 'study';
    document.getElementById('schedule-start-input').value = schedule ? schedule.startTime : '09:00';
    document.getElementById('schedule-end-input').value = schedule ? schedule.endTime : '10:30';
    populateQuestOptions(schedule ? schedule.linkedQuestId : '');
    openModal('schedule-modal');
    document.getElementById('schedule-title-input').focus();
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */
  function bindEvents() {
    /* Close modals via X / Cancel / Backdrop / Escape */
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(function (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) {
          backdrop.hidden = true;
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop').forEach(function (m) {
          m.hidden = true;
        });
      }
    });

    /* Edit Player Name */
    function openNameModal() {
      document.getElementById('player-name-input').value = AppState.player.name;
      openModal('name-modal');
      document.getElementById('player-name-input').focus();
    }

    document.getElementById('edit-name-btn').addEventListener('click', openNameModal);
    document.getElementById('player-name-display').addEventListener('click', openNameModal);

    document.getElementById('name-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const val = document.getElementById('player-name-input').value.trim();
      if (!val) {
        showToast('Nama player tidak boleh kosong.', 'error');
        return;
      }
      AppState.player.name = val;
      Auth.updateDisplayName(CurrentSession.userId, val);
      closeModal('name-modal');
      commitState();
      showToast('Nama player diperbarui!', 'success');
    });

    /* Export / Import / Reset / Logout */
    document.getElementById('export-btn').addEventListener('click', function () {
      Storage.exportState(AppState, CurrentSession.username);
      showToast('Backup JSON berhasil diunduh.', 'success');
    });

    const importInput = document.getElementById('import-file-input');
    document.getElementById('import-btn').addEventListener('click', function () {
      importInput.value = '';
      importInput.click();
    });

    importInput.addEventListener('change', function () {
      const file = importInput.files && importInput.files[0];
      if (!file) return;
      Storage.importStateFromFile(file, CurrentSession.userId)
        .then(function (importedState) {
          AppState = importedState;
          QuestManager.syncStreakOnLoad(AppState);
          commitState();
          showToast('Data berhasil diimpor!', 'success');
        })
        .catch(function (err) {
          showToast(err.message || 'Gagal mengimpor file.', 'error');
        });
    });

    document.getElementById('reset-btn').addEventListener('click', function () {
      openModal('reset-modal');
    });

    document.getElementById('confirm-reset-btn').addEventListener('click', function () {
      AppState = Storage.resetState(CurrentSession.userId, CurrentSession.displayName);
      closeModal('reset-modal');
      renderAll();
      showToast('Data berhasil direset ke awal.', 'success');
    });

    document.getElementById('logout-btn').addEventListener('click', function () {
      const wasGuest = CurrentSession && CurrentSession.isGuest;
      Auth.logout();
      showAuthPortal(wasGuest ? 'register' : 'login');
      showToast(wasGuest ? 'Silakan masuk atau daftar untuk menyimpan akun.' : 'Kamu telah keluar dari akun.', 'success');
    });

    document.getElementById('use-potion-btn').addEventListener('click', function () {
      const res = QuestManager.useRecoveryPotion(AppState);
      if (!res.ok) {
        showToast(res.message, 'error');
        return;
      }
      commitState(true);
      showToast(res.message, 'success');
    });

    document.getElementById('open-penalty-log-btn').addEventListener('click', function () {
      renderPenaltyModal();
      openModal('penalty-modal');
    });

    /* Wardrobe triggers & tabs */
    function openWardrobe() {
      renderWardrobeModal();
      openModal('wardrobe-modal');
    }

    document.getElementById('open-wardrobe-btn').addEventListener('click', openWardrobe);
    document.getElementById('hud-avatar-btn').addEventListener('click', openWardrobe);

    document.querySelectorAll('[data-wardrobe-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        document.querySelectorAll('[data-wardrobe-tab]').forEach(function (b) {
          b.classList.remove('is-active');
        });
        tabBtn.classList.add('is-active');
        UIState.wardrobeTab = tabBtn.getAttribute('data-wardrobe-tab');
        renderWardrobeModal();
      });
    });

    document.getElementById('wardrobe-items-container').addEventListener('click', function (e) {
      const target = e.target.closest('[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');
      if (action === 'buy-item' || action === 'equip-item') {
        const category = target.getAttribute('data-category');
        const id = target.getAttribute('data-id');
        const res = Avatar.buyOrEquipItem(AppState, category, id);
        if (!res.ok) {
          showToast(res.message, 'error');
          return;
        }
        commitState();
        showToast(res.message, 'success');
      } else if (action === 'set-skin') {
        Avatar.setAppearance(AppState, { skinColor: target.getAttribute('data-value') });
        commitState();
      } else if (action === 'set-hair-color') {
        Avatar.setAppearance(AppState, { hairColor: target.getAttribute('data-value') });
        commitState();
      } else if (action === 'set-hair-style') {
        Avatar.setAppearance(AppState, { hairStyle: target.getAttribute('data-value') });
        commitState();
      }
    });

    /* Quest Filters & CRUD */
    document.querySelectorAll('[data-quest-category]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-quest-category]').forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        UIState.questCategory = btn.getAttribute('data-quest-category');
        renderQuests();
      });
    });

    document.querySelectorAll('[data-quest-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-quest-status]').forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        UIState.questStatus = btn.getAttribute('data-quest-status');
        renderQuests();
      });
    });

    document.getElementById('add-quest-btn').addEventListener('click', function () {
      openQuestModal(null);
    });

    document.getElementById('quest-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const id = document.getElementById('quest-id-input').value;
      const title = document.getElementById('quest-title-input').value.trim();
      const category = document.getElementById('quest-category-input').value;
      const dueDate = document.getElementById('quest-due-input').value;

      if (!title) {
        showToast('Judul quest tidak boleh kosong.', 'error');
        return;
      }

      if (id) {
        QuestManager.updateQuest(AppState, id, { title: title, category: category, dueDate: dueDate });
        showToast('Quest diperbarui.', 'success');
      } else {
        QuestManager.addQuest(AppState, { title: title, category: category, dueDate: dueDate });
        showToast('Quest baru ditambahkan!', 'success');
      }
      closeModal('quest-modal');
      commitState();
    });

    document.getElementById('quest-list').addEventListener('click', function (e) {
      const target = e.target.closest('[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');
      const id = target.getAttribute('data-id');

      if (action === 'toggle-quest') {
        const result = QuestManager.toggleQuestCompletion(AppState, id);
        if (!result) return;
        commitState();

        if (result.completed) {
          const hpMsg = result.hpDelta > 0 ? ', +' + result.hpDelta + ' HP' : '';
          showToast('Quest selesai! +' + result.xpDelta + ' XP, +' + result.coinsDelta + ' Koin' + hpMsg, 'success', 'fi fi-sr-check');
          if (result.leveledUp) {
            showToast('LEVEL UP! Kamu sekarang mencapai Level ' + result.newLevel + '!', 'levelup', 'fi fi-sr-party-horn icon-coin');
          }
          result.newBadges.forEach(function (badge) {
            showToast('Badge Terbuka: ' + badge.name + '!', 'levelup', badge.iconClass + ' icon-coin');
          });
        } else {
          showToast('Status quest dikembalikan ke aktif.');
        }
      } else if (action === 'edit-quest') {
        const quest = AppState.quests.find(function (q) { return q.id === id; });
        if (quest) openQuestModal(quest);
      } else if (action === 'delete-quest') {
        QuestManager.deleteQuest(AppState, id);
        commitState();
        showToast('Quest dihapus.');
      }
    });

    /* Schedule Filters & CRUD */
    document.querySelectorAll('[data-schedule-scope]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-schedule-scope]').forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        UIState.scheduleScope = btn.getAttribute('data-schedule-scope');
        renderSchedules();
      });
    });

    document.getElementById('add-schedule-btn').addEventListener('click', function () {
      openScheduleModal(null);
    });

    document.getElementById('schedule-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const id = document.getElementById('schedule-id-input').value;
      const title = document.getElementById('schedule-title-input').value.trim();
      const date = document.getElementById('schedule-date-input').value;
      const type = document.getElementById('schedule-type-input').value;
      const startTime = document.getElementById('schedule-start-input').value;
      const endTime = document.getElementById('schedule-end-input').value;
      const linkedQuestId = document.getElementById('schedule-quest-input').value;

      if (!title || !date || !startTime || !endTime) {
        showToast('Lengkapi semua kolom jadwal yang wajib diisi.', 'error');
        return;
      }
      if (ScheduleManager.getDurationMinutes(startTime, endTime) <= 0) {
        showToast('Jam selesai harus lebih besar dari jam mulai.', 'error');
        return;
      }

      const payload = {
        title: title,
        date: date,
        type: type,
        startTime: startTime,
        endTime: endTime,
        linkedQuestId: linkedQuestId
      };

      if (id) {
        ScheduleManager.updateSchedule(AppState, id, payload);
        showToast('Jadwal diperbarui.', 'success');
      } else {
        ScheduleManager.addSchedule(AppState, payload);
        showToast('Jadwal baru ditambahkan!', 'success');
      }
      closeModal('schedule-modal');
      commitState();
    });

    document.getElementById('schedule-list').addEventListener('click', function (e) {
      const target = e.target.closest('[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');
      const id = target.getAttribute('data-id');

      if (action === 'count-schedule') {
        const res = ScheduleManager.markScheduleCounted(AppState, id);
        if (!res) return;
        commitState();
        const hpMsg = res.hpHealed > 0 ? ' & +' + res.hpHealed + ' HP' : '';
        showToast('+' + res.minutesAdded + ' menit ditambahkan ke Fokus Jam' + hpMsg + '!', 'success', 'fi fi-sr-check');
        res.newBadges.forEach(function (badge) {
          showToast('Badge Terbuka: ' + badge.name + '!', 'levelup', badge.iconClass + ' icon-coin');
        });
      } else if (action === 'edit-schedule') {
        const item = AppState.schedules.find(function (s) { return s.id === id; });
        if (item) openScheduleModal(item);
      } else if (action === 'delete-schedule') {
        ScheduleManager.deleteSchedule(AppState, id);
        commitState();
        showToast('Jadwal dihapus.');
      }
    });
  }

  function showAuthError(message) {
    const box = document.getElementById('auth-error-box');
    if (!box) return;
    if (!message) {
      box.hidden = true;
      box.textContent = '';
      return;
    }
    box.textContent = message;
    box.hidden = false;
  }

  function switchAuthTab(tabName) {
    const isLogin = tabName !== 'register';
    document.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      const active = btn.getAttribute('data-auth-tab') === (isLogin ? 'login' : 'register');
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.getElementById('login-form').hidden = !isLogin;
    document.getElementById('register-form').hidden = isLogin;
    showAuthError('');
  }

  function showAuthPortal(defaultTab) {
    CurrentSession = null;
    AppState = null;
    document.querySelectorAll('.modal-backdrop').forEach(function (m) {
      m.hidden = true;
    });
    document.getElementById('app-shell').hidden = true;
    document.getElementById('auth-screen').hidden = false;
    document.getElementById('login-form').reset();
    document.getElementById('register-form').reset();
    switchAuthTab(defaultTab || 'login');
  }

  function startUserSession(session) {
    CurrentSession = session;
    AppState = Storage.loadState(session.userId, session.displayName);
    QuestManager.syncStreakOnLoad(AppState);
    const startupPenalty = QuestManager.evaluatePenalties(AppState);
    QuestManager.evaluateBadges(AppState);
    Storage.saveState(AppState, session.userId);

    document.getElementById('auth-screen').hidden = true;
    document.getElementById('app-shell').hidden = false;
    renderAll();

    if (startupPenalty.appliedCount > 0) {
      showPenaltyToast(startupPenalty);
    }
  }

  function bindAuthEvents() {
    document.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchAuthTab(btn.getAttribute('data-auth-tab'));
      });
    });

    document.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const input = document.getElementById(btn.getAttribute('data-toggle-password'));
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        const icon = btn.querySelector('i');
        if (icon) {
          icon.className = show ? 'fi fi-rr-eye-crossed' : 'fi fi-rr-eye';
        }
      });
    });

    document.getElementById('login-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      showAuthError('');
      const identifier = document.getElementById('login-identifier').value;
      const password = document.getElementById('login-password').value;
      const res = await Auth.login({ identifier: identifier, password: password });
      if (!res.ok) {
        showAuthError(res.message);
        return;
      }
      startUserSession(res.session);
      showToast('Selamat datang kembali, ' + res.session.displayName + '!', 'success', 'fi fi-sr-check');
    });

    document.getElementById('register-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      showAuthError('');
      const res = await Auth.register({
        displayName: document.getElementById('reg-display-name').value,
        username: document.getElementById('reg-username').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
        confirmPassword: document.getElementById('reg-confirm-password').value
      });
      if (!res.ok) {
        showAuthError(res.message);
        return;
      }
      startUserSession(res.session);
      showToast('Akun berhasil dibuat! Selamat bertualang, ' + res.session.displayName + '!', 'success', 'fi fi-sr-sparkles');
    });

    document.getElementById('guest-login-btn').addEventListener('click', function () {
      const session = Auth.loginAsGuest();
      startUserSession(session);
      showToast('Masuk dalam Mode Tamu.', 'success', 'fi fi-rr-circle-user');
    });
  }

  function init() {
    bindAuthEvents();
    bindEvents();

    const existingSession = Auth.getCurrentSession();
    if (existingSession) {
      startUserSession(existingSession);
    } else {
      showAuthPortal('login');
    }

    /* Perbarui status jadwal & evaluasi target tiap 60 detik saat sesi aktif */
    setInterval(function () {
      if (!CurrentSession || !AppState) return;
      const pen = QuestManager.evaluatePenalties(AppState);
      if (pen.appliedCount > 0) {
        Storage.saveState(AppState, CurrentSession.userId);
        renderAll();
        showPenaltyToast(pen);
      } else {
        renderSchedules();
      }
    }, 60000);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
