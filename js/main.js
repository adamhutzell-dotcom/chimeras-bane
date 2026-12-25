    'use strict';

    /* ==================== CORE CONSTANTS & PURE DATA ==================== */
    var WORLD_HALF = 1440;
    var SAVE_KEY = 'chimeras_bane_save_v3';
    var VILLAGE_SAFE_R = 22;
    var TREE_COUNT = 84;
    var NODE_COUNT = 24;
    var MONSTER_COUNT = 84;
    var PICKUP_RANGE = 5.0;
    var MAX_HERO_LEVEL = 200;

    function getXpToNextLevel(lv) {
      if (lv >= MAX_HERO_LEVEL) return 0;
      return Math.floor(210 * Math.pow(Math.max(1, lv), 1.56) + 95 * Math.max(1, lv));
    }

    var REALMS = [
      { id: 0, name: 'Emerald Meadows',  minLv: 1,   sky: '#7aa9cf', fog: '#b5c8d1', ground: '#4e5f34', groundAlt: '#3f4e2a', tree: '#3b4d27', trunk: '#4b3726', accent: '#c9b468', archPool: ['treant','wolf','boar','goblin','spider','troll','griffin','dragon_emerald'] },
      { id: 1, name: 'Whispering Pines', minLv: 15,  sky: '#6ca6c1', fog: '#94bccf', ground: '#3e6e48', groundAlt: '#335c3b', tree: '#1d5336', trunk: '#533522', accent: '#80e5ff', archPool: ['wolf','boar','spider','goblin','treant','troll','ogre','werewolf','dragon_emerald','dragon_venom'] },
      { id: 2, name: 'Sunscorch Dunes',  minLv: 32,  sky: '#ffbe76', fog: '#f5cfa0', ground: '#d4a359', groundAlt: '#bc8d47', tree: '#7f8c39', trunk: '#7d5b34', accent: '#ff7b00', archPool: ['spider','skeleton','orc','ogre','boar','gargoyle','manticore','wyvern','dragon_solar','dragon_crimson'] },
      { id: 3, name: 'Frostfang Peaks',  minLv: 52,  sky: '#9fc5e8', fog: '#c8dff2', ground: '#d7e6f5', groundAlt: '#b8cfe6', tree: '#3b6d7c', trunk: '#4f4038', accent: '#00f6ff', archPool: ['wolf','werewolf','golem','minotaur','gargoyle','griffin','wyvern','dragon_frost'] },
      { id: 4, name: 'Ashen Caldera',    minLv: 74,  sky: '#593330', fog: '#7c453e', ground: '#4a3d3c', groundAlt: '#382d2d', tree: '#5e2f28', trunk: '#261e1d', accent: '#ff5226', archPool: ['orc','ogre','golem','cerberus','manticore','wyvern','minotaur','abyssal','dragon_crimson','dragon_elder','chimera'] },
      { id: 5, name: 'Sunken Marsh',     minLv: 96,  sky: '#4b6e68', fog: '#66887f', ground: '#465e46', groundAlt: '#354935', tree: '#2f5946', trunk: '#423828', accent: '#7cffb2', archPool: ['treant','troll','spider','skeleton','lich','werewolf','boar','dragon_venom','dragon_undead','chimera'] },
      { id: 6, name: 'Crystal Caverns',  minLv: 120, sky: '#2f2957', fog: '#483e7a', ground: '#4f487a', groundAlt: '#3d3763', tree: '#69c2ff', trunk: '#3a345c', accent: '#ff66f0', archPool: ['gargoyle','golem','spider','skeleton','lich','manticore','dragon_frost','dragon_storm','chimera'] },
      { id: 7, name: 'Stormspire Ridge', minLv: 144, sky: '#34495e', fog: '#526c84', ground: '#5a6b7c', groundAlt: '#485766', tree: '#2d566d', trunk: '#3d3a3a', accent: '#6be7ff', archPool: ['gargoyle','golem','griffin','cerberus','werewolf','abyssal','dragon_storm','dragon_elder','chimera'] },
      { id: 8, name: 'Voidrift Wastes',  minLv: 168, sky: '#1e1033', fog: '#321a52', ground: '#38244f', groundAlt: '#2b1a3d', tree: '#9c27b0', trunk: '#20132e', accent: '#ff2bd6', archPool: ['abyssal','lich','cerberus','manticore','minotaur','orc','skeleton','dragon_shadow','dragon_undead','dragon_elder','chimera'] },
      { id: 9, name: 'Astral Sanctum',   minLv: 186, sky: '#141338', fog: '#242263', ground: '#2c316e', groundAlt: '#212557', tree: '#56e2ff', trunk: '#4f3b8f', accent: '#ffe66d', archPool: ['abyssal','lich','griffin','cerberus','golem','gargoyle','dragon_solar','dragon_shadow','dragon_elder','chimera'] }
    ];

    var SLOT_DEFS = [
      { id: 'weapon',     label: 'Weapon',       icon: '⚔️', base: { atk: 6 } },
      { id: 'shield',     label: 'Shield',       icon: '🛡️', base: { armor: 4 } },
      { id: 'helmet',     label: 'Helmet',       icon: '🪖', base: { armor: 3, maxHp: 12 } },
      { id: 'armor',      label: 'Armor',        icon: '🧥', base: { armor: 5, maxHp: 22 } },
      { id: 'gloves',     label: 'Gloves',       icon: '🧤', base: { atk: 2, critChance: 2 } },
      { id: 'boots',      label: 'Boots',        icon: '👢', base: { armor: 2, moveSpeed: 3 } },
      { id: 'ring',       label: 'Ring',         icon: '💍', base: { maxMp: 10, spellPower: 4 } },
      { id: 'amulet',     label: 'Amulet',       icon: '📿', base: { maxHp: 14, critDmg: 6 } },
      { id: 'pickaxe',    label: 'Pickaxe',      icon: '⛏️', isTool: true, base: { oreYield: 14 } },
      { id: 'axe',        label: 'Axe',          icon: '🪓', isTool: true, base: { woodYield: 14 } },
      { id: 'fishingRod', label: 'Fishing Pole', icon: '🎣', isTool: true, base: { fishBonus: 14 } }
    ];

    var RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'cosmic'];

    var RARITY_COLORS = {
      common:    '#dfe4ec',
      uncommon:  '#34d399',
      rare:      '#38bdf8',
      epic:      '#c084fc',
      legendary: '#fbbf24',
      mythic:    '#ff4d4f',
      cosmic:    '#ff2bd6'
    };

    var RARITY_HEX = {
      common:    0xdfe4ec,
      uncommon:  0x34d399,
      rare:      0x38bdf8,
      epic:      0xc084fc,
      legendary: 0xfbbf24,
      mythic:    0xff4d4f,
      cosmic:    0xff2bd6
    };

    var RARITY_MULT = {
      common: 1.0, uncommon: 1.3, rare: 1.65, epic: 2.05, legendary: 2.5, mythic: 3.0, cosmic: 3.7
    };

    var COSMIC_PALETTE = [0x4b00ff, 0xff2bd6, 0x1f6bff, 0x00f6ff, 0xc792ff, 0xffe66d];

    /* Pure-JS hex tint helper (zero THREE dependency) */
    function tintHexStr(hexStr, f) {
      var h = String(hexStr || '#888888').replace('#', '');
      var n = parseInt(h, 16);
      var r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * f)));
      var g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * f)));
      var b = Math.max(0, Math.min(255, Math.round((n & 255) * f)));
      return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    var ARCHETYPES = [
      { id: 'treant',         label: 'Barkheart Treant',       baseHex: '#4b6b3a', hp: 1.15, atk: 0.8,  speed: 3.4, scale: 0.96, fightStyle: 'slam' },
      { id: 'wolf',           label: 'Dire Wolf',              baseHex: '#656a72', hp: 1.1,  atk: 1.15, speed: 5.8, scale: 1.0,  fightStyle: 'charge' },
      { id: 'goblin',         label: 'Goblin Shaman',          baseHex: '#546835', hp: 1.05, atk: 1.0,  speed: 4.8, scale: 0.95, fightStyle: 'skirmish' },
      { id: 'orc',            label: 'Orc Berserker',          baseHex: '#425729', hp: 1.55, atk: 1.35, speed: 4.1, scale: 1.25, fightStyle: 'slam' },
      { id: 'spider',         label: 'Dread Spider',           baseHex: '#3d3540', hp: 1.08, atk: 1.12, speed: 5.1, scale: 1.05, fightStyle: 'venom' },
      { id: 'skeleton',       label: 'Skeleton Knight',        baseHex: '#c8bfa8', hp: 1.15, atk: 1.15, speed: 4.3, scale: 1.05, fightStyle: 'duelist' },
      { id: 'gargoyle',       label: 'Stone Gargoyle',         baseHex: '#52657a', hp: 1.35, atk: 1.22, speed: 4.4, scale: 1.12, fightStyle: 'venom' },
      { id: 'boar',           label: 'Razorback Boar',         baseHex: '#664733', hp: 1.25, atk: 1.08, speed: 5.0, scale: 1.0,  fightStyle: 'charge' },
      { id: 'golem',          label: 'Runic Golem',            baseHex: '#645f59', hp: 2.1,  atk: 1.35, speed: 3.1, scale: 1.45, fightStyle: 'slam' },
      { id: 'abyssal',        label: 'Abyssal Demon Lord',     baseHex: '#4f243c', hp: 1.65, atk: 1.45, speed: 4.8, scale: 1.18, fightStyle: 'duelist' },
      { id: 'wyvern',         label: 'Crimson Wyvern',         baseHex: '#8c3b2b', hp: 1.85, atk: 1.55, speed: 5.0, scale: 1.35, fightStyle: 'dragon' },
      { id: 'minotaur',       label: 'Horned Minotaur',        baseHex: '#69391e', hp: 2.0,  atk: 1.5,  speed: 4.2, scale: 1.5,  fightStyle: 'charge' },
      { id: 'werewolf',       label: 'Shadow Werewolf',        baseHex: '#454857', hp: 1.45, atk: 1.38, speed: 5.6, scale: 1.15, fightStyle: 'skirmish' },
      { id: 'chimera',        label: 'Dread Chimera',          baseHex: '#6b3848', hp: 3.2,  atk: 1.85, speed: 4.6, scale: 1.7,  fightStyle: 'dragon' },
      { id: 'troll',          label: 'Forest Troll',           baseHex: '#4a6b48', hp: 1.75, atk: 1.32, speed: 3.8, scale: 1.32, fightStyle: 'slam' },
      { id: 'ogre',           label: 'Brute Ogre',             baseHex: '#7d6852', hp: 1.95, atk: 1.44, speed: 3.6, scale: 1.40, fightStyle: 'slam' },
      { id: 'lich',           label: 'Undead Lich',            baseHex: '#634791', hp: 1.55, atk: 1.56, speed: 4.2, scale: 1.15, fightStyle: 'venom' },
      { id: 'griffin',        label: 'Stormwing Griffin',      baseHex: '#a3824c', hp: 1.65, atk: 1.42, speed: 5.5, scale: 1.28, fightStyle: 'charge' },
      { id: 'cerberus',       label: 'Three-Headed Cerberus',  baseHex: '#6e2824', hp: 2.10, atk: 1.62, speed: 5.4, scale: 1.34, fightStyle: 'charge' },
      { id: 'manticore',      label: 'Venomtail Manticore',    baseHex: '#8a4c2a', hp: 1.90, atk: 1.54, speed: 5.0, scale: 1.32, fightStyle: 'venom' },
      { id: 'mimic',          label: 'Treasure Mimic',         baseHex: '#c88a28', hp: 2.55, atk: 1.48, speed: 4.9, scale: 1.18, fightStyle: 'charge' },
      { id: 'dragon_emerald', label: 'Emerald Meadow Drake',   baseHex: '#259656', hp: 1.75, atk: 1.35, speed: 4.7, scale: 1.25, fightStyle: 'dragon', breathHex: '#34d399' },
      { id: 'dragon_crimson', label: 'Crimson Ember Dragon',   baseHex: '#c02626', hp: 2.35, atk: 1.65, speed: 4.8, scale: 1.42, fightStyle: 'dragon', breathHex: '#ff4500' },
      { id: 'dragon_frost',   label: 'Glacial Frost Dragon',   baseHex: '#2482c2', hp: 2.30, atk: 1.60, speed: 4.7, scale: 1.40, fightStyle: 'dragon', breathHex: '#38bdf8' },
      { id: 'dragon_storm',   label: 'Stormscale Sky Dragon',  baseHex: '#3256bd', hp: 2.25, atk: 1.68, speed: 5.3, scale: 1.38, fightStyle: 'dragon', breathHex: '#60a5fa' },
      { id: 'dragon_venom',   label: 'Venomfang Bog Dragon',   baseHex: '#3d7a36', hp: 2.05, atk: 1.52, speed: 4.9, scale: 1.32, fightStyle: 'dragon', breathHex: '#84cc16' },
      { id: 'dragon_solar',   label: 'Golden Solar Dragon',    baseHex: '#d99b1e', hp: 2.55, atk: 1.72, speed: 5.0, scale: 1.46, fightStyle: 'dragon', breathHex: '#facc15' },
      { id: 'dragon_shadow',  label: 'Obsidian Shadow Dragon', baseHex: '#5b3999', hp: 2.65, atk: 1.80, speed: 5.2, scale: 1.48, fightStyle: 'dragon', breathHex: '#a855f7' },
      { id: 'dragon_undead',  label: 'Bonecrest Undead Wyrm',  baseHex: '#cfc7b4', hp: 2.75, atk: 1.76, speed: 4.5, scale: 1.50, fightStyle: 'dragon', breathHex: '#38bdf8' },
      { id: 'dragon_elder',   label: 'Elder Three-Headed Hydra',baseHex: '#8f1d45', hp: 3.60, atk: 2.05, speed: 4.9, scale: 1.72, fightStyle: 'dragon', breathHex: '#ff2bd6' }
    ];

    var REALM_BESTIARY_PREFIXES = [
      ['Verdant', 'Bramble', 'Meadow', 'Briar'],
      ['Timber', 'Hollow', 'Frostbark', 'Silver'],
      ['Sunscorch', 'Dune', 'Sandstone', 'Mirage'],
      ['Frostfang', 'Glacial', 'Rime', 'Boreal'],
      ['Cinder', 'Magma', 'Ashen', 'Volcanic'],
      ['Mire', 'Blight', 'Fen', 'Murk'],
      ['Prism', 'Crystal', 'Runic', 'Amethyst'],
      ['Storm', 'Tempest', 'Thunder', 'Gale'],
      ['Void', 'Abyssal', 'Shadow', 'Eclipse'],
      ['Astral', 'Monarch', 'Celestial', 'Sovereign']
    ];

    function pickMonsterTemperament(archetypeId, isBoss, seed) {
      if (isBoss) return 'hostile';
      if (archetypeId === 'dragon_emerald') return 'neutral';
      if (archetypeId.indexOf('dragon_') === 0) return 'hostile';
      if (archetypeId === 'wolf' || archetypeId === 'orc' || archetypeId === 'wyvern' ||
          archetypeId === 'minotaur' || archetypeId === 'abyssal' || archetypeId === 'werewolf' ||
          archetypeId === 'chimera') {
        return 'hostile';
      }
      if (archetypeId === 'treant' || archetypeId === 'golem') return 'neutral';
      var r = Math.abs(Math.sin((seed || 1) * 12.9898) * 43758.5453) % 1;
      if (r < 0.25) return 'passive';
      return 'neutral';
    }

    /* Build BESTIARY across all 23 archetypes + 30 unique Named World Bosses (440 creatures, Lv 1..200) */
    var BESTIARY = (function () {
      var list = [];
      var idx = 0;
      for (var a = 0; a < ARCHETYPES.length; a++) {
        var arch = ARCHETYPES[a];
        var isDragon = arch.id.indexOf('dragon_') === 0;
        var count = isDragon ? 10 : (a < 12 ? 23 : 22);
        for (var v = 0; v < count; v++) {
          var realmIdx = isDragon ? v : Math.min(9, Math.floor((v / count) * 10));
          var isBoss = (v === count - 1) || ((arch.id === 'chimera' || arch.id === 'dragon_elder') && v % 3 === 2);
          var lv = Math.min(MAX_HERO_LEVEL, Math.max(1, REALMS[realmIdx].minLv + (v % 12) + (isBoss ? 5 : 0) + (isDragon ? 3 : 0)));
          var tint = isDragon ? (0.86 + ((v * 13 + a * 19) % 28) / 100) : (0.72 + ((v * 17 + a * 31) % 52) / 100);
          var rPrefs = REALM_BESTIARY_PREFIXES[realmIdx] || REALM_BESTIARY_PREFIXES[0];
          var pref = rPrefs[(v + a) % rPrefs.length];
          var isFinalRealm = (realmIdx === REALMS.length - 1);
          var finalHpM = isFinalRealm ? 4.2 : 1.0;
          var finalAtkM = isFinalRealm ? 2.8 : 1.0;
          var finalSpdM = isFinalRealm ? 1.22 : 1.0;
          var finalRewM = isFinalRealm ? 2.0 : 1.0;
          list.push({
            id: 'm_' + idx,
            name: (isBoss ? '👑 ' : '') + pref + ' ' + arch.label,
            archetype: arch.id,
            isDragon: isDragon,
            breathHex: arch.breathHex || '#ff6b2b',
            fightStyle: arch.fightStyle || 'skirmish',
            realm: realmIdx,
            level: lv,
            boss: isBoss,
            color: tintHexStr(arch.baseHex, tint),
            temperament: isFinalRealm ? 'hostile' : pickMonsterTemperament(arch.id, isBoss, idx + 7),
            maxHp: Math.round((95 + lv * 42 + Math.pow(lv, 1.32) * 4.5) * arch.hp * (isBoss ? 3.4 : 1) * finalHpM),
            atk: Math.round((10 + lv * 3.8 + Math.pow(lv, 1.15) * 0.65) * arch.atk * (isBoss ? 1.85 : 1) * finalAtkM),
            speed: arch.speed * (isBoss ? 1.08 : 1) * finalSpdM,
            scale: arch.scale * (isBoss ? 1.28 : 1),
            xp: Math.round((28 + lv * 14 + Math.pow(lv, 1.2) * 2.2) * (isBoss ? 3.6 : (isDragon ? 1.95 : 1)) * finalRewM),
            gold: Math.round((12 + lv * 5) * (isBoss ? 4.0 : (isDragon ? 2.2 : 1)) * finalRewM)
          });
          idx++;
        }
      }
      // Register all 30 Named World Bosses (3 unique bosses per map!)
      var nbList = (window.RpgSystems && window.RpgSystems.NAMED_WORLD_BOSSES) ? window.RpgSystems.NAMED_WORLD_BOSSES : [];
      for (var ni = 0; ni < nbList.length; ni++) {
        var nb = nbList[ni];
        var nbArch = ARCHETYPES.find(function (ar) { return ar.id === nb.archetype; }) || ARCHETYPES[0];
        var nbIsDragon = nb.archetype.indexOf('dragon_') === 0 || nb.archetype === 'wyvern';
        var nLv = Math.min(MAX_HERO_LEVEL, nb.level);
        var nbFinal = (nb.realm === REALMS.length - 1);
        list.push({
          id: nb.id,
          name: '👑 ' + nb.name,
          title: nb.title,
          namedBoss: true,
          boss: true,
          archetype: nb.archetype,
          isDragon: nbIsDragon,
          breathHex: nb.breathHex || nbArch.breathHex || '#ff4500',
          fightStyle: nb.fightStyle || nbArch.fightStyle || 'dragon',
          realm: nb.realm,
          level: nLv,
          lairX: nb.x,
          lairZ: nb.z,
          color: nb.color || nbArch.baseHex,
          temperament: 'hostile',
          maxHp: Math.round((125 + nLv * 48 + Math.pow(nLv, 1.34) * 5.2) * nbArch.hp * (nb.hpMult || 4.2) * (nbFinal ? 3.2 : 1.0)),
          atk: Math.round((12 + nLv * 4.2 + Math.pow(nLv, 1.16) * 0.72) * nbArch.atk * (nb.atkMult || 2.0) * (nbFinal ? 2.2 : 1.0)),
          speed: nbArch.speed * (nbFinal ? 1.24 : 1.12),
          scale: nb.scale || (nbArch.scale * 1.45),
          xp: Math.round((85 + nLv * 38 + Math.pow(nLv, 1.35) * 6.5) * 2.2 * (nbFinal ? 1.8 : 1.0)),
          gold: Math.round((75 + nLv * 24) * 2.4 * (nbFinal ? 1.8 : 1.0))
        });
      }
      return list;
    })();

    var BUFF_DEFS = [
      { key: 'atk',        label: 'Attack Power',    cat: 'Offense',     unit: '',  step: 2,   icon: '⚔️' },
      { key: 'critChance', label: 'Crit Chance',     cat: 'Offense',     unit: '%', step: 1,   icon: '🎯' },
      { key: 'critDmg',    label: 'Crit Damage',     cat: 'Offense',     unit: '%', step: 4,   icon: '💥' },
      { key: 'atkSpeed',   label: 'Attack Speed',    cat: 'Offense',     unit: '%', step: 2,   icon: '🗡️' },
      { key: 'reach',      label: 'Strike Reach',    cat: 'Offense',     unit: 'm', step: 0.08,icon: '📏' },
      { key: 'armor',      label: 'Armor Defense',   cat: 'Defense',     unit: '',  step: 2,   icon: '🛡️' },
      { key: 'blockGuard', label: 'Block Guard',     cat: 'Defense',     unit: '%', step: 1.5, icon: '🧱' },
      { key: 'dodge',      label: 'Dodge Chance',    cat: 'Defense',     unit: '%', step: 1,   icon: '💨' },
      { key: 'thorns',     label: 'Thorns Reflect',  cat: 'Defense',     unit: '%', step: 2,   icon: '🌵' },
      { key: 'maxHp',      label: 'Max Health',      cat: 'Sustain',     unit: '',  step: 14,  icon: '❤️' },
      { key: 'hpRegen',    label: 'HP Regen/s',      cat: 'Sustain',     unit: '',  step: 0.6, icon: '💖' },
      { key: 'lifesteal',  label: 'Lifesteal',       cat: 'Sustain',     unit: '%', step: 0.7, icon: '🩸' },
      { key: 'potPower',   label: 'Heal Power',      cat: 'Sustain',     unit: '%', step: 4,   icon: '🧪' },
      { key: 'maxMp',      label: 'Max Mana',        cat: 'Arcane',      unit: '',  step: 10,  icon: '🔮' },
      { key: 'mpRegen',    label: 'Mana Regen/s',    cat: 'Arcane',      unit: '',  step: 0.5, icon: '💧' },
      { key: 'spellPower', label: 'Spell Power',     cat: 'Arcane',      unit: '%', step: 3,   icon: '✨' },
      { key: 'cdr',        label: 'Cooldown Cut',    cat: 'Arcane',      unit: '%', step: 1.2, icon: '⏱️' },
      { key: 'manaSave',   label: 'Mana Savings',    cat: 'Arcane',      unit: '%', step: 1.2, icon: '🌙' },
      { key: 'moveSpeed',  label: 'Move Speed',      cat: 'Mobility',    unit: '%', step: 1.5, icon: '👟' },
      { key: 'jumpBoost',  label: 'Jump Boost',      cat: 'Mobility',    unit: '%', step: 2.5, icon: '🦘' },
      { key: 'woodYield',  label: 'Wood Yield',      cat: 'Gathering',   unit: '%', step: 5,   icon: '🪓' },
      { key: 'oreYield',   label: 'Mining Yield',    cat: 'Gathering',   unit: '%', step: 5,   icon: '⛏️' },
      { key: 'fishBonus',  label: 'Fishing Yield',   cat: 'Gathering',   unit: '%', step: 5,   icon: '🎣' },
      { key: 'goldFind',   label: 'Gold Find',       cat: 'Economy',     unit: '%', step: 4,   icon: '🪙' },
      { key: 'xpGain',     label: 'XP Gain',         cat: 'Economy',     unit: '%', step: 3,   icon: '📈' },
      { key: 'bossDmg',    label: 'Boss Damage',     cat: 'Luck & Boss', unit: '%', step: 3.5, icon: '👑' },
      { key: 'lootLuck',   label: 'Loot Luck',       cat: 'Luck & Boss', unit: '%', step: 1,   icon: '🍀' }
    ];

    function getSkillTreeNodes() {
      return (window.RpgSystems && window.RpgSystems.SKILL_TREE) ? window.RpgSystems.SKILL_TREE : [];
    }

    var SPELLS = [
      { id: 0, name: 'Fireball',   icon: '🔥', cost: 14, cd: 3.0, range: 26, dmgMult: 2.2 },
      { id: 1, name: 'Frost Nova', icon: '❄️', cost: 16, cd: 5.0, range: 9.5, dmgMult: 1.5 },
      { id: 2, name: 'Arcane Bolt',icon: '⚡', cost: 10, cd: 1.8, range: 30, dmgMult: 1.65 },
      { id: 3, name: 'Heal Wave',  icon: '💚', cost: 18, cd: 7.5, range: 0, healPct: 0.36 }
    ];

    /* ==================== GAME STATE (plain JS before Three.js loads) ==================== */
    var playerPos = { x: 0, y: 0, z: 7.5 };
    var playerVel = { x: 0, y: 0, z: 0 };
    var grounded = true;
    var camYaw = 0;
    var camPitch = -0.05;

    function makeStarterItems() {
      return [
        { uid: 'start_sword', kind: 'gear', name: 'Iron Broadsword', slot: 'weapon', rarity: 'common', level: 1, upgradeLv: 0, stats: { atk: 7 } },
        { uid: 'start_shield', kind: 'gear', name: 'Oak Buckler', slot: 'shield', rarity: 'common', level: 1, upgradeLv: 0, stats: { armor: 5 } },
        { uid: 'start_helm', kind: 'gear', name: 'Traveler Leather Cap', slot: 'helmet', rarity: 'common', level: 1, upgradeLv: 0, stats: { armor: 3, maxHp: 12 } },
        { uid: 'start_armor', kind: 'gear', name: 'Traveler Leather Tunic', slot: 'armor', rarity: 'common', level: 1, upgradeLv: 0, stats: { armor: 5, maxHp: 20 } },
        { uid: 'start_boots', kind: 'gear', name: 'Worn Leather Boots', slot: 'boots', rarity: 'common', level: 1, upgradeLv: 0, stats: { armor: 2, moveSpeed: 3 } },
        { uid: 'start_hatchet', kind: 'gear', name: 'Iron Woodcutter Hatchet', slot: 'axe', rarity: 'common', level: 1, upgradeLv: 0, toolKind: 'axe', toolTier: 0, stats: { woodYield: 14 } },
        { uid: 'start_pick', kind: 'gear', name: 'Iron Miner Pickaxe', slot: 'pickaxe', rarity: 'common', level: 1, upgradeLv: 0, toolKind: 'pickaxe', toolTier: 0, stats: { oreYield: 14 } },
        { uid: 'start_rod', kind: 'gear', name: 'Willow Fishing Pole', slot: 'fishingRod', rarity: 'common', level: 1, upgradeLv: 0, toolKind: 'fishingRod', toolTier: 0, stats: { fishBonus: 14 } },
        { uid: 'start_wand', kind: 'gear', name: 'Apprentice Wand', slot: 'weapon', rarity: 'uncommon', level: 1, upgradeLv: 0, stats: { atk: 7, spellPower: 14, maxMp: 12 } }
      ];
    }

    function makeDefaultSkills() {
      return {
        prayer:      { level: 0, xp: 0 },
        mining:      { level: 1, xp: 0 },
        woodcutting: { level: 1, xp: 0 },
        smithing:    { level: 1, xp: 0 },
        fishing:     { level: 1, xp: 0 },
        cooking:     { level: 1, xp: 0 },
        farming:     { level: 1, xp: 0 },
        herblore:    { level: 1, xp: 0 },
        firemaking:  { level: 1, xp: 0 },
        summoning:   { level: 1, xp: 0 }
      };
    }

    var state = {
      running: false,
      runningMode: true,
      realm: 0,
      maxRealmUnlocked: REALMS.length - 1,
      level: 1,
      xp: 0,
      xpToNext: getXpToNextLevel(1),
      gold: 35,
      wood: 0,
      ore: 0,
      potions: 3,
      tp: 4,
      hp: 128,
      maxHp: 128,
      mp: 65,
      maxMp: 65,
      prayer: 16,
      maxPrayer: 16,
      activePrayers: {},
      blocking: false,
      blockStartAt: 0,
      parryEmpowered: false,
      attackCd: 0,
      slashAnim: 0,
      slashType: 0,
      comboStep: 0,
      cleaveCd: 0,
      dashCd: 0,
      dashTimer: 0,
      cooldowns: [0, 0, 0, 0],
      rank: 'E',
      questIdx: 0,
      questProg: {},
      shadowCharges: 2,
      skills: makeDefaultSkills(),
      fishingMethod: 'net',
      rawFish: {},
      cookedFish: {},
      equippedFishId: null,
      seeds: { seed_meadowleaf: 3, seed_bloodroot: 1 },
      herbs: {},
      logsByTier: { log_oak: 0, log_birch: 0, log_ironwood: 0, log_ash: 0, log_astral: 0 },
      upgradeMats: { mat_fang: 2, mat_shard: 0, mat_core: 0, mat_bone: 0, mat_essence: 0 },
      soulRemains: { soul_wisp: 1 },
      lootBag: { ml_whetstone: 1, ml_coin_pouch: 1 },
      farmSlots: [{}, {}, {}, {}, {}, {}, {}, {}],
      capturedSouls: [],
      unlockedPets: [],
      activePetId: null,
      activeBuffs: {},
      villagerWaresSeed: 1,
      cameraMode: 'third',
      discoveredWaystones: {},
      worldTime: 0.16,
      daily: null,
      namedBossKills: {},
      clueScrolls: {},
      activeClue: null,
      cluesCompleted: 0,
      deathVault: [],
      storeReceipts: [],
      inventory: makeStarterItems(),
      equipped: { weapon: 'start_sword', shield: 'start_shield', helmet: 'start_helm', armor: 'start_armor', gloves: null, boots: 'start_boots', ring: null, amulet: null, pickaxe: 'start_pick', axe: 'start_hatchet', fishingRod: 'start_rod' },
      talents: {},
      bestiaryKills: {},
      uidCounter: 120
    };

    var buffs = {};
    var talentCat = 'All';
    var bestiaryFilter = { search: '', realm: 'all', family: 'all', status: 'all', sort: 'default', bossOnly: false };
    var wikiFilter = { search: '', cat: 'all', tier: 'all', sort: 'recommended' };
    var equipUiState = { slotFilter: 'all', compareUid: null, compareSecondUid: null, descUid: null, multiMode: false, selected: {} };
    var bagUiState = { catFilter: 'all', descKey: null, multiMode: false, selected: {} };
    var stallUiState = { tab: 'buy', multiMode: false, selected: {} };
    var mapUiState = { cx: null, cz: null, halfSpan: 520, realm: -1 };
    var salvageBanner = { text: '', until: 0 };
    var talentUiState = { search: '', domain: 'All', filter: 'all', panX: 0, panY: 0, zoom: 0.72 };
    var talentResetConfirmUntil = 0;
    var activeModal = null;
    var activeModalTab = null;
    var modalOpenedAt = 0;
    var modalClosedAt = 0;

    /* Three.js globals initialized only inside initScene() */
    var scene = null, camera = null, renderer = null, toonGrad = null, inkMat = null;
    var worldGroup = null, weaponRig = null, swordMesh = null, swordBladeMat = null, shieldGroup = null, shieldMat = null;
    var weaponRigSetVisuals = null, weaponGlbMats = [], shieldGlbMats = [], rigBase = null;
    var slashArcMesh = null, slashArcMat = null;
    var heroCtrl = null, activeStreamedWorld = null;
    var trees = [], gatherNodes = [], monsters = [], guards = [], villagerNpcs = [], shadowAllies = [], telegraphs = [], activeRaid = null;
    var pendingSystemGate = null, activeGateChallenge = null, nextSystemGateAt = 420 + Math.random() * 120;
    var groundDrops = [], pendingSoulOrbs = [], projectiles = [], particles = [], vfxEffects = [], landmarks = [], campfires = [];
    var portalMesh = null, buyerNpc = null, blacksmithNpc = null, groundMesh = null, hemiLight = null, sunLight = null, rimLight = null;
    var waterMat = null, grassUniforms = { uTime: { value: 0 } };
    var poolLights = { portal: null, lanterns: [], flash: null, flashTimer: 0 };
    var galaxyTex = null;
    var remoteAvatars = new Map();
    var targetMonster = null;
    var nearestLoot = null;
    var nearestInteract = null;
    var titleAngle = 0;
    var animTime = 0;
    var comboResetTimer = 0;
    var lastFrameAt = 0;
    var audioCtx = null;
    var camShake = 0;
    var hitStopTimer = 0;
    var isMobileViewport = (typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 900);
    var gfxQuality = isMobileViewport ? 'fast' : 'high';
    var minimapRotate = false;
    var cameraFov = 65;
    var settingsCoopOpen = false;
    var lastMinimapDrawAt = 0;
    var lastHudDrawAt = 0;
    try {
      var savedGfx = localStorage.getItem('cb_gfx_quality');
      var gfxMigratedV23 = localStorage.getItem('cb_gfx_v23') === '1';
      if (!gfxMigratedV23) {
        // v23 auto-migrates phones previously defaulted to heavy 4K Ultra into smooth Fast mode (4K Ultra remains 1 tap away in Settings)
        if (isMobileViewport && (!savedGfx || savedGfx === 'ultra')) {
          gfxQuality = 'fast';
          localStorage.setItem('cb_gfx_quality', 'fast');
        } else if (savedGfx === 'ultra' || savedGfx === 'high' || savedGfx === 'fast') {
          gfxQuality = savedGfx;
        }
        localStorage.setItem('cb_gfx_v23', '1');
      } else if (savedGfx === 'ultra' || savedGfx === 'high' || savedGfx === 'fast') {
        gfxQuality = savedGfx;
      }
      minimapRotate = localStorage.getItem('cb_minimap_rot') === '1';
      var savedFov = parseInt(localStorage.getItem('cb_cam_fov'), 10);
      if (savedFov === 60 || savedFov === 65 || savedFov === 75) cameraFov = savedFov;
    } catch (_) {}
    window.__cbGfxQuality = gfxQuality;

    /* Input & Fluid Motion states */
    var keys = {};
    var joyTouchId = null, joyOrigin = { x: 0, y: 0 }, joyVec = { x: 0, y: 0 };
    var lookTouchId = null, lookLast = { x: 0, y: 0 };
    var moveVelX = 0, moveVelZ = 0, camYawVel = 0, camPitchVel = 0;
    var smoothCamPos = null;
    var mouseLooking = false;
    var blockTouchIds = new Set();

    /* ==================== UTILITY HELPERS ==================== */
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function formatDurationSec(totalSec) {
      var s = Math.max(0, Math.ceil(totalSec || 0));
      var m = Math.floor(s / 60);
      var r = s % 60;
      if (m <= 0) return r + 's';
      return r > 0 ? (m + 'm ' + r + 's') : (m + 'm');
    }

    function smoothYawTowards(obj, targetYaw, dt, rate) {
      if (!obj) return 0;
      var diff = Math.atan2(Math.sin(targetYaw - obj.rotation.y), Math.cos(targetYaw - obj.rotation.y));
      var step = diff * (1 - Math.exp(-(rate || 9.0) * Math.min(0.05, Math.max(0.001, dt || 0.016))));
      obj.rotation.y += step;
      return step / Math.max(0.008, dt || 0.016);
    }

    function getTerrainHeight(x, z, realmOverride) {
      var rIdx = realmOverride !== undefined ? realmOverride : state.realm;
      if (window.WorldEngine && window.WorldEngine.getTerrainHeight) {
        return window.WorldEngine.getTerrainHeight(x, z, rIdx);
      }
      var h = Math.sin(x * 0.045) * Math.cos(z * 0.042) * 2.2 + Math.sin((x + z) * 0.025) * 1.4;
      if (rIdx === 0) {
        var d = Math.hypot(x, z);
        if (d < 15) return 0;
        if (d < 29) {
          var t = (d - 15) / 14;
          var smooth = t * t * (3 - 2 * t);
          h = h * smooth;
        }
        var pDist = Math.hypot(x - 24, z - 26);
        if (pDist < 12.5) {
          var pt = clamp((pDist - 5.5) / 7.0, 0, 1);
          var pSmooth = pt * pt * (3 - 2 * pt);
          h = -0.95 * (1 - pSmooth) + h * pSmooth;
        }
      }
      return h;
    }

    function getRankDmgMult() {
      var RS = window.RpgSystems;
      if (!RS) return 1.0;
      return (RS.getRankInfo(state.rank) || { dmgMult: 1.0 }).dmgMult || 1.0;
    }

    function getPrayerLevel() {
      if (!state.skills) state.skills = makeDefaultSkills();
      if (!state.skills.prayer) state.skills.prayer = { level: 0, xp: 0 };
      return state.skills.prayer.level || 0;
    }

    function grantPrayerXp(rawXp, sourceLabel) {
      var RS = window.RpgSystems;
      if (!RS || !RS.grantSkillXp || !rawXp) return false;
      var bonusMult = 1 + (buffs.prayerXpBonus || 0) / 100;
      var gained = Math.max(1, Math.round(rawXp * bonusMult));
      var prevLv = getPrayerLevel();
      var leveled = RS.grantSkillXp(state.skills, 'prayer', gained);
      if (leveled) {
        var newLv = getPrayerLevel();
        recomputeBuffs();
        state.prayer = state.maxPrayer;
        var newlyUnlocked = (RS.PRAYERS || []).filter(function (p) { return p.reqLv > prevLv && p.reqLv <= newLv; });
        var extra = newlyUnlocked.length ? (' · Unlocked ' + newlyUnlocked.map(function (p) { return p.name; }).join(', ') + '!') : '';
        playTone(698, 0.16, 'sine', 0.08);
        setTimeout(function () { playTone(880, 0.22, 'sine', 0.08); }, 110);
        showToast('🙏 Prayer Level Up -> Lv ' + newLv + extra, 3000);
        spawnFloatText('PRAYER LV ' + newLv + '!', '#67e8f9');
      } else if (sourceLabel) {
        spawnFloatText('+' + gained + ' Prayer XP', '#7dd3fc', window.innerWidth * 0.5, window.innerHeight * 0.36);
      }
      return leveled;
    }

    function getTotalSoulRemainsCount() {
      var tot = 0;
      Object.keys(state.soulRemains || {}).forEach(function (k) { tot += (state.soulRemains[k] || 0); });
      return tot;
    }

    function burySoulRemains(soulId, qty) {
      var RS = window.RpgSystems;
      var have = (state.soulRemains && state.soulRemains[soulId]) || 0;
      if (have <= 0) return false;
      var amt = Math.min(have, Math.max(1, qty || 1));
      var def = (RS && RS.SOUL_REMAINS) ? RS.SOUL_REMAINS.find(function (s) { return s.id === soulId; }) : null;
      var xpEach = def ? def.prayerXp : 32;
      var spEach = def ? def.spiritRestore : 14;
      state.soulRemains[soulId] -= amt;
      if (state.soulRemains[soulId] <= 0) delete state.soulRemains[soulId];
      grantPrayerXp(xpEach * amt, 'Bury');
      recomputeBuffs();
      state.prayer = Math.min(state.maxPrayer, (state.prayer || 0) + spEach * amt);
      playTone(520, 0.14, 'sine', 0.07);
      if (playerPos && worldGroup) spawnPainterlyBurst(playerPos.x, playerPos.y - 0.8, playerPos.z, '#7dd3fc', 10, 1.8);
      showToast('Buried ' + amt + 'x ' + (def ? def.name : 'Soul') + ' (+' + (xpEach * amt) + ' Prayer XP)', 2100);
      advanceDailyTrial('bury', amt);
      advanceClueScroll('bury', amt);
      saveGame();
      updateHUD();
      return true;
    }

    function buryBestSoulRemains() {
      var RS = window.RpgSystems;
      var list = (RS && RS.SOUL_REMAINS) ? RS.SOUL_REMAINS : [];
      for (var i = 0; i < list.length; i++) {
        if ((state.soulRemains && state.soulRemains[list[i].id]) > 0) {
          return burySoulRemains(list[i].id, 1);
        }
      }
      showToast('No Souls to bury! Slay monsters or dragons to gather Souls.', 2200);
      return false;
    }

    function toggleCombatPrayer(prayerId) {
      var RS = window.RpgSystems;
      var pr = (RS && RS.PRAYERS) ? RS.PRAYERS.find(function (p) { return p.id === prayerId; }) : null;
      if (!pr) return;
      var pLv = getPrayerLevel();
      if (pLv < pr.reqLv) {
        showToast(pr.name + ' unlocks at Prayer Lv ' + pr.reqLv + '! Bury Souls or finish Quests.', 2400);
        return;
      }
      var isOn = !!state.activePrayers[pr.id];
      if (!isOn && (state.prayer || 0) <= 0.5) {
        showToast('No Prayer Spirit! Bury a Soul or visit a City Shrine.', 2200);
        return;
      }
      if (isOn) delete state.activePrayers[pr.id];
      else state.activePrayers[pr.id] = true;
      playTone(isOn ? 380 : 660, 0.10, 'sine', 0.06);
      recomputeBuffs();
      saveGame();
      updateHUD();
    }

    function isPlayerInTown() {
      if (state.realm === 0 && Math.hypot(playerPos.x, playerPos.z) < 32) return true;
      if (blacksmithNpc && blacksmithNpc.group && Math.hypot(blacksmithNpc.group.position.x - playerPos.x, blacksmithNpc.group.position.z - playerPos.z) < 28) return true;
      var pois = (window.WorldEngine && window.WorldEngine.getPoiSpecs) ? window.WorldEngine.getPoiSpecs(state.realm) : [];
      for (var i = 0; i < pois.length; i++) {
        var poi = pois[i];
        if (poi.kind === 'castle_city' || poi.kind === 'village' || poi.kind === 'keep') {
          if (Math.hypot(playerPos.x - poi.x, playerPos.z - poi.z) <= (poi.r || 28) + 12) return true;
        }
      }
      return false;
    }

    function getBestToolTier(toolKind) {
      var eqTool = getEquippedItem(toolKind);
      if (eqTool && (eqTool.slot === toolKind || eqTool.toolKind === toolKind)) {
        return { tier: typeof eqTool.toolTier === 'number' ? eqTool.toolTier : 0, item: eqTool };
      }
      var bestTier = -1, bestItem = null;
      for (var i = 0; i < state.inventory.length; i++) {
        var it = state.inventory[i];
        if (!it || (it.toolKind !== toolKind && it.slot !== toolKind)) continue;
        var t = typeof it.toolTier === 'number' ? it.toolTier : 0;
        if (t > bestTier) { bestTier = t; bestItem = it; }
      }
      return { tier: bestTier, item: bestItem };
    }

    function getItemEffectiveStats(item) {
      if (!item || !item.stats) return {};
      var mult = 1 + (item.upgradeLv || 0) * 0.12;
      var out = {};
      Object.keys(item.stats).forEach(function (k) {
        out[k] = +(item.stats[k] * mult).toFixed(2);
      });
      return out;
    }

    function advanceQuest(key, amt, optRealm) {
      // Forward matching gameplay actions to today's randomized Daily Hunter Trials & active Clue Scroll
      if (key === 'mine' || key === 'chop' || key === 'fish' || key === 'cook' || key === 'harvest' || key === 'forge' || key === 'gate') {
        advanceDailyTrial(key, amt);
        advanceClueScroll(key, amt);
      } else if (key === 'upgrade') {
        advanceDailyTrial('forge', amt);
        advanceClueScroll('forge', amt);
      }
      var RS = window.RpgSystems;
      if (!RS || state.questIdx >= RS.QUEST_CHAPTERS.length) return;
      var q = RS.QUEST_CHAPTERS[state.questIdx];
      if (!q || !q.goals) return;
      if (key === 'realmKill' && q.goals.realm !== undefined && optRealm !== q.goals.realm) return;
      if (q.goals[key] === undefined) return;
      state.questProg[key] = Math.min(q.goals[key], (state.questProg[key] || 0) + (amt || 1));

      var complete = true;
      var gKeys = Object.keys(q.goals);
      for (var i = 0; i < gKeys.length; i++) {
        var gk = gKeys[i];
        if (gk === 'realm') continue;
        if ((state.questProg[gk] || 0) < q.goals[gk]) { complete = false; break; }
      }
      if (complete) {
        var rw = q.rewards || {};
        if (rw.xp) state.xp += rw.xp;
        if (rw.prayerXp) grantPrayerXp(rw.prayerXp, 'Quest');
        if (rw.gold) state.gold += rw.gold;
        if (rw.tp) state.tp += rw.tp;
        if (rw.potions) state.potions += rw.potions;
        if (rw.seeds) {
          Object.keys(rw.seeds).forEach(function (sk) {
            state.seeds[sk] = (state.seeds[sk] || 0) + rw.seeds[sk];
          });
        }
        if (rw.gear) {
          var gItem = Object.assign({
            uid: 'qgear_' + (++state.uidCounter) + '_' + q.id,
            kind: 'gear',
            upgradeLv: 0
          }, rw.gear);
          gItem.stats = Object.assign({}, rw.gear.stats || {});
          state.inventory.push(gItem);
        }
        var rankOrder = ['E', 'D', 'C', 'B', 'A', 'S', 'M'];
        if (q.rankReward && rankOrder.indexOf(q.rankReward) > rankOrder.indexOf(state.rank)) {
          state.rank = q.rankReward;
        }
        state.questIdx += 1;
        state.questProg = {};
        playTone(587, 0.16, 'triangle', 0.08);
        setTimeout(function () { playTone(880, 0.25, 'triangle', 0.09); }, 130);
        showToast('Quest Complete! Ascended to ' + (RS.getRankInfo(state.rank).title) + (rw.prayerXp ? (' · +' + rw.prayerXp + ' Prayer XP!') : '!'), 3400);
        checkLevelUp();
        recomputeBuffs();
        saveGame();
      }
    }

    /* ==================== DAY / NIGHT CYCLE & RANDOMIZED DAILY TRIALS ==================== */
    var DAY_CYCLE_SECONDS = 420; // 7-minute full Day/Night cycle
    var lastNightState = false;

    function isNightTime() {
      var t = (typeof state.worldTime === 'number' && isFinite(state.worldTime)) ? ((state.worldTime % 1) + 1) % 1 : 0.16;
      return t >= 0.58 && t < 0.96;
    }

    function getDayPhaseInfo() {
      var t = (typeof state.worldTime === 'number' && isFinite(state.worldTime)) ? ((state.worldTime % 1) + 1) % 1 : 0.16;
      var night = t >= 0.58 && t < 0.96;
      // Smooth nocturnal intensity 0 (broad daylight) -> 1 (deep night)
      var nightFactor = 0;
      if (t >= 0.52 && t < 0.64) nightFactor = (t - 0.52) / 0.12;
      else if (t >= 0.64 && t < 0.92) nightFactor = 1;
      else if (t >= 0.92) nightFactor = 1 - (t - 0.92) / 0.08;
      else if (t < 0.04) nightFactor = 0.25 * (1 - t / 0.04);
      nightFactor = clamp(nightFactor, 0, 1);

      var icon = '☀️', label = 'Day';
      if (t >= 0.96 || t < 0.08) { icon = '🌅'; label = 'Dawn'; }
      else if (t >= 0.48 && t < 0.58) { icon = '🌇'; label = 'Dusk'; }
      else if (night) { icon = '🌙'; label = 'Night'; }

      var secsUntilChange = night
        ? Math.max(1, Math.round((0.96 - t) * DAY_CYCLE_SECONDS))
        : Math.max(1, Math.round(((t < 0.58 ? 0.58 - t : 1.58 - t)) * DAY_CYCLE_SECONDS));

      return {
        isNight: night,
        icon: icon,
        label: label,
        nightFactor: nightFactor,
        sunMult: 1 - nightFactor * 0.68,
        hemiMult: 1 - nightFactor * 0.48,
        secsUntilChange: secsUntilChange
      };
    }

    function getTodayDateKey() {
      var d = new Date();
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + day;
    }

    function ensureDailyTrials() {
      var RS = window.RpgSystems;
      if (!RS || !RS.generateDailyChallenges) return null;
      var today = getTodayDateKey();
      if (!state.daily || state.daily.dateKey !== today || !Array.isArray(state.daily.tasks) || !state.daily.tasks.length) {
        state.daily = RS.generateDailyChallenges(today, state.level);
        saveGame();
      }
      return state.daily;
    }

    function advanceDailyTrial(key, amt) {
      var daily = ensureDailyTrials();
      if (!daily || !daily.tasks) return;
      var delta = Math.max(1, amt || 1);
      var anyCompleted = false;
      for (var i = 0; i < daily.tasks.length; i++) {
        var t = daily.tasks[i];
        if (t.key !== key || t.claimed) continue;
        var prev = t.prog || 0;
        if (prev >= t.goal) continue;
        t.prog = Math.min(t.goal, prev + delta);
        if (prev < t.goal && t.prog >= t.goal) {
          anyCompleted = true;
          showToast('📋 Daily Trial Ready: ' + t.title + '! Claim in Quests.', 3200);
          playTone(698, 0.14, 'triangle', 0.07);
        }
      }
      if (anyCompleted) saveGame();
    }

    function claimDailyTask(taskId) {
      var daily = ensureDailyTrials();
      if (!daily || !daily.tasks) return false;
      var t = daily.tasks.find(function (x) { return x.id === taskId; });
      if (!t || t.claimed || (t.prog || 0) < t.goal) return false;
      t.claimed = true;
      var rw = t.rewards || {};
      var bloodMult = (daily.modifier && daily.modifier.id === 'blood_moon' && (t.key === 'namedBoss' || t.key === 'nightKill')) ? 1.25 : 1.0;
      var xpG = Math.round((rw.xp || 0) * bloodMult);
      var goldG = Math.round((rw.gold || 0) * bloodMult);
      var prXp = Math.round((rw.prayerXp || 0) * bloodMult);
      var tpG = rw.tp || 1;
      if (xpG) state.xp += xpG;
      if (goldG) state.gold += goldG;
      if (prXp) grantPrayerXp(prXp, 'Daily');
      state.tp += tpG;
      playTone(659, 0.14, 'triangle', 0.08);
      setTimeout(function () { playTone(880, 0.2, 'triangle', 0.08); }, 110);
      showToast('Claimed ' + t.title + ': +' + xpG + ' XP, +' + goldG + 'g, +' + tpG + ' TP!', 3000);
      checkLevelUp();
      recomputeBuffs();
      saveGame();
      updateHUD();
      return true;
    }

    function claimDailyGrandBonus() {
      var daily = ensureDailyTrials();
      if (!daily || !daily.tasks || daily.grandClaimed) return false;
      var allDone = daily.tasks.every(function (t) { return (t.prog || 0) >= t.goal; });
      if (!allDone) return false;
      daily.grandClaimed = true;
      var gr = daily.grandRewards || {};
      if (gr.xp) state.xp += gr.xp;
      if (gr.gold) state.gold += gr.gold;
      if (gr.prayerXp) grantPrayerXp(gr.prayerXp, 'Daily Chest');
      state.tp += (gr.tp || 3);
      if (!state.lootBag) state.lootBag = {};
      state.lootBag.ml_talent_orb = (state.lootBag.ml_talent_orb || 0) + 1;
      var bonusGear = rollLootDrop({ boss: true, level: Math.min(MAX_HERO_LEVEL, state.level + 2) }, { forceGear: true });
      if (bonusGear) state.inventory.push(bonusGear);
      playTone(587, 0.16, 'triangle', 0.09);
      setTimeout(function () { playTone(784, 0.18, 'triangle', 0.09); }, 120);
      setTimeout(function () { playTone(1046, 0.26, 'triangle', 0.10); }, 240);
      showToast('🎁 GRAND DAILY CHEST! +' + (gr.xp || 0) + ' XP, +' + (gr.gold || 0) + 'g, +' + (gr.tp || 3) + ' TP, Talent Orb & ' + (bonusGear ? bonusGear.name : 'Epic Gear') + '!', 4200);
      checkLevelUp();
      recomputeBuffs();
      saveGame();
      updateHUD();
      return true;
    }

    /* ==================== 5-TIER CLUE SCROLLS & RARE GATHERING MIMICS ==================== */
    var lastMimicSpawnAt = -999;

    function getTotalClueScrollCount() {
      var tot = 0;
      if (!state.clueScrolls) return 0;
      Object.keys(state.clueScrolls).forEach(function (k) { tot += (state.clueScrolls[k] || 0); });
      return tot;
    }

    function grantClueScroll(tierId, sourceLabel) {
      var RS = window.RpgSystems;
      if (!RS || !RS.getClueTierDef) return;
      var def = RS.getClueTierDef(tierId);
      if (!state.clueScrolls) state.clueScrolls = {};
      state.clueScrolls[def.id] = (state.clueScrolls[def.id] || 0) + 1;
      playTone(740, 0.16, 'triangle', 0.08);
      setTimeout(function () { playTone(987, 0.22, 'triangle', 0.08); }, 110);
      showToast(def.icon + ' FOUND ' + def.name.toUpperCase() + (sourceLabel ? (' (' + sourceLabel + ')') : '') + '! Open Quests -> Clues or Bag!', 3800);
      spawnFloatText(def.icon + ' ' + def.short.toUpperCase() + ' CLUE!', def.color);
      saveGame();
      updateHUD();
    }

    function startClueScroll(tierId) {
      var RS = window.RpgSystems;
      if (!RS || !RS.generateClueTrail) return false;
      if (!state.clueScrolls || (state.clueScrolls[tierId] || 0) <= 0) return false;
      if (state.activeClue) {
        showToast('Finish or abandon your active ' + state.activeClue.name + ' first!', 2400);
        return false;
      }
      state.clueScrolls[tierId] -= 1;
      if (state.clueScrolls[tierId] <= 0) delete state.clueScrolls[tierId];
      state.activeClue = RS.generateClueTrail(tierId, state.level, state.realm);
      var st0 = state.activeClue.steps[0];
      playTone(620, 0.14, 'triangle', 0.07);
      showToast(state.activeClue.icon + ' Started ' + state.activeClue.name + ' — Step 1/' + state.activeClue.steps.length + ': ' + (st0 ? st0.desc : ''), 3800);
      saveGame();
      updateHUD();
      return true;
    }

    function getActiveClueStep() {
      if (!state.activeClue || !Array.isArray(state.activeClue.steps)) return null;
      return state.activeClue.steps[state.activeClue.stepIdx] || null;
    }

    function isNearActiveClueDig() {
      var st = getActiveClueStep();
      if (!st || st.key !== 'dig' || st.realm !== state.realm) return false;
      return Math.hypot(playerPos.x - st.x, playerPos.z - st.z) <= 15.5;
    }

    function performClueDig() {
      if (!isNearActiveClueDig()) return false;
      var st = getActiveClueStep();
      if (worldGroup) spawnPainterlyBurst(playerPos.x, playerPos.y - 0.6, playerPos.z, '#fde047', 18, 2.8);
      playTone(587, 0.14, 'triangle', 0.08);
      setTimeout(function () { playTone(880, 0.20, 'triangle', 0.08); }, 110);
      advanceClueScroll('dig', 1);
      return true;
    }

    function rollClueTierGear(clueDef) {
      var lv = Math.min(MAX_HERO_LEVEL, Math.max(state.level + clueDef.tier, REALMS[state.realm].minLv + clueDef.tier * 2));
      var item = rollLootDrop({ boss: true, level: lv }, { forceGear: true });
      if (!item) return null;
      // Enforce high-end rarity floor + elevated high-tier / Cosmic odds!
      var minIdx = RARITY_ORDER.indexOf(clueDef.minRarity || 'rare');
      var highIdx = RARITY_ORDER.indexOf(clueDef.highRarity || 'epic');
      var curIdx = RARITY_ORDER.indexOf(item.rarity || 'rare');
      var targetIdx = Math.max(curIdx, minIdx);
      if (Math.random() < (clueDef.cosmicChance || 0)) {
        targetIdx = RARITY_ORDER.indexOf('cosmic');
      } else if (Math.random() < 0.52) {
        targetIdx = Math.max(targetIdx, highIdx);
      }
      var finalRarity = RARITY_ORDER[clamp(targetIdx, 0, RARITY_ORDER.length - 1)];
      if (finalRarity !== item.rarity) {
        var oldM = RARITY_MULT[item.rarity] || 1;
        var newM = RARITY_MULT[finalRarity] || 1;
        var ratio = newM / oldM;
        item.rarity = finalRarity;
        var adjs = GEAR_ADJS[finalRarity] || ['Runed'];
        var baseParts = String(item.name || 'Relic').split(' ');
        baseParts[0] = adjs[Math.floor(Math.random() * adjs.length)];
        item.name = baseParts.join(' ');
        if (item.stats) {
          Object.keys(item.stats).forEach(function (k) {
            item.stats[k] = Math.max(1, Math.round(item.stats[k] * ratio));
          });
        }
      }
      return item;
    }

    function completeActiveClueScroll() {
      var RS = window.RpgSystems;
      var ac = state.activeClue;
      if (!ac || !RS) return;
      var def = RS.getClueTierDef ? RS.getClueTierDef(ac.tierId) : { tier: 1, name: ac.name, gearCount: 1, tp: 1, goldMult: 1.5, xpMult: 1.4, orbChance: 0.1, minRarity: 'rare', highRarity: 'epic', cosmicChance: 0.03 };
      state.activeClue = null;
      state.cluesCompleted = (state.cluesCompleted || 0) + 1;

      var baseXp = Math.round((240 + Math.pow(state.level, 1.45) * 32) * (def.xpMult || 1.5));
      var baseGold = Math.round((220 + state.level * 28) * (def.goldMult || 1.5));
      var prXp = Math.round(70 * def.tier + state.level * 2.5);
      state.xp += baseXp;
      state.gold += baseGold;
      state.tp += (def.tp || 1);
      grantPrayerXp(prXp, 'Clue Casket');

      // High-tier upgrade materials + optional Talent Orb
      var matOrder = ['mat_fang', 'mat_shard', 'mat_core', 'mat_bone', 'mat_essence'];
      var matId = matOrder[clamp(def.tier - 1, 0, matOrder.length - 1)];
      state.upgradeMats[matId] = (state.upgradeMats[matId] || 0) + (2 + def.tier);
      var gotOrb = Math.random() < (def.orbChance || 0);
      if (gotOrb) {
        if (!state.lootBag) state.lootBag = {};
        state.lootBag.ml_talent_orb = (state.lootBag.ml_talent_orb || 0) + 1;
      }

      var lootNames = [];
      var gCount = def.gearCount || 1;
      for (var gi = 0; gi < gCount; gi++) {
        var gItem = rollClueTierGear(def);
        if (gItem) {
          state.inventory.push(gItem);
          lootNames.push('[' + gItem.rarity.toUpperCase() + '] ' + gItem.name);
        }
      }

      if (worldGroup) spawnPainterlyBurst(playerPos.x, playerPos.y + 0.3, playerPos.z, def.color || '#fde047', 24, 3.4);
      playTone(523, 0.15, 'triangle', 0.09);
      setTimeout(function () { playTone(659, 0.16, 'triangle', 0.09); }, 110);
      setTimeout(function () { playTone(784, 0.18, 'triangle', 0.09); }, 220);
      setTimeout(function () { playTone(1046, 0.30, 'triangle', 0.10); }, 340);
      showToast('🎁 ' + def.short.toUpperCase() + ' TREASURE CASKET! ' + lootNames.join(', ') + ' · +' + baseGold + 'g · +' + baseXp + ' XP · +' + (def.tp || 1) + ' TP' + (gotOrb ? ' · +1 Talent Orb!' : '!'), 5200);
      spawnFloatText('🎁 CASKET OPENED!', def.color || '#fde047');
      checkLevelUp();
      recomputeBuffs();
      saveGame();
      updateHUD();
    }

    function advanceClueScroll(key, amt) {
      var st = getActiveClueStep();
      if (!st || st.key !== key) return;
      st.prog = Math.min(st.goal, (st.prog || 0) + Math.max(1, amt || 1));
      if (st.prog >= st.goal) {
        state.activeClue.stepIdx += 1;
        if (state.activeClue.stepIdx >= state.activeClue.steps.length) {
          completeActiveClueScroll();
        } else {
          var nextSt = state.activeClue.steps[state.activeClue.stepIdx];
          playTone(720, 0.14, 'triangle', 0.07);
          showToast(state.activeClue.icon + ' Clue Step ' + state.activeClue.stepIdx + '/' + state.activeClue.steps.length + ' Complete! Next: ' + (nextSt ? nextSt.desc : ''), 3800);
          saveGame();
          updateHUD();
        }
      } else {
        saveGame();
      }
    }

    function maybeSpawnGatheringMimic(sourceLabel, gx, gz) {
      if (!state.running || !worldGroup) return false;
      // Rare ambush: ~5.5% chance, max 1 living Mimic at a time, 45s cooldown
      if ((animTime - lastMimicSpawnAt) < 45) return false;
      var hasLivingMimic = monsters.some(function (m) { return !m.dead && m.def && m.def.isMimic; });
      if (hasLivingMimic) return false;
      if (Math.random() > 0.055) return false;

      lastMimicSpawnAt = animTime;
      var lv = Math.min(MAX_HERO_LEVEL, Math.max(state.level, REALMS[state.realm].minLv + 3));
      var mimicDef = {
        id: 'mimic_ambush_' + state.realm,
        name: 'Frenzied Treasure Mimic',
        title: 'Ambush Fiend',
        realm: state.realm,
        archetype: 'mimic',
        level: lv,
        maxHp: Math.round((95 + lv * 42 + Math.pow(lv, 1.32) * 4.5) * 2.55),
        atk: Math.round((10 + lv * 3.8 + Math.pow(lv, 1.15) * 0.65) * 1.48),
        xp: Math.round((44 + lv * 14) * 3.2),
        gold: Math.round((38 + lv * 12) * 3.5),
        speed: 5.0,
        scale: 1.18,
        boss: true,
        isMimic: true,
        temperament: 'hostile',
        fightStyle: 'charge',
        color: '#c88a28'
      };
      var ang = Math.random() * Math.PI * 2;
      var sx = (typeof gx === 'number' ? gx : playerPos.x) + Math.cos(ang) * 4.2;
      var sz = (typeof gz === 'number' ? gz : playerPos.z) + Math.sin(ang) * 4.2;
      var spawned = spawnMonsterInstance(mimicDef, sx, sz, { provoked: true, boss: true, raidGateId: 'mimic_temp' });
      if (spawned && spawned.group) {
        spawnPainterlyBurst(spawned.group.position.x, spawned.group.position.y + 1.0, spawned.group.position.z, '#f59e0b', 20, 3.2);
      }
      playTone(146, 0.22, 'sawtooth', 0.09);
      setTimeout(function () { playTone(220, 0.25, 'sawtooth', 0.09); }, 140);
      showToast('🪙 MIMIC AMBUSH! A Frenzied Treasure Mimic bursts from the ' + (sourceLabel || 'wilds') + '!', 3800);
      spawnFloatText('🪙 MIMIC AMBUSH!', '#f59e0b');
      return true;
    }

    function playTone(freq, dur, type, vol) {
      if (window.SoundEngine && window.SoundEngine.isMuted && window.SoundEngine.isMuted()) return;
      try {
        if (!audioCtx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (!audioCtx || audioCtx.state === 'suspended') return;
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, audioCtx.currentTime);
        g.gain.setValueAtTime(vol || 0.05, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.12));
        o.connect(g); g.connect(audioCtx.destination);
        o.start(); o.stop(audioCtx.currentTime + (dur || 0.12));
      } catch (_) {}
    }

    function triggerCameraShake(amount) {
      camShake = Math.min(0.65, Math.max(camShake, amount || 0.15));
    }

    function triggerHitStop(seconds) {
      hitStopTimer = Math.max(hitStopTimer, Math.min(0.06, seconds || 0.024));
    }

    var toastTimer = null;
    function showToast(msg, dur) {
      var el = document.getElementById('toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.remove('show'); }, dur || 1900);
    }

    function spawnFloatText(text, color, screenX, screenY) {
      var wrap = document.getElementById('floating-text');
      if (!wrap) return;
      var el = document.createElement('div');
      el.className = 'ftext';
      el.textContent = text;
      el.style.color = color || '#fff';
      el.style.left = (screenX !== undefined ? screenX : window.innerWidth * 0.5) + 'px';
      el.style.top = (screenY !== undefined ? screenY : window.innerHeight * 0.44) + 'px';
      wrap.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 880);
    }

    function flashDamage() {
      if (window.SoundEngine) {
        if (state.blocking) window.SoundEngine.shieldBlock();
        else window.SoundEngine.playerHit();
      }
      triggerCameraShake(state.blocking ? 0.10 : 0.24);
      var f = document.getElementById('damage-flash');
      if (!f) return;
      f.style.opacity = '1';
      setTimeout(function () { f.style.opacity = '0'; }, 140);
    }

    function lerpColorHex(a, b, f) {
      var t = clamp(typeof f === 'number' && isFinite(f) ? f : 0, 0, 1);
      var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
      var br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
      var r = Math.round(ar + (br - ar) * t);
      var g = Math.round(ag + (bg - ag) * t);
      var bl = Math.round(ab + (bb - ab) * t);
      return (r << 16) | (g << 8) | bl;
    }

    function getCosmicColorHex(t) {
      var len = COSMIC_PALETTE.length;
      var scaled = ((t % 1) + 1) % 1 * len;
      var i = Math.floor(scaled) % len;
      var j = (i + 1) % len;
      var f = scaled - Math.floor(scaled);
      return lerpColorHex(COSMIC_PALETTE[i], COSMIC_PALETTE[j], f);
    }

    /* ==================== SAVE / LOAD ==================== */
    function saveGame() {
      try {
        var payload = {
          realm: state.realm, maxRealmUnlocked: state.maxRealmUnlocked, runningMode: state.runningMode,
          level: state.level, xp: state.xp, xpToNext: state.xpToNext,
          gold: state.gold, wood: state.wood, ore: state.ore, potions: state.potions, tp: state.tp,
          prayer: state.prayer, activePrayers: state.activePrayers,
          rank: state.rank, questIdx: state.questIdx, questProg: state.questProg,
          shadowCharges: state.shadowCharges, skills: state.skills,
          fishingMethod: state.fishingMethod, rawFish: state.rawFish, cookedFish: state.cookedFish, equippedFishId: state.equippedFishId,
          seeds: state.seeds, herbs: state.herbs, logsByTier: state.logsByTier,
          upgradeMats: state.upgradeMats, soulRemains: state.soulRemains, lootBag: state.lootBag, farmSlots: state.farmSlots,
          capturedSouls: state.capturedSouls,
          unlockedPets: state.unlockedPets, activePetId: state.activePetId,
          cameraMode: state.cameraMode, discoveredWaystones: state.discoveredWaystones,
          worldTime: state.worldTime, daily: state.daily, namedBossKills: state.namedBossKills,
          clueScrolls: state.clueScrolls, activeClue: state.activeClue, cluesCompleted: state.cluesCompleted,
          deathVault: state.deathVault || [],
          storeReceipts: state.storeReceipts || [],
          inventory: state.inventory, equipped: state.equipped,
          talents: state.talents, bestiaryKills: state.bestiaryKills,
          uidCounter: state.uidCounter
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      } catch (_) {}
    }

    function loadGame() {
      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        var d = JSON.parse(raw);
        if (!d || typeof d !== 'object') return;
        ['realm','maxRealmUnlocked','level','xp','xpToNext','gold','wood','ore','potions','tp','uidCounter','questIdx','shadowCharges','prayer','worldTime','cluesCompleted'].forEach(function (k) {
          if (typeof d[k] === 'number' && isFinite(d[k])) state[k] = d[k];
        });
        state.maxRealmUnlocked = REALMS.length - 1;
        state.level = clamp(Math.floor(state.level || 1), 1, MAX_HERO_LEVEL);
        state.xpToNext = state.level >= MAX_HERO_LEVEL ? 0 : getXpToNextLevel(state.level);
        if (state.level >= MAX_HERO_LEVEL) state.xp = 0;
        if (typeof d.runningMode === 'boolean') state.runningMode = d.runningMode;
        if (typeof d.rank === 'string') state.rank = d.rank;
        if (typeof d.cameraMode === 'string') state.cameraMode = d.cameraMode;
        if (typeof d.fishingMethod === 'string') state.fishingMethod = d.fishingMethod;
        if (typeof d.equippedFishId === 'string') state.equippedFishId = d.equippedFishId;
        if (d.questProg && typeof d.questProg === 'object') state.questProg = d.questProg;
        if (d.daily && typeof d.daily === 'object') state.daily = d.daily;
        if (d.namedBossKills && typeof d.namedBossKills === 'object') state.namedBossKills = d.namedBossKills;
        if (d.clueScrolls && typeof d.clueScrolls === 'object') state.clueScrolls = d.clueScrolls;
        if (d.activeClue && typeof d.activeClue === 'object') state.activeClue = d.activeClue;
        if (d.activePrayers && typeof d.activePrayers === 'object') state.activePrayers = d.activePrayers;
        if (d.skills && typeof d.skills === 'object') {
          state.skills = Object.assign(makeDefaultSkills(), d.skills);
          if (!state.skills.prayer) state.skills.prayer = { level: 0, xp: 0 };
        }
        if (d.rawFish && typeof d.rawFish === 'object') state.rawFish = d.rawFish;
        if (d.cookedFish && typeof d.cookedFish === 'object') state.cookedFish = d.cookedFish;
        if (d.seeds && typeof d.seeds === 'object') state.seeds = d.seeds;
        if (d.herbs && typeof d.herbs === 'object') state.herbs = d.herbs;
        if (d.logsByTier && typeof d.logsByTier === 'object') state.logsByTier = Object.assign(state.logsByTier, d.logsByTier);
        if (d.upgradeMats && typeof d.upgradeMats === 'object') state.upgradeMats = Object.assign(state.upgradeMats, d.upgradeMats);
        if (d.soulRemains && typeof d.soulRemains === 'object') state.soulRemains = d.soulRemains;
        if (d.lootBag && typeof d.lootBag === 'object') state.lootBag = d.lootBag;
        if (Array.isArray(d.farmSlots)) state.farmSlots = d.farmSlots.slice(0, 8);
        while (state.farmSlots.length < 8) state.farmSlots.push({});
        if (Array.isArray(d.capturedSouls)) state.capturedSouls = d.capturedSouls;
        if (Array.isArray(d.unlockedPets)) state.unlockedPets = d.unlockedPets;
        if (typeof d.activePetId === 'string') state.activePetId = d.activePetId;
        if (d.discoveredWaystones && typeof d.discoveredWaystones === 'object') state.discoveredWaystones = d.discoveredWaystones;
        if (Array.isArray(d.deathVault)) state.deathVault = d.deathVault;
        if (Array.isArray(d.storeReceipts)) state.storeReceipts = d.storeReceipts;
        if (Array.isArray(d.inventory) && d.inventory.length) state.inventory = d.inventory;
        if (d.equipped && typeof d.equipped === 'object') state.equipped = Object.assign({}, state.equipped, d.equipped);
        if (d.bestiaryKills && typeof d.bestiaryKills === 'object') state.bestiaryKills = d.bestiaryKills;

        // Migrate removed/legacy/disconnected talent keys cleanly by refunding spent TP (strict center-out from st_awakened)
        if (d.talents && typeof d.talents === 'object') {
          var treeAll = getSkillTreeNodes();
          var nodeMap = {};
          treeAll.forEach(function (n) { nodeMap[n.id] = n; });
          var rawOwned = {};
          var refunded = 0;
          Object.keys(d.talents).forEach(function (tk) {
            if (!d.talents[tk]) return;
            if (!nodeMap[tk]) refunded += 1;
            else rawOwned[tk] = true;
          });
          // Keep ONLY nodes connected outward from st_awakened; refund any floating legacy nodes
          var connected = {};
          if (rawOwned['st_awakened']) {
            connected['st_awakened'] = true;
            var changed = true;
            while (changed) {
              changed = false;
              Object.keys(rawOwned).forEach(function (id) {
                if (connected[id]) return;
                var nd = nodeMap[id];
                if (nd && nd.req && nd.req.some(function (r) { return !!connected[r]; })) {
                  connected[id] = true;
                  changed = true;
                }
              });
            }
          }
          Object.keys(rawOwned).forEach(function (id) {
            if (!connected[id]) refunded += (nodeMap[id] && nodeMap[id].cost) ? nodeMap[id].cost : 1;
          });
          state.talents = connected;
          if (refunded > 0) state.tp += refunded;
        }

        // Migrate any legacy weapon-slot Pickaxes / Woodcutting Axes / Fishing Poles into dedicated Non-Combat Tool Slots!
        for (var mi = 0; mi < state.inventory.length; mi++) {
          var mit = state.inventory[mi];
          if (!mit || !mit.toolKind) continue;
          if (mit.toolKind === 'pickaxe') {
            mit.slot = 'pickaxe';
            mit.stats = { oreYield: Math.max(12, (mit.stats && mit.stats.oreYield) || (12 + (mit.toolTier || 0) * 14)) };
          } else if (mit.toolKind === 'axe') {
            mit.slot = 'axe';
            mit.stats = { woodYield: Math.max(12, (mit.stats && mit.stats.woodYield) || (12 + (mit.toolTier || 0) * 14)) };
          } else if (mit.toolKind === 'fishingRod') {
            mit.slot = 'fishingRod';
            mit.stats = { fishBonus: Math.max(12, (mit.stats && mit.stats.fishBonus) || (12 + (mit.toolTier || 0) * 14)) };
          }
        }
        // Guarantee existing saves hold dedicated Starter Axe, Pickaxe & Fishing Pole
        if (getBestToolTier('axe').tier < 0) {
          state.inventory.push({ uid: 'mig_hatchet', kind: 'gear', name: 'Iron Woodcutter Hatchet', slot: 'axe', rarity: 'common', level: 1, upgradeLv: 0, toolKind: 'axe', toolTier: 0, stats: { woodYield: 14 } });
        }
        if (getBestToolTier('pickaxe').tier < 0) {
          state.inventory.push({ uid: 'mig_pick', kind: 'gear', name: 'Iron Miner Pickaxe', slot: 'pickaxe', rarity: 'common', level: 1, upgradeLv: 0, toolKind: 'pickaxe', toolTier: 0, stats: { oreYield: 14 } });
        }
        if (getBestToolTier('fishingRod').tier < 0) {
          state.inventory.push({ uid: 'mig_rod', kind: 'gear', name: 'Willow Fishing Pole', slot: 'fishingRod', rarity: 'common', level: 1, upgradeLv: 0, toolKind: 'fishingRod', toolTier: 0, stats: { fishBonus: 14 } });
        }
        reconcileEquippedSlots();
      } catch (_) {}
    }

    function reconcileEquippedSlots() {
      if (!state.equipped || typeof state.equipped !== 'object') state.equipped = {};
      if (!Array.isArray(state.inventory)) state.inventory = makeStarterItems();
      for (var i = 0; i < SLOT_DEFS.length; i++) {
        var sid = SLOT_DEFS[i].id;
        var curUid = state.equipped[sid];
        var found = curUid ? state.inventory.find(function (it) { return it && it.uid === curUid && it.slot === sid; }) : null;
        if (!found) {
          // If saved UID is missing or stale, auto-equip the best available item for this slot in inventory
          var candidates = state.inventory.filter(function (it) { return it && it.slot === sid; });
          if (candidates.length) {
            candidates.sort(function (a, b) {
              var ra = RARITY_ORDER.indexOf(a.rarity), rb = RARITY_ORDER.indexOf(b.rarity);
              return (rb - ra) || ((b.level || 1) - (a.level || 1));
            });
            state.equipped[sid] = candidates[0].uid;
          } else {
            state.equipped[sid] = null;
          }
        }
      }
    }

    /* ==================== BUFF & PROGRESSION ENGINE ==================== */
    function getEquippedItem(slot) {
      var uid = state.equipped[slot];
      if (!uid) return null;
      for (var i = 0; i < state.inventory.length; i++) {
        if (state.inventory[i].uid === uid) return state.inventory[i];
      }
      return null;
    }

    function recomputeBuffs() {
      var pLv = getPrayerLevel();
      var out = {
        atk: 8 + state.level * 2, critChance: 6, critDmg: 50, atkSpeed: 0, reach: 0,
        armor: 2 + Math.floor(state.level * 0.6), blockGuard: 45, dodge: 0, thorns: 0,
        maxHp: 110 + state.level * 18, hpRegen: 0.6, lifesteal: 0, potPower: 0,
        maxMp: 55 + state.level * 6, mpRegen: 2.2, spellPower: 0, cdr: 0, manaSave: 0,
        moveSpeed: 0, jumpBoost: 0, woodYield: 0, oreYield: 0, goldFind: 0, xpGain: 0,
        bossDmg: 0, lootLuck: 0,
        prayerMax: 15 + pLv * 9 + Math.floor(state.level * 1.2), prayerSave: 0, prayerXpBonus: 0,
        fishBonus: 0, seedDrop: 0,
        maxShadows: 0, soulCapture: 0, summonDmg: 0
      };
      for (var s = 0; s < SLOT_DEFS.length; s++) {
        var sd = SLOT_DEFS[s];
        var it = getEquippedItem(sd.id);
        if (!it || !it.stats) continue;
        var effStats = getItemEffectiveStats(it);
        if (sd.isTool) {
          // Dedicated Pickaxe, Axe, and Fishing Pole slots NEVER grant combat stats — strictly gathering yield!
          if (sd.id === 'pickaxe' && effStats.oreYield) out.oreYield += effStats.oreYield;
          else if (sd.id === 'axe' && effStats.woodYield) out.woodYield += effStats.woodYield;
          else if (sd.id === 'fishingRod' && effStats.fishBonus) out.fishBonus += effStats.fishBonus;
        } else {
          Object.keys(effStats).forEach(function (k) { if (out[k] !== undefined) out[k] += effStats[k]; });
        }
      }
      var tree = getSkillTreeNodes();
      for (var i = 0; i < tree.length; i++) {
        var n = tree[i];
        if (state.talents[n.id] && n.effects) {
          Object.keys(n.effects).forEach(function (ek) {
            if (out[ek] !== undefined) out[ek] += n.effects[ek];
          });
        }
      }
      // Active Companion Pet passive gameplay perks (zero cosmetic-only pets!)
      if (state.activePetId && window.RpgSystems && window.RpgSystems.PET_CATALOG) {
        var petDef = window.RpgSystems.PET_CATALOG.find(function (p) { return p.id === state.activePetId; });
        if (petDef && petDef.buffs) {
          Object.keys(petDef.buffs).forEach(function (pk) {
            if (out[pk] !== undefined) out[pk] += petDef.buffs[pk];
          });
        }
      }
      // Active Prayers passive offensive/lifesteal buffs (gated by Prayer Lv)
      if (state.activePrayers.p_harvest && pLv >= 8) {
        out.lifesteal += 4;
        out.lootLuck += 3;
      }
      // Active Herblore Potions, Runes, Oils, Baits & Relic Consumable buffs
      if (state.activeBuffs) {
        if ((state.activeBuffs.wardBuff || 0) > 0) { out.armor = Math.round(out.armor * 1.28); out.maxHp += 40; }
        if ((state.activeBuffs.furyBuff || 0) > 0) { out.atk = Math.round(out.atk * 1.25); out.critChance += 10; }
        if ((state.activeBuffs.manaBuff || 0) > 0) { out.spellPower += 25; }
        if ((state.activeBuffs.hasteBuff || 0) > 0) { out.moveSpeed += 22; out.atkSpeed += 18; }
        if ((state.activeBuffs.luckBuff || 0) > 0) { out.lootLuck += 6; out.goldFind += 20; }
        if ((state.activeBuffs.astralBuff || 0) > 0) { out.atk = Math.round(out.atk * 1.25); out.spellPower += 25; }
        if ((state.activeBuffs.mineBuff || 0) > 0) { out.oreYield += 35; }
        if ((state.activeBuffs.woodBuff || 0) > 0) { out.woodYield += 35; }
        if ((state.activeBuffs.fishBuff || 0) > 0) { out.fishBonus += 35; }
      }
      // Safe caps
      out.critChance = clamp(out.critChance, 0, 85);
      out.dodge = clamp(out.dodge, 0, 65);
      out.blockGuard = clamp(out.blockGuard, 20, 90);
      out.cdr = clamp(out.cdr, 0, 60);
      out.manaSave = clamp(out.manaSave, 0, 60);
      out.atkSpeed = clamp(out.atkSpeed, 0, 140);
      out.moveSpeed = clamp(out.moveSpeed, 0, 100);
      out.jumpBoost = clamp(out.jumpBoost, 0, 120);
      out.lifesteal = clamp(out.lifesteal, 0, 45);
      out.thorns = clamp(out.thorns, 0, 120);
      out.reach = clamp(out.reach, 0, 3.2);
      out.maxShadows = clamp(out.maxShadows, 0, 3);
      out.soulCapture = clamp(out.soulCapture, 0, 75);
      buffs = out;
      state.maxHp = Math.round(out.maxHp);
      state.maxMp = Math.round(out.maxMp);
      state.maxPrayer = Math.round(out.prayerMax);
      state.hp = Math.min(state.hp, state.maxHp);
      state.mp = Math.min(state.mp, state.maxMp);
      state.prayer = Math.min(state.prayer || 0, state.maxPrayer);
    }

    function checkLevelUp() {
      if (state.level >= MAX_HERO_LEVEL) {
        state.level = MAX_HERO_LEVEL;
        state.xp = 0;
        state.xpToNext = 0;
        return;
      }
      var leveled = false;
      var tpEarned = 0;
      while (state.level < MAX_HERO_LEVEL && state.xp >= state.xpToNext) {
        state.xp -= state.xpToNext;
        state.level += 1;
        var stepTp = (state.level % 5 === 0) ? 2 : 1;
        state.tp += stepTp;
        tpEarned += stepTp;
        state.xpToNext = state.level >= MAX_HERO_LEVEL ? 0 : getXpToNextLevel(state.level);
        if (state.level >= MAX_HERO_LEVEL) state.xp = 0;
        leveled = true;
        for (var r = 0; r < REALMS.length; r++) {
          if (state.level >= REALMS[r].minLv && r > state.maxRealmUnlocked) {
            state.maxRealmUnlocked = r;
            showToast('Unlocked Realm: ' + REALMS[r].name + '!', 2600);
          }
        }
      }
      if (leveled) {
        recomputeBuffs();
        state.hp = state.maxHp;
        state.mp = state.maxMp;
        state.prayer = state.maxPrayer;
        if (window.SoundEngine) window.SoundEngine.levelUp();
        else {
          playTone(523, 0.14, 'triangle', 0.08);
          setTimeout(function () { playTone(659, 0.16, 'triangle', 0.08); }, 110);
          setTimeout(function () { playTone(784, 0.25, 'triangle', 0.09); }, 230);
        }
        var capLabel = state.level >= MAX_HERO_LEVEL ? ' (MAX CAP 200!)' : (' (+' + tpEarned + ' TP)');
        showToast('LEVEL UP! Lv ' + state.level + '/200' + capLabel, 2600);
        spawnFloatText('LEVEL ' + state.level + '!', '#ffe06b');
        saveGame();
      }
    }

    /* ==================== LOOT GENERATION & DROP SYSTEM ==================== */
    var GEAR_ADJS = {
      common: ['Worn','Plain','Sturdy'],
      uncommon: ['Keen','Tempered','Verdant'],
      rare: ['Sapphire','Stormforged','Runed'],
      epic: ['Duskweave','Voidtouched','Sovereign'],
      legendary: ['Sunfire','Gilded','Dragonbane'],
      mythic: ['Crimson','Cataclysm','Immortal'],
      cosmic: ['Astral','Nebula','Celestial','Starwoven']
    };

    function pickRarity(isBoss, maxRarity) {
      var nightLuck = isNightTime() ? 10 : 0;
      var luck = ((buffs.lootLuck || 0) + nightLuck) * 0.003;
      var roll = Math.random();
      var chosen = 'common';
      if (isBoss) {
        if (roll < 0.09 + luck * 0.6) chosen = 'cosmic';
        else if (roll < 0.24 + luck) chosen = 'mythic';
        else if (roll < 0.48 + luck) chosen = 'legendary';
        else if (roll < 0.78) chosen = 'epic';
        else chosen = 'rare';
      } else {
        if (roll < 0.018 + luck * 0.35) chosen = 'cosmic';
        else if (roll < 0.055 + luck * 0.7) chosen = 'mythic';
        else if (roll < 0.13 + luck) chosen = 'legendary';
        else if (roll < 0.26 + luck) chosen = 'epic';
        else if (roll < 0.46) chosen = 'rare';
        else if (roll < 0.72) chosen = 'uncommon';
        else chosen = 'common';
      }
      if (maxRarity) {
        var maxIdx = RARITY_ORDER.indexOf(maxRarity);
        var curIdx = RARITY_ORDER.indexOf(chosen);
        if (maxIdx >= 0 && curIdx > maxIdx) chosen = RARITY_ORDER[maxIdx];
      }
      return chosen;
    }

    var WEAPON_VARIANTS = ['Broadsword', 'Longsword', 'Claymore', 'Arcane Wand', 'Crystal Staff', 'War Battleaxe', 'Warhammer', 'Elven Dagger', 'Magic Saber'];
    var PICKAXE_VARIANTS = ['Iron Miner Pickaxe', 'Steel Prospect Pickaxe', 'Mithril Deep-Delver Pick', 'Astral Rift Pickaxe'];
    var AXE_VARIANTS = ['Iron Woodcutter Hatchet', 'Steel Felling Hatchet', 'Mithril Timber Axe', 'Astral Grove Hatchet'];
    var ROD_VARIANTS = ['Willow Fishing Pole', 'Ashwood Fly Pole', 'Mithril-Reel Master Pole', 'Astral Tide Fishing Pole'];
    var SHIELD_VARIANTS = ['Round Shield', 'Steel Buckler', 'Norman Kite Shield', 'Heater Shield'];
    var HELM_VARIANTS = ['Knight Helmet', 'Great Helm', 'War Crown'];

    function getDiminishingLuckMult() {
      // Diminishing capped luck scaling so stacking buffs/talents/pets helps without breaking the grind!
      var luck = Math.max(0, buffs.lootLuck || 0);
      return 1 + Math.min(0.85, luck * 0.015);
    }

    function rollLootDrop(monsterDef, opts) {
      var isBoss = !!(monsterDef && monsterDef.boss);
      var lv = monsterDef ? monsterDef.level : state.level;
      var maxRarity = (opts && opts.maxRarity) ? opts.maxRarity : null;
      var forceGear = !!(opts && opts.forceGear);
      if (!isBoss && !forceGear && Math.random() < 0.20) {
        return { kind: 'potion', name: 'Health Potion', rarity: 'uncommon', count: 1 };
      }
      var rarity = (opts && opts.forceRarity) ? opts.forceRarity : pickRarity(isBoss, maxRarity);
      var slotDef;
      if (opts && opts.slotId) {
        slotDef = SLOT_DEFS.find(function (s) { return s.id === opts.slotId; }) || SLOT_DEFS[0];
      } else {
        // 82% combat gear, 18% dedicated gathering tool (pickaxe / axe / fishingRod)
        var combatSlots = SLOT_DEFS.filter(function (s) { return !s.isTool; });
        var toolSlots = SLOT_DEFS.filter(function (s) { return !!s.isTool; });
        var pool = (toolSlots.length && Math.random() < 0.18) ? toolSlots : combatSlots;
        slotDef = pool[Math.floor(Math.random() * pool.length)];
      }
      var mult = RARITY_MULT[rarity] * (1 + lv * 0.10);
      var stats = {};
      var label = slotDef.label;
      var extraProps = { upgradeLv: 0 };

      if (slotDef.isTool) {
        // Dedicated Gathering Tools: ONLY gathering yield & toolTier — ZERO combat stats ever!
        var rIdx = RARITY_ORDER.indexOf(rarity);
        var tTier = clamp(Math.floor((rIdx + Math.floor(lv / 18)) / 2), 0, 3);
        var yieldVal = Math.max(10, Math.round((12 + tTier * 14 + rIdx * 5) * (0.92 + Math.random() * 0.18)));
        extraProps.toolKind = slotDef.id;
        extraProps.toolTier = tTier;
        if (slotDef.id === 'pickaxe') {
          label = PICKAXE_VARIANTS[tTier] || PICKAXE_VARIANTS[0];
          stats.oreYield = yieldVal;
        } else if (slotDef.id === 'axe') {
          label = AXE_VARIANTS[tTier] || AXE_VARIANTS[0];
          stats.woodYield = yieldVal;
        } else {
          label = ROD_VARIANTS[tTier] || ROD_VARIANTS[0];
          stats.fishBonus = yieldVal;
        }
      } else {
        Object.keys(slotDef.base).forEach(function (k) {
          stats[k] = Math.max(1, Math.round(slotDef.base[k] * mult * (0.9 + Math.random() * 0.25)));
        });
        if (slotDef.id === 'weapon') {
          label = WEAPON_VARIANTS[Math.floor(Math.random() * WEAPON_VARIANTS.length)];
          if (label.indexOf('Wand') !== -1 || label.indexOf('Staff') !== -1) {
            stats.spellPower = (stats.spellPower || 0) + Math.max(6, Math.round(8 * RARITY_MULT[rarity]));
            stats.maxMp = (stats.maxMp || 0) + Math.max(6, Math.round(6 * RARITY_MULT[rarity]));
          } else if (label.indexOf('Dagger') !== -1) {
            stats.critChance = (stats.critChance || 0) + Math.max(2, Math.round(2 * RARITY_MULT[rarity]));
          }
        } else if (slotDef.id === 'shield') {
          label = SHIELD_VARIANTS[Math.floor(Math.random() * SHIELD_VARIANTS.length)];
        } else if (slotDef.id === 'helmet') {
          label = HELM_VARIANTS[Math.floor(Math.random() * HELM_VARIANTS.length)];
        }
        if (rarity === 'cosmic' || rarity === 'mythic' || rarity === 'legendary') {
          var combatBuffs = BUFF_DEFS.filter(function (b) { return b.key !== 'oreYield' && b.key !== 'woodYield' && b.key !== 'fishBonus'; });
          var bonusKey = (combatBuffs.length ? combatBuffs : BUFF_DEFS)[Math.floor(Math.random() * (combatBuffs.length || BUFF_DEFS.length))].key;
          stats[bonusKey] = (stats[bonusKey] || 0) + Math.max(2, Math.round(2 * RARITY_MULT[rarity]));
        }
      }

      var adjs = GEAR_ADJS[rarity] || ['Fine'];
      var item = Object.assign({
        uid: 'it_' + (++state.uidCounter) + '_' + Date.now().toString(36).slice(-3),
        kind: 'gear',
        name: adjs[Math.floor(Math.random() * adjs.length)] + ' ' + label,
        slot: slotDef.id,
        rarity: rarity,
        level: lv,
        stats: stats
      }, extraProps);
      return item;
    }

    function getSoulCaptureChancePct(monsterDef) {
      var sumLv = (state.skills && state.skills.summoning) ? state.skills.summoning.level : 1;
      var base = (monsterDef && monsterDef.boss) ? 28 : 18;
      var talentAdd = buffs.soulCapture || 0;
      var skAdd = Math.min(12, Math.floor((sumLv - 1) * 0.9));
      var rPenalty = Math.min(8, Math.floor(((monsterDef && monsterDef.realm) || 0) * 0.6));
      return Math.round(clamp(base + talentAdd + skAdd - rPenalty, 12, 85));
    }

    function useMonsterLootItem(lootId) {
      var RS = window.RpgSystems;
      if (!RS || !RS.MONSTER_LOOT_CATALOG || !state.lootBag || (state.lootBag[lootId] || 0) <= 0) return false;
      var item = RS.MONSTER_LOOT_CATALOG.find(function (x) { return x.id === lootId; });
      if (!item || item.useKind === 'trade') return false;

      if (item.useKind === 'infuse') {
        var target = getEquippedItem(item.slotPref) || getEquippedItem('weapon');
        if (!target) { showToast('Equip a Weapon or Armor piece first to infuse this gem!', 2200); return false; }
        target.stats = target.stats || {};
        target.stats[item.statKey] = (target.stats[item.statKey] || 0) + item.statVal;
        state.lootBag[lootId] -= 1;
        if (state.lootBag[lootId] <= 0) delete state.lootBag[lootId];
        recomputeBuffs(); saveGame(); updateHUD();
        playTone(780, 0.2, 'triangle', 0.08);
        showToast('Infused ' + item.name + ' into ' + target.name + ' (+' + item.statVal + ' ' + item.statKey + ')!', 2800);
        return true;
      }

      state.lootBag[lootId] -= 1;
      if (state.lootBag[lootId] <= 0) delete state.lootBag[lootId];

      if (item.useKind === 'buff') {
        state.activeBuffs[item.buffKey] = Math.max(state.activeBuffs[item.buffKey] || 0, item.dur || 90);
        recomputeBuffs();
        showToast('Activated ' + item.name + ' (' + item.short + ')!', 2400);
      } else if (item.useKind === 'mana') {
        state.mp = state.maxMp;
        state.activeBuffs[item.buffKey] = Math.max(state.activeBuffs[item.buffKey] || 0, item.dur || 75);
        recomputeBuffs();
        showToast(item.name + ': Full Mana & +25% Spell Power!', 2400);
      } else if (item.useKind === 'prayer') {
        state.prayer = state.maxPrayer;
        grantPrayerXp(35, 'Lantern');
        showToast(item.name + ': Prayer Spirit 100% + 35 Prayer XP!', 2400);
      } else if (item.useKind === 'astral') {
        state.hp = state.maxHp; state.mp = state.maxMp; state.prayer = state.maxPrayer;
        state.activeBuffs.astralBuff = Math.max(state.activeBuffs.astralBuff || 0, item.dur || 90);
        recomputeBuffs();
        showToast(item.name + ': Full Vitals + +25% All Damage (90s)!', 2600);
      } else if (item.useKind === 'gold') {
        var gAmt = item.minGold + Math.floor(Math.random() * (item.maxGold - item.minGold + 1));
        state.gold += gAmt;
        var extraMsg = '';
        if (item.id === 'ml_royal_chest' || item.id === 'ml_royal_coffer') {
          state.upgradeMats.mat_bone = (state.upgradeMats.mat_bone || 0) + 1;
          extraMsg = ' + 1 Wyrmbone Plate';
        }
        showToast('Opened ' + item.name + ' -> +' + gAmt + 'g' + extraMsg + '!', 2500);
      } else if (item.useKind === 'skillXp') {
        var pKeys = ['fishing', 'mining', 'woodcutting', 'smithing', 'farming', 'herblore', 'summoning'];
        var pickK = pKeys[Math.floor(Math.random() * pKeys.length)];
        RS.grantSkillXp(state.skills, pickK, item.xpVal || 75);
        showToast('Used ' + item.name + ': +' + (item.xpVal || 75) + ' ' + pickK.toUpperCase() + ' XP!', 2500);
      } else if (item.useKind === 'heroXp') {
        state.xp += (item.xpVal || 140);
        checkLevelUp();
        showToast('Used ' + item.name + ': +' + (item.xpVal || 140) + ' Hero XP!', 2400);
      } else if (item.useKind === 'prayerXp') {
        grantPrayerXp(item.xpVal || 95, 'Tome');
        state.prayer = Math.min(state.maxPrayer, (state.prayer || 0) + 40);
        showToast('Used ' + item.name + ': +' + (item.xpVal || 95) + ' Prayer XP & +40 Spirit!', 2400);
      } else if (item.useKind === 'tp') {
        state.tp += (item.tpVal || 1);
        showToast('Absorbed ' + item.name + ': +' + (item.tpVal || 1) + ' Talent Point!', 2800);
      } else if (item.useKind === 'refine') {
        state.upgradeMats[item.matId] = (state.upgradeMats[item.matId] || 0) + (item.matQty || 1);
        var mDef = (RS.UPGRADE_MATS || []).find(function (u) { return u.id === item.matId; });
        showToast('Refined ' + item.name + ' -> +' + (item.matQty || 1) + ' ' + (mDef ? mDef.name : item.matId) + '!', 2300);
      } else if (item.useKind === 'smelt') {
        var oq = item.oreQty || 2;
        var sxp = item.smithXp || 28;
        state.ore = (state.ore || 0) + oq;
        var matBonus = '';
        if (item.matId && item.matQty) {
          state.upgradeMats[item.matId] = (state.upgradeMats[item.matId] || 0) + item.matQty;
          var smDef = (RS.UPGRADE_MATS || []).find(function (u) { return u.id === item.matId; });
          matBonus = ', +' + item.matQty + ' ' + (smDef ? smDef.name : item.matId);
        }
        if (RS.grantSkillXp && state.skills) {
          if (RS.grantSkillXp(state.skills, 'smithing', sxp)) {
            showToast('Smithing Level Up -> Lv ' + state.skills.smithing.level + '!', 2400);
          }
        }
        showToast('Worked ' + item.name + ' -> +' + oq + ' Ore' + matBonus + ' & +' + sxp + ' Smithing XP!', 2500);
      }
      playTone(660, 0.14, 'triangle', 0.07);
      saveGame(); updateHUD();
      return true;
    }

    /* ==================== 4-TABLE GRINDY MONSTER DROP SYSTEM ====================
       1. Regular Drop Table (100% roll): Soul Remains + 1 species resource/part/bar/rune/seed/herb
       2. 2-Stage Rare Drop Table: Small access roll (3.5% normal / 10% boss / 18% Named Boss x capped luck) -> roll weighted RDT item
       3. Equipment Drop Table (in killMonster): Grindy independent roll (5% normal / 20% boss / 48% Named Boss x capped luck)
       4. Ultra-Rare Companion Pet Table: Prestigious tiny chance (0.20% normal / 0.83% boss / 2.0% Named Boss & Elder Dragon) */
    function grantMonsterMaterialDrops(def) {
      var RS = window.RpgSystems;
      if (!RS) return;
      if (!state.lootBag) state.lootBag = {};
      if (!state.soulRemains) state.soulRemains = {};
      var arch = def.archetype || 'goblin';
      var isDragon = arch.indexOf('dragon_') === 0 || arch === 'wyvern';
      var r = def.realm || 0;
      var nightOn = isNightTime();
      var luckMult = getDiminishingLuckMult();
      var nightDropMult = nightOn ? 1.15 : 1.0;
      var lootHighlights = [];

      // ---- TABLE 1: REGULAR DROP TABLE (100% Guaranteed Base + Species Resource) ----
      var soulId = 'soul_wisp';
      if (arch === 'dragon_elder' || (def.boss && (isDragon || r >= 4))) soulId = 'soul_elder';
      else if (isDragon) soulId = 'soul_dragon';
      else if (def.boss || arch === 'abyssal' || arch === 'minotaur' || arch === 'chimera' || r >= 5) soulId = 'soul_abyss';
      else if (arch === 'orc' || arch === 'skeleton' || arch === 'golem' || arch === 'treant' || arch === 'werewolf' || r >= 2) soulId = 'soul_feral';
      state.soulRemains[soulId] = (state.soulRemains[soulId] || 0) + (def.namedBoss ? 2 : 1);

      // Species-matched Upgrade Material roll (modest grindy odds on normals, guaranteed on bosses/dragons)
      var matId = 'mat_fang';
      if (arch === 'dragon_elder' || def.boss || arch === 'chimera') matId = (Math.random() < 0.45 || r >= 5) ? 'mat_essence' : 'mat_bone';
      else if (isDragon) matId = (Math.random() < 0.20 && r >= 5) ? 'mat_essence' : 'mat_bone';
      else if (arch === 'abyssal' || arch === 'minotaur' || arch === 'cerberus' || arch === 'manticore' || r >= 6) matId = Math.random() < 0.40 ? 'mat_bone' : 'mat_core';
      else if (arch === 'treant' || arch === 'golem' || arch === 'gargoyle' || arch === 'lich' || arch === 'griffin' || r >= 3) matId = Math.random() < 0.50 ? 'mat_core' : 'mat_shard';
      else if (arch === 'orc' || arch === 'skeleton' || arch === 'spider' || arch === 'troll' || arch === 'ogre' || r >= 1) matId = Math.random() < 0.55 ? 'mat_shard' : 'mat_fang';

      var matChance = (def.boss || isDragon) ? 0.90 : clamp(0.32 * luckMult * nightDropMult, 0.25, 0.65);
      if (Math.random() < matChance) {
        var matAmt = def.namedBoss ? 3 : (def.boss ? 2 : 1);
        state.upgradeMats[matId] = (state.upgradeMats[matId] || 0) + matAmt;
        var mObj = (RS.UPGRADE_MATS || []).find(function (u) { return u.id === matId; });
        lootHighlights.push('+' + matAmt + ' ' + (mObj ? mObj.name : matId));
      }

      // Guaranteed 1 Regular Drop Table item — physically dropped on the ground so 100% of monsters visibly drop real loot!
      var groundBundle = [];
      var cat = RS.MONSTER_LOOT_CATALOG || [];
      var sigMap = {
        wolf: 'ml_wolf_pelt', werewolf: 'ml_wolf_pelt', boar: 'ml_boar_tusk',
        spider: 'ml_spider_silk', golem: 'ml_iron_scrap', orc: 'ml_iron_scrap',
        treant: 'ml_runic_dust', gargoyle: 'ml_runic_dust', abyssal: 'ml_runic_dust',
        troll: 'ml_troll_blood', ogre: 'ml_ogre_sinew', lich: 'ml_lich_phyl',
        griffin: 'ml_griff_plume', cerberus: 'ml_cerb_fang', manticore: 'ml_mant_sting',
        dragon_emerald: 'ml_emerald_sc', dragon_venom: 'ml_emerald_sc', wyvern: 'ml_emerald_sc',
        dragon_crimson: 'ml_crimson_sc', dragon_solar: 'ml_crimson_sc', dragon_frost: 'ml_crimson_sc',
        dragon_storm: 'ml_crimson_sc', dragon_shadow: 'ml_crimson_sc', dragon_undead: 'ml_crimson_sc',
        dragon_elder: 'ml_elder_heart', chimera: 'ml_elder_heart'
      };
      var regRoll = Math.random();
      if (regRoll < 0.34 && sigMap[arch]) {
        var sid = sigMap[arch];
        var sQty = def.namedBoss ? 2 : 1;
        var sObj = cat.find(function (x) { return x.id === sid; });
        var sRarity = sObj && sObj.tier >= 4 ? 'epic' : (sObj && sObj.tier >= 2 ? 'uncommon' : 'common');
        groundBundle.push({ kind: 'lootBag', itemId: sid, qty: sQty, rarity: sRarity, name: (sObj ? (sObj.icon + ' ' + sObj.name) : sid) + (sQty > 1 ? (' x' + sQty) : '') });
      } else if (regRoll < 0.56) {
        var barPool = r >= 6 ? ['ml_bar_iron', 'ml_bar_mithril', 'ml_bar_adamant'] : (r >= 3 ? ['ml_bar_bronze', 'ml_bar_iron', 'ml_bar_silver', 'ml_coal_lump'] : ['ml_bar_copper', 'ml_bar_bronze', 'ml_coal_lump']);
        var bPick = barPool[Math.floor(Math.random() * barPool.length)];
        var bObj = cat.find(function (x) { return x.id === bPick; });
        groundBundle.push({ kind: 'lootBag', itemId: bPick, qty: 1, rarity: (bObj && bObj.tier >= 3) ? 'rare' : 'common', name: bObj ? (bObj.icon + ' ' + bObj.name) : bPick });
      } else if (regRoll < 0.74) {
        var runePool = r >= 4 ? ['ml_rune_storm', 'ml_rune_nature', 'ml_rune_soul', 'ml_rune_chaos', 'ml_miner_oil', 'ml_wood_resin'] : ['ml_rune_ember', 'ml_rune_frost', 'ml_angler_bait', 'ml_feather_pack', 'ml_whetstone', 'ml_ironbark'];
        var rPick = runePool[Math.floor(Math.random() * runePool.length)];
        var rObj = cat.find(function (x) { return x.id === rPick; });
        groundBundle.push({ kind: 'lootBag', itemId: rPick, qty: 1, rarity: (rObj && rObj.tier >= 3) ? 'rare' : 'uncommon', name: rObj ? (rObj.icon + ' ' + rObj.name) : rPick });
      } else if (regRoll < 0.88 && RS.SEEDS && RS.SEEDS.length) {
        var maxIdx = Math.min(RS.SEEDS.length - 1, Math.floor((r + 2) * 0.85));
        var sdPick = RS.SEEDS[Math.floor(Math.random() * (maxIdx + 1))];
        var sdQty = def.boss ? 2 : 1;
        groundBundle.push({ kind: 'seed', itemId: sdPick.id, qty: sdQty, rarity: 'common', name: '🌱 ' + sdPick.name + (sdQty > 1 ? (' x' + sdQty) : '') });
      } else if (RS.HERBS && RS.HERBS.length) {
        var hMax = Math.min(RS.HERBS.length - 1, Math.floor((r + 2) * 0.8));
        var hPick = RS.HERBS[Math.floor(Math.random() * (hMax + 1))];
        var hQty = def.boss ? 2 : 1;
        groundBundle.push({ kind: 'herb', itemId: hPick.id, qty: hQty, rarity: 'common', name: '🌿 ' + hPick.name + (hQty > 1 ? (' x' + hQty) : '') });
      } else {
        groundBundle.push({ kind: 'lootBag', itemId: 'ml_coin_pouch', qty: 1, rarity: 'common', name: '👛 Raider Coin Pouch' });
      }

      // ---- TABLE 2: 2-STAGE RARE DROP TABLE (RDT: Access % -> Weighted Item Roll %) ----
      if (RS.rollRareDropTableEntry) {
        var rdtBase = def.namedBoss ? 0.18 : (def.boss ? 0.10 : (def.isMimic ? 0.25 : (isDragon ? 0.065 : 0.035)));
        var rdtAccessChance = clamp(rdtBase * luckMult * nightDropMult, 0.02, 0.42);
        if (Math.random() < rdtAccessChance) {
          var rdtHit = RS.rollRareDropTableEntry(r, !!(def.boss || def.namedBoss));
          if (rdtHit && rdtHit.id) {
            var rdtCat = cat.find(function (x) { return x.id === rdtHit.id; });
            var rdtRar = (rdtCat && rdtCat.tier >= 5) ? 'mythic' : ((rdtCat && rdtCat.tier >= 4) ? 'legendary' : ((rdtCat && rdtCat.tier >= 3) ? 'epic' : 'rare'));
            groundBundle.push({
              kind: 'lootBag', itemId: rdtHit.id, qty: rdtHit.qty || 1, rarity: rdtRar,
              name: '💎 ' + rdtHit.icon + ' ' + rdtHit.name + (rdtHit.qty > 1 ? (' x' + rdtHit.qty) : '')
            });
            var rdtStr = '💎 RARE DROP TABLE: ' + rdtHit.icon + ' ' + rdtHit.name + (rdtHit.qty > 1 ? (' x' + rdtHit.qty) : '') + '!';
            showToast(rdtStr, 3400);
            spawnFloatText('💎 RDT: ' + rdtHit.name + '!', '#38bdf8', window.innerWidth * 0.5, window.innerHeight * 0.29);
            playTone(784, 0.16, 'triangle', 0.08);
          }
        }
      }

      // ---- TABLE 4: ULTRA-RARE COMPANION PET TABLE (Small Prestigious Odds, Every Pet Gives Real Buffs!) ----
      if (RS.pickCompanionPetForMonster) {
        var petLuckMult = 1 + Math.min(0.50, (buffs.lootLuck || 0) * 0.008);
        var petBase = (def.namedBoss || arch === 'dragon_elder') ? 0.020 : (def.boss ? 0.0083 : (def.isMimic ? 0.015 : (isDragon ? 0.004 : 0.002)));
        var petChance = clamp(petBase * petLuckMult * (nightOn ? 1.10 : 1.0), 0.001, 0.04);
        if (Math.random() < petChance) {
          var petDef = RS.pickCompanionPetForMonster(arch);
          if (petDef) {
            if (!Array.isArray(state.unlockedPets)) state.unlockedPets = [];
            if (state.unlockedPets.indexOf(petDef.id) === -1) {
              state.unlockedPets.push(petDef.id);
              if (!state.activePetId) state.activePetId = petDef.id;
              recomputeBuffs();
              syncActivePetVisual(true);
              showToast('🐾 ULTRA-RARE PET DROP: ' + petDef.icon + ' ' + petDef.name + '! (' + petDef.perkLabel + ')', 5000);
              spawnFloatText('🐾 PET UNLOCKED: ' + petDef.name + '!', '#fde047', window.innerWidth * 0.5, window.innerHeight * 0.22);
              playTone(659, 0.16, 'triangle', 0.09);
              setTimeout(function () { playTone(880, 0.18, 'triangle', 0.09); }, 110);
              setTimeout(function () { playTone(1174, 0.28, 'sine', 0.10); }, 230);
            } else {
              // Duplicate pet roll grants a prestigious Starspark Insight Orb + gold blessing!
              state.lootBag.ml_talent_orb = (state.lootBag.ml_talent_orb || 0) + 1;
              state.gold += 300;
              showToast('🐾 Duplicate ' + petDef.name + ' roll! Converted into 🌟 Starspark Insight Orb + 300g!', 4200);
            }
          }
        }
      }

      if (lootHighlights.length) {
        spawnFloatText(lootHighlights.slice(0, 2).join(' · '), '#7ef7a5', window.innerWidth * 0.5, window.innerHeight * 0.34);
      }
      return groundBundle;
    }

    /* Two-Stage Post-Kill Soul Capture:
       Stage 1 (Chance at a Soul Opportunity right after killing a monster — spawns glowing 3D orb)
       Stage 2 (Tap ARISE (Q) in the world to attempt the % Soul Capture roll — NOT a menu button!) */
    function getSoulOpportunityChancePct(def) {
      var sumLv = (state.skills && state.skills.summoning) ? state.skills.summoning.level : 1;
      var base = (def && def.boss) ? 24 : ((def && def.isDragon) ? 16 : 9);
      return Math.round(clamp(base + Math.min(6, (sumLv - 1) * 0.45) + Math.min(4, (buffs.soulCapture || 0) * 0.08), 6, 36));
    }

    function spawnPostKillSoulOpportunity(def, x, z) {
      var oppPct = getSoulOpportunityChancePct(def);
      if (Math.random() * 100 >= oppPct) return false;
      if (!worldGroup) return false;

      var y = getTerrainHeight(x, z) + 1.15;
      var grp = new THREE.Group();
      var core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 1),
        new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.92 })
      );
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.055, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
      );
      ring.rotation.x = Math.PI / 2;
      grp.add(core);
      grp.add(ring);
      grp.position.set(x, y, z);
      worldGroup.add(grp);

      pendingSoulOrbs.push({
        uid: 'orb_' + (++state.uidCounter),
        def: def,
        x: x, y: y, z: z,
        group: grp, core: core, ring: ring,
        life: 16.0,
        capPct: getSoulCaptureChancePct(def)
      });
      // Keep max 4 active world orbs so performance stays clean
      while (pendingSoulOrbs.length > 4) {
        var old = pendingSoulOrbs.shift();
        if (old.group && worldGroup) worldGroup.remove(old.group);
      }

      spawnFloatText('✨ SOUL EMERGED! Tap ARISE (' + getSoulCaptureChancePct(def) + '%)', '#d8b4fe', window.innerWidth * 0.5, window.innerHeight * 0.27);
      showToast('Soul Opportunity! Tap ARISE (Q) within 16s for a ' + getSoulCaptureChancePct(def) + '% capture roll on ' + def.name.replace(/^👑\s*/, '') + '!', 3200);
      playTone(540, 0.16, 'sine', 0.07);
      return true;
    }

    function attemptExtractSoulOrb(orbIdx) {
      var orb = pendingSoulOrbs[orbIdx];
      if (!orb) return false;
      pendingSoulOrbs.splice(orbIdx, 1);
      if (orb.group && worldGroup) worldGroup.remove(orb.group);

      var def = orb.def;
      var capPct = getSoulCaptureChancePct(def);
      var RS = window.RpgSystems;
      if (RS && RS.grantSkillXp && state.skills) {
        if (RS.grantSkillXp(state.skills, 'summoning', def.boss ? 42 : 20)) {
          showToast('Summoning Level Up -> Lv ' + state.skills.summoning.level + '!', 2400);
        }
      }

      if (Math.random() * 100 >= capPct) {
        spawnPainterlyBurst(orb.x, orb.y, orb.z, '#94a3b8', 14, 2.2);
        playTone(210, 0.22, 'sawtooth', 0.06);
        spawnFloatText('SOUL RESISTED (' + capPct + '%)', '#94a3b8');
        showToast(def.name.replace(/^👑\s*/, '') + "'s soul slipped away (" + capPct + '% chance). +Summoning XP!', 2400);
        saveGame(); updateHUD();
        return false;
      }

      if (!Array.isArray(state.capturedSouls)) state.capturedSouls = [];
      var newSoul = {
        uid: 'soul_' + (++state.uidCounter) + '_' + Date.now().toString(36).slice(-3),
        defId: def.id,
        name: def.name.replace(/^👑\s*/, ''),
        archetype: def.archetype,
        color: def.color,
        scale: def.scale,
        boss: !!def.boss,
        fightStyle: def.fightStyle,
        realm: def.realm,
        level: def.level,
        baseAtk: def.atk
      };
      if (state.capturedSouls.length >= 24) {
        state.capturedSouls.sort(function (a, b) { return (b.level + (b.boss ? 25 : 0)) - (a.level + (a.boss ? 25 : 0)); });
        state.capturedSouls.pop();
      }
      state.capturedSouls.push(newSoul);
      spawnPainterlyBurst(orb.x, orb.y, orb.z, '#c084fc', 24, 3.4);
      playTone(660, 0.16, 'triangle', 0.09);
      setTimeout(function () { playTone(880, 0.24, 'sine', 0.09); }, 110);
      spawnFloatText('SOUL CAPTURED!', '#c084fc', window.innerWidth * 0.5, window.innerHeight * 0.28);

      // Auto-summon compact companion immediately if player has unlocked Arise slots available!
      if (getAriseMaxSlots() > shadowAllies.length) {
        summonCapturedSoul(newSoul);
      } else {
        showToast('⚡ BEAST SOUL CAPTURED (' + capPct + '% roll): ' + newSoul.name + ' added to Roster!', 3000);
      }
      saveGame(); updateHUD();
      return true;
    }

    function killMonster(m) {
      if (!m || m.dead) return;
      m.dead = true;
      m.provoked = false;
      m.enraged = false;
      m.slowTimer = 0;
      m.telegraph = null;
      m.respawnTimer = m.raidGateId ? 999999 : (m.def.namedBoss ? 65 : (m.def.boss ? 30 : 16));
      if (m.group) m.group.visible = false;
      if (m.hpBarEl) m.hpBarEl.style.display = 'none';
      if (targetMonster === m) targetMonster = null;

      var nightOn = isNightTime();
      var nightMult = nightOn ? 1.18 : 1.0;
      var xpGain = Math.round(m.def.xp * (1 + (buffs.xpGain || 0) / 100) * nightMult);
      var goldGain = Math.round(m.def.gold * (1 + (buffs.goldFind || 0) / 100) * nightMult);
      var isBossFoe = !!(m.def.boss || m.def.namedBoss);
      if (window.SoundEngine) window.SoundEngine.monsterDeath(isBossFoe);
      triggerCameraShake(isBossFoe ? 0.36 : 0.12);
      state.xp += xpGain;
      state.gold += goldGain;
      state.bestiaryKills[m.def.id] = (state.bestiaryKills[m.def.id] || 0) + 1;
      spawnFloatText('+' + xpGain + ' XP  +' + goldGain + 'g' + (nightOn ? ' 🌙' : ''), nightOn ? '#c4b5fd' : '#ffe06b');
      checkLevelUp();

      advanceQuest('kill', 1, state.realm);
      advanceQuest('realmKill', 1, state.realm);
      advanceDailyTrial('kill', 1);
      advanceClueScroll('kill', 1);
      if (nightOn) { advanceDailyTrial('nightKill', 1); advanceClueScroll('nightKill', 1); }
      if (m.def.isDragon || m.def.archetype === 'wyvern') { advanceDailyTrial('dragon', 1); advanceClueScroll('dragon', 1); }
      if (m.def.namedBoss) {
        if (!state.namedBossKills) state.namedBossKills = {};
        state.namedBossKills[m.def.id] = (state.namedBossKills[m.def.id] || 0) + 1;
        advanceDailyTrial('namedBoss', 1);
        advanceClueScroll('namedBoss', 1);
        showToast('👑 NAMED BOSS SLAIN: ' + m.def.name + (m.def.title ? (' — ' + m.def.title) : '') + '!', 3800);
        spawnFloatText('👑 BOSS SLAIN!', '#f59e0b');
      }
      if (m.def.isMimic) {
        showToast('🪙 TREASURE MIMIC DEFEATED! Plundered its hidden hoard!', 3400);
        spawnFloatText('🪙 MIMIC HOARD!', '#fde047');
      }
      // Tiered Clue Scroll Drops: Mimics (75%), Named Bosses (32%), Dragons (9%), Monsters (3.5%)
      if (window.RpgSystems && window.RpgSystems.rollClueScrollTier) {
        var clueChance = m.def.isMimic ? 0.75 : (m.def.namedBoss ? 0.32 : (m.def.isDragon ? 0.09 : 0.035));
        if (Math.random() < clueChance) {
          var rolledTier = window.RpgSystems.rollClueScrollTier(state.level, state.realm, !!m.def.isMimic);
          grantClueScroll(rolledTier, m.def.isMimic ? 'Mimic Hoard' : m.def.name);
        }
      }
      if (m.def.boss) {
        advanceQuest('bossKill', 1, state.realm);
        state.shadowCharges = Math.min(8, (state.shadowCharges || 0) + (m.def.namedBoss ? 2 : 1));
      }

      // Tables 1, 2 & 4 (Regular Drop, 2-Stage Rare Drop Table, Ultra-Rare Companion Pet)
      // 100% of slain monsters physically drop at least 1 glowing ground item!
      var guaranteedDrops = grantMonsterMaterialDrops(m.def) || [];
      for (var gi = 0; gi < guaranteedDrops.length; gi++) {
        spawnGroundLoot(guaranteedDrops[gi], m.group.position.x + (gi - 0.3) * 0.75, m.group.position.z + (gi % 2 === 0 ? 0.35 : -0.4));
      }
      spawnPostKillSoulOpportunity(m.def, m.group.position.x, m.group.position.z);

      if (m.raidGateId && activeGateChallenge && activeGateChallenge.id === m.raidGateId) {
        var gateRem = monsters.some(function (om) { return !om.dead && om.raidGateId === activeGateChallenge.id; });
        if (!gateRem) {
          if (activeGateChallenge.stage === 1) {
            activeGateChallenge.stage = 2;
            spawnSystemGateBossWave(activeGateChallenge);
          } else {
            completeSystemGateChallenge();
          }
        }
      } else if (m.raidGateId && activeRaid && activeRaid.id === m.raidGateId) {
        var remaining = monsters.some(function (om) { return !om.dead && om.raidGateId === activeRaid.id; });
        if (!remaining) {
          if (activeRaid.stage === 1) {
            activeRaid.stage = 2;
            spawnRaidBossForGate(activeRaid.gate);
          } else {
            activeRaid.gate.cleared = true;
            if (activeRaid.gate.group && activeRaid.gate.group.userData.vortex) {
              activeRaid.gate.group.userData.vortex.visible = false;
            }
            var rBonusXp = Math.round(160 * (1 + state.realm * 0.95));
            var rBonusGold = Math.round(70 * (1 + state.realm * 0.85));
            state.xp += rBonusXp; state.gold += rBonusGold;
            state.shadowCharges = Math.min(8, (state.shadowCharges || 0) + 2);
            showToast('RAID GATE CLEARED! +' + rBonusXp + ' XP, +' + rBonusGold + 'g, +2 Shadow Charges!', 3400);
            spawnFloatText('GATE CLEARED!', '#38bdf8');
            advanceQuest('gate', 1, state.realm);
            checkLevelUp();
            activeRaid = null;
          }
        }
      }

      // ---- TABLE 3: GRINDY EQUIPMENT DROP TABLE (Diminishing Capped Luck) ----
      var luckM = getDiminishingLuckMult();
      var nightEqM = nightOn ? 1.12 : 1.0;
      var eqChance = m.def.namedBoss
        ? clamp(0.48 * luckM * nightEqM, 0.40, 0.75)
        : (m.def.isMimic
            ? clamp(0.65 * luckM, 0.55, 0.85)
            : (m.def.boss
                ? clamp(0.20 * luckM * nightEqM, 0.16, 0.38)
                : (m.def.isDragon
                    ? clamp(0.11 * luckM * nightEqM, 0.08, 0.22)
                    : clamp(0.05 * luckM * nightEqM, 0.04, 0.12))));
      if (Math.random() < eqChance) {
        var it = rollLootDrop(m.def, { forceGear: true });
        if (it) spawnGroundLoot(it, m.group.position.x + 0.85, m.group.position.z + (Math.random() - 0.5) * 0.7);
        // Named Bosses get a secondary 22% chance at a 2nd equipment piece!
        if (m.def.namedBoss && Math.random() < 0.22) {
          var it2 = rollLootDrop(m.def, { forceGear: true });
          if (it2) spawnGroundLoot(it2, m.group.position.x + 1.25, m.group.position.z - 0.6);
        }
      }
      if ((m.def.boss && Math.random() < 0.55) || (!m.def.boss && Math.random() < 0.10)) {
        spawnGroundLoot({ kind: 'potion', name: 'Health Potion', rarity: m.def.boss ? 'rare' : 'uncommon', count: m.def.namedBoss ? 2 : 1 }, m.group.position.x - 0.75, m.group.position.z + 0.55);
      }
      saveGame();
      updateHUD();
    }

    /* ==================== THREE.JS INIT & TEXTURES ==================== */
    function makeToonGradient() {
      var c = document.createElement('canvas');
      c.width = 3; c.height = 1;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#5a5a68'; ctx.fillRect(0, 0, 1, 1);
      ctx.fillStyle = '#b4b4be'; ctx.fillRect(1, 0, 1, 1);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(2, 0, 1, 1);
      var tex = new THREE.CanvasTexture(c);
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return tex;
    }

    function makeGalaxyTexture() {
      var c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      var ctx = c.getContext('2d');
      var cx = 128, cy = 128;
      var rad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 124);
      rad.addColorStop(0.0, 'rgba(255,245,190,1)');
      rad.addColorStop(0.22, 'rgba(255,60,220,0.9)');
      rad.addColorStop(0.5, 'rgba(65,12,220,0.68)');
      rad.addColorStop(0.78, 'rgba(0,220,255,0.28)');
      rad.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, 256, 256);

      // Swirling spiral arms
      for (var arm = 0; arm < 3; arm++) {
        ctx.beginPath();
        for (var i = 0; i < 42; i++) {
          var a = (arm * Math.PI * 2) / 3 + i * 0.14;
          var r = i * 2.6;
          var px = cx + Math.cos(a) * r;
          var py = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = arm === 0 ? 'rgba(0,246,255,0.65)' : arm === 1 ? 'rgba(255,80,220,0.6)' : 'rgba(255,230,109,0.55)';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      // Twinkling stars
      for (var s = 0; s < 55; s++) {
        var sa = Math.random() * Math.PI * 2;
        var sr = Math.random() * 112;
        ctx.fillStyle = s % 3 === 0 ? '#ffe66d' : s % 2 === 0 ? '#00f6ff' : '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, 1 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    function addToonOutlinedMesh(parent, geo, color, opts) {
      opts = opts || {};
      var mat = (window.OrganicModels && window.OrganicModels.makePainterlyMat)
        ? window.OrganicModels.makePainterlyMat({
            color: color,
            emissive: opts.emissive || 0x000000,
            emissiveIntensity: opts.emissiveIntensity || 0,
            roughness: 0.85
          })
        : new THREE.MeshToonMaterial({
            color: color,
            gradientMap: toonGrad,
            emissive: opts.emissive || 0x000000,
            emissiveIntensity: opts.emissiveIntensity || 0
          });
      var m = new THREE.Mesh(geo, mat);
      if (opts.outline !== false && window.OrganicModels) {
        window.OrganicModels.addSoftContour(m, opts.outlineScale || 1.055);
      }
      parent.add(m);
      return m;
    }

    function initRendererAndCameraSafe() {
      var canvas = document.getElementById('game-canvas');
      var wrap = document.getElementById('canvas-wrap');
      var rect = wrap.getBoundingClientRect();
      var w = Math.max(1, Math.floor(rect.width || window.innerWidth));
      var h = Math.max(1, Math.floor(rect.height || window.innerHeight));

      if (!renderer) {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
        if (THREE.ACESFilmicToneMapping) {
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.12;
        }
        canvas.addEventListener('webglcontextlost', function (e) {
          e.preventDefault();
          if (window.__cbReportError) window.__cbReportError('WebGL context lost — waiting to restore…');
        });
        canvas.addEventListener('webglcontextrestored', function () {
          initRendererAndCameraSafe();
        });
      }
      applyGraphicsQuality(gfxQuality, true);
      renderer.setSize(w, h, false);

      if (!camera) {
        camera = new THREE.PerspectiveCamera(cameraFov || 65, w / h, 0.1, 1800);
      } else {
        camera.fov = cameraFov || 65;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      // Lock horizon strictly upright
      camera.rotation.order = 'YXZ';
      camera.rotation.z = 0;
      frameWeaponRig();
    }

    function applyCameraFov(fov) {
      cameraFov = (fov === 60 || fov === 65 || fov === 75) ? fov : 65;
      try { localStorage.setItem('cb_cam_fov', String(cameraFov)); } catch (_) {}
      if (camera) {
        camera.fov = cameraFov;
        camera.updateProjectionMatrix();
        frameWeaponRig();
      }
    }

    function syncAudioQualityButtons() {
      var sb = document.getElementById('btn-settings');
      if (sb) {
        var online = (window.CoopNet && window.CoopNet.isConnected && window.CoopNet.isConnected());
        var cnt = (window.CoopNet && window.CoopNet.getPeerCount) ? window.CoopNet.getPeerCount() : 1;
        sb.textContent = online ? ('⚙️ Settings (' + cnt + ')') : '⚙️ Settings';
      }
    }

    function applyGraphicsQuality(tier, silent) {
      gfxQuality = (tier === 'ultra' || tier === 'high' || tier === 'fast') ? tier : 'fast';
      window.__cbGfxQuality = gfxQuality;
      try {
        localStorage.setItem('cb_gfx_quality', gfxQuality);
        localStorage.setItem('cb_gfx_v23', '1');
      } catch (_) {}
      var dpr = window.devicePixelRatio || 1;
      var maxDpr = gfxQuality === 'ultra' ? 1.9 : (gfxQuality === 'high' ? 1.35 : 1.0);
      if (renderer) {
        renderer.setPixelRatio(Math.min(dpr, maxDpr));
        renderer.shadowMap.enabled = gfxQuality !== 'fast';
        renderer.shadowMap.needsUpdate = true;
        if (THREE.ACESFilmicToneMapping) {
          renderer.toneMappingExposure = gfxQuality === 'ultra' ? 1.12 : 1.08;
        }
      }
      if (sunLight) {
        sunLight.castShadow = gfxQuality !== 'fast';
        var sSz = gfxQuality === 'ultra' ? 2048 : 1024;
        if (sunLight.shadow && sunLight.shadow.mapSize && sunLight.shadow.mapSize.width !== sSz) {
          sunLight.shadow.mapSize.width = sSz;
          sunLight.shadow.mapSize.height = sSz;
          if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
        }
      }
      if (window.PainterlyArt) {
        if (window.PainterlyArt.setQualityTier) window.PainterlyArt.setQualityTier(gfxQuality);
        if (window.PainterlyArt.applyTextureAnisotropy) {
          var maxA = (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8;
          var targetA = gfxQuality === 'ultra' ? Math.min(16, maxA) : (gfxQuality === 'high' ? Math.min(8, maxA) : 2);
          window.PainterlyArt.applyTextureAnisotropy(targetA);
        }
      }
      syncAudioQualityButtons();
      if (!silent) {
        var lbl = gfxQuality === 'ultra' ? '4K Ultra (4K PBR · 2048px Shadows)' : (gfxQuality === 'high' ? '2K High (1K PBR · 1024px Shadows)' : 'Fast Mode (1K PBR · Max Mobile FPS)');
        showToast('⚙️ Graphics Quality: ' + lbl, 2400);
      }
    }

    function cycleGraphicsQuality() {
      var next = gfxQuality === 'ultra' ? 'high' : (gfxQuality === 'high' ? 'fast' : 'ultra');
      applyGraphicsQuality(next, false);
    }

    function frameWeaponRig() {
      if (!weaponRig || !camera) return;
      var aspect = clamp(camera.aspect, 0.45, 2.2);
      var mobile = aspect < 0.78;
      var s = mobile ? 0.42 : aspect < 1.1 ? 0.56 : 0.72;
      var halfH = Math.tan((camera.fov * Math.PI) / 360);
      var halfW = halfH * aspect;
      weaponRig.scale.setScalar(1);

      var shZ = mobile ? -0.92 : -0.84;
      var shDepthScale = Math.abs(shZ);
      var shX = -halfW * shDepthScale * (mobile ? 0.74 : 0.62);
      var shY = -(halfH * shDepthScale) * (mobile ? 0.88 : 0.84);
      var shBlockX = -halfW * Math.abs(mobile ? -0.84 : -0.78) * 0.36;
      var shBlockY = -(halfH * Math.abs(mobile ? -0.84 : -0.78)) * 0.52;

      var swZ = mobile ? -0.88 : -0.80;
      var swDepthScale = Math.abs(swZ);
      var swX = halfW * swDepthScale * (mobile ? 0.70 : 0.60);
      var swY = -(halfH * swDepthScale) * (mobile ? 0.88 : 0.84);

      rigBase = {
        swX: swX, swY: swY, swZ: swZ,
        shieldIdle: { x: shX, y: shY, z: shZ, ry: -0.92 },
        shieldBlock: { x: shBlockX, y: shBlockY, z: mobile ? -0.84 : -0.78, ry: -0.22 }
      };

      if (shieldGroup) {
        shieldGroup.scale.setScalar(s);
        shieldGroup.position.set(shX, shY, shZ);
        shieldGroup.rotation.z = 0;
      }
      var sw = weaponRig.getObjectByName('swordGroup');
      if (sw) {
        sw.scale.setScalar(s);
        sw.position.set(swX, swY, swZ);
      }
    }

    function buildWeaponRig() {
      if (window.OrganicModels && window.OrganicModels.buildOrganicWeaponRig) {
        var built = window.OrganicModels.buildOrganicWeaponRig(camera, scene);
        weaponRig = built.weaponRig;
        swordMesh = built.swordMesh;
        swordBladeMat = built.swordBladeMat;
        shieldGroup = built.shieldGroup;
        shieldMat = built.shieldMat;
        slashArcMesh = built.slashArcMesh;
        slashArcMat = built.slashArcMat;
        weaponRigSetVisuals = built.setEquippedVisuals || null;
        weaponGlbMats = built.weaponGlbMats || [];
        shieldGlbMats = built.shieldGlbMats || [];
        frameWeaponRig();
        syncEquippedRigColors();
        return;
      }
      weaponRig = new THREE.Group();
      camera.add(weaponRig);
      scene.add(camera);
      frameWeaponRig();
    }

    function syncEquippedRigColors() {
      var w = getEquippedItem('weapon');
      var sh = getEquippedItem('shield');
      if (weaponRigSetVisuals) weaponRigSetVisuals(w, sh);
      if (heroCtrl && heroCtrl.setEquipment) heroCtrl.setEquipment(w, sh);
      if (heroCtrl && heroCtrl.slashTrailMat) {
        heroCtrl.slashTrailMat.color.setHex(w ? (RARITY_HEX[w.rarity] || 0xffe49c) : 0xffe49c);
      }
      if (swordBladeMat) {
        swordBladeMat.color.setHex(w ? (RARITY_HEX[w.rarity] || 0xd9e4f2) : 0xd9e4f2);
        swordBladeMat.emissiveIntensity = (w && (w.rarity === 'legendary' || w.rarity === 'mythic' || w.rarity === 'cosmic')) ? 0.5 : 0;
        if (w && w.rarity !== 'cosmic') swordBladeMat.emissive.setHex(RARITY_HEX[w.rarity] || 0x000000);
        else if (!w) swordBladeMat.emissive.setHex(0x000000);
      }
      if (shieldMat) {
        shieldMat.color.setHex(sh ? (RARITY_HEX[sh.rarity] || 0x9b6434) : 0x9b6434);
        shieldMat.emissiveIntensity = (sh && (sh.rarity === 'legendary' || sh.rarity === 'mythic' || sh.rarity === 'cosmic')) ? 0.45 : 0;
        if (sh && sh.rarity !== 'cosmic') shieldMat.emissive.setHex(RARITY_HEX[sh.rarity] || 0x000000);
        else if (!sh) shieldMat.emissive.setHex(0x000000);
      }
    }

    /* ==================== MONSTER 3D MODEL BUILDER ==================== */
    function buildMonsterMesh(def) {
      if (window.OrganicModels && window.OrganicModels.buildOrganicMonsterMesh) {
        return window.OrganicModels.buildOrganicMonsterMesh(def);
      }
      return new THREE.Group();
    }

    /* ==================== GROUND LOOT BEAMS (INCLUDING COSMIC!) ==================== */
    function spawnGroundLoot(item, x, z) {
      if (!worldGroup) return;
      var r = item.rarity || 'common';
      var hex = RARITY_HEX[r] || 0xdfe4ec;
      var group = new THREE.Group();
      var ang = Math.random() * Math.PI * 2;
      var speed = 2.6 + Math.random() * 2.2;
      var gy = getTerrainHeight(x, z);
      group.position.set(x, gy + 0.9, z);

      var OM = window.OrganicModels;
      var PA = window.PainterlyArt;
      var relic, relicMat;
      if (OM && OM.buildOrganicLootRelic) {
        var builtRelic = OM.buildOrganicLootRelic(item, hex);
        relic = builtRelic.group;
        relicMat = builtRelic.mat;
      } else {
        relicMat = new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGrad, emissive: hex, emissiveIntensity: 0.4 });
        relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), relicMat);
        relic.position.y = 0.42;
      }
      group.add(relic);

      // Soft painterly aura sprite around relic
      if (PA) {
        var auraSp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: PA.makeGlowSpriteTexture('#' + ('000000' + hex.toString(16)).slice(-6)),
          transparent: true,
          opacity: r === 'common' ? 0.35 : 0.72,
          depthWrite: false
        }));
        auraSp.position.y = 0.42;
        auraSp.scale.set(1.3, 1.3, 1);
        group.add(auraSp);
      }

      // Tiered light beams
      var beams = [], rings = [], motes = [], galaxyPool = null;
      var hMap = { common: 2.2, uncommon: 3.8, rare: 5.5, epic: 7.5, legendary: 10.5, mythic: 14.5, cosmic: 28.0 };
      var bh = hMap[r] || 2.5;
      var bMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: r === 'common' ? 0.18 : 0.36, depthWrite: false, side: THREE.DoubleSide });
      var b1 = new THREE.Mesh(new THREE.CylinderGeometry(r === 'cosmic' ? 0.14 : 0.08, r === 'cosmic' ? 0.48 : 0.22, bh, 12, 1, true), bMat);
      b1.position.y = bh / 2;
      group.add(b1); beams.push(bMat);

      if (r === 'rare' || r === 'epic' || r === 'legendary' || r === 'mythic' || r === 'cosmic') {
        var b2Mat = new THREE.MeshBasicMaterial({ color: r === 'cosmic' ? 0x00f6ff : (r === 'mythic' ? 0xffd166 : hex), transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
        var b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.65, bh * 0.85, 12, 1, true), b2Mat);
        b2.position.y = bh * 0.42;
        group.add(b2); beams.push(b2Mat);
      }
      if (r === 'mythic' || r === 'cosmic') {
        var b3Mat = new THREE.MeshBasicMaterial({ color: r === 'cosmic' ? 0xffe66d : 0xff2222, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide });
        var b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, bh * 0.92, 14, 1, true), b3Mat);
        b3.position.y = bh * 0.46;
        group.add(b3); beams.push(b3Mat);
      }

      // Ground pool & rings
      if (r === 'cosmic') {
        galaxyPool = new THREE.Mesh(
          new THREE.CircleGeometry(2.0, 28),
          new THREE.MeshBasicMaterial({ map: galaxyTex, transparent: true, opacity: 0.92, depthWrite: false })
        );
        galaxyPool.rotation.x = -Math.PI / 2;
        galaxyPool.position.y = 0.08;
        group.add(galaxyPool);
      } else if (r !== 'common') {
        var gPool = new THREE.Mesh(
          new THREE.CircleGeometry(0.75 + RARITY_ORDER.indexOf(r) * 0.12, 20),
          new THREE.MeshBasicMaterial({
            map: PA ? PA.makeGlowSpriteTexture('#' + ('000000' + hex.toString(16)).slice(-6)) : null,
            color: hex,
            transparent: true,
            opacity: 0.55,
            depthWrite: false
          })
        );
        gPool.rotation.x = -Math.PI / 2; gPool.position.y = 0.07;
        group.add(gPool);
      }

      var ringCount = r === 'cosmic' || r === 'mythic' ? 2 : (r === 'rare' || r === 'epic' || r === 'legendary' ? 1 : 0);
      for (var ri = 0; ri < ringCount; ri++) {
        var rMat = new THREE.MeshBasicMaterial({ color: r === 'cosmic' ? COSMIC_PALETTE[(ri * 3) % COSMIC_PALETTE.length] : hex, transparent: true, opacity: 0.85 });
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.75 + ri * 0.35, 0.04, 8, 28), rMat);
        ring.position.y = 0.5 + ri * 0.55;
        ring.rotation.x = r === 'cosmic' ? (ri === 0 ? 1.15 : 0.45) : Math.PI / 2;
        ring.rotation.y = r === 'cosmic' ? (ri === 0 ? 0.4 : -0.65) : 0;
        group.add(ring); rings.push(ring);
      }

      var moteCount = r === 'cosmic' ? 12 : r === 'mythic' ? 7 : r === 'legendary' ? 5 : r === 'epic' ? 3 : 0;
      for (var mi = 0; mi < moteCount; mi++) {
        var mm = new THREE.MeshBasicMaterial({ color: r === 'cosmic' ? COSMIC_PALETTE[mi % COSMIC_PALETTE.length] : hex });
        var mote = new THREE.Mesh(OM ? OM.sculptOrganicGeo(new THREE.IcosahedronGeometry(r === 'cosmic' ? 0.1 : 0.075, 0), 0.02, 5, mi) : new THREE.OctahedronGeometry(0.08, 0), mm);
        group.add(mote);
        motes.push({ mesh: mote, mat: mm, angle: (mi / moteCount) * Math.PI * 2, height: 0.4 + (mi % 4) * 0.55, radius: r === 'cosmic' ? (0.85 + (mi % 3) * 0.32) : 0.65 });
      }

      worldGroup.add(group);
      groundDrops.push({
        id: 'drop_' + Math.random().toString(36).slice(2, 9),
        item: item, group: group, relic: relic, relicMat: relicMat,
        beams: beams, rings: rings, motes: motes, galaxyPool: galaxyPool,
        vx: Math.cos(ang) * speed, vz: Math.sin(ang) * speed, vy: 5.2 + Math.random() * 1.8,
        settled: false, age: 0, labelEl: null
      });
      if (r === 'cosmic') {
        playTone(660, 0.25, 'sine', 0.09);
        setTimeout(function () { playTone(880, 0.35, 'sine', 0.09); }, 110);
        showToast('🌌 COSMIC DROP: ' + item.name + '!', 3200);
      } else if (r === 'legendary' || r === 'mythic') {
        playTone(587, 0.2, 'triangle', 0.08);
      }
    }

    function collectLootDrop(drop) {
      if (!drop) return;
      var it = drop.item || {};
      var qty = it.qty || it.count || 1;
      if (it.kind === 'potion') {
        state.potions += qty;
        showToast('Picked up +' + qty + ' Health Potion');
      } else if (it.kind === 'lootBag' && it.itemId) {
        if (!state.lootBag) state.lootBag = {};
        state.lootBag[it.itemId] = (state.lootBag[it.itemId] || 0) + qty;
        showToast('Picked up ' + it.name + (qty > 1 ? (' x' + qty) : '') + ' (Bag)!');
      } else if (it.kind === 'mat' && it.itemId) {
        if (!state.upgradeMats) state.upgradeMats = {};
        state.upgradeMats[it.itemId] = (state.upgradeMats[it.itemId] || 0) + qty;
        showToast('Picked up +' + qty + ' ' + it.name + ' (Bag)!');
      } else if (it.kind === 'seed' && it.itemId) {
        if (!state.seeds) state.seeds = {};
        state.seeds[it.itemId] = (state.seeds[it.itemId] || 0) + qty;
        showToast('Picked up +' + qty + ' ' + it.name + ' (Bag)!');
      } else if (it.kind === 'herb' && it.itemId) {
        if (!state.herbs) state.herbs = {};
        state.herbs[it.itemId] = (state.herbs[it.itemId] || 0) + qty;
        showToast('Picked up +' + qty + ' ' + it.name + ' (Bag)!');
      } else {
        state.inventory.push(it);
        showToast('Picked up ' + it.name + '!');
      }
      if (window.SoundEngine) window.SoundEngine.lootChime(it.rarity || 'common');
      else playTone(720, 0.12, 'triangle', 0.06);
      if (drop.labelEl && drop.labelEl.parentNode) drop.labelEl.parentNode.removeChild(drop.labelEl);
      worldGroup.remove(drop.group);
      groundDrops = groundDrops.filter(function (d) { return d !== drop; });
      saveGame();
      updateHUD();
    }

    /* ==================== REALM / WORLD BUILDER & 3D COMPANION PET ==================== */
    var skyDomeGroup = null;
    var activePetVisual = null;

    function syncActivePetVisual(forceRebuild) {
      if (!worldGroup) return;
      var RS = window.RpgSystems;
      var OM = window.OrganicModels;
      var wantId = state.activePetId || null;
      if (!wantId || !RS || !RS.PET_CATALOG || !OM || !OM.buildOrganicMonsterMesh) {
        if (activePetVisual && activePetVisual.group && worldGroup) worldGroup.remove(activePetVisual.group);
        activePetVisual = null;
        return;
      }
      if (!forceRebuild && activePetVisual && activePetVisual.petId === wantId) return;
      if (activePetVisual && activePetVisual.group && worldGroup) worldGroup.remove(activePetVisual.group);
      activePetVisual = null;
      var petDef = RS.PET_CATALOG.find(function (p) { return p.id === wantId; });
      if (!petDef) return;
      var meshGrp = OM.buildOrganicMonsterMesh({
        archetype: petDef.arch,
        color: petDef.color,
        scale: petDef.scale || 0.36,
        boss: false
      }, false);
      if (!meshGrp) return;
      var sx = playerPos.x - Math.cos(camYaw) * 2.4;
      var sz = playerPos.z + Math.sin(camYaw) * 2.4;
      meshGrp.position.set(sx, getTerrainHeight(sx, sz), sz);
      worldGroup.add(meshGrp);
      activePetVisual = { petId: wantId, def: petDef, group: meshGrp };
    }

    function stepActivePet(dt) {
      if (!activePetVisual || !activePetVisual.group) {
        if (state.activePetId && worldGroup) syncActivePetVisual(false);
        return;
      }
      if (activePetVisual.petId !== state.activePetId) {
        syncActivePetVisual(true);
        return;
      }
      var grp = activePetVisual.group;
      var px = grp.position.x, pz = grp.position.z;
      var flAng = camYaw - Math.PI * 0.55;
      var tx = playerPos.x + Math.cos(flAng) * 2.6;
      var tz = playerPos.z + Math.sin(flAng) * 2.6;
      var dx = tx - px, dz = tz - pz;
      var dist = Math.hypot(dx, dz);
      var moving = false;
      var turnRate = 0;
      if (dist > 28) {
        grp.position.x = tx;
        grp.position.z = tz;
      } else if (dist > 0.85) {
        var spd = clamp(dist * 2.6, 2.2, 11.5);
        grp.position.x += (dx / dist) * spd * dt;
        grp.position.z += (dz / dist) * spd * dt;
        turnRate = smoothYawTowards(grp, Math.atan2(dx, dz), dt, 10.5);
        moving = true;
      }
      // Keep pet outside Hero body cylinder & solid world obstacles
      var hdx = grp.position.x - playerPos.x, hdz = grp.position.z - playerPos.z;
      var hd = Math.hypot(hdx, hdz);
      if (hd < 1.35) {
        var pa = hd > 0.01 ? Math.atan2(hdz, hdx) : flAng;
        grp.position.x = playerPos.x + Math.cos(pa) * 1.35;
        grp.position.z = playerPos.z + Math.sin(pa) * 1.35;
      }
      if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
        var pRes = activeStreamedWorld.resolveCollision(grp.position.x, grp.position.z, 0.38);
        grp.position.x = pRes.x;
        grp.position.z = pRes.z;
      }
      grp.position.y = getTerrainHeight(grp.position.x, grp.position.z);
      var pAnim = grp.userData && grp.userData.anim;
      var actualSpd = Math.hypot(grp.position.x - px, grp.position.z - pz) / Math.max(0.004, dt);
      if (pAnim && pAnim.ctrl) pAnim.ctrl.update(dt, moving && actualSpd > 0.25, clamp(actualSpd / 3.8, 0.75, 1.65), turnRate);
    }

    function clearWorld() {
      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }
      groundDrops.forEach(function (d) {
        if (d.labelEl && d.labelEl.parentNode) d.labelEl.parentNode.removeChild(d.labelEl);
      });
      trees = []; gatherNodes = []; monsters = []; guards = []; villagerNpcs = []; shadowAllies = []; telegraphs = [];
      activeRaid = null; activeGateChallenge = null; pendingSystemGate = null; activeStreamedWorld = null; skyDomeGroup = null; activePetVisual = null;
      groundDrops = []; pendingSoulOrbs = []; projectiles = []; particles = []; vfxEffects = []; landmarks = []; campfires = [];
      portalMesh = null; buyerNpc = null; blacksmithNpc = null; waterMat = null;
      targetMonster = null; nearestLoot = null; nearestInteract = null;
      poolLights.flashTimer = 0;
      if (poolLights.flash) poolLights.flash.intensity = 0;
      var ll = document.getElementById('loot-labels'); if (ll) ll.textContent = '';
      var mhl = document.getElementById('monster-hp-layer'); if (mhl) mhl.textContent = '';
      var gcb = document.getElementById('gate-challenge-banner'); if (gcb) { gcb.classList.remove('visible', 'red-gate'); gcb.textContent = ''; }
    }

    function buildGrassTuftClusterGeo() {
      var positions = [
        -0.42, 0, 0,  0.42, 0, 0,  0.42, 0.68, 0,  -0.42, 0.68, 0,
        0, 0, -0.42,  0, 0, 0.42,  0, 0.68, 0.42,  0, 0.68, -0.42
      ];
      // Upward sky-facing vertex normals prevent double-sided grass blades from shading pitch-black!
      var normals = [
        0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
        0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0
      ];
      var uvs = [
        0, 0,  1, 0,  1, 1,  0, 1,
        0, 0,  1, 0,  1, 1,  0, 1
      ];
      var indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      return g;
    }

    function getRealmWaterLevel() {
      return (window.WorldEngine && window.WorldEngine.getWaterLevel) ? window.WorldEngine.getWaterLevel(state.realm) : -0.35;
    }

    function isDryMonsterPos(x, z) {
      return getTerrainHeight(x, z) >= getRealmWaterLevel() + 0.25;
    }

    function findNearestDryMonsterPos(x, z, maxR) {
      var wl = getRealmWaterLevel();
      var pois = (window.WorldEngine && window.WorldEngine.getPoiSpecs) ? window.WorldEngine.getPoiSpecs(state.realm) : [];
      function isValidDrySpawn(cx, cz) {
        if (Math.abs(cx) > WORLD_HALF - 16 || Math.abs(cz) > WORLD_HALF - 16) return false;
        if (getTerrainHeight(cx, cz) < wl + 0.45) return false;
        // Also ensure it is not perched on a bridge deck (spawn on solid earth)
        var gh = (window.WorldEngine && window.WorldEngine.getGroundHeight) ? window.WorldEngine.getGroundHeight(cx, cz, state.realm) : getTerrainHeight(cx, cz);
        if (gh < wl + 0.45) return false;
        for (var i = 0; i < pois.length; i++) {
          if (Math.hypot(cx - pois[i].x, cz - pois[i].z) < pois[i].r + 14) return false;
        }
        return true;
      }
      if (isValidDrySpawn(x, z)) return { x: x, z: z };
      var limit = maxR || 120;
      for (var r = 6; r <= limit; r += 8) {
        for (var a = 0; a < 16; a++) {
          var ang = (a / 16) * Math.PI * 2;
          var cx = x + Math.cos(ang) * r;
          var cz = z + Math.sin(ang) * r;
          if (isValidDrySpawn(cx, cz)) return { x: cx, z: cz };
        }
      }
      return { x: x, z: z };
    }

    function tryMoveMonsterTo(m, nextX, nextZ) {
      var cx = clamp(nextX, -WORLD_HALF + 6, WORLD_HALF - 6);
      var cz = clamp(nextZ, -WORLD_HALF + 6, WORLD_HALF - 6);
      var mRad = clamp(0.52 * ((m && m.def && m.def.scale) || 1), 0.45, 1.05);
      if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
        var cRes = activeStreamedWorld.resolveCollision(cx, cz, mRad);
        cx = cRes.x;
        cz = cRes.z;
      }
      if (isDryMonsterPos(cx, cz)) {
        var moved = Math.hypot(cx - m.group.position.x, cz - m.group.position.z);
        m.group.position.x = cx;
        m.group.position.z = cz;
        return moved > 0.002;
      }
      // Smooth shoreline sliding: try moving along X or Z independently if dry & collision-free
      var curX = m.group.position.x, curZ = m.group.position.z;
      if (Math.abs(cx - curX) > 1e-4 && isDryMonsterPos(cx, curZ)) {
        var rx1 = cx, rz1 = curZ;
        if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
          var r1 = activeStreamedWorld.resolveCollision(rx1, rz1, mRad);
          rx1 = r1.x; rz1 = r1.z;
        }
        if (isDryMonsterPos(rx1, rz1)) { m.group.position.x = rx1; m.group.position.z = rz1; return true; }
      }
      if (Math.abs(cz - curZ) > 1e-4 && isDryMonsterPos(curX, cz)) {
        var rx2 = curX, rz2 = cz;
        if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
          var r2 = activeStreamedWorld.resolveCollision(rx2, rz2, mRad);
          rx2 = r2.x; rz2 = r2.z;
        }
        if (isDryMonsterPos(rx2, rz2)) { m.group.position.x = rx2; m.group.position.z = rz2; return true; }
      }
      return false;
    }

    function spawnMonsterInstance(def, mx, mz, opts) {
      opts = opts || {};
      var dry = findNearestDryMonsterPos(mx, mz, 140);
      mx = dry.x; mz = dry.z;
      var my = getTerrainHeight(mx, mz);
      var hpMult = opts.hpMult || 1;
      var atkMult = opts.atkMult || 1;
      var forceFinalHostile = (def.realm === REALMS.length - 1) || (state.realm === REALMS.length - 1);
      var scaledDef = (hpMult === 1 && atkMult === 1 && !opts.scaleMult && !opts.boss && !forceFinalHostile)
        ? def
        : Object.assign({}, def, {
            maxHp: Math.round(def.maxHp * hpMult),
            atk: Math.round(def.atk * atkMult),
            boss: opts.boss || def.boss,
            temperament: (opts.provoked || forceFinalHostile) ? 'hostile' : def.temperament,
            scale: def.scale * (opts.scaleMult || 1)
          });
      var mg = buildMonsterMesh(scaledDef);
      mg.position.set(mx, my, mz);
      worldGroup.add(mg);
      var mObj = {
        def: scaledDef, group: mg, hp: scaledDef.maxHp, maxHp: scaledDef.maxHp,
        homeX: mx, homeZ: mz, wanderX: mx, wanderZ: mz, wanderTimer: 1 + Math.random() * 3,
        dead: false, provoked: !!opts.provoked, enraged: false, slowTimer: 0, stunTimer: 0,
        attackTimer: 0.8 + Math.random() * 0.6, specialTimer: 2.8 + Math.random() * 3.6,
        respawnTimer: 0, hitFlash: 0, moving: false,
        raidGateId: opts.raidGateId || null,
        pendingTelegraph: null
      };
      monsters.push(mObj);
      return mObj;
    }

    /* ==================== DEATH VAULT (LOSE 1 NON-PET ITEM ON DEFEAT & BUY BACK FROM DEATH) ==================== */
    function getDeathBuybackPrice(item) {
      if (!item) return 35;
      var sellBase = getGearSellPrice(item);
      return Math.max(25, Math.round(sellBase * 0.65));
    }

    function seizeRandomNonPetItemToDeath(reason) {
      if (!Array.isArray(state.deathVault)) state.deathVault = [];
      // Strictly exclude pets (state.unlockedPets / activePetId are untouched; filter any pet slot/kind too)
      var eligibleGear = (state.inventory || []).filter(function (it) {
        return it && it.uid && it.slot !== 'pet' && it.kind !== 'pet';
      });
      if (eligibleGear.length > 0) {
        var pickIdx = Math.floor(Math.random() * eligibleGear.length);
        var lost = eligibleGear[pickIdx];
        state.inventory = state.inventory.filter(function (x) { return x.uid !== lost.uid; });
        var wasEquipped = false;
        if (state.equipped && lost.slot && state.equipped[lost.slot] === lost.uid) {
          state.equipped[lost.slot] = null;
          wasEquipped = true;
        }
        var buyback = getDeathBuybackPrice(lost);
        var vEntry = {
          vaultId: 'dv_' + (++state.uidCounter),
          kind: 'equip',
          item: JSON.parse(JSON.stringify(lost)),
          name: lost.name + (lost.upgradeLv ? (' +' + lost.upgradeLv) : ''),
          rarity: lost.rarity || 'common',
          slot: lost.slot || 'gear',
          wasEquipped: wasEquipped,
          buybackGold: buyback,
          lostAt: Date.now(),
          reason: reason || 'Defeated'
        };
        state.deathVault.push(vEntry);
        if (wasEquipped) { recomputeBuffs(); syncEquippedRigColors(); }
        saveGame(); updateHUD();
        showToast('💀 ' + (reason || 'Defeated') + '! Death claimed your ' + vEntry.name + ' — buy it back from 💀 Death in Safe Haven for ' + buyback + 'g!', 4600);
        spawnFloatText('ITEM CLAIMED BY DEATH!', '#c084fc');
        return vEntry;
      }
      // Fallback: if gear inventory is completely empty, claim 1 random non-pet bag material/item
      var bagPool = [];
      var RS = window.RpgSystems;
      Object.keys(state.lootBag || {}).forEach(function (id) {
        if ((state.lootBag[id] || 0) > 0) {
          var meta = (RS && RS.MONSTER_LOOT) ? RS.MONSTER_LOOT.find(function (x) { return x.id === id; }) : null;
          bagPool.push({ mapKey: 'lootBag', itemId: id, name: meta ? meta.name : id, gold: meta ? (meta.gold || 30) : 30, rarity: meta ? (meta.rarity || 'uncommon') : 'uncommon' });
        }
      });
      Object.keys(state.upgradeMats || {}).forEach(function (id) {
        if ((state.upgradeMats[id] || 0) > 0) {
          var mm = (RS && RS.UPGRADE_MATS) ? RS.UPGRADE_MATS.find(function (x) { return x.id === id; }) : null;
          bagPool.push({ mapKey: 'upgradeMats', itemId: id, name: mm ? mm.name : id, gold: mm ? (mm.gold || 40) : 40, rarity: 'rare' });
        }
      });
      if (bagPool.length > 0) {
        var bPick = bagPool[Math.floor(Math.random() * bagPool.length)];
        state[bPick.mapKey][bPick.itemId] = Math.max(0, (state[bPick.mapKey][bPick.itemId] || 1) - 1);
        if (state[bPick.mapKey][bPick.itemId] <= 0) delete state[bPick.mapKey][bPick.itemId];
        var bPrice = Math.max(15, Math.round(bPick.gold * 0.75));
        var bEntry = {
          vaultId: 'dv_' + (++state.uidCounter),
          kind: 'bag',
          mapKey: bPick.mapKey,
          itemId: bPick.itemId,
          name: bPick.name,
          rarity: bPick.rarity,
          buybackGold: bPrice,
          lostAt: Date.now(),
          reason: reason || 'Defeated'
        };
        state.deathVault.push(bEntry);
        saveGame(); updateHUD();
        showToast('💀 ' + (reason || 'Defeated') + '! Death claimed 1x ' + bEntry.name + ' — buy it back from 💀 Death in Safe Haven for ' + bPrice + 'g!', 4400);
        return bEntry;
      }
      showToast('💀 ' + (reason || 'Defeated') + '! Returned to Safe Haven.', 2600);
      return null;
    }

    function buyBackItemFromDeath(vaultId) {
      if (!Array.isArray(state.deathVault)) return false;
      var idx = state.deathVault.findIndex(function (e) { return e.vaultId === vaultId; });
      if (idx === -1) return false;
      var entry = state.deathVault[idx];
      if (state.gold < entry.buybackGold) {
        showToast('Need ' + entry.buybackGold + 'g to reclaim ' + entry.name + '!', 2200);
        return false;
      }
      state.gold -= entry.buybackGold;
      if (entry.kind === 'equip' && entry.item) {
        var restored = JSON.parse(JSON.stringify(entry.item));
        if (!restored.uid) restored.uid = 'item_' + (++state.uidCounter);
        state.inventory.push(restored);
        if (restored.slot && state.equipped && !state.equipped[restored.slot]) {
          state.equipped[restored.slot] = restored.uid;
        }
        recomputeBuffs();
        syncEquippedRigColors();
      } else if (entry.kind === 'bag' && entry.mapKey && entry.itemId) {
        if (!state[entry.mapKey]) state[entry.mapKey] = {};
        state[entry.mapKey][entry.itemId] = (state[entry.mapKey][entry.itemId] || 0) + 1;
      }
      state.deathVault.splice(idx, 1);
      playTone(680, 0.16, 'triangle', 0.08);
      showToast('✨ Reclaimed ' + entry.name + ' from Death for ' + entry.buybackGold + 'g!', 2600);
      saveGame(); updateHUD();
      return true;
    }

    /* ==================== RANDOM SYSTEM GATE CHALLENGES (MANDATORY ACCEPT / DECLINE · HARD · HIGH REWARD) ==================== */
    function buildSystemGateChallenge(worldGate) {
      var lv = state.level || 1;
      var rIdx = state.realm || 0;
      var isRed = worldGate ? !!worldGate.def.red : (Math.random() < (lv >= 18 ? 0.5 : 0.35));
      var rank = worldGate
        ? worldGate.def.rank
        : (isRed ? (lv >= 35 ? 'RED S-RANK' : 'RED A-RANK') : (lv >= 30 ? 'S-RANK' : (lv >= 14 ? 'A-RANK' : 'B-RANK')));
      var titles = isRed
        ? ['Crimson Sovereign Ambush', 'Blood Eclipse Gate Breach', 'Abyssal Execution Rift', 'Sovereign Fang Gauntlet']
        : ['Dimensional Rift Surge', 'Sovereign Vanguard Gate', 'Obsidian Monarch Trial', 'Astral Rift Incursion'];
      var title = titles[Math.floor(Math.random() * titles.length)];
      var scaleLv = Math.max(lv + (isRed ? 4 : 2), REALMS[rIdx].minLv + 3);
      var rewardXp = Math.round((360 + scaleLv * 62) * (1 + rIdx * 0.55) * (isRed ? 1.55 : 1.25));
      var rewardGold = Math.round((250 + scaleLv * 38) * (1 + rIdx * 0.48) * (isRed ? 1.65 : 1.28));
      var minRarity = isRed ? (scaleLv >= 35 ? 'mythic' : 'legendary') : (scaleLv >= 22 ? 'legendary' : 'epic');
      return {
        id: 'sysgate_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        rank: rank,
        title: title,
        red: isRed,
        realm: rIdx,
        worldGate: worldGate || null,
        stage: 1,
        timeLeft: 150,
        maxTime: 150,
        wave1Count: isRed ? 4 : 3,
        rewardXp: rewardXp,
        rewardGold: rewardGold,
        rewardGearCount: isRed ? 3 : 2,
        minRarity: minRarity,
        rewardMats: isRed ? 4 : 2,
        portalMesh: null,
        centerX: worldGate ? worldGate.def.x : 0,
        centerZ: worldGate ? worldGate.def.z : 0
      };
    }

    function triggerSystemGateAlert(worldGate) {
      if (!state.running || activeGateChallenge || pendingSystemGate) return;
      if (activeModal) return;
      if (fishingMini && fishingMini.active) return;
      pendingSystemGate = buildSystemGateChallenge(worldGate);
      playTone(320, 0.14, 'sawtooth', 0.08);
      setTimeout(function () { playTone(480, 0.18, 'triangle', 0.09); }, 110);
      setTimeout(function () { playTone(640, 0.24, 'sine', 0.09); }, 230);
      openModal('system_gate');
    }

    function spawnSystemGateBossWave(ch) {
      var pool = BESTIARY.filter(function (b) { return b.realm === ch.realm; });
      if (!pool.length) pool = BESTIARY.slice(0, 20);
      var bossDef = pool.find(function (b) { return b.boss || b.isDragon; }) || pool[pool.length - 1];
      var overDef = Object.assign({}, bossDef, {
        name: (ch.red ? 'Crimson Overlord ' : 'Gate Monarch ') + bossDef.name,
        level: Math.min(MAX_HERO_LEVEL, Math.max(bossDef.level + 4, state.level + (ch.red ? 5 : 3))),
        boss: true,
        namedBoss: true,
        temperament: 'hostile'
      });
      spawnMonsterInstance(overDef, ch.centerX + 3.5, ch.centerZ + 3.5, {
        hpMult: ch.red ? 3.25 : 2.65,
        atkMult: ch.red ? 1.65 : 1.46,
        scaleMult: 1.32,
        boss: true,
        provoked: true,
        raidGateId: ch.id
      });
      // Spawn 2 fierce Rift Escorts alongside the Gate Overlord!
      for (var ek = 0; ek < 2; ek++) {
        var eDef = Object.assign({}, pool[(ek * 5 + 3) % pool.length], {
          name: 'Rift Guard ' + pool[(ek * 5 + 3) % pool.length].name,
          level: Math.min(MAX_HERO_LEVEL, Math.max(state.level + 2, pool[(ek * 5 + 3) % pool.length].level + 2)),
          temperament: 'hostile'
        });
        var eAng = ek * Math.PI + 0.7;
        spawnMonsterInstance(eDef, ch.centerX + Math.cos(eAng) * 7.5, ch.centerZ + Math.sin(eAng) * 7.5, {
          hpMult: ch.red ? 1.85 : 1.55,
          atkMult: ch.red ? 1.42 : 1.28,
          provoked: true,
          raidGateId: ch.id
        });
      }
      spawnPainterlyBurst(ch.centerX, getTerrainHeight(ch.centerX, ch.centerZ) + 2.2, ch.centerZ, ch.red ? '#ef4444' : '#38bdf8', 24, 3.4);
      playTone(125, 0.38, 'sawtooth', 0.09);
      showToast('⚔️ WAVE 2/2 — ' + overDef.name + ' & Escorts emerged from the Gate!', 3400);
      spawnFloatText('GATE OVERLORD!', ch.red ? '#ef4444' : '#38bdf8');
    }

    function acceptSystemGateChallenge() {
      if (!pendingSystemGate) return;
      var ch = pendingSystemGate;
      pendingSystemGate = null;
      closeModal(true);

      // Place Gate ~11m in front of the Hero on dry terrain (or use existing World Gate coords)
      if (!ch.worldGate && playerPos) {
        var fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
        ch.centerX = clamp(playerPos.x + fwdX * 11, -WORLD_HALF + 28, WORLD_HALF - 28);
        ch.centerZ = clamp(playerPos.z + fwdZ * 11, -WORLD_HALF + 28, WORLD_HALF - 28);
        // If standing inside Safe Haven plaza, push Gate just outside village safe radius so foes attack immediately!
        if (state.realm === 0 && Math.hypot(ch.centerX, ch.centerZ) < VILLAGE_SAFE_R + 4) {
          var outAng = Math.atan2(ch.centerZ || 1, ch.centerX || 0.2);
          ch.centerX = Math.cos(outAng) * (VILLAGE_SAFE_R + 8);
          ch.centerZ = Math.sin(outAng) * (VILLAGE_SAFE_R + 8);
          playerPos.x = Math.cos(outAng) * (VILLAGE_SAFE_R + 1.5);
          playerPos.z = Math.sin(outAng) * (VILLAGE_SAFE_R + 1.5);
          playerPos.y = getTerrainHeight(playerPos.x, playerPos.z) + 1.75;
        }
        // Build temporary glowing Dimensional Rift visual
        var gMesh = new THREE.Group();
        var col = ch.red ? '#ef4444' : '#38bdf8';
        var ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.4, 0.26, 10, 28),
          new THREE.MeshBasicMaterial({ color: col })
        );
        ring.position.y = 2.7;
        var disc = new THREE.Mesh(
          new THREE.CircleGeometry(2.2, 24),
          new THREE.MeshBasicMaterial({ color: ch.red ? '#991b1b' : '#1d4ed8', transparent: true, opacity: 0.72, side: THREE.DoubleSide })
        );
        disc.position.y = 2.7;
        gMesh.add(ring, disc);
        gMesh.position.set(ch.centerX, getTerrainHeight(ch.centerX, ch.centerZ), ch.centerZ);
        gMesh.lookAt(playerPos.x, gMesh.position.y, playerPos.z);
        if (worldGroup) worldGroup.add(gMesh);
        ch.portalMesh = gMesh;
      }

      activeGateChallenge = ch;
      var pool = BESTIARY.filter(function (b) { return b.realm === ch.realm; });
      if (!pool.length) pool = BESTIARY.slice(0, 20);
      for (var k = 0; k < ch.wave1Count; k++) {
        var ang = (k / ch.wave1Count) * Math.PI * 2;
        var baseDef = pool[(k * 4 + 2) % pool.length];
        var eliteDef = Object.assign({}, baseDef, {
          name: (ch.red ? 'Crimson ' : 'Rift ') + baseDef.name,
          level: Math.min(MAX_HERO_LEVEL, Math.max(state.level + (ch.red ? 3 : 1), baseDef.level + 2)),
          temperament: 'hostile'
        });
        spawnMonsterInstance(eliteDef, ch.centerX + Math.cos(ang) * 7.2, ch.centerZ + Math.sin(ang) * 7.2, {
          hpMult: ch.red ? 2.15 : 1.75,
          atkMult: ch.red ? 1.48 : 1.32,
          scaleMult: 1.12,
          provoked: true,
          raidGateId: ch.id
        });
      }
      spawnPainterlyBurst(ch.centerX, getTerrainHeight(ch.centerX, ch.centerZ) + 2.2, ch.centerZ, ch.red ? '#ef4444' : '#38bdf8', 22, 3.0);
      playTone(210, 0.28, 'sawtooth', 0.08);
      showToast('🌀 SYSTEM CHALLENGE ACCEPTED [' + ch.rank + '] — Defeat Wave 1/2!', 3200);
      spawnFloatText('GATE BREACHED!', ch.red ? '#ef4444' : '#38bdf8');
      updateHUD();
    }

    function declineSystemGateChallenge() {
      pendingSystemGate = null;
      nextSystemGateAt = animTime + 480 + Math.random() * 240;
      closeModal(true);
      showToast('System Gate Challenge declined. Another Rift will stir later.', 2200);
    }

    function cleanupSystemGateEntities(ch) {
      if (!ch) return;
      if (ch.portalMesh && worldGroup) {
        worldGroup.remove(ch.portalMesh);
        ch.portalMesh = null;
      }
      for (var mi = monsters.length - 1; mi >= 0; mi--) {
        if (monsters[mi].raidGateId === ch.id) {
          if (monsters[mi].hpBarEl && monsters[mi].hpBarEl.parentNode) {
            monsters[mi].hpBarEl.parentNode.removeChild(monsters[mi].hpBarEl);
          }
          monsters[mi].hpBarEl = null;
          if (targetMonster === monsters[mi]) targetMonster = null;
          if (monsters[mi].group && worldGroup) worldGroup.remove(monsters[mi].group);
          monsters.splice(mi, 1);
        }
      }
      for (var pi = projectiles.length - 1; pi >= 0; pi--) {
        if (projectiles[pi] && projectiles[pi].attacker && projectiles[pi].attacker.raidGateId === ch.id) {
          if (projectiles[pi].mesh && worldGroup) worldGroup.remove(projectiles[pi].mesh);
          projectiles.splice(pi, 1);
        }
      }
      for (var tgi = telegraphs.length - 1; tgi >= 0; tgi--) {
        if (telegraphs[tgi] && telegraphs[tgi].raidGateId === ch.id) {
          if (telegraphs[tgi].mesh && worldGroup) worldGroup.remove(telegraphs[tgi].mesh);
          telegraphs.splice(tgi, 1);
        }
      }
      var gcb = document.getElementById('gate-challenge-banner');
      if (gcb) { gcb.classList.remove('visible', 'red-gate'); gcb.textContent = ''; }
    }

    function completeSystemGateChallenge() {
      var ch = activeGateChallenge;
      if (!ch) return;
      if (ch.worldGate) {
        ch.worldGate.cleared = true;
        if (ch.worldGate.group && ch.worldGate.group.userData.vortex) {
          ch.worldGate.group.userData.vortex.visible = false;
        }
      }
      cleanupSystemGateEntities(ch);
      activeGateChallenge = null;
      nextSystemGateAt = animTime + 480 + Math.random() * 240;

      // High-Reward Payout!
      state.xp += ch.rewardXp;
      state.gold += ch.rewardGold;
      state.shadowCharges = Math.min(8, (state.shadowCharges || 0) + 2);
      state.upgradeMats.mat_shard = (state.upgradeMats.mat_shard || 0) + ch.rewardMats;
      state.upgradeMats.mat_core = (state.upgradeMats.mat_core || 0) + Math.max(1, Math.floor(ch.rewardMats * 0.75));
      var bSoulId = state.realm >= 6 ? 'soul_elder' : (state.realm >= 3 ? 'soul_dragon' : 'soul_knight');
      state.soulRemains[bSoulId] = (state.soulRemains[bSoulId] || 0) + (ch.red ? 2 : 1);

      // Guaranteed High-Rarity Equipment Drops physically at player's feet!
      var lootScaleDef = { level: Math.min(MAX_HERO_LEVEL, state.level + (ch.red ? 5 : 3)), boss: true };
      var rarPool = ch.red ? ['legendary', 'mythic', 'epic'] : ['epic', 'legendary'];
      for (var gi = 0; gi < ch.rewardGearCount; gi++) {
        var fRar = gi === 0 ? ch.minRarity : rarPool[gi % rarPool.length];
        var dropIt = rollLootDrop(lootScaleDef, { forceGear: true, forceRarity: fRar });
        if (dropIt && playerPos) {
          spawnGroundLoot(dropIt, playerPos.x + (gi - 0.5) * 1.3, playerPos.z + 1.4);
        }
      }
      if (Math.random() < 0.55) {
        var RS = window.RpgSystems;
        var clTier = clamp(Math.floor(state.level / 20) + (ch.red ? 2 : 1), 1, 5);
        var clDef = (RS && RS.CLUE_TIERS) ? (RS.CLUE_TIERS[clTier - 1] || RS.CLUE_TIERS[0]) : null;
        if (clDef) {
          state.clueScrolls[clDef.id] = (state.clueScrolls[clDef.id] || 0) + 1;
        }
      }

      if (playerPos) spawnPainterlyBurst(playerPos.x, playerPos.y, playerPos.z, '#fde047', 26, 3.6);
      playTone(580, 0.16, 'triangle', 0.09);
      setTimeout(function () { playTone(880, 0.28, 'sine', 0.09); }, 140);
      showToast('🏆 SYSTEM GATE CLEARED [' + ch.rank + ']! +' + ch.rewardXp + ' XP, +' + ch.rewardGold + 'g, +' + ch.rewardGearCount + ' High-Tier Gear Drops & Upgrade Cores!', 4800);
      spawnFloatText('SYSTEM CHALLENGE CLEARED!', '#fde047');
      advanceQuest('gate', 1, state.realm);
      checkLevelUp();
      saveGame();
      updateHUD();
    }

    function failSystemGateChallenge(reason) {
      var ch = activeGateChallenge;
      if (!ch) return;
      cleanupSystemGateEntities(ch);
      activeGateChallenge = null;
      nextSystemGateAt = animTime + 480 + Math.random() * 240;

      state.hp = state.maxHp; state.mp = state.maxMp; state.prayer = state.maxPrayer;
      if (playerPos) {
        playerPos.x = 0; playerPos.z = 7.5;
        playerPos.y = getTerrainHeight(0, 7.5) + 1.75;
      }
      seizeRandomNonPetItemToDeath(reason || ('Failed ' + ch.rank + ' Gate Challenge'));
      saveGame();
      updateHUD();
    }

    function stepSystemGateChallenge(dt) {
      if (!state.running) return;
      var gcb = document.getElementById('gate-challenge-banner');
      if (activeGateChallenge) {
        activeGateChallenge.timeLeft -= dt;
        if (activeGateChallenge.portalMesh) {
          activeGateChallenge.portalMesh.children[0].rotation.z += dt * 2.2;
        }
        var aliveCnt = 0;
        for (var i = 0; i < monsters.length; i++) {
          if (!monsters[i].dead && monsters[i].raidGateId === activeGateChallenge.id) aliveCnt++;
        }
        if (gcb) {
          var remS = Math.max(0, Math.ceil(activeGateChallenge.timeLeft));
          var mm = Math.floor(remS / 60), ss = remS % 60;
          gcb.textContent = '🌀 [' + activeGateChallenge.rank + '] Wave ' + activeGateChallenge.stage + '/2 · ' + aliveCnt + ' Foes · ⏱️ ' + mm + ':' + (ss < 10 ? '0' : '') + ss;
          gcb.classList.add('visible');
          gcb.classList.toggle('red-gate', !!activeGateChallenge.red);
        }
        if (activeGateChallenge.timeLeft <= 0) {
          failSystemGateChallenge('Gate Challenge Timer Expired');
        }
        return;
      }
      if (gcb && gcb.classList.contains('visible')) {
        gcb.classList.remove('visible', 'red-gate');
        gcb.textContent = '';
      }
      // Rare Periodic System Gate Event while exploring (every ~8-12 minutes)
      if (!pendingSystemGate && !activeModal && !(fishingMini && fishingMini.active) && animTime >= nextSystemGateAt) {
        nextSystemGateAt = animTime + 480 + Math.random() * 240;
        triggerSystemGateAlert(null);
      }
    }

    function spawnRaidBossForGate(gate) {
      var pool = BESTIARY.filter(function (b) { return b.realm === state.realm; });
      if (!pool.length) pool = BESTIARY.slice(0, 20);
      var bossDef = pool.find(function (b) { return b.boss; }) || pool[pool.length - 1];
      var gx = gate.def.x + 5, gz = gate.def.z + 4;
      spawnMonsterInstance(bossDef, gx, gz, {
        hpMult: 1.9, atkMult: 1.35, scaleMult: 1.24, boss: true, provoked: true, raidGateId: gate.def.id
      });
      showToast('RAID BOSS EMERGED: ' + bossDef.name + '!', 3200);
      playTone(130, 0.35, 'sawtooth', 0.08);
    }

    function triggerRaidGate(gate) {
      if (!gate || gate.cleared) return;
      if (activeGateChallenge || activeRaid) {
        showToast('Finish your active Gate Challenge first!', 2200);
        return;
      }
      triggerSystemGateAlert(gate);
    }

    function spawnGuardUnit(waypoints, startIdx) {
      if (!window.OrganicModels || !window.OrganicModels.buildAnimatedGuardOrNpc) return;
      var wp0 = waypoints[startIdx || 0];
      var ref = window.OrganicModels.buildAnimatedGuardOrNpc('assets/cc0/village/knight_guard.glb', 1.92, 0);
      var gy = getTerrainHeight(wp0[0], wp0[1]);
      ref.group.position.set(wp0[0], gy, wp0[1]);
      worldGroup.add(ref.group);
      guards.push({
        ref: ref,
        waypoints: waypoints,
        wpIdx: ((startIdx || 0) + 1) % waypoints.length,
        waitTimer: 0.4 + Math.random() * 0.8,
        attackCd: 0,
        moving: false
      });
    }

    function spawnVillagerNpc(cfg) {
      if (!window.OrganicModels) return;
      var wp0 = cfg.waypoints[0];
      var ref;
      if (cfg.customMesh === 'death' && window.OrganicModels.buildDeathReaperNpc) {
        ref = window.OrganicModels.buildDeathReaperNpc();
      } else if (window.OrganicModels.buildAnimatedGuardOrNpc) {
        ref = window.OrganicModels.buildAnimatedGuardOrNpc(cfg.glb || 'assets/cc0/village/merchant_npc.glb', cfg.height || 1.84, 0);
      } else {
        return;
      }
      var gy = getTerrainHeight(wp0[0], wp0[1]);
      ref.group.position.set(wp0[0], gy, wp0[1]);
      worldGroup.add(ref.group);
      villagerNpcs.push({
        id: cfg.id,
        name: cfg.name,
        title: cfg.title,
        role: cfg.role,
        greeting: cfg.greeting,
        tip: cfg.tip,
        ref: ref,
        waypoints: cfg.waypoints,
        wpIdx: 1 % cfg.waypoints.length,
        waitTimer: 0.6 + Math.random() * 1.4,
        moving: false
      });
    }

    function loadRealm(realmIdx, spawnAtPortal) {
      clearWorld();
      state.realm = clamp(realmIdx, 0, REALMS.length - 1);
      var realm = REALMS[state.realm];
      var PA = window.PainterlyArt;
      var OM = window.OrganicModels;

      worldGroup = new THREE.Group();
      scene.add(worldGroup);

      scene.background = new THREE.Color(realm.sky);
      scene.fog = new THREE.FogExp2(realm.fog, 0.0024);
      if (hemiLight) hemiLight.color.set(realm.sky);

      // Painterly Sky Dome & Horizon Sun/Moon Glow
      if (PA && PA.buildSkyDome) {
        skyDomeGroup = PA.buildSkyDome(realm);
        worldGroup.add(skyDomeGroup);
      }

      // Procedural PBR Environment Map + Poly Haven Equirectangular Sky/Meadow Bounce
      if (renderer && THREE.PMREMGenerator) {
        try {
          var pmrem = new THREE.PMREMGenerator(renderer);
          var envScene = new THREE.Scene();
          envScene.background = new THREE.Color(realm.fog);
          var envHemi = new THREE.HemisphereLight(realm.sky, realm.groundAlt || realm.ground, 1.4);
          envScene.add(envHemi);
          var envRT = pmrem.fromScene(envScene, 0.04);
          scene.environment = envRT.texture;
          pmrem.dispose();

          if (THREE.ImageLoader && THREE.EquirectangularReflectionMapping) {
            var activeWG = worldGroup;
            var envSkyMap = {
              0: 'assets/ph/sky4k/day.webp?v=20',
              1: 'assets/ph/sky4k/forest.webp?v=20',
              2: 'assets/ph/sky4k/desert.webp?v=20',
              3: 'assets/ph/sky4k/dawn.webp?v=20',
              4: 'assets/ph/sky4k/volcano.webp?v=20',
              5: 'assets/ph/sky4k/overcast.webp?v=20',
              6: 'assets/ph/sky4k/night.webp?v=20',
              7: 'assets/ph/sky4k/storm.webp?v=20',
              8: 'assets/ph/sky4k/sunset.webp?v=20',
              9: 'assets/ph/sky4k/night.webp?v=20'
            };
            var il = new THREE.ImageLoader();
            var rawEnvUrl = envSkyMap[realm.id] || 'assets/ph/sky4k/day.webp?v=23';
            var envUrl = (window.PainterlyArt && window.PainterlyArt.resolveQualityUrl)
              ? window.PainterlyArt.resolveQualityUrl(rawEnvUrl)
              : rawEnvUrl;
            il.load(envUrl, function (img) {
              if (!scene || !renderer || activeWG.parent !== scene) return;
              try {
                var eqTex = new THREE.Texture(img);
                eqTex.mapping = THREE.EquirectangularReflectionMapping;
                if (THREE.sRGBEncoding) eqTex.encoding = THREE.sRGBEncoding;
                eqTex.needsUpdate = true;
                var pm = new THREE.PMREMGenerator(renderer);
                pm.compileEquirectangularShader();
                var rt = pm.fromEquirectangular(eqTex);
                scene.environment = rt.texture;
                pm.dispose();
              } catch (_) {}
            });
          }
        } catch (_) {}
      }

      // Build Large Chunk-Streamed Open World (Rivers, Bridges, Castle Cities, Stalls, Shrines, Ores, Volcanos)
      if (window.WorldEngine && window.WorldEngine.createStreamedWorld) {
        activeStreamedWorld = window.WorldEngine.createStreamedWorld(worldGroup, realm, {
          grassUniforms: grassUniforms,
          landmarks: landmarks,
          buildTuftGeo: buildGrassTuftClusterGeo
        });
        trees = activeStreamedWorld.activeChunkTrees;
      } else {
        var geo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, 96, 96);
        geo.rotateX(-Math.PI / 2);
        var pos = geo.attributes.position;
        for (var i = 0; i < pos.count; i++) pos.setY(i, getTerrainHeight(pos.getX(i), pos.getZ(i)));
        geo.computeVertexNormals();
        var tTex = PA ? PA.makeTerrainTextures(realm) : {};
        var groundMat = OM ? OM.makePainterlyMat({ color: 0xffffff, map: tTex.map || null, roughness: 0.94 }) : new THREE.MeshToonMaterial({ color: realm.ground, gradientMap: toonGrad });
        groundMesh = new THREE.Mesh(geo, groundMat);
        groundMesh.receiveShadow = true;
        worldGroup.add(groundMesh);
      }

      var millX = -34, millZ = 24;
      var wtX = state.realm === 0 ? 38 : Math.cos(state.realm * 1.4) * 44;
      var wtZ = state.realm === 0 ? -38 : Math.sin(state.realm * 1.4) * 44;
      var lanternPosts = [];

      // Safe Village Plaza in Realm 0
      if (state.realm === 0) {
        var pTex = PA ? PA.makePlazaTexture() : {};
        var plaza = new THREE.Mesh(
          new THREE.CircleGeometry(15.8, 36),
          OM
            ? OM.makePainterlyMat({
                color: 0xffffff,
                map: pTex.map || null,
                normalMap: pTex.normalMap || null,
                normalScale: new THREE.Vector2(1.1, 1.1),
                roughnessMap: pTex.roughnessMap || null,
                roughness: pTex.roughnessMap ? 1.0 : 0.9,
                transparent: true
              })
            : new THREE.MeshToonMaterial({ color: 0xc2b59b, gradientMap: toonGrad })
        );
        plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.035;
        plaza.receiveShadow = true;
        worldGroup.add(plaza);

        // Sunlit Haven Village Medieval Town: 4 Walk-In Enterable Labeled Shops + Cottages + Chapel!
        var placeHavenBldg = function (mesh, bx, bz, hx, hz) {
          if (!mesh) return;
          mesh.position.y = getTerrainHeight(bx, bz);
          worldGroup.add(mesh);
          if (activeStreamedWorld && activeStreamedWorld.addStaticCollider) {
            activeStreamedWorld.addStaticCollider({ type: 'box', minX: bx - hx, maxX: bx + hx, minZ: bz - hz, maxZ: bz + hz });
          }
        };
        var placeHavenEnterableShop = function (sCfg) {
          if (!OM || !OM.buildEnterableShopBuilding) return;
          var sy = getTerrainHeight(sCfg.x, sCfg.z);
          var built = OM.buildEnterableShopBuilding(Object.assign({}, sCfg, { y: sy }));
          worldGroup.add(built.group);
          if (activeStreamedWorld && activeStreamedWorld.addStaticCollider && built.colliders) {
            for (var ci = 0; ci < built.colliders.length; ci++) {
              activeStreamedWorld.addStaticCollider({ type: 'circle', x: built.colliders[ci].x, z: built.colliders[ci].z, r: built.colliders[ci].r });
            }
          }
          if (OM.buildAnimatedGuardOrNpc && built.interiorNpcPos) {
            var glbUrl = sCfg.shopType === 'blacksmith' ? 'assets/cc0/village/blacksmith_npc.glb' : 'assets/cc0/village/merchant_npc.glb';
            var keeper = OM.buildAnimatedGuardOrNpc(glbUrl, 1.84, built.interiorNpcPos.facingYaw);
            keeper.group.position.set(built.interiorNpcPos.x, sy + 0.08, built.interiorNpcPos.z);
            worldGroup.add(keeper.group);
            villagerNpcs.push({
              id: sCfg.id + '_keeper', name: sCfg.keeperName || 'Shopkeeper', title: sCfg.signTitle, role: sCfg.stallKind || 'peddler',
              greeting: sCfg.greeting || ('Welcome inside ' + sCfg.signTitle + '! Browse our wares or sell your loot.'),
              tip: sCfg.tip || 'Dedicated Pickaxes, Axes, and Fishing Poles boost gathering yields without changing combat stats.',
              ref: keeper, waypoints: [[built.interiorNpcPos.x, built.interiorNpcPos.z]], wpIdx: 0, waitTimer: 99, moving: false
            });
          }
          if (activeStreamedWorld && activeStreamedWorld.activeStations && built.interactPos) {
            activeStreamedWorld.activeStations.push({
              id: sCfg.id, kind: 'stall', stallKind: sCfg.stallKind || 'peddler',
              name: sCfg.signTitle,
              x: built.interactPos.x, y: sy, z: built.interactPos.z,
              group: built.group, chunkKey: 'haven_static'
            });
          }
        };
        // 5 Labeled Walk-In Shops facing the Cobblestone Village Plaza & Town Streets
        placeHavenEnterableShop({ id: 'haven_shop_armory', shopType: 'armory', stallKind: 'weapons', signTitle: 'HAVEN ARMORY & TOOLS', signSub: 'Blades · Pickaxes · Axes', keeperName: 'Master Torin', x: 18.8, z: -4.2, rotY: -Math.PI * 0.52, accent: '#dc2626' });
        placeHavenEnterableShop({ id: 'haven_shop_inn', shopType: 'tavern', stallKind: 'angler', signTitle: 'GOLDEN FLAGON INN', signSub: 'Fishing Poles · Bait · Meals', keeperName: 'Innkeeper Bram', x: -18.8, z: -13.5, rotY: 0.52, accent: '#d97706' });
        placeHavenEnterableShop({ id: 'haven_shop_apoth', shopType: 'apothecary', stallKind: 'herbalist', signTitle: 'APOTHECARY & HERBS', signSub: 'Seeds · Potions · Incense', keeperName: 'Herbalist Mira', x: -19.5, z: 10.5, rotY: 1.25, accent: '#15803d' });
        placeHavenEnterableShop({ id: 'haven_shop_gen', shopType: 'general', stallKind: 'peddler', signTitle: 'HAVEN GENERAL STORE', signSub: 'Bars · Runes · Supplies', keeperName: 'Trader Elowen', x: 18.5, z: 10.8, rotY: -1.32, accent: '#eab308' });
        placeHavenEnterableShop({ id: 'haven_shop_smith', shopType: 'blacksmith', stallKind: 'weapons', signTitle: 'ANVIL & FORGE SHOP', signSub: 'Ore · Bars · Tools', keeperName: 'Smithy Orin', x: 26.5, z: -14.5, rotY: -0.78, accent: '#ea580c' });

        // Bustling Medieval Townhouses, Cottages, Stone Chapel, Town Hall, Barracks & Gate Watchtowers (17 Buildings Total!)
        [
          [-10.5, -14.2, 0.35], [10.8, -14.8, -0.35],
          [-26.5, -4.5, 1.48],  [-27.5, 4.5, 1.62],
          [-27.5, 19.5, 0.92],  [26.8, 3.8, -1.52],
          [26.5, 19.2, -1.05],  [-11.5, -24.5, 0.15],
          [11.5, -24.5, -0.15]
        ].forEach(function (c) {
          if (OM && OM.buildOrganicCottage) placeHavenBldg(OM.buildOrganicCottage(c[0], c[1], c[2]), c[0], c[1], 3.1, 2.7);
        });
        if (OM && OM.buildTownGuildHouse) {
          placeHavenBldg(OM.buildTownGuildHouse(18.5, -23.5, -0.45, 'chapel', '#2563eb'), 18.5, -23.5, 3.6, 4.5);
          placeHavenBldg(OM.buildTownGuildHouse(-22.5, -24.0, 0.45, 'barracks', '#991b1b'), -22.5, -24.0, 3.8, 3.0);
        }
        if (OM && OM.buildMedievalTavern) {
          placeHavenBldg(OM.buildMedievalTavern(0.0, -25.5, 0.0, '#eab308'), 0.0, -25.5, 4.6, 3.5);
        }
        if (OM && OM.buildStoneWatchtower) {
          [[-11.5, 22.5, 0.2], [12.5, 22.5, -0.2]].forEach(function (wt) {
            var tw = OM.buildStoneWatchtower(wt[0], wt[1], wt[2]);
            tw.position.y = getTerrainHeight(wt[0], wt[1]) - 0.15;
            worldGroup.add(tw);
            if (activeStreamedWorld && activeStreamedWorld.addStaticCollider) {
              activeStreamedWorld.addStaticCollider({ type: 'circle', x: wt[0], z: wt[1], r: 2.6 });
            }
          });
        }

        // Warm glowing village lantern posts along plaza & town lanes
        if (OM && OM.buildLanternPost) {
          [[-4.8, -8.5], [4.8, -8.5], [-7.5, 4.5], [7.5, 4.5], [-13.5, -2.5], [13.5, -2.5], [-13.5, 13.5], [13.5, 13.5], [-7.5, 20.5], [8.5, 20.5]].forEach(function (lp) {
            var lpost = OM.buildLanternPost(lp[0], lp[1]);
            lpost.position.y = getTerrainHeight(lp[0], lp[1]);
            worldGroup.add(lpost);
            lanternPosts.push(lpost);
          });
        }

        // Animated Merchant & Blacksmith NPCs (grounded cleanly on exact terrain)
        if (OM && OM.buildTimberBuyerNpc) {
          buyerNpc = OM.buildTimberBuyerNpc();
          buyerNpc.position.y = getTerrainHeight(buyerNpc.position.x, buyerNpc.position.z);
          worldGroup.add(buyerNpc);
        }
        if (OM && OM.buildAnimatedGuardOrNpc) {
          blacksmithNpc = OM.buildAnimatedGuardOrNpc('assets/cc0/village/blacksmith_npc.glb', 1.88, -1.1);
          blacksmithNpc.group.position.set(11.6, getTerrainHeight(11.6, -1.6), -1.6);
          worldGroup.add(blacksmithNpc.group);
        }

        // Patrolling Animated Visored Knight Guards in Sunlit Haven & Bridges
        spawnGuardUnit([[-5.5, 4.0], [-5.5, -5.5], [5.5, -5.5], [5.5, 4.0]], 0);
        spawnGuardUnit([[3.8, 12], [2.2, 26], [3.5, 38], [2.2, 26]], 1);
        spawnGuardUnit([[-14, 10], [-23, 17], [-31, 23], [-23, 17]], 0);
        spawnGuardUnit([[-255, 174], [-265, 174], [-265, 186], [-255, 186]], 0);

        // Countryside Windmill on the western hillside & Split-rail Fences
        if (OM && OM.buildWindmill) {
          var mill = OM.buildWindmill(millX, millZ, 0.72);
          mill.position.y = getTerrainHeight(millX, millZ) - 0.15;
          worldGroup.add(mill);
          landmarks.push({ mesh: mill, kind: 'windmill' });
          if (activeStreamedWorld && activeStreamedWorld.addStaticCollider) {
            activeStreamedWorld.addStaticCollider({ type: 'circle', x: millX, z: millZ, r: 2.4 });
          }
        }
        if (OM && OM.buildWoodenFence) {
          worldGroup.add(OM.buildWoodenFence([[-4.5, 16], [-2.5, 23], [0, 30], [3, 37]], getTerrainHeight));
          worldGroup.add(OM.buildWoodenFence([[5.5, 16], [8.5, 23], [12.5, 30]], getTerrainHeight));
          worldGroup.add(OM.buildWoodenFence([[-16, 12], [-22, 17], [-28, 21]], getTerrainHeight));
        }

        // Shoreline rocks around the Sunlit Haven pond
        if (OM && OM.buildOrganicBoulder) {
          for (var sb = 0; sb < 5; sb++) {
            var sba = sb * 1.25 + 0.4;
            var sbx = 24 + Math.cos(sba) * 9.5, sbz = 26 + Math.sin(sba) * 9.5;
            var rScale = 0.85 + (sb % 3) * 0.25;
            var shoreRock = OM.buildOrganicBoulder(realm.groundAlt, rScale, sb + 12.1);
            shoreRock.position.set(sbx, getTerrainHeight(sbx, sbz) + 0.1, sbz);
            shoreRock.rotation.y = sba;
            worldGroup.add(shoreRock);
            if (activeStreamedWorld && activeStreamedWorld.addStaticCollider) {
              activeStreamedWorld.addStaticCollider({ type: 'circle', x: sbx, z: sbz, r: rScale * 0.85 });
            }
          }
        }

        // Walking Friendly Dialogue NPCs across Sunlit Haven & Eastwatch Citadel
        spawnVillagerNpc({
          id: 'npc_peddler_haven', name: 'Lyra the Peddler', title: 'Wandering Rare Wares', role: 'peddler',
          glb: 'assets/cc0/village/merchant_npc.glb',
          greeting: 'Fresh crates just arrived through the Eastwatch gate! Fancy some rare gear, bait, or monster shards?',
          tip: 'My stock rotates each journey — check back often for uncommon Axes, Pickaxes, and Herbs!',
          waypoints: [[-8.2, 6.4], [-2.5, 9.8], [5.8, 8.2], [-2.5, 5.2]]
        });
        spawnVillagerNpc({
          id: 'npc_angler_haven', name: 'Bram Longline', title: 'Master River Angler', role: 'angler',
          glb: 'assets/cc0/village/merchant_npc.glb',
          greeting: 'Calm waters hide big hunger, adventurer! Pick a net or fly rod before walking the eastern creek.',
          tip: 'You can fish with Nets (Lv1), Fly Rods (Lv10), Cages (Lv20), Harpoons (Lv35), or Astral Lines (Lv55)! Over 120 species swim our realms.',
          waypoints: [[11.0, 2.5], [16.5, 11.5], [19.5, 18.0], [13.5, 10.5]]
        });
        spawnVillagerNpc({
          id: 'npc_herbalist_haven', name: 'Elowen Meadowkeep', title: 'Botanist & Alchemist', role: 'herbalist',
          glb: 'assets/cc0/village/merchant_npc.glb',
          greeting: 'Tend the courtyard soil beds with seeds won from beasts, and brew tonics that turn brutal raids around!',
          tip: 'After planting a seed, watch the bed sprout through four stages — mature herbs glow bright gold.',
          waypoints: [[-13.5, -3.5], [-13.5, 3.8], [-10.0, 6.5], [-12.0, -0.5]]
        });
        spawnVillagerNpc({
          id: 'npc_cleric_citadel', name: 'Sister Seraphina', title: 'Warden of Prayers', role: 'cleric',
          glb: 'assets/cc0/village/merchant_npc.glb',
          greeting: 'Never walk blind into a Wyrm volley! Raise Veil of Wards against bolts, or Aegis of Steel against claws.',
          tip: 'Pray at any glowing Prayer Shrine to restore Prayer Spirit and mend wounds instantly.',
          waypoints: [[191, -210], [199, -210], [199, -203], [191, -203]]
        });
        spawnVillagerNpc({
          id: 'npc_smith_citadel', name: 'Kaelen Ironbrand', title: 'Citadel Armorer', role: 'smith',
          glb: 'assets/cc0/village/blacksmith_npc.glb',
          greeting: 'Good steel wins campaigns. Bring Monster Fangs, Tempered Shards, and Runic Cores to temper weapons to +10!',
          tip: 'Axes and Pickaxes scale in tier too — Copper ore yields to Iron, while Mithril & Astral veins demand stronger picks.',
          waypoints: [[202, -219], [202, -211], [195, -211], [198, -217]]
        });
      } else {
        // Frontier Patrol Guards & Travelling Peddler in Realms 1-9
        spawnGuardUnit([[-6, 6], [6, 6], [6, -5], [-6, -5]], 0);
        spawnGuardUnit([[234, -220], [246, -220], [246, -208], [234, -208]], 1);
        spawnVillagerNpc({
          id: 'npc_peddler_r' + state.realm, name: 'Varek the Far-Trader', title: 'Realm Merchant', role: 'peddler',
          glb: 'assets/cc0/village/merchant_npc.glb',
          greeting: 'Not many souls roam out to ' + realm.name + '! Need rare seeds, tools, or extra potions?',
          tip: 'Higher realms spawn tougher monsters dropping Runic Cores, Wyrmbone Plates, and Astral Essence.',
          waypoints: [[-4.5, 4.5], [4.5, 4.5], [4.5, -2.5], [-4.5, -2.5]]
        });
        spawnVillagerNpc({
          id: 'npc_ranger_r' + state.realm, name: 'Korrath Scout', title: 'Frontier Pathfinder', role: 'crier',
          glb: 'assets/cc0/village/knight_guard.glb',
          greeting: 'Watch the skies around here — keep a Prayer raised and check Bestiary weaknesses before charging a boss.',
          tip: 'Try unlocking Sovereign Pact down the center Arise tree to command 3 beast summons together!',
          waypoints: [[-8.0, -2.0], [-2.0, -7.0], [5.5, -3.5], [-3.0, 2.0]]
        });
      }

      // Death — Soul & Lost-Item Reclaimer standing by Safe Haven plaza in every realm
      spawnVillagerNpc({
        id: 'npc_death_reclaimer',
        name: 'Death',
        title: 'Reaper of Lost Gear',
        role: 'death',
        customMesh: 'death',
        greeting: 'What falls in battle comes to my ledger. Bring coin, mortal, and you may buy back any item I claimed — pets stay spared.',
        tip: 'Whenever you fall in combat or fail a System Gate Challenge, I hold 1 random non-pet item until you reclaim it here.',
        waypoints: [[-5.4, 2.6], [-5.4, 2.6]]
      });

      // Castle City courtyard guards
      var pois = (window.WorldEngine && window.WorldEngine.getPoiSpecs) ? window.WorldEngine.getPoiSpecs(state.realm) : [];
      pois.forEach(function (poi) {
        if (poi.kind === 'castle_city') {
          spawnGuardUnit([[poi.x - 4, poi.z + 17], [poi.x + 4, poi.z + 17], [poi.x + 4, poi.z + 25], [poi.x - 4, poi.z + 25]], 0);
        }
      });

      // Winding Dirt Roads / Trails around starting plaza
      if (OM && OM.buildDirtRoadRibbon && PA && PA.makeDirtRoadTextures) {
        var roadTex = PA.makeDirtRoadTextures(realm);
        if (state.realm === 0) {
          worldGroup.add(OM.buildDirtRoadRibbon([[0, 12], [2.5, 25], [10, 41], [24, 58], [44, 76]], 3.8, getTerrainHeight, roadTex));
          worldGroup.add(OM.buildDirtRoadRibbon([[-10, 7], [-21, 15], [-33, 24]], 3.0, getTerrainHeight, roadTex));
          worldGroup.add(OM.buildDirtRoadRibbon([[10, -10], [22, -23], [36, -37]], 3.0, getTerrainHeight, roadTex));
        } else {
          worldGroup.add(OM.buildDirtRoadRibbon([[-34, -26], [-14, -15], [0, -6], [15, 12], [38, 34]], 3.2, getTerrainHeight, roadTex));
        }
      }

      // Hilltop Stone Watchtower near starting valley + solid collider
      if (OM && OM.buildStoneWatchtower) {
        var tower = OM.buildStoneWatchtower(wtX, wtZ, state.realm * 0.8 + 2.4);
        tower.position.y = getTerrainHeight(wtX, wtZ) - 0.2;
        worldGroup.add(tower);
        if (activeStreamedWorld && activeStreamedWorld.addStaticCollider) {
          activeStreamedWorld.addStaticCollider({ type: 'circle', x: wtX, z: wtZ, r: 2.65 });
        }
      }

      // Ancient Runic Stone Realm Portal
      if (OM && OM.buildOrganicPortal) {
        portalMesh = OM.buildOrganicPortal(realm);
        portalMesh.position.set(0, getTerrainHeight(0, -10), -10);
        worldGroup.add(portalMesh);
      }

      // Arcane Crystal Nodes near the starting valley (complementing chunk-streamed Mining Ore Veins!)
      for (var gn = 0; gn < 12; gn++) {
        var na = (gn / 12) * Math.PI * 2 + state.realm * 0.7;
        var nr = 28 + ((gn * 19) % 72);
        var nx = Math.cos(na) * nr, nz = Math.sin(na) * nr;
        if (state.realm === 0 && Math.hypot(nx - 24, nz - 26) < 12) { nx -= 14; }
        var ny = getTerrainHeight(nx, nz);
        var kind = gn % 2 === 0 ? 'crystal' : 'ore';
        var ng = OM && OM.buildGatherNode ? OM.buildGatherNode(kind, realm, gn) : new THREE.Group();
        ng.position.set(nx, ny, nz);
        worldGroup.add(ng);
        gatherNodes.push({ group: ng, x: nx, z: nz, y: ny, active: true, respawn: 0, kind: kind });
      }

      if (OM && OM.populatePolyHavenProps) {
        OM.populatePolyHavenProps(worldGroup, realm, getTerrainHeight, lanternPosts);
      }

      // Sync pooled dynamic PointLights
      if (poolLights.portal) {
        poolLights.portal.color.set(realm.accent);
        poolLights.portal.position.set(0, getTerrainHeight(0, -10) + 2.5, -10);
      }
      if (poolLights.lanterns.length >= 2) {
        if (state.realm === 0) {
          poolLights.lanterns[0].position.set(-4.8, 2.5, -8.5);
          poolLights.lanterns[0].intensity = 1.25;
          poolLights.lanterns[1].position.set(7.5, 2.5, 4.5);
          poolLights.lanterns[1].intensity = 1.25;
        } else {
          poolLights.lanterns[0].intensity = 0;
          poolLights.lanterns[1].intensity = 0;
        }
      }

      // Spawn MONSTER_COUNT (84) diverse biome monsters distributed ALL OVER the entire 2,880m x 2,880m map!
      var pool = BESTIARY.filter(function (b) { return b.realm === state.realm && !b.namedBoss; });
      if (!pool.length) pool = BESTIARY.filter(function (b) { return !b.namedBoss; }).slice(0, 20);
      var archTypes = realm.archPool || [];
      var bossPool = pool.filter(function (b) { return b.boss; });
      var primaryBoss = bossPool[0] || pool[pool.length - 1];

      for (var mIdx = 0; mIdx < MONSTER_COUNT; mIdx++) {
        var def;
        if (mIdx === 0 || mIdx === 18 || mIdx === 36 || mIdx === 54 || mIdx === 72) {
          def = bossPool[mIdx % Math.max(1, bossPool.length)] || primaryBoss;
        } else {
          var targetArch = archTypes.length ? archTypes[mIdx % archTypes.length] : null;
          var byArch = targetArch ? pool.filter(function (b) { return !b.boss && b.archetype === targetArch; }) : [];
          var pickPool = byArch.length ? byArch : pool;
          def = pickPool[(mIdx * 3) % pickPool.length];
        }
        var ma = (mIdx * 2.39996) + state.realm * 0.7;
        var mr;
        if (mIdx === 0) mr = 46;
        else if (mIdx < 22) mr = 32 + ((mIdx * 13) % 150);        // Near wilds (32..182m)
        else if (mIdx < 52) mr = 185 + ((mIdx * 41) % 480);       // Mid wilds (185..665m)
        else mr = 670 + ((mIdx * 73) % 640);                      // Far frontier (670..1310m)
        var mx = clamp(Math.cos(ma) * mr, -WORLD_HALF + 32, WORLD_HALF - 32);
        var mz = clamp(Math.sin(ma) * mr, -WORLD_HALF + 32, WORLD_HALF - 32);
        for (var pi = 0; pi < pois.length; pi++) {
          var pd = Math.hypot(mx - pois[pi].x, mz - pois[pi].z);
          if (pd < pois[pi].r + 16) {
            var pAng = Math.atan2(mz - pois[pi].z, mx - pois[pi].x) || 0.7;
            mx = pois[pi].x + Math.cos(pAng) * (pois[pi].r + 18);
            mz = pois[pi].z + Math.sin(pAng) * (pois[pi].r + 18);
          }
        }
        spawnMonsterInstance(def, mx, mz, {});
      }

      // Spawn all 3 Unique Named World Bosses for this map at their marked Boss Lairs
      var namedRealmBosses = BESTIARY.filter(function (b) { return b.namedBoss && b.realm === state.realm; });
      for (var nbIdx = 0; nbIdx < namedRealmBosses.length; nbIdx++) {
        var nbDef = namedRealmBosses[nbIdx];
        var nbx = typeof nbDef.lairX === 'number' ? nbDef.lairX : (110 + nbIdx * 75);
        var nbz = typeof nbDef.lairZ === 'number' ? nbDef.lairZ : (-80 + nbIdx * 90);
        for (var p2 = 0; p2 < pois.length; p2++) {
          var pd2 = Math.hypot(nbx - pois[p2].x, nbz - pois[p2].z);
          if (pd2 < pois[p2].r + 18) {
            var pAng2 = Math.atan2(nbz - pois[p2].z, nbx - pois[p2].x) || 0.9;
            nbx = pois[p2].x + Math.cos(pAng2) * (pois[p2].r + 22);
            nbz = pois[p2].z + Math.sin(pAng2) * (pois[p2].r + 22);
          }
        }
        spawnMonsterInstance(nbDef, nbx, nbz, { namedBoss: true });
      }

      // Player position + locked flat horizon + 3rd-person hero sync
      playerPos.x = 0; playerPos.z = spawnAtPortal ? -4.5 : 7.5;
      playerPos.y = getTerrainHeight(playerPos.x, playerPos.z) + 1.75;
      playerVel.x = 0; playerVel.y = 0; playerVel.z = 0;
      camYaw = 0; camPitch = -0.05;
      camera.position.set(playerPos.x, playerPos.y, playerPos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = camYaw;
      camera.rotation.x = camPitch;
      camera.rotation.z = 0;
      if (heroCtrl && heroCtrl.group) {
        heroCtrl.group.position.set(playerPos.x, playerPos.y - 1.75, playerPos.z);
        heroCtrl.group.rotation.y = camYaw + Math.PI;
        heroCtrl.group.visible = (state.cameraMode === 'third');
      }
      if (activeStreamedWorld) activeStreamedWorld.updateStreaming(playerPos.x, playerPos.z, 0.016);
      syncActivePetVisual(true);

      // Refresh remote peer visibility for realm
      remoteAvatars.forEach(function (av) { av.visible = false; });
      updateHUD();
    }

    function initScene() {
      toonGrad = window.PainterlyArt ? window.PainterlyArt.makePainterlyGradient() : makeToonGradient();
      inkMat = new THREE.MeshBasicMaterial({ color: 0x1e1820, side: THREE.BackSide });
      galaxyTex = makeGalaxyTexture();

      scene = new THREE.Scene();
      initRendererAndCameraSafe();

      // Upgrade plain playerPos object to THREE.Vector3 safely inside initScene()
      playerPos = new THREE.Vector3(playerPos.x, playerPos.y, playerPos.z);

      hemiLight = new THREE.HemisphereLight(0xbbe0ff, 0x455c38, 0.88);
      scene.add(hemiLight);
      sunLight = new THREE.DirectionalLight(0xfff0d2, 1.34);
      sunLight.position.set(36, 44, 32);
      sunLight.castShadow = gfxQuality !== 'fast';
      var shadowRes = gfxQuality === 'ultra' ? 2048 : 1024;
      sunLight.shadow.mapSize.width = shadowRes;
      sunLight.shadow.mapSize.height = shadowRes;
      sunLight.shadow.camera.near = 4;
      sunLight.shadow.camera.far = 160;
      sunLight.shadow.camera.left = -36;
      sunLight.shadow.camera.right = 36;
      sunLight.shadow.camera.top = 36;
      sunLight.shadow.camera.bottom = -36;
      sunLight.shadow.bias = -0.00045;
      sunLight.shadow.normalBias = 0.032;
      scene.add(sunLight);
      scene.add(sunLight.target);
      rimLight = new THREE.DirectionalLight(0x9fc2ea, 0.42);
      rimLight.position.set(-32, 24, -40);
      scene.add(rimLight);

      // Fixed pool of 4 warm flickering village/shop/campfire PointLights + portal & combat flash lights
      poolLights.portal = new THREE.PointLight(0x88ccff, 1.4, 26, 1.7);
      poolLights.lanterns = [
        new THREE.PointLight(0xffa447, 1.35, 19, 1.7),
        new THREE.PointLight(0xff9e3b, 1.35, 19, 1.7),
        new THREE.PointLight(0xffae52, 1.25, 18, 1.7),
        new THREE.PointLight(0xff9636, 1.25, 18, 1.7)
      ];
      poolLights.flash = new THREE.PointLight(0xff8c42, 0, 20, 1.5);
      scene.add(poolLights.portal, poolLights.lanterns[0], poolLights.lanterns[1], poolLights.lanterns[2], poolLights.lanterns[3], poolLights.flash);

      if (window.OrganicModels && window.OrganicModels.buildHeroCharacterMesh) {
        heroCtrl = window.OrganicModels.buildHeroCharacterMesh();
        heroCtrl.group.visible = (state.cameraMode === 'third');
        scene.add(heroCtrl.group);
      }

      buildWeaponRig();
      syncEquippedRigColors();
      loadRealm(state.realm, false);

      if (window.CoopNet) {
        window.CoopNet.init({
          autoMountPanel: true,
          onRemoteState: function (id, name, s) {
            if (!scene) return;
            if (s.realm !== state.realm) {
              if (remoteAvatars.has(id)) remoteAvatars.get(id).visible = false;
              return;
            }
            var av = remoteAvatars.get(id);
            if (!av) {
              av = window.OrganicModels && window.OrganicModels.buildRemotePlayerAvatar
                ? window.OrganicModels.buildRemotePlayerAvatar()
                : new THREE.Group();
              scene.add(av);
              remoteAvatars.set(id, av);
            }
            av.visible = true;
            av.position.set(s.x, s.y - 1.75, s.z);
            av.rotation.y = s.yaw;
          },
          onStatus: function () {
            syncAudioQualityButtons();
          },
          onPeers: function (list) {
            var alive = new Set(list.map(function (p) { return p.id; }));
            remoteAvatars.forEach(function (av, id) {
              if (!alive.has(id)) { scene.remove(av); remoteAvatars.delete(id); }
            });
            syncAudioQualityButtons();
          },
          onEvent: function (id, name, kind) {
            if (kind === 'slash' || kind === 'spell') {
              showToast(name + (kind === 'slash' ? ' slashed!' : ' cast a spell!'), 1000);
            }
          }
        });
      }
    }

    /* ==================== COMBAT, CHOPPING, GATHERING & SPELLS ==================== */
    function triggerFlashLight(x, y, z, hexColor, intensity, duration) {
      if (!poolLights.flash) return;
      poolLights.flash.color.setHex(hexColor || 0xffd28a);
      poolLights.flash.position.set(x, y, z);
      poolLights.flash.intensity = intensity || 1.6;
      poolLights.flashTimer = duration || 0.22;
    }

    function performSlash() {
      if (!state.running || state.attackCd > 0) return;
      state.attackCd = Math.max(0.22, 0.52 / (1 + (buffs.atkSpeed || 0) / 100));
      state.slashType = state.comboStep;
      state.comboStep = (state.comboStep + 1) % 3;
      comboResetTimer = 1.45;
      state.slashAnim = 1.0;

      if (window.SoundEngine) window.SoundEngine.swordSwing(state.slashType);
      else playTone(state.slashType === 2 ? 245 : 190, 0.11, 'sawtooth', 0.055);
      if (window.CoopNet && window.CoopNet.isConnected()) window.CoopNet.sendEvent('slash', {});

      if (heroCtrl && heroCtrl.ctrl) {
        heroCtrl.ctrl.setState('Attack', 1.38 + (buffs.atkSpeed || 0) * 0.004);
      }
      if (heroCtrl && heroCtrl.slashTrailMesh) {
        heroCtrl.slashTrailMesh.rotation.z = state.slashType === 0 ? 0.55 : (state.slashType === 1 ? -0.55 : 0.0);
      }

      var reach = 4.8 + (buffs.reach || 0);
      var forwardX = -Math.sin(camYaw), forwardZ = -Math.cos(camYaw);
      var eqW = getEquippedItem('weapon');
      triggerFlashLight(playerPos.x + forwardX * 1.4, playerPos.y - 0.15, playerPos.z + forwardZ * 1.4, eqW ? (RARITY_HEX[eqW.rarity] || 0xffd28a) : 0xffd28a, 1.35, 0.18);

      // Hit closest monster in cone
      var bestM = null, bestD = reach;
      for (var i = 0; i < monsters.length; i++) {
        var m = monsters[i];
        if (m.dead) continue;
        var dx = m.group.position.x - playerPos.x, dz = m.group.position.z - playerPos.z;
        var dist = Math.hypot(dx, dz);
        if (dist <= bestD + m.def.scale * 0.65) {
          var dot = (dx * forwardX + dz * forwardZ) / Math.max(0.01, dist);
          if (dot > 0.15 || dist < 2.6) { bestD = dist; bestM = m; }
        }
      }
      if (bestM) {
        var riposteMult = state.parryEmpowered ? 2.2 : 1.0;
        if (state.parryEmpowered) {
          state.parryEmpowered = false;
          spawnFloatText('RIPOSTE!', '#38bdf8');
        }
        var finisherMult = state.slashType === 2 ? 1.28 : 1.0;
        dealDamageToMonster(bestM, buffs.atk * riposteMult * finisherMult * getRankDmgMult(), false);
        return;
      }

      // Otherwise chop nearby tree or mine nearby ore vein
      var bestT = null, bestTD = 5.2;
      for (var t = 0; t < trees.length; t++) {
        var tr = trees[t];
        if (tr.felled) continue;
        var td = Math.hypot(tr.x - playerPos.x, tr.z - playerPos.z);
        if (td < bestTD) { bestTD = td; bestT = tr; }
      }
      if (bestT) { chopTree(bestT); return; }

      if (activeStreamedWorld && activeStreamedWorld.activeChunkOres) {
        var ores = activeStreamedWorld.activeChunkOres;
        for (var oi = 0; oi < ores.length; oi++) {
          var ore = ores[oi];
          if (ore.active && Math.hypot(ore.x - playerPos.x, ore.z - playerPos.z) < 5.0) {
            mineOreVein(ore);
            return;
          }
        }
      }
    }

    function performHeavyCleave() {
      if (!state.running) return;
      if (state.cleaveCd > 0) { showToast('Cleave recharging (' + state.cleaveCd.toFixed(1) + 's)'); return; }
      if (state.mp < 16) { showToast('Need 16 MP for Heavy Cleave!'); return; }
      state.mp -= 16;
      state.cleaveCd = 7.5 * (1 - (buffs.cdr || 0) / 100);
      state.slashType = 2;
      state.slashAnim = 1.0;
      if (heroCtrl && heroCtrl.ctrl) heroCtrl.ctrl.setState('Attack', 1.2);
      if (window.SoundEngine) window.SoundEngine.swordSwing(2);
      else playTone(145, 0.24, 'sawtooth', 0.08);
      triggerCameraShake(0.28);
      triggerFlashLight(playerPos.x, playerPos.y - 0.2, playerPos.z, 0xfbbf24, 2.5, 0.4);

      var ringMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.3, 28), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(playerPos.x, getTerrainHeight(playerPos.x, playerPos.z) + 0.18, playerPos.z);
      worldGroup.add(ring);
      vfxEffects.push({ mesh: ring, mat: ringMat, life: 0.45, maxLife: 0.45, growRate: 14 });

      var hitCount = 0;
      var dmgBase = buffs.atk * 2.15 * getRankDmgMult();
      for (var i = 0; i < monsters.length; i++) {
        var m = monsters[i];
        if (m.dead) continue;
        var dx = m.group.position.x - playerPos.x, dz = m.group.position.z - playerPos.z;
        var d = Math.hypot(dx, dz);
        if (d <= 6.2 + m.def.scale * 0.5) {
          m.slowTimer = Math.max(m.slowTimer, 2.0);
          m.stunTimer = Math.max(m.stunTimer || 0, 0.65);
          if (d > 0.2) {
            tryMoveMonsterTo(m, m.group.position.x + (dx / d) * 2.4, m.group.position.z + (dz / d) * 2.4);
          }
          dealDamageToMonster(m, dmgBase, false);
          hitCount++;
        }
      }
      if (hitCount > 0) triggerHitStop(0.038);
      spawnFloatText(hitCount > 0 ? 'HEAVY CLEAVE!' : 'CLEAVE', '#fbbf24');
      updateHUD();
    }

    function performShadowDash() {
      if (!state.running) return;
      if (state.dashCd > 0) { showToast('Shadow Dash recharging...'); return; }
      state.dashCd = 3.2 * (1 - (buffs.cdr || 0) / 100);
      state.dashTimer = 0.26;
      var mx = joyVec.x, mz = joyVec.y;
      if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      var sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
      var dx = (mx === 0 && mz === 0) ? -sinY : (mx * cosY + mz * sinY);
      var dz = (mx === 0 && mz === 0) ? -cosY : (-mx * sinY + mz * cosY);
      var len = Math.max(0.01, Math.hypot(dx, dz));
      dx /= len; dz /= len;
      spawnPainterlyBurst(playerPos.x, playerPos.y - 0.8, playerPos.z, '#818cf8', 12, 2.4);
      var nx = clamp(playerPos.x + dx * 8.5, -WORLD_HALF + 6, WORLD_HALF - 6);
      var nz = clamp(playerPos.z + dz * 8.5, -WORLD_HALF + 6, WORLD_HALF - 6);
      if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
        var res = activeStreamedWorld.resolveCollision(nx, nz, 0.58);
        nx = res.x; nz = res.z;
      }
      playerPos.x = nx;
      playerPos.z = nz;
      playerPos.y = Math.max(playerPos.y, getTerrainHeight(playerPos.x, playerPos.z) + 1.75);
      playTone(460, 0.14, 'triangle', 0.06);
      spawnFloatText('SHADOW STEP', '#818cf8');
    }

    function getAriseMaxSlots() {
      return clamp(buffs.maxShadows || 0, 0, 3);
    }

    function dismissShadowAlly(idx) {
      var al = shadowAllies[idx];
      if (!al) return;
      if (al.group && worldGroup) worldGroup.remove(al.group);
      shadowAllies.splice(idx, 1);
      for (var i = 0; i < shadowAllies.length; i++) shadowAllies[i].slotIdx = i;
      updateHUD();
    }

    function releaseCapturedSoul(uid) {
      if (!Array.isArray(state.capturedSouls)) return;
      for (var i = 0; i < state.capturedSouls.length; i++) {
        if (state.capturedSouls[i].uid === uid) {
          var rem = state.capturedSouls.splice(i, 1)[0];
          state.shadowCharges = Math.min(8, (state.shadowCharges || 0) + 1);
          if (window.RpgSystems && window.RpgSystems.grantSkillXp && state.skills) {
            window.RpgSystems.grantSkillXp(state.skills, 'summoning', 15);
          }
          showToast('Released ' + rem.name + ' Soul (+1 Essence, +15 Summoning XP)', 2200);
          saveGame(); updateHUD();
          return;
        }
      }
    }

    function getSummonDurationSec() {
      var sumLv = (state.skills && state.skills.summoning) ? state.skills.summoning.level : 1;
      return 95 + Math.max(0, sumLv - 1) * 5;
    }

    function getSoulEffectiveAtk(soul) {
      var baseAtk = soul ? (soul.baseAtk || soul.atk || 12) : (12 + state.level * 2);
      var sumLv = (state.skills && state.skills.summoning) ? state.skills.summoning.level : 1;
      var sumMult = 1 + (buffs.summonDmg || 0) / 100 + Math.max(0, sumLv - 1) * 0.04;
      return Math.max(1, Math.round((((buffs.atk || 10) * 0.72 + baseAtk * 0.4) * sumMult * getRankDmgMult()) * 0.5));
    }

    function summonCapturedSoul(soul) {
      var maxSh = getAriseMaxSlots();
      if (maxSh <= 0) {
        showToast("Unlock 'Soul Binder' in Talents (Arise Constellation) first!", 2600);
        return false;
      }
      if (shadowAllies.length >= maxSh) {
        showToast('Summon cap reached (' + shadowAllies.length + '/' + maxSh + '). Dismiss or Swap one in the Summons tab!', 2300);
        return false;
      }
      if (soul && shadowAllies.some(function (a) { return a.soulUid === soul.uid; })) {
        showToast(soul.name + ' is already summoned!', 1800);
        return false;
      }
      var OM = window.OrganicModels;
      var RS = window.RpgSystems;
      // Compact companion scale so even Dragon & Boss summons stay sleek and NEVER cover the screen!
      var rawSc = soul ? (soul.scale || 1.0) : 1.0;
      var miniScale = clamp(rawSc * 0.42, 0.34, 0.56);
      var def = soul ? {
        id: soul.defId || 'soul',
        name: soul.name,
        archetype: soul.archetype || 'wolf',
        color: soul.color || '#656a72',
        scale: miniScale,
        boss: !!soul.boss,
        fightStyle: soul.fightStyle || 'skirmish',
        atk: soul.baseAtk || 12
      } : {
        id: 'soul_guard',
        name: 'Shadow Vanguard',
        archetype: 'skeleton',
        color: '#818cf8',
        scale: 0.46,
        boss: false,
        fightStyle: 'duelist',
        atk: 12 + state.level * 2
      };

      var sideAng = camYaw + Math.PI * 0.5 + shadowAllies.length * 1.15;
      var sx = playerPos.x + Math.cos(sideAng) * 3.1;
      var sz = playerPos.z + Math.sin(sideAng) * 3.1;
      var sg = OM && OM.buildOrganicMonsterMesh ? OM.buildOrganicMonsterMesh(def, { shadowAlly: true }) : new THREE.Group();
      sg.position.set(sx, getTerrainHeight(sx, sz), sz);
      worldGroup.add(sg);

      var atkPow = getSoulEffectiveAtk(soul || def);
      var durSec = getSummonDurationSec();
      shadowAllies.push({
        def: def,
        soulUid: soul ? soul.uid : null,
        group: sg,
        atk: atkPow,
        attackTimer: 0.35,
        life: durSec,
        maxLife: durSec,
        moving: false,
        slotIdx: shadowAllies.length
      });

      if (RS && RS.grantSkillXp && state.skills) RS.grantSkillXp(state.skills, 'summoning', 22);
      spawnPainterlyBurst(sx, getTerrainHeight(sx, sz) + 0.7, sz, '#818cf8', 14, 2.4);
      playTone(280, 0.22, 'sine', 0.08);
      setTimeout(function () { playTone(420, 0.25, 'sine', 0.08); }, 100);
      showToast('ARISE! Summoned ' + def.name + ' (' + shadowAllies.length + '/' + maxSh + ' · Stays ' + formatDurationSec(durSec) + ')!', 2500);
      spawnFloatText('ARISE!', '#a855f7');
      advanceQuest('arise', 1, state.realm);
      saveGame();
      updateHUD();
      return true;
    }

    function performArise() {
      if (!state.running) return;

      // Priority 1: In-World Post-Kill Soul Capture Opportunity (percent roll right after killing — NOT a menu!)
      if (pendingSoulOrbs.length > 0) {
        var bestIdx = -1, bestD = 9999;
        for (var oi = 0; oi < pendingSoulOrbs.length; oi++) {
          var d = Math.hypot(pendingSoulOrbs[oi].x - playerPos.x, pendingSoulOrbs[oi].z - playerPos.z);
          if (d < bestD) { bestD = d; bestIdx = oi; }
        }
        if (bestIdx !== -1 && bestD < 32) {
          attemptExtractSoulOrb(bestIdx);
          return;
        }
      }

      // Priority 2: Summon from owned captured Beast Souls roster
      var maxSh = getAriseMaxSlots();
      if (maxSh <= 0) {
        showToast("Unlock 'Soul Binder' in Talents (Arise Constellation) to command Summons!", 2800);
        return;
      }
      if (shadowAllies.length >= maxSh) {
        showToast('Summons Full (' + shadowAllies.length + '/' + maxSh + ') — Manage in Summons tab', 2200);
        return;
      }
      var owned = (state.capturedSouls || []).slice().sort(function (a, b) {
        return (b.level + (b.boss ? 20 : 0)) - (a.level + (a.boss ? 20 : 0));
      });
      var standby = owned.find(function (s) {
        return !shadowAllies.some(function (a) { return a.soulUid === s.uid; });
      });
      if (standby) {
        summonCapturedSoul(standby);
        return;
      }
      if ((state.shadowCharges || 0) > 0) {
        state.shadowCharges -= 1;
        summonCapturedSoul(null);
      } else {
        showToast('Slay monsters for a chance at a glowing Soul Opportunity, then press ARISE!', 2600);
      }
    }

    function toggleCameraMode() {
      state.cameraMode = state.cameraMode === 'third' ? 'first' : 'third';
      if (heroCtrl && heroCtrl.group) heroCtrl.group.visible = (state.cameraMode === 'third');
      if (weaponRig) weaponRig.visible = (state.cameraMode === 'first');
      showToast(state.cameraMode === 'third' ? '3rd-Person Action Cam' : '1st-Person Classic Cam', 1600);
      saveGame();
      updateHUD();
    }

    function dealDamageToMonster(m, rawBase, isSpell) {
      if (!m || m.dead) return;
      var prayerMult = (state.activePrayers && state.activePrayers.p_valor) ? 1.22 : 1.0;
      var dmg = rawBase * prayerMult * (0.9 + Math.random() * 0.2);
      var isCrit = Math.random() * 100 < (buffs.critChance || 0);
      if (isCrit) dmg *= 1 + (buffs.critDmg || 50) / 100;
      if (m.def.boss) dmg *= 1 + (buffs.bossDmg || 0) / 100;
      if (isSpell) dmg *= 1 + (buffs.spellPower || 0) / 100;
      // Nightfall fortifies monsters — noticeably tougher to kill after dark!
      if (isNightTime()) dmg *= 0.72;

      // Level-Gap Armor Suppression: under-leveled heroes & summons deal heavily resisted chip damage
      var heroLv = state.level || 1;
      var mobLv = (m.def && m.def.level) ? m.def.level : 1;
      var lvGap = mobLv - heroLv;
      var resisted = false;
      if (lvGap > 8) {
        var gapMult = 1 / (1 + Math.pow((lvGap - 8) / 10, 2.2));
        dmg *= gapMult;
        if (lvGap >= 25) {
          resisted = true;
          isCrit = false;
        }
      }
      // Final Realm (Astral Sanctum) Apex Carapace: 45% innate endgame mitigation
      if (m.def && (m.def.realm === REALMS.length - 1 || state.realm === REALMS.length - 1)) {
        dmg *= 0.55;
      }

      dmg = Math.max(1, Math.round(dmg));
      m.hp -= dmg;
      m.hitFlash = 0.14;
      if (m.def.temperament === 'neutral') m.provoked = true;
      targetMonster = m;

      // Named World Boss Enrage at < 45% HP
      if (m.def.namedBoss && !m.enraged && m.hp > 0 && m.hp < m.maxHp * 0.45) {
        m.enraged = true;
        m.specialTimer = Math.min(m.specialTimer || 1.5, 0.8);
        spawnPainterlyBurst(m.group.position.x, m.group.position.y + 1.8 * m.def.scale, m.group.position.z, '#ef4444', 16, 3.6);
        if (window.SoundEngine) window.SoundEngine.monsterRoar(true);
        else playTone(110, 0.38, 'sawtooth', 0.09);
        triggerCameraShake(0.32);
        showToast('🔥 ' + m.def.name + ' ENRAGES! (+25% ATK & faster strikes!)', 3200);
        spawnFloatText('🔥 ENRAGED!', '#ef4444');
      }

      if ((buffs.lifesteal || 0) > 0) {
        state.hp = Math.min(state.maxHp, state.hp + Math.round(dmg * buffs.lifesteal / 100));
      }
      spawnPainterlyBurst(m.group.position.x, m.group.position.y + 1.1 * m.def.scale, m.group.position.z, resisted ? '#94a3b8' : (isCrit ? '#ffe06b' : '#ff8a65'), isCrit ? 12 : 6, isCrit ? 3.8 : 3.2);
      if (window.SoundEngine) window.SoundEngine.swordHit(isCrit, rawBase > buffs.atk * 1.45);
      else playTone(isCrit ? 420 : 280, 0.1, 'square', 0.05);
      triggerHitStop(isCrit ? 0.044 : 0.018);
      triggerCameraShake(isCrit ? 0.22 : 0.08);
      spawnFloatText((resisted ? 'RESISTED ' : (isCrit ? 'CRIT ' : '')) + '-' + dmg, resisted ? '#94a3b8' : (isCrit ? '#ffe06b' : '#fff'), window.innerWidth * (0.44 + Math.random() * 0.12), window.innerHeight * 0.4);

      if (m.hp <= 0) killMonster(m);
      updateHUD();
    }

    function spawnPainterlyBurst(x, y, z, colorHex, count, speedScale) {
      if (!worldGroup || !window.THREE) return;
      var PA = window.PainterlyArt;
      var tex = PA ? PA.makeGlowSpriteTexture(colorHex || '#ffe06b') : null;
      for (var i = 0; i < (count || 6); i++) {
        var mat = new THREE.SpriteMaterial({
          map: tex,
          color: tex ? 0xffffff : (colorHex || 0xffe06b),
          transparent: true,
          opacity: 0.9,
          depthWrite: false
        });
        var sp = new THREE.Sprite(mat);
        sp.position.set(x, y, z);
        var sc = 0.28 + Math.random() * 0.34;
        sp.scale.set(sc, sc, 1);
        worldGroup.add(sp);
        var a = Math.random() * Math.PI * 2;
        var spd = (1.2 + Math.random() * 2.4) * (speedScale || 1) * 0.45;
        particles.push({
          mesh: sp, mat: mat,
          vx: Math.cos(a) * spd, vy: 1.5 + Math.random() * 2.6, vz: Math.sin(a) * spd,
          life: 0.45 + Math.random() * 0.35, maxLife: 0.8
        });
      }
    }

    function mineOreVein(ore) {
      if (!ore || !ore.active) return;
      var bestPick = getBestToolTier('pickaxe');
      var reqTier = ore.tier || 0;
      var tierNames = ['Iron', 'Steel', 'Mithril', 'Astral'];
      if (bestPick.tier < 0) {
        showToast('Need a Pickaxe in Bag or Hands to mine ' + (ore.tierName || 'Ore') + '!', 2400);
        return;
      }
      if (bestPick.tier < reqTier) {
        showToast('Need ' + (tierNames[reqTier] || 'Stronger') + ' Pickaxe to mine ' + (ore.tierName || 'Ore') + '!', 2600);
        return;
      }
      ore.active = false;
      ore.respawn = 32;
      ore.group.visible = false;
      var minLv = state.skills && state.skills.mining ? state.skills.mining.level : 1;
      var bonusPct = 1 + (buffs.oreYield || 0) / 100;
      var amt = Math.max(1, Math.round((1 + reqTier + (Math.random() < (minLv * 0.08) ? 1 : 0)) * bonusPct));
      var xpGain = Math.round((16 + reqTier * 12) * (1 + (buffs.xpGain || 0) / 100));
      state.ore = (state.ore || 0) + amt;
      state.xp += xpGain;
      if (Math.random() < clamp(0.20 + (buffs.oreYield || 0) * 0.002, 0.20, 0.55)) {
        if (!state.lootBag) state.lootBag = {};
        var veinBar = reqTier >= 3 ? 'ml_bar_runite' : (reqTier === 2 ? 'ml_bar_mithril' : (reqTier === 1 ? 'ml_bar_iron' : (Math.random() < 0.5 ? 'ml_coal_lump' : 'ml_bar_copper')));
        state.lootBag[veinBar] = (state.lootBag[veinBar] || 0) + 1;
      }
      if (window.RpgSystems && window.RpgSystems.grantSkillXp && state.skills) {
        if (window.RpgSystems.grantSkillXp(state.skills, 'mining', 18 + reqTier * 10)) {
          showToast('Mining Level Up -> Lv ' + state.skills.mining.level + '!', 2400);
        }
      }
      spawnPainterlyBurst(ore.x, ore.y + 0.8, ore.z, '#38bdf8', 12, 2.0);
      if (window.SoundEngine) window.SoundEngine.mineHit();
      else playTone(760, 0.14, 'triangle', 0.07);
      triggerCameraShake(0.08);
      spawnFloatText('+' + amt + ' ' + (ore.tierName || 'Iron') + ' Ore', '#38bdf8');
      advanceQuest('mine', 1, state.realm);
      maybeSpawnGatheringMimic('Ore Vein', ore.x, ore.z);
      if (window.RpgSystems && window.RpgSystems.rollClueScrollTier && Math.random() < 0.025) {
        grantClueScroll(window.RpgSystems.rollClueScrollTier(state.level, state.realm, false), 'Geode');
      }
      checkLevelUp();
      saveGame();
      updateHUD();
    }

    function chopTree(tr) {
      var RS = window.RpgSystems;
      var logList = (RS && RS.LOG_TYPES) ? RS.LOG_TYPES : [];
      var logSpec = logList[Math.min(logList.length - 1, tr.woodTier || 0)] || { id: 'log_oak', name: 'Oak Log', toolTier: 0, xp: 16 };
      var reqAxe = logSpec.toolTier || 0;
      var axeNames = ['Iron', 'Steel', 'Mithril', 'Astral'];
      var bestAxe = getBestToolTier('axe');
      if (bestAxe.tier < 0) {
        showToast('Need an Axe in Bag or Hands to chop ' + (tr.treeName || 'Trees') + '!', 2400);
        return;
      }
      if (bestAxe.tier < reqAxe) {
        showToast('Need ' + (axeNames[reqAxe] || 'Stronger') + ' Axe to chop ' + (tr.treeName || 'Ironwood') + '!', 2600);
        return;
      }
      tr.hp -= 1;
      tr.shake = 0.25;
      var yieldAmt = Math.max(1, Math.round(1 * (1 + (buffs.woodYield || 0) / 100)));
      state.wood += yieldAmt;
      state.logsByTier[logSpec.id] = (state.logsByTier[logSpec.id] || 0) + yieldAmt;
      state.xp += 4 + reqAxe * 3;
      spawnPainterlyBurst(tr.x, tr.y + 2.4, tr.z, REALMS[state.realm].tree, 7, 1.4);
      if (window.SoundEngine) window.SoundEngine.chopHit();
      else playTone(135, 0.12, 'triangle', 0.07);
      triggerCameraShake(0.07);
      spawnFloatText('+' + yieldAmt + ' ' + (logSpec.name || 'Log'), '#c2f970');
      checkLevelUp();
      if (tr.hp <= 0) {
        tr.felled = true;
        tr.respawn = 45;
        var bonusLogs = yieldAmt * 2;
        state.wood += bonusLogs;
        state.logsByTier[logSpec.id] = (state.logsByTier[logSpec.id] || 0) + bonusLogs;
        if (RS && RS.grantSkillXp && state.skills) {
          if (RS.grantSkillXp(state.skills, 'woodcutting', logSpec.xp || 16)) {
            showToast('Woodcutting Level Up -> Lv ' + state.skills.woodcutting.level + '!', 2200);
          }
        }
        advanceQuest('chop', 1, state.realm);
        showToast(tr.treeName + ' felled! +' + bonusLogs + ' ' + logSpec.name + 's');
        maybeSpawnGatheringMimic('Tree', tr.x, tr.z);
        if (RS && RS.rollClueScrollTier && Math.random() < 0.025) {
          grantClueScroll(RS.rollClueScrollTier(state.level, state.realm, false), 'Tree Nest');
        }
      }
      saveGame();
      updateHUD();
    }

    /* ==================== CRITICAL-SPOT SLIDING FISHING BAR MINIGAME ==================== */
    var fishingMini = {
      active: false,
      spot: null,
      fish: null,
      method: null,
      cursorPos: 0.08,    // 0..1 sliding timing indicator
      cursorDir: 1,       // +1 right, -1 left
      cursorSpeed: 0.92,  // sweeps per second scaled by fish tier
      zonePos: 0.36,      // 0..1 left edge of green catch zone
      zoneW: 0.28,        // width of green catch zone
      critPos: 0.45,      // 0..1 left edge of gold CRITICAL sweet spot
      critW: 0.10,        // width of gold critical sweet spot
      progress: 25,       // 0..100 catch progress
      critHits: 0,
      grace: 0.65,
      flashTimer: 0
    };

    function randomizeFishingTargetZone() {
      var margin = 0.08;
      var maxLeft = Math.max(margin, 1 - margin - fishingMini.zoneW);
      fishingMini.zonePos = margin + Math.random() * Math.max(0.01, maxLeft - margin);
      fishingMini.critPos = fishingMini.zonePos + (fishingMini.zoneW - fishingMini.critW) * 0.5;
    }

    function cancelFishingMinigame(msg) {
      fishingMini.active = false;
      var box = document.getElementById('fishing-minigame');
      if (box) box.classList.remove('active');
      var rb = document.getElementById('fish-reel-btn');
      if (rb) rb.classList.remove('reeling');
      var tr = document.getElementById('fish-track');
      if (tr) { tr.classList.remove('crit-flash'); tr.classList.remove('miss-flash'); }
      if (msg) showToast(msg, 2200);
    }

    function finishFishingCatch(spot, caught, mSpec, critHits) {
      var RS = window.RpgSystems;
      cancelFishingMinigame(null);
      if (!RS || !caught) return;
      var fBonus = buffs.fishBonus || 0;
      var extraFish = Math.floor(fBonus / 80);
      if (Math.random() < clamp((fBonus % 80) / 80, 0, 0.9)) extraFish += 1;
      if (critHits >= 2 && Math.random() < 0.35) extraFish += 1;
      var catchQty = 1 + extraFish;
      state.rawFish[caught.id] = (state.rawFish[caught.id] || 0) + catchQty;
      var critBonus = critHits > 0 ? (1 + Math.min(0.45, critHits * 0.22)) : 1.0;
      var xpAmt = Math.round(caught.xp * (mSpec ? mSpec.xpMult : 1) * (1 + fBonus / 100) * critBonus);
      state.xp += Math.round(xpAmt * 0.45);
      if (RS.grantSkillXp(state.skills, 'fishing', xpAmt)) {
        showToast('Fishing Level Up -> Lv ' + state.skills.fishing.level + '!', 2400);
      }
      if (spot) spawnPainterlyBurst(spot.x, spot.y + 0.35, spot.z, critHits > 0 ? '#fde047' : '#67e8f9', 16, 2.2);
      if (window.SoundEngine) window.SoundEngine.fishCatch();
      else {
        playTone(critHits > 0 ? 740 : 587, 0.14, 'sine', 0.08);
        setTimeout(function () { playTone(critHits > 0 ? 1046 : 880, 0.18, 'triangle', 0.08); }, 95);
      }
      var qtyStr = catchQty > 1 ? (' x' + catchQty) : '';
      spawnFloatText((critHits > 0 ? '⚡ CRIT CATCH: ' : '🎣 Caught ') + caught.name + qtyStr + '!', critHits > 0 ? '#fde047' : '#67e8f9');
      showToast((critHits > 0 ? '⚡ Critical Catch! ' : 'Caught ') + caught.name + qtyStr + '! (+' + xpAmt + ' Fishing XP)', 2400);
      advanceQuest('fish', catchQty, state.realm);
      maybeSpawnGatheringMimic('Fishing Waters', playerPos.x, playerPos.z);
      if (RS.rollClueScrollTier && Math.random() < (critHits > 0 ? 0.055 : 0.035)) {
        grantClueScroll(RS.rollClueScrollTier(state.level, state.realm, false), 'Sunken Bottle');
      }
      checkLevelUp(); saveGame(); updateHUD();
    }

    function performFishingStrike() {
      if (!fishingMini.active) return;
      var pos = fishingMini.cursorPos;
      var inCrit = pos >= fishingMini.critPos && pos <= (fishingMini.critPos + fishingMini.critW);
      var inZone = pos >= fishingMini.zonePos && pos <= (fishingMini.zonePos + fishingMini.zoneW);
      var tr = document.getElementById('fish-track');
      var tEl = document.getElementById('fish-prog-txt');
      if (tr) { tr.classList.remove('crit-flash'); tr.classList.remove('miss-flash'); }

      if (inCrit) {
        fishingMini.critHits += 1;
        fishingMini.progress = Math.min(100, fishingMini.progress + 58 + Math.min(14, (buffs.fishBonus || 0) * 0.25));
        if (tr) tr.classList.add('crit-flash');
        fishingMini.flashTimer = 0.26;
        playTone(880, 0.11, 'triangle', 0.09);
        setTimeout(function () { playTone(1174, 0.13, 'triangle', 0.08); }, 65);
        spawnFloatText('⚡ CRITICAL STRIKE!', '#fde047');
        if (tEl) tEl.textContent = '⚡ CRITICAL HIT! ' + Math.round(fishingMini.progress) + '%';
        if (fishingMini.spot) spawnPainterlyBurst(fishingMini.spot.x, fishingMini.spot.y + 0.35, fishingMini.spot.z, '#fde047', 10, 1.8);
      } else if (inZone) {
        fishingMini.progress = Math.min(100, fishingMini.progress + 34 + Math.min(10, (buffs.fishBonus || 0) * 0.18));
        playTone(620, 0.10, 'sine', 0.07);
        spawnFloatText('✓ Good Hook!', '#4ade80');
        if (tEl) tEl.textContent = '✓ Good Strike! ' + Math.round(fishingMini.progress) + '%';
      } else {
        fishingMini.progress = Math.max(0, fishingMini.progress - 22);
        if (tr) tr.classList.add('miss-flash');
        fishingMini.flashTimer = 0.26;
        playTone(195, 0.15, 'sawtooth', 0.07);
        spawnFloatText('✗ Missed Spot!', '#f87171');
        if (tEl) tEl.textContent = '✗ Missed! Hit Gold or Green Zone (' + Math.round(fishingMini.progress) + '%)';
      }

      if (fishingMini.progress >= 100) {
        finishFishingCatch(fishingMini.spot, fishingMini.fish, fishingMini.method, fishingMini.critHits);
        return;
      }
      if (fishingMini.progress <= 0) {
        cancelFishingMinigame('The ' + (fishingMini.fish ? fishingMini.fish.name : 'fish') + ' broke free!');
        return;
      }
      // Shift target zone to a fresh spot & reverse bar direction for a crisp next strike!
      randomizeFishingTargetZone();
      fishingMini.cursorDir *= -1;
    }

    function updateFishingMinigame(dt) {
      if (!fishingMini.active) return;
      if (!state.running || activeModal) { cancelFishingMinigame(null); return; }
      if (fishingMini.spot && Math.hypot(fishingMini.spot.x - playerPos.x, fishingMini.spot.z - playerPos.z) > 10.5) {
        cancelFishingMinigame('Moved away from water — line snapped!');
        return;
      }
      if (fishingMini.flashTimer > 0) {
        fishingMini.flashTimer = Math.max(0, fishingMini.flashTimer - dt);
        if (fishingMini.flashTimer === 0) {
          var tr = document.getElementById('fish-track');
          if (tr) { tr.classList.remove('crit-flash'); tr.classList.remove('miss-flash'); }
        }
      }

      // Smooth bouncing timing bar across the track
      fishingMini.cursorPos += fishingMini.cursorDir * fishingMini.cursorSpeed * dt;
      if (fishingMini.cursorPos >= 0.98) {
        fishingMini.cursorPos = 0.98;
        fishingMini.cursorDir = -1;
      } else if (fishingMini.cursorPos <= 0.02) {
        fishingMini.cursorPos = 0.02;
        fishingMini.cursorDir = 1;
      }

      // Gentle tension decay after start grace so fish can escape if player doesn't strike
      if (fishingMini.grace > 0) fishingMini.grace = Math.max(0, fishingMini.grace - dt);
      else fishingMini.progress = Math.max(0, fishingMini.progress - 3.6 * dt);

      var inCrit = fishingMini.cursorPos >= fishingMini.critPos && fishingMini.cursorPos <= (fishingMini.critPos + fishingMini.critW);
      var zEl = document.getElementById('fish-zone');
      var cEl = document.getElementById('fish-crit-zone');
      var mEl = document.getElementById('fish-marker');
      var fEl = document.getElementById('fish-prog-fill');
      var tEl = document.getElementById('fish-prog-txt');
      if (zEl) {
        zEl.style.left = (fishingMini.zonePos * 100).toFixed(1) + '%';
        zEl.style.width = (fishingMini.zoneW * 100).toFixed(1) + '%';
      }
      if (cEl) {
        cEl.style.left = (fishingMini.critPos * 100).toFixed(1) + '%';
        cEl.style.width = (fishingMini.critW * 100).toFixed(1) + '%';
      }
      if (mEl) {
        mEl.style.left = (fishingMini.cursorPos * 100).toFixed(1) + '%';
        mEl.classList.toggle('in-crit', inCrit);
      }
      if (fEl) fEl.style.width = Math.round(fishingMini.progress) + '%';
      if (tEl && fishingMini.flashTimer <= 0) {
        tEl.textContent = (inCrit ? '⚡ NOW! CRITICAL SPOT! ' : 'Land bar in Gold Critical Spot! ') + Math.round(fishingMini.progress) + '%';
      }

      if (fishingMini.progress <= 0) {
        playTone(190, 0.18, 'sawtooth', 0.06);
        cancelFishingMinigame('The ' + (fishingMini.fish ? fishingMini.fish.name : 'fish') + ' slipped off the hook!');
      }
    }

    function catchFishAtSpot(spot) {
      var RS = window.RpgSystems;
      if (!RS || !RS.FISH_SPECIES) return;
      if (fishingMini.active) {
        performFishingStrike();
        return;
      }
      var fLv = (state.skills && state.skills.fishing) ? state.skills.fishing.level : 1;
      var desiredMethod = state.fishingMethod || spot.methodId || 'net';
      var methods = RS.FISHING_METHODS || [];
      var mSpec = methods.find(function (m) { return m.id === desiredMethod; }) || methods[0];
      if (fLv < (mSpec ? mSpec.reqLv : 1)) {
        var spotSpec = methods.find(function (m) { return m.id === spot.methodId; });
        if (spotSpec && fLv >= spotSpec.reqLv) {
          mSpec = spotSpec;
        } else {
          showToast('Need Fishing Lv ' + mSpec.reqLv + ' for ' + mSpec.name + ' (switch method in Skills -> Fishing)!', 2600);
          return;
        }
      }
      var eligible = RS.FISH_SPECIES.filter(function (f) { return f.method === mSpec.id && f.reqLv <= fLv + 1; });
      if (!eligible.length) eligible = RS.FISH_SPECIES.filter(function (f) { return f.method === 'net' && f.reqLv <= fLv + 1; });
      if (!eligible.length) eligible = [RS.FISH_SPECIES[0]];
      var idxRoll = Math.floor(Math.pow(Math.random(), 0.72) * eligible.length);
      var hooked = eligible[Math.min(eligible.length - 1, idxRoll)];

      var diffTier = Math.max(1, Math.ceil((hooked.reqLv || 1) / 16));
      var rodBonus = Math.min(0.08, (buffs.fishBonus || 0) * 0.0008);
      var critRodBonus = Math.min(0.045, (buffs.fishBonus || 0) * 0.00045);
      fishingMini.active = true;
      fishingMini.spot = spot;
      fishingMini.fish = hooked;
      fishingMini.method = mSpec;
      fishingMini.zoneW = clamp(0.30 - diffTier * 0.02 + Math.min(0.07, fLv * 0.001) + rodBonus, 0.18, 0.42);
      fishingMini.critW = clamp(0.11 - diffTier * 0.007 + Math.min(0.03, fLv * 0.0004) + critRodBonus, 0.065, 0.175);
      fishingMini.cursorSpeed = clamp(0.76 + diffTier * 0.12 - Math.min(0.12, fLv * 0.0015) - Math.min(0.08, (buffs.fishBonus || 0) * 0.0008), 0.65, 1.48);
      fishingMini.cursorPos = 0.05;
      fishingMini.cursorDir = 1;
      fishingMini.progress = 26;
      fishingMini.critHits = 0;
      fishingMini.grace = 0.9;
      fishingMini.flashTimer = 0;
      randomizeFishingTargetZone();

      var hdr = document.getElementById('fish-mg-title');
      if (hdr) hdr.textContent = '🎣 Hooked: ' + hooked.name + ' (Lv ' + hooked.reqLv + ')!';
      var box = document.getElementById('fishing-minigame');
      if (box) box.classList.add('active');
      if (spot) spawnPainterlyBurst(spot.x, spot.y + 0.35, spot.z, '#67e8f9', 8, 1.4);
      playTone(460, 0.12, 'sine', 0.07);
    }

    function cookRawFish(fishId) {
      var RS = window.RpgSystems;
      if (!RS || !RS.FISH_SPECIES) return;
      if ((state.rawFish[fishId] || 0) <= 0) return;
      var fSpec = RS.FISH_SPECIES.find(function (f) { return f.id === fishId; });
      if (!fSpec) return;
      var cLv = (state.skills && state.skills.cooking) ? state.skills.cooking.level : 1;
      state.rawFish[fishId] -= 1;
      if (state.rawFish[fishId] <= 0) delete state.rawFish[fishId];
      var burnChance = cLv < fSpec.cookLv ? Math.min(0.45, (fSpec.cookLv - cLv) * 0.06) : Math.max(0.02, 0.12 - (cLv - fSpec.cookLv) * 0.01);
      if (Math.random() < burnChance) {
        showToast('Burned ' + fSpec.name + ' on the fire! (Cooking Lv ' + fSpec.cookLv + ' prevents)', 2100);
      } else {
        state.cookedFish[fishId] = (state.cookedFish[fishId] || 0) + 1;
        if (!state.equippedFishId) state.equippedFishId = fishId;
        var xpGain = Math.round((fSpec.cookXp || 24) * (1 + (buffs.fishBonus || 0) / 100));
        if (RS.grantSkillXp(state.skills, 'cooking', xpGain)) {
          showToast('Cooking Level Up -> Lv ' + state.skills.cooking.level + '!', 2400);
        }
        advanceQuest('cook', 1, state.realm);
        playTone(640, 0.12, 'triangle', 0.06);
        showToast('Cooked ' + fSpec.name + ' (+' + fSpec.heal + ' HP food)!', 1900);
      }
      saveGame(); updateHUD();
    }

    function getTotalCookedFishCount() {
      var total = 0;
      Object.keys(state.cookedFish || {}).forEach(function (k) { total += (state.cookedFish[k] || 0); });
      return total;
    }

    function getEquippedFishSpec() {
      var RS = window.RpgSystems;
      if (!state.equippedFishId || !RS || !RS.FISH_SPECIES) return null;
      return RS.FISH_SPECIES.find(function (f) { return f.id === state.equippedFishId; }) || null;
    }

    function equipCookedFish(fishId) {
      var RS = window.RpgSystems;
      if (!RS || !RS.FISH_SPECIES) return false;
      var fSpec = RS.FISH_SPECIES.find(function (f) { return f.id === fishId; });
      if (!fSpec) return false;
      state.equippedFishId = fishId;
      playTone(580, 0.10, 'triangle', 0.06);
      showToast('🍽️ Equipped ' + fSpec.name + ' (+' + fSpec.heal + ' HP) for Quick-Eat!', 2200);
      saveGame(); updateHUD();
      return true;
    }

    function eatBestCookedFish() {
      if (!state.running) return;
      if (state.hp >= state.maxHp) { showToast('Already at full HP!'); return; }
      var RS = window.RpgSystems;
      var list = (RS && RS.FISH_SPECIES) ? RS.FISH_SPECIES : [];
      var bestF = null;
      // 1. Prioritize player's equipped cooked fish!
      if (state.equippedFishId && (state.cookedFish[state.equippedFishId] || 0) > 0) {
        bestF = list.find(function (f) { return f.id === state.equippedFishId; }) || null;
      }
      // 2. Fallback to highest-healing available cooked fish if equipped fish ran out
      if (!bestF) {
        for (var i = list.length - 1; i >= 0; i--) {
          if ((state.cookedFish[list[i].id] || 0) > 0) { bestF = list[i]; break; }
        }
      }
      if (!bestF) {
        showToast('No Cooked Fish! Catch fish near water & cook at a Fire Hearth.', 2400);
        return;
      }
      state.cookedFish[bestF.id] -= 1;
      if (state.cookedFish[bestF.id] <= 0) delete state.cookedFish[bestF.id];
      var healAmt = Math.round(bestF.heal * (1 + (buffs.potPower || 0) / 100));
      state.hp = Math.min(state.maxHp, state.hp + healAmt);
      spawnPainterlyBurst(playerPos.x, playerPos.y - 0.5, playerPos.z, '#86efac', 9, 1.4);
      playTone(560, 0.15, 'sine', 0.07);
      spawnFloatText('+' + healAmt + ' HP (' + bestF.name + ')', '#86efac');
      saveGame(); updateHUD();
    }

    function lightWildCampfire(preferLogId) {
      var RS = window.RpgSystems;
      var OM = window.OrganicModels;
      var logs = (RS && RS.LOG_TYPES) ? RS.LOG_TYPES : [];
      var chosen = null;
      if (preferLogId && (state.logsByTier[preferLogId] || 0) > 0) {
        chosen = logs.find(function (l) { return l.id === preferLogId; });
      }
      if (!chosen) {
        for (var i = 0; i < logs.length; i++) {
          if ((state.logsByTier[logs[i].id] || 0) > 0) { chosen = logs[i]; break; }
        }
      }
      if (!chosen && (state.wood || 0) > 0) {
        chosen = logs[0] || { id: 'log_oak', name: 'Oak Log', fmXp: 24 };
      }
      if (!chosen) { showToast('Need at least 1 Log/Wood to kindle a Campfire!'); return false; }
      if ((state.logsByTier[chosen.id] || 0) > 0) state.logsByTier[chosen.id] -= 1;
      if (state.wood > 0) state.wood -= 1;

      var fx = playerPos.x - Math.sin(camYaw) * 2.4;
      var fz = playerPos.z - Math.cos(camYaw) * 2.4;
      var fy = getTerrainHeight(fx, fz);
      var hearthMesh = (OM && OM.buildCampfireHearth) ? OM.buildCampfireHearth(fx, fy, fz) : new THREE.Group();
      if (worldGroup) worldGroup.add(hearthMesh);
      campfires.push({ x: fx, y: fy, z: fz, group: hearthMesh, life: 95 });
      if (RS && RS.grantSkillXp && state.skills) {
        if (RS.grantSkillXp(state.skills, 'firemaking', chosen.fmXp || 24)) {
          showToast('Firemaking Level Up -> Lv ' + state.skills.firemaking.level + '!', 2300);
        }
      }
      playTone(320, 0.2, 'sawtooth', 0.05);
      showToast('Lit Cooking Campfire! Press E to Cook Fish nearby.', 2400);
      saveGame(); updateHUD();
      return true;
    }

    function interactFarmPlot(station) {
      var RS = window.RpgSystems;
      if (!RS || !RS.SEEDS) return;
      var idx = (station.slotIdx || 0) % state.farmSlots.length;
      var slot = state.farmSlots[idx] || {};
      var now = Date.now();
      if (!slot.seedId) {
        openModal('skills', 'farm');
        return;
      }
      var seed = RS.SEEDS.find(function (s) { return s.id === slot.seedId; });
      var elapsed = (now - (slot.plantedAt || now)) / 1000;
      if (elapsed < (seed ? seed.growSec : 180)) {
        var left = Math.ceil((seed ? seed.growSec : 180) - elapsed);
        showToast((seed ? seed.name : 'Herb') + ' growing... ' + formatDurationSec(left) + ' left!', 2200);
        return;
      }
      // Ready to Harvest!
      var qty = seed.minYield + Math.floor(Math.random() * (seed.maxYield - seed.minYield + 1));
      state.herbs[seed.herbId] = (state.herbs[seed.herbId] || 0) + qty;
      var hObj = RS.HERBS.find(function (h) { return h.id === seed.herbId; });
      state.farmSlots[idx] = {};
      if (RS.grantSkillXp(state.skills, 'farming', seed.xpHarvest || 26)) {
        showToast('Farming Level Up -> Lv ' + state.skills.farming.level + '!', 2300);
      }
      advanceQuest('farm', 1, state.realm);
      spawnPainterlyBurst(station.x, station.y + 0.6, station.z, seed.tint || '#4ade80', 12, 1.8);
      playTone(690, 0.16, 'triangle', 0.06);
      showToast('Harvested +' + qty + ' ' + (hObj ? hObj.name : 'Herbs') + '!', 2300);
      saveGame(); updateHUD();
    }

    function castSpell(idx) {
      if (!state.running) return;
      var sp = SPELLS[idx];
      if (!sp || state.cooldowns[idx] > 0) return;
      var cost = Math.max(1, Math.round(sp.cost * (1 - (buffs.manaSave || 0) / 100)));
      if (state.mp < cost) { showToast('Not enough Mana!'); return; }
      state.mp -= cost;
      state.cooldowns[idx] = sp.cd * (1 - (buffs.cdr || 0) / 100);
      if (heroCtrl && heroCtrl.ctrl) heroCtrl.ctrl.setState('Attack', 1.4);
      if (window.CoopNet && window.CoopNet.isConnected()) window.CoopNet.sendEvent('spell', { idx: idx });

      var PA = window.PainterlyArt;
      var OM = window.OrganicModels;

      if (idx === 3) {
        var heal = Math.round(state.maxHp * sp.healPct * (1 + (buffs.spellPower || 0) / 150));
        state.hp = Math.min(state.maxHp, state.hp + heal);
        triggerFlashLight(playerPos.x, playerPos.y - 0.3, playerPos.z, 0x5eead4, 2.0, 0.38);
        spawnPainterlyBurst(playerPos.x, playerPos.y - 0.6, playerPos.z, '#4ade80', 14, 1.8);
        if (window.SoundEngine) window.SoundEngine.spellCast('heal');
        else playTone(620, 0.22, 'sine', 0.08);
        spawnFloatText('+' + heal + ' HP', '#4ade80');
        updateHUD();
        return;
      }

      if (window.SoundEngine) window.SoundEngine.spellCast(idx === 0 ? 'fire' : 'arcane');
      triggerCameraShake(0.14);

      if (idx === 1) {
        // Frost Nova AoE + expanding painterly ice ring
        if (!window.SoundEngine) playTone(540, 0.22, 'triangle', 0.07);
        triggerFlashLight(playerPos.x, playerPos.y - 0.2, playerPos.z, 0x7dd3fc, 2.5, 0.45);
        var ringMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
        var frostRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.15, 28), ringMat);
        frostRing.rotation.x = -Math.PI / 2;
        frostRing.position.set(playerPos.x, getTerrainHeight(playerPos.x, playerPos.z) + 0.16, playerPos.z);
        worldGroup.add(frostRing);
        vfxEffects.push({ mesh: frostRing, mat: ringMat, life: 0.55, maxLife: 0.55, growRate: 15 });
        spawnPainterlyBurst(playerPos.x, playerPos.y - 0.7, playerPos.z, '#7dd3fc', 16, 2.8);

        var hitAny = false;
        for (var i = 0; i < monsters.length; i++) {
          var m = monsters[i];
          if (m.dead) continue;
          if (Math.hypot(m.group.position.x - playerPos.x, m.group.position.z - playerPos.z) <= sp.range) {
            m.slowTimer = 4.5;
            dealDamageToMonster(m, buffs.atk * sp.dmgMult * getRankDmgMult(), true);
            hitAny = true;
          }
        }
        if (!hitAny) showToast('Frost Nova!');
        return;
      }

      // Projectile spell (Fireball / Arcane Bolt) with sculpted organic orb & painterly glow aura
      playTone(idx === 0 ? 220 : 480, 0.14, 'sawtooth', 0.06);
      var colHexStr = idx === 0 ? '#ff6b2b' : '#60a5fa';
      var col = idx === 0 ? 0xff6b2b : 0x60a5fa;
      triggerFlashLight(playerPos.x, playerPos.y - 0.18, playerPos.z, col, 2.3, 0.65);
      var pGroup = new THREE.Group();
      var coreGeo = OM
        ? OM.sculptOrganicGeo(new THREE.IcosahedronGeometry(idx === 0 ? 0.3 : 0.2, 1), 0.06, 4.2, idx + 1.5)
        : new THREE.SphereGeometry(idx === 0 ? 0.3 : 0.2, 8, 6);
      var core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xffe066 : 0xe0f2fe }));
      pGroup.add(core);
      if (PA) {
        var halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: PA.makeGlowSpriteTexture(colHexStr),
          transparent: true,
          opacity: 0.92,
          depthWrite: false
        }));
        var hs = idx === 0 ? 1.5 : 1.05;
        halo.scale.set(hs, hs, 1);
        pGroup.add(halo);
      }
      pGroup.position.set(playerPos.x, playerPos.y - 0.18, playerPos.z);
      var dirX = -Math.sin(camYaw) * Math.cos(camPitch);
      var dirY = Math.sin(camPitch);
      var dirZ = -Math.cos(camYaw) * Math.cos(camPitch);
      worldGroup.add(pGroup);
      projectiles.push({ mesh: pGroup, colorHex: colHexStr, colorNum: col, vx: dirX * 28, vy: dirY * 28, vz: dirZ * 28, dmg: buffs.atk * sp.dmgMult * getRankDmgMult(), life: 1.4, trailT: 0 });
    }

    function usePotion() {
      if (!state.running) return;
      if (state.potions <= 0) { showToast('No Health Potions!'); return; }
      if (state.hp >= state.maxHp) { showToast('Already at full HP!'); return; }
      state.potions -= 1;
      var heal = Math.round(state.maxHp * 0.45 * (1 + (buffs.potPower || 0) / 100));
      state.hp = Math.min(state.maxHp, state.hp + heal);
      spawnPainterlyBurst(playerPos.x, playerPos.y - 0.5, playerPos.z, '#4ade80', 10, 1.5);
      playTone(580, 0.18, 'sine', 0.07);
      spawnFloatText('+' + heal + ' HP', '#4ade80');
      saveGame();
      updateHUD();
    }

    function performGatherOrInteract() {
      if (!state.running) return;
      if (isNearActiveClueDig()) { performClueDig(); return; }
      if (nearestLoot) { collectLootDrop(nearestLoot); return; }
      if (nearestInteract === 'buyer') { openModal('buyer'); return; }
      if (nearestInteract === 'blacksmith') { openModal('forge'); return; }
      if (nearestInteract === 'portal') { openModal('realms'); return; }
      if (nearestInteract && typeof nearestInteract === 'object') {
        if (nearestInteract.kind === 'gate') { triggerRaidGate(nearestInteract.gate); return; }
        if (nearestInteract.kind === 'waystone') {
          state.discoveredWaystones[nearestInteract.poi.id] = true;
          saveGame();
          openModal('map');
          return;
        }
        if (nearestInteract.kind === 'npc') { openNpcDialogueModal(nearestInteract.npc); return; }
        if (nearestInteract.kind === 'stall') { openStallModal(nearestInteract.station); return; }
        if (nearestInteract.kind === 'shrine') {
          state.prayer = state.maxPrayer;
          state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.25));
          state.mp = Math.min(state.maxMp, state.mp + Math.round(state.maxMp * 0.25));
          spawnPainterlyBurst(nearestInteract.station.x, nearestInteract.station.y + 1.8, nearestInteract.station.z, '#67e8f9', 16, 2.2);
          playTone(740, 0.22, 'sine', 0.08);
          showToast('Prayed at Shrine: Spirit, HP & Mana Restored!', 2300);
          saveGame(); updateHUD();
          return;
        }
        if (nearestInteract.kind === 'hearth' || nearestInteract.kind === 'campfire') {
          openModal('skills', 'cook');
          return;
        }
        if (nearestInteract.kind === 'farm') {
          interactFarmPlot(nearestInteract.station);
          return;
        }
        if (nearestInteract.kind === 'fish') {
          catchFishAtSpot(nearestInteract.spot);
          return;
        }
      }

      if (activeStreamedWorld && activeStreamedWorld.activeFishingSpots) {
        var fspots = activeStreamedWorld.activeFishingSpots;
        for (var fi = 0; fi < fspots.length; fi++) {
          if (Math.hypot(fspots[fi].x - playerPos.x, fspots[fi].z - playerPos.z) < 6.4) {
            catchFishAtSpot(fspots[fi]);
            return;
          }
        }
      }

      if (activeStreamedWorld && activeStreamedWorld.activeChunkOres) {
        var ores = activeStreamedWorld.activeChunkOres;
        for (var oi = 0; oi < ores.length; oi++) {
          var ore = ores[oi];
          if (ore.active && Math.hypot(ore.x - playerPos.x, ore.z - playerPos.z) < 5.2) {
            mineOreVein(ore);
            return;
          }
        }
      }

      for (var i = 0; i < gatherNodes.length; i++) {
        var gn = gatherNodes[i];
        if (!gn.active) continue;
        if (Math.hypot(gn.x - playerPos.x, gn.z - playerPos.z) < 4.5) {
          gn.active = false; gn.respawn = 35; gn.group.visible = false;
          if (gn.kind === 'ore') {
            var bp = getBestToolTier('pickaxe');
            if (bp.tier < 0) {
              gn.active = true; gn.respawn = 0; gn.group.visible = true;
              showToast('Need a Pickaxe in Bag or Hands to mine Ore!');
              return;
            }
            state.ore = (state.ore || 0) + 1;
            advanceQuest('mine', 1, state.realm);
          }
          var g = Math.round((12 + state.realm * 8) * (1 + (buffs.goldFind || 0) / 100));
          var xp = Math.round((14 + state.realm * 7) * (1 + (buffs.xpGain || 0) / 100));
          state.gold += g; state.xp += xp;
          if (Math.random() < 0.35) state.potions += 1;
          spawnPainterlyBurst(gn.x, gn.y + 0.6, gn.z, gn.kind === 'crystal' ? REALMS[state.realm].accent : '#ffe066', 10, 1.8);
          playTone(680, 0.12, 'triangle', 0.06);
          spawnFloatText('+' + g + 'g +' + xp + ' XP', '#7ef7a5');
          checkLevelUp(); saveGame(); updateHUD();
          return;
        }
      }

      // If next to a tree, chop it!
      for (var t = 0; t < trees.length; t++) {
        var tr = trees[t];
        if (!tr.felled && Math.hypot(tr.x - playerPos.x, tr.z - playerPos.z) < 5.2) { chopTree(tr); return; }
      }
      showToast('Nothing in range to interact or gather');
    }

    /* Dynamic Map-Wide Monster Ecology: recycles distant unprovoked roaming monsters ahead of the player so EVERY corner of all 10 maps stays populated! */
    var ecologyTimer = 0;
    function maintainNearbyMonsters(dt) {
      if (!state.running || !monsters.length) return;
      ecologyTimer -= dt;
      if (ecologyTimer > 0) return;
      ecologyTimer = 2.0;

      // Skip relocating monsters right into safe settlement centers
      var pois = (window.WorldEngine && window.WorldEngine.getPoiSpecs) ? window.WorldEngine.getPoiSpecs(state.realm) : [];
      var nearCount = 0;
      var farPool = [];
      for (var i = 0; i < monsters.length; i++) {
        var m = monsters[i];
        if (!m || !m.group || !m.def) continue;
        var d = Math.hypot(m.group.position.x - playerPos.x, m.group.position.z - playerPos.z);
        if (!m.dead && d < 125) nearCount++;
        else if (!m.dead && !m.provoked && !m.def.namedBoss && !m.def.isMimic && !m.raidGateId && d > 260) {
          farPool.push(m);
        }
      }
      var targetNear = 9;
      var need = Math.min(farPool.length, Math.max(0, targetNear - nearCount));
      for (var k = 0; k < need; k++) {
        var rm = farPool[Math.floor(Math.random() * farPool.length)];
        var idxRm = farPool.indexOf(rm);
        if (idxRm >= 0) farPool.splice(idxRm, 1);
        var ang = Math.random() * Math.PI * 2;
        var dist = 48 + Math.random() * 68;
        var tx = clamp(playerPos.x + Math.cos(ang) * dist, -WORLD_HALF + 28, WORLD_HALF - 28);
        var tz = clamp(playerPos.z + Math.sin(ang) * dist, -WORLD_HALF + 28, WORLD_HALF - 28);
        var inTown = false;
        for (var p = 0; p < pois.length; p++) {
          if (Math.hypot(tx - pois[p].x, tz - pois[p].z) < (pois[p].r || 24) + 18) { inTown = true; break; }
        }
        if (inTown) continue;
        var dry = findNearestDryMonsterPos(tx, tz, 64);
        if (!isDryMonsterPos(dry.x, dry.z)) continue;
        rm.homeX = dry.x; rm.homeZ = dry.z;
        rm.wanderX = dry.x; rm.wanderZ = dry.z;
        rm.group.position.set(dry.x, getTerrainHeight(dry.x, dry.z), dry.z);
      }
    }

    /* ==================== GAME LOOP ==================== */
    function updateGame(dt) {
      if (!scene || !camera) return;
      animTime += dt;
      grassUniforms.uTime.value = animTime;
      var RS = window.RpgSystems;
      if (state.running) {
        updateFishingMinigame(dt);
        maintainNearbyMonsters(dt);
      }

      function applyPlayerIncomingHit(rawAtk, attackerM, canParry, atkKind) {
        var heroLv = state.level || 1;
        var attLv = (attackerM && attackerM.def && attackerM.def.level) ? attackerM.def.level : 1;
        var aGap = attLv - heroLv;
        var isApexAtt = !!(attackerM && attackerM.def && (attackerM.def.realm === REALMS.length - 1 || state.realm === REALMS.length - 1));
        var effDodge = (buffs.dodge || 0) * (aGap >= 25 ? 0.2 : (isApexAtt ? 0.65 : 1.0));
        if (state.dashTimer > 0 || Math.random() * 100 < effDodge) {
          spawnFloatText(state.dashTimer > 0 ? 'EVADE!' : 'DODGE', '#7ef7a5');
          return;
        }
        if (canParry && state.blocking && (animTime - (state.blockStartAt || 0)) <= 0.34) {
          if (aGap >= 25) {
            spawnFloatText('GUARD CRUSHED!', '#f97316');
          } else {
            state.parryEmpowered = true;
            if (attackerM) attackerM.stunTimer = Math.max(attackerM.stunTimer || 0, isApexAtt ? 0.85 : 1.65);
            playTone(880, 0.14, 'triangle', 0.085);
            spawnPainterlyBurst(playerPos.x, playerPos.y - 0.5, playerPos.z, '#38bdf8', 12, 2.2);
            spawnFloatText('PARRY!', '#38bdf8');
            return;
          }
        }
        var incoming = Math.max(1, rawAtk - (buffs.armor || 0) * (aGap >= 25 ? 0.25 : 0.55));
        if (aGap > 10) {
          incoming *= 1 + Math.min(4.5, (aGap - 10) * 0.045);
        }
        // Original Protection Prayers
        if (state.activePrayers && state.prayer > 0.5) {
          var prayCap = aGap >= 25 ? 0.82 : 1.0;
          if (atkKind === 'ranged' && state.activePrayers.p_wards) incoming *= (0.50 + (1 - prayCap) * 1.4);
          else if (atkKind === 'boss' && state.activePrayers.p_bulwark) incoming *= (0.45 + (1 - prayCap) * 1.6);
          else if (atkKind === 'melee' && state.activePrayers.p_steel) incoming *= (0.55 + (1 - prayCap) * 1.3);
        }
        if (state.blocking) {
          var effBlock = (buffs.blockGuard || 45) * (aGap >= 30 ? 0.35 : (aGap > 10 ? 0.7 : 1.0));
          incoming *= Math.max(0.15, 1 - effBlock / 100);
        }
        incoming = Math.max(1, Math.round(incoming));
        state.hp -= incoming;
        flashDamage();
        spawnFloatText('-' + incoming, '#ff6b6b');
        if (attackerM && !attackerM.dead && (buffs.thorns || 0) > 0) {
          var reflRaw = incoming * buffs.thorns / 100;
          if (aGap > 8) reflRaw *= 1 / (1 + Math.pow((aGap - 8) / 10, 2.2));
          if (isApexAtt) reflRaw *= 0.55;
          var reflCap = Math.max(1, Math.round((buffs.atk || 10) * 1.5));
          var refl = Math.min(reflCap, Math.max(1, Math.round(reflRaw)));
          attackerM.hp -= refl;
          if (attackerM.hp <= 0) killMonster(attackerM);
        }
        if (state.hp <= 0) {
          if (activeGateChallenge) {
            failSystemGateChallenge('Defeated in ' + activeGateChallenge.rank + ' Gate Challenge');
          } else {
            state.hp = state.maxHp; state.mp = state.maxMp; state.prayer = state.maxPrayer;
            playerPos.x = 0; playerPos.z = 7.5; playerPos.y = getTerrainHeight(0, 7.5) + 1.75;
            seizeRandomNonPetItemToDeath('Defeated in combat');
          }
        }
      }

      function stepEnvironmentFX() {
        if (waterMat && waterMat.normalMap) {
          waterMat.normalMap.offset.x = (waterMat.normalMap.offset.x + dt * 0.028) % 1;
          waterMat.normalMap.offset.y = (waterMat.normalMap.offset.y + dt * 0.016) % 1;
        }
        for (var li = 0; li < landmarks.length; li++) {
          var lm = landmarks[li];
          if (lm.kind === 'windmill' && lm.mesh && lm.mesh.userData && lm.mesh.userData.rotor) {
            lm.mesh.userData.rotor.rotation.z += dt * 0.45;
          }
        }
        // Flicker wild campfires & age out expired fires
        for (var cf = campfires.length - 1; cf >= 0; cf--) {
          var fire = campfires[cf];
          fire.life -= dt;
          if (fire.group && fire.group.userData && fire.group.userData.flame) {
            fire.group.userData.flame.scale.set(1, 0.85 + Math.sin(animTime * 12 + cf) * 0.2, 1);
          }
          if (fire.life <= 0) {
            if (fire.group && worldGroup) worldGroup.remove(fire.group);
            campfires.splice(cf, 1);
          }
        }
        // Update 3D Farm Soil Plot growth visuals dynamically
        if (activeStreamedWorld && activeStreamedWorld.activeStations && RS && RS.SEEDS) {
          var stList = activeStreamedWorld.activeStations;
          var nowMs = Date.now();
          for (var fsi = 0; fsi < stList.length; fsi++) {
            var fst = stList[fsi];
            if (fst.kind !== 'farm' || !fst.group || !fst.group.userData || !fst.group.userData.setCropVisual) continue;
            var fSlot = state.farmSlots[(fst.slotIdx || 0) % state.farmSlots.length] || {};
            var nextStage = 0, nextTint = '#4ade80';
            if (fSlot.seedId) {
              var sMeta = RS.SEEDS.find(function (s) { return s.id === fSlot.seedId; });
              var gSec = sMeta ? sMeta.growSec : 20;
              var el = (nowMs - (fSlot.plantedAt || nowMs)) / 1000;
              nextStage = el >= gSec ? 3 : (el >= gSec * 0.5 ? 2 : 1);
              if (sMeta && sMeta.tint) nextTint = sMeta.tint;
            }
            if (fst.lastVisStage !== nextStage || fst.lastSeedId !== (fSlot.seedId || '')) {
              fst.lastVisStage = nextStage;
              fst.lastSeedId = fSlot.seedId || '';
              fst.group.userData.setCropVisual(nextStage, nextTint);
            }
          }
        }
        if (buyerNpc && buyerNpc.userData && buyerNpc.userData.animCtrl) buyerNpc.userData.animCtrl.update(dt, false, 1.0);
        if (blacksmithNpc && blacksmithNpc.ctrl) blacksmithNpc.ctrl.update(dt, false, 1.0);
        if (poolLights.portal) poolLights.portal.intensity = 1.2 + Math.sin(animTime * 2.8) * 0.28;
        for (var lpi = 0; lpi < poolLights.lanterns.length; lpi++) {
          var pl = poolLights.lanterns[lpi];
          if (state.realm === 0) pl.intensity = 1.12 + Math.sin(animTime * 7.5 + lpi * 2.1) * 0.14;
        }
        if (poolLights.flash) {
          if (projectiles.length > 0) {
            var leadP = projectiles[projectiles.length - 1];
            poolLights.flash.position.copy(leadP.mesh.position);
            if (leadP.colorNum) poolLights.flash.color.setHex(leadP.colorNum);
            poolLights.flash.intensity = 2.2;
          } else if (poolLights.flashTimer > 0) {
            poolLights.flashTimer = Math.max(0, poolLights.flashTimer - dt);
            poolLights.flash.intensity = clamp(poolLights.flashTimer * 6.5, 0, 2.4);
          } else {
            poolLights.flash.intensity = 0;
          }
        }
      }

      function stepVillagerNpcs() {
        for (var vi = 0; vi < villagerNpcs.length; vi++) {
          var v = villagerNpcs[vi];
          if (!v || !v.ref || !v.ref.group) continue;
          var vx0 = v.ref.group.position.x, vz0 = v.ref.group.position.z;
          var pdx = playerPos.x - vx0, pdz = playerPos.z - vz0;
          var pDist = Math.hypot(pdx, pdz);
          v.moving = false;
          var vTurn = 0;
          if (state.running && pDist < 3.8) {
            // Pause & turn cordially toward nearby Hero
            vTurn = smoothYawTowards(v.ref.group, Math.atan2(pdx, pdz), dt, 7.5);
          } else if (v.waypoints && v.waypoints.length > 1) {
            if (v.waitTimer > 0) {
              v.waitTimer -= dt;
            } else {
              var wp = v.waypoints[v.wpIdx];
              var wx = wp[0] - vx0, wz = wp[1] - vz0;
              var wd = Math.hypot(wx, wz);
              if (wd < 0.55) {
                v.wpIdx = (v.wpIdx + 1) % v.waypoints.length;
                v.waitTimer = 1.4 + (vi % 3) * 0.7;
              } else {
                var wantX = vx0 + (wx / wd) * 1.95 * dt;
                var wantZ = vz0 + (wz / wd) * 1.95 * dt;
                if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
                  var vRes = activeStreamedWorld.resolveCollision(wantX, wantZ, 0.48);
                  wantX = vRes.x; wantZ = vRes.z;
                }
                var movedD = Math.hypot(wantX - vx0, wantZ - vz0);
                if (movedD < 0.008) {
                  // Blocked by building/wall/tree — advance cleanly to next waypoint instead of clipping!
                  v.wpIdx = (v.wpIdx + 1) % v.waypoints.length;
                  v.waitTimer = 0.6;
                } else {
                  v.ref.group.position.x = wantX;
                  v.ref.group.position.z = wantZ;
                  vTurn = smoothYawTowards(v.ref.group, Math.atan2(wantX - vx0, wantZ - vz0), dt, 6.8);
                  v.moving = true;
                }
              }
            }
          }
          v.ref.group.position.y = getTerrainHeight(v.ref.group.position.x, v.ref.group.position.z);
          if (v.ref.ctrl) v.ref.ctrl.update(dt, v.moving, 0.78, vTurn);
        }
      }

      function stepGuards(allowCombat) {
        for (var gi = 0; gi < guards.length; gi++) {
          var g = guards[gi];
          if (!g || !g.ref || !g.ref.group) continue;
          if (g.attackCd > 0) g.attackCd = Math.max(0, g.attackCd - dt);
          var gx = g.ref.group.position.x, gz = g.ref.group.position.z;
          g.moving = false;
          var gTurn = 0;

          var targetM = null, bestMD = 13.5;
          if (allowCombat) {
            for (var mi = 0; mi < monsters.length; mi++) {
              var mm = monsters[mi];
              if (mm.dead || mm.def.temperament === 'passive') continue;
              if (mm.def.temperament === 'neutral' && !mm.provoked) continue;
              var md = Math.hypot(mm.group.position.x - gx, mm.group.position.z - gz);
              if (md < bestMD) { bestMD = md; targetM = mm; }
            }
          }

          if (targetM) {
            var dx = targetM.group.position.x - gx, dz = targetM.group.position.z - gz;
            var dist = Math.max(0.01, Math.hypot(dx, dz));
            gTurn = smoothYawTowards(g.ref.group, Math.atan2(dx, dz), dt, 10.5);
            if (dist > 2.3) {
              var gnx = gx + (dx / dist) * 4.4 * dt;
              var gnz = gz + (dz / dist) * 4.4 * dt;
              if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
                var gRes = activeStreamedWorld.resolveCollision(gnx, gnz, 0.52);
                gnx = gRes.x; gnz = gRes.z;
              }
              g.ref.group.position.x = gnx;
              g.ref.group.position.z = gnz;
              g.moving = Math.hypot(gnx - gx, gnz - gz) > 0.01;
            } else if (g.attackCd <= 0) {
              g.attackCd = 1.25;
              if (g.ref.ctrl) g.ref.ctrl.setState('Attack', 1.25);
              var gdmg = 16 + state.realm * 12;
              targetM.hp -= gdmg;
              targetM.hitFlash = 0.12;
              spawnPainterlyBurst(targetM.group.position.x, targetM.group.position.y + 1.0, targetM.group.position.z, '#fde047', 5, 1.8);
              if (targetM.hp <= 0) killMonster(targetM);
            }
          } else if (g.waypoints && g.waypoints.length) {
            if (g.waitTimer > 0) {
              g.waitTimer -= dt;
            } else {
              var wp = g.waypoints[g.wpIdx];
              var wx = wp[0] - gx, wz = wp[1] - gz;
              var wd = Math.hypot(wx, wz);
              if (wd < 0.55) {
                g.wpIdx = (g.wpIdx + 1) % g.waypoints.length;
                g.waitTimer = 0.9 + (gi % 3) * 0.4;
              } else {
                var gwx = gx + (wx / wd) * 2.75 * dt;
                var gwz = gz + (wz / wd) * 2.75 * dt;
                if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
                  var gwRes = activeStreamedWorld.resolveCollision(gwx, gwz, 0.52);
                  gwx = gwRes.x; gwz = gwRes.z;
                }
                if (Math.hypot(gwx - gx, gwz - gz) < 0.008) {
                  g.wpIdx = (g.wpIdx + 1) % g.waypoints.length;
                  g.waitTimer = 0.5;
                } else {
                  g.ref.group.position.x = gwx;
                  g.ref.group.position.z = gwz;
                  gTurn = smoothYawTowards(g.ref.group, Math.atan2(gwx - gx, gwz - gz), dt, 7.5);
                  g.moving = true;
                }
              }
            }
          }
          g.ref.group.position.y = getTerrainHeight(g.ref.group.position.x, g.ref.group.position.z);
          if (g.ref.ctrl) g.ref.ctrl.update(dt, g.moving, targetM ? 1.18 : 0.88, gTurn);
        }
      }

      if (!state.running) {
        titleAngle += dt * 0.18;
        var tx = Math.sin(titleAngle) * 19, tz = Math.cos(titleAngle) * 19;
        var ty = 7.5;
        camera.position.set(tx, ty, tz);
        var dx = -tx, dy = 1.6 - ty, dz = -4 - tz;
        camera.rotation.order = 'YXZ';
        camera.rotation.y = Math.atan2(-dx, -dz);
        camera.rotation.x = Math.atan2(dy, Math.hypot(dx, dz));
        camera.rotation.z = 0;
        if (portalMesh && portalMesh.userData.disc) portalMesh.userData.disc.rotation.z += dt * 1.4;
        if (heroCtrl && heroCtrl.ctrl) heroCtrl.ctrl.update(dt, false, 1.0);
        if (weaponRig) weaponRig.visible = false;
        stepGuards(false);
        stepVillagerNpcs();
        stepEnvironmentFX();
        renderer.render(scene, camera);
        return;
      }

      // Tactile AA combat hit-stop (brief 18-45ms impact freeze on sword/crit hits)
      if (hitStopTimer > 0) {
        hitStopTimer = Math.max(0, hitStopTimer - dt);
        dt *= 0.08;
      }

      // Cooldowns, combo decay, regen, active potion buffs & Prayer Spirit drain
      state.hp = Math.min(state.maxHp, state.hp + (buffs.hpRegen || 0) * dt);
      state.mp = Math.min(state.maxMp, state.mp + (buffs.mpRegen || 0) * dt);
      if (state.activeBuffs) {
        var bExpired = false;
        Object.keys(state.activeBuffs).forEach(function (bk) {
          if (state.activeBuffs[bk] > 0) {
            state.activeBuffs[bk] = Math.max(0, state.activeBuffs[bk] - dt);
            if (state.activeBuffs[bk] <= 0) bExpired = true;
          }
        });
        if (bExpired) recomputeBuffs();
      }
      if (RS && RS.PRAYERS && state.activePrayers) {
        var drainTot = 0;
        for (var pi3 = 0; pi3 < RS.PRAYERS.length; pi3++) {
          var pDef = RS.PRAYERS[pi3];
          if (state.activePrayers[pDef.id]) drainTot += pDef.drain;
        }
        if (drainTot > 0) {
          drainTot *= Math.max(0.25, 1 - (buffs.prayerSave || 0) / 100);
          state.prayer = Math.max(0, state.prayer - drainTot * dt);
          if (state.prayer <= 0) {
            state.activePrayers = {};
            recomputeBuffs();
            showToast('Prayer Spirit depleted! Pray at a City Shrine to recharge.', 2400);
          }
        }
      }
      if (state.attackCd > 0) state.attackCd = Math.max(0, state.attackCd - dt);
      if (state.cleaveCd > 0) state.cleaveCd = Math.max(0, state.cleaveCd - dt);
      if (state.dashCd > 0) state.dashCd = Math.max(0, state.dashCd - dt);
      if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);
      if (comboResetTimer > 0) {
        comboResetTimer -= dt;
        if (comboResetTimer <= 0) state.comboStep = 0;
      }

      // Spell cooldown loop & overlay updates
      for (var s = 0; s < SPELLS.length; s++) {
        if (state.cooldowns[s] > 0) state.cooldowns[s] = Math.max(0, state.cooldowns[s] - dt);
        var cdEl = document.getElementById('scd-' + s);
        var sb = cdEl ? cdEl.parentNode : null;
        if (cdEl && sb) {
          if (state.cooldowns[s] > 0) {
            sb.classList.add('on-cd');
            cdEl.textContent = state.cooldowns[s].toFixed(1);
          } else {
            sb.classList.remove('on-cd');
            cdEl.textContent = '';
          }
        }
      }

      // Fluid Movement (Smooth Velocity Acceleration + Right-Side Walk & Look Steering + Inertial Camera)
      if (Math.abs(camYawVel) > 0.0001 || Math.abs(camPitchVel) > 0.0001) {
        camYaw += camYawVel * dt;
        camPitch = clamp(camPitch + camPitchVel * dt, -0.92, 0.72);
        var damp = Math.exp(-11.5 * dt);
        camYawVel *= damp;
        camPitchVel *= damp;
      }

      var mx = joyVec.x, mz = joyVec.y;
      if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      var mLen = Math.hypot(mx, mz);
      if (mLen > 1) { mx /= mLen; mz /= mLen; }

      // Left joystick gently steers camera when walking one-handed; yields cleanly to right-thumb look drag
      if (joyTouchId !== null && lookTouchId === null && Math.abs(joyVec.x) > 0.22) {
        camYaw -= joyVec.x * dt * 1.15;
      }

      var isRunningNow = (state.runningMode !== false) || !!(keys['ShiftLeft'] || keys['ShiftRight']);
      var baseSpd = isRunningNow ? 10.8 : 5.5;
      var moveSpd = baseSpd * (1 + (buffs.moveSpeed || 0) / 100) * (state.blocking ? 0.62 : 1);
      var sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
      var targetVx = (mx * cosY + mz * sinY) * moveSpd;
      var targetVz = (-mx * sinY + mz * cosY) * moveSpd;

      // Smooth velocity acceleration & braking for fluid feel
      var accelRate = mLen > 0.05 ? 12.5 : 14.5;
      var blend = 1 - Math.exp(-accelRate * dt);
      moveVelX += (targetVx - moveVelX) * blend;
      moveVelZ += (targetVz - moveVelZ) * blend;
      var vx = moveVelX, vz = moveVelZ;
      var curSpeed = Math.hypot(vx, vz);

      var nextPx = clamp(playerPos.x + vx * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
      var nextPz = clamp(playerPos.z + vz * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
      if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
        var resolved = activeStreamedWorld.resolveCollision(nextPx, nextPz, 0.58);
        nextPx = resolved.x;
        nextPz = resolved.z;
      }
      playerPos.x = nextPx;
      playerPos.z = nextPz;

      playerVel.y -= 24 * dt;
      playerPos.y += playerVel.y * dt;
      // 5-point foot footprint sampling prevents boots/legs from clipping into steep slopes or creek banks!
      var footC = getTerrainHeight(playerPos.x, playerPos.z);
      var footFoot = Math.max(
        footC,
        getTerrainHeight(playerPos.x + 0.28, playerPos.z),
        getTerrainHeight(playerPos.x - 0.28, playerPos.z),
        getTerrainHeight(playerPos.x, playerPos.z + 0.28),
        getTerrainHeight(playerPos.x, playerPos.z - 0.28)
      );
      var waterFloorY = (window.WorldEngine && window.WorldEngine.getWaterLevel)
        ? (window.WorldEngine.getWaterLevel(state.realm) - 0.32)
        : -99;
      var footY = Math.max(footC + Math.min(0.22, footFoot - footC), waterFloorY);
      if (!isFinite(footY)) footY = 0;
      var groundY = footY + 1.75;
      if (!isFinite(playerPos.y) || playerPos.y <= groundY) {
        playerPos.y = groundY;
        playerVel.y = 0;
        grounded = true;
      } else if (grounded && playerVel.y <= 0 && (playerPos.y - groundY) < 0.52) {
        // Stay smoothly planted when striding downhill instead of micro-falling
        playerPos.y = groundY;
        playerVel.y = 0;
      }

      // Stream world chunks & animate stations/fishing spots around Hero
      if (activeStreamedWorld) activeStreamedWorld.updateStreaming(playerPos.x, playerPos.z, dt, animTime);
      if (skyDomeGroup) skyDomeGroup.position.set(playerPos.x, 0, playerPos.z);

      // Camera: Fluid 3rd-Person Action-RPG Shoulder Follow vs 1st-Person Classic
      var is3P = state.cameraMode !== 'first';
      if (heroCtrl && heroCtrl.group) {
        heroCtrl.group.visible = is3P;
        heroCtrl.group.position.set(playerPos.x, playerPos.y - 1.75, playerPos.z);
        var desiredHeroYaw = (curSpeed > 0.35 && state.slashAnim <= 0 && !state.blocking)
          ? Math.atan2(vx, vz)
          : (camYaw + Math.PI);
        var heroTurnRate = smoothYawTowards(heroCtrl.group, desiredHeroYaw, dt, 12.0);
        if (heroCtrl.ctrl) {
          var heroMoveFactor = curSpeed > 0.35 ? clamp(curSpeed / 6.4, 0.58, 1.75) : 1.0;
          heroCtrl.ctrl.update(dt, curSpeed > 0.35, heroMoveFactor, heroTurnRate);
        }
        if (heroCtrl.slashTrailMat) {
          heroCtrl.slashTrailMat.opacity = state.slashAnim > 0 ? Math.sin(state.slashAnim * Math.PI) * 0.85 : 0;
        }
      }

      if (is3P) {
        if (weaponRig) weaponRig.visible = false;
        var camDist = 4.45;
        var pClamp = clamp(camPitch, -0.78, 0.52);
        var camX = playerPos.x + Math.sin(camYaw) * Math.cos(pClamp) * camDist + Math.cos(camYaw) * 0.42;
        var camZ = playerPos.z + Math.cos(camYaw) * Math.cos(pClamp) * camDist - Math.sin(camYaw) * 0.42;
        var rawCamY = (playerPos.y - 1.75) + 2.12 - Math.sin(pClamp) * camDist;
        var camMinY = getTerrainHeight(camX, camZ) + 0.72;
        var goalY = Math.max(rawCamY, camMinY);
        if (!smoothCamPos || Math.hypot(smoothCamPos.x - camX, smoothCamPos.z - camZ) > 12) {
          smoothCamPos = { x: camX, y: goalY, z: camZ };
        } else {
          var cf = 1 - Math.exp(-16 * dt);
          smoothCamPos.x += (camX - smoothCamPos.x) * cf;
          smoothCamPos.y += (goalY - smoothCamPos.y) * cf;
          smoothCamPos.z += (camZ - smoothCamPos.z) * cf;
        }
        camera.position.set(smoothCamPos.x, smoothCamPos.y, smoothCamPos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = camYaw;
        camera.rotation.x = camPitch;
        camera.rotation.z = 0;
      } else {
        if (weaponRig) weaponRig.visible = true;
        camera.position.set(playerPos.x, playerPos.y, playerPos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = camYaw;
        camera.rotation.x = camPitch;
        camera.rotation.z = 0;
      }

      // Smooth decaying combat camera shake / recoil
      if (camShake > 0.002) {
        var sk = camShake * camShake * 0.45;
        camera.position.x += (Math.random() - 0.5) * sk;
        camera.position.y += (Math.random() - 0.5) * sk * 0.85;
        camera.rotation.x += (Math.random() - 0.5) * sk * 0.18;
        camShake = Math.max(0, camShake - dt * 2.8);
      } else {
        camShake = 0;
      }

      // Surface-aware 3D footsteps (bridge wood, cobblestone plaza, water splash, sand/snow, grass)
      var nearSettlement = false;
      if (window.WorldEngine && window.WorldEngine.getPoiSpecs) {
        var rPois = window.WorldEngine.getPoiSpecs(state.realm) || [];
        for (var spI = 0; spI < rPois.length; spI++) {
          if (Math.hypot(playerPos.x - rPois[spI].x, playerPos.z - rPois[spI].z) < (rPois[spI].r || 24) + 12) {
            nearSettlement = true; break;
          }
        }
      }
      if (state.realm === 0 && Math.hypot(playerPos.x, playerPos.z) < 34) nearSettlement = true;
      if (window.SoundEngine && grounded && curSpeed > 1.25) {
        var stepSurf = 'grass';
        var onBr = window.WorldEngine && window.WorldEngine.getBridgeDeckElevation && window.WorldEngine.getBridgeDeckElevation(playerPos.x, playerPos.z, state.realm);
        if (onBr) stepSurf = 'wood';
        else if (footC < getRealmWaterLevel() + 0.14) stepSurf = 'water';
        else if (nearSettlement) stepSurf = 'stone';
        else if (state.realm === 2) stepSurf = 'sand';
        else if (state.realm === 3) stepSurf = 'snow';
        window.SoundEngine.footstep(stepSurf, isRunningNow);
      }

      // Dynamic Day / Night cycle progression & cinematic golden-hour atmospheric lighting
      state.worldTime = ((typeof state.worldTime === 'number' && isFinite(state.worldTime) ? state.worldTime : 0.16) + dt / DAY_CYCLE_SECONDS) % 1.0;
      var phaseInfo = getDayPhaseInfo();
      if (window.SoundEngine) window.SoundEngine.setBiome(state.realm, phaseInfo.isNight, nearSettlement);
      if (phaseInfo.isNight !== lastNightState) {
        lastNightState = phaseInfo.isNight;
        if (phaseInfo.isNight) {
          showToast('🌙 Nightfall descends — Monsters are harder to kill & drops slightly increase!', 3800);
          playTone(196, 0.28, 'sine', 0.06);
        } else {
          showToast('☀️ Dawn breaks — The nocturnal frenzy subsides.', 3000);
          playTone(523, 0.2, 'triangle', 0.06);
        }
      }
      var curRealm = REALMS[state.realm] || REALMS[0];
      var nf = phaseInfo.nightFactor;
      // Golden-hour factor peaks smoothly at dawn & sunset transitions (nf around 0.25..0.65)
      var goldenFactor = Math.max(0, 1 - Math.abs(nf - 0.38) / 0.36);
      if (skyDomeGroup && skyDomeGroup.userData && skyDomeGroup.userData.setNightBlend) {
        skyDomeGroup.userData.setNightBlend(nf);
      }
      if (sunLight && sunLight.target) {
        var sunAng = state.worldTime * Math.PI * 2;
        var sunY = 26 + Math.max(-10, Math.sin(sunAng) * 28);
        sunLight.position.set(playerPos.x + Math.cos(sunAng) * 40, playerPos.y + Math.max(18, sunY), playerPos.z + 30);
        sunLight.target.position.set(playerPos.x, playerPos.y - 1.75, playerPos.z);
        sunLight.intensity = (1.34 + goldenFactor * 0.18) * phaseInfo.sunMult;
        var dayToNightSun = lerpColorHex(0xfff2d6, 0x6f86c8, nf);
        sunLight.color.setHex(lerpColorHex(dayToNightSun, 0xff9b4a, goldenFactor * 0.58));
      }
      if (hemiLight) {
        hemiLight.intensity = 0.90 * phaseInfo.hemiMult;
        var baseSkyHex = parseInt(String(curRealm.sky || '#87ceeb').replace('#', ''), 16) || 0x87ceeb;
        var skyTint = lerpColorHex(baseSkyHex, 0xffb878, goldenFactor * 0.28);
        hemiLight.color.setHex(lerpColorHex(skyTint, 0x1b2546, nf * 0.84));
      }
      if (scene && scene.fog) {
        var baseFogHex = parseInt(String(curRealm.fog || '#a9cde0').replace('#', ''), 16) || 0xa9cde0;
        var fogWarm = lerpColorHex(baseFogHex, 0xd99b6a, goldenFactor * 0.34);
        var dynFogHex = lerpColorHex(fogWarm, 0x0d1328, nf * 0.84);
        scene.fog.color.setHex(dynFogHex);
        if (scene.background && scene.background.setHex) scene.background.setHex(dynFogHex);
      }
      if (poolLights.lanterns && poolLights.lanterns.length >= 2) {
        var lanternBase = (nearSettlement ? 1.35 : 0.45) + nf * (nearSettlement ? 2.1 : 1.15);
        for (var li = 0; li < poolLights.lanterns.length; li++) {
          var flk = 0.92 + Math.sin(animTime * (5.2 + li * 1.3) + li * 2.1) * 0.08;
          poolLights.lanterns[li].intensity = gfxQuality === 'fast' ? 0 : (lanternBase * flk);
          if (state.realm !== 0 && nearSettlement) {
            var aOff = li * (Math.PI * 0.5) + 0.4;
            var lx = playerPos.x + Math.cos(aOff) * 9.5;
            var lz = playerPos.z + Math.sin(aOff) * 9.5;
            poolLights.lanterns[li].position.set(lx, getTerrainHeight(lx, lz) + 3.2, lz);
          } else if (state.realm === 0 && li >= 2) {
            var hx = li === 2 ? -14.5 : 14.5;
            var hz = li === 2 ? -3.5 : 4.5;
            poolLights.lanterns[li].position.set(hx, getTerrainHeight(hx, hz) + 3.4, hz);
          }
        }
      }

      stepEnvironmentFX();
      stepGuards(true);
      stepVillagerNpcs();

      // Animate weapon/shield rig (weighted 3-phase combo slash in 1P + cosmic shimmer)
      if (state.slashAnim > 0) state.slashAnim = Math.max(0, state.slashAnim - dt * 3.8);
      if (weaponRig && !is3P) {
        var sw = weaponRig.getObjectByName('swordGroup');
        if (sw) {
          if (state.slashAnim > 0) {
            var pSwing = 1 - state.slashAnim;
            var dirSign = state.slashType === 1 ? -1 : 1;
            var rx, ry, rz;
            if (pSwing < 0.22) {
              var w0 = pSwing / 0.22;
              rx = 0.18 + w0 * 0.36;
              ry = -0.28 - dirSign * w0 * 0.35;
              rz = -0.18 - dirSign * w0 * 0.22;
            } else if (pSwing < 0.56) {
              var s0 = (pSwing - 0.22) / 0.34;
              var ease = 1 - Math.pow(1 - s0, 3);
              if (state.slashType === 2) {
                rx = 0.54 - ease * 1.95;
                ry = -0.28;
                rz = -0.18;
              } else {
                rx = 0.54 - ease * 1.45;
                ry = -0.28 - dirSign * 0.35 + dirSign * ease * 1.45;
                rz = -0.18 - dirSign * 0.22 + dirSign * ease * 0.65;
              }
            } else {
              var r0 = (pSwing - 0.56) / 0.44;
              rx = (-0.91) * (1 - r0) + 0.18 * r0;
              ry = (-0.28 + dirSign * 0.9) * (1 - r0) + (-0.28) * r0;
              rz = (-0.18 + dirSign * 0.4) * (1 - r0) + (-0.18) * r0;
            }
            sw.rotation.set(rx, ry, rz);
            if (slashArcMat && slashArcMesh) {
              slashArcMat.opacity = Math.sin(state.slashAnim * Math.PI) * 0.88;
              slashArcMesh.rotation.z = (state.slashType === 1 ? -1 : 1) * (0.5 - state.slashAnim) * 0.72;
            }
          } else {
            sw.rotation.x = 0.18 + Math.sin(animTime * 2.4) * 0.02;
            sw.rotation.y = -0.28;
            sw.rotation.z = -0.18;
            if (slashArcMat) slashArcMat.opacity = 0;
          }
        }
        if (shieldGroup && rigBase) {
          var tgt = state.blocking ? rigBase.shieldBlock : rigBase.shieldIdle;
          var lerpF = Math.min(1, dt * 14);
          shieldGroup.position.x += (tgt.x - shieldGroup.position.x) * lerpF;
          shieldGroup.position.y += (tgt.y - shieldGroup.position.y) * lerpF;
          shieldGroup.position.z += (tgt.z - shieldGroup.position.z) * lerpF;
          shieldGroup.rotation.y += (tgt.ry - shieldGroup.rotation.y) * lerpF;
          shieldGroup.rotation.z = 0;
        }
        var ew = getEquippedItem('weapon');
        if (ew && ew.rarity === 'cosmic') {
          var ch = getCosmicColorHex(animTime * 0.35);
          if (swordBladeMat) { swordBladeMat.color.setHex(ch); swordBladeMat.emissive.setHex(ch); swordBladeMat.emissiveIntensity = 0.72; }
          for (var wmi = 0; wmi < weaponGlbMats.length; wmi++) {
            if (weaponGlbMats[wmi].emissive) { weaponGlbMats[wmi].emissive.setHex(ch); weaponGlbMats[wmi].emissiveIntensity = 0.55; }
          }
          if (slashArcMat) slashArcMat.color.setHex(ch);
        } else {
          for (var wmi2 = 0; wmi2 < weaponGlbMats.length; wmi2++) {
            if (weaponGlbMats[wmi2].emissive) weaponGlbMats[wmi2].emissiveIntensity = 0;
          }
          if (slashArcMat) slashArcMat.color.setHex(ew ? (RARITY_HEX[ew.rarity] || 0xfff0b3) : 0xfff0b3);
        }
        var es = getEquippedItem('shield');
        if (es && es.rarity === 'cosmic') {
          var shHex = getCosmicColorHex(animTime * 0.35 + 0.4);
          if (shieldMat) { shieldMat.color.setHex(shHex); shieldMat.emissive.setHex(shHex); shieldMat.emissiveIntensity = 0.65; }
          for (var smi = 0; smi < shieldGlbMats.length; smi++) {
            if (shieldGlbMats[smi].emissive) { shieldGlbMats[smi].emissive.setHex(shHex); shieldGlbMats[smi].emissiveIntensity = 0.5; }
          }
        } else {
          for (var smi2 = 0; smi2 < shieldGlbMats.length; smi2++) {
            if (shieldGlbMats[smi2].emissive) shieldGlbMats[smi2].emissiveIntensity = 0;
          }
        }
      }

      if (portalMesh && portalMesh.userData.disc) portalMesh.userData.disc.rotation.z += dt * 1.8;

      // Trees & Ore Veins respawns
      for (var t = 0; t < trees.length; t++) {
        var tr = trees[t];
        if (tr.felled) {
          if (tr.fallAmt < 1.48) { tr.fallAmt = Math.min(1.48, tr.fallAmt + dt * 2.2); tr.pivot.rotation.z = tr.fallAmt * Math.cos(tr.fallDir); tr.pivot.rotation.x = tr.fallAmt * Math.sin(tr.fallDir); }
          else tr.pivot.visible = false;
          tr.respawn -= dt;
          if (tr.respawn <= 0) {
            tr.felled = false; tr.hp = tr.maxHp; tr.fallAmt = 0;
            tr.pivot.rotation.set(0, 0, 0); tr.pivot.visible = true;
          }
        } else if (tr.shake > 0) {
          tr.shake = Math.max(0, tr.shake - dt);
          tr.pivot.rotation.z = Math.sin(animTime * 42) * 0.08 * (tr.shake / 0.25);
        } else {
          tr.pivot.rotation.z = 0;
        }
      }

      if (activeStreamedWorld && activeStreamedWorld.activeChunkOres) {
        var ores = activeStreamedWorld.activeChunkOres;
        for (var oi = 0; oi < ores.length; oi++) {
          if (!ores[oi].active) {
            ores[oi].respawn -= dt;
            if (ores[oi].respawn <= 0) { ores[oi].active = true; ores[oi].group.visible = true; }
          }
        }
      }

      for (var gn = 0; gn < gatherNodes.length; gn++) {
        var node = gatherNodes[gn];
        if (!node.active) {
          node.respawn -= dt;
          if (node.respawn <= 0) { node.active = true; node.group.visible = true; }
        } else if (node.kind === 'crystal' && node.group.userData.spinTarget) {
          node.group.userData.spinTarget.rotation.y += dt * 0.65;
        }
      }

      // Projectiles (player spells + enemy ranged orbs)
      for (var p = projectiles.length - 1; p >= 0; p--) {
        var pr = projectiles[p];
        pr.life -= dt;
        pr.trailT = (pr.trailT || 0) + dt;
        pr.mesh.position.x += pr.vx * dt; pr.mesh.position.y += pr.vy * dt; pr.mesh.position.z += pr.vz * dt;
        pr.mesh.rotation.y += dt * 7;
        if (pr.trailT > 0.045) {
          pr.trailT = 0;
          spawnPainterlyBurst(pr.mesh.position.x, pr.mesh.position.y, pr.mesh.position.z, pr.colorHex || '#ff6b2b', 1, 0.35);
        }
        var hit = false;
        if (pr.enemy) {
          if (Math.hypot(playerPos.x - pr.mesh.position.x, playerPos.z - pr.mesh.position.z) < 1.35) {
            applyPlayerIncomingHit(pr.dmg, pr.attacker || null, true, 'ranged');
            hit = true;
          }
        } else {
          for (var mi = 0; mi < monsters.length; mi++) {
            var mm = monsters[mi];
            if (mm.dead) continue;
            if (Math.hypot(mm.group.position.x - pr.mesh.position.x, mm.group.position.z - pr.mesh.position.z) < 1.3 * mm.def.scale) {
              dealDamageToMonster(mm, pr.dmg, true); hit = true; break;
            }
          }
        }
        if (hit || pr.life <= 0) {
          if (hit) spawnPainterlyBurst(pr.mesh.position.x, pr.mesh.position.y, pr.mesh.position.z, pr.colorHex || '#ff6b2b', 10, 2.2);
          worldGroup.remove(pr.mesh); projectiles.splice(p, 1);
        }
      }

      // Telegraphed Red Ground Warning Zones (Monster Charges & Boss Slams)
      for (var ti = telegraphs.length - 1; ti >= 0; ti--) {
        var tg = telegraphs[ti];
        tg.life -= dt;
        tg.mat.opacity = 0.25 + Math.abs(Math.sin(animTime * 9)) * 0.42;
        if (tg.life <= 0) {
          worldGroup.remove(tg.mesh);
          if (tg.onFire) tg.onFire();
          telegraphs.splice(ti, 1);
        }
      }

      // Painterly particles & expanding spell ring effects
      for (var pi = particles.length - 1; pi >= 0; pi--) {
        var pt = particles[pi];
        pt.life -= dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= 4.5 * dt;
        pt.mat.opacity = clamp(pt.life / pt.maxLife, 0, 1);
        if (pt.life <= 0) { worldGroup.remove(pt.mesh); particles.splice(pi, 1); }
      }
      for (var vi = vfxEffects.length - 1; vi >= 0; vi--) {
        var vf = vfxEffects[vi];
        vf.life -= dt;
        var sInc = 1 + dt * (vf.growRate || 10);
        vf.mesh.scale.multiplyScalar(sInc);
        vf.mat.opacity = clamp((vf.life / vf.maxLife) * 0.85, 0, 1);
        if (vf.life <= 0) { worldGroup.remove(vf.mesh); vfxEffects.splice(vi, 1); }
      }

      // Animate & expire Post-Kill Soul Opportunity Orbs in the 3D world
      for (var soi = pendingSoulOrbs.length - 1; soi >= 0; soi--) {
        var so = pendingSoulOrbs[soi];
        so.life -= dt;
        if (so.group) {
          so.group.position.y = so.y + Math.sin(animTime * 4.2 + soi) * 0.22;
          if (so.core) so.core.rotation.y += dt * 2.6;
          if (so.ring) so.ring.rotation.z -= dt * 3.1;
        }
        if (so.life <= 0) {
          if (so.group && worldGroup) worldGroup.remove(so.group);
          pendingSoulOrbs.splice(soi, 1);
        }
      }

      // Shadow Allies (Arise!) AI & Compact Flank Movement
      for (var si = shadowAllies.length - 1; si >= 0; si--) {
        var al = shadowAllies[si];
        al.life -= dt;
        if (al.life <= 0) {
          worldGroup.remove(al.group);
          shadowAllies.splice(si, 1);
          continue;
        }
        if (al.attackTimer > 0) al.attackTimer = Math.max(0, al.attackTimer - dt);
        var ax = al.group.position.x, az = al.group.position.z;
        var allyTgt = null, bestAD = 20;
        for (var ai2 = 0; ai2 < monsters.length; ai2++) {
          var am = monsters[ai2];
          if (am.dead || am.def.temperament === 'passive') continue;
          if (am.def.temperament === 'neutral' && !am.provoked && am !== targetMonster) continue;
          var dToM = Math.hypot(am.group.position.x - ax, am.group.position.z - az);
          if (dToM < bestAD) { bestAD = dToM; allyTgt = am; }
        }
        al.moving = false;
        var alTurnRate = 0;
        var prevAX = ax, prevAZ = az;
        if (allyTgt) {
          var adx = allyTgt.group.position.x - ax, adz = allyTgt.group.position.z - az;
          var ad = Math.max(0.01, Math.hypot(adx, adz));
          alTurnRate = smoothYawTowards(al.group, Math.atan2(adx, adz), dt, 11.5);
          if (ad > 2.2) {
            al.group.position.x += (adx / ad) * 6.8 * dt;
            al.group.position.z += (adz / ad) * 6.8 * dt;
            al.moving = true;
          } else if (al.attackTimer <= 0) {
            al.attackTimer = 1.0;
            var alAnim = al.group.userData && al.group.userData.anim;
            if (alAnim && alAnim.ctrl) alAnim.ctrl.setState('Attack', 1.35);
            dealDamageToMonster(allyTgt, al.atk, false);
          }
        } else {
          // Stay cleanly on player's side/back flanks so compact summons never block the camera!
          var flAng = camYaw + Math.PI * 0.42 + al.slotIdx * 0.85;
          var ftx = playerPos.x + Math.cos(flAng) * 3.25, ftz = playerPos.z + Math.sin(flAng) * 3.25;
          var fdx = ftx - ax, fdz = ftz - az, fd = Math.hypot(fdx, fdz);
          if (fd > 1.6) {
            al.group.position.x += (fdx / fd) * 6.8 * dt;
            al.group.position.z += (fdz / fd) * 6.8 * dt;
            alTurnRate = smoothYawTowards(al.group, Math.atan2(fdx, fdz), dt, 9.5);
            al.moving = true;
          }
        }
        // Keep allies outside player's personal body space & solid world obstacles
        var apDx = al.group.position.x - playerPos.x, apDz = al.group.position.z - playerPos.z;
        var apDist = Math.hypot(apDx, apDz);
        if (apDist < 1.65) {
          var pushAng = apDist > 0.01 ? Math.atan2(apDz, apDx) : (camYaw + Math.PI * 0.5 + si);
          al.group.position.x = playerPos.x + Math.cos(pushAng) * 1.65;
          al.group.position.z = playerPos.z + Math.sin(pushAng) * 1.65;
        }
        if (activeStreamedWorld && activeStreamedWorld.resolveCollision) {
          var alRes = activeStreamedWorld.resolveCollision(al.group.position.x, al.group.position.z, 0.44);
          al.group.position.x = alRes.x;
          al.group.position.z = alRes.z;
        }
        al.group.position.y = getTerrainHeight(al.group.position.x, al.group.position.z);
        var aAnim = al.group.userData && al.group.userData.anim;
        var alActualSpd = Math.hypot(al.group.position.x - prevAX, al.group.position.z - prevAZ) / Math.max(0.004, dt);
        if (aAnim && aAnim.ctrl) aAnim.ctrl.update(dt, al.moving && alActualSpd > 0.25, clamp(alActualSpd / 4.2, 0.75, 1.55), alTurnRate);
      }

      // Active 3D Companion Pet Follower (grounded cleanly at Hero's left flank, zero foot circles)
      stepActivePet(dt);

      // Monsters AI, Telegraphed Fight Styles, Real Skeletal Animations & Solid Body Separation
      var inVillage = (state.realm === 0 && Math.hypot(playerPos.x, playerPos.z) < VILLAGE_SAFE_R);
      var nightOn = isNightTime();
      var nightAtkM = nightOn ? 1.32 : 1.0;
      var closestTarget = null, closestTD = 26;
      for (var i = 0; i < monsters.length; i++) {
        var m = monsters[i];
        if (m.dead) {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) {
            m.dead = false; m.hp = m.maxHp; m.provoked = false; m.enraged = false; m.slowTimer = 0; m.stunTimer = 0;
            m.group.position.set(m.homeX, getTerrainHeight(m.homeX, m.homeZ), m.homeZ);
            m.group.visible = true;
          }
          continue;
        }
        if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
        if (m.stunTimer > 0) m.stunTimer = Math.max(0, m.stunTimer - dt);
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
        if (m.specialTimer > 0) m.specialTimer = Math.max(0, m.specialTimer - dt);

        var prevMX = m.group.position.x, prevMZ = m.group.position.z;
        var bodySep = m.def.isDragon
          ? Math.max(2.65, 1.85 * (m.def.scale || 1))
          : Math.max(1.90, 1.35 * (m.def.scale || 1));
        var meleeReach = bodySep + 0.72;

        var mdx = playerPos.x - m.group.position.x, mdz = playerPos.z - m.group.position.z;
        var mDist = Math.hypot(mdx, mdz);
        if (mDist < closestTD) { closestTD = mDist; closestTarget = m; }

        var anim = m.group.userData && m.group.userData.anim;
        var isApexRealm = (m.def.realm === REALMS.length - 1) || (state.realm === REALMS.length - 1);
        var mobLvGap = ((m.def && m.def.level) ? m.def.level : 1) - (state.level || 1);
        if (m.hp > 0 && m.hp < m.maxHp) {
          var regenRate = 0;
          if (mobLvGap >= 25) regenRate = 0.035;
          else if (isApexRealm) regenRate = 0.014;
          if (regenRate > 0) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * regenRate * dt);
        }
        var enrageM = m.enraged ? 1.25 : 1.0;
        var dmgMult = nightAtkM * enrageM;
        var spd = m.def.speed * (m.slowTimer > 0 ? 0.5 : 1) * (m.enraged ? 1.18 : 1.0) * (nightOn ? 1.08 : 1.0);
        var shouldChase = false, shouldFlee = false;
        m.moving = false;

        var effTemp = isApexRealm ? 'hostile' : m.def.temperament;
        var hostileRange = (m.raidGateId ? 28 : (isApexRealm ? 26 : (m.def.namedBoss ? 19 : 14))) + (nightOn ? 4 : 0);
        if (effTemp === 'hostile') {
          if (!inVillage && mDist < hostileRange) shouldChase = true;
        } else if (effTemp === 'neutral') {
          if (inVillage || mDist > 28) m.provoked = false;
          if (m.provoked && !inVillage) shouldChase = true;
        } else if (effTemp === 'passive') {
          if (m.hp < m.maxHp && mDist < 14) shouldFlee = true;
        }

        if (m.stunTimer > 0) {
          shouldChase = false; shouldFlee = false;
        } else if (shouldChase) {
          var style = m.def.fightStyle || 'skirmish';
          var cdScale = (m.enraged ? 0.72 : 1.0) * (nightOn ? 0.88 : 1.0) * (isApexRealm ? 0.72 : 1.0);
          if (RS && m.specialTimer <= 0) {
            if ((style === 'venom' || style === 'dragon' || style === 'ranged' || style === 'flyer') && mDist > bodySep + 2.2 && mDist < 16.5) {
              m.specialTimer = (3.6 + Math.random() * 2.2) * cdScale;
              if (anim && anim.ctrl) anim.ctrl.setState('Attack', 1.25);
              var bHex = (style === 'dragon' && m.def.breathHex) ? m.def.breathHex : (style === 'venom' ? '#4ade80' : '#ff6b2b');
              var bNum = parseInt(String(bHex).replace('#', ''), 16) || 0xff6b2b;
              var orb = new THREE.Mesh(
                new THREE.IcosahedronGeometry(m.def.isDragon ? 0.34 : 0.24, 1),
                new THREE.MeshBasicMaterial({ color: bNum })
              );
              orb.position.set(m.group.position.x, m.group.position.y + (m.def.isDragon ? 1.45 : 1.15) * m.def.scale, m.group.position.z);
              worldGroup.add(orb);
              var lenR = Math.max(0.1, mDist);
              projectiles.push({
                mesh: orb, enemy: true, attacker: m,
                colorHex: bHex, colorNum: bNum,
                vx: (mdx / lenR) * 17.5, vy: ((playerPos.y - 0.35 - orb.position.y) / lenR) * 17.5, vz: (mdz / lenR) * 17.5,
                dmg: m.def.atk * (m.def.isDragon ? 1.28 : 1.18) * dmgMult, life: 1.75, trailT: 0
              });
            } else if ((style === 'charge' || style === 'charger' || style === 'pounce') && mDist > bodySep + 1.8 && mDist < 12.5) {
              m.specialTimer = (4.8 + Math.random() * 2.6) * cdScale;
              var cyaw = Math.atan2(mdx, mdz);
              var tgLane = RS.createTelegraphGround('lane', m.group.position.x, m.group.position.y, m.group.position.z, 9.0, cyaw, 0.8);
              tgLane.raidGateId = m.raidGateId || null;
              worldGroup.add(tgLane.mesh);
              (function (mon, yawL, minS, dm) {
                tgLane.onFire = function () {
                  if (mon.dead || (mon.raidGateId && (!activeGateChallenge || activeGateChallenge.id !== mon.raidGateId))) return;
                  if (mon.group.userData.anim && mon.group.userData.anim.ctrl) mon.group.userData.anim.ctrl.setState('Attack', 1.45);
                  var sxL = Math.sin(yawL), szL = Math.cos(yawL);
                  // Stop charge cleanly IN FRONT of player, at water's edge, AND at solid obstacles!
                  var curToP = Math.hypot(playerPos.x - mon.group.position.x, playerPos.z - mon.group.position.z);
                  var stepDist = Math.min(7.0, Math.max(0, curToP - minS));
                  var segsC = Math.max(1, Math.ceil(stepDist / 0.75));
                  var segStep = stepDist / segsC;
                  for (var cs = 0; cs < segsC; cs++) {
                    var nxC = clamp(mon.group.position.x + sxL * segStep, -WORLD_HALF + 8, WORLD_HALF - 8);
                    var nzC = clamp(mon.group.position.z + szL * segStep, -WORLD_HALF + 8, WORLD_HALF - 8);
                    if (!tryMoveMonsterTo(mon, nxC, nzC)) break;
                  }
                  mon.group.position.y = getTerrainHeight(mon.group.position.x, mon.group.position.z);
                  if (Math.hypot(playerPos.x - mon.group.position.x, playerPos.z - mon.group.position.z) <= minS + 1.15) {
                    applyPlayerIncomingHit(mon.def.atk * 1.4 * dm, mon, true, mon.def.boss ? 'boss' : 'melee');
                  }
                };
              })(m, cyaw, bodySep, dmgMult);
              telegraphs.push(tgLane);
            } else if ((style === 'slam' || style === 'bruiser' || style === 'bulwark' || style === 'apex' || m.def.boss) && mDist < bodySep + 3.4) {
              m.specialTimer = (5.4 + Math.random() * 2.6) * cdScale;
              var radS = m.def.namedBoss ? 5.4 : (m.def.boss ? 4.8 : 3.8);
              var tgRing = RS.createTelegraphGround('circle', m.group.position.x, m.group.position.y, m.group.position.z, radS, 0, 0.92);
              tgRing.raidGateId = m.raidGateId || null;
              worldGroup.add(tgRing.mesh);
              (function (mon, radiusR, dm) {
                tgRing.onFire = function () {
                  if (mon.dead || (mon.raidGateId && (!activeGateChallenge || activeGateChallenge.id !== mon.raidGateId))) return;
                  if (mon.group.userData.anim && mon.group.userData.anim.ctrl) mon.group.userData.anim.ctrl.setState('Attack', 1.2);
                  spawnPainterlyBurst(mon.group.position.x, mon.group.position.y + 0.5, mon.group.position.z, '#ef4444', 12, 2.6);
                  if (Math.hypot(playerPos.x - mon.group.position.x, playerPos.z - mon.group.position.z) <= radiusR) {
                    applyPlayerIncomingHit(mon.def.atk * 1.48 * dm, mon, true, mon.def.boss ? 'boss' : 'melee');
                  }
                };
              })(m, radS, dmgMult);
              telegraphs.push(tgRing);
            }
          }

          var mTurnRate = 0;
          if (mDist > meleeReach) {
            var moveStep = Math.min(spd * dt, mDist - bodySep);
            if (moveStep > 0) {
              var nextCX = m.group.position.x + (mdx / mDist) * moveStep;
              var nextCZ = m.group.position.z + (mdz / mDist) * moveStep;
              if (tryMoveMonsterTo(m, nextCX, nextCZ)) m.moving = true;
            }
          } else {
            m.attackTimer -= dt;
            if (m.attackTimer <= 0) {
              m.attackTimer = (m.enraged ? 0.74 : (m.def.boss ? 0.92 : (m.def.fightStyle === 'duelist' ? 0.95 : 1.12))) * (isApexRealm ? 0.82 : 1.0);
              if (anim && anim.ctrl) anim.ctrl.setState('Attack', 1.28);
              applyPlayerIncomingHit(m.def.atk * dmgMult, m, true, m.def.boss ? 'boss' : 'melee');
            }
          }
          mTurnRate = smoothYawTowards(m.group, Math.atan2(mdx, mdz), dt, 10.5);
        } else if (shouldFlee) {
          var flX = m.group.position.x - (mdx / Math.max(0.1, mDist)) * spd * 0.9 * dt;
          var flZ = m.group.position.z - (mdz / Math.max(0.1, mDist)) * spd * 0.9 * dt;
          if (tryMoveMonsterTo(m, flX, flZ)) {
            mTurnRate = smoothYawTowards(m.group, Math.atan2(-mdx, -mdz), dt, 9.0);
            m.moving = true;
          }
        } else {
          m.wanderTimer -= dt;
          if (m.wanderTimer <= 0) {
            m.wanderTimer = 2.5 + Math.random() * 4;
            for (var wt = 0; wt < 6; wt++) {
              var wa = Math.random() * Math.PI * 2, wr = Math.random() * 8;
              var candWX = clamp(m.homeX + Math.cos(wa) * wr, -WORLD_HALF + 8, WORLD_HALF - 8);
              var candWZ = clamp(m.homeZ + Math.sin(wa) * wr, -WORLD_HALF + 8, WORLD_HALF - 8);
              if (isDryMonsterPos(candWX, candWZ)) {
                m.wanderX = candWX;
                m.wanderZ = candWZ;
                break;
              }
            }
          }
          var wx = m.wanderX - m.group.position.x, wz = m.wanderZ - m.group.position.z;
          var wd = Math.hypot(wx, wz);
          if (wd > 0.6) {
            var nextWX = m.group.position.x + (wx / wd) * spd * 0.35 * dt;
            var nextWZ = m.group.position.z + (wz / wd) * spd * 0.35 * dt;
            if (tryMoveMonsterTo(m, nextWX, nextWZ)) {
              mTurnRate = smoothYawTowards(m.group, Math.atan2(wx, wz), dt, 7.0);
              m.moving = true;
            } else {
              m.wanderTimer = 0;
            }
          }
        }

        // HARD BODY SEPARATION: Monsters NEVER walk on top of the player character AND never get pushed into water!
        var sepDx = m.group.position.x - playerPos.x;
        var sepDz = m.group.position.z - playerPos.z;
        var sepD = Math.hypot(sepDx, sepDz);
        if (sepD < bodySep) {
          var sAng = sepD > 0.001 ? Math.atan2(sepDz, sepDx) : (i * 1.37);
          var sepOk = false;
          var angleOffsets = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, Math.PI];
          for (var ao = 0; ao < angleOffsets.length; ao++) {
            var candSX = clamp(playerPos.x + Math.cos(sAng + angleOffsets[ao]) * bodySep, -WORLD_HALF + 6, WORLD_HALF - 6);
            var candSZ = clamp(playerPos.z + Math.sin(sAng + angleOffsets[ao]) * bodySep, -WORLD_HALF + 6, WORLD_HALF - 6);
            if (isDryMonsterPos(candSX, candSZ)) {
              m.group.position.x = candSX;
              m.group.position.z = candSZ;
              sepOk = true;
              break;
            }
          }
          if (!sepOk && isDryMonsterPos(prevMX, prevMZ)) {
            m.group.position.x = prevMX;
            m.group.position.z = prevMZ;
          }
        }
        // Soft separation from nearby monsters so packs fan out cleanly without pushing any foe into water
        for (var j = i + 1; j < monsters.length; j++) {
          var om = monsters[j];
          if (om.dead) continue;
          var mmDx = m.group.position.x - om.group.position.x;
          var mmDz = m.group.position.z - om.group.position.z;
          var mmD = Math.hypot(mmDx, mmDz);
          var mmMin = 1.65;
          if (mmD > 0.001 && mmD < mmMin) {
            var push = (mmMin - mmD) * 0.35;
            var nxM = mmDx / mmD, nzM = mmDz / mmD;
            tryMoveMonsterTo(m, m.group.position.x + nxM * push, m.group.position.z + nzM * push);
            tryMoveMonsterTo(om, om.group.position.x - nxM * push, om.group.position.z - nzM * push);
          }
        }
        // Final airtight dry-ground fail-safe: monsters NEVER stand in water
        if (!isDryMonsterPos(m.group.position.x, m.group.position.z)) {
          if (isDryMonsterPos(prevMX, prevMZ)) {
            m.group.position.x = prevMX;
            m.group.position.z = prevMZ;
          } else {
            m.group.position.x = m.homeX;
            m.group.position.z = m.homeZ;
          }
        }
        m.group.position.y = getTerrainHeight(m.group.position.x, m.group.position.z);

        // Skeletal GLB stride/idle/attack updates synced to actual world distance moved + smooth lean
        if (anim) {
          if (anim.ctrl) {
            var actualMSpd = Math.hypot(m.group.position.x - prevMX, m.group.position.z - prevMZ) / Math.max(0.004, dt);
            var isActuallyMoving = m.moving && actualMSpd > 0.25;
            anim.ctrl.update(dt, isActuallyMoving, isActuallyMoving ? clamp(actualMSpd / 3.2, 0.65, 1.6) : 1.0, mTurnRate || 0);
          }
          var pop = m.hitFlash > 0 ? (1 + (m.hitFlash / 0.14) * 0.1) : 1;
          m.group.scale.set(m.def.scale * pop, m.def.scale * (2 - pop), m.def.scale * pop);
          if (anim.mats && anim.mats.length) {
            var flashAmt = m.hitFlash > 0 ? (m.hitFlash / 0.14) : 0;
            for (var mi2 = 0; mi2 < anim.mats.length; mi2++) {
              var mat2 = anim.mats[mi2];
              if (!mat2 || !mat2.emissive) continue;
              if (flashAmt > 0) {
                mat2.emissive.setHex(0xff5a2a);
                mat2.emissiveIntensity = flashAmt * 0.85;
              } else if (mat2.userData && mat2.userData.baseEmissive) {
                mat2.emissive.copy(mat2.userData.baseEmissive);
                mat2.emissiveIntensity = mat2.userData.baseEmissiveIntensity || 0;
              }
            }
          }
        }
      }
      targetMonster = closestTarget;

      // Ground loot physics & Cosmic color cycling
      nearestLoot = null;
      var bestLD = PICKUP_RANGE;
      for (var d = 0; d < groundDrops.length; d++) {
        var drop = groundDrops[d];
        drop.age += dt;
        var gy = getTerrainHeight(drop.group.position.x, drop.group.position.z);
        if (!drop.settled) {
          drop.vy -= 18 * dt;
          drop.group.position.x = clamp(drop.group.position.x + drop.vx * dt, -WORLD_HALF + 4, WORLD_HALF - 4);
          drop.group.position.z = clamp(drop.group.position.z + drop.vz * dt, -WORLD_HALF + 4, WORLD_HALF - 4);
          drop.group.position.y += drop.vy * dt;
          if (drop.group.position.y <= gy) {
            drop.group.position.y = gy;
            if (Math.abs(drop.vy) > 1.8) { drop.vy *= -0.35; drop.vx *= 0.55; drop.vz *= 0.55; }
            else { drop.settled = true; drop.vy = 0; }
          }
        }
        drop.relic.rotation.y += dt * 1.8;
        drop.relic.position.y = (drop.item.kind === 'potion' ? 0.22 : 0.44) + Math.sin(drop.age * 3.0) * 0.12;
        if (drop.item.rarity === 'cosmic') {
          var c0 = getCosmicColorHex(drop.age * 0.32);
          var c1 = getCosmicColorHex(drop.age * 0.32 + 0.33);
          var c2 = getCosmicColorHex(drop.age * 0.32 + 0.66);
          if (drop.beams[0]) drop.beams[0].color.setHex(c0);
          if (drop.beams[1]) drop.beams[1].color.setHex(c1);
          if (drop.beams[2]) drop.beams[2].color.setHex(c2);
          drop.relicMat.color.setHex(c0); drop.relicMat.emissive.setHex(c1);
          if (drop.galaxyPool) drop.galaxyPool.rotation.z += dt * 0.9;
        }
        for (var ri = 0; ri < drop.rings.length; ri++) drop.rings[ri].rotation.z += dt * (ri === 0 ? 1.8 : -2.2);
        for (var mi2 = 0; mi2 < drop.motes.length; mi2++) {
          var mt = drop.motes[mi2];
          mt.angle += dt * (drop.item.rarity === 'cosmic' ? 2.1 : 1.4);
          mt.mesh.position.set(Math.cos(mt.angle) * mt.radius, mt.height + Math.sin(drop.age * 2.5 + mi2) * 0.25, Math.sin(mt.angle) * mt.radius);
          if (drop.item.rarity === 'cosmic') mt.mat.color.setHex(getCosmicColorHex(drop.age * 0.4 + mi2 / drop.motes.length));
        }
        var ld = Math.hypot(drop.group.position.x - playerPos.x, drop.group.position.z - playerPos.z);
        if (ld < bestLD) { bestLD = ld; nearestLoot = drop; }
      }

      // Check Merchant / Blacksmith / Walking NPCs / Portal / Raid Gates / Stalls / Stations / Fishing / Waystones proximity
      nearestInteract = null;
      if (buyerNpc && Math.hypot(buyerNpc.position.x - playerPos.x, buyerNpc.position.z - playerPos.z) < 6.0) nearestInteract = 'buyer';
      else if (blacksmithNpc && blacksmithNpc.group && Math.hypot(blacksmithNpc.group.position.x - playerPos.x, blacksmithNpc.group.position.z - playerPos.z) < 6.0) nearestInteract = 'blacksmith';
      if (!nearestInteract && villagerNpcs.length) {
        var bestNpcD = 6.0;
        for (var vni = 0; vni < villagerNpcs.length; vni++) {
          var vn = villagerNpcs[vni];
          if (!vn || !vn.ref || !vn.ref.group) continue;
          var vnd = Math.hypot(vn.ref.group.position.x - playerPos.x, vn.ref.group.position.z - playerPos.z);
          if (vnd < bestNpcD) { bestNpcD = vnd; nearestInteract = { kind: 'npc', npc: vn }; }
        }
      }
      if (!nearestInteract && portalMesh && Math.hypot(portalMesh.position.x - playerPos.x, portalMesh.position.z - playerPos.z) < 5.6) nearestInteract = 'portal';
      if (!nearestInteract && activeStreamedWorld && activeStreamedWorld.activeRaidGates) {
        var rgs = activeStreamedWorld.activeRaidGates;
        for (var gi = 0; gi < rgs.length; gi++) {
          if (!rgs[gi].cleared && Math.hypot(rgs[gi].def.x - playerPos.x, rgs[gi].def.z - playerPos.z) < 6.8) {
            nearestInteract = { kind: 'gate', gate: rgs[gi] };
            break;
          }
        }
      }
      if (!nearestInteract && activeStreamedWorld && activeStreamedWorld.activeStations) {
        var stArr = activeStreamedWorld.activeStations;
        var bestStD = 5.6;
        for (var sti = 0; sti < stArr.length; sti++) {
          var stObj = stArr[sti];
          var std = Math.hypot(stObj.x - playerPos.x, stObj.z - playerPos.z);
          if (std < bestStD) {
            bestStD = std;
            nearestInteract = { kind: stObj.kind, station: stObj };
          }
        }
      }
      if (!nearestInteract && campfires.length) {
        for (var cfi = 0; cfi < campfires.length; cfi++) {
          if (Math.hypot(campfires[cfi].x - playerPos.x, campfires[cfi].z - playerPos.z) < 4.5) {
            nearestInteract = { kind: 'campfire', fire: campfires[cfi] };
            break;
          }
        }
      }
      if (!nearestInteract && activeStreamedWorld && activeStreamedWorld.activeFishingSpots) {
        var fsArr = activeStreamedWorld.activeFishingSpots;
        var bestFD = 8.2;
        for (var fsi2 = 0; fsi2 < fsArr.length; fsi2++) {
          var fsd = Math.hypot(fsArr[fsi2].x - playerPos.x, fsArr[fsi2].z - playerPos.z);
          if (fsd < bestFD) { bestFD = fsd; nearestInteract = { kind: 'fish', spot: fsArr[fsi2] }; }
        }
      }
      if (!nearestInteract && activeStreamedWorld && activeStreamedWorld.pois) {
        var pList = activeStreamedWorld.pois;
        for (var pi2 = 0; pi2 < pList.length; pi2++) {
          if (!pList[pi2].waystone) continue;
          var wsX = pList[pi2].x + 8.5, wsZ = pList[pi2].z + 5.5;
          if (Math.hypot(wsX - playerPos.x, wsZ - playerPos.z) < 5.2) {
            if (!state.discoveredWaystones[pList[pi2].id]) {
              state.discoveredWaystones[pList[pi2].id] = true;
              showToast('Discovered Waystone: ' + pList[pi2].name + '!', 2200);
              saveGame();
            }
            nearestInteract = { kind: 'waystone', poi: pList[pi2] };
            break;
          }
        }
      }

      stepSystemGateChallenge(dt);
      updateLootLabels();
      updateMonsterHpBars();
      renderLiveMinimap();
      var hudNow = performance.now();
      if (hudNow - lastHudDrawAt >= 100) {
        lastHudDrawAt = hudNow;
        updateHUD();
      }

      // Sync co-op player state (~16Hz internal throttle)
      if (window.CoopNet && window.CoopNet.isConnected()) {
        window.CoopNet.sendState({
          x: playerPos.x, y: playerPos.y, z: playerPos.z, yaw: camYaw, realm: state.realm,
          hp: state.hp, maxHp: state.maxHp, action: state.blocking ? 'block' : (state.slashAnim > 0 ? 'slash' : 'idle')
        });
      }

      renderer.render(scene, camera);
    }

    var _projVec = null;
    function updateLootLabels() {
      var wrap = document.getElementById('loot-labels');
      if (!wrap || !camera) return;
      var w = window.innerWidth, h = window.innerHeight;
      if (!_projVec) _projVec = new THREE.Vector3();
      var v = _projVec;

      for (var i = 0; i < groundDrops.length; i++) {
        var drop = groundDrops[i];
        var d = Math.hypot(drop.group.position.x - playerPos.x, drop.group.position.z - playerPos.z);
        if (!drop.labelEl) {
          var el = document.createElement('div');
          el.className = 'world-label';
          el.textContent = drop.item.name;
          if (drop.item.rarity === 'cosmic') el.classList.add('cosmic-text');
          else el.style.color = RARITY_COLORS[drop.item.rarity] || '#fff';
          var tapLoot = (function (dr) {
            return function (ev) {
              if (ev) { ev.preventDefault(); ev.stopPropagation(); }
              var dist = Math.hypot(dr.group.position.x - playerPos.x, dr.group.position.z - playerPos.z);
              if (dist <= PICKUP_RANGE + 3.2) collectLootDrop(dr);
              else showToast('Walk closer to pick up ' + dr.item.name);
            };
          })(drop);
          el.addEventListener('touchstart', function (ev) { ev.stopPropagation(); }, { passive: true });
          el.addEventListener('pointerdown', tapLoot);
          el.onclick = tapLoot;
          wrap.appendChild(el);
          drop.labelEl = el;
        }
        v.set(drop.group.position.x, drop.group.position.y + 1.2, drop.group.position.z);
        v.project(camera);
        if (v.z < 1 && d < 26) {
          drop.labelEl.style.display = 'block';
          drop.labelEl.style.left = ((v.x * 0.5 + 0.5) * w) + 'px';
          drop.labelEl.style.top = ((-v.y * 0.5 + 0.5) * h) + 'px';
          drop.labelEl.classList.toggle('in-range', d <= PICKUP_RANGE);
        } else {
          drop.labelEl.style.display = 'none';
        }
      }
    }

    /* Compact Overhead Monster Health Bars — appear directly above monsters only */
    function updateMonsterHpBars() {
      var layer = document.getElementById('monster-hp-layer');
      if (!layer || !camera || !state.running) {
        if (layer && !state.running) layer.style.display = 'none';
        return;
      }
      if (layer.style.display !== 'block') layer.style.display = 'block';
      var w = window.innerWidth, h = window.innerHeight;
      if (!_projVec) _projVec = new THREE.Vector3();
      var v = _projVec;

      var liveBarEls = new Set();

      for (var i = 0; i < monsters.length; i++) {
        var m = monsters[i];
        if (!m || !m.group) continue;
        if (m.hpBarEl) liveBarEls.add(m.hpBarEl);
        if (m.dead || !m.group.visible) {
          if (m.hpBarEl) m.hpBarEl.style.display = 'none';
          continue;
        }
        var mx = m.group.position.x, my = m.group.position.y, mz = m.group.position.z;
        var dist = Math.hypot(mx - playerPos.x, mz - playerPos.z);
        var isBoss = !!(m.def && (m.def.boss || m.def.namedBoss));
        var maxVisDist = isBoss ? 48 : (m.hp < m.maxHp || m === targetMonster ? 38 : 28);
        if (dist > maxVisDist) {
          if (m.hpBarEl) m.hpBarEl.style.display = 'none';
          continue;
        }

        var headH = (m.def && m.def.scale ? m.def.scale : 1) * (m.def && (m.def.isDragon || m.def.archetype === 'wyvern') ? 2.65 : (isBoss ? 2.45 : 2.15));
        v.set(mx, my + headH, mz);
        v.project(camera);

        if (v.z >= 1 || v.z < -1 || v.x < -1.15 || v.x > 1.15 || v.y < -1.15 || v.y > 1.15) {
          if (m.hpBarEl) m.hpBarEl.style.display = 'none';
          continue;
        }

        if (!m.hpBarEl) {
          var box = document.createElement('div');
          box.className = 'mob-hp-bar' + (isBoss ? ' boss' : '');
          var nmEl = document.createElement('div');
          nmEl.className = 'mob-hp-name';
          var trk = document.createElement('div');
          trk.className = 'mob-hp-track';
          var fl = document.createElement('div');
          fl.className = 'mob-hp-fill';
          trk.appendChild(fl);
          box.appendChild(nmEl);
          box.appendChild(trk);
          layer.appendChild(box);
          m.hpBarEl = box;
          m.hpNameEl = nmEl;
          m.hpFillEl = fl;
          liveBarEls.add(box);
        }

        var sx = (v.x * 0.5 + 0.5) * w;
        var sy = (-v.y * 0.5 + 0.5) * h;
        m.hpBarEl.style.display = 'flex';
        m.hpBarEl.style.left = sx.toFixed(1) + 'px';
        m.hpBarEl.style.top = sy.toFixed(1) + 'px';
        m.hpBarEl.style.opacity = dist > maxVisDist * 0.72
          ? String(clamp(1 - (dist - maxVisDist * 0.72) / (maxVisDist * 0.28), 0.32, 1).toFixed(2))
          : '1';

        var lbl = (m.def.namedBoss ? '👑 ' : '') + m.def.name + ' · ' + m.def.level + (m.enraged ? ' 🔥' : '');
        if (m.hpNameEl.textContent !== lbl) m.hpNameEl.textContent = lbl;
        var pct = clamp((m.hp / Math.max(1, m.maxHp)) * 100, 0, 100);
        m.hpFillEl.style.width = pct.toFixed(1) + '%';
        m.hpFillEl.style.background = m.enraged
          ? 'linear-gradient(90deg,#dc2626,#f59e0b)'
          : (m.def.namedBoss ? 'linear-gradient(90deg,#b91c1c,#f59e0b)' : (m.def.temperament === 'hostile' ? '#ef4444' : (m.def.temperament === 'passive' ? '#4ade80' : '#f59e0b')));
      }

      // Sweep orphaned health bar DOM nodes from despawned Gate or realm monsters
      var orphanNode = layer.firstChild;
      while (orphanNode) {
        var nextOrphan = orphanNode.nextSibling;
        if (!liveBarEls.has(orphanNode)) layer.removeChild(orphanNode);
        orphanNode = nextOrphan;
      }
    }

    /* Live Top-Right Mini-Map (terrain, water, bridges, towns, ores, NPCs, monsters, bosses, player heading) */
    function renderLiveMinimap() {
      var now = performance.now ? performance.now() : Date.now();
      if (now - lastMinimapDrawAt < 75) return; // ~13 FPS crisp live radar
      lastMinimapDrawAt = now;

      var canvas = document.getElementById('minimap-canvas');
      if (!canvas || !state.running) return;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var W = canvas.width, H = canvas.height;
      var half = W * 0.5;
      var rangeM = 68; // +/- 68 meters visible around player
      var scale = half / rangeM;

      var realm = REALMS[state.realm] || REALMS[0];
      var WE = window.WorldEngine;
      var waterLv = WE && WE.getWaterLevel ? WE.getWaterLevel(state.realm) : -0.35;

      // 1. Sampled Terrain & Water background
      ctx.fillStyle = realm.groundAlt || '#2f4528';
      ctx.fillRect(0, 0, W, H);

      var cosR = minimapRotate ? Math.cos(camYaw) : 1;
      var sinR = minimapRotate ? Math.sin(camYaw) : 0;
      function worldToMini(wx, wz) {
        var dx = wx - playerPos.x;
        var dz = wz - playerPos.z;
        if (minimapRotate) {
          var rx = dx * cosR - dz * sinR;
          var rz = dx * sinR + dz * cosR;
          return [half + rx * scale, half + rz * scale];
        }
        return [half + dx * scale, half + dz * scale];
      }

      if (WE && WE.getTerrainHeight) {
        var gridN = 18;
        var cellPx = W / gridN;
        var waterCol = state.realm === 4 ? '#c2410c' : (state.realm === 3 ? '#60a5fa' : '#1d5e7a');
        var hiCol = realm.ground || '#4d7c3f';
        for (var gy = 0; gy < gridN; gy++) {
          for (var gx = 0; gx < gridN; gx++) {
            var sx = (gx + 0.5) * cellPx - half;
            var sy = (gy + 0.5) * cellPx - half;
            var wx, wz;
            if (minimapRotate) {
              wx = playerPos.x + (sx * cosR + sy * sinR) / scale;
              wz = playerPos.z + (-sx * sinR + sy * cosR) / scale;
            } else {
              wx = playerPos.x + sx / scale;
              wz = playerPos.z + sy / scale;
            }
            var th = WE.getTerrainHeight(wx, wz, state.realm);
            if (th < waterLv + 0.08) {
              ctx.fillStyle = waterCol;
              ctx.fillRect(gx * cellPx, gy * cellPx, cellPx + 0.8, cellPx + 0.8);
            } else if (th > waterLv + 3.2) {
              ctx.fillStyle = hiCol;
              ctx.globalAlpha = 0.45;
              ctx.fillRect(gx * cellPx, gy * cellPx, cellPx + 0.8, cellPx + 0.8);
              ctx.globalAlpha = 1;
            }
          }
        }
      }

      // Update N compass badge position when rotating
      var nEl = document.getElementById('minimap-n');
      if (nEl) {
        if (minimapRotate) {
          var nx = half + Math.sin(camYaw) * (half - 11);
          var ny = half - Math.cos(camYaw) * (half - 11);
          nEl.style.left = (nx / W * 100).toFixed(1) + '%';
          nEl.style.top = (ny / H * 100).toFixed(1) + '%';
          nEl.style.transform = 'translate(-50%,-50%)';
        } else {
          nEl.style.left = '50%';
          nEl.style.top = '2px';
          nEl.style.transform = 'translateX(-50%)';
        }
      }

      // 2. Bridges
      if (WE && WE.getBridgeSpecs) {
        var brs = WE.getBridgeSpecs(state.realm) || [];
        ctx.fillStyle = '#c89b63';
        for (var bi = 0; bi < brs.length; bi++) {
          var br = brs[bi];
          if (Math.hypot(br.x - playerPos.x, br.z - playerPos.z) > rangeM + 22) continue;
          var bp = worldToMini(br.x, br.z);
          ctx.save();
          ctx.translate(bp[0], bp[1]);
          ctx.rotate((minimapRotate ? camYaw : 0) - (br.rotY || 0));
          ctx.fillRect(-3.5, -(br.length * scale * 0.5), 7, br.length * scale);
          ctx.restore();
        }
      }

      // 3. Villages & Castles (POIs)
      if (WE && WE.getPoiSpecs) {
        var pois = WE.getPoiSpecs(state.realm) || [];
        for (var pi = 0; pi < pois.length; pi++) {
          var poi = pois[pi];
          var pp = worldToMini(poi.x, poi.z);
          if (pp[0] < -10 || pp[0] > W + 10 || pp[1] < -10 || pp[1] > H + 10) continue;
          ctx.fillStyle = poi.kind === 'castle_city' ? '#38bdf8' : '#fbbf24';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.fillRect(pp[0] - 4.5, pp[1] - 4.5, 9, 9);
          ctx.strokeRect(pp[0] - 4.5, pp[1] - 4.5, 9, 9);
        }
      }

      // 4. Nearby Ore Veins (cyan diamonds)
      if (activeStreamedWorld && activeStreamedWorld.activeChunkOres) {
        var ores = activeStreamedWorld.activeChunkOres;
        ctx.fillStyle = '#38bdf8';
        for (var oi = 0; oi < ores.length; oi++) {
          var ore = ores[oi];
          if (!ore || !ore.active) continue;
          var op = worldToMini(ore.x, ore.z);
          if (op[0] < 0 || op[0] > W || op[1] < 0 || op[1] > H) continue;
          ctx.beginPath();
          ctx.moveTo(op[0], op[1] - 3);
          ctx.lineTo(op[0] + 2.8, op[1]);
          ctx.lineTo(op[0], op[1] + 3);
          ctx.lineTo(op[0] - 2.8, op[1]);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 4b. Nearby Fishing Spots (bright aqua ring + gold dot so they stand out instantly!)
      if (activeStreamedWorld && activeStreamedWorld.activeFishingSpots) {
        var fSpots = activeStreamedWorld.activeFishingSpots;
        for (var fi3 = 0; fi3 < fSpots.length; fi3++) {
          var fsp = fSpots[fi3];
          if (!fsp) continue;
          var fp = worldToMini(fsp.x, fsp.z);
          if (fp[0] < -4 || fp[0] > W + 4 || fp[1] < -4 || fp[1] > H + 4) continue;
          ctx.beginPath(); ctx.arc(fp[0], fp[1], 4.2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(34, 211, 238, 0.35)'; ctx.fill();
          ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.beginPath(); ctx.arc(fp[0], fp[1], 1.8, 0, Math.PI * 2);
          ctx.fillStyle = '#fde047'; ctx.fill();
        }
      }

      // 4c. Active System Gate Challenge Rift Portal
      if (activeGateChallenge) {
        var gp2 = worldToMini(activeGateChallenge.centerX, activeGateChallenge.centerZ);
        if (gp2[0] >= -8 && gp2[0] <= W + 8 && gp2[1] >= -8 && gp2[1] <= H + 8) {
          ctx.beginPath(); ctx.arc(gp2[0], gp2[1], 6.5, 0, Math.PI * 2);
          ctx.fillStyle = activeGateChallenge.red ? 'rgba(239,68,68,0.45)' : 'rgba(56,189,248,0.45)'; ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }

      // 5. Villager NPCs & Death (emerald dots; Death stands out in bright violet!)
      for (var ni = 0; ni < villagerNpcs.length; ni++) {
        var npc = villagerNpcs[ni];
        if (!npc || !npc.ref || !npc.ref.group) continue;
        var np = worldToMini(npc.ref.group.position.x, npc.ref.group.position.z);
        if (np[0] < 0 || np[0] > W || np[1] < 0 || np[1] > H) continue;
        if (npc.role === 'death') {
          ctx.fillStyle = '#c084fc';
          ctx.beginPath(); ctx.arc(np[0], np[1], 3.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#faf5ff'; ctx.lineWidth = 1.2; ctx.stroke();
        } else {
          ctx.fillStyle = '#4ade80';
          ctx.beginPath(); ctx.arc(np[0], np[1], 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // 6. Ground Loot Drops (bright yellow dots)
      ctx.fillStyle = '#fef08a';
      for (var di = 0; di < groundDrops.length; di++) {
        var dr = groundDrops[di];
        if (!dr || !dr.group) continue;
        var dp = worldToMini(dr.group.position.x, dr.group.position.z);
        if (dp[0] < 0 || dp[0] > W || dp[1] < 0 || dp[1] > H) continue;
        ctx.beginPath(); ctx.arc(dp[0], dp[1], 2.2, 0, Math.PI * 2); ctx.fill();
      }

      // 7. Monsters & Named Bosses
      for (var mi = 0; mi < monsters.length; mi++) {
        var mon = monsters[mi];
        if (!mon || mon.dead || !mon.group || !mon.group.visible) continue;
        var mp = worldToMini(mon.group.position.x, mon.group.position.z);
        if (mp[0] < 0 || mp[0] > W || mp[1] < 0 || mp[1] > H) continue;
        var isB = !!(mon.def && (mon.def.namedBoss || mon.def.boss));
        ctx.fillStyle = isB ? '#facc15' : (mon.def.temperament === 'hostile' ? '#ef4444' : '#fb923c');
        ctx.beginPath();
        ctx.arc(mp[0], mp[1], isB ? 4.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
        if (isB) {
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      // 8. Center Player Chevron (always centered)
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(minimapRotate ? 0 : -camYaw);
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.2, 5.2);
      ctx.lineTo(0, 2.2);
      ctx.lineTo(-5.2, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 9. Subtle inner vignette frame
      ctx.strokeStyle = 'rgba(232, 198, 128, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, W - 2, H - 2);
    }

    /* ==================== HUD & MODALS ==================== */
    var qpButtonsBuilt = false;
    function renderQuickPrayerBar() {
      var RS = window.RpgSystems;
      var row = document.getElementById('qp-row');
      var meta = document.getElementById('qp-meta');
      if (!row || !RS || !RS.PRAYERS) return;
      var pLv = getPrayerLevel();
      var pSk = (state.skills && state.skills.prayer) || { level: 0, xp: 0 };
      var nxtXp = RS.skillXpToNext ? RS.skillXpToNext(pLv) : 30;
      if (meta) {
        meta.textContent = '🙏 Prayer Lv ' + pLv + ' (' + pSk.xp + '/' + nxtXp + ') · ' + Math.round(state.prayer || 0) + '/' + (state.maxPrayer || 16);
      }
      if (!qpButtonsBuilt) {
        row.textContent = '';
        RS.PRAYERS.forEach(function (pr) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'qp-btn';
          b.id = 'qp-' + pr.id;
          b.title = pr.name + ' (' + pr.tag + ') — Req Prayer Lv ' + pr.reqLv;
          b.innerHTML = '<span>' + pr.icon + '</span><small>' + (pr.short || pr.name.split(' ')[0]) + '</small>';
          b.addEventListener('pointerdown', function (e) {
            e.preventDefault(); e.stopPropagation();
            toggleCombatPrayer(pr.id);
          });
          row.appendChild(b);
        });
        qpButtonsBuilt = true;
      }
      RS.PRAYERS.forEach(function (pr) {
        var b = document.getElementById('qp-' + pr.id);
        if (!b) return;
        var unlocked = pLv >= pr.reqLv;
        var active = unlocked && !!(state.activePrayers && state.activePrayers[pr.id]);
        b.classList.toggle('active', active);
        b.classList.toggle('locked', !unlocked);
        var sm = b.querySelector('small');
        if (sm) sm.textContent = unlocked ? (pr.short || pr.name.split(' ')[0]) : ('Lv' + pr.reqLv);
      });
    }

    function updateHUD() {
      var lvEl = document.getElementById('hud-lv');
      if (!lvEl) return;
      var RS = window.RpgSystems;
      lvEl.textContent = state.level >= MAX_HERO_LEVEL ? 'Lv 200 MAX' : ('Lv ' + state.level + '/200');

      var rankEl = document.getElementById('hud-rank');
      if (rankEl) {
        var rInfo = RS ? RS.getRankInfo(state.rank) : { id: state.rank, title: state.rank + '-Rank', color: '#38bdf8' };
        rankEl.textContent = rInfo.id === 'M' ? 'Monarch' : (rInfo.id + '-Rank');
        rankEl.style.color = rInfo.color;
      }

      document.getElementById('hud-realm').textContent = REALMS[state.realm].name.split(' ')[0];
      var dnEl = document.getElementById('hud-daynight');
      if (dnEl) {
        var ph = getDayPhaseInfo();
        dnEl.textContent = ph.isNight ? '🌙 Night (+Loot)' : (ph.icon + ' ' + ph.label);
        dnEl.style.color = ph.isNight ? '#e9d5ff' : (ph.label === 'Dusk' || ph.label === 'Dawn' ? '#fde68a' : '#fef3c7');
        dnEl.style.borderColor = ph.isNight ? 'rgba(192,132,252,0.55)' : '';
        dnEl.style.background = ph.isNight ? 'rgba(59,28,112,0.68)' : '';
      }
      document.getElementById('hud-gold').textContent = String(state.gold);
      document.getElementById('hud-wood').textContent = String(state.wood);
      var oreEl = document.getElementById('hud-ore');
      if (oreEl) oreEl.textContent = String(state.ore || 0);
      var prEl = document.getElementById('hud-pr');
      var anyPrayerOn = Object.keys(state.activePrayers || {}).some(function (k) { return !!state.activePrayers[k]; });
      var pLv = getPrayerLevel();
      if (prEl) {
        prEl.textContent = 'Lv' + pLv + ' · ' + Math.round(state.prayer || 0) + '/' + (state.maxPrayer || 16);
        prEl.style.color = anyPrayerOn ? '#67e8f9' : '#e2e8f0';
      }
      renderQuickPrayerBar();

      document.getElementById('hud-tp').textContent = state.tp + ' TP';
      document.getElementById('btn-talents').classList.toggle('has-tp', state.tp > 0);

      var camBtn = document.getElementById('btn-cam');
      if (camBtn) camBtn.textContent = state.cameraMode === 'first' ? '1P Cam' : '3P Cam';

      var runBtn = document.getElementById('btn-run');
      if (runBtn) {
        var rOn = state.runningMode !== false;
        runBtn.textContent = rOn ? 'RUN: ON' : 'WALK';
        runBtn.classList.toggle('active', rOn);
      }
      var eatBtn = document.getElementById('btn-eat');
      if (eatBtn) {
        var eqF = getEquippedFishSpec();
        var eqFQ = eqF ? ((state.cookedFish && state.cookedFish[eqF.id]) || 0) : 0;
        if (eqF && eqFQ > 0) {
          var shortF = eqF.name.split(' ').pop();
          eatBtn.textContent = shortF.slice(0, 6).toUpperCase() + ' (' + eqFQ + ')';
          eatBtn.title = 'Eat Equipped ' + eqF.name + ' (+' + eqF.heal + ' HP) [Y]';
        } else {
          eatBtn.textContent = 'EAT (' + getTotalCookedFishCount() + ')';
          eatBtn.title = 'Eat Cooked Fish [Y] (Equip preferred fish in Equip or Bag)';
        }
      }
      var buryBtn = document.getElementById('btn-bury');
      if (buryBtn) {
        var sCnt = getTotalSoulRemainsCount();
        buryBtn.textContent = 'BURY (' + sCnt + ')';
        buryBtn.classList.toggle('loot-ready', sCnt > 0 && pLv === 0);
      }

      var qPill = document.getElementById('quest-pill');
      if (qPill && RS) {
        var dailyObj = ensureDailyTrials();
        var dailySuffix = '';
        if (dailyObj && dailyObj.tasks) {
          var doneCnt = dailyObj.tasks.filter(function (t) { return (t.prog || 0) >= t.goal; }).length;
          var claimable = dailyObj.tasks.some(function (t) { return !t.claimed && (t.prog || 0) >= t.goal; }) || (doneCnt === dailyObj.tasks.length && !dailyObj.grandClaimed);
          dailySuffix = claimable ? ' · 🎁 Claim Daily!' : (' · 📋 Daily ' + doneCnt + '/' + dailyObj.tasks.length);
        }
        var clueSuffix = '';
        if (state.activeClue && Array.isArray(state.activeClue.steps)) {
          clueSuffix = ' · 🗺️ ' + (state.activeClue.short || 'Clue') + ' ' + (state.activeClue.stepIdx + 1) + '/' + state.activeClue.steps.length;
        } else {
          var clueBagCnt = getTotalClueScrollCount();
          if (clueBagCnt > 0) clueSuffix = ' · 🗺️ ' + clueBagCnt + ' Clue' + (clueBagCnt > 1 ? 's' : '');
        }
        if (state.questIdx < RS.QUEST_CHAPTERS.length) {
          var q = RS.QUEST_CHAPTERS[state.questIdx];
          var goalNames = {
            chop: 'Chop', mine: 'Mine', kill: 'Slay', fish: 'Fish', cook: 'Cook',
            farm: 'Farm', forge: 'Forge', upgrade: 'Upgrade', realmKill: 'Kills', bossKill: 'Bosses'
          };
          var parts = [];
          Object.keys(q.goals || {}).forEach(function (gk) {
            if (gk === 'realm') return;
            parts.push((goalNames[gk] || gk) + ' ' + (state.questProg[gk] || 0) + '/' + q.goals[gk]);
          });
          qPill.textContent = '📜 ' + q.title.replace(/^[IVX]+\.\s*/, '') + ' · ' + parts.join(', ') + dailySuffix + clueSuffix;
        } else {
          qPill.textContent = '👑 Sovereign Architect' + dailySuffix + clueSuffix;
        }
      }

      document.getElementById('hp-fill').style.width = clamp((state.hp / state.maxHp) * 100, 0, 100) + '%';
      document.getElementById('hp-text').textContent = Math.round(state.hp) + ' / ' + state.maxHp;
      document.getElementById('mp-fill').style.width = clamp((state.mp / state.maxMp) * 100, 0, 100) + '%';
      document.getElementById('mp-text').textContent = Math.round(state.mp) + ' / ' + state.maxMp;
      if (state.level >= MAX_HERO_LEVEL) {
        document.getElementById('xp-fill').style.width = '100%';
        document.getElementById('xp-text').textContent = 'MAX LEVEL 200';
      } else {
        var needXp = Math.max(1, state.xpToNext || getXpToNextLevel(state.level));
        document.getElementById('xp-fill').style.width = clamp((state.xp / needXp) * 100, 0, 100) + '%';
        document.getElementById('xp-text').textContent = state.xp + ' / ' + needXp + ' XP';
      }

      document.getElementById('btn-pot').textContent = 'POT (' + state.potions + ')';
      var cleaveBtn = document.getElementById('btn-cleave');
      if (cleaveBtn) cleaveBtn.textContent = state.cleaveCd > 0 ? ('CLV ' + Math.ceil(state.cleaveCd) + 's') : 'CLEAVE';
      var ariseBtn = document.getElementById('btn-arise');
      if (ariseBtn) {
        if (pendingSoulOrbs.length > 0) {
          ariseBtn.textContent = 'CAPTURE! ' + Math.ceil(pendingSoulOrbs[0].life) + 's';
          ariseBtn.classList.add('loot-ready');
          ariseBtn.style.background = 'linear-gradient(135deg,#7e22ce,#a855f7)';
        } else {
          ariseBtn.textContent = 'ARISE ' + shadowAllies.length + '/' + getAriseMaxSlots();
          ariseBtn.classList.remove('loot-ready');
          ariseBtn.style.background = '';
        }
      }

      var gBtn = document.getElementById('btn-gather');
      var nearOre = false, nearTree = false;
      if (activeStreamedWorld && activeStreamedWorld.activeChunkOres) {
        var ores = activeStreamedWorld.activeChunkOres;
        for (var oi = 0; oi < ores.length; oi++) {
          if (ores[oi].active && Math.hypot(ores[oi].x - playerPos.x, ores[oi].z - playerPos.z) < 5.2) { nearOre = true; break; }
        }
      }
      if (!nearOre) {
        for (var ti2 = 0; ti2 < trees.length; ti2++) {
          if (!trees[ti2].felled && Math.hypot(trees[ti2].x - playerPos.x, trees[ti2].z - playerPos.z) < 5.2) { nearTree = true; break; }
        }
      }
      var tapBtn = document.getElementById('interact-tap-btn');
      var tapLabel = '';
      if (isNearActiveClueDig()) {
        gBtn.textContent = 'DIG CLUE (E)';
        gBtn.classList.add('loot-ready');
        tapLabel = '🗺️ Tap: Dig Clue Site!';
      } else if (nearestLoot) {
        gBtn.textContent = 'LOOT (E)';
        gBtn.classList.add('loot-ready');
        tapLabel = '✨ Tap: Loot ' + (nearestLoot.label || 'Drop');
      } else if (nearestInteract === 'buyer') {
        gBtn.textContent = 'TIMBER';
        gBtn.classList.add('loot-ready');
        tapLabel = '🪵 Tap: Timber Buyer';
      } else if (nearestInteract === 'blacksmith') {
        gBtn.textContent = 'FORGE (E)';
        gBtn.classList.add('loot-ready');
        tapLabel = '🔨 Tap: Blacksmith Forge';
      } else if (nearestInteract === 'portal') {
        gBtn.textContent = 'PORTAL';
        gBtn.classList.remove('loot-ready');
        tapLabel = '🌀 Tap: Realm Portal';
      } else if (nearestInteract && typeof nearestInteract === 'object') {
        var knd = nearestInteract.kind;
        if (knd === 'gate') { gBtn.textContent = 'GATE'; tapLabel = '🌀 Tap: Inspect System Gate'; }
        else if (knd === 'npc') {
          if (nearestInteract.npc && nearestInteract.npc.role === 'death') {
            gBtn.textContent = 'DEATH (E)';
            var dvCnt = (state.deathVault && state.deathVault.length) || 0;
            tapLabel = '💀 Tap: Talk to Death' + (dvCnt ? (' (' + dvCnt + ' Lost Item' + (dvCnt > 1 ? 's' : '') + ')') : ' (Reclaim Vault)');
          } else {
            gBtn.textContent = 'TALK (E)';
            tapLabel = '💬 Tap: Talk to ' + ((nearestInteract.npc && nearestInteract.npc.name) || 'Townsfolk');
          }
        }
        else if (knd === 'stall') { gBtn.textContent = 'SHOP'; tapLabel = '🛒 Tap: ' + ((nearestInteract.station && nearestInteract.station.name) || nearestInteract.name || 'Market Shop'); }
        else if (knd === 'shrine') { gBtn.textContent = 'SHRINE'; tapLabel = '🙏 Tap: Pray at Shrine'; }
        else if (knd === 'hearth' || knd === 'campfire') { gBtn.textContent = 'COOK'; tapLabel = '🔥 Tap: Cook at Hearth'; }
        else if (knd === 'farm') { gBtn.textContent = 'FARM'; tapLabel = '🌱 Tap: Tend Herb Plot'; }
        else if (knd === 'fish') { gBtn.textContent = 'FISH'; tapLabel = '🎣 Tap: Cast Fishing Line'; }
        else if (knd === 'waystone') { gBtn.textContent = 'STONE'; tapLabel = '🪨 Tap: Waystone Travel'; }
        gBtn.classList.add('loot-ready');
      } else if (nearOre) {
        gBtn.textContent = 'MINE';
        gBtn.classList.add('loot-ready');
        tapLabel = '⛏️ Tap: Mine Ore Vein';
      } else if (nearTree) {
        gBtn.textContent = 'CHOP';
        gBtn.classList.add('loot-ready');
        tapLabel = '🪓 Tap: Chop Tree';
      } else {
        gBtn.textContent = 'GATHER';
        gBtn.classList.remove('loot-ready');
      }
      if (tapBtn) {
        if (tapLabel && !activeModal && !(fishingMini && fishingMini.active)) {
          if (tapBtn.textContent !== tapLabel) tapBtn.textContent = tapLabel;
          tapBtn.classList.add('visible');
        } else {
          tapBtn.classList.remove('visible');
        }
      }

      // Live Coordinates tucked inside the bottom edge of the top-right Mini-Map
      var coordsEl = document.getElementById('hud-coords');
      if (coordsEl && playerPos) {
        var cTxt = Math.round(playerPos.x) + ', ' + Math.round(playerPos.z);
        if (coordsEl.textContent !== cTxt) coordsEl.textContent = cTxt;
      }

      // Old top-screen target bar permanently disabled (monster HP bars now appear above monsters only)
      var tb = document.getElementById('target-bar');
      if (tb && tb.style.display !== 'none') tb.style.display = 'none';
    }

    var selectedSkillTreeId = 'st_awakened';

    function getCenterConnectedOwnedTalents() {
      var tree = getSkillTreeNodes();
      var nodeMap = {};
      for (var i = 0; i < tree.length; i++) nodeMap[tree[i].id] = tree[i];
      var connected = {};
      if (!state.talents || !state.talents['st_awakened']) return connected;
      connected['st_awakened'] = true;
      var changed = true;
      while (changed) {
        changed = false;
        for (var j = 0; j < tree.length; j++) {
          var nd = tree[j];
          if (connected[nd.id] || !state.talents[nd.id]) continue;
          if (nd.req && nd.req.some(function (r) { return !!connected[r]; })) {
            connected[nd.id] = true;
            changed = true;
          }
        }
      }
      return connected;
    }

    function canUnlockTreeNode(node) {
      if (!node || state.talents[node.id]) return false;
      if (node.id === 'st_awakened') return true;
      if (!state.talents['st_awakened']) return false;
      if (!node.req || !node.req.length) return false;
      var connected = getCenterConnectedOwnedTalents();
      return node.req.some(function (rid) { return !!connected[rid]; });
    }

    function unlockTreeNode(node) {
      if (!node || state.talents[node.id]) return false;
      if (!canUnlockTreeNode(node)) { showToast("Talents must be unlocked outward from the center (Adventurer's Heart)!", 2200); return false; }
      if (state.tp < node.cost) { showToast('Need ' + node.cost + ' TP!', 1800); return false; }
      state.tp -= node.cost;
      state.talents[node.id] = 1;
      recomputeBuffs(); saveGame();
      playTone(620, 0.12, 'triangle', 0.07);
      showToast('Unlocked ' + node.name + '!', 2000);
      return true;
    }

    function getGearSellPrice(it) {
      if (!it) return 0;
      return Math.round(10 * (RARITY_MULT[it.rarity] || 1) * (1 + (it.level || 1) * 0.25) * (1 + (it.upgradeLv || 0) * 0.3));
    }

    function salvageGearUids(uids) {
      var valid = (uids || []).filter(function (u) {
        var it = state.inventory.find(function (x) { return x.uid === u; });
        return it && state.equipped[it.slot] !== it.uid;
      });
      if (!valid.length) return null;
      var dropSet = {};
      var gained = { mat_fang: 0, mat_shard: 0, mat_core: 0, mat_heart: 0 };
      valid.forEach(function (u) {
        dropSet[u] = true;
        var it = state.inventory.find(function (x) { return x.uid === u; });
        var rIdx = it ? RARITY_ORDER.indexOf(it.rarity) : 0;
        var upBonus = it && it.upgradeLv ? Math.floor(it.upgradeLv / 2) : 0;
        if (rIdx >= 5) { gained.mat_heart += 1; gained.mat_core += 1 + upBonus; }
        else if (rIdx >= 3) { gained.mat_core += 1; gained.mat_shard += 1 + upBonus; }
        else if (rIdx >= 2) { gained.mat_shard += 1 + upBonus; gained.mat_fang += 1; }
        else { gained.mat_fang += 1 + (rIdx >= 1 ? 1 : 0) + upBonus; }
      });
      state.inventory = state.inventory.filter(function (it) { return !dropSet[it.uid]; });
      var parts = [];
      if (gained.mat_fang > 0) { state.upgradeMats.mat_fang = (state.upgradeMats.mat_fang || 0) + gained.mat_fang; parts.push('+' + gained.mat_fang + ' Monster Fang' + (gained.mat_fang > 1 ? 's' : '')); }
      if (gained.mat_shard > 0) { state.upgradeMats.mat_shard = (state.upgradeMats.mat_shard || 0) + gained.mat_shard; parts.push('+' + gained.mat_shard + ' Tempered Shard' + (gained.mat_shard > 1 ? 's' : '')); }
      if (gained.mat_core > 0) { state.upgradeMats.mat_core = (state.upgradeMats.mat_core || 0) + gained.mat_core; parts.push('+' + gained.mat_core + ' Runic Core' + (gained.mat_core > 1 ? 's' : '')); }
      if (gained.mat_heart > 0) { state.upgradeMats.mat_heart = (state.upgradeMats.mat_heart || 0) + gained.mat_heart; parts.push('+' + gained.mat_heart + ' Chimera Heart' + (gained.mat_heart > 1 ? 's' : '')); }
      var summary = '🔨 Salvaged ' + valid.length + ' gear item' + (valid.length > 1 ? 's' : '') + ' → Received ' + parts.join(', ') + '!';
      salvageBanner = { text: summary, until: Date.now() + 4500 };
      playTone(540, 0.14, 'triangle', 0.08);
      showToast(summary, 3200);
      saveGame();
      updateHUD();
      return { count: valid.length, gained: gained, summary: summary };
    }

    var activeStallRef = null;
    function openStallModal(station, preserveScroll) {
      var bd = document.getElementById('modal-backdrop');
      var title = document.getElementById('modal-title');
      var body = document.getElementById('modal-body');
      var keepScroll = (preserveScroll && activeModal === 'stall') ? body.scrollTop : 0;
      if (activeModal !== 'stall') modalOpenedAt = performance.now();
      activeModal = 'stall';
      activeStallRef = station || { name: 'Market Stall', subKind: 'peddler' };
      var RS = window.RpgSystems;
      body.textContent = '';
      body.style.overflowX = 'hidden';
      body.scrollLeft = 0;
      bd.style.display = 'flex';
      var kind = (activeStallRef && (activeStallRef.subKind || activeStallRef.stallKind)) || 'peddler';
      title.textContent = (activeStallRef ? activeStallRef.name : 'Market Stall') + ' · Gold: ' + state.gold + 'g';

      var topStrip = document.createElement('div'); topStrip.className = 'buff-strip';
      var totalLootCnt = Object.keys(state.lootBag || {}).reduce(function (a, k) { return a + (state.lootBag[k] || 0); }, 0);
      ['🪙 ' + state.gold + 'g', '🪵 Wood ' + state.wood, '⛏️ Ore ' + (state.ore || 0), '🎒 Loot ' + totalLootCnt, '🐟 Raw Fish ' + Object.keys(state.rawFish || {}).reduce(function (a, k) { return a + state.rawFish[k]; }, 0)].forEach(function (t) {
        var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.textContent = t; topStrip.appendChild(sp);
      });
      body.appendChild(topStrip);

      // Buy / Sell Tab Bar (Selling is exclusive to Town Stalls & NPC Merchants)
      var modeBar = document.createElement('div'); modeBar.className = 'pill-bar';
      [['buy', '🛒 Buy Wares'], ['sell', '🪙 Sell Gear, Loot & Supplies']].forEach(function (pair) {
        var b = document.createElement('button'); b.type = 'button';
        b.className = 'pill-btn' + (stallUiState.tab === pair[0] ? ' active' : '');
        b.textContent = pair[1];
        b.onclick = function () { stallUiState.tab = pair[0]; openStallModal(activeStallRef, false); };
        modeBar.appendChild(b);
      });
      if (kind === 'weapons') {
        var fOpen = document.createElement('button'); fOpen.type = 'button'; fOpen.className = 'pill-btn';
        fOpen.textContent = '🔨 Town Forge & Tempering';
        fOpen.onclick = function () { openModal('forge', 'craft'); };
        modeBar.appendChild(fOpen);
      }
      body.appendChild(modeBar);

      if (stallUiState.tab === 'sell') {
        // ---- SELL TO MERCHANT TAB ----
        var unequippedGear = state.inventory.filter(function (it) { return state.equipped[it.slot] !== it.uid; });
        var hGear = document.createElement('h4'); hGear.style.margin = '4px 0 6px';
        hGear.textContent = '⚔️ Sell Unequipped Equipment (' + unequippedGear.length + ')';
        body.appendChild(hGear);

        var gCtrl = document.createElement('div'); gCtrl.className = 'pill-bar';
        var sMulti = document.createElement('button'); sMulti.type = 'button';
        sMulti.className = 'pill-btn' + (stallUiState.multiMode ? ' active' : '');
        sMulti.textContent = stallUiState.multiMode ? '☑️ Select Multiple: ON' : '☐ Select Multiple Gear';
        sMulti.onclick = function () {
          stallUiState.multiMode = !stallUiState.multiMode;
          if (!stallUiState.multiMode) stallUiState.selected = {};
          openStallModal(activeStallRef, true);
        };
        gCtrl.appendChild(sMulti);
        body.appendChild(gCtrl);

        if (stallUiState.multiMode) {
          var selUids = unequippedGear.filter(function (it) { return !!stallUiState.selected[it.uid]; }).map(function (it) { return it.uid; });
          var selGold = selUids.reduce(function (acc, u) {
            var it = state.inventory.find(function (x) { return x.uid === u; });
            return acc + (it ? getGearSellPrice(it) : 0);
          }, 0);
          var smBar = document.createElement('div'); smBar.className = 'multi-bar';
          var smLbl = document.createElement('strong'); smLbl.style.fontSize = '12px'; smLbl.textContent = 'Selected: ' + selUids.length;
          smBar.appendChild(smLbl);
          var bAllU = document.createElement('button'); bAllU.type = 'button'; bAllU.className = 'pill-btn';
          bAllU.textContent = 'Select All';
          bAllU.onclick = function () { unequippedGear.forEach(function (it) { stallUiState.selected[it.uid] = true; }); openStallModal(activeStallRef, true); };
          smBar.appendChild(bAllU);
          var bClrU = document.createElement('button'); bClrU.type = 'button'; bClrU.className = 'pill-btn';
          bClrU.textContent = 'Clear';
          bClrU.onclick = function () { stallUiState.selected = {}; openStallModal(activeStallRef, true); };
          smBar.appendChild(bClrU);
          var bSellSelG = document.createElement('button'); bSellSelG.type = 'button'; bSellSelG.className = 'pill-btn danger';
          bSellSelG.disabled = selUids.length === 0;
          bSellSelG.textContent = '🪙 Sell Selected (+' + selGold + 'g)';
          bSellSelG.onclick = function () {
            if (!selUids.length) return;
            var dropSet = {}; selUids.forEach(function (u) { dropSet[u] = true; });
            state.inventory = state.inventory.filter(function (it) { return !dropSet[it.uid]; });
            state.gold += selGold;
            stallUiState.selected = {};
            playTone(720, 0.14, 'triangle', 0.08);
            showToast('Sold ' + selUids.length + ' gear items for +' + selGold + 'g!', 2200);
            saveGame(); updateHUD(); openStallModal(activeStallRef, true);
          };
          smBar.appendChild(bSellSelG);
          body.appendChild(smBar);
        }

        if (!unequippedGear.length) {
          var noG = document.createElement('div'); noG.style.cssText = 'font-size:11.5px;color:#94a3b8;margin-bottom:10px;';
          noG.textContent = 'No unequipped gear to sell right now.';
          body.appendChild(noG);
        } else {
          var sgGrid = document.createElement('div'); sgGrid.className = 'grid-cards';
          unequippedGear.forEach(function (it) {
            var isSel = !!(stallUiState.multiMode && stallUiState.selected[it.uid]);
            var val = getGearSellPrice(it);
            var eff = getItemEffectiveStats(it);
            var c = document.createElement('div'); c.className = 'card' + (isSel ? ' selected' : '');
            c.innerHTML =
              '<strong style="color:' + (RARITY_COLORS[it.rarity] || '#fff') + '">' + it.name + (it.upgradeLv ? ' [+' + it.upgradeLv + ']' : '') + '</strong>' +
              '<span style="font-size:10.5px;color:#cbd5e1">' + it.rarity.toUpperCase() + ' · ' + it.slot + ' · Lv ' + it.level + '</span>' +
              '<span style="font-size:10.5px;color:#94a3b8">' + Object.keys(eff).map(function (k) { return k + ' +' + eff[k]; }).join(', ') + '</span>';
            var btn = document.createElement('button'); btn.type = 'button';
            if (stallUiState.multiMode) {
              btn.style.background = isSel ? '#0284c7' : '#334155';
              btn.textContent = isSel ? '☑ Selected (' + val + 'g)' : '☐ Select (' + val + 'g)';
              btn.onclick = function () {
                if (stallUiState.selected[it.uid]) delete stallUiState.selected[it.uid];
                else stallUiState.selected[it.uid] = true;
                openStallModal(activeStallRef, true);
              };
            } else {
              btn.style.background = '#78350f';
              btn.textContent = '🪙 Sell (+' + val + 'g)';
              btn.onclick = function () {
                state.inventory = state.inventory.filter(function (x) { return x.uid !== it.uid; });
                state.gold += val;
                playTone(720, 0.12, 'triangle', 0.07);
                showToast('Sold ' + it.name + ' for +' + val + 'g!', 1800);
                saveGame(); updateHUD(); openStallModal(activeStallRef, true);
              };
            }
            c.appendChild(btn); sgGrid.appendChild(c);
          });
          body.appendChild(sgGrid);
        }

        // Monster Loot, Relics, Treasures & Parts
        var lootCatalog = (RS && RS.MONSTER_LOOT_CATALOG) ? RS.MONSTER_LOOT_CATALOG : [];
        var ownedLoot = lootCatalog.filter(function (ml) { return state.lootBag && (state.lootBag[ml.id] || 0) > 0; });
        var hLoot = document.createElement('h4'); hLoot.style.margin = '12px 0 6px';
        hLoot.textContent = '🐉 Sell Monster Loot, Parts & Treasures (' + ownedLoot.length + ' types)';
        body.appendChild(hLoot);

        var treasureVal = ownedLoot.filter(function (m) { return m.cat === 'treasure'; }).reduce(function (a, m) { return a + (state.lootBag[m.id] || 0) * m.gold; }, 0);
        if (treasureVal > 0) {
          var tBtn = document.createElement('button'); tBtn.type = 'button'; tBtn.className = 'pill-btn active';
          tBtn.style.marginBottom = '8px';
          tBtn.textContent = '👑 Sell All Merchant Treasures (+' + treasureVal + 'g)';
          tBtn.onclick = function () {
            var earn = 0;
            ownedLoot.forEach(function (m) {
              if (m.cat === 'treasure') {
                earn += (state.lootBag[m.id] || 0) * m.gold;
                delete state.lootBag[m.id];
              }
            });
            state.gold += earn; playTone(760, 0.16, 'triangle', 0.08);
            showToast('Sold all merchant treasures for +' + earn + 'g!', 2200);
            saveGame(); updateHUD(); openStallModal(activeStallRef, true);
          };
          body.appendChild(tBtn);
        }

        if (ownedLoot.length) {
          var mlGrid = document.createElement('div'); mlGrid.className = 'grid-cards';
          ownedLoot.forEach(function (ml) {
            var qty = state.lootBag[ml.id] || 0;
            var c = document.createElement('div'); c.className = 'card';
            c.innerHTML =
              '<strong style="color:' + (ml.color || '#fde68a') + '">' + ml.icon + ' ' + ml.name + ' x' + qty + '</strong>' +
              '<span style="font-size:10.5px;color:#cbd5e1">' + ml.short + '</span>';
            var row = document.createElement('div'); row.className = 'btn-row-sm';
            var s1 = document.createElement('button'); s1.type = 'button'; s1.style.background = '#78350f';
            s1.textContent = 'Sell 1 (+' + ml.gold + 'g)';
            s1.onclick = function () {
              state.lootBag[ml.id] = (state.lootBag[ml.id] || 0) - 1;
              if (state.lootBag[ml.id] <= 0) delete state.lootBag[ml.id];
              state.gold += ml.gold; playTone(700, 0.1, 'triangle', 0.06);
              showToast('Sold ' + ml.name + ' for +' + ml.gold + 'g!', 1600);
              saveGame(); updateHUD(); openStallModal(activeStallRef, true);
            };
            row.appendChild(s1);
            if (qty > 1) {
              var sAll = document.createElement('button'); sAll.type = 'button'; sAll.style.background = '#92400e';
              sAll.textContent = 'Sell All (+' + (qty * ml.gold) + 'g)';
              sAll.onclick = function () {
                var e = qty * ml.gold;
                delete state.lootBag[ml.id];
                state.gold += e; playTone(740, 0.14, 'triangle', 0.07);
                showToast('Sold ' + qty + 'x ' + ml.name + ' for +' + e + 'g!', 1800);
                saveGame(); updateHUD(); openStallModal(activeStallRef, true);
              };
              row.appendChild(sAll);
            }
            c.appendChild(row); mlGrid.appendChild(c);
          });
          body.appendChild(mlGrid);
        }

        // Bulk Resource & Supply Selling (Accurate Tiered Wood, Ore, Raw/Cooked Fish, Herbs, Mats)
        var hRes = document.createElement('h4'); hRes.style.margin = '12px 0 6px';
        hRes.textContent = '🪵 Sell Resources & Supplies';
        body.appendChild(hRes);
        var sellBar = document.createElement('div'); sellBar.className = 'pill-bar';

        // Accurate tiered wood value
        var logGoldVal = 0;
        var tieredCount = 0;
        (RS && RS.LOG_TYPES ? RS.LOG_TYPES : []).forEach(function (lt) {
          var q = (state.logsByTier && state.logsByTier[lt.id]) || 0;
          tieredCount += q;
          logGoldVal += q * lt.gold;
        });
        if (state.wood > tieredCount) logGoldVal += (state.wood - tieredCount) * 8;
        var sellWood = document.createElement('button'); sellWood.type = 'button'; sellWood.className = 'pill-btn';
        sellWood.disabled = state.wood <= 0;
        sellWood.textContent = '🪵 Sell All Logs (' + state.wood + ' -> +' + logGoldVal + 'g)';
        sellWood.onclick = function () {
          if (state.wood <= 0) return;
          state.gold += logGoldVal; state.wood = 0; state.logsByTier = { log_oak: 0, log_birch: 0, log_ironwood: 0, log_ash: 0, log_astral: 0 };
          playTone(720, 0.14, 'triangle', 0.07);
          saveGame(); updateHUD(); showToast('Sold logs for +' + logGoldVal + 'g!');
          openStallModal(activeStallRef, true);
        };
        sellBar.appendChild(sellWood);

        if ((state.ore || 0) > 0) {
          var sellOre = document.createElement('button'); sellOre.type = 'button'; sellOre.className = 'pill-btn';
          sellOre.textContent = '⛏️ Sell All Ore (' + state.ore + ' -> +' + (state.ore * 11) + 'g)';
          sellOre.onclick = function () {
            var earnO = state.ore * 11; state.gold += earnO; state.ore = 0;
            playTone(720, 0.14, 'triangle', 0.07);
            saveGame(); updateHUD(); showToast('Sold mined ore for +' + earnO + 'g!');
            openStallModal(activeStallRef, true);
          };
          sellBar.appendChild(sellOre);
        }

        var rawKeys = Object.keys(state.rawFish || {}).filter(function (k) { return state.rawFish[k] > 0; });
        if (rawKeys.length) {
          var rawFishVal = rawKeys.reduce(function (acc, fid) {
            var sp = (RS && RS.FISH_SPECIES) ? RS.FISH_SPECIES.find(function (f) { return f.id === fid; }) : null;
            return acc + (state.rawFish[fid] || 0) * (sp ? sp.gold : 6);
          }, 0);
          var sellFish = document.createElement('button'); sellFish.type = 'button'; sellFish.className = 'pill-btn';
          sellFish.textContent = '🐟 Sell Raw Fish (+' + rawFishVal + 'g)';
          sellFish.onclick = function () {
            rawKeys.forEach(function (fid) { delete state.rawFish[fid]; });
            state.gold += rawFishVal; playTone(720, 0.14, 'triangle', 0.07);
            saveGame(); updateHUD(); showToast('Sold raw catch for +' + rawFishVal + 'g!');
            openStallModal(activeStallRef, true);
          };
          sellBar.appendChild(sellFish);
        }

        var cookedKeys = Object.keys(state.cookedFish || {}).filter(function (k) { return state.cookedFish[k] > 0; });
        if (cookedKeys.length) {
          var cookVal = cookedKeys.reduce(function (acc, fid) {
            var sp = (RS && RS.FISH_SPECIES) ? RS.FISH_SPECIES.find(function (f) { return f.id === fid; }) : null;
            return acc + (state.cookedFish[fid] || 0) * Math.round((sp ? sp.gold : 6) * 1.25);
          }, 0);
          var sellCook = document.createElement('button'); sellCook.type = 'button'; sellCook.className = 'pill-btn';
          sellCook.textContent = '🍖 Sell Cooked Fish (+' + cookVal + 'g)';
          sellCook.onclick = function () {
            cookedKeys.forEach(function (fid) { delete state.cookedFish[fid]; });
            state.gold += cookVal; playTone(720, 0.14, 'triangle', 0.07);
            saveGame(); updateHUD(); showToast('Sold cooked meals for +' + cookVal + 'g!');
            openStallModal(activeStallRef, true);
          };
          sellBar.appendChild(sellCook);
        }

        var herbTotal = Object.keys(state.herbs || {}).reduce(function (a, k) { return a + (state.herbs[k] || 0); }, 0);
        if (herbTotal > 0) {
          var sellHerbs = document.createElement('button'); sellHerbs.type = 'button'; sellHerbs.className = 'pill-btn';
          sellHerbs.textContent = '🌿 Sell Herbs (' + herbTotal + ' -> +' + (herbTotal * 16) + 'g)';
          sellHerbs.onclick = function () {
            var earnH = herbTotal * 16;
            Object.keys(state.herbs || {}).forEach(function (k) { state.herbs[k] = 0; });
            state.gold += earnH; playTone(720, 0.14, 'triangle', 0.07);
            saveGame(); updateHUD(); showToast('Sold herbs for +' + earnH + 'g!');
            openStallModal(activeStallRef, true);
          };
          sellBar.appendChild(sellHerbs);
        }
        body.appendChild(sellBar);

        body.scrollTop = keepScroll;
        requestAnimationFrame(function () { if (activeModal === 'stall') body.scrollTop = keepScroll; });
        return;
      }

      // ---- BUY WARES TAB (High Merchant Prices, Level-Gated, Dedicated Non-Combat Tools, Zero Mythic/Cosmic) ----
      var wares = [];
      if (kind === 'weapons') {
        wares = [
          { name: 'Iron Hunter Blade', desc: 'Balanced starter steel-edged sword · +10 ATK · +2% Crit (Uncommon)', price: 280, reqLv: 1, buy: function () { state.inventory.push({ uid: 'st_' + (++state.uidCounter), kind: 'gear', name: 'Iron Hunter Blade', slot: 'weapon', rarity: 'uncommon', level: 2, upgradeLv: 0, stats: { atk: 10, critChance: 2 } }); } },
          { name: 'Steel Woodcutter Hatchet', desc: 'Dedicated Axe Tool (Tier 2) · Chops Ironwood · +24% Wood Yield (Non-Combat · Req Lv 4)', price: 750, reqLv: 4, buy: function () { state.inventory.push({ uid: 'st_' + (++state.uidCounter), kind: 'gear', name: 'Steel Woodcutter Hatchet', slot: 'axe', rarity: 'uncommon', level: 4, upgradeLv: 0, toolKind: 'axe', toolTier: 1, stats: { woodYield: 24 } }); } },
          { name: 'Steel Prospect Pickaxe', desc: 'Dedicated Pickaxe Tool (Tier 2) · Mines Iron & Copper · +26% Ore Yield (Non-Combat · Req Lv 4)', price: 790, reqLv: 4, buy: function () { state.inventory.push({ uid: 'st_' + (++state.uidCounter), kind: 'gear', name: 'Steel Prospect Pickaxe', slot: 'pickaxe', rarity: 'uncommon', level: 4, upgradeLv: 0, toolKind: 'pickaxe', toolTier: 1, stats: { oreYield: 26 } }); } },
          { name: 'Mithril Felling Axe', desc: 'Dedicated Axe Tool (Tier 3) · Chops Ashen Cedar · +40% Wood Yield (Non-Combat · Req Lv 12)', price: 2450, reqLv: 12, buy: function () { state.inventory.push({ uid: 'st_' + (++state.uidCounter), kind: 'gear', name: 'Mithril Felling Axe', slot: 'axe', rarity: 'rare', level: 12, upgradeLv: 0, toolKind: 'axe', toolTier: 2, stats: { woodYield: 40 } }); } },
          { name: 'Mithril Deep-Delver Pick', desc: 'Dedicated Pickaxe Tool (Tier 3) · Mines Mithril Ore · +42% Ore Yield (Non-Combat · Req Lv 12)', price: 2650, reqLv: 12, buy: function () { state.inventory.push({ uid: 'st_' + (++state.uidCounter), kind: 'gear', name: 'Mithril Deep-Delver Pick', slot: 'pickaxe', rarity: 'rare', level: 12, upgradeLv: 0, toolKind: 'pickaxe', toolTier: 2, stats: { oreYield: 42 } }); } },
          { name: '2x Vein-Seeker Pick Oil', desc: 'Coat Pickaxe for +35% Mining Ore Yield (150s)', price: 240, reqLv: 1, buy: function () { state.lootBag.ml_miner_oil = (state.lootBag.ml_miner_oil || 0) + 2; } },
          { name: '2x Forester Edge Resin', desc: 'Coat Woodcutting Axe for +35% Log Yield (150s)', price: 240, reqLv: 1, buy: function () { state.lootBag.ml_wood_resin = (state.lootBag.ml_wood_resin || 0) + 2; } },
          { name: 'Pack of 3 Tempered Shards', desc: 'Forge tempering material for +3 to +6 upgrades (Req Lv 3)', price: 560, reqLv: 3, buy: function () { state.upgradeMats.mat_shard = (state.upgradeMats.mat_shard || 0) + 3; } }
        ];
      } else if (kind === 'angler') {
        var cookList = (RS && RS.FISH_SPECIES) ? RS.FISH_SPECIES : [];
        var pickA = cookList[2] || { id: 'fish_net_2', name: 'Reed Shiner', heal: 15 };
        var pickB = cookList[28] || { id: 'fish_fly_3', name: 'Cascade Salmon', heal: 29 };
        var pickC = cookList[82] || { id: 'fish_harpoon_7', name: 'Tidecutter Tuna', heal: 72 };
        wares = [
          { name: 'Ashwood Fly Fishing Pole', desc: 'Dedicated Fishing Pole (Tier 2) · +24% Fish Yield & Wider Catch Bar (Non-Combat · Req Lv 3)', price: 680, reqLv: 3, buy: function () { state.inventory.push({ uid: 'st_' + (++state.uidCounter), kind: 'gear', name: 'Ashwood Fly Fishing Pole', slot: 'fishingRod', rarity: 'uncommon', level: 3, upgradeLv: 0, toolKind: 'fishingRod', toolTier: 1, stats: { fishBonus: 24 } }); } },
          { name: 'Mithril-Reel Master Pole', desc: 'Dedicated Fishing Pole (Tier 3) · +40% Fish Yield & Bonus Catches (Non-Combat · Req Lv 10)', price: 2250, reqLv: 10, buy: function () { state.inventory.push({ uid: 'st_' + (++state.uidCounter), kind: 'gear', name: 'Mithril-Reel Master Pole', slot: 'fishingRod', rarity: 'rare', level: 10, upgradeLv: 0, toolKind: 'fishingRod', toolTier: 2, stats: { fishBonus: 40 } }); } },
          { name: '3x Spiced River Bait', desc: 'Boosts Fishing Yield +35% & widens Critical Zone (150s)', price: 180, reqLv: 1, buy: function () { state.lootBag.ml_angler_bait = (state.lootBag.ml_angler_bait || 0) + 3; } },
          { name: '3x Fine Fly Feathers', desc: 'Boosts Fishing Yield +35% (120s)', price: 155, reqLv: 1, buy: function () { state.lootBag.ml_feather_pack = (state.lootBag.ml_feather_pack || 0) + 3; } },
          { name: '3x Cooked ' + pickA.name, desc: 'Ready-to-eat trail ration (+' + pickA.heal + ' HP each)', price: 135, reqLv: 1, buy: function () { state.cookedFish[pickA.id] = (state.cookedFish[pickA.id] || 0) + 3; } },
          { name: '3x Cooked ' + pickB.name, desc: 'Mid-tier ration (+' + pickB.heal + ' HP each · Req Lv 4)', price: 390, reqLv: 4, buy: function () { state.cookedFish[pickB.id] = (state.cookedFish[pickB.id] || 0) + 3; } },
          { name: '2x Cooked ' + pickC.name, desc: 'Heavy hunter meal (+' + pickC.heal + ' HP each · Req Lv 10)', price: 860, reqLv: 10, buy: function () { state.cookedFish[pickC.id] = (state.cookedFish[pickC.id] || 0) + 2; } },
          { name: '2x Field Health Potions', desc: 'Emergency combat healing stock', price: 220, reqLv: 1, buy: function () { state.potions += 2; } }
        ];
      } else if (kind === 'herbalist') {
        (RS && RS.SEEDS ? RS.SEEDS : []).slice(0, 6).forEach(function (sd) {
          wares.push({
            name: '2x ' + sd.name,
            desc: 'Farming Lv ' + sd.reqLv + ' to plant · Grows in ' + formatDurationSec(sd.growSec),
            price: Math.max(95, sd.gold * 10),
            reqLv: 1,
            buy: function () { state.seeds[sd.id] = (state.seeds[sd.id] || 0) + 2; }
          });
        });
        wares.push({ name: '2x Sanctuary Incense Cone', desc: 'Burn in Bag for +80 Prayer XP & +40 Spirit', price: 260, reqLv: 1, buy: function () { state.lootBag.ml_prayer_inc = (state.lootBag.ml_prayer_inc || 0) + 2; } });
        wares.push({ name: '2x Field Health Potions', desc: 'Instant emergency potion stock', price: 220, reqLv: 1, buy: function () { state.potions += 2; } });
      } else {
        wares = [
          {
            name: 'Sealed Adventurer Gear Crate',
            desc: 'Unpacks 1 level-matched weapon or armor piece (Common–Epic max · Mythic & Cosmic drop only from monsters, dragons & raids)',
            price: 620,
            reqLv: 1,
            buy: function () {
              var drop = rollLootDrop({ level: state.level, boss: false }, { forceGear: true, maxRarity: 'epic' });
              if (!drop || drop.kind !== 'gear') {
                drop = { uid: 'cr_' + (++state.uidCounter), kind: 'gear', name: 'Traveler Steel Blade', slot: 'weapon', rarity: 'uncommon', level: state.level, upgradeLv: 0, stats: { atk: Math.max(8, Math.round(7 * (1 + state.level * 0.14))) } };
              }
              if (drop.rarity === 'mythic' || drop.rarity === 'cosmic' || drop.rarity === 'legendary') drop.rarity = 'epic';
              state.inventory.push(drop);
              showToast('Unpacked ' + drop.name + ' (' + drop.rarity.toUpperCase() + ')!', 2500);
            }
          },
          { name: '2x Wrought Iron Bar', desc: 'Work in Bag for +4 Ore & +48 Smithing XP each', price: 240, reqLv: 1, buy: function () { state.lootBag.ml_bar_iron = (state.lootBag.ml_bar_iron || 0) + 2; } },
          { name: '2x Ember Spell Rune', desc: 'Channel for +25% ATK & +10% Crit (65s)', price: 185, reqLv: 1, buy: function () { state.lootBag.ml_rune_ember = (state.lootBag.ml_rune_ember || 0) + 2; } },
          { name: '2x Glacial Ward Rune', desc: 'Channel for +28% Armor & +40 Max HP (65s)', price: 185, reqLv: 1, buy: function () { state.lootBag.ml_rune_frost = (state.lootBag.ml_rune_frost || 0) + 2; } },
          { name: '3x Monster Fangs', desc: 'Upgrade material for +1 to +3 tempering', price: 310, reqLv: 1, buy: function () { state.upgradeMats.mat_fang = (state.upgradeMats.mat_fang || 0) + 3; } },
          { name: '2x Tempered Shards', desc: 'Upgrade material for +3 to +6 tempering (Req Lv 4)', price: 460, reqLv: 4, buy: function () { state.upgradeMats.mat_shard = (state.upgradeMats.mat_shard || 0) + 2; } },
          { name: '1x Runic Core', desc: 'Rare core for +5 to +8 equipment upgrades (Req Lv 8)', price: 1050, reqLv: 8, buy: function () { state.upgradeMats.mat_core = (state.upgradeMats.mat_core || 0) + 1; } },
          { name: 'Seed Variety Bundle', desc: '+2 Meadowleaf, +2 Bloodroot, +1 Frostbloom Seeds', price: 320, reqLv: 1, buy: function () { state.seeds.seed_meadowleaf = (state.seeds.seed_meadowleaf || 0) + 2; state.seeds.seed_bloodroot = (state.seeds.seed_bloodroot || 0) + 2; state.seeds.seed_frostbloom = (state.seeds.seed_frostbloom || 0) + 1; } },
          { name: 'Sacred Incense Vial', desc: 'Restores Full Prayer Spirit immediately', price: 240, reqLv: 1, disabledIf: function () { return state.prayer >= state.maxPrayer; }, disabledText: 'Prayer Spirit Full', buy: function () { state.prayer = state.maxPrayer; } }
        ];
      }

      var grid = document.createElement('div'); grid.className = 'grid-cards';
      wares.forEach(function (w) {
        var c = document.createElement('div'); c.className = 'card';
        var st = document.createElement('strong'); st.textContent = w.name;
        var ds = document.createElement('span'); ds.style.cssText = 'font-size:11px;color:#cbd5e1;'; ds.textContent = w.desc;
        var lvLocked = w.reqLv && state.level < w.reqLv;
        var extraLock = w.disabledIf && w.disabledIf();
        var btn = document.createElement('button'); btn.type = 'button';
        btn.textContent = lvLocked ? ('Requires Hero Lv ' + w.reqLv) : (extraLock ? (w.disabledText || 'Unavailable') : ('Buy (' + w.price + 'g)'));
        btn.disabled = lvLocked || extraLock || state.gold < w.price;
        btn.onclick = function () {
          if (lvLocked || extraLock || state.gold < w.price) return;
          state.gold -= w.price;
          w.buy();
          recomputeBuffs(); saveGame(); playTone(700, 0.14, 'triangle', 0.07);
          showToast('Purchased ' + w.name + '!');
          openStallModal(activeStallRef, true); updateHUD();
        };
        c.appendChild(st); c.appendChild(ds); c.appendChild(btn); grid.appendChild(c);
      });
      body.appendChild(grid);

      body.scrollTop = keepScroll;
      requestAnimationFrame(function () { if (activeModal === 'stall') body.scrollTop = keepScroll; });
    }

    function openNpcDialogueModal(npc) {
      if (npc && npc.role === 'death') {
        openModal('death');
        return;
      }
      activeModal = 'npc';
      modalOpenedAt = performance.now();
      var mcBtn0 = document.getElementById('modal-close');
      if (mcBtn0) mcBtn0.style.display = '';
      var bd = document.getElementById('modal-backdrop');
      var title = document.getElementById('modal-title');
      var body = document.getElementById('modal-body');
      body.textContent = '';
      bd.style.display = 'flex';
      title.textContent = npc.name + ' (' + npc.title + ')';

      var box = document.createElement('div'); box.className = 'npc-box';
      box.innerHTML = '<strong>💬 ' + npc.name + ' says:</strong>"' + npc.greeting + '"';
      body.appendChild(box);

      var ansBox = document.createElement('div'); ansBox.className = 'wiki-section'; ansBox.style.display = 'none';
      body.appendChild(ansBox);

      var opts = document.createElement('div'); opts.className = 'npc-opts';
      var btnTip = document.createElement('button'); btnTip.type = 'button'; btnTip.className = 'pill-btn active';
      btnTip.textContent = '💡 Ask for Advice & Techniques';
      btnTip.onclick = function () {
        ansBox.style.display = 'block';
        ansBox.innerHTML = '<h4>' + npc.title + '</h4><p>' + npc.tip + '</p>';
      };

      var btnTrade = document.createElement('button'); btnTrade.type = 'button'; btnTrade.className = 'pill-btn';
      btnTrade.textContent = '🛒 Buy & Sell with ' + npc.name;
      btnTrade.onclick = function () {
        var stallSub = npc.role === 'smith' || npc.role === 'weapons' ? 'weapons' : npc.role === 'angler' ? 'angler' : npc.role === 'herbalist' ? 'herbalist' : 'peddler';
        openStallModal({ name: npc.name + "'s Pack", subKind: stallSub }, false);
      };

      var btnQuest = document.createElement('button'); btnQuest.type = 'button'; btnQuest.className = 'pill-btn';
      btnQuest.textContent = '📜 Discuss Quests & Lands';
      btnQuest.onclick = function () {
        var RS = window.RpgSystems;
        var q = (RS && RS.QUEST_CHAPTERS[state.questIdx]) ? RS.QUEST_CHAPTERS[state.questIdx] : null;
        ansBox.style.display = 'block';
        ansBox.innerHTML = q
          ? '<h4>Active Objective: ' + q.title + '</h4><p>' + q.story + '</p>'
          : '<h4>Mastery Reached</h4><p>Visit the Walled Castle Cities across the realms and test your 3-summon Sovereign Pact against Elder Dragons and Raid Gates!</p>';
      };

      opts.appendChild(btnTip); opts.appendChild(btnTrade); opts.appendChild(btnQuest);
      if (npc.role === 'smith') {
        var btnForge = document.createElement('button'); btnForge.type = 'button'; btnForge.className = 'pill-btn active';
        btnForge.textContent = '🔨 Open Town Forge & Tempering';
        btnForge.onclick = function () { openModal('forge', 'craft'); };
        opts.appendChild(btnForge);
      }
      if (npc.role === 'cleric') {
        var btnBless = document.createElement('button'); btnBless.type = 'button'; btnBless.className = 'pill-btn';
        btnBless.textContent = '🙏 Receive Prayer Blessing (Free)';
        btnBless.onclick = function () {
          state.prayer = state.maxPrayer; state.hp = Math.min(state.maxHp, state.hp + 40);
          playTone(740, 0.2, 'sine', 0.08);
          showToast('Sister Seraphina restored your Prayer Spirit!', 2200);
          saveGame(); updateHUD();
        };
        opts.appendChild(btnBless);
      }
      body.appendChild(opts);
    }

    function openModal(kind, subTab) {
      if (window.GoldStore && window.GoldStore.unmount) window.GoldStore.unmount();
      var prevModal = activeModal;
      var prevTab = activeModalTab;
      activeModal = kind;
      if (!prevModal || prevModal !== kind) modalOpenedAt = performance.now();
      if (subTab) activeModalTab = subTab;
      var RS = window.RpgSystems;
      var bd = document.getElementById('modal-backdrop');
      var title = document.getElementById('modal-title');
      var body = document.getElementById('modal-body');
      var mcBtn = document.getElementById('modal-close');
      if (mcBtn) mcBtn.style.display = (kind === 'system_gate') ? 'none' : '';
      var keepScroll = (prevModal === kind && (!subTab || subTab === prevTab)) ? body.scrollTop : 0;
      body.textContent = '';
      body.style.overflowX = 'hidden';
      body.scrollLeft = 0;
      bd.style.display = 'flex';

      if (kind === 'store') {
        title.textContent = '🪙 Gold Store · Royal Treasury';
        if (window.GoldStore && typeof window.GoldStore.mount === 'function') {
          window.GoldStore.mount(body, {
            getGold: function () { return state.gold || 0; },
            getReceipts: function () { return Array.isArray(state.storeReceipts) ? state.storeReceipts : []; },
            hasReceipt: function (orderId) {
              if (!orderId || !Array.isArray(state.storeReceipts)) return false;
              for (var ri = 0; ri < state.storeReceipts.length; ri++) {
                if (state.storeReceipts[ri] && state.storeReceipts[ri].orderId === orderId) return true;
              }
              return false;
            },
            creditGold: function (pack, receipt) {
              var amt = Math.max(0, Math.round((pack && pack.gold) || 0));
              state.gold = (state.gold || 0) + amt;
              if (!Array.isArray(state.storeReceipts)) state.storeReceipts = [];
              if (receipt) {
                state.storeReceipts.push(receipt);
                if (state.storeReceipts.length > 50) state.storeReceipts = state.storeReceipts.slice(-50);
              }
              playTone(580, 0.14, 'triangle', 0.085);
              setTimeout(function () { playTone(880, 0.24, 'sine', 0.085); }, 120);
              if (playerPos) spawnPainterlyBurst(playerPos.x, playerPos.y, playerPos.z, '#fde047', 22, 3.2);
              spawnFloatText('+' + amt.toLocaleString() + ' GOLD!', '#fde047');
              showToast('💰 Purchased ' + (pack && pack.name ? pack.name : 'Gold Pack') + ': +' + amt.toLocaleString() + ' Gold!', 4400);
              saveGame();
              updateHUD();
            },
            onToast: function (msg, ms) { showToast(msg, ms || 2600); }
          });
        } else {
          body.innerHTML = '<div style="padding:14px;font-size:12.5px;color:#fca5a5;">Gold Store module failed to load. Please refresh the page.</div>';
        }
        return;
      }

      if (kind === 'system_gate' && pendingSystemGate) {
        var ch = pendingSystemGate;
        title.textContent = '⚡ [SYSTEM CHALLENGE] ' + ch.rank + ' GATE DETECTED';
        var box = document.createElement('div');
        box.className = 'sys-gate-box' + (ch.red ? ' red' : '');
        box.innerHTML =
          '<div style="font-size:15px;font-weight:900;color:' + (ch.red ? '#fca5a5' : '#7dd3fc') + ';letter-spacing:0.03em;">🌀 ' + ch.title + '</div>' +
          '<div style="font-size:12px;color:#e2e8f0;margin-top:4px;">An unstable dimensional rift has locked onto your presence in <b>' + (REALMS[ch.realm] ? REALMS[ch.realm].name : 'the Realm') + '</b>. You must choose to <b>Accept</b> or <b>Decline</b> this System Challenge.</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px;font-size:11.5px;">' +
            '<div style="background:rgba(15,23,42,0.72);padding:7px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);">' +
              '<b style="color:#f87171;">⚔️ Difficulty: HARD</b><br>' +
              'Wave 1: ' + ch.wave1Count + ' Empowered Rift Elites<br>' +
              'Wave 2: Gate Overlord Boss + 2 Guards<br>' +
              '⏱️ Time Limit: 2m 30s' +
            '</div>' +
            '<div style="background:rgba(15,23,42,0.72);padding:7px;border-radius:8px;border:1px solid rgba(250,204,21,0.32);">' +
              '<b style="color:#fde047;">🏆 High Rewards</b><br>' +
              '+' + ch.rewardXp + ' XP & +' + ch.rewardGold + ' Gold<br>' +
              ch.rewardGearCount + 'x Guaranteed <b>' + ch.minRarity.toUpperCase() + '+</b> Gear<br>' +
              '+' + ch.rewardMats + ' Shards/Cores & +2 Essence' +
            '</div>' +
          '</div>' +
          '<div class="sys-gate-warn">💀 <b>HIGH-STAKES PENALTY:</b> If you fall in battle or fail to clear the Gate before time expires, <b>Death will claim 1 random non-pet item</b> from your gear or bag! (Pets are always safe; lost items can be bought back from <b>💀 Death</b> in Safe Haven.)</div>';
        body.appendChild(box);

        var actBar = document.createElement('div');
        actBar.style.cssText = 'display:flex;gap:10px;margin-top:8px;';
        var accBtn = document.createElement('button'); accBtn.type = 'button'; accBtn.id = 'btn-gate-accept';
        accBtn.style.cssText = 'flex:1;padding:11px 12px;border-radius:10px;border:1.5px solid #38bdf8;background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff;font-size:13px;font-weight:900;cursor:pointer;';
        accBtn.textContent = '⚔️ ACCEPT CHALLENGE';
        accBtn.onclick = function () { acceptSystemGateChallenge(); };

        var decBtn = document.createElement('button'); decBtn.type = 'button'; decBtn.id = 'btn-gate-decline';
        decBtn.style.cssText = 'flex:1;padding:11px 12px;border-radius:10px;border:1.5px solid rgba(248,113,113,0.55);background:rgba(71,24,32,0.82);color:#fecaca;font-size:13px;font-weight:900;cursor:pointer;';
        decBtn.textContent = '✖ DECLINE';
        decBtn.onclick = function () { declineSystemGateChallenge(); };

        actBar.appendChild(accBtn);
        actBar.appendChild(decBtn);
        body.appendChild(actBar);
        return;
      }

      if (kind === 'death') {
        title.textContent = '💀 Death — Soul & Lost-Item Reclaimer';
        var vault = Array.isArray(state.deathVault) ? state.deathVault : [];
        var dIntro = document.createElement('div'); dIntro.className = 'npc-box';
        dIntro.innerHTML = '<strong>💀 Death speaks:</strong>"Every defeat carries a toll, mortal. Pets walk untouched by my scythe, yet any weapon, armor, or relic claimed on your fall waits safely in my ledger until you pay its ransom."';
        body.appendChild(dIntro);

        var topStrip = document.createElement('div'); topStrip.className = 'buff-strip';
        var totalCost = vault.reduce(function (acc, e) { return acc + (e.buybackGold || 0); }, 0);
        ['🪙 Your Gold: ' + state.gold + 'g', '💀 Held Items: ' + vault.length, '🛡️ Pets Protected: Always Safe'].forEach(function (t) {
          var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.textContent = t; topStrip.appendChild(sp);
        });
        body.appendChild(topStrip);

        if (!vault.length) {
          var empD = document.createElement('div'); empD.className = 'wiki-section';
          empD.innerHTML = '<h4>Ledger Clear</h4><p>Death currently holds no lost items for you. If you lose a System Gate Challenge or fall in battle, 1 random non-pet item will appear here so you can buy it back.</p>';
          body.appendChild(empD);
          return;
        }

        if (vault.length >= 2) {
          var buyAllBtn = document.createElement('button'); buyAllBtn.type = 'button'; buyAllBtn.className = 'pill-btn active';
          buyAllBtn.style.cssText = 'width:100%;margin-bottom:8px;padding:8px;';
          buyAllBtn.textContent = '💰 Reclaim All ' + vault.length + ' Items (' + totalCost + 'g)';
          buyAllBtn.disabled = state.gold < totalCost;
          buyAllBtn.onclick = function () {
            if (state.gold < totalCost) return;
            var ids = vault.map(function (v) { return v.vaultId; });
            ids.forEach(function (vid) { buyBackItemFromDeath(vid); });
            openModal('death');
          };
          body.appendChild(buyAllBtn);
        }

        var dGrid = document.createElement('div'); dGrid.className = 'grid-cards';
        vault.forEach(function (entry) {
          var c = document.createElement('div'); c.className = 'card equipped';
          var rCol = RARITY_COLORS[entry.rarity] || '#e2e8f0';
          var statSummary = '';
          if (entry.kind === 'equip' && entry.item) {
            var eff = getItemEffectiveStats(entry.item);
            statSummary = Object.keys(eff).map(function (k) { return '+' + eff[k] + ' ' + k.toUpperCase(); }).join(' · ');
          } else {
            statSummary = 'Bag Relic / Material (1x)';
          }
          c.innerHTML =
            '<strong style="color:' + rCol + ';">' + entry.name + '</strong>' +
            '<span style="font-size:10.5px;color:#cbd5e1;">' + (entry.rarity || 'common').toUpperCase() + (entry.slot ? (' · ' + entry.slot.toUpperCase()) : '') + ' · ' + entry.reason + '</span>' +
            '<span style="font-size:11px;color:#86efac;">' + statSummary + '</span>';
          var bBtn = document.createElement('button'); bBtn.type = 'button';
          bBtn.textContent = '💰 Buy Back (' + entry.buybackGold + 'g)';
          bBtn.disabled = state.gold < entry.buybackGold;
          bBtn.onclick = function () {
            if (buyBackItemFromDeath(entry.vaultId)) openModal('death');
          };
          c.appendChild(bBtn);
          dGrid.appendChild(c);
        });
        body.appendChild(dGrid);
        return;
      }

      if ((kind === 'equip' || kind === 'bag') && Array.isArray(state.deathVault) && state.deathVault.length > 0) {
        var dvBar = document.createElement('div'); dvBar.className = 'death-vault-banner';
        var dvTxt = document.createElement('span');
        dvTxt.innerHTML = '💀 <b>Death holds ' + state.deathVault.length + ' lost item' + (state.deathVault.length > 1 ? 's' : '') + '</b> — visit Death in Safe Haven (-5, 2) to buy back!';
        var dvBtn = document.createElement('button'); dvBtn.type = 'button'; dvBtn.className = 'pill-btn active';
        dvBtn.textContent = '💀 Open Death Ledger';
        dvBtn.onclick = function () { openModal('death'); };
        dvBar.appendChild(dvTxt); dvBar.appendChild(dvBtn);
        body.appendChild(dvBar);
      }

      function getStatFriendlyLabel(k) {
        for (var bi = 0; bi < BUFF_DEFS.length; bi++) {
          if (BUFF_DEFS[bi].key === k) return BUFF_DEFS[bi].icon + ' ' + BUFF_DEFS[bi].label + (BUFF_DEFS[bi].unit ? (' (' + BUFF_DEFS[bi].unit + ')') : '');
        }
        return k;
      }
      function buildGearDescriptionHtml(it) {
        var eff = getItemEffectiveStats(it);
        var tNames = ['Iron (Tier 1)', 'Steel (Tier 2)', 'Mithril (Tier 3)', 'Astral (Tier 4)'];
        var toolInfo = it.toolKind
          ? ('<div><b>Tool Capability (Gathering Only — Zero Combat Stats):</b> ' + (it.toolKind === 'fishingRod' ? 'FISHING POLE' : it.toolKind.toUpperCase()) + ' — ' + (tNames[it.toolTier || 0] || 'Tier 1') + (it.toolKind === 'axe' ? ' (Chops matching & lower timber tiers)' : (it.toolKind === 'fishingRod' ? ' (Boosts Fishing Yield & Catch Bar critical zone)' : ' (Mines matching & lower ore veins)')) + '</div>')
          : '';
        var statLines = Object.keys(eff).map(function (k) {
          return '<li>' + getStatFriendlyLabel(k) + ': <b style="color:#4ade80">+' + eff[k] + '</b></li>';
        }).join('');
        var upNote = (it.upgradeLv || 0) < 10
          ? ('Can be tempered up to +10 at any Town Blacksmith Forge (+12% all stats per level). Current: +' + (it.upgradeLv || 0) + '. Sell at Town Market Stalls or NPC Merchants.')
          : 'Fully tempered to Maximum +10 Mythic perfection!';
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<strong style="color:' + (RARITY_COLORS[it.rarity] || '#fff') + ';font-size:14px;">' + it.name + (it.upgradeLv ? ' [+' + it.upgradeLv + ']' : '') + '</strong>' +
          '<button type="button" class="pill-btn" id="close-desc-btn">Close</button></div>' +
          '<div style="color:#cbd5e1;font-size:11.5px;margin:4px 0;">Slot: <b>' + it.slot.toUpperCase() + '</b> · Rarity: <b>' + it.rarity.toUpperCase() + '</b> · Item Lv <b>' + (it.level || 1) + '</b> · Merchant Value: <b style="color:#fde047">' + getGearSellPrice(it) + 'g</b></div>' +
          toolInfo +
          '<ul style="margin:6px 0 6px 18px;padding:0;font-size:11.5px;">' + (statLines || '<li>Base utility gear</li>') + '</ul>' +
          '<div style="font-size:11px;color:#94a3b8;">' + upNote + '</div>';
      }

      try {
      if (kind === 'equip') {
        title.textContent = 'Equipment, Comparison & Active Buffs';

        // Brief Salvage Reward Banner (auto-hides smoothly after ~4.5s)
        if (salvageBanner && salvageBanner.text && salvageBanner.until > Date.now()) {
          var sbEl = document.createElement('div'); sbEl.className = 'salvage-banner'; sbEl.id = 'salvage-reward-banner';
          sbEl.textContent = salvageBanner.text;
          body.appendChild(sbEl);
          var remMs = Math.max(400, salvageBanner.until - Date.now());
          setTimeout(function () {
            if (sbEl && sbEl.parentNode && salvageBanner.until <= Date.now()) {
              sbEl.style.transition = 'opacity 0.35s ease';
              sbEl.style.opacity = '0';
              setTimeout(function () { if (sbEl && sbEl.parentNode) sbEl.parentNode.removeChild(sbEl); }, 360);
            }
          }, remMs);
        }

        // 1. Live Active Buffs & Combat Summary
        var buffSec = document.createElement('div'); buffSec.className = 'wiki-section';
        var pLvEq = getPrayerLevel();
        var activePrNames = (RS && RS.PRAYERS ? RS.PRAYERS : []).filter(function (p) { return !!(state.activePrayers && state.activePrayers[p.id]); }).map(function (p) { return p.icon + ' ' + p.name; });
        var activePotNames = [];
        if (state.activeBuffs) {
          Object.keys(state.activeBuffs).forEach(function (bk) {
            if (state.activeBuffs[bk] > 0) activePotNames.push(bk.replace('Buff', '') + ' (' + Math.ceil(state.activeBuffs[bk]) + 's)');
          });
        }
        buffSec.innerHTML = '<h4>⚔️ Active Combat Stats & Buffs</h4>';
        var bStrip = document.createElement('div'); bStrip.className = 'buff-strip'; bStrip.style.marginBottom = '4px';
        [
          '⚔️ ATK ' + Math.round(buffs.atk || 0),
          '🛡️ ARM ' + Math.round(buffs.armor || 0),
          '❤️ HP ' + state.maxHp,
          '🔮 MP ' + state.maxMp,
          '🎯 Crit ' + Math.round((buffs.critChance || 0) * 10) / 10 + '% (+' + Math.round(buffs.critDmg || 50) + '%)',
          '🩸 Lifesteal ' + Math.round((buffs.lifesteal || 0) * 10) / 10 + '%',
          '🍀 Loot Luck +' + Math.round((buffs.lootLuck || 0) * 10) / 10 + '%',
          '✨ Spell +' + Math.round(buffs.spellPower || 0) + '%',
          '👑 Boss/Dragon +' + Math.round(buffs.bossDmg || 0) + '%',
          '👟 Move +' + Math.round(buffs.moveSpeed || 0) + '%',
          '🪓 Wood +' + Math.round(buffs.woodYield || 0) + '% · ⛏️ Ore +' + Math.round(buffs.oreYield || 0) + '% · 🎣 Fish +' + Math.round(buffs.fishBonus || 0) + '%',
          '🙏 Prayer Lv ' + pLvEq + (activePrNames.length ? (' · ' + activePrNames.join(', ')) : ''),
          '💀 Arise Max ' + getAriseMaxSlots() + ' · SoulCap ' + getSoulCaptureChancePct({ realm: state.realm }) + '%'
        ].forEach(function (txt) {
          var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.textContent = txt; bStrip.appendChild(sp);
        });
        if (activePotNames.length) {
          var pChip = document.createElement('span'); pChip.className = 'buff-chip'; pChip.style.color = '#4ade80';
          pChip.textContent = '🧪 Active Buffs: ' + activePotNames.join(', ');
          bStrip.appendChild(pChip);
        }
        buffSec.appendChild(bStrip);
        body.appendChild(buffSec);

        // 2. Visual Equipped Loadout Grid (8 Combat Slots + 3 Gathering Tool Slots + Quick-Eat Fish + Companion Pet)
        reconcileEquippedSlots();
        var eqSecHdr = document.createElement('div');
        eqSecHdr.style.cssText = 'font-size:12px;font-weight:800;color:#fde68a;margin:6px 0 4px;';
        var filledSlots = SLOT_DEFS.filter(function (sd) { return !!getEquippedItem(sd.id); }).length;
        eqSecHdr.textContent = '🛡️ Equipped Gear & Gathering Tool Slots (' + filledSlots + ' / ' + SLOT_DEFS.length + ' Equipped — tap any slot to filter)';
        body.appendChild(eqSecHdr);

        var eqGrid = document.createElement('div'); eqGrid.className = 'equip-slots-grid';
        SLOT_DEFS.forEach(function (sd) {
          var it = getEquippedItem(sd.id);
          var isAct = equipUiState.slotFilter === sd.id;
          var card = document.createElement('div');
          card.className = 'equip-slot-card' + (it ? ' filled' : '') + (isAct ? ' active-filter' : '');
          if (sd.isTool) card.style.borderColor = isAct ? '#38bdf8' : 'rgba(56,189,248,0.45)';
          var hdr = document.createElement('div'); hdr.className = 'equip-slot-hdr';
          hdr.innerHTML = '<span>' + sd.icon + ' ' + sd.label + (sd.isTool ? ' <small style="color:#7dd3fc;">(Tool)</small>' : '') + '</span><span>' + (it ? ('Lv ' + (it.level || 1)) : 'Empty') + '</span>';
          card.appendChild(hdr);

          if (it) {
            var nm = document.createElement('div'); nm.className = 'equip-slot-name';
            nm.textContent = it.name + (it.upgradeLv ? ' [+' + it.upgradeLv + ']' : '');
            if (it.rarity === 'cosmic') nm.classList.add('cosmic-text');
            else nm.style.color = RARITY_COLORS[it.rarity] || '#f8fafc';
            card.appendChild(nm);

            var eff = getItemEffectiveStats(it);
            var stLine = document.createElement('div'); stLine.className = 'equip-slot-stats';
            stLine.textContent = Object.keys(eff).map(function (k) { return getStatFriendlyLabel(k) + ' +' + eff[k]; }).join(' · ') + (sd.isTool ? ' (Gathering Only)' : '');
            card.appendChild(stLine);
          } else {
            var emp = document.createElement('div'); emp.className = 'equip-slot-empty';
            emp.textContent = 'No ' + sd.label.toLowerCase() + ' equipped';
            card.appendChild(emp);
            var availForSlot = state.inventory.filter(function (x) { return x && x.slot === sd.id; });
            if (availForSlot.length) {
              var qEq = document.createElement('button'); qEq.type = 'button'; qEq.className = 'pill-btn active';
              qEq.style.cssText = 'margin-top:3px;padding:3px 7px;font-size:10.5px;';
              qEq.textContent = 'Equip ' + availForSlot[0].name;
              qEq.onclick = function (e) {
                e.stopPropagation();
                state.equipped[sd.id] = availForSlot[0].uid;
                recomputeBuffs(); syncEquippedRigColors(); saveGame(); updateHUD();
                openModal('equip');
              };
              card.appendChild(qEq);
            }
          }

          card.onclick = function () {
            equipUiState.slotFilter = equipUiState.slotFilter === sd.id ? 'all' : sd.id;
            if (it) equipUiState.descUid = it.uid;
            openModal('equip');
          };
          eqGrid.appendChild(card);
        });

        // Dedicated Equipable Food (Cooked Fish) Slot Card
        var fishCard = document.createElement('div');
        var eqFish = getEquippedFishSpec();
        var eqFishQty = eqFish ? ((state.cookedFish && state.cookedFish[eqFish.id]) || 0) : 0;
        fishCard.className = 'equip-slot-card' + (eqFish && eqFishQty > 0 ? ' filled' : '');
        var fHdr = document.createElement('div'); fHdr.className = 'equip-slot-hdr';
        fHdr.innerHTML = '<span>🍖 Quick-Eat Fish</span><span>' + (eqFish ? ('x' + eqFishQty) : 'None') + '</span>';
        fishCard.appendChild(fHdr);
        if (eqFish) {
          var fNm = document.createElement('div'); fNm.className = 'equip-slot-name';
          fNm.style.color = RARITY_COLORS[eqFish.rarity] || '#4ade80';
          fNm.textContent = eqFish.name;
          var fSt = document.createElement('div'); fSt.className = 'equip-slot-stats';
          fSt.textContent = '+' + Math.round(eqFish.heal * (1 + (buffs.potPower || 0) / 100)) + ' HP per bite' + (eqFishQty <= 0 ? ' (Out of stock!)' : '');
          fishCard.appendChild(fNm); fishCard.appendChild(fSt);
        } else {
          var fEmp = document.createElement('div'); fEmp.className = 'equip-slot-empty';
          fEmp.textContent = 'No fish equipped for EAT';
          fishCard.appendChild(fEmp);
        }
        var cookedKeys = Object.keys(state.cookedFish || {}).filter(function (k) { return (state.cookedFish[k] || 0) > 0; });
        if (cookedKeys.length > 0 && RS && RS.FISH_SPECIES) {
          var fSel = document.createElement('select');
          fSel.className = 'filter-select';
          fSel.style.cssText = 'margin-top:4px;width:100%;font-size:10.5px;padding:3px 5px;';
          var fAuto = document.createElement('option');
          fAuto.value = ''; fAuto.textContent = 'Auto (Highest HP Fish)';
          fSel.appendChild(fAuto);
          cookedKeys.forEach(function (cid) {
            var sp = RS.FISH_SPECIES.find(function (x) { return x.id === cid; });
            if (!sp) return;
            var opt = document.createElement('option');
            opt.value = cid;
            opt.textContent = sp.name + ' (+' + sp.heal + ' HP · x' + state.cookedFish[cid] + ')';
            fSel.appendChild(opt);
          });
          fSel.value = state.equippedFishId || '';
          fSel.onclick = function (e) { e.stopPropagation(); };
          fSel.onchange = function (e) {
            e.stopPropagation();
            if (fSel.value) equipCookedFish(fSel.value);
            else { state.equippedFishId = null; saveGame(); updateHUD(); showToast('EAT slot set to Auto (highest HP fish).', 1600); }
            openModal('equip');
          };
          fishCard.appendChild(fSel);
        }
        eqGrid.appendChild(fishCard);

        // Dedicated Ultra-Rare Companion Pet Slot Card (All Pets Give Real Passive Buffs!)
        var petCard = document.createElement('div');
        var petCatalog = (RS && RS.PET_CATALOG) ? RS.PET_CATALOG : [];
        var unlockedPets = Array.isArray(state.unlockedPets) ? state.unlockedPets : [];
        var activePetDef = state.activePetId ? petCatalog.find(function (p) { return p.id === state.activePetId; }) : null;
        petCard.className = 'equip-slot-card' + (activePetDef ? ' filled' : '');
        petCard.style.borderColor = activePetDef ? '#f59e0b' : 'rgba(245,158,11,0.35)';
        var pHdr = document.createElement('div'); pHdr.className = 'equip-slot-hdr';
        pHdr.innerHTML = '<span>🐾 Companion Pet</span><span>' + unlockedPets.length + '/' + petCatalog.length + '</span>';
        petCard.appendChild(pHdr);
        if (activePetDef) {
          var pNm = document.createElement('div'); pNm.className = 'equip-slot-name';
          pNm.style.color = activePetDef.color || '#fde047';
          pNm.textContent = activePetDef.icon + ' ' + activePetDef.name;
          var pSt = document.createElement('div'); pSt.className = 'equip-slot-stats';
          pSt.textContent = activePetDef.perkLabel;
          petCard.appendChild(pNm); petCard.appendChild(pSt);
        } else {
          var pEmp = document.createElement('div'); pEmp.className = 'equip-slot-empty';
          pEmp.textContent = unlockedPets.length ? 'Select a companion below' : 'Ultra-rare drop from monsters & bosses';
          petCard.appendChild(pEmp);
        }
        if (unlockedPets.length > 0) {
          var pSel = document.createElement('select');
          pSel.className = 'filter-select';
          pSel.style.cssText = 'margin-top:4px;width:100%;font-size:10.5px;padding:3px 5px;';
          var pNone = document.createElement('option');
          pNone.value = ''; pNone.textContent = 'Dismiss Pet';
          pSel.appendChild(pNone);
          unlockedPets.forEach(function (pid) {
            var pd = petCatalog.find(function (x) { return x.id === pid; });
            if (!pd) return;
            var opt = document.createElement('option');
            opt.value = pd.id;
            opt.textContent = pd.icon + ' ' + pd.name + ' (' + pd.perkLabel + ')';
            pSel.appendChild(opt);
          });
          pSel.value = state.activePetId || '';
          pSel.onclick = function (e) { e.stopPropagation(); };
          pSel.onchange = function (e) {
            e.stopPropagation();
            state.activePetId = pSel.value || null;
            recomputeBuffs(); syncActivePetVisual(true); saveGame(); updateHUD();
            openModal('equip');
          };
          petCard.appendChild(pSel);
        }
        eqGrid.appendChild(petCard);

        body.appendChild(eqGrid);

        // 3. Toolbar: Slot Filter + Select Multiple + Bag Shortcut + Merchant Hint
        var tBar = document.createElement('div'); tBar.className = 'pill-bar';
        var multiBtn = document.createElement('button'); multiBtn.type = 'button'; multiBtn.id = 'btn-equip-multi';
        multiBtn.className = 'pill-btn' + (equipUiState.multiMode ? ' active' : '');
        multiBtn.textContent = equipUiState.multiMode ? '☑️ Select Multiple: ON' : '☐ Select Multiple';
        multiBtn.onclick = function () {
          equipUiState.multiMode = !equipUiState.multiMode;
          if (!equipUiState.multiMode) equipUiState.selected = {};
          openModal('equip');
        };
        tBar.appendChild(multiBtn);

        var slotSel = document.createElement('select'); slotSel.className = 'filter-select';
        var oAll = document.createElement('option'); oAll.value = 'all'; oAll.textContent = 'All Gear Slots (' + state.inventory.length + ')'; slotSel.appendChild(oAll);
        SLOT_DEFS.forEach(function (sd) {
          var o = document.createElement('option'); o.value = sd.id; o.textContent = sd.icon + ' ' + sd.label; slotSel.appendChild(o);
        });
        slotSel.value = equipUiState.slotFilter || 'all';
        slotSel.onchange = function () { equipUiState.slotFilter = slotSel.value; openModal('equip'); };
        tBar.appendChild(slotSel);

        var bagJump = document.createElement('button'); bagJump.type = 'button'; bagJump.className = 'pill-btn';
        bagJump.textContent = '🎒 Open Bag';
        bagJump.onclick = function () { openModal('bag'); };
        tBar.appendChild(bagJump);

        var sellHint = document.createElement('span'); sellHint.className = 'buff-chip'; sellHint.style.color = '#fde68a';
        sellHint.textContent = '🪙 Sell gear at Town Stalls / NPCs';
        tBar.appendChild(sellHint);
        body.appendChild(tBar);

        // 4. Multi-Select Bulk Action Bar (Salvage & Compare — Selling is at Town Stalls / NPCs)
        if (equipUiState.multiMode) {
          var selUids = Object.keys(equipUiState.selected).filter(function (u) {
            return equipUiState.selected[u] && state.inventory.some(function (x) { return x.uid === u; });
          });
          var selUnequipped = selUids.filter(function (u) {
            var it = state.inventory.find(function (x) { return x.uid === u; });
            return it && state.equipped[it.slot] !== it.uid;
          });
          var mBar = document.createElement('div'); mBar.className = 'multi-bar';
          var mLbl = document.createElement('strong'); mLbl.style.fontSize = '12px'; mLbl.textContent = 'Selected: ' + selUids.length;
          mBar.appendChild(mLbl);

          var bSelAll = document.createElement('button'); bSelAll.type = 'button'; bSelAll.className = 'pill-btn';
          bSelAll.textContent = 'Select Unequipped';
          bSelAll.onclick = function () {
            state.inventory.forEach(function (it) {
              if (state.equipped[it.slot] !== it.uid) equipUiState.selected[it.uid] = true;
            });
            openModal('equip');
          };
          mBar.appendChild(bSelAll);

          var bClr = document.createElement('button'); bClr.type = 'button'; bClr.className = 'pill-btn';
          bClr.textContent = 'Clear';
          bClr.onclick = function () { equipUiState.selected = {}; openModal('equip'); };
          mBar.appendChild(bClr);

          if (selUids.length === 2) {
            var bCmp2 = document.createElement('button'); bCmp2.type = 'button'; bCmp2.className = 'pill-btn active';
            bCmp2.textContent = '⚖️ Compare 2 Selected';
            bCmp2.onclick = function () {
              equipUiState.compareUid = selUids[0];
              equipUiState.compareSecondUid = selUids[1];
              openModal('equip');
            };
            mBar.appendChild(bCmp2);
          }

          var bSalv = document.createElement('button'); bSalv.type = 'button'; bSalv.className = 'pill-btn active';
          bSalv.disabled = selUnequipped.length === 0;
          bSalv.textContent = '🔨 Salvage Selected (' + selUnequipped.length + ' -> Mats)';
          bSalv.onclick = function () {
            if (!selUnequipped.length) return;
            salvageGearUids(selUnequipped);
            equipUiState.selected = {};
            openModal('equip');
          };
          mBar.appendChild(bSalv);
          body.appendChild(mBar);
        }

        // 5. Side-by-Side Equipment Comparison Panel
        var candItem = equipUiState.compareUid ? state.inventory.find(function (x) { return x.uid === equipUiState.compareUid; }) : null;
        if (candItem) {
          var baseItem = equipUiState.compareSecondUid
            ? state.inventory.find(function (x) { return x.uid === equipUiState.compareSecondUid; })
            : getEquippedItem(candItem.slot);
          var cPanel = document.createElement('div'); cPanel.className = 'compare-panel';
          var candStats = getItemEffectiveStats(candItem);
          var baseStats = baseItem ? getItemEffectiveStats(baseItem) : {};
          var allKeys = {};
          Object.keys(candStats).forEach(function (k) { allKeys[k] = true; });
          Object.keys(baseStats).forEach(function (k) { allKeys[k] = true; });

          var deltaRows = Object.keys(allKeys).map(function (k) {
            var nv = candStats[k] || 0;
            var ov = baseStats[k] || 0;
            var diff = +(nv - ov).toFixed(2);
            var cls = diff > 0 ? 'stat-pos' : (diff < 0 ? 'stat-neg' : 'stat-eq');
            var sign = diff > 0 ? '+' : '';
            return '<div>' + getStatFriendlyLabel(k) + ': <b>' + nv + '</b> <span class="' + cls + '">(' + sign + diff + ' vs ' + ov + ')</span></div>';
          }).join('');

          cPanel.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<strong style="color:#fde047;">⚖️ Equipment Comparison (' + candItem.slot.toUpperCase() + ')</strong>' +
              '<button type="button" class="pill-btn" id="close-cmp-btn">Close</button>' +
            '</div>' +
            '<div class="compare-grid">' +
              '<div class="compare-col"><div style="color:#94a3b8;font-size:10px;">' + (equipUiState.compareSecondUid ? 'ITEM B' : 'CURRENTLY EQUIPPED') + '</div>' +
                '<strong style="color:' + (baseItem ? (RARITY_COLORS[baseItem.rarity] || '#fff') : '#94a3b8') + '">' + (baseItem ? (baseItem.name + (baseItem.upgradeLv ? ' [+' + baseItem.upgradeLv + ']' : '')) : 'None Equipped') + '</strong>' +
                '<div style="font-size:10.5px;color:#cbd5e1;margin-top:3px;">' + (baseItem ? (baseItem.rarity.toUpperCase() + ' · Lv ' + baseItem.level) : 'Empty Slot') + '</div>' +
              '</div>' +
              '<div class="compare-col" style="border-color:#38bdf8;"><div style="color:#7dd3fc;font-size:10px;">COMPARED ITEM</div>' +
                '<strong style="color:' + (RARITY_COLORS[candItem.rarity] || '#fff') + '">' + candItem.name + (candItem.upgradeLv ? ' [+' + candItem.upgradeLv + ']' : '') + '</strong>' +
                '<div style="font-size:10.5px;color:#cbd5e1;margin-top:3px;">' + candItem.rarity.toUpperCase() + ' · Lv ' + candItem.level + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="margin-top:6px;font-size:11.5px;line-height:1.45;">' + (deltaRows || '<div>Identical base stats</div>') + '</div>';
          var cmpEqBtn = document.createElement('button'); cmpEqBtn.type = 'button'; cmpEqBtn.className = 'pill-btn active';
          cmpEqBtn.style.marginTop = '6px';
          cmpEqBtn.textContent = state.equipped[candItem.slot] === candItem.uid ? '✅ Currently Equipped' : ('Equip ' + candItem.name);
          cmpEqBtn.disabled = state.equipped[candItem.slot] === candItem.uid;
          cmpEqBtn.onclick = function () {
            state.equipped[candItem.slot] = candItem.uid;
            recomputeBuffs(); syncEquippedRigColors(); saveGame(); updateHUD();
            openModal('equip');
          };
          cPanel.appendChild(cmpEqBtn);
          body.appendChild(cPanel);
          var closeCmp = cPanel.querySelector('#close-cmp-btn');
          if (closeCmp) closeCmp.onclick = function () { equipUiState.compareUid = null; equipUiState.compareSecondUid = null; openModal('equip'); };
        }

        // 6. Equipment Description Drawer
        var descGear = equipUiState.descUid ? state.inventory.find(function (x) { return x.uid === equipUiState.descUid; }) : null;
        if (descGear) {
          var dBox = document.createElement('div'); dBox.className = 'desc-drawer';
          dBox.innerHTML = buildGearDescriptionHtml(descGear);
          body.appendChild(dBox);
          var cdb = dBox.querySelector('#close-desc-btn');
          if (cdb) cdb.onclick = function () { equipUiState.descUid = null; openModal('equip'); };
        }

        // 7. Equipment Cards Grid with Inline +/- Comparison Badges vs Equipped
        var shownGear = state.inventory.filter(function (it) {
          return (equipUiState.slotFilter === 'all') || it.slot === equipUiState.slotFilter;
        });
        var grid = document.createElement('div'); grid.className = 'grid-cards';
        shownGear.forEach(function (it) {
          var isEq = state.equipped[it.slot] === it.uid;
          var isSel = !!(equipUiState.multiMode && equipUiState.selected[it.uid]);
          var curEq = getEquippedItem(it.slot);
          var eff = getItemEffectiveStats(it);
          var eqEff = curEq ? getItemEffectiveStats(curEq) : {};

          var card = document.createElement('div'); card.className = 'card' + (isEq ? ' equipped' : '') + (isSel ? ' selected' : '');
          var nmRow = document.createElement('div'); nmRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;';
          var nm = document.createElement('div'); nm.style.fontWeight = '800';
          nm.textContent = it.name + (it.upgradeLv ? ' [+' + it.upgradeLv + ']' : '');
          if (it.rarity === 'cosmic') nm.classList.add('cosmic-text');
          else nm.style.color = RARITY_COLORS[it.rarity] || '#fff';
          nmRow.appendChild(nm);

          // Inline +/- Summary Pill vs Currently Equipped in same slot
          var keyUnion = {};
          Object.keys(eff).forEach(function (k) { keyUnion[k] = true; });
          if (!isEq) Object.keys(eqEff).forEach(function (k) { keyUnion[k] = true; });
          var unionList = Object.keys(keyUnion);
          if (!isEq) {
            var netSum = 0;
            unionList.forEach(function (k) { netSum += (eff[k] || 0) - (eqEff[k] || 0); });
            netSum = +netSum.toFixed(1);
            var sumBadge = document.createElement('span');
            sumBadge.className = 'diff-badge ' + (netSum > 0 ? 'pos' : (netSum < 0 ? 'neg' : 'eq'));
            sumBadge.textContent = netSum > 0 ? ('▲ +' + netSum + ' vs Eq') : (netSum < 0 ? ('▼ ' + netSum + ' vs Eq') : '±0 vs Eq');
            nmRow.appendChild(sumBadge);
          } else {
            var eqBadge = document.createElement('span'); eqBadge.className = 'diff-badge pos'; eqBadge.textContent = '✓ Equipped';
            nmRow.appendChild(eqBadge);
          }
          card.appendChild(nmRow);

          var meta = document.createElement('div'); meta.style.fontSize = '11px'; meta.style.color = '#cbd5e1';
          var tTag = it.toolKind ? (' · ' + it.toolKind.toUpperCase() + ' T' + ((it.toolTier || 0) + 1)) : '';
          meta.textContent = it.rarity.toUpperCase() + ' · ' + it.slot + ' · Lv ' + it.level + tTag;
          card.appendChild(meta);

          // Per-Stat Inline +/- Badges
          var stWrap = document.createElement('div'); stWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:2px;margin:2px 0;';
          unionList.forEach(function (k) {
            var nv = eff[k] || 0;
            var ov = eqEff[k] || 0;
            var diff = +(nv - ov).toFixed(1);
            var b = document.createElement('span');
            if (isEq) {
              b.className = 'diff-badge eq';
              b.textContent = k + ' +' + nv;
            } else {
              b.className = 'diff-badge ' + (diff > 0 ? 'pos' : (diff < 0 ? 'neg' : 'eq'));
              var dStr = diff > 0 ? ('+' + diff) : (diff < 0 ? String(diff) : '±0');
              b.textContent = k + ' ' + nv + ' (' + dStr + ')';
            }
            stWrap.appendChild(b);
          });
          card.appendChild(stWrap);

          var row = document.createElement('div'); row.className = 'btn-row-sm';
          if (equipUiState.multiMode) {
            var sBtn = document.createElement('button'); sBtn.type = 'button';
            sBtn.style.background = isSel ? '#0284c7' : '#334155';
            sBtn.textContent = isSel ? '☑ Selected' : '☐ Select';
            sBtn.onclick = function () {
              if (equipUiState.selected[it.uid]) delete equipUiState.selected[it.uid];
              else equipUiState.selected[it.uid] = true;
              openModal('equip');
            };
            row.appendChild(sBtn);
          }

          var eqBtn = document.createElement('button'); eqBtn.type = 'button'; eqBtn.textContent = isEq ? 'Equipped' : 'Equip';
          eqBtn.disabled = isEq;
          eqBtn.onclick = function () { state.equipped[it.slot] = it.uid; recomputeBuffs(); syncEquippedRigColors(); saveGame(); openModal('equip'); updateHUD(); };
          row.appendChild(eqBtn);

          var cmpBtn = document.createElement('button'); cmpBtn.type = 'button'; cmpBtn.style.background = '#4338ca';
          cmpBtn.textContent = 'Compare';
          cmpBtn.onclick = function () { equipUiState.compareUid = it.uid; equipUiState.compareSecondUid = null; openModal('equip'); };
          row.appendChild(cmpBtn);

          var descBtn = document.createElement('button'); descBtn.type = 'button'; descBtn.style.background = '#1e3a5f';
          descBtn.textContent = 'Description';
          descBtn.onclick = function () { equipUiState.descUid = it.uid; openModal('equip'); };
          row.appendChild(descBtn);

          if (!isEq && !equipUiState.multiMode) {
            var salvBtn = document.createElement('button'); salvBtn.type = 'button';
            salvBtn.textContent = '🔨 Salvage'; salvBtn.style.background = '#6d28d9';
            salvBtn.onclick = function () {
              salvageGearUids([it.uid]);
              openModal('equip');
            };
            row.appendChild(salvBtn);
          }
          card.appendChild(row);
          grid.appendChild(card);
        });
        body.appendChild(grid);
        return;
      }

      if (kind === 'bag') {
        title.textContent = 'Bag, Monster Loot & Supplies';

        // Build unified list of ALL non-equipment items in the Bag
        var bagEntries = [];

        // 0. Tiered Clue Scrolls (Easy -> Master)
        (RS && RS.CLUE_TIERS ? RS.CLUE_TIERS : []).forEach(function (ct) {
          var q = (state.clueScrolls && state.clueScrolls[ct.id]) || 0;
          if (q <= 0) return;
          bagEntries.push({
            key: 'clue_' + ct.id, cat: 'scrolls', clueId: ct.id,
            icon: ct.icon, name: ct.name, qty: q, color: ct.color || '#fde68a', unitGold: ct.tier * 220,
            short: ct.steps + '-step Treasure Trail · High-end ' + ct.minRarity.toUpperCase() + '–' + ct.highRarity.toUpperCase() + ' Casket!',
            desc: ct.desc + ' Rewards ' + ct.gearCount + '× high-end gear (' + Math.round(ct.cosmicChance * 100) + '% Cosmic odds), +' + ct.tp + ' TP, gold & Talent Orbs! Also accessible in Quests -> Clues.',
            actionLabel: state.activeClue ? '🗺️ View Active' : '🗺️ Start Trail',
            onAction: function () {
              if (!state.activeClue) startClueScroll(ct.id);
              openModal('quests', 'clues');
            }
          });
        });

        // 1. Rich Monster Loot Catalog (72 Useful Items: Bars, Runes, Oils, Gems, Scrolls, Catalysts, Parts, Treasures)
        (RS && RS.MONSTER_LOOT_CATALOG ? RS.MONSTER_LOOT_CATALOG : []).forEach(function (ml) {
          var q = (state.lootBag && state.lootBag[ml.id]) || 0;
          if (q <= 0) return;
          var bagCat = (ml.cat === 'relic' || ml.cat === 'gem') ? 'relics' : ((ml.cat === 'scroll' || ml.cat === 'rune') ? 'scrolls' : (ml.cat === 'bar' ? 'mats' : 'parts'));
          var actLbl = null;
          if (ml.useKind === 'buff') actLbl = '✨ Activate';
          else if (ml.useKind === 'mana' || ml.useKind === 'prayer' || ml.useKind === 'astral') actLbl = '💧 Use';
          else if (ml.useKind === 'infuse') actLbl = '💎 Infuse Gear';
          else if (ml.useKind === 'gold') actLbl = '💰 Open';
          else if (ml.useKind === 'skillXp' || ml.useKind === 'heroXp' || ml.useKind === 'prayerXp' || ml.useKind === 'tp') actLbl = '📖 Claim';
          else if (ml.useKind === 'refine') actLbl = '🔨 Refine -> Mat';
          else if (ml.useKind === 'smelt') actLbl = '🔥 Work Bar';
          bagEntries.push({
            key: 'ml_' + ml.id, cat: bagCat, lootId: ml.id, lootUseKind: ml.useKind,
            icon: ml.icon, name: ml.name, qty: q, color: ml.color || '#fde68a', unitGold: ml.gold,
            short: ml.useKind === 'trade' ? (ml.short + ' · Sell at Town Stall/NPC') : ml.short,
            desc: ml.desc + ' Merchant trade value: ' + ml.gold + 'g each (sell at Town Stalls or NPC Merchants).',
            actionLabel: actLbl,
            onAction: actLbl ? function () { if (useMonsterLootItem(ml.id)) openModal('bag'); } : null
          });
        });

        if ((state.potions || 0) > 0) {
          bagEntries.push({
            key: 'pot_hp', cat: 'food', icon: '🧪', name: 'Field Health Potion', qty: state.potions, color: '#f87171', unitGold: 12,
            short: 'Restores 45%+ Max HP instantly in combat.',
            desc: 'A concentrated crimson healing elixir brewed from Meadowleaf & Bloodroot herbs. Drink anytime via the POT button or hotkey H to restore 45% (scaled by Heal Power) of your Max HP. Obtained from monsters, chests, Herbalist stalls, and Herblore.',
            actionLabel: 'Drink 1',
            onAction: function () { usePotion(); openModal('bag'); }
          });
        }
        // Buryable Soul Remains & Dragon Bones
        (RS && RS.SOUL_REMAINS ? RS.SOUL_REMAINS : []).forEach(function (sr) {
          var q = (state.soulRemains && state.soulRemains[sr.id]) || 0;
          if (q <= 0) return;
          bagEntries.push({
            key: 'soul_' + sr.id, cat: 'souls', soulId: sr.id, icon: sr.icon, name: sr.name, qty: q, color: sr.color, unitGold: sr.gold,
            short: 'Bury for +' + sr.prayerXp + ' Prayer XP & +' + sr.spiritRestore + ' Spirit.',
            desc: sr.desc + ' Tier ' + sr.tier + ' soul remains. Merchant value: ' + sr.gold + 'g each. Burying souls trains Prayer from Level 0 upward and unlocks Protection Prayers on your combat bar!',
            actionLabel: '🙏 Bury 1',
            onAction: function () { burySoulRemains(sr.id, 1); openModal('bag'); }
          });
        });
        // Cooked Fish
        Object.keys(state.cookedFish || {}).forEach(function (fid) {
          var q = state.cookedFish[fid] || 0; if (q <= 0) return;
          var fs = (RS && RS.FISH_SPECIES) ? RS.FISH_SPECIES.find(function (f) { return f.id === fid; }) : null;
          if (!fs) return;
          var isEq = state.equippedFishId === fid;
          bagEntries.push({
            key: 'cfish_' + fid, cat: 'food', icon: '🍖', name: 'Cooked ' + fs.name + (isEq ? ' [EQUIPPED]' : ''), qty: q, color: RARITY_COLORS[fs.rarity] || '#4ade80', unitGold: Math.round(fs.gold * 1.25),
            short: 'Heals +' + fs.heal + ' HP · ' + fs.rarity.toUpperCase() + (isEq ? ' · Active EAT Fish' : ''),
            desc: 'Perfectly roasted ' + fs.name + ' (Fishing Lv ' + fs.reqLv + ' · Cooking Lv ' + fs.cookLv + '). Equip it to your Quick-Eat Food Slot so pressing EAT (Y) always eats this fish! Eating restores +' + fs.heal + ' HP (boosted by Heal Power). Merchant value: ' + Math.round(fs.gold * 1.25) + 'g each.',
            actionLabel: 'Eat 1 (+' + fs.heal + ' HP)',
            onAction: function () {
              if (state.hp >= state.maxHp) { showToast('HP already full!'); return; }
              state.cookedFish[fid] -= 1; if (state.cookedFish[fid] <= 0) delete state.cookedFish[fid];
              state.hp = Math.min(state.maxHp, state.hp + Math.round(fs.heal * (1 + (buffs.potPower || 0) / 100)));
              saveGame(); updateHUD(); openModal('bag');
            },
            secondActionLabel: isEq ? '✓ Equipped' : '🍽️ Equip Food',
            secondActionActive: isEq,
            onSecondAction: function () {
              equipCookedFish(fid);
              openModal('bag');
            }
          });
        });
        // Raw Fish
        Object.keys(state.rawFish || {}).forEach(function (fid) {
          var q = state.rawFish[fid] || 0; if (q <= 0) return;
          var fs = (RS && RS.FISH_SPECIES) ? RS.FISH_SPECIES.find(function (f) { return f.id === fid; }) : null;
          if (!fs) return;
          bagEntries.push({
            key: 'rfish_' + fid, cat: 'food', icon: '🐟', name: 'Raw ' + fs.name, qty: q, color: RARITY_COLORS[fs.rarity] || '#93c5fd', unitGold: fs.gold,
            short: 'Cook Lv ' + fs.cookLv + ' -> Heals +' + fs.heal + ' HP',
            desc: 'Freshly caught raw ' + fs.name + ' (' + fs.method.toUpperCase() + ' method, Fishing Lv ' + fs.reqLv + '). Cook over a City Hearth or Wild Campfire (Cooking Lv ' + fs.cookLv + ') for +' + fs.cookXp + ' Cooking XP and +' + fs.heal + ' HP food! Merchant value: ' + fs.gold + 'g each.',
            actionLabel: '🔥 Cook 1',
            onAction: function () { cookRawFish(fid); openModal('bag'); }
          });
        });
        // Upgrade Materials
        (RS && RS.UPGRADE_MATS ? RS.UPGRADE_MATS : []).forEach(function (um) {
          var q = (state.upgradeMats && state.upgradeMats[um.id]) || 0; if (q <= 0) return;
          var price = um.tier * 18;
          bagEntries.push({
            key: 'mat_' + um.id, cat: 'mats', icon: um.icon, name: um.name, qty: q, color: um.color, unitGold: price,
            short: 'Tier ' + um.tier + ' Town Forge Tempering Material',
            desc: um.desc + ' Bring to any Town Blacksmith Forge or Castle Armorer to temper gear (+12% all stats per level). Merchant value: ' + price + 'g each.'
          });
        });
        // Seeds
        (RS && RS.SEEDS ? RS.SEEDS : []).forEach(function (sd) {
          var q = (state.seeds && state.seeds[sd.id]) || 0; if (q <= 0) return;
          bagEntries.push({
            key: 'seed_' + sd.id, cat: 'farm', icon: '🌱', name: sd.name, qty: q, color: sd.tint, unitGold: sd.gold,
            short: 'Farm Lv ' + sd.reqLv + ' · Grows in ' + formatDurationSec(sd.growSec),
            desc: 'Plant ' + sd.name + ' in any Town or Castle Soil Plot (requires Farming Lv ' + sd.reqLv + '). Matures in ' + formatDurationSec(sd.growSec) + ' through 4 visual growth stages and yields ' + sd.minYield + '-' + sd.maxYield + ' fresh Herbs (+' + sd.xpHarvest + ' Farming XP). Merchant value: ' + sd.gold + 'g each.',
            actionLabel: '🌾 Farm Plots',
            onAction: function () { openModal('skills', 'farm'); }
          });
        });
        // Herbs
        (RS && RS.HERBS ? RS.HERBS : []).forEach(function (hb) {
          var q = (state.herbs && state.herbs[hb.id]) || 0; if (q <= 0) return;
          bagEntries.push({
            key: 'herb_' + hb.id, cat: 'farm', icon: '🌿', name: hb.name, qty: q, color: hb.color, unitGold: 16,
            short: 'Herblore Potion Brewing Ingredient',
            desc: 'Freshly harvested ' + hb.name + '. Combine herbs in Skills -> Farm & Brew to distill Health Potions, Sunsage Prayer Incense, Ironweed Bastion Flasks, Berserk Vials, and Fortune Elixirs. Merchant value: 16g each.',
            actionLabel: '⚗️ Brew Potions',
            onAction: function () { openModal('skills', 'farm'); }
          });
        });
        // Tree Logs by Tier & Mined Ore
        (RS && RS.LOG_TYPES ? RS.LOG_TYPES : []).forEach(function (lt) {
          var q = (state.logsByTier && state.logsByTier[lt.id]) || 0; if (q <= 0) return;
          bagEntries.push({
            key: 'log_' + lt.id, cat: 'logs', icon: '🪵', name: lt.name, qty: q, color: lt.color, unitGold: lt.gold,
            short: 'Woodcutting Lv ' + lt.wcLv + ' · Campfire, Hafts, Forge or Stall',
            desc: lt.name + ' (Axe Tier ' + (lt.toolTier + 1) + ', Woodcutting Lv ' + lt.wcLv + '). Can be used 4 ways: Kindle Wild Campfires (+' + lt.fmXp + ' Firemaking XP), Carve Tempered Shards, Forge equipment in Towns, or Sell at Town Stalls for ' + lt.gold + 'g each.',
            actionLabel: '🔥 Campfire',
            onAction: function () { if (lightWildCampfire()) closeModal(); }
          });
        });
        if ((state.ore || 0) > 0) {
          bagEntries.push({
            key: 'ore_all', cat: 'logs', icon: '⛏️', name: 'Mined Ore Chunks', qty: state.ore, color: '#94a3b8', unitGold: 11,
            short: 'Smelted at Town Forges into Weapons, Shields & Armor',
            desc: 'Raw metallic ore mined from realm veins using your Pickaxe. Take to any Town Blacksmith Forge or Castle Citadel Armorer to craft higher-tier Axes, Pickaxes, Shields, and Cuirasses, or sell at Town Stalls for 11g each.'
          });
        }

        // Toolbar: Category Filters + Select Multiple + Equip Shortcut + Merchant Hint
        var bBar = document.createElement('div'); bBar.className = 'pill-bar';
        var bMulti = document.createElement('button'); bMulti.type = 'button'; bMulti.id = 'btn-bag-multi';
        bMulti.className = 'pill-btn' + (bagUiState.multiMode ? ' active' : '');
        bMulti.textContent = bagUiState.multiMode ? '☑️ Select Multiple: ON' : '☐ Select Multiple';
        bMulti.onclick = function () {
          bagUiState.multiMode = !bagUiState.multiMode;
          if (!bagUiState.multiMode) bagUiState.selected = {};
          openModal('bag');
        };
        bBar.appendChild(bMulti);

        [
          ['all', 'All (' + bagEntries.length + ')'],
          ['relics', '✨ Relics & Gems'],
          ['scrolls', '📜 Scrolls'],
          ['parts', '🐉 Loot & Parts'],
          ['souls', '🙏 Souls'],
          ['food', '🍖 Food/Pots'],
          ['mats', '🦴 Upgrade Mats'],
          ['farm', '🌿 Seeds/Herbs'],
          ['logs', '🪵 Logs/Ore']
        ].forEach(function (pair) {
          var fb = document.createElement('button'); fb.type = 'button';
          fb.className = 'pill-btn' + (bagUiState.catFilter === pair[0] ? ' active' : '');
          fb.textContent = pair[1];
          fb.onclick = function () { bagUiState.catFilter = pair[0]; openModal('bag'); };
          bBar.appendChild(fb);
        });

        var eqJump = document.createElement('button'); eqJump.type = 'button'; eqJump.className = 'pill-btn';
        eqJump.textContent = '⚔️ Open Equip';
        eqJump.onclick = function () { openModal('equip'); };
        bBar.appendChild(eqJump);

        var bagSellHint = document.createElement('span'); bagSellHint.className = 'buff-chip'; bagSellHint.style.color = '#fde68a';
        bagSellHint.textContent = '🪙 Sell items at Town Stalls / NPCs';
        bBar.appendChild(bagSellHint);
        body.appendChild(bBar);

        var shownBag = bagEntries.filter(function (e) { return bagUiState.catFilter === 'all' || e.cat === bagUiState.catFilter; });

        // Multi-Select Bulk Action Bar for Bag (Bury Souls / Open Pouches / Refine Parts — NO Sell outside Stalls/NPCs)
        if (bagUiState.multiMode) {
          var selEntries = shownBag.filter(function (e) { return !!bagUiState.selected[e.key]; });
          var selSouls = selEntries.filter(function (e) { return !!e.soulId; });
          var selBatchUsable = selEntries.filter(function (e) { return e.lootId && (e.lootUseKind === 'gold' || e.lootUseKind === 'refine' || e.lootUseKind === 'skillXp' || e.lootUseKind === 'heroXp' || e.lootUseKind === 'prayerXp'); });
          var bmBar = document.createElement('div'); bmBar.className = 'multi-bar';
          var bmLbl = document.createElement('strong'); bmLbl.style.fontSize = '12px'; bmLbl.textContent = 'Selected: ' + selEntries.length;
          bmBar.appendChild(bmLbl);

          var bAll = document.createElement('button'); bAll.type = 'button'; bAll.className = 'pill-btn';
          bAll.textContent = 'Select All';
          bAll.onclick = function () { shownBag.forEach(function (e) { bagUiState.selected[e.key] = true; }); openModal('bag'); };
          bmBar.appendChild(bAll);

          var bClr2 = document.createElement('button'); bClr2.type = 'button'; bClr2.className = 'pill-btn';
          bClr2.textContent = 'Clear';
          bClr2.onclick = function () { bagUiState.selected = {}; openModal('bag'); };
          bmBar.appendChild(bClr2);

          if (selSouls.length) {
            var bBurySel = document.createElement('button'); bBurySel.type = 'button'; bBurySel.className = 'pill-btn active';
            bBurySel.textContent = '🙏 Bury Selected Souls';
            bBurySel.onclick = function () {
              selSouls.forEach(function (se) { burySoulRemains(se.soulId, se.qty); });
              bagUiState.selected = {};
              openModal('bag');
            };
            bmBar.appendChild(bBurySel);
          }

          if (selBatchUsable.length) {
            var bUseSel = document.createElement('button'); bUseSel.type = 'button'; bUseSel.className = 'pill-btn active';
            bUseSel.textContent = '✨ Open / Refine / Claim Selected';
            bUseSel.onclick = function () {
              selBatchUsable.forEach(function (se) {
                var cnt = (state.lootBag && state.lootBag[se.lootId]) || 0;
                for (var bi = 0; bi < cnt; bi++) useMonsterLootItem(se.lootId);
              });
              bagUiState.selected = {};
              openModal('bag');
            };
            bmBar.appendChild(bUseSel);
          }
          body.appendChild(bmBar);
        }

        // Item Description Drawer (tells you all about the item!)
        var descItem = bagUiState.descKey ? bagEntries.find(function (e) { return e.key === bagUiState.descKey; }) : null;
        if (descItem) {
          var dDraw = document.createElement('div'); dDraw.className = 'desc-drawer';
          dDraw.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
              '<strong style="color:' + descItem.color + ';font-size:14px;">' + descItem.icon + ' ' + descItem.name + ' (x' + descItem.qty + ')</strong>' +
              '<button type="button" class="pill-btn" id="close-bag-desc">Close</button>' +
            '</div>' +
            '<p style="margin:6px 0 4px;color:#e2e8f0;">' + descItem.desc + '</p>' +
            '<div style="font-size:11px;color:#fde047;">Merchant Value: ' + descItem.unitGold + 'g each · Stack Value: ' + (descItem.unitGold * descItem.qty) + 'g (Sell at Town Stalls / NPCs)</div>';
          body.appendChild(dDraw);
          var cb = dDraw.querySelector('#close-bag-desc');
          if (cb) cb.onclick = function () { bagUiState.descKey = null; openModal('bag'); };
        }

        if (!shownBag.length) {
          var empB = document.createElement('p'); empB.style.color = '#94a3b8';
          empB.textContent = 'No items in this category yet. Slay monsters & dragons for combat oils, infusion gems, skill scrolls, coin pouches, dragon scales, souls, and materials! (Weapons & armor are in Equip.)';
          body.appendChild(empB);
          return;
        }

        var bGrid = document.createElement('div'); bGrid.className = 'grid-cards';
        shownBag.forEach(function (it) {
          var isSel = !!(bagUiState.multiMode && bagUiState.selected[it.key]);
          var card = document.createElement('div'); card.className = 'card' + (isSel ? ' selected' : '');
          card.innerHTML =
            '<strong style="color:' + it.color + '">' + it.icon + ' ' + it.name + ' <span style="color:#fde68a">x' + it.qty + '</span></strong>' +
            '<span style="font-size:11px;color:#cbd5e1">' + it.short + '</span>';
          var row = document.createElement('div'); row.className = 'btn-row-sm';
          if (bagUiState.multiMode) {
            var sb = document.createElement('button'); sb.type = 'button';
            sb.style.background = isSel ? '#0284c7' : '#334155';
            sb.textContent = isSel ? '☑ Selected' : '☐ Select';
            sb.onclick = function () {
              if (bagUiState.selected[it.key]) delete bagUiState.selected[it.key];
              else bagUiState.selected[it.key] = true;
              openModal('bag');
            };
            row.appendChild(sb);
          }
          var dBtn = document.createElement('button'); dBtn.type = 'button'; dBtn.style.background = '#1e3a5f';
          dBtn.textContent = 'Description';
          dBtn.onclick = function () { bagUiState.descKey = it.key; openModal('bag'); };
          row.appendChild(dBtn);

          if (it.actionLabel && it.onAction) {
            var aBtn = document.createElement('button'); aBtn.type = 'button';
            aBtn.textContent = it.actionLabel;
            aBtn.onclick = it.onAction;
            row.appendChild(aBtn);
          }
          if (it.secondActionLabel && it.onSecondAction) {
            var aBtn2 = document.createElement('button'); aBtn2.type = 'button';
            aBtn2.style.background = it.secondActionActive ? '#15803d' : '#7c2d12';
            aBtn2.textContent = it.secondActionLabel;
            aBtn2.onclick = it.onSecondAction;
            row.appendChild(aBtn2);
          }
          card.appendChild(row);
          bGrid.appendChild(card);
        });
        body.appendChild(bGrid);
        return;
      }

      if (kind === 'quests') {
        var dailyObj = ensureDailyTrials();
        var dTasks = (dailyObj && dailyObj.tasks) ? dailyObj.tasks : [];
        var dDone = dTasks.filter(function (t) { return (t.prog || 0) >= t.goal; }).length;
        var totalClues = getTotalClueScrollCount();
        var qTab = (subTab === 'story' || subTab === 'daily' || subTab === 'clues')
          ? subTab
          : (activeModalTab === 'quests_story' ? 'story' : (activeModalTab === 'quests_clues' ? 'clues' : 'daily'));
        activeModalTab = 'quests_' + qTab;
        title.textContent = qTab === 'daily'
          ? ('Daily Hunter Trials (' + dDone + '/' + dTasks.length + ')')
          : (qTab === 'clues'
            ? ('Clue Scrolls & Treasure Trails (' + (state.cluesCompleted || 0) + ' Done)')
            : 'Quest Journal & Rank Mastery');

        var qtBar = document.createElement('div'); qtBar.className = 'pill-bar';
        [
          ['daily', '📋 Daily Trials (' + dDone + '/' + dTasks.length + ')'],
          ['clues', '🗺️ Clues (' + (state.activeClue ? 'Active' : totalClues) + ')'],
          ['story', '📜 Story Quests & Rank']
        ].forEach(function (pair) {
          var tb = document.createElement('button'); tb.type = 'button';
          tb.className = 'pill-btn' + (qTab === pair[0] ? ' active' : '');
          tb.textContent = pair[1];
          tb.onclick = function () { activeModalTab = 'quests_' + pair[0]; openModal('quests', pair[0]); };
          qtBar.appendChild(tb);
        });
        body.appendChild(qtBar);

        if (qTab === 'clues') {
          var clueInfo = document.createElement('div');
          clueInfo.style.cssText = 'padding:10px 12px;border-radius:10px;border:1px solid rgba(251,191,36,0.42);background:linear-gradient(135deg,rgba(46,24,84,0.82),rgba(24,20,42,0.88));margin-bottom:10px;font-size:11px;color:#e2e8f0;';
          clueInfo.innerHTML = '<strong style="color:#fde68a;font-size:13px;">🗺️ Tiered Clue Scrolls (Completed: ' + (state.cluesCompleted || 0) + ')</strong><br>'
            + 'Drop from <b>Gathering Mimics (75%!)</b> while Chopping, Mining, or Fishing, as well as Named World Bosses, Dragons, and monsters. Finish every clue step to open a <b>Treasure Casket</b> packed with high-end Rare–Cosmic gear, Talent Orbs & gold!';
          body.appendChild(clueInfo);

          if (state.activeClue && Array.isArray(state.activeClue.steps)) {
            var ac = state.activeClue;
            var st = getActiveClueStep();
            var acCard = document.createElement('div');
            acCard.className = 'card equipped';
            acCard.style.marginBottom = '12px';
            var acTitle = document.createElement('strong');
            acTitle.style.color = ac.color || '#fde68a';
            acTitle.textContent = (ac.icon || '🗺️') + ' Active Trail: ' + ac.name + ' (Step ' + (ac.stepIdx + 1) + ' / ' + ac.steps.length + ')';
            acCard.appendChild(acTitle);

            if (st) {
              var progVal = Math.min(st.goal || 1, st.prog || 0);
              var goalVal = Math.max(1, st.goal || 1);
              var stDesc = document.createElement('div');
              stDesc.style.cssText = 'font-size:12px;color:#f8fafc;margin-top:4px;font-weight:600;';
              stDesc.textContent = (st.icon || '🧭') + ' ' + st.desc + ' (' + progVal + '/' + goalVal + ')';
              acCard.appendChild(stDesc);

              var cBarWrap = document.createElement('div');
              cBarWrap.style.cssText = 'height:7px;border-radius:5px;background:rgba(15,23,42,0.85);overflow:hidden;border:1px solid rgba(148,163,184,0.25);margin:5px 0;';
              var cBarFill = document.createElement('div');
              cBarFill.style.cssText = 'height:100%;width:' + Math.round((progVal / goalVal) * 100) + '%;background:linear-gradient(90deg,#fbbf24,#f472b6);';
              cBarWrap.appendChild(cBarFill);
              acCard.appendChild(cBarWrap);

              if (st.key === 'dig') {
                var digRealmName = REALMS[st.realm] ? REALMS[st.realm].name : ('Realm ' + (st.realm + 1));
                var distNote = document.createElement('div');
                distNote.style.cssText = 'font-size:11px;color:#fde68a;margin-bottom:6px;';
                if (st.realm === state.realm) {
                  var dMeters = Math.round(Math.hypot(playerPos.x - st.x, playerPos.z - st.z));
                  distNote.textContent = '📍 Site in ' + digRealmName + ' at (' + st.x + ', ' + st.z + ') — ' + dMeters + 'm away' + (dMeters <= 15 ? ' (READY! Press DIG CLUE!)' : '');
                } else {
                  distNote.textContent = '📍 Site is in ' + digRealmName + ' at (' + st.x + ', ' + st.z + '). Travel there via Realms!';
                }
                acCard.appendChild(distNote);
              }
            }

            var acRow = document.createElement('div');
            acRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;';
            if (st && st.key === 'dig' && st.realm === state.realm) {
              var mapBtn = document.createElement('button'); mapBtn.type = 'button';
              mapBtn.textContent = '🗺️ Show X on Map';
              mapBtn.onclick = function () {
                mapUiState.cx = st.x; mapUiState.cz = st.z; mapUiState.halfSpan = 360;
                openModal('map');
              };
              acRow.appendChild(mapBtn);
              if (isNearActiveClueDig()) {
                var digNowBtn = document.createElement('button'); digNowBtn.type = 'button';
                digNowBtn.textContent = '⛏️ Dig Here Now!';
                digNowBtn.onclick = function () { closeModal(); performClueDig(); };
                acRow.appendChild(digNowBtn);
              }
            }
            var abBtn = document.createElement('button'); abBtn.type = 'button';
            abBtn.textContent = 'Abandon Clue';
            abBtn.style.background = 'rgba(185,28,28,0.55)';
            abBtn.onclick = function () {
              state.activeClue = null;
              saveGame(); updateHUD();
              showToast('Abandoned active Clue Scroll.', 1800);
              openModal('quests', 'clues');
            };
            acRow.appendChild(abBtn);
            acCard.appendChild(acRow);
            body.appendChild(acCard);
          }

          var cGrid = document.createElement('div'); cGrid.className = 'grid-cards';
          (RS && RS.CLUE_TIERS ? RS.CLUE_TIERS : []).forEach(function (ct) {
            var owned = (state.clueScrolls && state.clueScrolls[ct.id]) || 0;
            var card = document.createElement('div');
            card.className = 'card' + (owned > 0 ? ' equipped' : '');
            var ch = document.createElement('strong');
            ch.style.color = ct.color;
            ch.textContent = ct.icon + ' ' + ct.name + ' (Owned: ' + owned + ')';
            var cd = document.createElement('div');
            cd.style.cssText = 'font-size:11px;color:#cbd5e1;margin-top:2px;';
            cd.textContent = ct.desc;
            var cr = document.createElement('div');
            cr.style.cssText = 'font-size:11px;color:#7ef7a5;margin:4px 0;';
            cr.textContent = ct.steps + ' Steps · ' + ct.gearCount + '× High-End Gear (' + ct.minRarity.toUpperCase() + '–' + ct.highRarity.toUpperCase() + ', ' + Math.round(ct.cosmicChance * 100) + '% Cosmic) · +' + ct.tp + ' TP';
            var btn = document.createElement('button'); btn.type = 'button';
            btn.textContent = owned > 0 ? (state.activeClue ? 'Finish Active Trail First' : '🗺️ Begin ' + ct.short + ' Trail') : 'None Owned';
            btn.disabled = owned <= 0 || !!state.activeClue;
            btn.onclick = function () {
              if (startClueScroll(ct.id)) openModal('quests', 'clues');
            };
            card.appendChild(ch); card.appendChild(cd); card.appendChild(cr); card.appendChild(btn);
            cGrid.appendChild(card);
          });
          body.appendChild(cGrid);
          return;
        }

        if (qTab === 'daily' && dailyObj) {
          var mod = dailyObj.modifier || { icon: '⚔️', name: 'Daily Mandate', desc: 'Complete all 4 randomized challenges today for the Grand Trial Chest!' };
          var modBanner = document.createElement('div');
          modBanner.style.cssText = 'padding:10px 12px;border-radius:10px;border:1px solid rgba(251,191,36,0.42);background:linear-gradient(135deg,rgba(46,24,84,0.82),rgba(24,20,42,0.88));margin-bottom:10px;';
          var modTitle = document.createElement('div');
          modTitle.style.cssText = 'font-weight:700;font-size:13px;color:#fde68a;';
          modTitle.textContent = mod.icon + ' Today\u2019s Mandate: ' + mod.name + '  (' + dailyObj.dateKey + ')';
          var modDesc = document.createElement('div');
          modDesc.style.cssText = 'font-size:11px;color:#e2e8f0;margin-top:3px;';
          modDesc.textContent = mod.desc;
          modBanner.appendChild(modTitle); modBanner.appendChild(modDesc);
          body.appendChild(modBanner);

          var dGrid = document.createElement('div'); dGrid.className = 'grid-cards';
          dTasks.forEach(function (t) {
            var prog = Math.min(t.goal, t.prog || 0);
            var ready = !t.claimed && prog >= t.goal;
            var card = document.createElement('div');
            card.className = 'card' + (ready ? ' equipped' : '');
            var h = document.createElement('strong');
            h.textContent = (t.claimed ? '✅ ' : ready ? '🎁 ' : (t.icon + ' ')) + t.title;
            h.style.color = t.claimed ? '#4ade80' : ready ? '#ffe06b' : '#f8fafc';
            var descEl = document.createElement('div');
            descEl.style.cssText = 'font-size:11px;color:#cbd5e1;';
            descEl.textContent = t.desc + ' (' + prog + '/' + t.goal + ')';

            var barWrap = document.createElement('div');
            barWrap.style.cssText = 'height:7px;border-radius:5px;background:rgba(15,23,42,0.85);overflow:hidden;border:1px solid rgba(148,163,184,0.25);margin:4px 0;';
            var barFill = document.createElement('div');
            barFill.style.cssText = 'height:100%;width:' + Math.round((prog / Math.max(1, t.goal)) * 100) + '%;background:' + (prog >= t.goal ? '#4ade80' : 'linear-gradient(90deg,#38bdf8,#a855f7)') + ';';
            barWrap.appendChild(barFill);

            var rw = t.rewards || {};
            var rwEl = document.createElement('div');
            rwEl.style.cssText = 'font-size:11px;color:#7ef7a5;';
            rwEl.textContent = 'Reward: +' + (rw.xp || 0) + ' XP · +' + (rw.gold || 0) + 'g · +' + (rw.prayerXp || 0) + ' Prayer XP · +' + (rw.tp || 1) + ' TP';

            var btn = document.createElement('button'); btn.type = 'button';
            btn.textContent = t.claimed ? 'Claimed' : (ready ? 'Claim Reward' : (prog + ' / ' + t.goal));
            btn.disabled = !ready;
            btn.onclick = function () {
              if (claimDailyTask(t.id)) openModal('quests', 'daily');
            };
            card.appendChild(h); card.appendChild(descEl); card.appendChild(barWrap); card.appendChild(rwEl); card.appendChild(btn);
            dGrid.appendChild(card);
          });
          body.appendChild(dGrid);

          var allDone = dTasks.length > 0 && dDone === dTasks.length;
          var grandCard = document.createElement('div');
          grandCard.className = 'card' + (allDone && !dailyObj.grandClaimed ? ' equipped' : '');
          grandCard.style.marginTop = '10px';
          var gh = document.createElement('strong');
          gh.style.color = dailyObj.grandClaimed ? '#4ade80' : '#f59e0b';
          gh.textContent = '🎁 Grand Daily Completion Chest (' + dDone + '/' + dTasks.length + ')';
          var gr = dailyObj.grandRewards || {};
          var gSub = document.createElement('div');
          gSub.style.cssText = 'font-size:11px;color:#e2e8f0;';
          gSub.textContent = 'Complete all 4 Daily Trials to claim: +' + (gr.xp || 0) + ' XP · +' + (gr.gold || 0) + 'g · +' + (gr.prayerXp || 0) + ' Prayer XP · +' + (gr.tp || 3) + ' TP · +1 Talent Orb · Guaranteed Boss-Tier Gear!';
          var gBtn = document.createElement('button'); gBtn.type = 'button';
          gBtn.textContent = dailyObj.grandClaimed ? '✅ Grand Chest Claimed Today' : (allDone ? 'Claim Grand Chest!' : 'Complete All 4 Trials (' + dDone + '/4)');
          gBtn.disabled = !allDone || dailyObj.grandClaimed;
          gBtn.onclick = function () {
            if (claimDailyGrandBonus()) openModal('quests', 'daily');
          };
          grandCard.appendChild(gh); grandCard.appendChild(gSub); grandCard.appendChild(gBtn);
          body.appendChild(grandCard);
          return;
        }

        var rInfo = RS ? RS.getRankInfo(state.rank) : { title: state.rank + '-Rank', dmgMult: 1, color: '#38bdf8' };
        var sk = state.skills || makeDefaultSkills();
        var summary = document.createElement('div'); summary.className = 'buff-strip';
        [
          { t: 'Rank: ' + rInfo.title + ' (+' + Math.round((rInfo.dmgMult - 1) * 100) + '% ATK)', c: rInfo.color },
          { t: 'Arise Summons: ' + shadowAllies.length + '/' + getAriseMaxSlots() + ' · Souls: ' + (state.capturedSouls ? state.capturedSouls.length : 0), c: '#a78bfa' },
          { t: 'Fish Lv ' + sk.fishing.level + ' · Farm Lv ' + sk.farming.level + ' · Summon Lv ' + (sk.summoning ? sk.summoning.level : 1), c: '#fbbf24' }
        ].forEach(function (ch) {
          var s = document.createElement('span'); s.className = 'buff-chip'; s.style.color = ch.c; s.textContent = ch.t;
          summary.appendChild(s);
        });
        body.appendChild(summary);

        var qList = RS ? RS.QUEST_CHAPTERS : [];
        var gridQ = document.createElement('div'); gridQ.className = 'grid-cards';
        qList.forEach(function (q, idx) {
          var done = idx < state.questIdx;
          var active = idx === state.questIdx;
          var card = document.createElement('div'); card.className = 'card' + (active ? ' equipped' : '');
          var h = document.createElement('strong'); h.textContent = (done ? '✅ ' : active ? '⚡ ' : '🔒 ') + q.title;
          h.style.color = done ? '#4ade80' : active ? '#ffe06b' : '#94a3b8';
          var st = document.createElement('div'); st.style.fontSize = '11px'; st.style.color = '#cbd5e1'; st.textContent = q.story;
          var gl = document.createElement('div'); gl.style.fontSize = '11px'; gl.style.color = '#7ef7a5';
          var gp = [];
          Object.keys(q.goals || {}).forEach(function (k) {
            if (k === 'realm') gp.push('Realm ' + (q.goals[k] + 1));
            else gp.push(k + ': ' + (done ? q.goals[k] : active ? (state.questProg[k] || 0) : 0) + '/' + q.goals[k]);
          });
          gl.textContent = 'Goals: ' + gp.join(' · ') + ' → ' + (RS ? RS.getRankInfo(q.rankReward).title : q.rankReward);
          card.appendChild(h); card.appendChild(st); card.appendChild(gl);
          gridQ.appendChild(card);
        });
        body.appendChild(gridQ);
        return;
      }

      if (kind === 'forge') {
        var smithLv = (state.skills && state.skills.smithing) ? state.skills.smithing.level : 1;
        var fTab = (subTab === 'upgrade' || activeModalTab === 'forge_up') ? 'upgrade' : 'craft';
        activeModalTab = fTab === 'upgrade' ? 'forge_up' : 'forge_craft';
        title.textContent = 'Blacksmith Forge & Tempering (Smithing Lv ' + smithLv + ')';

        var tBar = document.createElement('div'); tBar.className = 'pill-bar';
        [['craft', '🔨 Craft Weapons & Tools'], ['upgrade', '⚡ Temper / Upgrade (+1..+10)']].forEach(function (pair) {
          var tb = document.createElement('button'); tb.type = 'button';
          tb.className = 'pill-btn' + (fTab === pair[0] ? ' active' : '');
          tb.textContent = pair[1];
          tb.onclick = function () { activeModalTab = pair[0] === 'upgrade' ? 'forge_up' : 'forge_craft'; openModal('forge', pair[0]); };
          tBar.appendChild(tb);
        });
        body.appendChild(tBar);

        var res = document.createElement('div'); res.className = 'buff-strip';
        ['🪵 Wood: ' + state.wood, '⛏️ Ore: ' + (state.ore || 0), '🪙 Gold: ' + state.gold].forEach(function (txt) {
          var c = document.createElement('span'); c.className = 'buff-chip'; c.textContent = txt; res.appendChild(c);
        });
        if (RS && RS.UPGRADE_MATS) {
          RS.UPGRADE_MATS.forEach(function (um) {
            var c2 = document.createElement('span'); c2.className = 'buff-chip'; c2.style.color = um.color;
            c2.textContent = um.icon + ' ' + um.name + ': ' + (state.upgradeMats[um.id] || 0);
            res.appendChild(c2);
          });
        }
        body.appendChild(res);

        if (fTab === 'upgrade') {
          var uGrid = document.createElement('div'); uGrid.className = 'grid-cards';
          state.inventory.forEach(function (it) {
            if (it.kind !== 'gear' && !it.slot) return;
            var curU = it.upgradeLv || 0;
            var costObj = (RS && RS.getUpgradeCost) ? RS.getUpgradeCost(curU) : null;
            var card = document.createElement('div'); card.className = 'card' + (state.equipped[it.slot] === it.uid ? ' equipped' : '');
            var nm = document.createElement('strong');
            nm.textContent = it.name + (curU ? ' [+' + curU + ']' : '') + (costObj ? (' → +' + costObj.nextLv) : ' (MAX)');
            nm.style.color = RARITY_COLORS[it.rarity] || '#fff';
            var eff = getItemEffectiveStats(it);
            var stLine = document.createElement('div'); stLine.style.fontSize = '11px'; stLine.style.color = '#cbd5e1';
            stLine.textContent = Object.keys(eff).map(function (k) { return k + ' +' + eff[k]; }).join(', ');
            card.appendChild(nm); card.appendChild(stLine);
            if (!costObj) {
              var mxBtn = document.createElement('button'); mxBtn.disabled = true; mxBtn.textContent = 'Max +10 Tempered';
              card.appendChild(mxBtn);
            } else {
              var canPay = state.gold >= costObj.gold && Object.keys(costObj.mats).every(function (mk) { return (state.upgradeMats[mk] || 0) >= costObj.mats[mk]; });
              var costTxt = costObj.gold + 'g · ' + Object.keys(costObj.mats).map(function (mk) {
                var mo = (RS.UPGRADE_MATS || []).find(function (m) { return m.id === mk; });
                return costObj.mats[mk] + 'x ' + (mo ? mo.name : mk);
              }).join(' · ');
              var cEl = document.createElement('div'); cEl.style.fontSize = '11px'; cEl.style.color = '#fde047'; cEl.textContent = 'Cost: ' + costTxt;
              var uBtn = document.createElement('button'); uBtn.type = 'button'; uBtn.disabled = !canPay;
              uBtn.textContent = canPay ? ('Temper +' + costObj.nextLv + ' (+12% Stats)') : 'Need Gold / Materials';
              uBtn.onclick = function () {
                if (!canPay) return;
                state.gold -= costObj.gold;
                Object.keys(costObj.mats).forEach(function (mk) { state.upgradeMats[mk] = (state.upgradeMats[mk] || 0) - costObj.mats[mk]; });
                it.upgradeLv = costObj.nextLv;
                if (RS && RS.grantSkillXp) RS.grantSkillXp(state.skills, 'smithing', 30 + curU * 8);
                advanceQuest('upgrade', 1, state.realm);
                recomputeBuffs(); syncEquippedRigColors();
                playTone(760, 0.18, 'triangle', 0.08);
                showToast('Tempered ' + it.name + ' to +' + it.upgradeLv + '!', 2400);
                saveGame(); openModal('forge', 'upgrade'); updateHUD();
              };
              card.appendChild(cEl); card.appendChild(uBtn);
            }
            uGrid.appendChild(card);
          });
          body.appendChild(uGrid);
          return;
        }

        var recipes = RS ? RS.FORGE_RECIPES : [];
        var fGrid = document.createElement('div'); fGrid.className = 'grid-cards';
        recipes.forEach(function (rc) {
          var card = document.createElement('div'); card.className = 'card';
          var nm = document.createElement('strong'); nm.textContent = rc.name;
          if (rc.rarity === 'cosmic') nm.classList.add('cosmic-text');
          else nm.style.color = RARITY_COLORS[rc.rarity] || '#fff';
          var meta = document.createElement('div'); meta.style.fontSize = '11px'; meta.style.color = '#cbd5e1';
          meta.textContent = rc.rarity.toUpperCase() + ' · ' + rc.slot + (rc.toolKind ? (' · ' + rc.toolKind.toUpperCase() + ' T' + ((rc.toolTier || 0) + 1)) : '') + ' · ' + Object.keys(rc.stats).map(function (k) { return k + ' +' + rc.stats[k]; }).join(', ');
          var cost = document.createElement('div'); cost.style.fontSize = '11px'; cost.style.color = '#fde047';
          cost.textContent = 'Cost: ' + rc.wood + 'W · ' + rc.ore + 'O · ' + rc.gold + 'g (Smith Lv ' + rc.smithReq + ')';
          var canCraft = state.wood >= rc.wood && (state.ore || 0) >= rc.ore && state.gold >= rc.gold && smithLv >= rc.smithReq;
          var btn = document.createElement('button'); btn.type = 'button'; btn.disabled = !canCraft;
          btn.textContent = canCraft ? 'Forge Item' : (smithLv < rc.smithReq ? 'Need Smith Lv ' + rc.smithReq : 'Need Resources');
          btn.onclick = function () {
            if (!canCraft) return;
            state.wood -= rc.wood; state.ore -= rc.ore; state.gold -= rc.gold;
            var newItem = {
              uid: 'it_' + (++state.uidCounter) + '_' + Date.now().toString(36).slice(-3),
              kind: 'gear', name: rc.name, slot: rc.slot, rarity: rc.rarity, upgradeLv: 0,
              toolKind: rc.toolKind, toolTier: rc.toolTier,
              level: Math.max(state.level, rc.smithReq * 3), stats: Object.assign({}, rc.stats)
            };
            state.inventory.push(newItem);
            state.equipped[rc.slot] = newItem.uid;
            if (RS && RS.grantSkillXp) RS.grantSkillXp(state.skills, 'smithing', 32);
            recomputeBuffs(); syncEquippedRigColors();
            advanceQuest('forge', 1, state.realm);
            playTone(660, 0.2, 'triangle', 0.08);
            showToast('Forged & Equipped ' + rc.name + '!', 2500);
            saveGame(); openModal('forge', 'craft'); updateHUD();
          };
          card.appendChild(nm); card.appendChild(meta); card.appendChild(cost); card.appendChild(btn);
          fGrid.appendChild(card);
        });
        body.appendChild(fGrid);
        return;
      }

      if (kind === 'summons') {
        var skObjSum = state.skills || makeDefaultSkills();
        var maxSlots = getAriseMaxSlots();
        var sumLv = (skObjSum.summoning && skObjSum.summoning.level) || 1;
        var staySec = getSummonDurationSec();
        var stayFmt = formatDurationSec(staySec);
        var baseOppPct = getSoulOpportunityChancePct({ realm: state.realm, boss: false });
        var bossOppPct = getSoulOpportunityChancePct({ realm: state.realm, boss: true });
        var baseCapPct = getSoulCaptureChancePct({ realm: state.realm, boss: false });
        var bossCapPct = getSoulCaptureChancePct({ realm: state.realm, boss: true });

        title.textContent = '💀 Summons & Soul Roster (' + shadowAllies.length + '/' + maxSlots + ')';

        var topS = document.createElement('div'); topS.className = 'buff-strip';
        [
          '💀 Summoning Lv ' + sumLv,
          '👥 Active: ' + shadowAllies.length + ' / ' + maxSlots + ' (3 Max)',
          '⏱️ Stay Time: ' + stayFmt + ' (+5s/Lv)',
          '✨ Orb Odds: ' + baseOppPct + '%–' + bossOppPct + '% · Cap ' + baseCapPct + '%–' + bossCapPct + '%',
          '⚡ Essence: ' + (state.shadowCharges || 0)
        ].forEach(function (txt) {
          var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.textContent = txt; topS.appendChild(sp);
        });
        body.appendChild(topS);

        // Compact Arise Talent Unlock Row + Jump to Constellation
        var tSec = document.createElement('div'); tSec.className = 'wiki-section';
        tSec.innerHTML = '<h4>💀 Arise Mastery & Stay Duration (' + stayFmt + ' per Summon · ' + state.tp + ' TP)</h4><p>Slay monsters to spawn a purple <b>Soul Orb</b>, then tap <b>ARISE (Q)</b> to capture! Each Summoning level increases how long summons stay in battle (+5s/Lv). Compare your owned souls below using green/red <b>+/- ATK</b> badges.</p>';
        var ariseCoreIds = ['st_arise_1', 'st_arise_2', 'st_arise_3', 'st_arise_cap'];
        var treeNodes = getSkillTreeNodes().filter(function (n) { return ariseCoreIds.indexOf(n.id) !== -1; });
        var nRow = document.createElement('div'); nRow.className = 'pill-bar';
        treeNodes.forEach(function (tn) {
          var owned = !!state.talents[tn.id];
          var nb = document.createElement('button'); nb.type = 'button';
          nb.className = 'pill-btn' + (owned ? ' active' : '');
          nb.textContent = (owned ? '✅ ' : '🔓 ') + tn.name + (owned ? '' : (' (' + tn.cost + ' TP)'));
          nb.disabled = owned || (!canUnlockTreeNode(tn) || state.tp < tn.cost);
          nb.onclick = function () { if (unlockTreeNode(tn)) { openModal('summons'); updateHUD(); } };
          nRow.appendChild(nb);
        });
        var jumpTree = document.createElement('button'); jumpTree.type = 'button'; jumpTree.className = 'pill-btn';
        jumpTree.textContent = '🌌 Open Arise Talents';
        jumpTree.onclick = function () { talentUiState.domain = 'Arise'; openModal('talents'); };
        nRow.appendChild(jumpTree);
        tSec.appendChild(nRow);
        body.appendChild(tSec);

        // Active Field Summons with Live Countdown Bar, Effective ATK & Refresh/Dismiss Controls
        var hAct = document.createElement('h4'); hAct.style.margin = '8px 0 6px';
        hAct.textContent = '⚡ Active Field Summons (' + shadowAllies.length + ' / ' + maxSlots + ' Slots — Stay Time: ' + stayFmt + ')';
        body.appendChild(hAct);
        if (!shadowAllies.length) {
          var emp = document.createElement('p'); emp.style.cssText = 'font-size:12px;color:#94a3b8;';
          emp.textContent = maxSlots > 0 ? 'No summons currently active. Tap Summon on any captured Beast Soul below (or press ARISE in battle)!' : 'Unlock Soul Binder in the Arise Talent Constellation to summon Beast Souls.';
          body.appendChild(emp);
        } else {
          var aGrid = document.createElement('div'); aGrid.className = 'grid-cards';
          shadowAllies.forEach(function (al, idx) {
            var maxL = al.maxLife || staySec;
            var remSec = Math.max(0, Math.ceil(al.life));
            var pctL = Math.round(clamp((al.life / Math.max(1, maxL)) * 100, 0, 100));
            var c = document.createElement('div'); c.className = 'card equipped';
            c.innerHTML =
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                '<strong style="color:#e9d5ff;">Slot #' + (idx + 1) + ': ' + al.def.name + '</strong>' +
                '<span style="font-size:11px;font-weight:800;color:#4ade80;">⚔️ ' + al.atk + ' ATK</span>' +
              '</div>' +
              '<div style="font-size:11px;color:#bae6fd;margin:3px 0;">⏱️ Stays for <b>' + formatDurationSec(remSec) + '</b> / ' + formatDurationSec(maxL) + '</div>' +
              '<div style="height:6px;border-radius:4px;background:rgba(15,23,42,0.85);overflow:hidden;margin-bottom:6px;">' +
                '<div style="height:100%;width:' + pctL + '%;background:linear-gradient(90deg,#a855f7,#38bdf8);"></div>' +
              '</div>';
            var actRow = document.createElement('div'); actRow.className = 'btn-row-sm';
            var refBtn = document.createElement('button'); refBtn.type = 'button';
            refBtn.style.background = '#4f46e5';
            refBtn.textContent = '🔄 Refresh (' + stayFmt + ' · 1 Ess)';
            refBtn.disabled = (state.shadowCharges || 0) < 1;
            refBtn.onclick = function () {
              if ((state.shadowCharges || 0) < 1) return;
              state.shadowCharges -= 1;
              al.maxLife = staySec;
              al.life = staySec;
              showToast('Refreshed ' + al.def.name + ' stay time to ' + stayFmt + '!', 2000);
              saveGame(); updateHUD(); openModal('summons');
            };
            var dBtn = document.createElement('button'); dBtn.type = 'button'; dBtn.textContent = 'Dismiss'; dBtn.style.background = '#7f1d1d';
            dBtn.onclick = function () { dismissShadowAlly(idx); openModal('summons'); };
            actRow.appendChild(refBtn); actRow.appendChild(dBtn);
            c.appendChild(actRow);
            aGrid.appendChild(c);
          });
          body.appendChild(aGrid);
        }

        // Find weakest currently active summon for clear +/- comparison on every owned soul!
        var weakestIdx = -1, weakestAtk = Infinity;
        for (var wi = 0; wi < shadowAllies.length; wi++) {
          if (shadowAllies[wi].atk < weakestAtk) { weakestAtk = shadowAllies[wi].atk; weakestIdx = wi; }
        }

        var hRos = document.createElement('h4'); hRos.style.margin = '12px 0 6px';
        hRos.textContent = '🐾 Owned Beast Souls (' + (state.capturedSouls ? state.capturedSouls.length : 0) + ' · Sorted Strongest First · +/- vs Active)';
        body.appendChild(hRos);
        if (!state.capturedSouls || !state.capturedSouls.length) {
          var emp2 = document.createElement('p'); emp2.style.cssText = 'font-size:12px;color:#94a3b8;';
          emp2.textContent = 'Slay beasts & dragons in the world — when a glowing violet Soul Orb rises (' + baseOppPct + '%+ chance), tap ARISE (Q) to capture it!';
          body.appendChild(emp2);
        } else {
          var sortedSouls = state.capturedSouls.slice().sort(function (a, b) {
            return getSoulEffectiveAtk(b) - getSoulEffectiveAtk(a) || (b.level || 1) - (a.level || 1);
          });
          var sGrid = document.createElement('div'); sGrid.className = 'grid-cards';
          sortedSouls.forEach(function (soul) {
            var activeRef = shadowAllies.find(function (a) { return a.soulUid === soul.uid; });
            var isOut = !!activeRef;
            var effAtk = getSoulEffectiveAtk(soul);
            var deltaBadge = '';
            if (isOut) {
              deltaBadge = '<span class="delta-pill pos">✅ Active (' + formatDurationSec(Math.ceil(activeRef.life)) + ')</span>';
            } else if (shadowAllies.length > 0) {
              var diff = effAtk - weakestAtk;
              if (diff > 0) deltaBadge = '<span class="delta-pill pos">+' + diff + ' ATK ▲</span>';
              else if (diff < 0) deltaBadge = '<span class="delta-pill neg">' + diff + ' ATK ▼</span>';
              else deltaBadge = '<span class="delta-pill eq">= 0 ATK</span>';
            } else {
              deltaBadge = '<span class="delta-pill pos">+' + effAtk + ' ATK</span>';
            }
            var c = document.createElement('div'); c.className = 'card' + (isOut ? ' equipped' : '');
            c.innerHTML =
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<strong style="color:' + (soul.color || '#c084fc') + '">' + (soul.boss ? '👑 ' : '') + soul.name + '</strong>' +
                deltaBadge +
              '</div>' +
              '<div style="font-size:11px;color:#cbd5e1;margin-top:2px;">Lv ' + soul.level + ' · ' + soul.archetype + ' · ⚔️ <b style="color:#4ade80;">' + effAtk + ' ATK</b> · ⏱️ Stays <b>' + stayFmt + '</b></div>';

            var btnRow = document.createElement('div'); btnRow.className = 'btn-row-sm';
            var sBtn = document.createElement('button'); sBtn.type = 'button';
            if (isOut) {
              sBtn.textContent = '✅ Active in Battle';
              sBtn.disabled = true;
            } else if (maxSlots > 0 && shadowAllies.length >= maxSlots && weakestIdx >= 0) {
              sBtn.textContent = '🔁 Swap Weakest (' + shadowAllies[weakestIdx].def.name.split(' ')[0] + ')';
              sBtn.style.background = '#0284c7';
              sBtn.onclick = function () {
                dismissShadowAlly(weakestIdx);
                if (summonCapturedSoul(soul)) openModal('summons');
              };
            } else {
              sBtn.textContent = '⚡ Summon (' + stayFmt + ')';
              sBtn.disabled = maxSlots <= 0;
              sBtn.onclick = function () { if (summonCapturedSoul(soul)) openModal('summons'); };
            }
            var rBtn = document.createElement('button'); rBtn.type = 'button'; rBtn.textContent = 'Release (+1 Ess)'; rBtn.style.background = '#475569';
            rBtn.disabled = isOut;
            rBtn.onclick = function () { releaseCapturedSoul(soul.uid); openModal('summons'); };
            btnRow.appendChild(sBtn); btnRow.appendChild(rBtn);
            c.appendChild(btnRow); sGrid.appendChild(c);
          });
          body.appendChild(sGrid);
        }
        return;
      }

      if (kind === 'skills') {
        if (subTab === 'arise') { openModal('summons'); return; }
        var sTab = subTab || (['fish','cook','farm','logs','overview'].indexOf(activeModalTab) !== -1 ? activeModalTab : 'fish');
        activeModalTab = sTab;
        var skObj = state.skills || makeDefaultSkills();
        title.textContent = 'Professions & Crafting';

        var bar = document.createElement('div'); bar.className = 'pill-bar';
        [
          ['fish', '🎣 Fish & Cook (126)'],
          ['farm', '🌿 Farm & Brew'],
          ['logs', '🪵 Logs & Campfires'],
          ['overview', '📊 All Levels']
        ].forEach(function (tDef) {
          var b = document.createElement('button'); b.type = 'button';
          b.className = 'pill-btn' + ((sTab === tDef[0] || (sTab === 'cook' && tDef[0] === 'fish')) ? ' active' : '');
          b.textContent = tDef[1];
          b.onclick = function () { activeModalTab = tDef[0]; openModal('skills', tDef[0]); };
          bar.appendChild(b);
        });
        body.appendChild(bar);

        if (sTab === 'fish' || sTab === 'cook') {
          var fLv = (skObj.fishing && skObj.fishing.level) || 1;
          var cLv = (skObj.cooking && skObj.cooking.level) || 1;
          var fcStrip = document.createElement('div'); fcStrip.className = 'buff-strip';
          ['🎣 Fishing Lv ' + fLv, '🍳 Cooking Lv ' + cLv, '🍖 Cooked: ' + getTotalCookedFishCount()].forEach(function (t) {
            var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.textContent = t; fcStrip.appendChild(sp);
          });
          body.appendChild(fcStrip);

          // Cooking Hearth Pouch Section
          var rawKeys = Object.keys(state.rawFish || {}).filter(function (k) { return state.rawFish[k] > 0; });
          if (rawKeys.length || getTotalCookedFishCount() > 0) {
            var cookSec = document.createElement('div'); cookSec.className = 'wiki-section';
            cookSec.innerHTML = '<h4>Cooking Fire & Food Pouch</h4>';
            var fGridC = document.createElement('div'); fGridC.className = 'grid-cards';
            rawKeys.forEach(function (fid) {
              var fs = (RS.FISH_SPECIES || []).find(function (f) { return f.id === fid; });
              if (!fs) return;
              var qty = state.rawFish[fid];
              var cCard = document.createElement('div'); cCard.className = 'card';
              cCard.innerHTML = '<strong>Raw ' + fs.name + ' x' + qty + '</strong><span style="font-size:11px;color:#cbd5e1">Cook Lv ' + fs.cookLv + ' · Heals +' + fs.heal + ' HP</span>';
              var ck1 = document.createElement('button'); ck1.type = 'button'; ck1.textContent = 'Cook 1';
              ck1.onclick = function () { cookRawFish(fid); openModal('skills', 'cook'); };
              var cka = document.createElement('button'); cka.type = 'button'; cka.textContent = 'Cook All (' + qty + ')';
              cka.onclick = function () { for (var k = 0; k < qty; k++) cookRawFish(fid); openModal('skills', 'cook'); };
              cCard.appendChild(ck1); cCard.appendChild(cka); fGridC.appendChild(cCard);
            });
            Object.keys(state.cookedFish || {}).forEach(function (cid) {
              var cq = state.cookedFish[cid]; if (!cq) return;
              var cs = (RS.FISH_SPECIES || []).find(function (f) { return f.id === cid; });
              if (!cs) return;
              var isEqFish = state.equippedFishId === cid;
              var cCard2 = document.createElement('div'); cCard2.className = 'card' + (isEqFish ? ' equipped' : '');
              cCard2.innerHTML = '<strong>🍖 Cooked ' + cs.name + ' x' + cq + (isEqFish ? ' <span style="color:#fde047">[Equipped]</span>' : '') + '</strong><span style="font-size:11px;color:#4ade80">Heals +' + cs.heal + ' HP</span>';
              var eqFBtn = document.createElement('button'); eqFBtn.type = 'button';
              eqFBtn.textContent = isEqFish ? '✓ Equipped for EAT' : '🍽️ Equip for EAT';
              eqFBtn.onclick = function () { equipCookedFish(cid); openModal('skills', 'cook'); };
              var eBtn = document.createElement('button'); eBtn.type = 'button'; eBtn.textContent = 'Eat (+' + cs.heal + ' HP)';
              eBtn.onclick = function () {
                if (state.hp >= state.maxHp) { showToast('HP already full!'); return; }
                state.cookedFish[cid] -= 1; if (state.cookedFish[cid] <= 0) delete state.cookedFish[cid];
                state.hp = Math.min(state.maxHp, state.hp + Math.round(cs.heal * (1 + (buffs.potPower || 0) / 100)));
                saveGame(); openModal('skills', 'cook'); updateHUD();
              };
              cCard2.appendChild(eqFBtn); cCard2.appendChild(eBtn); fGridC.appendChild(cCard2);
            });
            cookSec.appendChild(fGridC);
            body.appendChild(cookSec);
          }

          // Select Fishing Method
          var mRow = document.createElement('div'); mRow.className = 'grid-cards';
          (RS && RS.FISHING_METHODS ? RS.FISHING_METHODS : []).forEach(function (m) {
            var isCur = (state.fishingMethod || 'net') === m.id;
            var card = document.createElement('div'); card.className = 'card' + (isCur ? ' equipped' : '');
            card.innerHTML = '<strong>' + m.icon + ' ' + m.name + '</strong><span style="font-size:11px;color:#cbd5e1">Req Fishing Lv ' + m.reqLv + ' · ' + m.desc + '</span>';
            var btn = document.createElement('button'); btn.type = 'button';
            btn.disabled = fLv < m.reqLv;
            btn.textContent = isCur ? 'Active Method' : (fLv < m.reqLv ? 'Locked (Lv ' + m.reqLv + ')' : 'Select Method');
            btn.onclick = function () { state.fishingMethod = m.id; saveGame(); openModal('skills', 'fish'); showToast('Equipped ' + m.name); };
            card.appendChild(btn); mRow.appendChild(card);
          });
          body.appendChild(mRow);

          // Method Fish Species Encyclopedia (all 126 species browsable by active method!)
          var methodList = (RS && RS.FISH_SPECIES) ? RS.FISH_SPECIES.filter(function (f) { return f.method === (state.fishingMethod || 'net'); }) : [];
          var spTitle = document.createElement('h4'); spTitle.style.margin = '12px 0 6px';
          spTitle.textContent = 'Regional Fish Species (' + methodList.length + ' in method / ' + (RS && RS.FISH_SPECIES ? RS.FISH_SPECIES.length : 126) + ' total across realms)';
          body.appendChild(spTitle);
          var spGrid = document.createElement('div'); spGrid.className = 'grid-cards';
          methodList.forEach(function (sp) {
            var c = document.createElement('div'); c.className = 'card';
            c.innerHTML = '<strong style="color:' + (RARITY_COLORS[sp.rarity] || '#fff') + '">' + sp.name + '</strong><span style="font-size:11px;color:#cbd5e1">Fish Lv ' + sp.reqLv + ' · Cook Lv ' + sp.cookLv + ' · +' + sp.heal + ' HP · ' + sp.gold + 'g</span>';
            spGrid.appendChild(c);
          });
          body.appendChild(spGrid);
          return;
        }

        if (sTab === 'farm') {
          var fmLv = (skObj.farming && skObj.farming.level) || 1;
          var hbLv = (skObj.herblore && skObj.herblore.level) || 1;
          var fStrip = document.createElement('div'); fStrip.className = 'buff-strip';
          ['🌾 Farming Lv ' + fmLv, '⚗️ Herblore Lv ' + hbLv].forEach(function (t) {
            var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.textContent = t; fStrip.appendChild(sp);
          });
          (RS.SEEDS || []).forEach(function (sd) {
            var cnt = state.seeds[sd.id] || 0;
            if (cnt > 0) {
              var sp2 = document.createElement('span'); sp2.className = 'buff-chip'; sp2.style.color = sd.tint;
              sp2.textContent = '🌱 ' + sd.name + ': ' + cnt; fStrip.appendChild(sp2);
            }
          });
          (RS.HERBS || []).forEach(function (hb) {
            var hc = state.herbs[hb.id] || 0;
            if (hc > 0) {
              var sp3 = document.createElement('span'); sp3.className = 'buff-chip'; sp3.style.color = hb.color;
              sp3.textContent = '🌿 ' + hb.name + ': ' + hc; fStrip.appendChild(sp3);
            }
          });
          body.appendChild(fStrip);

          // 8 Soil Plots Manager
          var pTitle = document.createElement('h4'); pTitle.style.margin = '6px 0'; pTitle.textContent = 'Settlement Herb Soil Plots (8 Patches)';
          body.appendChild(pTitle);
          var pGrid = document.createElement('div'); pGrid.className = 'grid-cards';
          var nowMs = Date.now();
          for (var i = 0; i < 8; i++) {
            (function (idx) {
              var sl = state.farmSlots[idx] || {};
              var c = document.createElement('div'); c.className = 'card';
              if (!sl.seedId) {
                c.innerHTML = '<strong>Patch #' + (idx + 1) + ' (Empty Loam)</strong><span style="font-size:11px;color:#94a3b8">Select a seed to plant</span>';
                var availSeeds = (RS.SEEDS || []).filter(function (s) { return (state.seeds[s.id] || 0) > 0 && fmLv >= s.reqLv; });
                if (!availSeeds.length) {
                  var ns = document.createElement('span'); ns.style.fontSize = '11px'; ns.style.color = '#fbbf24';
                  ns.textContent = 'Win Seeds from Monsters, Quests, or Herbalist Stalls!';
                  c.appendChild(ns);
                } else {
                  availSeeds.slice(0, 3).forEach(function (sd) {
                    var pb = document.createElement('button'); pb.type = 'button';
                    pb.textContent = 'Plant ' + sd.name + ' (' + formatDurationSec(sd.growSec) + ' · ' + (state.seeds[sd.id] || 0) + ')';
                    pb.onclick = function () {
                      state.seeds[sd.id] -= 1;
                      state.farmSlots[idx] = { seedId: sd.id, plantedAt: Date.now() };
                      if (RS && RS.grantSkillXp) RS.grantSkillXp(state.skills, 'farming', sd.xpPlant || 18);
                      saveGame(); openModal('skills', 'farm'); updateHUD();
                    };
                    c.appendChild(pb);
                  });
                }
              } else {
                var sdMeta = (RS.SEEDS || []).find(function (s) { return s.id === sl.seedId; }) || { name: 'Herb', growSec: 180, minYield: 3, maxYield: 5, herbId: 'herb_meadowleaf' };
                var elap = (nowMs - (sl.plantedAt || nowMs)) / 1000;
                var ready = elap >= sdMeta.growSec;
                c.classList.toggle('equipped', ready);
                c.innerHTML = '<strong>Patch #' + (idx + 1) + ': ' + sdMeta.name + '</strong><span style="font-size:11px;color:' + (ready ? '#4ade80' : '#fde047') + '">' + (ready ? '✨ Mature & Ready to Harvest!' : ('Growing: ' + formatDurationSec(Math.ceil(sdMeta.growSec - elap)) + ' left')) + '</span>';
                var hbBtn = document.createElement('button'); hbBtn.type = 'button'; hbBtn.disabled = !ready;
                hbBtn.textContent = ready ? 'Harvest Fresh Herbs' : 'Growing...';
                hbBtn.onclick = function () {
                  var qty = sdMeta.minYield + Math.floor(Math.random() * (sdMeta.maxYield - sdMeta.minYield + 1));
                  state.herbs[sdMeta.herbId] = (state.herbs[sdMeta.herbId] || 0) + qty;
                  state.farmSlots[idx] = {};
                  if (RS.grantSkillXp(state.skills, 'farming', sdMeta.xpHarvest || 48)) showToast('Farming Level Up -> Lv ' + state.skills.farming.level + '!');
                  advanceQuest('farm', 1, state.realm);
                  showToast('Harvested +' + qty + ' herbs!');
                  saveGame(); openModal('skills', 'farm'); updateHUD();
                };
                c.appendChild(hbBtn);
              }
              pGrid.appendChild(c);
            })(i);
          }
          body.appendChild(pGrid);

          // Herblore Brewing Station
          var bTitle = document.createElement('h4'); bTitle.style.margin = '12px 0 6px'; bTitle.textContent = 'Herblore Potion Brewing';
          body.appendChild(bTitle);
          var bGrid = document.createElement('div'); bGrid.className = 'grid-cards';
          (RS.BREW_RECIPES || []).forEach(function (br) {
            var canB = hbLv >= br.reqLv && Object.keys(br.mats).every(function (hk) { return (state.herbs[hk] || 0) >= br.mats[hk]; });
            var c = document.createElement('div'); c.className = 'card';
            var matTxt = Object.keys(br.mats).map(function (hk) {
              var ho = (RS.HERBS || []).find(function (h) { return h.id === hk; });
              return br.mats[hk] + 'x ' + (ho ? ho.name : hk);
            }).join(' + ');
            c.innerHTML = '<strong>' + br.icon + ' ' + br.name + '</strong><span style="font-size:11px;color:#cbd5e1">Herb Lv ' + br.reqLv + ' · ' + br.desc + '</span><span style="font-size:11px;color:#7ef7a5">Needs: ' + matTxt + '</span>';
            var bb = document.createElement('button'); bb.type = 'button'; bb.disabled = !canB;
            bb.textContent = hbLv < br.reqLv ? ('Need Herb Lv ' + br.reqLv) : (canB ? 'Brew Tonic' : 'Need Herbs');
            bb.onclick = function () {
              if (!canB) return;
              Object.keys(br.mats).forEach(function (hk) { state.herbs[hk] -= br.mats[hk]; });
              if (br.effect === 'potions') state.potions += (br.count || 2);
              else if (br.effect === 'prayer') state.prayer = Math.min(state.maxPrayer, state.prayer + (br.val || 60));
              else if (br.effect === 'mana') { state.mp = state.maxMp; state.activeBuffs.manaBuff = 60; }
              else if (br.effect === 'astralBuff') { state.hp = state.maxHp; state.mp = state.maxMp; state.prayer = state.maxPrayer; state.activeBuffs.astralBuff = br.val || 90; }
              else state.activeBuffs[br.effect] = br.val || 60;
              if (RS.grantSkillXp(state.skills, 'herblore', br.xp || 30)) showToast('Herblore Level Up -> Lv ' + state.skills.herblore.level + '!');
              recomputeBuffs(); saveGame(); playTone(640, 0.16, 'sine', 0.08);
              showToast('Brewed ' + br.name + '!');
              openModal('skills', 'farm'); updateHUD();
            };
            c.appendChild(bb); bGrid.appendChild(c);
          });
          body.appendChild(bGrid);
          return;
        }

        if (sTab === 'logs') {
          var fmLv2 = (skObj.firemaking && skObj.firemaking.level) || 1;
          var wcLv2 = (skObj.woodcutting && skObj.woodcutting.level) || 1;
          var lStrip = document.createElement('div'); lStrip.className = 'buff-strip';
          ['🪓 Woodcutting Lv ' + wcLv2, '🔥 Firemaking Lv ' + fmLv2, '🪵 Total Wood: ' + state.wood].forEach(function (t) {
            var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.textContent = t; lStrip.appendChild(sp);
          });
          (RS.LOG_TYPES || []).forEach(function (lt) {
            var sp = document.createElement('span'); sp.className = 'buff-chip'; sp.style.color = lt.color;
            sp.textContent = lt.name + ': ' + (state.logsByTier[lt.id] || 0);
            lStrip.appendChild(sp);
          });
          body.appendChild(lStrip);

          var lGrid = document.createElement('div'); lGrid.className = 'grid-cards';
          // Action 1: Light Wild Campfire anywhere
          var cfCard = document.createElement('div'); cfCard.className = 'card equipped';
          cfCard.innerHTML = '<strong>🔥 Kindle Wild Cooking Campfire</strong><span style="font-size:11px;color:#cbd5e1">Burns 1 log to light a crackling 3D fire anywhere so you can cook caught fish & earn Firemaking XP.</span>';
          var cfBtn = document.createElement('button'); cfBtn.type = 'button'; cfBtn.textContent = 'Light Campfire Here';
          cfBtn.onclick = function () { if (lightWildCampfire()) closeModal(); };
          cfCard.appendChild(cfBtn); lGrid.appendChild(cfCard);

          // Action 2: Carve Tool/Weapon Hafts -> Tempered Shard
          var hCard = document.createElement('div'); hCard.className = 'card';
          hCard.innerHTML = '<strong>🪛 Carve Reinforced Haft</strong><span style="font-size:11px;color:#cbd5e1">Spend 3 Wood + 40g to craft +1 Tempered Shard for equipment upgrading.</span>';
          var hBtn = document.createElement('button'); hBtn.type = 'button';
          hBtn.disabled = state.wood < 3 || state.gold < 40;
          hBtn.textContent = 'Craft +1 Tempered Shard';
          hBtn.onclick = function () {
            if (state.wood < 3 || state.gold < 40) return;
            state.wood -= 3; state.gold -= 40;
            state.upgradeMats.mat_shard = (state.upgradeMats.mat_shard || 0) + 1;
            RS.grantSkillXp(state.skills, 'woodcutting', 24);
            saveGame(); openModal('skills', 'logs'); updateHUD(); showToast('Carved +1 Tempered Shard!');
          };
          hCard.appendChild(hBtn); lGrid.appendChild(hCard);

          // Action 3: Sell Logs cleanly for Gold
          var sCard = document.createElement('div'); sCard.className = 'card';
          var totGold = 0;
          (RS.LOG_TYPES || []).forEach(function (lt) { totGold += (state.logsByTier[lt.id] || 0) * lt.gold; });
          totGold = Math.max(totGold, state.wood * 8);
          sCard.innerHTML = '<strong>🪙 Lumber Trade Bundle</strong><span style="font-size:11px;color:#cbd5e1">Ship all carried logs cleanly to Timber Merchants for Gold (' + state.wood + ' logs → +' + totGold + 'g).</span>';
          var sBtn = document.createElement('button'); sBtn.type = 'button'; sBtn.disabled = state.wood <= 0;
          sBtn.textContent = 'Sell All Logs (+' + totGold + 'g)';
          sBtn.onclick = function () {
            if (state.wood <= 0) return;
            state.gold += totGold; state.wood = 0;
            state.logsByTier = { log_oak: 0, log_birch: 0, log_ironwood: 0, log_ash: 0, log_astral: 0 };
            saveGame(); openModal('skills', 'logs'); updateHUD(); showToast('Sold logs for +' + totGold + 'g!');
          };
          sCard.appendChild(sBtn); lGrid.appendChild(sCard);
          body.appendChild(lGrid);
          return;
        }

        // Overview tab: all 10 skills including Prayer (starts Lv 0)
        var oGrid = document.createElement('div'); oGrid.className = 'grid-cards';
        [
          ['prayer', '🙏 Prayer (Bury Souls & Quests)'],
          ['mining', '⛏️ Mining'], ['woodcutting', '🪓 Woodcutting'], ['smithing', '🔨 Smithing'],
          ['fishing', '🎣 Fishing'], ['cooking', '🍳 Cooking'], ['farming', '🌾 Farming'],
          ['herblore', '⚗️ Herblore'], ['firemaking', '🔥 Firemaking'], ['summoning', '💀 Arise / Summoning']
        ].forEach(function (pair) {
          var s = skObj[pair[0]] || { level: pair[0] === 'prayer' ? 0 : 1, xp: 0 };
          var nxt = RS ? RS.skillXpToNext(s.level) : 70;
          var c = document.createElement('div'); c.className = 'card' + (pair[0] === 'prayer' ? ' equipped' : '');
          c.innerHTML = '<strong>' + pair[1] + ' · Lv ' + s.level + '</strong><span style="font-size:11px;color:#cbd5e1">XP: ' + s.xp + ' / ' + nxt + '</span>';
          oGrid.appendChild(c);
        });
        body.appendChild(oGrid);
        return;
      }

      if (kind === 'wiki') {
        var entries = (RS && RS.WIKI_ENTRIES) ? RS.WIKI_ENTRIES : [];
        title.textContent = 'Explorer Wiki & Codex (' + entries.length + ' Guides)';

        var wSearch = document.createElement('input'); wSearch.className = 'search-input';
        wSearch.placeholder = 'Search Wiki (dragons, forge, prayer, bury, fishing, equip, 1201)...';
        wSearch.value = wikiFilter.search || '';
        wSearch.oninput = function () { wikiFilter.search = wSearch.value; renderWikiList(); };
        body.appendChild(wSearch);

        var wCtrl = document.createElement('div'); wCtrl.className = 'pill-bar';
        var cats = ['all'];
        entries.forEach(function (e) { if (cats.indexOf(e.cat) === -1) cats.push(e.cat); });

        var catSel = document.createElement('select'); catSel.className = 'filter-select';
        cats.forEach(function (c) {
          var o = document.createElement('option'); o.value = c;
          o.textContent = c === 'all' ? 'All Categories' : c;
          catSel.appendChild(o);
        });
        catSel.value = wikiFilter.cat || 'all';
        catSel.onchange = function () { wikiFilter.cat = catSel.value; renderWikiList(); };
        wCtrl.appendChild(catSel);

        var tierSel = document.createElement('select'); tierSel.className = 'filter-select';
        [['all','All Tiers'], ['Early','Early Game'], ['Mid','Mid Game'], ['Late','Late Game'], ['Boss','Boss / Dragon']].forEach(function (p) {
          var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; tierSel.appendChild(o);
        });
        tierSel.value = wikiFilter.tier || 'all';
        tierSel.onchange = function () { wikiFilter.tier = tierSel.value; renderWikiList(); };
        wCtrl.appendChild(tierSel);

        var sortSel = document.createElement('select'); sortSel.className = 'filter-select';
        [
          ['recommended', 'Sort: Recommended'],
          ['az', 'Sort: Title A → Z'],
          ['za', 'Sort: Title Z → A'],
          ['lv_asc', 'Sort: Level Low → High'],
          ['lv_desc', 'Sort: Level High → Low'],
          ['cat', 'Sort: Category']
        ].forEach(function (p) {
          var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; sortSel.appendChild(o);
        });
        sortSel.value = wikiFilter.sort || 'recommended';
        sortSel.onchange = function () { wikiFilter.sort = sortSel.value; renderWikiList(); };
        wCtrl.appendChild(sortSel);
        body.appendChild(wCtrl);

        var wWrap = document.createElement('div'); wWrap.id = 'wiki-list-wrap';
        body.appendChild(wWrap);
        renderWikiList();
        return;
      }

      if (kind === 'talents') {
        var tree = getSkillTreeNodes();
        var ownedCount = Object.keys(state.talents || {}).filter(function (k) { return !!state.talents[k]; }).length;
        title.textContent = 'Skill Constellation (' + tree.length + ' Nodes · ' + ownedCount + ' Owned · ' + state.tp + ' TP)';

        var topRow = document.createElement('div'); topRow.className = 'pill-bar';
        var resetBtn = document.createElement('button'); resetBtn.type = 'button'; resetBtn.className = 'pill-btn danger';
        resetBtn.textContent = Date.now() < talentResetConfirmUntil ? 'Confirm Reset All TP?' : '♻️ Reset Tree';
        resetBtn.onclick = function () {
          if (Date.now() < talentResetConfirmUntil) {
            var refund = 0;
            for (var i = 0; i < tree.length; i++) { if (state.talents[tree[i].id]) refund += tree[i].cost; }
            state.talents = {}; state.tp += refund; talentResetConfirmUntil = 0;
            recomputeBuffs(); saveGame(); showToast('Refunded ' + refund + ' TP!'); openModal('talents'); updateHUD();
          } else {
            talentResetConfirmUntil = Date.now() + 4000;
            resetBtn.classList.add('confirm');
            resetBtn.textContent = 'Confirm Reset All TP?';
          }
        };
        topRow.appendChild(resetBtn);

        var ariseQuick = document.createElement('button'); ariseQuick.type = 'button'; ariseQuick.className = 'pill-btn';
        ariseQuick.textContent = '💀 Arise Summons (' + shadowAllies.length + '/' + getAriseMaxSlots() + ')';
        ariseQuick.onclick = function () { openModal('skills', 'arise'); };
        topRow.appendChild(ariseQuick);

        var fSel = document.createElement('select'); fSel.className = 'filter-select';
        [['all','Show: All 1,201'], ['unlockable','Highlight: Unlockable'], ['owned','Highlight: Owned'], ['notable','Highlight: Notables & Keystones']].forEach(function (p) {
          var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; fSel.appendChild(o);
        });
        fSel.value = talentUiState.filter || 'all';
        fSel.onchange = function () { talentUiState.filter = fSel.value; renderTalentList(); };
        topRow.appendChild(fSel);
        body.appendChild(topRow);

        // Search across all 1,201 talent options
        var tSearch = document.createElement('input'); tSearch.className = 'search-input';
        tSearch.placeholder = 'Search 1,201 talents (lifesteal, loot, arise, dragon, prayer, fishing, crit)...';
        tSearch.value = talentUiState.search || '';
        tSearch.oninput = function () { talentUiState.search = tSearch.value; renderTalentList(); };
        body.appendChild(tSearch);

        // 8 Constellation Quick-Jump Domain Pills
        var domBar = document.createElement('div'); domBar.className = 'pill-bar';
        var allDomBtn = document.createElement('button'); allDomBtn.type = 'button';
        allDomBtn.className = 'pill-btn' + (talentUiState.domain === 'All' ? ' active' : '');
        allDomBtn.textContent = '🌟 Center (' + tree.length + ')';
        allDomBtn.onclick = function () {
          talentUiState.domain = 'All'; talentUiState.panX = 0; talentUiState.panY = 0; talentUiState.zoom = 0.72;
          openModal('talents');
        };
        domBar.appendChild(allDomBtn);
        (RS && RS.SKILL_DOMAINS ? RS.SKILL_DOMAINS : []).forEach(function (dom) {
          var db = document.createElement('button'); db.type = 'button';
          db.className = 'pill-btn' + (talentUiState.domain === dom.id ? ' active' : '');
          db.textContent = dom.icon + ' ' + dom.id;
          db.onclick = function () {
            talentUiState.domain = dom.id;
            var rad = (dom.angleDeg * Math.PI) / 180;
            talentUiState.panX = -Math.cos(rad) * 320;
            talentUiState.panY = -Math.sin(rad) * 320;
            talentUiState.zoom = 0.75;
            openModal('talents');
          };
          domBar.appendChild(db);
        });
        body.appendChild(domBar);

        var activeStrip = document.createElement('div'); activeStrip.className = 'buff-strip';
        activeStrip.id = 'active-buff-strip';
        body.appendChild(activeStrip);

        var inspBox = document.createElement('div'); inspBox.id = 'st-inspector'; inspBox.className = 'wiki-section';
        body.appendChild(inspBox);

        var treeWrap = document.createElement('div'); treeWrap.id = 'talent-list-wrap';
        body.appendChild(treeWrap);

        var searchHits = document.createElement('div'); searchHits.id = 'st-search-hits';
        body.appendChild(searchHits);

        renderTalentList();
        return;
      }

      if (kind === 'bestiary') {
        var dragonCnt = BESTIARY.filter(function (b) { return b.isDragon || b.archetype === 'wyvern'; }).length;
        title.textContent = 'Bestiary (' + BESTIARY.length + ' Creatures · ' + dragonCnt + ' Dragons)';

        var bSearch = document.createElement('input'); bSearch.className = 'search-input';
        bSearch.style.margin = '0 0 6px'; bSearch.placeholder = 'Search dragon, creature, weakness (Fire, Frost), biome, or drop…';
        bSearch.value = bestiaryFilter.search || '';
        bSearch.oninput = function () { bestiaryFilter.search = bSearch.value; renderBestiaryGrid(); };
        body.appendChild(bSearch);

        var filterRow = document.createElement('div'); filterRow.className = 'pill-bar';

        // Family filter (Dragons, Beasts, Undead, Elementals, Humanoids, Bosses)
        var famSel = document.createElement('select'); famSel.className = 'filter-select';
        [['all','All Families'], ['Dragon','🐉 Dragons'], ['Beast','🐺 Beasts'], ['Undead','💀 Undead'], ['Elemental','🪨 Elementals'], ['Humanoid','⚔️ Humanoids'], ['Boss','👑 Apex Bosses']].forEach(function (p) {
          var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; famSel.appendChild(o);
        });
        famSel.value = bestiaryFilter.family || 'all';
        famSel.onchange = function () { bestiaryFilter.family = famSel.value; renderBestiaryGrid(); };
        filterRow.appendChild(famSel);

        // Realm filter
        var rSel = document.createElement('select'); rSel.className = 'filter-select';
        var optAll = document.createElement('option'); optAll.value = 'all'; optAll.textContent = 'All 10 Realms'; rSel.appendChild(optAll);
        REALMS.forEach(function (rm) {
          var o = document.createElement('option'); o.value = String(rm.id); o.textContent = (rm.id + 1) + '. ' + rm.name; rSel.appendChild(o);
        });
        rSel.value = bestiaryFilter.realm || 'all';
        rSel.onchange = function () { bestiaryFilter.realm = rSel.value; renderBestiaryGrid(); };
        filterRow.appendChild(rSel);

        // Status filter
        var stSel = document.createElement('select'); stSel.className = 'filter-select';
        [['all','Any Status'], ['slain','Slain Only'], ['undiscovered','Undiscovered'], ['owned','Soul Owned']].forEach(function (p) {
          var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; stSel.appendChild(o);
        });
        stSel.value = bestiaryFilter.status || 'all';
        stSel.onchange = function () { bestiaryFilter.status = stSel.value; renderBestiaryGrid(); };
        filterRow.appendChild(stSel);

        // Sort selector
        var sortBSel = document.createElement('select'); sortBSel.className = 'filter-select';
        [
          ['default', 'Sort: Default'],
          ['lv_desc', 'Sort: Level High → Low'],
          ['lv_asc', 'Sort: Level Low → High'],
          ['hp_desc', 'Sort: HP High → Low'],
          ['atk_desc', 'Sort: ATK High → Low'],
          ['az', 'Sort: Name A → Z'],
          ['kills_desc', 'Sort: Most Slain'],
          ['cap_desc', 'Sort: Soul Capture %']
        ].forEach(function (p) {
          var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; sortBSel.appendChild(o);
        });
        sortBSel.value = bestiaryFilter.sort || 'default';
        sortBSel.onchange = function () { bestiaryFilter.sort = sortBSel.value; renderBestiaryGrid(); };
        filterRow.appendChild(sortBSel);

        var bToggle = document.createElement('button'); bToggle.type = 'button';
        bToggle.className = 'pill-btn' + (bestiaryFilter.bossOnly ? ' active' : '');
        bToggle.textContent = '👑 Bosses Only';
        bToggle.onclick = function () { bestiaryFilter.bossOnly = !bestiaryFilter.bossOnly; bToggle.classList.toggle('active', bestiaryFilter.bossOnly); renderBestiaryGrid(); };
        filterRow.appendChild(bToggle);
        body.appendChild(filterRow);

        var bGridWrap = document.createElement('div'); bGridWrap.id = 'bestiary-grid-wrap';
        body.appendChild(bGridWrap);
        renderBestiaryGrid();
        return;
      }

      if (kind === 'map') {
        title.textContent = 'Cartographer Map — ' + REALMS[state.realm].name;
        if (mapUiState.realm !== state.realm || mapUiState.cx === null) {
          mapUiState.realm = state.realm;
          mapUiState.cx = playerPos.x * 0.35;
          mapUiState.cz = playerPos.z * 0.35;
          mapUiState.halfSpan = 520;
        }

        var mapFrame = document.createElement('div'); mapFrame.id = 'world-map-wrap';
        var canvasMap = document.createElement('canvas');
        canvasMap.id = 'world-map-canvas';
        canvasMap.width = 640;
        canvasMap.height = 640;
        mapFrame.appendChild(canvasMap);

        var lastMapMeta = null;
        function redrawMap() {
          if (window.WorldEngine && window.WorldEngine.renderWorldMapCanvas) {
            var actClueStep = getActiveClueStep();
            mapUiState.clueDig = (actClueStep && actClueStep.key === 'dig' && state.activeClue)
              ? { realm: actClueStep.realm, x: actClueStep.x, z: actClueStep.z, label: (state.activeClue.short || 'Clue') + ' Clue X' }
              : null;
            mapUiState.ores = (activeStreamedWorld && activeStreamedWorld.activeChunkOres)
              ? activeStreamedWorld.activeChunkOres
              : [];
            mapUiState.fishingSpots = (activeStreamedWorld && activeStreamedWorld.activeFishingSpots)
              ? activeStreamedWorld.activeFishingSpots
              : [];
            lastMapMeta = window.WorldEngine.renderWorldMapCanvas(canvasMap, state.realm, playerPos.x, playerPos.z, camYaw, mapUiState);
            if (lastMapMeta) {
              mapUiState.cx = lastMapMeta.cx;
              mapUiState.cz = lastMapMeta.cz;
              mapUiState.halfSpan = lastMapMeta.halfSpan;
            }
          }
        }

        var mCtrl = document.createElement('div'); mCtrl.className = 'map-controls';
        [
          ['+', function () { mapUiState.halfSpan = clamp(mapUiState.halfSpan * 0.72, 180, 1440); redrawMap(); }],
          ['−', function () { mapUiState.halfSpan = clamp(mapUiState.halfSpan * 1.38, 180, 1440); redrawMap(); }],
          ['Me', function () { mapUiState.cx = playerPos.x; mapUiState.cz = playerPos.z; mapUiState.halfSpan = 360; redrawMap(); }],
          ['Full', function () { mapUiState.cx = 0; mapUiState.cz = 0; mapUiState.halfSpan = 1440; redrawMap(); }]
        ].forEach(function (pair) {
          var b = document.createElement('button'); b.type = 'button'; b.textContent = pair[0];
          b.onclick = function (e) { e.stopPropagation(); pair[1](); };
          mCtrl.appendChild(b);
        });
        mapFrame.appendChild(mCtrl);
        body.appendChild(mapFrame);

        var pois = (window.WorldEngine && window.WorldEngine.getPoiSpecs) ? window.WorldEngine.getPoiSpecs(state.realm) : [];
        function teleportToPoi(poi) {
          state.discoveredWaystones[poi.id] = true;
          playerPos.x = poi.x; playerPos.z = poi.z + (poi.kind === 'castle_city' ? 24 : 10);
          playerPos.y = getTerrainHeight(playerPos.x, playerPos.z) + 1.75;
          camPitch = -0.06; camYaw = 0;
          if (activeStreamedWorld) activeStreamedWorld.updateStreaming(playerPos.x, playerPos.z, 0.016, animTime);
          closeModal(); saveGame(); updateHUD();
          showToast('Fast Traveled to ' + poi.name + '!', 2000);
        }

        // Interactive Drag-to-Pan + Tap any Village/Castle directly on the Map to Fast Travel!
        var mDrag = false, mMoved = 0, mLastX = 0, mLastY = 0;
        canvasMap.addEventListener('pointerdown', function (e) {
          mDrag = true; mMoved = 0; mLastX = e.clientX; mLastY = e.clientY;
          if (canvasMap.setPointerCapture) { try { canvasMap.setPointerCapture(e.pointerId); } catch (_) {} }
        });
        canvasMap.addEventListener('pointermove', function (e) {
          if (!mDrag) return;
          var rect = canvasMap.getBoundingClientRect();
          var dx = e.clientX - mLastX, dy = e.clientY - mLastY;
          mLastX = e.clientX; mLastY = e.clientY;
          mMoved += Math.hypot(dx, dy);
          var metersPerPx = (mapUiState.halfSpan * 2) / Math.max(120, rect.width);
          mapUiState.cx -= dx * metersPerPx;
          mapUiState.cz -= dy * metersPerPx;
          redrawMap();
        });
        canvasMap.addEventListener('pointerup', function (e) {
          if (!mDrag) return;
          mDrag = false;
          if (mMoved < 8 && lastMapMeta) {
            var rect = canvasMap.getBoundingClientRect();
            var fx = (e.clientX - rect.left) / rect.width;
            var fz = (e.clientY - rect.top) / rect.height;
            var wx = (lastMapMeta.cx - lastMapMeta.halfSpan) + fx * (lastMapMeta.halfSpan * 2);
            var wz = (lastMapMeta.cz - lastMapMeta.halfSpan) + fz * (lastMapMeta.halfSpan * 2);
            var hitRadius = Math.max(28, lastMapMeta.halfSpan * 0.09);
            for (var pi = 0; pi < pois.length; pi++) {
              if (Math.hypot(pois[pi].x - wx, pois[pi].z - wz) <= hitRadius) {
                teleportToPoi(pois[pi]);
                return;
              }
            }
          }
        });
        canvasMap.addEventListener('wheel', function (e) {
          e.preventDefault();
          mapUiState.halfSpan = clamp(mapUiState.halfSpan * (e.deltaY < 0 ? 0.84 : 1.18), 180, 1440);
          redrawMap();
        }, { passive: false });

        var legend = document.createElement('div'); legend.className = 'map-legend-bar';
        ['🏰 Castle City', '🏠 Village / Waystone', '🌉 Bridge', '🎣 Fishing Spot', '⛏️ Ore Vein', '👑 Named Boss', '🗺️ Clue X', '🌀 Raid Gate', '🟢 You'].forEach(function (lbl) {
          var sp = document.createElement('span'); sp.className = 'map-legend-pill'; sp.textContent = lbl; legend.appendChild(sp);
        });
        body.appendChild(legend);
        redrawMap();

        var wGrid = document.createElement('div'); wGrid.className = 'grid-cards';
        pois.forEach(function (poi) {
          var card = document.createElement('div'); card.className = 'card';
          var nm = document.createElement('strong'); nm.textContent = (poi.kind === 'castle_city' ? '🏰 ' : '🏠 ') + poi.name;
          var d = Math.round(Math.hypot(poi.x - playerPos.x, poi.z - playerPos.z));
          var sub = document.createElement('span'); sub.style.fontSize = '11px'; sub.style.color = '#cbd5e1';
          sub.textContent = (poi.kind === 'castle_city' ? 'Walled Castle City · ' : 'Safe Settlement · ') + d + 'm away';
          var tp = document.createElement('button'); tp.type = 'button';
          tp.textContent = 'Fast Travel';
          tp.onclick = function () { teleportToPoi(poi); };
          card.appendChild(nm); card.appendChild(sub); card.appendChild(tp); wGrid.appendChild(card);
        });
        body.appendChild(wGrid);

        // Live Named World Bosses section for this map
        var realmNamed = monsters.filter(function (m) { return m && m.def && m.def.namedBoss; });
        if (realmNamed.length) {
          var nbHdr = document.createElement('div');
          nbHdr.style.cssText = 'font-weight:700;font-size:13px;color:#fbbf24;margin:12px 0 6px;';
          nbHdr.textContent = '👑 Named World Bosses on This Map (' + realmNamed.length + ')';
          body.appendChild(nbHdr);
          var nbGrid = document.createElement('div'); nbGrid.className = 'grid-cards';
          realmNamed.forEach(function (bm) {
            var card = document.createElement('div'); card.className = 'card';
            card.style.borderColor = bm.dead ? 'rgba(148,163,184,0.3)' : 'rgba(245,158,11,0.55)';
            var nm = document.createElement('strong');
            nm.style.color = bm.dead ? '#94a3b8' : '#fde68a';
            nm.textContent = '👑 ' + bm.def.name + ' (Lv ' + bm.def.level + ')';
            var ttl = document.createElement('div');
            ttl.style.cssText = 'font-size:11px;color:#fca5a5;';
            ttl.textContent = (bm.def.title || 'Named World Boss') + ' · HP ' + bm.maxHp + ' · ATK ' + bm.def.atk;
            var distM = Math.round(Math.hypot(bm.homeX - playerPos.x, bm.homeZ - playerPos.z));
            var kills = (state.namedBossKills && state.namedBossKills[bm.def.id]) || 0;
            var st = document.createElement('div');
            st.style.cssText = 'font-size:11px;color:' + (bm.dead ? '#94a3b8' : '#4ade80') + ';';
            st.textContent = (bm.dead ? ('⏳ Respawning in ' + Math.ceil(bm.respawnTimer) + 's') : ('⚔️ Alive · ' + distM + 'm away')) + ' · Slain: ' + kills;
            var focusBtn = document.createElement('button'); focusBtn.type = 'button';
            focusBtn.textContent = 'Center on Map';
            focusBtn.onclick = function () {
              mapUiState.cx = bm.homeX; mapUiState.cz = bm.homeZ;
              mapUiState.halfSpan = Math.min(mapUiState.halfSpan, 420);
              redrawMap();
            };
            card.appendChild(nm); card.appendChild(ttl); card.appendChild(st); card.appendChild(focusBtn);
            nbGrid.appendChild(card);
          });
          body.appendChild(nbGrid);
        }
        return;
      }

      if (kind === 'settings') {
        title.textContent = '⚙️ Settings';

        function makeSectionHeader(txt) {
          var h = document.createElement('div');
          h.style.cssText = 'font-weight:800;font-size:12.5px;color:#fde68a;margin:10px 0 6px;letter-spacing:0.02em;';
          h.textContent = txt;
          return h;
        }

        // 1. Co-op Multiplayer (Co-op Button + Host / Join Room controls)
        body.appendChild(makeSectionHeader('🤝 Co-op Multiplayer'));
        var coopCard = document.createElement('div');
        coopCard.className = 'card' + (window.CoopNet && window.CoopNet.isConnected() ? ' equipped' : '');
        coopCard.style.marginBottom = '8px';
        var coopCount = (window.CoopNet && window.CoopNet.getPeerCount) ? window.CoopNet.getPeerCount() : 1;
        var coopStatusTxt = (window.CoopNet && window.CoopNet.getStatusText) ? window.CoopNet.getStatusText() : 'Offline (solo mode)';
        var coopBtn = document.createElement('button');
        coopBtn.type = 'button';
        coopBtn.id = 'btn-coop';
        coopBtn.style.cssText = 'width:100%;padding:8px 10px;font-weight:800;';
        coopBtn.textContent = (settingsCoopOpen ? '▼ ' : '▶ ') + 'Co-op (' + coopCount + ') — ' + coopStatusTxt;
        var coopHostWrap = document.createElement('div');
        coopHostWrap.style.cssText = 'margin-top:8px;display:' + (settingsCoopOpen ? 'block' : 'none') + ';';
        if (settingsCoopOpen && window.CoopNet && window.CoopNet.mountControlsInto) {
          window.CoopNet.mountControlsInto(coopHostWrap);
        }
        coopBtn.onclick = function () {
          settingsCoopOpen = !settingsCoopOpen;
          coopHostWrap.style.display = settingsCoopOpen ? 'block' : 'none';
          coopBtn.textContent = (settingsCoopOpen ? '▼ ' : '▶ ') + 'Co-op (' + ((window.CoopNet && window.CoopNet.getPeerCount) ? window.CoopNet.getPeerCount() : 1) + ') — ' + ((window.CoopNet && window.CoopNet.getStatusText) ? window.CoopNet.getStatusText() : 'Offline');
          if (settingsCoopOpen && window.CoopNet && window.CoopNet.mountControlsInto) {
            window.CoopNet.mountControlsInto(coopHostWrap);
          }
        };
        coopCard.appendChild(coopBtn);
        coopCard.appendChild(coopHostWrap);
        body.appendChild(coopCard);

        // 2. Graphics Settings
        body.appendChild(makeSectionHeader('🎨 Graphics Settings'));
        var gGrid = document.createElement('div'); gGrid.className = 'grid-cards';
        [
          { id: 'ultra', name: '4K Ultra', desc: '4K PBR + 4K skies · 2048px soft shadows · 16× clarity' },
          { id: 'high',  name: '2K High',  desc: '1K PBR + 2K skies · 1024px shadows · Balanced speed' },
          { id: 'fast',  name: 'Fast Mode', desc: '1K PBR + 2K skies · Shadows off · Fastest mobile load & FPS' }
        ].forEach(function (opt) {
          var c = document.createElement('div');
          c.className = 'card' + (gfxQuality === opt.id ? ' equipped' : '');
          var st = document.createElement('strong'); st.textContent = (gfxQuality === opt.id ? '✅ ' : '') + opt.name;
          var ds = document.createElement('span'); ds.style.cssText = 'font-size:10.5px;color:#cbd5e1;'; ds.textContent = opt.desc;
          var bt = document.createElement('button'); bt.type = 'button';
          bt.textContent = gfxQuality === opt.id ? 'Active' : ('Use ' + opt.name);
          bt.disabled = gfxQuality === opt.id;
          bt.onclick = function () { applyGraphicsQuality(opt.id, false); openModal('settings'); };
          c.appendChild(st); c.appendChild(ds); c.appendChild(bt);
          gGrid.appendChild(c);
        });
        body.appendChild(gGrid);

        // 3. View Settings (Camera Mode, Mini-Map Orientation, Field of View)
        body.appendChild(makeSectionHeader('👁️ View Settings'));
        var vGrid = document.createElement('div'); vGrid.className = 'grid-cards';

        var camCard = document.createElement('div'); camCard.className = 'card';
        var camT = document.createElement('strong'); camT.textContent = 'Camera Perspective';
        var camD = document.createElement('span'); camD.style.cssText = 'font-size:10.5px;color:#cbd5e1;';
        camD.textContent = state.cameraMode === 'first' ? 'Currently: 1st-Person Classic (Sword & Shield view)' : 'Currently: 3rd-Person Shoulder Action-RPG';
        var camRow = document.createElement('div'); camRow.style.cssText = 'display:flex;gap:6px;margin-top:4px;';
        [['third', '3rd Person'], ['first', '1st Person']].forEach(function (pair) {
          var b = document.createElement('button'); b.type = 'button'; b.style.flex = '1';
          var isCur = (state.cameraMode || 'third') === pair[0];
          b.textContent = (isCur ? '✅ ' : '') + pair[1];
          b.disabled = isCur;
          b.onclick = function () {
            state.cameraMode = pair[0];
            saveGame();
            if (heroCtrl && heroCtrl.group) heroCtrl.group.visible = (state.cameraMode !== 'first');
            if (weaponRig) weaponRig.visible = (state.cameraMode === 'first');
            showToast('View: ' + pair[1], 1600);
            openModal('settings');
          };
          camRow.appendChild(b);
        });
        camCard.appendChild(camT); camCard.appendChild(camD); camCard.appendChild(camRow);
        vGrid.appendChild(camCard);

        var mmCard = document.createElement('div'); mmCard.className = 'card';
        var mmT = document.createElement('strong'); mmT.textContent = 'Mini-Map Mode';
        var mmD = document.createElement('span'); mmD.style.cssText = 'font-size:10.5px;color:#cbd5e1;';
        mmD.textContent = minimapRotate ? 'Currently: Rotates with your camera heading' : 'Currently: Fixed North-Up compass';
        var mmRow = document.createElement('div'); mmRow.style.cssText = 'display:flex;gap:6px;margin-top:4px;';
        [[false, 'North-Up'], [true, 'Rotate']].forEach(function (pair) {
          var b = document.createElement('button'); b.type = 'button'; b.style.flex = '1';
          var isCur = minimapRotate === pair[0];
          b.textContent = (isCur ? '✅ ' : '') + pair[1];
          b.disabled = isCur;
          b.onclick = function () {
            minimapRotate = pair[0];
            try { localStorage.setItem('cb_minimap_rot', minimapRotate ? '1' : '0'); } catch (_) {}
            lastMinimapDrawAt = 0;
            renderLiveMinimap();
            openModal('settings');
          };
          mmRow.appendChild(b);
        });
        mmCard.appendChild(mmT); mmCard.appendChild(mmD); mmCard.appendChild(mmRow);
        vGrid.appendChild(mmCard);

        var fovCard = document.createElement('div'); fovCard.className = 'card';
        var fovT = document.createElement('strong'); fovT.textContent = 'Field of View (' + cameraFov + '°)';
        var fovRow = document.createElement('div'); fovRow.style.cssText = 'display:flex;gap:6px;margin-top:4px;';
        [[60, '60° Tight'], [65, '65° Std'], [75, '75° Wide']].forEach(function (pair) {
          var b = document.createElement('button'); b.type = 'button'; b.style.flex = '1';
          var isCur = cameraFov === pair[0];
          b.textContent = (isCur ? '✅ ' : '') + pair[1];
          b.disabled = isCur;
          b.onclick = function () { applyCameraFov(pair[0]); openModal('settings'); };
          fovRow.appendChild(b);
        });
        fovCard.appendChild(fovT); fovCard.appendChild(fovRow);
        vGrid.appendChild(fovCard);
        body.appendChild(vGrid);

        // 4. Sound Effects & Ambience
        body.appendChild(makeSectionHeader('🔊 Sound Effects & Ambience'));
        var sCard = document.createElement('div');
        var isMutedNow = !!(window.SoundEngine && window.SoundEngine.isMuted && window.SoundEngine.isMuted());
        var curVol = (window.SoundEngine && window.SoundEngine.getVolume) ? window.SoundEngine.getVolume() : 0.85;
        sCard.className = 'card' + (!isMutedNow ? ' equipped' : '');
        var sTop = document.createElement('div'); sTop.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
        var sToggle = document.createElement('button'); sToggle.type = 'button'; sToggle.style.flex = '1';
        sToggle.textContent = isMutedNow ? '🔇 Sound Muted (Tap to Enable)' : '🔊 Sound & Biome Ambience ON';
        sToggle.onclick = function () {
          if (window.SoundEngine) {
            window.SoundEngine.toggleMute();
            syncAudioQualityButtons();
          }
          openModal('settings');
        };
        var sTest = document.createElement('button'); sTest.type = 'button';
        sTest.textContent = '⚔️ Test SFX';
        sTest.onclick = function () {
          if (window.SoundEngine) {
            window.SoundEngine.unlock();
            if (window.SoundEngine.isMuted()) window.SoundEngine.setMuted(false);
            window.SoundEngine.swordHit(true, true);
          }
          openModal('settings');
        };
        sTop.appendChild(sToggle); sTop.appendChild(sTest);
        var volRow = document.createElement('div'); volRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;';
        var bestVol = curVol <= 0.52 ? 0.35 : (curVol >= 0.86 ? 1.0 : 0.70);
        [[0.35, 'Low 35%'], [0.70, 'Med 70%'], [1.0, 'Full 100%']].forEach(function (pair) {
          var vb = document.createElement('button'); vb.type = 'button'; vb.style.flex = '1';
          var isCur = !isMutedNow && pair[0] === bestVol;
          vb.textContent = (isCur ? '✅ ' : '') + pair[1];
          vb.onclick = function () {
            if (window.SoundEngine) {
              window.SoundEngine.unlock();
              window.SoundEngine.setMuted(false);
              window.SoundEngine.setVolume(pair[0]);
              window.SoundEngine.uiClick();
            }
            openModal('settings');
          };
          volRow.appendChild(vb);
        });
        sCard.appendChild(sTop); sCard.appendChild(volRow);
        body.appendChild(sCard);
        return;
      }

      if (kind === 'realms') {
        title.textContent = 'Realm Portal (All 10 Realms Unlocked)';
        var rGrid = document.createElement('div'); rGrid.className = 'grid-cards';
        REALMS.forEach(function (rm) {
          var card = document.createElement('div'); card.className = 'card' + (rm.id === state.realm ? ' equipped' : '');
          var t = document.createElement('strong'); t.textContent = (rm.id + 1) + '. ' + rm.name;
          var sub = document.createElement('span'); sub.style.fontSize = '11px'; sub.style.color = '#cbd5e1'; sub.textContent = 'Rec. Lv ' + rm.minLv + ' · Unlocked';
          var go = document.createElement('button'); go.type = 'button';
          go.textContent = rm.id === state.realm ? 'Current Realm' : 'Travel';
          go.disabled = rm.id === state.realm;
          go.onclick = function () { closeModal(); loadRealm(rm.id, true); saveGame(); showToast('Entered ' + rm.name); };
          card.appendChild(t); card.appendChild(sub); card.appendChild(go); rGrid.appendChild(card);
        });
        body.appendChild(rGrid);
        return;
      }

      if (kind === 'buyer') {
        title.textContent = 'Timber Buyer & Forestry Station';
        var priceEach = Math.round(8 * (1 + (buffs.goldFind || 0) / 100));
        var info = document.createElement('p');
        info.textContent = 'You carry ' + state.wood + ' Logs. Selling rate: ' + priceEach + ' Gold per Wood. You can also kindle campfires or carve handles in Skills -> Logs!';
        var sellAll = document.createElement('button'); sellAll.type = 'button'; sellAll.className = 'pill-btn active';
        sellAll.textContent = 'Sell All Logs (+' + (state.wood * priceEach) + 'g)';
        sellAll.onclick = function () {
          if (state.wood <= 0) { showToast('No wood to sell!'); return; }
          var earned = state.wood * priceEach;
          state.gold += earned; state.wood = 0; state.logsByTier = { log_oak: 0, log_birch: 0, log_ironwood: 0, log_ash: 0, log_astral: 0 };
          playTone(740, 0.16, 'triangle', 0.08);
          showToast('Sold wood for +' + earned + 'g!');
          saveGame(); openModal('buyer'); updateHUD();
        };
        var openL = document.createElement('button'); openL.type = 'button'; openL.className = 'pill-btn';
        openL.style.marginLeft = '8px'; openL.textContent = 'Open Logs & Firemaking';
        openL.onclick = function () { openModal('skills', 'logs'); };
        body.appendChild(info); body.appendChild(sellAll); body.appendChild(openL);
      }
      } finally {
        body.scrollTop = keepScroll;
        requestAnimationFrame(function () { if (activeModal === kind) body.scrollTop = keepScroll; });
      }
    }

    function renderWikiList() {
      var wrap = document.getElementById('wiki-list-wrap');
      if (!wrap) return;
      wrap.textContent = '';
      var RS = window.RpgSystems;
      var entries = (RS && RS.WIKI_ENTRIES) ? RS.WIKI_ENTRIES.slice() : [];
      var q = (wikiFilter.search || '').trim().toLowerCase();

      var filtered = entries.filter(function (e) {
        if (wikiFilter.cat !== 'all' && e.cat !== wikiFilter.cat) return false;
        if (wikiFilter.tier !== 'all' && e.tier !== wikiFilter.tier) return false;
        if (q) {
          var hay = (e.title + ' ' + e.cat + ' ' + e.tier + ' ' + e.body + ' ' + (e.tags || []).join(' ')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var sortMode = wikiFilter.sort || 'recommended';
      if (sortMode === 'az') filtered.sort(function (a, b) { return a.title.localeCompare(b.title); });
      else if (sortMode === 'za') filtered.sort(function (a, b) { return b.title.localeCompare(a.title); });
      else if (sortMode === 'lv_asc') filtered.sort(function (a, b) { return (a.level || 0) - (b.level || 0); });
      else if (sortMode === 'lv_desc') filtered.sort(function (a, b) { return (b.level || 0) - (a.level || 0); });
      else if (sortMode === 'cat') filtered.sort(function (a, b) { return a.cat.localeCompare(b.cat) || a.title.localeCompare(b.title); });

      var countEl = document.createElement('div');
      countEl.style.cssText = 'font-size:11px;color:#94a3b8;margin-bottom:6px;';
      countEl.textContent = 'Showing ' + filtered.length + ' of ' + entries.length + ' codex guides';
      wrap.appendChild(countEl);

      if (!filtered.length) {
        var none = document.createElement('p'); none.style.color = '#94a3b8';
        none.textContent = 'No Wiki articles match your search/filters.';
        wrap.appendChild(none);
        return;
      }

      filtered.forEach(function (it) {
        var bx = document.createElement('div'); bx.className = 'wiki-section';
        var tagHtml = (it.tags || []).slice(0, 5).map(function (t) { return '<span class="drop-pill">#' + t + '</span>'; }).join('');
        bx.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<h4 style="margin:0;">' + it.title + '</h4>' +
            '<span style="font-size:10px;color:#7dd3fc;font-weight:800;">' + it.cat + ' · ' + it.tier + ' (Lv ' + (it.level || 0) + '+)</span>' +
          '</div>' +
          '<p style="margin:5px 0 4px;">' + it.body + '</p>' +
          '<div>' + tagHtml + '</div>';
        wrap.appendChild(bx);
      });
    }

    function renderBestiaryGrid() {
      var wrap = document.getElementById('bestiary-grid-wrap');
      if (!wrap) return;
      wrap.textContent = '';
      var RS = window.RpgSystems;
      var PA = window.PainterlyArt;
      var OM = window.OrganicModels;
      var metaMap = (RS && RS.MONSTER_CATALOG_META) ? RS.MONSTER_CATALOG_META : {};
      var q = (bestiaryFilter.search || '').trim().toLowerCase();

      var ownedDefIds = {};
      (state.capturedSouls || []).forEach(function (s) { if (s.defId) ownedDefIds[s.defId] = true; });

      var filtered = BESTIARY.filter(function (b) {
        var meta = metaMap[b.archetype] || {};
        if (bestiaryFilter.realm !== 'all' && String(b.realm) !== String(bestiaryFilter.realm)) return false;
        if (bestiaryFilter.bossOnly && !b.boss) return false;
        if (bestiaryFilter.family && bestiaryFilter.family !== 'all') {
          var fam = meta.family || (b.isDragon ? 'Dragon' : 'Beast');
          if (bestiaryFilter.family === 'Boss') { if (!b.boss) return false; }
          else if (fam !== bestiaryFilter.family) return false;
        }
        var kills = state.bestiaryKills[b.id] || 0;
        if (bestiaryFilter.status === 'slain' && kills <= 0) return false;
        if (bestiaryFilter.status === 'undiscovered' && kills > 0) return false;
        if (bestiaryFilter.status === 'owned' && !ownedDefIds[b.id]) return false;
        if (q) {
          var hay = (b.name + ' ' + b.archetype + ' ' + (meta.family || '') + ' ' + (meta.lore || '') + ' ' + (REALMS[b.realm] ? REALMS[b.realm].name : '') + ' ' + (meta.weaknesses || []).join(' ') + ' ' + (meta.drops || []).join(' ')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      var bSort = bestiaryFilter.sort || 'default';
      if (bSort === 'lv_desc') filtered.sort(function (a, b) { return b.level - a.level || b.maxHp - a.maxHp; });
      else if (bSort === 'lv_asc') filtered.sort(function (a, b) { return a.level - b.level || a.maxHp - b.maxHp; });
      else if (bSort === 'hp_desc') filtered.sort(function (a, b) { return b.maxHp - a.maxHp; });
      else if (bSort === 'atk_desc') filtered.sort(function (a, b) { return b.atk - a.atk; });
      else if (bSort === 'az') filtered.sort(function (a, b) { return a.name.replace(/^👑\s*/, '').localeCompare(b.name.replace(/^👑\s*/, '')); });
      else if (bSort === 'kills_desc') filtered.sort(function (a, b) { return (state.bestiaryKills[b.id] || 0) - (state.bestiaryKills[a.id] || 0); });
      else if (bSort === 'cap_desc') filtered.sort(function (a, b) { return getSoulCaptureChancePct(b) - getSoulCaptureChancePct(a); });

      var info = document.createElement('div'); info.style.cssText = 'font-size:11px;color:#94a3b8;margin-bottom:6px;';
      info.textContent = 'Showing ' + Math.min(filtered.length, 60) + ' of ' + filtered.length + ' matching creatures (Real 3D Portraits)';
      wrap.appendChild(info);

      var bGrid = document.createElement('div'); bGrid.className = 'grid-cards';
      filtered.slice(0, 60).forEach(function (b) {
        var k = state.bestiaryKills[b.id] || 0;
        var meta = metaMap[b.archetype] || { family: b.isDragon ? 'Dragon' : 'Beast', biome: REALMS[b.realm].name, lore: 'Wild realm creature.', weaknesses: ['Physical'], resists: [], counterPrayer: 'Aegis of Steel', mechanics: 'Melee fighter', drops: ['Monster Fang'] };
        var card = document.createElement('div'); card.className = 'card' + (b.boss ? ' equipped' : '');
        var imgId = 'bimg_' + b.id;

        // Render genuine 3D creature/dragon portrait via shared WebGLRenderTarget (fallback to detailed painterly art while GLB loads)
        var portUrl = null;
        if (OM && OM.renderCreaturePortraitDataUrl && renderer) {
          portUrl = OM.renderCreaturePortraitDataUrl(renderer, b.archetype, b.color, b.boss, function (ready3dUrl) {
            var imgEl = document.getElementById(imgId);
            if (imgEl && ready3dUrl) imgEl.src = ready3dUrl;
          });
        }
        if (!portUrl && PA && PA.makeMonsterPortraitDataUrl) {
          portUrl = PA.makeMonsterPortraitDataUrl(b.archetype, b.color, b.boss);
        }

        var ti = b.temperament === 'hostile' ? '⚔️ Hostile' : b.temperament === 'passive' ? '🌿 Docile' : 'Neutral';
        var wkHtml = (meta.weaknesses || []).map(function (w) { return '<span class="weak-pill">Weak: ' + w + '</span>'; }).join('');
        var rsHtml = (meta.resists || []).map(function (r) { return '<span class="res-pill">Res: ' + r + '</span>'; }).join('');
        var capPct = getSoulCaptureChancePct(b);
        var soulTag = ownedDefIds[b.id] ? ' · <span style="color:#c084fc">Soul Owned</span>' : '';

        // Compute live 4-Table Drop Breakdown matching exact killMonster / grantMonsterMaterialDrops odds!
        var luckM = getDiminishingLuckMult();
        var petLuckM = 1 + Math.min(0.50, (buffs.lootLuck || 0) * 0.008);
        var arch = b.archetype || 'goblin';
        var isDrg = arch.indexOf('dragon_') === 0 || arch === 'wyvern';
        var rIdxB = b.realm || 0;
        var soulLabel = (arch === 'dragon_elder' || (b.boss && (isDrg || rIdxB >= 4))) ? 'Elder Dragon Relic' : (isDrg ? 'Draconic Soul & Bones' : (b.boss || arch === 'abyssal' || arch === 'minotaur' || arch === 'chimera' || rIdxB >= 5 ? 'Abyssal Soul Core' : (arch === 'orc' || arch === 'skeleton' || arch === 'golem' || arch === 'treant' || arch === 'werewolf' || rIdxB >= 2 ? 'Feral Spirit Essence' : 'Restless Beast Soul')));
        var matLabel = (arch === 'dragon_elder' || b.boss || arch === 'chimera') ? 'Astral Essence / Wyrmbone' : (isDrg ? 'Wyrmbone Plate' : (arch === 'abyssal' || arch === 'minotaur' || arch === 'cerberus' || arch === 'manticore' || rIdxB >= 6 ? 'Wyrmbone / Runic Core' : (arch === 'treant' || arch === 'golem' || arch === 'gargoyle' || arch === 'lich' || arch === 'griffin' || rIdxB >= 3 ? 'Runic Core / Shard' : (rIdxB >= 1 ? 'Tempered Shard / Fang' : 'Monster Fang'))));
        var matPct = Math.round(((b.boss || isDrg) ? 0.90 : clamp(0.32 * luckM, 0.25, 0.65)) * 100);
        var rdtBase = b.namedBoss ? 0.18 : (b.boss ? 0.10 : (b.isMimic ? 0.25 : (isDrg ? 0.065 : 0.035)));
        var rdtPct = +(clamp(rdtBase * luckM, 0.02, 0.42) * 100).toFixed(1);
        var eqBase = b.namedBoss ? 0.48 : (b.isMimic ? 0.65 : (b.boss ? 0.20 : (isDrg ? 0.11 : 0.05)));
        var eqCap = b.namedBoss ? 0.75 : (b.isMimic ? 0.85 : (b.boss ? 0.38 : (isDrg ? 0.22 : 0.12)));
        var eqPct = +(clamp(eqBase * luckM, 0.04, eqCap) * 100).toFixed(1);
        var petBase = (b.namedBoss || arch === 'dragon_elder') ? 0.020 : (b.boss ? 0.0083 : (b.isMimic ? 0.015 : (isDrg ? 0.004 : 0.002)));
        var petRate = clamp(petBase * petLuckM, 0.001, 0.04);
        var petPct = +(petRate * 100).toFixed(2);
        var petDenom = Math.max(1, Math.round(1 / petRate));
        var petMatch = (RS && RS.PET_CATALOG) ? (RS.PET_CATALOG.find(function (p) { return p.sources && p.sources.indexOf(arch) !== -1; }) || RS.PET_CATALOG[0]) : null;
        var cluePct = b.isMimic ? 75 : (b.namedBoss ? 32 : (isDrg ? 9 : 3.5));
        var sigPartsMap = {
          wolf: 'Thick Dire Pelt', werewolf: 'Thick Dire Pelt', boar: 'Ivory Razor Tusk', spider: 'Spidersilk Skein',
          golem: 'Golem Core Fragment', orc: 'Golem Core Fragment', treant: 'Leyline Rune Dust', gargoyle: 'Leyline Rune Dust',
          abyssal: 'Leyline Rune Dust', troll: 'Regenerating Troll Ichors', ogre: 'Thick Ogre Hide', lich: 'Cracked Lich Phylactery',
          griffin: 'Stormwing Talon Plume', cerberus: 'Hellhound Ember Fang', manticore: 'Manticore Venom Stinger',
          dragon_emerald: 'Emerald Dragon Scale', dragon_venom: 'Emerald Dragon Scale', wyvern: 'Emerald Dragon Scale',
          dragon_crimson: 'Crimson Dragon Scale', dragon_solar: 'Crimson Dragon Scale', dragon_frost: 'Crimson Dragon Scale',
          dragon_storm: 'Crimson Dragon Scale', dragon_shadow: 'Crimson Dragon Scale', dragon_undead: 'Crimson Dragon Scale',
          dragon_elder: 'Elder Dragon Heartscale', chimera: 'Elder Dragon Heartscale'
        };
        var sigPartName = sigPartsMap[arch] || 'Metal Bars, Runes & Oils';
        var rdtTierPreview = (b.boss || rIdxB >= 6) ? 'Runite/Astral Bars, Onyx/Starlight Gems, Starspark Orb, Hoard Diadem' : (rIdxB >= 2 ? 'Mithril/Adamant Bars, Ruby/Topaz Gems, Skill Scrolls, Tempering Flux' : 'Mithril Bar, Sapphire/Emerald/Ruby Gems, Skill Scrolls, Tempering Flux');

        var dropTableHtml =
          '<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.72);border:1px solid rgba(232,198,128,0.28);font-size:10.4px;line-height:1.42;">' +
            '<div style="font-weight:800;color:#fde68a;margin-bottom:3px;">📦 Drop Tables (100% Guaranteed Ground Drop)</div>' +
            '<div><b style="color:#86efac;">1. Regular (100%):</b> ' + soulLabel + ' · ' + sigPartName + ' · Metal Bars, Runes, Seeds/Herbs · ' + matLabel + ' (' + matPct + '%)</div>' +
            '<div><b style="color:#38bdf8;">2. Rare Drop Table (' + rdtPct + '% access -> item roll):</b> ' + rdtTierPreview + '</div>' +
            '<div><b style="color:#c084fc;">3. Equipment Table (' + eqPct + '%):</b> Lv ' + b.level + ' Combat Gear & Gathering Tools (Pickaxe/Axe/Pole) · Clue Scroll (' + cluePct + '%)</div>' +
            (petMatch ? ('<div><b style="color:#fbbf24;">4. Ultra-Rare Pet (' + petPct + '% · 1/' + petDenom + '):</b> ' + petMatch.icon + ' ' + petMatch.name + ' <span style="color:#cbd5e1;">(' + petMatch.perkLabel + ')</span></div>') : '') +
          '</div>';

        card.innerHTML =
          '<div style="display:flex;gap:10px;align-items:center;">' +
            (portUrl ? ('<img id="' + imgId + '" class="bestiary-img" src="' + portUrl + '" alt="' + b.name + '">') : '') +
            '<div style="min-width:0;">' +
              '<strong style="color:' + b.color + ';display:block;">' + b.name + '</strong>' +
              '<span style="font-size:10.5px;color:#cbd5e1;display:block;">Lv ' + b.level + ' · ' + (meta.family || 'Beast') + ' · ' + ti + '</span>' +
              '<span style="font-size:10.5px;color:#7ef7a5;display:block;">HP ' + b.maxHp + ' · ATK ' + b.atk + ' · +' + b.xp + ' XP · ' + b.gold + 'g</span>' +
              '<span style="font-size:10.5px;color:#ffe06b;">Slain: ' + k + ' · Capture: ' + capPct + '%' + soulTag + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:10.8px;color:#e2e8f0;margin-top:4px;font-style:italic;">' + (meta.lore || '') + '</div>' +
          '<div style="font-size:10.8px;color:#cbd5e1;margin-top:3px;"><b>Habitat:</b> ' + (meta.biome || REALMS[b.realm].name) + ' · <b>Style:</b> ' + (b.fightStyle || 'melee') + ' · <b>Prayer Counter:</b> <span style="color:#67e8f9">' + (meta.counterPrayer || 'Aegis of Steel') + '</span></div>' +
          '<div style="font-size:10.8px;color:#cbd5e1;margin-top:2px;"><b>Tactics:</b> ' + (meta.mechanics || '') + '</div>' +
          '<div style="margin-top:4px;">' + wkHtml + rsHtml + '</div>' +
          dropTableHtml;
        bGrid.appendChild(card);
      });
      wrap.appendChild(bGrid);
    }

    function findShortestTalentPath(targetId, tree, nodeById) {
      if (!targetId || !nodeById[targetId] || state.talents[targetId]) return { steps: [], edges: [] };
      var childrenByParent = {};
      for (var i = 0; i < tree.length; i++) {
        var reqs = tree[i].req || [];
        for (var r = 0; r < reqs.length; r++) {
          if (!childrenByParent[reqs[r]]) childrenByParent[reqs[r]] = [];
          childrenByParent[reqs[r]].push(tree[i].id);
        }
      }
      var q = [];
      var visited = {};
      var prev = {};
      var ownedAny = false;
      for (var j = 0; j < tree.length; j++) {
        if (state.talents[tree[j].id]) {
          ownedAny = true;
          visited[tree[j].id] = true;
          prev[tree[j].id] = null;
          q.push(tree[j].id);
        }
      }
      if (!ownedAny) {
        for (var k = 0; k < tree.length; k++) {
          if (!tree[k].req || !tree[k].req.length) {
            visited[tree[k].id] = true;
            prev[tree[k].id] = null;
            q.push(tree[k].id);
          }
        }
      }
      var head = 0;
      while (head < q.length) {
        var cur = q[head++];
        if (cur === targetId) break;
        var kids = childrenByParent[cur] || [];
        for (var ci = 0; ci < kids.length; ci++) {
          var cid = kids[ci];
          if (!visited[cid]) {
            visited[cid] = true;
            prev[cid] = cur;
            q.push(cid);
          }
        }
      }
      if (!visited[targetId]) return { steps: [], edges: [] };
      var chain = [];
      var walk = targetId;
      while (walk !== null && walk !== undefined) {
        chain.push(walk);
        walk = prev[walk];
      }
      chain.reverse();
      var steps = [];
      for (var si = 0; si < chain.length; si++) {
        if (!state.talents[chain[si]] && nodeById[chain[si]]) steps.push(nodeById[chain[si]]);
      }
      var edges = [];
      for (var ei = 0; ei < chain.length - 1; ei++) {
        edges.push([chain[ei], chain[ei + 1]]);
      }
      return { steps: steps, edges: edges };
    }

    function renderTalentList() {
      var wrap = document.getElementById('talent-list-wrap');
      var strip = document.getElementById('active-buff-strip');
      var insp = document.getElementById('st-inspector');
      var hitsWrap = document.getElementById('st-search-hits');
      if (!wrap) return;

      var RS = window.RpgSystems;
      var tree = getSkillTreeNodes();
      var nodeById = {};
      for (var ni = 0; ni < tree.length; ni++) nodeById[tree[ni].id] = tree[ni];
      var domColors = { Core: '#fde047' };
      (RS && RS.SKILL_DOMAINS ? RS.SKILL_DOMAINS : []).forEach(function (d) { domColors[d.id] = d.color; });

      var ownedCount = Object.keys(state.talents || {}).filter(function (k) { return !!state.talents[k]; }).length;
      var mTitle = document.getElementById('modal-title');
      if (mTitle && activeModal === 'talents') {
        mTitle.textContent = 'Skill Constellation (' + tree.length + ' Nodes · ' + ownedCount + ' Owned · ' + state.tp + ' TP)';
      }

      if (strip) {
        strip.textContent = '';
        [
          ['atk', 'ATK'], ['lifesteal', 'LS%'], ['lootLuck', 'Luck%'],
          ['maxShadows', 'AriseMax'], ['soulCapture', 'SoulCap'],
          ['bossDmg', 'Dragon%'], ['armor', 'ARM'], ['spellPower', 'Spell%']
        ].forEach(function (pair) {
          var ch = document.createElement('span'); ch.className = 'buff-chip';
          var val = pair[0] === 'soulCapture' ? getSoulCaptureChancePct({ realm: state.realm }) + '%' : Math.round((buffs[pair[0]] || 0) * 10) / 10;
          ch.textContent = pair[1] + ': ' + val;
          strip.appendChild(ch);
        });
      }

      var selNode = nodeById[selectedSkillTreeId] || tree[0];
      var talentPath = (selNode && !state.talents[selNode.id]) ? findShortestTalentPath(selNode.id, tree, nodeById) : { steps: [], edges: [] };
      var pathStepMap = {};
      for (var psi = 0; psi < talentPath.steps.length; psi++) {
        pathStepMap[talentPath.steps[psi].id] = psi + 1;
      }

      if (insp && selNode) {
        var isOwned = !!state.talents[selNode.id];
        var unlockable = canUnlockTreeNode(selNode);
        var canBuy = unlockable && state.tp >= selNode.cost;
        var tierBadge = selNode.tier ? selNode.tier.toUpperCase() : 'NODE';
        var reqNames = (selNode.req || []).map(function (rid) {
          var pn = nodeById[rid];
          return pn ? ((state.talents[rid] ? '✅ ' : '🔒 ') + pn.name) : rid;
        }).join(' OR ');

        var pathHtml = '';
        if (!isOwned && talentPath.steps.length > 0) {
          var totalTp = talentPath.steps.reduce(function (acc, st) { return acc + (st.cost || 1); }, 0);
          var previewSteps = talentPath.steps.slice(0, 6).map(function (st, idx) { return (idx + 1) + '. ' + st.name; }).join(' → ');
          if (talentPath.steps.length > 6) previewSteps += ' → … → ' + selNode.name;
          pathHtml =
            '<div style="background:rgba(8,51,68,0.85);border:1px solid #22d3ee;border-radius:8px;padding:5px 8px;margin:4px 0 6px;font-size:11px;color:#cffafe;">' +
              '<b>🧭 Path Required: ' + talentPath.steps.length + ' step' + (talentPath.steps.length > 1 ? 's' : '') + ' (' + totalTp + ' TP total)</b><br>' +
              '<span style="color:#a5f3fc;">' + previewSteps + '</span>' +
            '</div>';
        }

        insp.innerHTML =
          '<h4 style="margin-bottom:3px;">' + selNode.icon + ' ' + selNode.name + ' <small style="color:' + (domColors[selNode.branch] || '#94a3b8') + '">[' + selNode.branch + ' · ' + tierBadge + ']</small></h4>' +
          '<p style="margin:2px 0 4px;">' + selNode.summary + '</p>' +
          (reqNames ? ('<div style="font-size:10.5px;color:#94a3b8;margin-bottom:4px;">Requires: ' + reqNames + '</div>') : '') +
          pathHtml;

        var btnRow = document.createElement('div'); btnRow.className = 'pill-bar'; btnRow.style.marginBottom = '0';
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pill-btn' + (canBuy ? ' active' : '');
        btn.disabled = isOwned || !canBuy;
        btn.textContent = isOwned ? '✅ Unlocked' : (unlockable ? ('Unlock ' + selNode.name + ' (' + selNode.cost + ' TP)') : '🔒 Follow Highlighted Path');
        btn.onclick = function () {
          if (unlockTreeNode(selNode)) {
            renderTalentList(); updateHUD();
          }
        };
        btnRow.appendChild(btn);

        if (!isOwned && !unlockable && talentPath.steps.length > 0) {
          var nextStep = talentPath.steps[0];
          var canStep = canUnlockTreeNode(nextStep) && state.tp >= nextStep.cost;
          var nextBtn = document.createElement('button'); nextBtn.type = 'button'; nextBtn.id = 'btn-unlock-path-next';
          nextBtn.className = 'pill-btn' + (canStep ? ' active' : '');
          nextBtn.disabled = !canStep;
          nextBtn.textContent = '⚡ Unlock Step 1: ' + nextStep.name + ' (' + nextStep.cost + ' TP)';
          nextBtn.onclick = function () {
            if (unlockTreeNode(nextStep)) {
              renderTalentList(); updateHUD();
            }
          };
          btnRow.appendChild(nextBtn);
        }

        var focusBtn = document.createElement('button'); focusBtn.type = 'button'; focusBtn.className = 'pill-btn';
        focusBtn.textContent = '🎯 Zoom to Node';
        focusBtn.onclick = function () {
          talentUiState.panX = -selNode.x;
          talentUiState.panY = -selNode.y;
          talentUiState.zoom = Math.max(1.5, talentUiState.zoom);
          renderTalentList();
        };
        btnRow.appendChild(focusBtn);
        insp.appendChild(btnRow);
      }

      // Compute search & filter highlight sets across all 1,201 nodes
      var q = (talentUiState.search || '').trim().toLowerCase();
      var fMode = talentUiState.filter || 'all';
      var matchedNodes = [];
      var matchSet = {};
      for (var i = 0; i < tree.length; i++) {
        var nd = tree[i];
        var ok = true;
        if (q) {
          var hay = (nd.name + ' ' + nd.branch + ' ' + nd.summary + ' ' + (nd.tier || '')).toLowerCase();
          if (hay.indexOf(q) === -1) ok = false;
        }
        if (ok && fMode === 'unlockable' && !canUnlockTreeNode(nd)) ok = false;
        if (ok && fMode === 'owned' && !state.talents[nd.id]) ok = false;
        if (ok && fMode === 'notable' && nd.tier !== 'notable' && nd.tier !== 'keystone' && nd.tier !== 'root') ok = false;
        if (ok && (q || fMode !== 'all')) {
          matchSet[nd.id] = true;
          matchedNodes.push(nd);
        }
      }

      // Build or reuse the Interactive High-DPI Constellation Canvas (Deep Zoom up to 4.0x + Pinch-to-Zoom)
      var canvas = document.getElementById('st-canvas');
      if (!canvas) {
        wrap.textContent = '';
        var cWrap = document.createElement('div'); cWrap.id = 'st-canvas-wrap';
        canvas = document.createElement('canvas'); canvas.id = 'st-canvas';
        cWrap.appendChild(canvas);

        function redrawNow() { if (canvas._draw) canvas._draw(); }

        var zCtrl = document.createElement('div'); zCtrl.className = 'st-zoom-controls';
        [
          ['+', function () { talentUiState.zoom = clamp(talentUiState.zoom * 1.35, 0.22, 4.0); redrawNow(); }],
          ['−', function () { talentUiState.zoom = clamp(talentUiState.zoom / 1.35, 0.22, 4.0); redrawNow(); }],
          ['2x', function () {
            var curSel = getSkillTreeNodes().find(function (x) { return x.id === selectedSkillTreeId; });
            if (curSel) { talentUiState.panX = -curSel.x; talentUiState.panY = -curSel.y; }
            talentUiState.zoom = 2.0;
            redrawNow();
          }],
          ['Fit', function () { talentUiState.panX = 0; talentUiState.panY = 0; talentUiState.zoom = 0.24; redrawNow(); }],
          ['Center', function () { talentUiState.panX = 0; talentUiState.panY = 0; talentUiState.zoom = 0.85; redrawNow(); }]
        ].forEach(function (pair) {
          var zb = document.createElement('button'); zb.type = 'button'; zb.textContent = pair[0];
          zb.onclick = function (e) { e.stopPropagation(); pair[1](); };
          zCtrl.appendChild(zb);
        });
        cWrap.appendChild(zCtrl);
        wrap.appendChild(cWrap);

        // Pointer drag-pan, 2-finger pinch-to-zoom, cursor-centered wheel zoom & tap-to-select/unlock
        var activePtrs = {};
        var dragging = false, movedDist = 0, lastX = 0, lastY = 0, pinchStartDist = 0, pinchStartZoom = 1;
        canvas.addEventListener('pointerdown', function (e) {
          activePtrs[e.pointerId] = { x: e.clientX, y: e.clientY };
          var pIds = Object.keys(activePtrs);
          if (pIds.length === 2) {
            var a = activePtrs[pIds[0]], b = activePtrs[pIds[1]];
            pinchStartDist = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y));
            pinchStartZoom = talentUiState.zoom || 0.72;
            dragging = false;
            movedDist = 99;
          } else {
            dragging = true; movedDist = 0; lastX = e.clientX; lastY = e.clientY;
          }
          if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }
        });
        canvas.addEventListener('pointermove', function (e) {
          if (activePtrs[e.pointerId]) {
            activePtrs[e.pointerId].x = e.clientX;
            activePtrs[e.pointerId].y = e.clientY;
          }
          var pIds = Object.keys(activePtrs);
          if (pIds.length >= 2) {
            var a = activePtrs[pIds[0]], b = activePtrs[pIds[1]];
            var curD = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y));
            if (pinchStartDist > 0) {
              talentUiState.zoom = clamp(pinchStartZoom * (curD / pinchStartDist), 0.22, 4.0);
              redrawNow();
            }
            return;
          }
          if (!dragging) return;
          var dx = e.clientX - lastX, dy = e.clientY - lastY;
          lastX = e.clientX; lastY = e.clientY;
          movedDist += Math.hypot(dx, dy);
          talentUiState.panX += dx / talentUiState.zoom;
          talentUiState.panY += dy / talentUiState.zoom;
          redrawNow();
        });
        function finishPtr(e) {
          delete activePtrs[e.pointerId];
          if (Object.keys(activePtrs).length < 2) pinchStartDist = 0;
          if (!dragging) return;
          dragging = false;
          if (movedDist < 8) {
            var rect = canvas.getBoundingClientRect();
            var sx = e.clientX - rect.left;
            var sy = e.clientY - rect.top;
            var wx = (sx - rect.width * 0.5) / talentUiState.zoom - talentUiState.panX;
            var wy = (sy - rect.height * 0.5) / talentUiState.zoom - talentUiState.panY;
            var bestN = null, bestD = 38 / Math.max(0.45, talentUiState.zoom);
            var curTree = getSkillTreeNodes();
            for (var k = 0; k < curTree.length; k++) {
              var d = Math.hypot(curTree[k].x - wx, curTree[k].y - wy);
              if (d < bestD) { bestD = d; bestN = curTree[k]; }
            }
            if (bestN) {
              if (selectedSkillTreeId === bestN.id && canUnlockTreeNode(bestN) && state.tp >= bestN.cost) {
                unlockTreeNode(bestN);
              } else {
                selectedSkillTreeId = bestN.id;
              }
              renderTalentList();
              updateHUD();
            }
          }
        }
        canvas.addEventListener('pointerup', finishPtr);
        canvas.addEventListener('pointercancel', finishPtr);
        canvas.addEventListener('wheel', function (e) {
          e.preventDefault();
          var rect = canvas.getBoundingClientRect();
          var sx = e.clientX - rect.left;
          var sy = e.clientY - rect.top;
          var oldZ = talentUiState.zoom || 0.72;
          var wxBefore = (sx - rect.width * 0.5) / oldZ - talentUiState.panX;
          var wyBefore = (sy - rect.height * 0.5) / oldZ - talentUiState.panY;
          var factor = e.deltaY < 0 ? 1.2 : 0.83;
          var newZ = clamp(oldZ * factor, 0.22, 4.0);
          talentUiState.zoom = newZ;
          talentUiState.panX = (sx - rect.width * 0.5) / newZ - wxBefore;
          talentUiState.panY = (sy - rect.height * 0.5) / newZ - wyBefore;
          redrawNow();
        }, { passive: false });
      }

      function drawConstellation() {
        var cWrapEl = document.getElementById('st-canvas-wrap');
        if (!cWrapEl || !canvas) return;
        var w = Math.max(260, cWrapEl.clientWidth || 340);
        var h = Math.max(260, cWrapEl.clientHeight || 360);
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        var ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        var zm = talentUiState.zoom || 0.72;
        var px = talentUiState.panX || 0;
        var py = talentUiState.panY || 0;
        var cx = w * 0.5, cy = h * 0.5;
        function toSX(wx) { return cx + (wx + px) * zm; }
        function toSY(wy) { return cy + (wy + py) * zm; }

        // Draw Constellation Domain Radial Labels
        ctx.save();
        ctx.font = '700 ' + Math.max(10, Math.round(13 * Math.min(1.6, zm))) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center';
        (RS && RS.SKILL_DOMAINS ? RS.SKILL_DOMAINS : []).forEach(function (dom) {
          var rad = (dom.angleDeg * Math.PI) / 180;
          var lx = toSX(Math.cos(rad) * 1165);
          var ly = toSY(Math.sin(rad) * 1165);
          ctx.fillStyle = dom.color;
          ctx.fillText(dom.icon + ' ' + dom.label.toUpperCase(), lx, ly);
        });
        ctx.restore();

        // Draw Base Connection Lines
        ctx.lineCap = 'round';
        for (var ei = 0; ei < tree.length; ei++) {
          var n = tree[ei];
          var x2 = toSX(n.x), y2 = toSY(n.y);
          var reqs = n.req || [];
          for (var ri = 0; ri < reqs.length; ri++) {
            var par = nodeById[reqs[ri]];
            if (!par) continue;
            var x1 = toSX(par.x), y1 = toSY(par.y);
            if ((x1 < -40 && x2 < -40) || (x1 > w + 40 && x2 > w + 40) || (y1 < -40 && y2 < -40) || (y1 > h + 40 && y2 > h + 40)) continue;
            var bothOwned = state.talents[n.id] && state.talents[par.id];
            var ready = state.talents[par.id] && !state.talents[n.id];
            ctx.strokeStyle = bothOwned ? '#fbbf24' : (ready ? '#38bdf8' : 'rgba(100,116,139,0.34)');
            ctx.lineWidth = bothOwned ? Math.max(1.8, 3.0 * zm) : (ready ? Math.max(1.4, 2.2 * zm) : Math.max(0.8, 1.2 * zm));
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }

        // Draw Highlighted Shortest Unlock Path Edges on top in bright glowing cyan!
        if (talentPath && talentPath.edges && talentPath.edges.length > 0) {
          ctx.save();
          ctx.lineCap = 'round';
          for (var pe = 0; pe < talentPath.edges.length; pe++) {
            var pa = nodeById[talentPath.edges[pe][0]];
            var pb = nodeById[talentPath.edges[pe][1]];
            if (!pa || !pb) continue;
            var px1 = toSX(pa.x), py1 = toSY(pa.y);
            var px2 = toSX(pb.x), py2 = toSY(pb.y);
            ctx.strokeStyle = 'rgba(34,211,238,0.35)';
            ctx.lineWidth = Math.max(6, 9.5 * zm);
            ctx.beginPath(); ctx.moveTo(px1, py1); ctx.lineTo(px2, py2); ctx.stroke();

            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = Math.max(2.6, 4.2 * zm);
            ctx.beginPath(); ctx.moveTo(px1, py1); ctx.lineTo(px2, py2); ctx.stroke();
          }
          ctx.restore();
        }

        // Draw all 1,201 Nodes (culling off-screen cleanly)
        var hasHighlight = !!(q || fMode !== 'all');
        for (var i2 = 0; i2 < tree.length; i2++) {
          var nd = tree[i2];
          var sx = toSX(nd.x), sy = toSY(nd.y);
          if (sx < -45 || sx > w + 45 || sy < -45 || sy > h + 45) continue;
          var owned = !!state.talents[nd.id];
          var avail = canUnlockTreeNode(nd);
          var isSel = selectedSkillTreeId === nd.id;
          var pathIdx = pathStepMap[nd.id] || 0;
          var isMatch = hasHighlight ? !!matchSet[nd.id] : true;
          var baseR = nd.tier === 'root' ? 21 : (nd.tier === 'keystone' ? 18 : (nd.tier === 'notable' ? 14 : 9));
          var r = Math.max(3.5, baseR * zm);

          ctx.globalAlpha = (isMatch || owned || isSel || pathIdx > 0) ? 1.0 : 0.24;

          if (pathIdx > 0) {
            ctx.beginPath();
            ctx.arc(sx, sy, r + Math.max(3.5, 5 * zm), 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(34,211,238,0.85)';
            ctx.lineWidth = Math.max(2, 2.6 * zm);
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = owned ? '#b45309' : (pathIdx > 0 ? '#0e7490' : (avail ? '#1d4ed8' : '#161b2a'));
          ctx.fill();
          ctx.lineWidth = isSel ? 3.0 : (pathIdx > 0 ? 2.4 : (owned || avail ? 1.8 : 1.1));
          ctx.strokeStyle = isSel ? '#ffffff' : (pathIdx > 0 ? '#22d3ee' : (owned ? '#fbbf24' : (avail ? '#38bdf8' : (domColors[nd.branch] || '#475569'))));
          ctx.stroke();

          if (zm >= 0.45 && (nd.tier !== 'minor' || zm >= 0.68 || isSel || owned || avail || pathIdx > 0)) {
            ctx.font = Math.max(8, Math.round(r * 1.05)) + 'px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.fillText(nd.icon, sx, sy + 0.5);
          }

          // Numbered step badge for highlighted shortest path!
          if (pathIdx > 0 && zm >= 0.34) {
            var br = Math.max(6.5, 7.5 * Math.min(1.5, zm));
            var bx = sx + r * 0.72, by = sy - r * 0.72;
            ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fillStyle = '#0891b2'; ctx.fill();
            ctx.strokeStyle = '#cffafe'; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.font = '800 ' + Math.max(8, Math.round(br * 1.15)) + 'px system-ui, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(String(pathIdx), bx, by + 0.5);
          }

          if ((zm >= 0.85 && (nd.tier !== 'minor' || isSel || pathIdx > 0)) || zm >= 1.35) {
            ctx.font = '700 ' + Math.max(8, Math.round(9.5 * Math.min(1.55, zm))) + 'px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillStyle = pathIdx > 0 ? '#67e8f9' : (owned ? '#fde68a' : '#e2e8f0');
            ctx.fillText(nd.name.slice(0, 20), sx, sy + r + 3 * Math.min(1.4, zm));
          }
        }
        ctx.globalAlpha = 1.0;

        // Subtle drag/zoom hint footer inside canvas
        ctx.fillStyle = 'rgba(203,213,225,0.82)';
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Zoom ' + Math.round(zm * 100) + '% · Pinch / + / − · Tap any node to highlight shortest unlock path (' + tree.length + ' nodes)', 8, h - 8);
      }

      canvas._draw = drawConstellation;
      drawConstellation();

      // When searching or filtering, show quick-jump clickable cards right below the Constellation!
      if (hitsWrap) {
        hitsWrap.textContent = '';
        if (q || fMode !== 'all') {
          var hInfo = document.createElement('div');
          hInfo.style.cssText = 'font-size:11px;color:#94a3b8;margin-bottom:5px;';
          hInfo.textContent = 'Matching talents: ' + matchedNodes.length + ' (showing up to 24 — tap any to jump & highlight path)';
          hitsWrap.appendChild(hInfo);
          var hGrid = document.createElement('div'); hGrid.className = 'grid-cards';
          matchedNodes.slice(0, 24).forEach(function (mn) {
            var own = !!state.talents[mn.id];
            var av = canUnlockTreeNode(mn);
            var c = document.createElement('div'); c.className = 'card' + (own ? ' equipped' : '');
            c.innerHTML =
              '<strong style="color:' + (domColors[mn.branch] || '#fde68a') + '">' + mn.icon + ' ' + mn.name + '</strong>' +
              '<span style="font-size:10.5px;color:#cbd5e1">' + mn.branch + ' · ' + mn.summary + '</span>';
            var jBtn = document.createElement('button'); jBtn.type = 'button';
            jBtn.textContent = own ? '✅ Owned (View)' : (av ? ('Jump & Unlock (' + mn.cost + ' TP)') : '🧭 Highlight Path');
            jBtn.onclick = function () {
              selectedSkillTreeId = mn.id;
              talentUiState.panX = -mn.x;
              talentUiState.panY = -mn.y;
              talentUiState.zoom = 1.25;
              if (av && state.tp >= mn.cost) unlockTreeNode(mn);
              renderTalentList(); updateHUD();
            };
            c.appendChild(jBtn);
            hGrid.appendChild(c);
          });
          hitsWrap.appendChild(hGrid);
        }
      }
    }

    function closeModal(force) {
      if (activeModal === 'system_gate' && !force) return;
      if (window.GoldStore && window.GoldStore.unmount) window.GoldStore.unmount();
      activeModal = null;
      modalClosedAt = performance.now();
      var mcBtn = document.getElementById('modal-close');
      if (mcBtn) mcBtn.style.display = '';
      document.getElementById('modal-backdrop').style.display = 'none';
    }

    /* ==================== MULTI-TOUCH & KEYBOARD INPUT ==================== */
    function bindControls() {
      // Right-Side Walk & Look Joystick (fluid touch + mouse/pointer fallback)
      var joy = document.getElementById('joystick-zone');
      var knob = document.getElementById('joystick-knob');
      var joyPointerId = null;
      function updateJoy(cx, cy) {
        var rect = joy.getBoundingClientRect();
        var maxR = rect.width * 0.36;
        var dx = cx - joyOrigin.x, dy = cy - joyOrigin.y;
        var dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = dx / dist * maxR; dy = dy / dist * maxR; }
        joyVec.x = dx / maxR; joyVec.y = dy / maxR;
        knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      }
      joy.addEventListener('touchstart', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (joyTouchId !== null) return;
        var t = e.changedTouches[0]; joyTouchId = t.identifier;
        var r = joy.getBoundingClientRect(); joyOrigin.x = r.left + r.width / 2; joyOrigin.y = r.top + r.height / 2;
        updateJoy(t.clientX, t.clientY);
      }, { passive: false });
      joy.addEventListener('touchmove', function (e) {
        e.preventDefault(); e.stopPropagation();
        for (var i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === joyTouchId) updateJoy(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
        }
      }, { passive: false });
      function endJoy(e) {
        for (var i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === joyTouchId) {
            joyTouchId = null; joyVec.x = 0; joyVec.y = 0; knob.style.transform = 'translate(-50%, -50%)';
          }
        }
      }
      joy.addEventListener('touchend', endJoy);
      joy.addEventListener('touchcancel', endJoy);
      joy.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') return;
        e.preventDefault(); e.stopPropagation();
        joyPointerId = e.pointerId;
        var r = joy.getBoundingClientRect(); joyOrigin.x = r.left + r.width / 2; joyOrigin.y = r.top + r.height / 2;
        updateJoy(e.clientX, e.clientY);
        if (joy.setPointerCapture) { try { joy.setPointerCapture(e.pointerId); } catch (_) {} }
      });
      joy.addEventListener('pointermove', function (e) {
        if (e.pointerId !== joyPointerId) return;
        updateJoy(e.clientX, e.clientY);
      });
      function endJoyPtr(e) {
        if (e.pointerId !== joyPointerId) return;
        joyPointerId = null; joyVec.x = 0; joyVec.y = 0; knob.style.transform = 'translate(-50%, -50%)';
      }
      joy.addEventListener('pointerup', endJoyPtr);
      joy.addEventListener('pointercancel', endJoyPtr);

      // Fluid Right-Side & Open-Canvas Camera Look + Direct Single-Tap on 3D NPCs & Shops!
      var wrap = document.getElementById('canvas-wrap');
      var lookLastTime = 0;
      var tapStartX = 0, tapStartY = 0, tapStartAt = 0, tapMoved = false;

      function tryDirectTapNpcOrWorld(clientX, clientY) {
        if (!state.running || activeModal || !camera || !renderer) return false;
        if (fishingMini && fishingMini.active) return false;
        var rect = renderer.domElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return false;
        var ndc = new THREE.Vector2(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          -((clientY - rect.top) / rect.height) * 2 + 1
        );
        var ray = new THREE.Raycaster();
        ray.setFromCamera(ndc, camera);

        // Check nearby NPCs, Timber Buyer, Blacksmith & Walk-In Shops (within 10m of Hero)
        var candidates = [];
        if (buyerNpc && Math.hypot(buyerNpc.position.x - playerPos.x, buyerNpc.position.z - playerPos.z) < 10.5) {
          candidates.push({ obj: buyerNpc, onHit: function () { openModal('buyer'); } });
        }
        if (blacksmithNpc && blacksmithNpc.group && Math.hypot(blacksmithNpc.group.position.x - playerPos.x, blacksmithNpc.group.position.z - playerPos.z) < 10.5) {
          candidates.push({ obj: blacksmithNpc.group, onHit: function () { openModal('forge'); } });
        }
        for (var vi = 0; vi < villagerNpcs.length; vi++) {
          var vn = villagerNpcs[vi];
          if (!vn || !vn.ref || !vn.ref.group) continue;
          if (Math.hypot(vn.ref.group.position.x - playerPos.x, vn.ref.group.position.z - playerPos.z) < 10.5) {
            candidates.push({ obj: vn.ref.group, onHit: (function (n) { return function () { openNpcDialogueModal(n); }; })(vn) });
          }
        }
        if (activeStreamedWorld && activeStreamedWorld.activeStations) {
          var stArr = activeStreamedWorld.activeStations;
          for (var si = 0; si < stArr.length; si++) {
            var st = stArr[si];
            if (!st || !st.group || Math.hypot(st.x - playerPos.x, st.z - playerPos.z) > 10.5) continue;
            if (st.kind === 'stall') {
              candidates.push({ obj: st.group, onHit: (function (s) { return function () { openStallModal(s, false); }; })(st) });
            }
          }
        }
        var bestHit = null, bestDist = 14;
        for (var ci = 0; ci < candidates.length; ci++) {
          var hits = ray.intersectObject(candidates[ci].obj, true);
          if (hits && hits.length && hits[0].distance < bestDist) {
            bestDist = hits[0].distance;
            bestHit = candidates[ci];
          }
        }
        if (bestHit) {
          bestHit.onHit();
          return true;
        }
        // Screen-space fallback: if player tapped directly near an in-range NPC's projected head/body!
        var bestPx = 74, bestNpcFallback = null;
        var pv = new THREE.Vector3();
        for (var v2 = 0; v2 < villagerNpcs.length; v2++) {
          var n2 = villagerNpcs[v2];
          if (!n2 || !n2.ref || !n2.ref.group) continue;
          if (Math.hypot(n2.ref.group.position.x - playerPos.x, n2.ref.group.position.z - playerPos.z) > 8.5) continue;
          pv.set(n2.ref.group.position.x, n2.ref.group.position.y + 1.05, n2.ref.group.position.z).project(camera);
          if (pv.z < 1) {
            var sx = (pv.x * 0.5 + 0.5) * rect.width + rect.left;
            var sy = (-pv.y * 0.5 + 0.5) * rect.height + rect.top;
            var dPx = Math.hypot(clientX - sx, clientY - sy);
            if (dPx < bestPx) { bestPx = dPx; bestNpcFallback = n2; }
          }
        }
        if (bestNpcFallback) {
          openNpcDialogueModal(bestNpcFallback);
          return true;
        }
        return false;
      }

      wrap.addEventListener('touchstart', function (e) {
        if (!state.running || lookTouchId !== null) return;
        var chosen = e.changedTouches[0];
        for (var ti = 0; ti < e.changedTouches.length; ti++) {
          if (e.changedTouches[ti].clientX >= window.innerWidth * 0.42) { chosen = e.changedTouches[ti]; break; }
        }
        lookTouchId = chosen.identifier;
        lookLast.x = chosen.clientX; lookLast.y = chosen.clientY;
        tapStartX = chosen.clientX; tapStartY = chosen.clientY; tapStartAt = performance.now(); tapMoved = false;
        lookLastTime = performance.now();
        camYawVel = 0; camPitchVel = 0;
      }, { passive: true });
      wrap.addEventListener('touchmove', function (e) {
        if (!state.running) return;
        var nowT = performance.now();
        var dtLook = Math.max(0.008, (nowT - lookLastTime) / 1000);
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i];
          if (t.identifier === lookTouchId) {
            if (Math.hypot(t.clientX - tapStartX, t.clientY - tapStartY) > 14) tapMoved = true;
            var dyaw = -(t.clientX - lookLast.x) * 0.0068;
            var dpitch = -(t.clientY - lookLast.y) * 0.0052;
            camYaw += dyaw;
            camPitch = clamp(camPitch + dpitch, -0.95, 0.95);
            camYawVel = clamp(dyaw / dtLook * 0.45, -4.5, 4.5);
            camPitchVel = clamp(dpitch / dtLook * 0.38, -3.2, 3.2);
            lookLast.x = t.clientX; lookLast.y = t.clientY;
            lookLastTime = nowT;
          }
        }
      }, { passive: true });
      function endLook(e) {
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i];
          if (t.identifier === lookTouchId) {
            lookTouchId = null;
            if (!tapMoved && (performance.now() - tapStartAt) < 320) {
              tryDirectTapNpcOrWorld(t.clientX, t.clientY);
            }
          }
        }
      }
      wrap.addEventListener('touchend', endLook); wrap.addEventListener('touchcancel', endLook);

      // Mouse look + quick click-to-talk (desktop)
      var mDownX = 0, mDownY = 0, mDownAt = 0;
      wrap.addEventListener('mousedown', function (e) {
        if (state.running && e.button === 0) {
          mouseLooking = true;
          lookLast.x = e.clientX; lookLast.y = e.clientY;
          mDownX = e.clientX; mDownY = e.clientY; mDownAt = performance.now();
          camYawVel = 0; camPitchVel = 0;
        }
      });
      window.addEventListener('mousemove', function (e) {
        if (!mouseLooking || !state.running) return;
        camYaw -= (e.clientX - lookLast.x) * 0.0048;
        camPitch = clamp(camPitch - (e.clientY - lookLast.y) * 0.0042, -0.95, 0.95);
        lookLast.x = e.clientX; lookLast.y = e.clientY;
      });
      window.addEventListener('mouseup', function (e) {
        if (mouseLooking && e.button === 0 && Math.hypot(e.clientX - mDownX, e.clientY - mDownY) < 8 && (performance.now() - mDownAt) < 300) {
          tryDirectTapNpcOrWorld(e.clientX, e.clientY);
        }
        mouseLooking = false;
      });

      // Action buttons (multi-touch safe)
      var slashBtn = document.getElementById('slash-btn');
      slashBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); performSlash(); });

      var blockBtn = document.getElementById('btn-block');
      blockBtn.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        blockTouchIds.add(e.pointerId);
        if (!state.blocking) state.blockStartAt = animTime;
        state.blocking = true; blockBtn.classList.add('active');
      });
      function endBlock(e) { blockTouchIds.delete(e.pointerId); if (blockTouchIds.size === 0) { state.blocking = false; blockBtn.classList.remove('active'); } }
      blockBtn.addEventListener('pointerup', endBlock); blockBtn.addEventListener('pointercancel', endBlock);

      wrap.addEventListener('contextmenu', function (e) { if (state.running) e.preventDefault(); });
      wrap.addEventListener('mousedown', function (e) {
        if (state.running && e.button === 2) {
          if (!state.blocking) state.blockStartAt = animTime;
          state.blocking = true; blockBtn.classList.add('active');
        }
      });
      window.addEventListener('mouseup', function (e) {
        if (e.button === 2) { state.blocking = false; blockBtn.classList.remove('active'); }
      });

      document.getElementById('btn-jump').addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (grounded) { playerVel.y = 10.2 * (1 + (buffs.jumpBoost || 0) / 100); grounded = false; }
      });
      var lastTapAtMap = new WeakMap();
      function bindSingleTap(el, fn) {
        if (!el) return;
        var fire = function (e) {
          if (e) { e.preventDefault(); e.stopPropagation(); }
          var now = performance.now();
          // Prevent ghost clicks or lifted fingers after closing a modal from tapping the Mini-Map / HUD underneath!
          if (el.id !== 'modal-close' && (activeModal || now - modalClosedAt < 550)) return;
          var prev = lastTapAtMap.get(el) || 0;
          if (now - prev < 240) return;
          lastTapAtMap.set(el, now);
          fn();
        };
        el.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
        el.addEventListener('pointerdown', fire);
        el.addEventListener('click', fire);
      }

      bindSingleTap(document.getElementById('btn-gather'), performGatherOrInteract);
      bindSingleTap(document.getElementById('interact-tap-btn'), performGatherOrInteract);
      bindSingleTap(document.getElementById('btn-pot'), usePotion);
      bindSingleTap(document.getElementById('btn-eat'), eatBestCookedFish);
      bindSingleTap(document.getElementById('btn-run'), function () {
        state.runningMode = !(state.runningMode !== false);
        showToast(state.runningMode ? 'Run Mode ON' : 'Walk Mode ON', 1200);
        saveGame(); updateHUD();
      });
      bindSingleTap(document.getElementById('btn-cleave'), performHeavyCleave);
      bindSingleTap(document.getElementById('btn-arise'), performArise);
      bindSingleTap(document.getElementById('btn-bury'), buryBestSoulRemains);

      var fishReelBtn = document.getElementById('fish-reel-btn');
      if (fishReelBtn) {
        fishReelBtn.addEventListener('pointerdown', function (e) {
          e.preventDefault(); e.stopPropagation();
          fishReelBtn.classList.add('reeling');
          performFishingStrike();
          setTimeout(function () { fishReelBtn.classList.remove('reeling'); }, 110);
        });
      }
      var fishCancelBtn = document.getElementById('fish-mg-cancel');
      if (fishCancelBtn) {
        bindSingleTap(fishCancelBtn, function () { cancelFishingMinigame('Fishing cancelled.'); });
      }

      document.querySelectorAll('.spell-btn').forEach(function (sb) {
        bindSingleTap(sb, function () { castSpell(Number(sb.getAttribute('data-spell'))); });
      });

      bindSingleTap(document.getElementById('btn-equip'), function () { openModal('equip'); });
      bindSingleTap(document.getElementById('btn-bag'), function () { openModal('bag'); });
      bindSingleTap(document.getElementById('btn-skills'), function () { openModal('skills'); });
      bindSingleTap(document.getElementById('btn-summons'), function () { openModal('summons'); });
      bindSingleTap(document.getElementById('btn-quests'), function () { openModal('quests'); });
      bindSingleTap(document.getElementById('quest-pill'), function () { openModal('quests'); });
      var dnPillEl = document.getElementById('hud-daynight');
      if (dnPillEl) {
        dnPillEl.style.cursor = 'pointer';
        bindSingleTap(dnPillEl, function () {
          var ph = getDayPhaseInfo();
          var mins = Math.floor(ph.secsUntilChange / 60);
          var secs = ph.secsUntilChange % 60;
          var tStr = mins > 0 ? (mins + 'm ' + secs + 's') : (secs + 's');
          if (ph.isNight) {
            showToast('🌙 Night (' + tStr + ' until Dawn): Monsters 28% tougher & +32% ATK · Drops +18% XP/Gold, +10 Luck, +15% bonus loot!', 4200);
          } else {
            showToast(ph.icon + ' ' + ph.label + ' (' + tStr + ' until Nightfall): Night empowers monsters & increases drops!', 3400);
          }
        });
      }
      bindSingleTap(document.getElementById('btn-map'), function () { openModal('map'); });
      bindSingleTap(document.getElementById('btn-talents'), function () { openModal('talents'); });
      bindSingleTap(document.getElementById('btn-bestiary'), function () { openModal('bestiary'); });
      bindSingleTap(document.getElementById('btn-wiki'), function () { openModal('wiki'); });
      bindSingleTap(document.getElementById('btn-realms'), function () { openModal('realms'); });
      bindSingleTap(document.getElementById('btn-store'), function () { openModal('store'); });
      bindSingleTap(document.getElementById('hud-gold-pill'), function () { openModal('store'); });
      bindSingleTap(document.getElementById('btn-settings'), function () { openModal('settings'); });
      bindSingleTap(document.getElementById('minimap-wrap'), function () {
        if (activeModal || performance.now() - modalClosedAt < 580) return;
        openModal('map');
      });
      syncAudioQualityButtons();
      var unlockAudioOnce = function () {
        if (window.SoundEngine && window.SoundEngine.unlock) window.SoundEngine.unlock();
        window.removeEventListener('pointerdown', unlockAudioOnce);
        window.removeEventListener('keydown', unlockAudioOnce);
      };
      window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
      window.addEventListener('keydown', unlockAudioOnce, { passive: true });

      // Close modal on pointerup/click (only after finger lifts!) + swallow pointerdown/touchstart so closing NEVER taps Mini-Map underneath!
      var modalCloseBtn = document.getElementById('modal-close');
      if (modalCloseBtn) {
        var handleModalClose = function (e) {
          if (e) { e.preventDefault(); e.stopPropagation(); }
          if (!activeModal || performance.now() - modalOpenedAt < 220) return;
          closeModal();
        };
        modalCloseBtn.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
        modalCloseBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        modalCloseBtn.addEventListener('pointerup', handleModalClose);
        modalCloseBtn.addEventListener('click', handleModalClose);
      }
      var modalBackdropEl = document.getElementById('modal-backdrop');
      if (modalBackdropEl) {
        modalBackdropEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        modalBackdropEl.addEventListener('click', function (e) {
          // Ignore ghost synthetic click right after pointerdown opens a modal on mobile (eliminates long-press requirement!)
          if (performance.now() - modalOpenedAt < 450) return;
          if (e.target.id === 'modal-backdrop') closeModal();
        });
      }

      window.addEventListener('keydown', function (e) {
        keys[e.code] = true;
        if (activeModal && e.code === 'Escape') { closeModal(); return; }
        if (!state.running) return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
        if (fishingMini.active) {
          if (e.code === 'Escape') { cancelFishingMinigame('Fishing cancelled.'); return; }
          if (e.code === 'Space' || e.code === 'KeyE') {
            e.preventDefault();
            if (!e.repeat) {
              var rb = document.getElementById('fish-reel-btn');
              if (rb) { rb.classList.add('reeling'); setTimeout(function () { rb.classList.remove('reeling'); }, 110); }
              performFishingStrike();
            }
            return;
          }
        }
        if (e.code === 'Space' && grounded) { playerVel.y = 10.2 * (1 + (buffs.jumpBoost || 0) / 100); grounded = false; }
        else if (e.code === 'KeyE') performGatherOrInteract();
        else if (e.code === 'KeyF' || e.code === 'KeyJ') performSlash();
        else if (e.code === 'KeyR') performHeavyCleave();
        else if (e.code === 'KeyQ') performArise();
        else if (e.code === 'KeyZ') buryBestSoulRemains();
        else if (e.code === 'KeyH') usePotion();
        else if (e.code === 'KeyY') eatBestCookedFish();
        else if (e.code === 'KeyX') { state.runningMode = !(state.runningMode !== false); saveGame(); updateHUD(); }
        else if (e.code === 'KeyV') toggleCameraMode();
        else if (e.code === 'KeyC') {
          if (!state.blocking) state.blockStartAt = animTime;
          state.blocking = true; blockBtn.classList.add('active');
        }
        else if (e.code === 'Digit1') castSpell(0);
        else if (e.code === 'Digit2') castSpell(1);
        else if (e.code === 'Digit3') castSpell(2);
        else if (e.code === 'Digit4') castSpell(3);
        else if (e.code === 'KeyO') openModal('equip');
        else if (e.code === 'KeyI') openModal('bag');
        else if (e.code === 'KeyL') openModal('skills');
        else if (e.code === 'KeyU') openModal('summons');
        else if (e.code === 'KeyP') toggleCombatPrayer('p_steel');
        else if (e.code === 'KeyN') openModal('wiki');
        else if (e.code === 'KeyK') openModal('quests');
        else if (e.code === 'KeyG') {
          if (isPlayerInTown()) openModal('forge');
          else showToast('Blacksmith Forge can only be used inside Towns & Castle Cities!', 2400);
        }
        else if (e.code === 'KeyM') openModal('map');
        else if (e.code === 'KeyT') openModal('talents');
        else if (e.code === 'KeyB') openModal('bestiary');
        else if (e.code === 'KeyU') openModal('realms');
      });
      window.addEventListener('keyup', function (e) {
        keys[e.code] = false;
        if (e.code === 'KeyC') { state.blocking = false; blockBtn.classList.remove('active'); }
      });

      window.addEventListener('resize', function () { if (renderer && camera) initRendererAndCameraSafe(); });
    }

    /* ==================== START & BOOTSTRAP ==================== */
    function startGame() {
      if (state.running) return;
      if (!scene || !camera || !renderer) { showToast('World still loading…'); return; }
      state.running = true;
      state.discoveredWaystones['haven'] = true;
      document.getElementById('title-screen').style.display = 'none';
      document.getElementById('hud').style.display = 'block';
      document.getElementById('crosshair').style.display = 'block';
      playerPos.x = 0; playerPos.z = 7.5; playerPos.y = getTerrainHeight(0, 7.5) + 1.75;
      camYaw = 0; camPitch = -0.05;
      camera.rotation.order = 'YXZ';
      camera.rotation.z = 0;
      if (heroCtrl && heroCtrl.group) heroCtrl.group.visible = (state.cameraMode !== 'first');
      if (weaponRig) weaponRig.visible = (state.cameraMode === 'first');
      recomputeBuffs();
      ensureDailyTrials();
      lastNightState = isNightTime();
      nextSystemGateAt = animTime + 420 + Math.random() * 120;
      state.hp = state.maxHp; state.mp = state.maxMp; state.prayer = state.maxPrayer;
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      updateHUD();
    }

    var lastTitleDrawAt = 0;
    function loop(now) {
      if (!state.running && lastTitleDrawAt && (now - lastTitleDrawAt) < 42) {
        requestAnimationFrame(loop);
        return;
      }
      if (!state.running) lastTitleDrawAt = now;
      var dt = lastFrameAt ? Math.min(0.05, (now - lastFrameAt) / 1000) : 0.016;
      lastFrameAt = now;
      updateGame(dt);
      requestAnimationFrame(loop);
    }

    function bootWhenThreeReady(attempt) {
      var tries = attempt || 0;
      var statusEl = document.getElementById('boot-status');
      var playBtn = document.getElementById('play-btn');

      if (typeof window.THREE === 'object' && window.THREE.WebGLRenderer) {
        try {
          loadGame();
          recomputeBuffs();
          state.hp = state.maxHp; state.mp = state.maxMp; state.prayer = state.maxPrayer;
          initScene();
          bindControls();
          playBtn.disabled = false;
          playBtn.onclick = startGame;
          playBtn.addEventListener('touchend', function (e) {
            if (!playBtn.disabled && !state.running) {
              e.preventDefault();
              startGame();
            }
          });
          if (statusEl) statusEl.textContent = 'Ready — Tap PLAY to enter!';
          lastFrameAt = performance.now();
          requestAnimationFrame(loop);
        } catch (err) {
          playBtn.disabled = true;
          var msg = '3D engine init error: ' + (err && err.message ? err.message : String(err));
          if (statusEl) statusEl.textContent = msg;
          if (window.__cbReportError) window.__cbReportError(msg);
        }
        return;
      }

      if (tries >= 120) {
        playBtn.disabled = true;
        if (statusEl) statusEl.textContent = 'Three.js CDN timed out. Check connection & reload.';
        if (window.__cbReportError) window.__cbReportError('Three.js failed to load from CDN after 12 seconds.');
        return;
      }

      playBtn.disabled = true;
      if (statusEl && tries > 5) statusEl.textContent = 'Waiting for Three.js CDN… (' + Math.ceil(tries / 10) + 's)';
      setTimeout(function () { bootWhenThreeReady(tries + 1); }, 100);
    }

    bootWhenThreeReady(0);
