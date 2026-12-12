/**
 * avatar.js
 * Renderer SVG modular 5-lapisan dan logika pembelian/pemasangan item kosmetik avatar.
 */
(function (global) {
  'use strict';

  const AppModules = (global.AppModules = global.AppModules || {});
  const Config = AppModules.Config;

  function renderBackgroundLayer(bgId, uid) {
    switch (bgId) {
      case 'bg_study':
        return (
          '<rect width="200" height="200" fill="#1e293b"/>' +
          '<rect x="18" y="20" width="64" height="72" rx="6" fill="#0f172a" stroke="#475569" stroke-width="3"/>' +
          '<circle cx="58" cy="42" r="9" fill="#fde68a" opacity="0.85"/>' +
          '<circle cx="32" cy="34" r="1.5" fill="#fff"/>' +
          '<circle cx="42" cy="56" r="1.5" fill="#fff"/>' +
          '<rect x="122" y="26" width="60" height="80" rx="4" fill="#334155"/>' +
          '<rect x="128" y="34" width="12" height="28" rx="2" fill="#38bdf8"/>' +
          '<rect x="143" y="38" width="10" height="24" rx="2" fill="#f59e0b"/>' +
          '<rect x="156" y="32" width="14" height="30" rx="2" fill="#10b981"/>' +
          '<rect x="128" y="72" width="46" height="6" rx="2" fill="#475569"/>' +
          '<ellipse cx="100" cy="188" rx="95" ry="26" fill="#0f172a" opacity="0.55"/>'
        );
      case 'bg_library':
        return (
          '<rect width="200" height="200" fill="#2a1b18"/>' +
          '<rect x="10" y="14" width="180" height="172" rx="10" fill="#3b231e"/>' +
          '<rect x="20" y="28" width="160" height="8" fill="#5c382e"/>' +
          '<rect x="20" y="74" width="160" height="8" fill="#5c382e"/>' +
          '<rect x="26" y="10" width="14" height="18" fill="#b45309"/>' +
          '<rect x="44" y="12" width="12" height="16" fill="#0284c7"/>' +
          '<rect x="140" y="10" width="15" height="18" fill="#059669"/>' +
          '<rect x="158" y="12" width="12" height="16" fill="#dc2626"/>' +
          '<rect x="26" y="42" width="12" height="32" fill="#d97706"/>' +
          '<rect x="40" y="46" width="11" height="28" fill="#7c3aed"/>' +
          '<rect x="146" y="44" width="12" height="30" fill="#2563eb"/>' +
          '<rect x="160" y="40" width="14" height="34" fill="#10b981"/>' +
          '<circle cx="100" cy="48" r="24" fill="#fbbf24" opacity="0.16"/>'
        );
      case 'bg_space':
        return (
          '<defs>' +
            '<linearGradient id="' + uid + '-space" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0%" stop-color="#090d24"/>' +
              '<stop offset="100%" stop-color="#2e1065"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<rect width="200" height="200" fill="url(#' + uid + '-space)"/>' +
          '<circle cx="28" cy="30" r="2" fill="#fff" opacity="0.9"/>' +
          '<circle cx="170" cy="38" r="2.2" fill="#bae6fd" opacity="0.9"/>' +
          '<circle cx="48" cy="76" r="1.4" fill="#fff" opacity="0.7"/>' +
          '<circle cx="152" cy="96" r="1.6" fill="#fde68a" opacity="0.8"/>' +
          '<circle cx="88" cy="22" r="1.5" fill="#fff" opacity="0.85"/>' +
          '<circle cx="158" cy="44" r="16" fill="#6366f1" opacity="0.75"/>' +
          '<ellipse cx="158" cy="44" rx="28" ry="6" fill="none" stroke="#c4b5fd" stroke-width="2.5" transform="rotate(-18 158 44)"/>'
        );
      case 'bg_forest':
      default:
        return (
          '<defs>' +
            '<linearGradient id="' + uid + '-sky" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#0f2942"/>' +
              '<stop offset="100%" stop-color="#134e4a"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<rect width="200" height="200" fill="url(#' + uid + '-sky)"/>' +
          '<circle cx="156" cy="40" r="16" fill="#fef3c7" opacity="0.9"/>' +
          '<circle cx="38" cy="36" r="1.6" fill="#fff" opacity="0.8"/>' +
          '<circle cx="72" cy="24" r="1.2" fill="#fff" opacity="0.7"/>' +
          '<polygon points="24,165 44,105 64,165" fill="#065f46"/>' +
          '<polygon points="138,165 162,98 186,165" fill="#065f46"/>' +
          '<path d="M0 155 Q100 132 200 155 L200 200 L0 200 Z" fill="#064e3b"/>'
        );
    }
  }

  function renderBodyLayer(skinColor) {
    const skin = skinColor || '#f5cba7';
    return (
      /* Torso base / shoulders */
      '<path d="M46 200 C46 154 70 140 100 140 C130 140 154 154 154 200 Z" fill="' + skin + '"/>' +
      /* Neck */
      '<rect x="87" y="118" width="26" height="28" rx="10" fill="' + skin + '"/>' +
      '<path d="M87 124 Q100 134 113 124 L113 132 Q100 140 87 132 Z" fill="rgba(0,0,0,0.12)"/>' +
      /* Ears */
      '<circle cx="60" cy="92" r="9" fill="' + skin + '"/>' +
      '<circle cx="140" cy="92" r="9" fill="' + skin + '"/>' +
      /* Head */
      '<rect x="62" y="50" width="76" height="80" rx="36" fill="' + skin + '"/>'
    );
  }

  function renderOutfitLayer(outfitId) {
    switch (outfitId) {
      case 'outfit_coder':
        return (
          '<path d="M44 200 C44 150 68 138 100 138 C132 138 156 150 156 200 Z" fill="#1e293b"/>' +
          '<path d="M74 139 L100 166 L126 139 L115 135 L100 148 L85 135 Z" fill="#0ea5e9"/>' +
          '<rect x="98" y="156" width="4" height="44" fill="#38bdf8"/>' +
          '<circle cx="84" cy="175" r="3.5" fill="#38bdf8" opacity="0.8"/>' +
          '<circle cx="116" cy="175" r="3.5" fill="#38bdf8" opacity="0.8"/>'
        );
      case 'outfit_scholar':
        return (
          '<path d="M42 200 C42 148 68 138 100 138 C132 138 158 148 158 200 Z" fill="#065f46"/>' +
          '<path d="M78 139 L100 185 L122 139 Z" fill="#f8fafc"/>' +
          '<path d="M84 139 L100 188 L116 139" fill="none" stroke="#f59e0b" stroke-width="5"/>' +
          '<circle cx="100" cy="166" r="5" fill="#f59e0b"/>'
        );
      case 'outfit_mage':
        return (
          '<path d="M40 200 C40 146 66 136 100 136 C134 136 160 146 160 200 Z" fill="#4c1d95"/>' +
          '<path d="M68 140 L100 176 L132 140" fill="none" stroke="#fbbf24" stroke-width="4"/>' +
          '<polygon points="100,164 104,173 113,173 106,178 109,187 100,182 91,187 94,178 87,173 96,173" fill="#fbbf24"/>'
        );
      case 'outfit_basic':
      default:
        return (
          '<path d="M46 200 C46 152 68 140 100 140 C132 140 154 152 154 200 Z" fill="#2563eb"/>' +
          '<path d="M82 140 Q100 156 118 140" fill="none" stroke="#93c5fd" stroke-width="4" stroke-linecap="round"/>'
        );
    }
  }

  function renderHairMarkup(hairStyle, hairColor) {
    const color = hairColor || '#2c3e50';
    switch (hairStyle) {
      case 'hair_spiky':
        return (
          '<path d="M58 84 C56 54 74 34 100 34 C126 34 144 54 142 84 C138 66 126 56 116 58 L108 42 L96 56 L84 42 L74 58 C66 58 60 68 58 84 Z" fill="' + color + '"/>'
        );
      case 'hair_long':
        return (
          '<path d="M54 88 C52 46 74 34 100 34 C126 34 148 46 146 88 L152 146 C144 150 136 144 134 132 L134 74 C122 60 78 60 66 74 L66 132 C64 144 56 150 48 146 Z" fill="' + color + '"/>'
        );
      case 'hair_bob':
        return (
          '<path d="M55 96 C54 48 74 35 100 35 C126 35 146 48 145 96 C142 114 134 120 128 118 L132 74 C118 58 82 58 68 74 L72 118 C66 120 58 114 55 96 Z" fill="' + color + '"/>'
        );
      case 'hair_curly':
        return (
          '<g fill="' + color + '">' +
            '<circle cx="68" cy="58" r="16"/>' +
            '<circle cx="86" cy="46" r="18"/>' +
            '<circle cx="110" cy="46" r="18"/>' +
            '<circle cx="130" cy="58" r="16"/>' +
            '<circle cx="60" cy="76" r="12"/>' +
            '<circle cx="140" cy="76" r="12"/>' +
          '</g>'
        );
      case 'hair_short':
      default:
        return (
          '<path d="M58 86 C58 50 76 36 100 36 C124 36 142 50 142 86 C138 68 124 58 100 58 C76 58 62 68 58 86 Z" fill="' + color + '"/>'
        );
    }
  }

  function getMoodFromHp(hp, maxHp) {
    const ratio = maxHp > 0 ? hp / maxHp : 1;
    if (ratio < 0.4) return 'injured';
    if (ratio < 0.7) return 'tired';
    return 'happy';
  }

  function renderFaceLayer(avatarState, mood) {
    const activeMood = mood || 'happy';
    let expressionMarkup = '';

    if (activeMood === 'injured') {
      expressionMarkup =
        /* Worried tilted eyebrows */
        '<path d="M73 82 L89 77" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M127 82 L111 77" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>' +
        /* Strained eyes */
        '<path d="M77 88 L86 92 L77 96" fill="none" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M123 88 L114 92 L123 96" fill="none" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        /* Frown */
        '<path d="M90 113 Q100 105 110 113" fill="none" stroke="#7c2d12" stroke-width="2.8" stroke-linecap="round"/>' +
        /* Cheek bandage plaster */
        '<g transform="rotate(-14 123 103)">' +
          '<rect x="114" y="99" width="18" height="8" rx="3" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>' +
          '<rect x="120" y="99" width="6" height="8" fill="#e2e8f0"/>' +
        '</g>' +
        /* Sweat drop */
        '<path d="M132 69 C136 75 135 81 131 81 C127 81 126 75 132 69 Z" fill="#38bdf8"/>';
    } else if (activeMood === 'tired') {
      expressionMarkup =
        /* Droopy eyebrows */
        '<path d="M74 81 Q82 78 90 80" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M110 80 Q118 78 126 81" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>' +
        /* Half-lidded eyes */
        '<circle cx="82" cy="92" r="4.8" fill="#0f172a"/>' +
        '<circle cx="118" cy="92" r="4.8" fill="#0f172a"/>' +
        '<rect x="75" y="86" width="14" height="4.5" fill="' + (avatarState.skinColor || '#f5cba7') + '"/>' +
        '<rect x="111" y="86" width="14" height="4.5" fill="' + (avatarState.skinColor || '#f5cba7') + '"/>' +
        '<circle cx="83.4" cy="91.5" r="1.4" fill="#ffffff"/>' +
        '<circle cx="119.4" cy="91.5" r="1.4" fill="#ffffff"/>' +
        /* Wavy mouth */
        '<path d="M90 110 Q95 107 100 110 Q105 113 110 110" fill="none" stroke="#7c2d12" stroke-width="2.6" stroke-linecap="round"/>' +
        /* Sweat drop */
        '<path d="M132 71 C135 76 134 81 131 81 C128 81 127 76 132 71 Z" fill="#38bdf8"/>';
    } else {
      expressionMarkup =
        /* Eyebrows */
        '<path d="M74 80 Q82 76 90 80" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M110 80 Q118 76 126 80" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>' +
        /* Eyes */
        '<circle cx="82" cy="91" r="5" fill="#0f172a"/>' +
        '<circle cx="118" cy="91" r="5" fill="#0f172a"/>' +
        '<circle cx="83.6" cy="89.4" r="1.8" fill="#ffffff"/>' +
        '<circle cx="119.6" cy="89.4" r="1.8" fill="#ffffff"/>' +
        /* Cheeks */
        '<ellipse cx="73" cy="101" rx="5.5" ry="3" fill="#f43f5e" opacity="0.24"/>' +
        '<ellipse cx="127" cy="101" rx="5.5" ry="3" fill="#f43f5e" opacity="0.24"/>' +
        /* Smile */
        '<path d="M90 107 Q100 116 110 107" fill="none" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/>';
    }

    return expressionMarkup + renderHairMarkup(avatarState.hairStyle, avatarState.hairColor);
  }

  function renderAccessoryLayer(accId) {
    switch (accId) {
      case 'acc_glasses':
        return (
          '<g fill="none" stroke="#0f172a" stroke-width="3">' +
            '<rect x="69" y="82" width="24" height="17" rx="5" fill="rgba(56,189,248,0.14)"/>' +
            '<rect x="107" y="82" width="24" height="17" rx="5" fill="rgba(56,189,248,0.14)"/>' +
            '<line x1="93" y1="90" x2="107" y2="90"/>' +
          '</g>'
        );
      case 'acc_headphones':
        return (
          '<g>' +
            '<path d="M55 90 C55 44 145 44 145 90" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/>' +
            '<rect x="48" y="79" width="13" height="26" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>' +
            '<rect x="139" y="79" width="13" height="26" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>' +
          '</g>'
        );
      case 'acc_grad_cap':
        return (
          '<g>' +
            '<polygon points="100,22 152,38 100,52 48,38" fill="#0f172a" stroke="#334155" stroke-width="2"/>' +
            '<rect x="74" y="42" width="52" height="13" rx="3" fill="#1e293b"/>' +
            '<line x1="142" y1="40" x2="142" y2="64" stroke="#f59e0b" stroke-width="2.5"/>' +
            '<circle cx="142" cy="66" r="4" fill="#f59e0b"/>' +
          '</g>'
        );
      case 'acc_crown':
        return (
          '<g>' +
            '<polygon points="68,48 73,26 88,38 100,20 112,38 127,26 132,48" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.5"/>' +
            '<rect x="68" y="45" width="64" height="7" rx="2" fill="#d97706"/>' +
            '<circle cx="100" cy="36" r="3.2" fill="#ef4444"/>' +
            '<circle cx="82" cy="40" r="2.5" fill="#38bdf8"/>' +
            '<circle cx="118" cy="40" r="2.5" fill="#38bdf8"/>' +
          '</g>'
        );
      case 'acc_none':
      default:
        return '';
    }
  }

  function buildAvatarSvg(avatarState, options) {
    const opts = options || {};
    const uid = opts.uid || 'av';
    const isPrimary = Boolean(opts.primary);
    const mood = opts.mood || 'happy';

    function layerAttrs(idName) {
      return isPrimary
        ? 'id="' + idName + '" class="' + idName + '"'
        : 'class="' + idName + '" data-layer="' + idName + '"';
    }

    return (
      '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Karakter Avatar">' +
        '<g ' + layerAttrs('layer-bg') + '>' + renderBackgroundLayer(avatarState.background, uid) + '</g>' +
        '<g ' + layerAttrs('layer-body') + '>' + renderBodyLayer(avatarState.skinColor) + '</g>' +
        '<g ' + layerAttrs('layer-outfit') + '>' + renderOutfitLayer(avatarState.outfit) + '</g>' +
        '<g ' + layerAttrs('layer-face') + '>' + renderFaceLayer(avatarState, mood) + '</g>' +
        '<g ' + layerAttrs('layer-accessory') + '>' + renderAccessoryLayer(avatarState.accessory) + '</g>' +
      '</svg>'
    );
  }

  function renderItemThumbnailSvg(category, itemId, baseAvatarState) {
    const previewState = Object.assign({}, baseAvatarState);
    previewState[category] = itemId;
    if (category === 'background') {
      return (
        '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
          '<g>' + renderBackgroundLayer(itemId, 'th-' + itemId) + '</g>' +
        '</svg>'
      );
    }
    if (category === 'outfit') {
      return (
        '<svg viewBox="30 115 140 85" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
          '<rect x="30" y="115" width="140" height="85" fill="#0e1628"/>' +
          '<g>' + renderBodyLayer(previewState.skinColor) + '</g>' +
          '<g>' + renderOutfitLayer(itemId) + '</g>' +
        '</svg>'
      );
    }
    return buildAvatarSvg(previewState, { uid: 'th-' + itemId, primary: false });
  }

  function renderAvatarInto(containerEl, avatarState, options) {
    if (!containerEl) return;
    containerEl.innerHTML = buildAvatarSvg(avatarState, options);
  }

  function isItemUnlocked(state, itemId) {
    return state.avatar.unlockedItems.indexOf(itemId) !== -1;
  }

  function findCatalogItem(category, itemId) {
    const list = Config.AVATAR_CATALOG[category] || [];
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].id === itemId) {
        return list[i];
      }
    }
    return null;
  }

  function buyOrEquipItem(state, category, itemId) {
    const item = findCatalogItem(category, itemId);
    if (!item) {
      return { ok: false, message: 'Item tidak ditemukan.' };
    }

    if (isItemUnlocked(state, itemId)) {
      state.avatar[category] = itemId;
      return {
        ok: true,
        action: 'equipped',
        item: item,
        message: item.name + ' dipasang!'
      };
    }

    if (state.player.level < item.minLevel) {
      return {
        ok: false,
        message: 'Butuh Level ' + item.minLevel + ' untuk membuka ' + item.name + '.'
      };
    }

    if (state.player.coins < item.price) {
      return {
        ok: false,
        message: 'Koin belum cukup (butuh ' + item.price + ' koin).'
      };
    }

    state.player.coins -= item.price;
    state.avatar.unlockedItems.push(itemId);
    state.avatar[category] = itemId;

    return {
      ok: true,
      action: 'bought',
      item: item,
      message: item.name + ' berhasil dibeli & dipasang!'
    };
  }

  function setAppearance(state, updates) {
    if (updates.skinColor) {
      state.avatar.skinColor = updates.skinColor;
    }
    if (updates.hairColor) {
      state.avatar.hairColor = updates.hairColor;
    }
    if (updates.hairStyle) {
      state.avatar.hairStyle = updates.hairStyle;
    }
  }

  AppModules.Avatar = {
    getMoodFromHp: getMoodFromHp,
    buildAvatarSvg: buildAvatarSvg,
    renderItemThumbnailSvg: renderItemThumbnailSvg,
    renderAvatarInto: renderAvatarInto,
    isItemUnlocked: isItemUnlocked,
    buyOrEquipItem: buyOrEquipItem,
    setAppearance: setAppearance
  };
})(window);
