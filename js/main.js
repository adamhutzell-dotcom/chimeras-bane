    'use strict';

    /* ==================== CORE CONSTANTS & PURE DATA ==================== */
    var WORLD_HALF = 1440;
    var SAVE_KEY = 'chimeras_bane_save_v3';
    var VILLAGE_SAFE_R = 22;
    var TREE_COUNT = 84;
    var NODE_COUNT = 24;
    var MONSTER_COUNT = 42;
    var PICKUP_RANGE = 5.0;

    var REALMS = [
      { id: 0, name: 'Emerald Meadows',  minLv: 1,  sky: '#7aa9cf', fog: '#b5c8d1', ground: '#4e5f34', groundAlt: '#3f4e2a', tree: '#3b4d27', trunk: '#4b3726', accent: '#c9b468', archPool: ['treant','wolf','boar','goblin','spider'] },
      { id: 1, name: 'Whispering Pines', minLv: 5,  sky: '#6ca6c1', fog: '#94bccf', ground: '#3e6e48', groundAlt: '#335c3b', tree: '#1d5336', trunk: '#533522', accent: '#80e5ff', archPool: ['wolf','boar','spider','goblin','treant','werewolf'] },
      { id: 2, name: 'Sunscorch Dunes',  minLv: 10, sky: '#ffbe76', fog: '#f5cfa0', ground: '#d4a359', groundAlt: '#bc8d47', tree: '#7f8c39', trunk: '#7d5b34', accent: '#ff7b00', archPool: ['spider','skeleton','orc','boar','gargoyle','wyvern'] },
      { id: 3, name: 'Frostfang Peaks',  minLv: 16, sky: '#9fc5e8', fog: '#c8dff2', ground: '#d7e6f5', groundAlt: '#b8cfe6', tree: '#3b6d7c', trunk: '#4f4038', accent: '#00f6ff', archPool: ['wolf','werewolf','golem','minotaur','gargoyle','wyvern'] },
      { id: 4, name: 'Ashen Caldera',    minLv: 22, sky: '#593330', fog: '#7c453e', ground: '#4a3d3c', groundAlt: '#382d2d', tree: '#5e2f28', trunk: '#261e1d', accent: '#ff5226', archPool: ['orc','golem','wyvern','minotaur','abyssal','chimera'] },
      { id: 5, name: 'Sunken Marsh',     minLv: 28, sky: '#4b6e68', fog: '#66887f', ground: '#465e46', groundAlt: '#354935', tree: '#2f5946', trunk: '#423828', accent: '#7cffb2', archPool: ['treant','spider','skeleton','werewolf','boar','chimera'] },
      { id: 6, name: 'Crystal Caverns',  minLv: 35, sky: '#2f2957', fog: '#483e7a', ground: '#4f487a', groundAlt: '#3d3763', tree: '#69c2ff', trunk: '#3a345c', accent: '#ff66f0', archPool: ['gargoyle','golem','spider','skeleton','wyvern','chimera'] },
      { id: 7, name: 'Stormspire Ridge', minLv: 42, sky: '#34495e', fog: '#526c84', ground: '#5a6b7c', groundAlt: '#485766', tree: '#2d566d', trunk: '#3d3a3a', accent: '#6be7ff', archPool: ['gargoyle','golem','werewolf','abyssal','wyvern','chimera'] },
      { id: 8, name: 'Voidrift Wastes',  minLv: 50, sky: '#1e1033', fog: '#321a52', ground: '#38244f', groundAlt: '#2b1a3d', tree: '#9c27b0', trunk: '#20132e', accent: '#ff2bd6', archPool: ['abyssal','minotaur','orc','skeleton','wyvern','chimera'] },
      { id: 9, name: 'Astral Sanctum',   minLv: 60, sky: '#141338', fog: '#242263', ground: '#2c316e', groundAlt: '#212557', tree: '#56e2ff', trunk: '#4f3b8f', accent: '#ffe66d', archPool: ['abyssal','golem','gargoyle','wyvern','minotaur','chimera'] }
    ];

    var SLOT_DEFS = [
      { id: 'weapon', label: 'Weapon', icon: '⚔️', base: { atk: 6 } },
      { id: 'shield', label: 'Shield', icon: '🛡️', base: { armor: 4 } },
      { id: 'helmet', label: 'Helmet', icon: '🪖', base: { armor: 3, maxHp: 12 } },
      { id: 'armor',  label: 'Armor',  icon: '🧥', base: { armor: 5, maxHp: 22 } },
      { id: 'gloves', label: 'Gloves', icon: '🧤', base: { atk: 2, critChance: 2 } },
      { id: 'boots',  label: 'Boots',  icon: '👢', base: { armor: 2, moveSpeed: 3 } },
      { id: 'ring',   label: 'Ring',   icon: '💍', base: { maxMp: 10, spellPower: 4 } },
      { id: 'amulet', label: 'Amulet', icon: '📿', base: { maxHp: 14, critDmg: 6 } }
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
      { id: 'treant',   label: 'Elder Treant',     baseHex: '#4b6b3a', hp: 1.15, atk: 0.8,  speed: 3.4, scale: 0.96, fightStyle: 'slam' },
      { id: 'wolf',     label: 'Dire Wolf',        baseHex: '#656a72', hp: 1.1,  atk: 1.15, speed: 5.8, scale: 1.0,  fightStyle: 'charge' },
      { id: 'goblin',   label: 'Goblin Raider',    baseHex: '#546835', hp: 1.05, atk: 1.0,  speed: 4.8, scale: 0.95, fightStyle: 'skirmish' },
      { id: 'orc',      label: 'Orc Berserker',    baseHex: '#425729', hp: 1.55, atk: 1.35, speed: 4.1, scale: 1.25, fightStyle: 'slam' },
      { id: 'spider',   label: 'Dread Spider',     baseHex: '#3d3540', hp: 1.08, atk: 1.12, speed: 5.1, scale: 1.05, fightStyle: 'venom' },
      { id: 'skeleton', label: 'Skeleton Knight',  baseHex: '#c8bfa8', hp: 1.15, atk: 1.15, speed: 4.3, scale: 1.05, fightStyle: 'duelist' },
      { id: 'gargoyle', label: 'Stone Gargoyle',   baseHex: '#52657a', hp: 1.35, atk: 1.22, speed: 4.4, scale: 1.12, fightStyle: 'venom' },
      { id: 'boar',     label: 'Razorback Boar',   baseHex: '#664733', hp: 1.25, atk: 1.08, speed: 5.0, scale: 1.0,  fightStyle: 'charge' },
      { id: 'golem',    label: 'Runic Golem',      baseHex: '#645f59', hp: 2.1,  atk: 1.35, speed: 3.1, scale: 1.45, fightStyle: 'slam' },
      { id: 'abyssal',  label: 'Abyssal Knight',   baseHex: '#4f243c', hp: 1.65, atk: 1.45, speed: 4.8, scale: 1.18, fightStyle: 'duelist' },
      { id: 'wyvern',   label: 'Crimson Wyvern',   baseHex: '#8c3b2b', hp: 1.85, atk: 1.55, speed: 5.0, scale: 1.35, fightStyle: 'dragon' },
      { id: 'minotaur', label: 'Horned Minotaur',  baseHex: '#69391e', hp: 2.0,  atk: 1.5,  speed: 4.2, scale: 1.5,  fightStyle: 'charge' },
      { id: 'werewolf', label: 'Shadow Werewolf',  baseHex: '#454857', hp: 1.45, atk: 1.38, speed: 5.6, scale: 1.15, fightStyle: 'skirmish' },
      { id: 'chimera',  label: 'Dread Chimera',    baseHex: '#6b3848', hp: 3.2,  atk: 1.85, speed: 4.6, scale: 1.7,  fightStyle: 'dragon' }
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

    /* Build exactly 320 BESTIARY entries across 14 archetypes (pure JS, no THREE.) */
    var BESTIARY = (function () {
      var list = [];
      var idx = 0;
      for (var a = 0; a < ARCHETYPES.length; a++) {
        var arch = ARCHETYPES[a];
        var count = a < 12 ? 23 : 22; // 12*23 + 2*22 = 320 exact
        for (var v = 0; v < count; v++) {
          var realmIdx = Math.min(9, Math.floor((v / count) * 10));
          var isBoss = (v === count - 1) || (arch.id === 'chimera' && v % 4 === 3);
          var lv = Math.max(1, REALMS[realmIdx].minLv + (v % 5) + (isBoss ? 3 : 0));
          var tint = 0.72 + ((v * 17 + a * 31) % 52) / 100;
          var rPrefs = REALM_BESTIARY_PREFIXES[realmIdx] || REALM_BESTIARY_PREFIXES[0];
          var pref = rPrefs[(v + a) % rPrefs.length];
          list.push({
            id: 'm_' + idx,
            name: (isBoss ? '👑 ' : '') + pref + ' ' + arch.label,
            archetype: arch.id,
            fightStyle: arch.fightStyle || 'skirmish',
            realm: realmIdx,
            level: lv,
            boss: isBoss,
            color: tintHexStr(arch.baseHex, tint),
            temperament: pickMonsterTemperament(arch.id, isBoss, idx + 7),
            maxHp: Math.round((42 + lv * 22) * arch.hp * (isBoss ? 2.4 : 1)),
            atk: Math.round((5 + lv * 2.4) * arch.atk * (isBoss ? 1.45 : 1)),
            speed: arch.speed,
            scale: arch.scale * (isBoss ? 1.28 : 1),
            xp: Math.round((24 + lv * 10) * (isBoss ? 3.2 : 1)),
            gold: Math.round((9 + lv * 4) * (isBoss ? 3.5 : 1))
          });
          idx++;
        }
      }
      return list;
    })();

    /* 25 Distinct Live Talent Buffs across 8 Categories -> exactly 1,632 nodes */
    var TALENT_CATS = ['Offense', 'Defense', 'Sustain', 'Arcane', 'Mobility', 'Gathering', 'Economy', 'Luck & Boss'];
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
      { key: 'potPower',   label: 'Potion Power',    cat: 'Sustain',     unit: '%', step: 4,   icon: '🧪' },
      { key: 'maxMp',      label: 'Max Mana',        cat: 'Arcane',      unit: '',  step: 10,  icon: '🔮' },
      { key: 'mpRegen',    label: 'Mana Regen/s',    cat: 'Arcane',      unit: '',  step: 0.5, icon: '💧' },
      { key: 'spellPower', label: 'Spell Power',     cat: 'Arcane',      unit: '%', step: 3,   icon: '✨' },
      { key: 'cdr',        label: 'Cooldown Cut',    cat: 'Arcane',      unit: '%', step: 1.2, icon: '⏱️' },
      { key: 'manaSave',   label: 'Mana Savings',    cat: 'Arcane',      unit: '%', step: 1.2, icon: '🌙' },
      { key: 'moveSpeed',  label: 'Move Speed',      cat: 'Mobility',    unit: '%', step: 1.5, icon: '👟' },
      { key: 'jumpBoost',  label: 'Jump Boost',      cat: 'Mobility',    unit: '%', step: 2.5, icon: '🦘' },
      { key: 'woodYield',  label: 'Wood Yield',      cat: 'Gathering',   unit: '%', step: 5,   icon: '🪓' },
      { key: 'goldFind',   label: 'Gold Find',       cat: 'Economy',     unit: '%', step: 4,   icon: '🪙' },
      { key: 'xpGain',     label: 'XP Gain',         cat: 'Economy',     unit: '%', step: 3,   icon: '📈' },
      { key: 'bossDmg',    label: 'Boss Damage',     cat: 'Luck & Boss', unit: '%', step: 3.5, icon: '👑' },
      { key: 'lootLuck',   label: 'Loot Luck',       cat: 'Luck & Boss', unit: '%', step: 3,   icon: '🍀' }
    ];

    var TALENT_NODES = (function () {
      var nodes = [];
      for (var i = 0; i < BUFF_DEFS.length; i++) {
        var b = BUFF_DEFS[i];
        var cnt = i < 7 ? 66 : 65; // 7*66 + 18*65 = 1,632 exact nodes
        for (var t = 1; t <= cnt; t++) {
          var mult = t % 10 === 0 ? 2 : 1;
          var val = +(b.step * mult).toFixed(2);
          nodes.push({
            id: 't_' + b.key + '_' + t,
            key: b.key,
            cat: b.cat,
            icon: b.icon,
            name: b.label + ' ' + (mult === 2 ? '★' : '') + 'T' + t,
            label: b.label,
            unit: b.unit,
            value: val,
            cost: mult === 2 ? 2 : 1,
            tier: t
          });
        }
      }
      return nodes;
    })();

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
        { uid: 'start_sword', name: 'Iron Broadsword', slot: 'weapon', rarity: 'common', level: 1, stats: { atk: 6 } },
        { uid: 'start_shield', name: 'Oak Buckler', slot: 'shield', rarity: 'common', level: 1, stats: { armor: 4 } },
        { uid: 'start_axe', name: 'Steel Battleaxe', slot: 'weapon', rarity: 'uncommon', level: 1, stats: { atk: 9, woodYield: 12 } },
        { uid: 'start_wand', name: 'Apprentice Wand', slot: 'weapon', rarity: 'uncommon', level: 1, stats: { atk: 7, spellPower: 14, maxMp: 12 } }
      ];
    }

    var state = {
      running: false,
      realm: 0,
      maxRealmUnlocked: 0,
      level: 1,
      xp: 0,
      xpToNext: 80,
      gold: 25,
      wood: 0,
      ore: 0,
      potions: 3,
      tp: 2,
      hp: 120,
      maxHp: 120,
      mp: 60,
      maxMp: 60,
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
      skills: { mining: { level: 1, xp: 0 }, woodcutting: { level: 1, xp: 0 }, smithing: { level: 1, xp: 0 } },
      cameraMode: 'third',
      discoveredWaystones: {},
      inventory: makeStarterItems(),
      equipped: { weapon: 'start_sword', shield: 'start_shield', helmet: null, armor: null, gloves: null, boots: null, ring: null, amulet: null },
      talents: {},
      bestiaryKills: {},
      uidCounter: 100
    };

    var buffs = {};
    var talentCat = 'All Buffs';
    var talentSearch = '';
    var talentResetConfirmUntil = 0;
    var activeModal = null;

    /* Three.js globals initialized only inside initScene() */
    var scene = null, camera = null, renderer = null, toonGrad = null, inkMat = null;
    var worldGroup = null, weaponRig = null, swordMesh = null, swordBladeMat = null, shieldGroup = null, shieldMat = null;
    var weaponRigSetVisuals = null, weaponGlbMats = [], shieldGlbMats = [], rigBase = null;
    var slashArcMesh = null, slashArcMat = null;
    var heroCtrl = null, activeStreamedWorld = null;
    var trees = [], gatherNodes = [], monsters = [], guards = [], shadowAllies = [], telegraphs = [], activeRaid = null;
    var groundDrops = [], projectiles = [], particles = [], vfxEffects = [], landmarks = [];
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

    /* Input states */
    var keys = {};
    var joyTouchId = null, joyOrigin = { x: 0, y: 0 }, joyVec = { x: 0, y: 0 };
    var lookTouchId = null, lookLast = { x: 0, y: 0 };
    var mouseLooking = false;
    var blockTouchIds = new Set();

    /* ==================== UTILITY HELPERS ==================== */
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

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

    function advanceQuest(key, amt, optRealm) {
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
        if (rw.gold) state.gold += rw.gold;
        if (rw.tp) state.tp += rw.tp;
        if (rw.potions) state.potions += rw.potions;
        var rankOrder = ['E', 'D', 'C', 'B', 'A', 'S', 'M'];
        if (q.rankReward && rankOrder.indexOf(q.rankReward) > rankOrder.indexOf(state.rank)) {
          state.rank = q.rankReward;
        }
        state.questIdx += 1;
        state.questProg = {};
        playTone(587, 0.16, 'triangle', 0.08);
        setTimeout(function () { playTone(880, 0.25, 'triangle', 0.09); }, 130);
        showToast('Quest Complete! Ascended to ' + (RS.getRankInfo(state.rank).title) + '!', 3200);
        checkLevelUp();
        recomputeBuffs();
        saveGame();
      }
    }

    function playTone(freq, dur, type, vol) {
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
      var f = document.getElementById('damage-flash');
      if (!f) return;
      f.style.opacity = '1';
      setTimeout(function () { f.style.opacity = '0'; }, 140);
    }

    function getCosmicColorHex(t) {
      var len = COSMIC_PALETTE.length;
      var scaled = ((t % 1) + 1) % 1 * len;
      var i = Math.floor(scaled) % len;
      var j = (i + 1) % len;
      var f = scaled - Math.floor(scaled);
      var a = COSMIC_PALETTE[i], b = COSMIC_PALETTE[j];
      var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
      var br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
      var r = Math.round(ar + (br - ar) * f);
      var g = Math.round(ag + (bg - ag) * f);
      var bl = Math.round(ab + (bb - ab) * f);
      return (r << 16) | (g << 8) | bl;
    }

    /* ==================== SAVE / LOAD ==================== */
    function saveGame() {
      try {
        var payload = {
          realm: state.realm, maxRealmUnlocked: state.maxRealmUnlocked,
          level: state.level, xp: state.xp, xpToNext: state.xpToNext,
          gold: state.gold, wood: state.wood, ore: state.ore, potions: state.potions, tp: state.tp,
          rank: state.rank, questIdx: state.questIdx, questProg: state.questProg,
          shadowCharges: state.shadowCharges, skills: state.skills,
          cameraMode: state.cameraMode, discoveredWaystones: state.discoveredWaystones,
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
        ['realm','maxRealmUnlocked','level','xp','xpToNext','gold','wood','ore','potions','tp','uidCounter','questIdx','shadowCharges'].forEach(function (k) {
          if (typeof d[k] === 'number' && isFinite(d[k])) state[k] = d[k];
        });
        if (typeof d.rank === 'string') state.rank = d.rank;
        if (typeof d.cameraMode === 'string') state.cameraMode = d.cameraMode;
        if (d.questProg && typeof d.questProg === 'object') state.questProg = d.questProg;
        if (d.skills && typeof d.skills === 'object') {
          state.skills = Object.assign({ mining: { level: 1, xp: 0 }, woodcutting: { level: 1, xp: 0 }, smithing: { level: 1, xp: 0 } }, d.skills);
        }
        if (d.discoveredWaystones && typeof d.discoveredWaystones === 'object') state.discoveredWaystones = d.discoveredWaystones;
        if (Array.isArray(d.inventory) && d.inventory.length) state.inventory = d.inventory;
        if (d.equipped && typeof d.equipped === 'object') state.equipped = Object.assign({}, state.equipped, d.equipped);
        if (d.talents && typeof d.talents === 'object') state.talents = d.talents;
        if (d.bestiaryKills && typeof d.bestiaryKills === 'object') state.bestiaryKills = d.bestiaryKills;
      } catch (_) {}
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
      var out = {
        atk: 8 + state.level * 2, critChance: 6, critDmg: 50, atkSpeed: 0, reach: 0,
        armor: 2 + Math.floor(state.level * 0.6), blockGuard: 45, dodge: 0, thorns: 0,
        maxHp: 110 + state.level * 18, hpRegen: 0.6, lifesteal: 0, potPower: 0,
        maxMp: 55 + state.level * 6, mpRegen: 2.2, spellPower: 0, cdr: 0, manaSave: 0,
        moveSpeed: 0, jumpBoost: 0, woodYield: 0, goldFind: 0, xpGain: 0,
        bossDmg: 0, lootLuck: 0
      };
      for (var s = 0; s < SLOT_DEFS.length; s++) {
        var it = getEquippedItem(SLOT_DEFS[s].id);
        if (!it || !it.stats) continue;
        Object.keys(it.stats).forEach(function (k) { if (out[k] !== undefined) out[k] += it.stats[k]; });
      }
      for (var i = 0; i < TALENT_NODES.length; i++) {
        var n = TALENT_NODES[i];
        if (state.talents[n.id]) out[n.key] += n.value;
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
      buffs = out;
      state.maxHp = Math.round(out.maxHp);
      state.maxMp = Math.round(out.maxMp);
      state.hp = Math.min(state.hp, state.maxHp);
      state.mp = Math.min(state.mp, state.maxMp);
    }

    function checkLevelUp() {
      var leveled = false;
      while (state.xp >= state.xpToNext) {
        state.xp -= state.xpToNext;
        state.level += 1;
        state.tp += 2;
        state.xpToNext = Math.floor(80 * Math.pow(state.level, 1.38));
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
        playTone(523, 0.14, 'triangle', 0.08);
        setTimeout(function () { playTone(659, 0.16, 'triangle', 0.08); }, 110);
        setTimeout(function () { playTone(784, 0.25, 'triangle', 0.09); }, 230);
        showToast('LEVEL UP! Lv ' + state.level + ' (+2 TP)', 2500);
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

    function pickRarity(isBoss) {
      var luck = (buffs.lootLuck || 0) * 0.003;
      var roll = Math.random();
      if (isBoss) {
        if (roll < 0.09 + luck * 0.6) return 'cosmic';
        if (roll < 0.24 + luck) return 'mythic';
        if (roll < 0.48 + luck) return 'legendary';
        if (roll < 0.78) return 'epic';
        return 'rare';
      }
      if (roll < 0.018 + luck * 0.35) return 'cosmic';
      if (roll < 0.055 + luck * 0.7) return 'mythic';
      if (roll < 0.13 + luck) return 'legendary';
      if (roll < 0.26 + luck) return 'epic';
      if (roll < 0.46) return 'rare';
      if (roll < 0.72) return 'uncommon';
      return 'common';
    }

    var WEAPON_VARIANTS = ['Broadsword', 'Longsword', 'Claymore', 'Arcane Wand', 'Crystal Staff', 'Battleaxe', 'Elven Dagger', 'Magic Saber'];
    var SHIELD_VARIANTS = ['Round Shield', 'Steel Buckler', 'Norman Kite Shield', 'Heater Shield'];
    var HELM_VARIANTS = ['Knight Helmet', 'Great Helm', 'War Crown'];

    function rollLootDrop(monsterDef) {
      var isBoss = !!(monsterDef && monsterDef.boss);
      var lv = monsterDef ? monsterDef.level : state.level;
      if (!isBoss && Math.random() < 0.28) {
        return { kind: 'potion', name: 'Health Potion', rarity: 'uncommon', count: 1 + (Math.random() < 0.25 ? 1 : 0) };
      } else {
        var rarity = pickRarity(isBoss);
        var slotDef = SLOT_DEFS[Math.floor(Math.random() * SLOT_DEFS.length)];
        var mult = RARITY_MULT[rarity] * (1 + lv * 0.12);
        var stats = {};
        Object.keys(slotDef.base).forEach(function (k) {
          stats[k] = Math.max(1, Math.round(slotDef.base[k] * mult * (0.9 + Math.random() * 0.25)));
        });
        var label = slotDef.label;
        if (slotDef.id === 'weapon') {
          label = WEAPON_VARIANTS[Math.floor(Math.random() * WEAPON_VARIANTS.length)];
          if (label.indexOf('Wand') !== -1 || label.indexOf('Staff') !== -1) {
            stats.spellPower = (stats.spellPower || 0) + Math.max(6, Math.round(8 * RARITY_MULT[rarity]));
            stats.maxMp = (stats.maxMp || 0) + Math.max(6, Math.round(6 * RARITY_MULT[rarity]));
          } else if (label.indexOf('Axe') !== -1) {
            stats.woodYield = (stats.woodYield || 0) + Math.max(8, Math.round(6 * RARITY_MULT[rarity]));
          } else if (label.indexOf('Dagger') !== -1) {
            stats.critChance = (stats.critChance || 0) + Math.max(2, Math.round(2 * RARITY_MULT[rarity]));
          }
        } else if (slotDef.id === 'shield') {
          label = SHIELD_VARIANTS[Math.floor(Math.random() * SHIELD_VARIANTS.length)];
        } else if (slotDef.id === 'helmet') {
          label = HELM_VARIANTS[Math.floor(Math.random() * HELM_VARIANTS.length)];
        }
        if (rarity === 'cosmic' || rarity === 'mythic' || rarity === 'legendary') {
          var bonusKey = BUFF_DEFS[Math.floor(Math.random() * BUFF_DEFS.length)].key;
          stats[bonusKey] = (stats[bonusKey] || 0) + Math.max(2, Math.round(2 * RARITY_MULT[rarity]));
        }
        var adjs = GEAR_ADJS[rarity] || ['Fine'];
        var item = {
          uid: 'it_' + (++state.uidCounter) + '_' + Date.now().toString(36).slice(-3),
          kind: 'gear',
          name: adjs[Math.floor(Math.random() * adjs.length)] + ' ' + label,
          slot: slotDef.id,
          rarity: rarity,
          level: lv,
          stats: stats
        };
        return item;
      }
    }

    function killMonster(m) {
      if (!m || m.dead) return;
      m.dead = true;
      m.provoked = false;
      m.slowTimer = 0;
      m.telegraph = null;
      m.respawnTimer = m.raidGateId ? 999999 : (m.def.boss ? 28 : 16);
      if (m.group) m.group.visible = false;
      if (targetMonster === m) targetMonster = null;

      var xpGain = Math.round(m.def.xp * (1 + (buffs.xpGain || 0) / 100));
      var goldGain = Math.round(m.def.gold * (1 + (buffs.goldFind || 0) / 100));
      state.xp += xpGain;
      state.gold += goldGain;
      state.bestiaryKills[m.def.id] = (state.bestiaryKills[m.def.id] || 0) + 1;
      spawnFloatText('+' + xpGain + ' XP  +' + goldGain + 'g', '#ffe06b');
      checkLevelUp();

      advanceQuest('kill', 1, state.realm);
      advanceQuest('realmKill', 1, state.realm);
      if (m.def.boss) {
        advanceQuest('bossKill', 1, state.realm);
        state.shadowCharges = Math.min(5, (state.shadowCharges || 0) + 1);
        showToast('Shadow Essence +1! Press ARISE (Q) to summon.', 2400);
      }

      if (m.raidGateId && activeRaid && activeRaid.id === m.raidGateId) {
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
            var rBonusXp = Math.round(120 * (1 + state.realm * 0.9));
            var rBonusGold = Math.round(55 * (1 + state.realm * 0.8));
            state.xp += rBonusXp; state.gold += rBonusGold;
            state.shadowCharges = Math.min(5, (state.shadowCharges || 0) + 2);
            showToast('RAID GATE CLEARED! +' + rBonusXp + ' XP, +' + rBonusGold + 'g, +2 Shadow Charges!', 3400);
            spawnFloatText('GATE CLEARED!', '#38bdf8');
            advanceQuest('gate', 1, state.realm);
            checkLevelUp();
            activeRaid = null;
          }
        }
      }

      var drops = m.def.boss ? 2 : (Math.random() < clamp(0.76 + (buffs.lootLuck || 0) * 0.004, 0, 1) ? 1 : 0);
      for (var i = 0; i < drops; i++) {
        var it = rollLootDrop(m.def);
        if (it) spawnGroundLoot(it, m.group.position.x, m.group.position.z);
      }
      if (m.def.boss && Math.random() < 0.7) {
        spawnGroundLoot({ kind: 'potion', name: 'Health Potion', rarity: 'rare', count: 2 }, m.group.position.x, m.group.position.z);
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
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 900 ? 1.35 : 1.75));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
        if (THREE.ACESFilmicToneMapping) {
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.08;
        }
        canvas.addEventListener('webglcontextlost', function (e) {
          e.preventDefault();
          if (window.__cbReportError) window.__cbReportError('WebGL context lost — waiting to restore…');
        });
        canvas.addEventListener('webglcontextrestored', function () {
          initRendererAndCameraSafe();
        });
      }
      renderer.setSize(w, h, false);

      if (!camera) {
        camera = new THREE.PerspectiveCamera(65, w / h, 0.1, 1800);
      } else {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      // Lock horizon strictly upright
      camera.rotation.order = 'YXZ';
      camera.rotation.z = 0;
      frameWeaponRig();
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
      if (drop.item.kind === 'potion') {
        state.potions += drop.item.count || 1;
        showToast('Picked up +' + (drop.item.count || 1) + ' Health Potion');
      } else {
        state.inventory.push(drop.item);
        showToast('Picked up ' + drop.item.name + '!');
      }
      playTone(720, 0.12, 'triangle', 0.06);
      if (drop.labelEl && drop.labelEl.parentNode) drop.labelEl.parentNode.removeChild(drop.labelEl);
      worldGroup.remove(drop.group);
      groundDrops = groundDrops.filter(function (d) { return d !== drop; });
      saveGame();
      updateHUD();
    }

    /* ==================== REALM / WORLD BUILDER ==================== */
    var skyDomeGroup = null;

    function clearWorld() {
      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }
      groundDrops.forEach(function (d) {
        if (d.labelEl && d.labelEl.parentNode) d.labelEl.parentNode.removeChild(d.labelEl);
      });
      trees = []; gatherNodes = []; monsters = []; guards = []; shadowAllies = []; telegraphs = [];
      activeRaid = null; activeStreamedWorld = null; skyDomeGroup = null;
      groundDrops = []; projectiles = []; particles = []; vfxEffects = []; landmarks = [];
      portalMesh = null; buyerNpc = null; blacksmithNpc = null; waterMat = null;
      targetMonster = null; nearestLoot = null; nearestInteract = null;
      poolLights.flashTimer = 0;
      if (poolLights.flash) poolLights.flash.intensity = 0;
      var ll = document.getElementById('loot-labels'); if (ll) ll.textContent = '';
    }

    function buildGrassTuftClusterGeo() {
      var positions = [
        -0.42, 0, 0,  0.42, 0, 0,  0.42, 0.68, 0,  -0.42, 0.68, 0,
        0, 0, -0.42,  0, 0, 0.42,  0, 0.68, 0.42,  0, 0.68, -0.42
      ];
      var uvs = [
        0, 0,  1, 0,  1, 1,  0, 1,
        0, 0,  1, 0,  1, 1,  0, 1
      ];
      var indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7];
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }

    function spawnMonsterInstance(def, mx, mz, opts) {
      opts = opts || {};
      var waterLv = (window.WorldEngine && window.WorldEngine.getWaterLevel) ? window.WorldEngine.getWaterLevel(state.realm) : -0.3;
      var my = getTerrainHeight(mx, mz);
      if (my < waterLv + 0.35) {
        mx += 14; mz += 12;
        my = getTerrainHeight(mx, mz);
      }
      var hpMult = opts.hpMult || 1;
      var atkMult = opts.atkMult || 1;
      var scaledDef = (hpMult === 1 && atkMult === 1 && !opts.scaleMult && !opts.boss)
        ? def
        : Object.assign({}, def, {
            maxHp: Math.round(def.maxHp * hpMult),
            atk: Math.round(def.atk * atkMult),
            boss: opts.boss || def.boss,
            temperament: opts.provoked ? 'hostile' : def.temperament,
            scale: def.scale * (opts.scaleMult || 1)
          });
      var mg = buildMonsterMesh(scaledDef);
      mg.position.set(mx, my, mz);
      worldGroup.add(mg);
      var mObj = {
        def: scaledDef, group: mg, hp: scaledDef.maxHp, maxHp: scaledDef.maxHp,
        homeX: mx, homeZ: mz, wanderX: mx, wanderZ: mz, wanderTimer: 1 + Math.random() * 3,
        dead: false, provoked: !!opts.provoked, slowTimer: 0, stunTimer: 0,
        attackTimer: 0.9 + Math.random(), specialTimer: 3.2 + Math.random() * 4.5,
        respawnTimer: 0, hitFlash: 0, moving: false,
        raidGateId: opts.raidGateId || null,
        pendingTelegraph: null
      };
      monsters.push(mObj);
      return mObj;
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
      if (activeRaid) {
        showToast('Finish your active Raid Gate wave first!', 2200);
        return;
      }
      activeRaid = { id: gate.def.id, gate: gate, stage: 1 };
      var pool = BESTIARY.filter(function (b) { return b.realm === state.realm; });
      if (!pool.length) pool = BESTIARY.slice(0, 20);
      for (var k = 0; k < 3; k++) {
        var ang = (k / 3) * Math.PI * 2;
        var def = pool[(k * 4 + 2) % pool.length];
        spawnMonsterInstance(def, gate.def.x + Math.cos(ang) * 7.5, gate.def.z + Math.sin(ang) * 7.5, {
          hpMult: 1.3, atkMult: 1.15, provoked: true, raidGateId: gate.def.id
        });
      }
      spawnPainterlyBurst(gate.def.x, getTerrainHeight(gate.def.x, gate.def.z) + 2.0, gate.def.z, gate.def.red ? '#ef4444' : '#38bdf8', 18, 2.8);
      playTone(195, 0.25, 'sawtooth', 0.08);
      showToast('RAID GATE BREACHED (' + gate.def.rank + ') — Defeat the Vanguard!', 3000);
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

          if (realm.id <= 3 && THREE.ImageLoader && THREE.EquirectangularReflectionMapping) {
            var activeWG = worldGroup;
            var il = new THREE.ImageLoader();
            il.load('assets/ph/sky/sunset.jpg', function (img) {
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

      // Build 144x Large Chunk-Streamed Open World (Rivers, Bridges, Villages, Ores, Volcanos, Raid Gates)
      if (window.WorldEngine && window.WorldEngine.createStreamedWorld) {
        activeStreamedWorld = window.WorldEngine.createStreamedWorld(worldGroup, realm, {
          grassUniforms: grassUniforms,
          landmarks: landmarks,
          buildTuftGeo: buildGrassTuftClusterGeo
        });
        trees = activeStreamedWorld.activeChunkTrees;
      } else {
        // Fallback single-mesh terrain if WorldEngine unavailable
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

        // Two cozy timber-frame cottages
        [[-10.5, -7.2, 0.48], [10.8, -8.2, -0.45]].forEach(function (c) {
          if (OM && OM.buildOrganicCottage) worldGroup.add(OM.buildOrganicCottage(c[0], c[1], c[2]));
        });

        // Warm glowing village lantern posts
        if (OM && OM.buildLanternPost) {
          [[-4.8, -8.5], [4.8, -8.5], [-7.5, 4.5], [7.5, 4.5]].forEach(function (lp) {
            var lpost = OM.buildLanternPost(lp[0], lp[1]);
            worldGroup.add(lpost);
            lanternPosts.push(lpost);
          });
        }

        // Animated Merchant & Blacksmith NPCs
        if (OM && OM.buildTimberBuyerNpc) {
          buyerNpc = OM.buildTimberBuyerNpc();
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

        // Witcher-style Windmill on the western hillside & Split-rail Fences
        if (OM && OM.buildWindmill) {
          var mill = OM.buildWindmill(millX, millZ, 0.72);
          mill.position.y = getTerrainHeight(millX, millZ) - 0.15;
          worldGroup.add(mill);
          landmarks.push({ mesh: mill, kind: 'windmill' });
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
            var shoreRock = OM.buildOrganicBoulder(realm.groundAlt, 0.85 + (sb % 3) * 0.25, sb + 12.1);
            shoreRock.position.set(sbx, getTerrainHeight(sbx, sbz) + 0.1, sbz);
            shoreRock.rotation.y = sba;
            worldGroup.add(shoreRock);
          }
        }
      } else {
        // Patrol Guards guarding Frontier Outpost & Keep in Realms 1-9
        spawnGuardUnit([[-6, 6], [6, 6], [6, -5], [-6, -5]], 0);
        spawnGuardUnit([[234, -196], [246, -196], [246, -184], [234, -184]], 1);
      }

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

      // Hilltop Stone Watchtower near starting valley
      if (OM && OM.buildStoneWatchtower) {
        var tower = OM.buildStoneWatchtower(wtX, wtZ, state.realm * 0.8 + 2.4);
        tower.position.y = getTerrainHeight(wtX, wtZ) - 0.2;
        worldGroup.add(tower);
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

      // Spawn 42 Animated Legged Monsters distributed across near wilds (26-140m) and far regions (140-620m)
      var pool = BESTIARY.filter(function (b) { return b.realm === state.realm; });
      if (!pool.length) pool = BESTIARY.slice(0, 20);
      var pois = (window.WorldEngine && window.WorldEngine.getPoiSpecs) ? window.WorldEngine.getPoiSpecs(state.realm) : [];
      var bossPool = pool.filter(function (b) { return b.boss; });
      var primaryBoss = bossPool[0] || pool[pool.length - 1];

      for (var mIdx = 0; mIdx < MONSTER_COUNT; mIdx++) {
        var def = (mIdx === 0 || mIdx === 20 || mIdx === 35) ? (bossPool[mIdx % Math.max(1, bossPool.length)] || primaryBoss) : pool[mIdx % pool.length];
        var ma = (mIdx * 2.39996) + state.realm * 0.7;
        var mr = mIdx === 0 ? 44 : (mIdx < 22 ? (28 + ((mIdx * 13) % 105)) : (155 + ((mIdx * 37) % 460)));
        var mx = Math.cos(ma) * mr, mz = Math.sin(ma) * mr;
        for (var pi = 0; pi < pois.length; pi++) {
          if (Math.hypot(mx - pois[pi].x, mz - pois[pi].z) < pois[pi].r + 8) {
            mx += 24; mz += 18;
          }
        }
        spawnMonsterInstance(def, mx, mz, {});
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
      sunLight = new THREE.DirectionalLight(0xfff0d2, 1.32);
      sunLight.position.set(36, 44, 32);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 140;
      sunLight.shadow.camera.left = -28;
      sunLight.shadow.camera.right = 28;
      sunLight.shadow.camera.top = 28;
      sunLight.shadow.camera.bottom = -28;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.03;
      scene.add(sunLight);
      scene.add(sunLight.target);
      rimLight = new THREE.DirectionalLight(0x9fc2ea, 0.38);
      rimLight.position.set(-32, 24, -40);
      scene.add(rimLight);

      // Fixed pool of dynamic PointLights (prevents runtime shader recompilation stalls)
      poolLights.portal = new THREE.PointLight(0x88ccff, 1.35, 24, 1.8);
      poolLights.lanterns = [
        new THREE.PointLight(0xffa447, 1.25, 16, 1.8),
        new THREE.PointLight(0xffa447, 1.25, 16, 1.8)
      ];
      poolLights.flash = new THREE.PointLight(0xff8c42, 0, 18, 1.6);
      scene.add(poolLights.portal, poolLights.lanterns[0], poolLights.lanterns[1], poolLights.flash);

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
          onPeers: function (list) {
            var alive = new Set(list.map(function (p) { return p.id; }));
            remoteAvatars.forEach(function (av, id) {
              if (!alive.has(id)) { scene.remove(av); remoteAvatars.delete(id); }
            });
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

      playTone(state.slashType === 2 ? 245 : 190, 0.11, 'sawtooth', 0.055);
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
      playTone(145, 0.24, 'sawtooth', 0.08);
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
            m.group.position.x += (dx / d) * 2.4;
            m.group.position.z += (dz / d) * 2.4;
          }
          dealDamageToMonster(m, dmgBase, false);
          hitCount++;
        }
      }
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
      playerPos.x = clamp(playerPos.x + dx * 8.5, -WORLD_HALF + 6, WORLD_HALF - 6);
      playerPos.z = clamp(playerPos.z + dz * 8.5, -WORLD_HALF + 6, WORLD_HALF - 6);
      playerPos.y = Math.max(playerPos.y, getTerrainHeight(playerPos.x, playerPos.z) + 1.75);
      playTone(460, 0.14, 'triangle', 0.06);
      spawnFloatText('SHADOW STEP', '#818cf8');
    }

    function performArise() {
      if (!state.running) return;
      var RS = window.RpgSystems;
      var rankInfo = RS ? RS.getRankInfo(state.rank) : { maxShadows: 1, title: 'E-Rank Hunter' };
      var maxSh = rankInfo.maxShadows || 1;
      if (shadowAllies.length >= maxSh) {
        showToast('Shadow Army full (' + shadowAllies.length + '/' + maxSh + ' at ' + rankInfo.title + ')', 2200);
        return;
      }
      if ((state.shadowCharges || 0) <= 0) {
        showToast('No Shadow Essence! Clear Bosses or Raid Gates to recharge.', 2400);
        return;
      }
      state.shadowCharges -= 1;

      var pool = BESTIARY.filter(function (b) { return b.realm <= state.realm && (state.bestiaryKills[b.id] || 0) > 0; });
      var pick = pool.length ? pool[pool.length - 1] : (BESTIARY.find(function (b) { return b.archetype === 'skeleton'; }) || BESTIARY[0]);
      var OM = window.OrganicModels;
      var sx = playerPos.x + (Math.random() - 0.5) * 3.0;
      var sz = playerPos.z + (Math.random() - 0.5) * 3.0;
      var sg = OM && OM.buildOrganicMonsterMesh ? OM.buildOrganicMonsterMesh(pick, { shadowAlly: true }) : new THREE.Group();
      sg.position.set(sx, getTerrainHeight(sx, sz), sz);
      worldGroup.add(sg);

      shadowAllies.push({
        def: pick,
        group: sg,
        atk: Math.round(buffs.atk * 0.72 * getRankDmgMult()),
        attackTimer: 0.4,
        life: 65,
        moving: false,
        slotIdx: shadowAllies.length
      });

      spawnPainterlyBurst(sx, getTerrainHeight(sx, sz) + 1.0, sz, '#818cf8', 18, 3.2);
      playTone(280, 0.22, 'sine', 0.08);
      setTimeout(function () { playTone(420, 0.25, 'sine', 0.08); }, 100);
      showToast('ARISE! Summoned Shadow ' + pick.name + '!', 2500);
      spawnFloatText('ARISE!', '#a855f7');
      advanceQuest('arise', 1, state.realm);
      saveGame();
      updateHUD();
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
      var dmg = rawBase * (0.9 + Math.random() * 0.2);
      var isCrit = Math.random() * 100 < (buffs.critChance || 0);
      if (isCrit) dmg *= 1 + (buffs.critDmg || 50) / 100;
      if (m.def.boss) dmg *= 1 + (buffs.bossDmg || 0) / 100;
      if (isSpell) dmg *= 1 + (buffs.spellPower || 0) / 100;
      dmg = Math.max(1, Math.round(dmg));
      m.hp -= dmg;
      m.hitFlash = 0.14;
      if (m.def.temperament === 'neutral') m.provoked = true;
      targetMonster = m;

      if ((buffs.lifesteal || 0) > 0) {
        state.hp = Math.min(state.maxHp, state.hp + Math.round(dmg * buffs.lifesteal / 100));
      }
      spawnPainterlyBurst(m.group.position.x, m.group.position.y + 1.1 * m.def.scale, m.group.position.z, isCrit ? '#ffe06b' : '#ff8a65', isCrit ? 10 : 6, 3.2);
      playTone(isCrit ? 420 : 280, 0.1, 'square', 0.05);
      spawnFloatText((isCrit ? 'CRIT ' : '') + '-' + dmg, isCrit ? '#ffe06b' : '#fff', window.innerWidth * (0.44 + Math.random() * 0.12), window.innerHeight * 0.4);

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
      ore.active = false;
      ore.respawn = 32;
      ore.group.visible = false;
      var minLv = state.skills && state.skills.mining ? state.skills.mining.level : 1;
      var amt = 1 + (ore.tier || 0) + (Math.random() < (minLv * 0.08) ? 1 : 0);
      var xpGain = Math.round((16 + (ore.tier || 0) * 12) * (1 + (buffs.xpGain || 0) / 100));
      state.ore = (state.ore || 0) + amt;
      state.xp += xpGain;
      if (window.RpgSystems && window.RpgSystems.grantSkillXp && state.skills) {
        if (window.RpgSystems.grantSkillXp(state.skills, 'mining', 18 + (ore.tier || 0) * 8)) {
          showToast('Mining Level Up -> Lv ' + state.skills.mining.level + '!', 2400);
        }
      }
      spawnPainterlyBurst(ore.x, ore.y + 0.8, ore.z, '#38bdf8', 12, 2.0);
      playTone(760, 0.14, 'triangle', 0.07);
      spawnFloatText('+' + amt + ' ' + (ore.tierName || 'Iron') + ' Ore', '#38bdf8');
      advanceQuest('mine', 1, state.realm);
      checkLevelUp();
      saveGame();
      updateHUD();
    }

    function chopTree(tr) {
      tr.hp -= 1;
      tr.shake = 0.25;
      var yieldAmt = Math.max(1, Math.round(1 * (1 + (buffs.woodYield || 0) / 100)));
      state.wood += yieldAmt;
      state.xp += 4;
      spawnPainterlyBurst(tr.x, tr.y + 2.4, tr.z, REALMS[state.realm].tree, 7, 1.4);
      playTone(135, 0.12, 'triangle', 0.07);
      spawnFloatText('+' + yieldAmt + ' Wood', '#c2f970');
      checkLevelUp();
      if (tr.hp <= 0) {
        tr.felled = true;
        tr.respawn = 45;
        state.wood += yieldAmt * 2;
        if (window.RpgSystems && window.RpgSystems.grantSkillXp && state.skills) {
          if (window.RpgSystems.grantSkillXp(state.skills, 'woodcutting', 14)) {
            showToast('Woodcutting Level Up -> Lv ' + state.skills.woodcutting.level + '!', 2200);
          }
        }
        advanceQuest('chop', 1, state.realm);
        showToast('Tree felled! +' + (yieldAmt * 2) + ' bonus Wood');
      }
      saveGame();
      updateHUD();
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
        playTone(620, 0.22, 'sine', 0.08);
        spawnFloatText('+' + heal + ' HP', '#4ade80');
        updateHUD();
        return;
      }

      if (idx === 1) {
        // Frost Nova AoE + expanding painterly ice ring
        playTone(540, 0.22, 'triangle', 0.07);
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

    /* ==================== GAME LOOP ==================== */
    function updateGame(dt) {
      if (!scene || !camera) return;
      animTime += dt;
      grassUniforms.uTime.value = animTime;
      var RS = window.RpgSystems;

      function applyPlayerIncomingHit(rawAtk, attackerM, canParry) {
        if (state.dashTimer > 0 || Math.random() * 100 < (buffs.dodge || 0)) {
          spawnFloatText(state.dashTimer > 0 ? 'EVADE!' : 'DODGE', '#7ef7a5');
          return;
        }
        if (canParry && state.blocking && (animTime - (state.blockStartAt || 0)) <= 0.34) {
          state.parryEmpowered = true;
          if (attackerM) attackerM.stunTimer = Math.max(attackerM.stunTimer || 0, 1.65);
          playTone(880, 0.14, 'triangle', 0.085);
          spawnPainterlyBurst(playerPos.x, playerPos.y - 0.5, playerPos.z, '#38bdf8', 12, 2.2);
          spawnFloatText('PARRY!', '#38bdf8');
          return;
        }
        var incoming = Math.max(1, rawAtk - (buffs.armor || 0) * 0.55);
        if (state.blocking) incoming *= 1 - (buffs.blockGuard || 45) / 100;
        incoming = Math.max(1, Math.round(incoming));
        state.hp -= incoming;
        flashDamage();
        spawnFloatText('-' + incoming, '#ff6b6b');
        if (attackerM && !attackerM.dead && (buffs.thorns || 0) > 0) {
          var refl = Math.max(1, Math.round(incoming * buffs.thorns / 100));
          attackerM.hp -= refl;
          if (attackerM.hp <= 0) killMonster(attackerM);
        }
        if (state.hp <= 0) {
          state.hp = state.maxHp; state.mp = state.maxMp;
          playerPos.x = 0; playerPos.z = 7.5; playerPos.y = getTerrainHeight(0, 7.5) + 1.75;
          showToast('Defeated! Returned to Safe Haven.', 2400);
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

      function stepGuards(allowCombat) {
        for (var gi = 0; gi < guards.length; gi++) {
          var g = guards[gi];
          if (!g || !g.ref || !g.ref.group) continue;
          if (g.attackCd > 0) g.attackCd = Math.max(0, g.attackCd - dt);
          var gx = g.ref.group.position.x, gz = g.ref.group.position.z;
          g.moving = false;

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
            g.ref.group.rotation.y = Math.atan2(dx, dz);
            if (dist > 2.3) {
              g.ref.group.position.x += (dx / dist) * 4.4 * dt;
              g.ref.group.position.z += (dz / dist) * 4.4 * dt;
              g.moving = true;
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
              if (wd < 0.45) {
                g.wpIdx = (g.wpIdx + 1) % g.waypoints.length;
                g.waitTimer = 0.9 + (gi % 3) * 0.4;
              } else {
                g.ref.group.position.x += (wx / wd) * 2.75 * dt;
                g.ref.group.position.z += (wz / wd) * 2.75 * dt;
                g.ref.group.rotation.y = Math.atan2(wx, wz);
                g.moving = true;
              }
            }
          }
          g.ref.group.position.y = getTerrainHeight(g.ref.group.position.x, g.ref.group.position.z);
          if (g.ref.ctrl) g.ref.ctrl.update(dt, g.moving, targetM ? 1.25 : 0.95);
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
        stepEnvironmentFX();
        renderer.render(scene, camera);
        return;
      }

      // Cooldowns, combo decay & regen
      state.hp = Math.min(state.maxHp, state.hp + (buffs.hpRegen || 0) * dt);
      state.mp = Math.min(state.maxMp, state.mp + (buffs.mpRegen || 0) * dt);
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

      // Movement
      var mx = joyVec.x, mz = joyVec.y;
      if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      var mLen = Math.hypot(mx, mz);
      if (mLen > 1) { mx /= mLen; mz /= mLen; }

      var moveSpd = 9.4 * (1 + (buffs.moveSpeed || 0) / 100) * (state.blocking ? 0.62 : 1);
      var sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
      var vx = (mx * cosY + mz * sinY) * moveSpd;
      var vz = (-mx * sinY + mz * cosY) * moveSpd;

      playerPos.x = clamp(playerPos.x + vx * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
      playerPos.z = clamp(playerPos.z + vz * dt, -WORLD_HALF + 6, WORLD_HALF - 6);

      playerVel.y -= 24 * dt;
      playerPos.y += playerVel.y * dt;
      var footY = getTerrainHeight(playerPos.x, playerPos.z);
      var groundY = footY + 1.75;
      if (playerPos.y <= groundY) {
        playerPos.y = groundY;
        playerVel.y = 0;
        grounded = true;
      }

      // Stream 144x world chunks around Hero & translate SkyDome smoothly
      if (activeStreamedWorld) activeStreamedWorld.updateStreaming(playerPos.x, playerPos.z, dt);
      if (skyDomeGroup) skyDomeGroup.position.set(playerPos.x, 0, playerPos.z);

      // Camera: 3rd-Person Action-RPG Shoulder Follow vs 1st-Person Classic
      var is3P = state.cameraMode !== 'first';
      if (heroCtrl && heroCtrl.group) {
        heroCtrl.group.visible = is3P;
        heroCtrl.group.position.set(playerPos.x, playerPos.y - 1.75, playerPos.z);
        var desiredHeroYaw = (mLen > 0.08 && state.slashAnim <= 0 && !state.blocking)
          ? Math.atan2(vx, vz)
          : (camYaw + Math.PI);
        var diffY = Math.atan2(Math.sin(desiredHeroYaw - heroCtrl.group.rotation.y), Math.cos(desiredHeroYaw - heroCtrl.group.rotation.y));
        heroCtrl.group.rotation.y += diffY * Math.min(1, dt * 13);
        if (heroCtrl.ctrl) heroCtrl.ctrl.update(dt, mLen > 0.08, 1.32 * (1 + (buffs.moveSpeed || 0) / 140));
        if (heroCtrl.slashTrailMat) {
          heroCtrl.slashTrailMat.opacity = state.slashAnim > 0 ? Math.sin(state.slashAnim * Math.PI) * 0.85 : 0;
        }
      }

      if (is3P) {
        if (weaponRig) weaponRig.visible = false;
        var camDist = 4.35;
        var pClamp = clamp(camPitch, -0.78, 0.52);
        var camX = playerPos.x + Math.sin(camYaw) * Math.cos(pClamp) * camDist + Math.cos(camYaw) * 0.42;
        var camZ = playerPos.z + Math.cos(camYaw) * Math.cos(pClamp) * camDist - Math.sin(camYaw) * 0.42;
        var rawCamY = (playerPos.y - 1.75) + 2.08 - Math.sin(pClamp) * camDist;
        var camMinY = getTerrainHeight(camX, camZ) + 0.65;
        camera.position.set(camX, Math.max(rawCamY, camMinY), camZ);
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

      if (sunLight && sunLight.target) {
        sunLight.position.set(playerPos.x + 36, playerPos.y + 44, playerPos.z + 32);
        sunLight.target.position.set(playerPos.x, playerPos.y - 1.75, playerPos.z);
      }

      stepEnvironmentFX();
      stepGuards(true);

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
            applyPlayerIncomingHit(pr.dmg, null, true);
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

      // Shadow Allies (Arise!) AI & Skeletal Movement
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
        if (allyTgt) {
          var adx = allyTgt.group.position.x - ax, adz = allyTgt.group.position.z - az;
          var ad = Math.max(0.01, Math.hypot(adx, adz));
          al.group.rotation.y = Math.atan2(adx, adz);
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
          var flAng = camYaw + Math.PI * 0.5 + al.slotIdx * 1.1;
          var ftx = playerPos.x + Math.cos(flAng) * 2.8, ftz = playerPos.z + Math.sin(flAng) * 2.8;
          var fdx = ftx - ax, fdz = ftz - az, fd = Math.hypot(fdx, fdz);
          if (fd > 1.8) {
            al.group.position.x += (fdx / fd) * 6.4 * dt;
            al.group.position.z += (fdz / fd) * 6.4 * dt;
            al.group.rotation.y = Math.atan2(fdx, fdz);
            al.moving = true;
          }
        }
        al.group.position.y = getTerrainHeight(al.group.position.x, al.group.position.z);
        var aAnim = al.group.userData && al.group.userData.anim;
        if (aAnim && aAnim.ctrl) aAnim.ctrl.update(dt, al.moving, 1.25);
      }

      // Monsters AI, Telegraphed Fight Styles & Real Skeletal Animations
      var inVillage = (state.realm === 0 && Math.hypot(playerPos.x, playerPos.z) < VILLAGE_SAFE_R);
      var closestTarget = null, closestTD = 26;
      for (var i = 0; i < monsters.length; i++) {
        var m = monsters[i];
        if (m.dead) {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) {
            m.dead = false; m.hp = m.maxHp; m.provoked = false; m.slowTimer = 0; m.stunTimer = 0;
            m.group.position.set(m.homeX, getTerrainHeight(m.homeX, m.homeZ), m.homeZ);
            m.group.visible = true;
          }
          continue;
        }
        if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
        if (m.stunTimer > 0) m.stunTimer = Math.max(0, m.stunTimer - dt);
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
        if (m.specialTimer > 0) m.specialTimer = Math.max(0, m.specialTimer - dt);

        var mdx = playerPos.x - m.group.position.x, mdz = playerPos.z - m.group.position.z;
        var mDist = Math.hypot(mdx, mdz);
        if (mDist < closestTD) { closestTD = mDist; closestTarget = m; }

        var anim = m.group.userData && m.group.userData.anim;
        var spd = m.def.speed * (m.slowTimer > 0 ? 0.5 : 1);
        var shouldChase = false, shouldFlee = false;
        m.moving = false;

        if (m.def.temperament === 'hostile') {
          if (!inVillage && mDist < (m.raidGateId ? 28 : 13)) shouldChase = true;
        } else if (m.def.temperament === 'neutral') {
          if (inVillage || mDist > 26) m.provoked = false;
          if (m.provoked && !inVillage) shouldChase = true;
        } else if (m.def.temperament === 'passive') {
          if (m.hp < m.maxHp && mDist < 14) shouldFlee = true;
        }

        if (m.stunTimer > 0) {
          shouldChase = false; shouldFlee = false;
        } else if (shouldChase) {
          var style = m.def.fightStyle || 'bruiser';
          // Trigger monster fight-style special (Charge / Slam / Ranged bolt)
          if (RS && m.specialTimer <= 0 && (style === 'charger' || style === 'pounce' || style === 'apex' || style === 'bruiser' || style === 'bulwark' || style === 'ranged' || style === 'flyer')) {
            if ((style === 'ranged' || style === 'flyer') && mDist > 4.2 && mDist < 15.5) {
              m.specialTimer = 4.2 + Math.random() * 2.5;
              if (anim && anim.ctrl) anim.ctrl.setState('Attack', 1.25);
              var orb = new THREE.Mesh(
                new THREE.IcosahedronGeometry(0.24, 1),
                new THREE.MeshBasicMaterial({ color: style === 'ranged' ? 0x4ade80 : 0xff6b2b })
              );
              orb.position.set(m.group.position.x, m.group.position.y + 1.15 * m.def.scale, m.group.position.z);
              worldGroup.add(orb);
              var lenR = Math.max(0.1, mDist);
              projectiles.push({
                mesh: orb, enemy: true,
                colorHex: style === 'ranged' ? '#4ade80' : '#ff6b2b',
                vx: (mdx / lenR) * 16.5, vy: ((playerPos.y - 0.35 - orb.position.y) / lenR) * 16.5, vz: (mdz / lenR) * 16.5,
                dmg: m.def.atk * 1.15, life: 1.6, trailT: 0
              });
            } else if ((style === 'charger' || style === 'pounce') && mDist > 3.8 && mDist < 12.0) {
              m.specialTimer = 5.5 + Math.random() * 3.0;
              var cyaw = Math.atan2(mdx, mdz);
              var tgLane = RS.createTelegraphGround('lane', m.group.position.x, m.group.position.y, m.group.position.z, 9.0, cyaw, 0.85);
              worldGroup.add(tgLane.mesh);
              (function (mon, yawL) {
                tgLane.onFire = function () {
                  if (mon.dead) return;
                  if (mon.group.userData.anim && mon.group.userData.anim.ctrl) mon.group.userData.anim.ctrl.setState('Attack', 1.45);
                  var sxL = Math.sin(yawL), szL = Math.cos(yawL);
                  mon.group.position.x = clamp(mon.group.position.x + sxL * 7.2, -WORLD_HALF + 8, WORLD_HALF - 8);
                  mon.group.position.z = clamp(mon.group.position.z + szL * 7.2, -WORLD_HALF + 8, WORLD_HALF - 8);
                  if (Math.hypot(playerPos.x - mon.group.position.x, playerPos.z - mon.group.position.z) < 2.8) {
                    applyPlayerIncomingHit(mon.def.atk * 1.35, mon, true);
                  }
                };
              })(m, cyaw);
              telegraphs.push(tgLane);
            } else if ((style === 'bruiser' || style === 'bulwark' || style === 'apex') && mDist < 5.0) {
              m.specialTimer = 6.2 + Math.random() * 3.0;
              var radS = m.def.boss ? 4.8 : 3.8;
              var tgRing = RS.createTelegraphGround('circle', m.group.position.x, m.group.position.y, m.group.position.z, radS, 0, 1.0);
              worldGroup.add(tgRing.mesh);
              (function (mon, radiusR) {
                tgRing.onFire = function () {
                  if (mon.dead) return;
                  if (mon.group.userData.anim && mon.group.userData.anim.ctrl) mon.group.userData.anim.ctrl.setState('Attack', 1.2);
                  spawnPainterlyBurst(mon.group.position.x, mon.group.position.y + 0.5, mon.group.position.z, '#ef4444', 12, 2.6);
                  if (Math.hypot(playerPos.x - mon.group.position.x, playerPos.z - mon.group.position.z) <= radiusR) {
                    applyPlayerIncomingHit(mon.def.atk * 1.4, mon, true);
                  }
                };
              })(m, radS);
              telegraphs.push(tgRing);
            }
          }

          if (mDist > 2.1 + m.def.scale * 0.45) {
            m.group.position.x += (mdx / mDist) * spd * dt;
            m.group.position.z += (mdz / mDist) * spd * dt;
            m.moving = true;
          } else {
            m.attackTimer -= dt;
            if (m.attackTimer <= 0) {
              m.attackTimer = m.def.fightStyle === 'duelist' ? 1.05 : 1.3;
              if (anim && anim.ctrl) anim.ctrl.setState('Attack', 1.28);
              applyPlayerIncomingHit(m.def.atk, m, true);
            }
          }
          m.group.rotation.y = Math.atan2(mdx, mdz);
        } else if (shouldFlee) {
          m.group.position.x = clamp(m.group.position.x - (mdx / Math.max(0.1, mDist)) * spd * 0.9 * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
          m.group.position.z = clamp(m.group.position.z - (mdz / Math.max(0.1, mDist)) * spd * 0.9 * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
          m.group.rotation.y = Math.atan2(-mdx, -mdz);
          m.moving = true;
        } else {
          m.wanderTimer -= dt;
          if (m.wanderTimer <= 0) {
            m.wanderTimer = 2.5 + Math.random() * 4;
            var wa = Math.random() * Math.PI * 2, wr = Math.random() * 8;
            m.wanderX = clamp(m.homeX + Math.cos(wa) * wr, -WORLD_HALF + 8, WORLD_HALF - 8);
            m.wanderZ = clamp(m.homeZ + Math.sin(wa) * wr, -WORLD_HALF + 8, WORLD_HALF - 8);
          }
          var wx = m.wanderX - m.group.position.x, wz = m.wanderZ - m.group.position.z;
          var wd = Math.hypot(wx, wz);
          if (wd > 0.6) {
            m.group.position.x += (wx / wd) * spd * 0.35 * dt;
            m.group.position.z += (wz / wd) * spd * 0.35 * dt;
            m.group.rotation.y = Math.atan2(wx, wz);
            m.moving = true;
          }
        }
        m.group.position.y = getTerrainHeight(m.group.position.x, m.group.position.z);

        // Skeletal GLB stride/idle/attack updates & hitFlash glow
        if (anim) {
          if (anim.ctrl) {
            anim.ctrl.update(dt, m.moving, m.moving ? clamp(spd / 3.4, 0.85, 1.55) : 1.0);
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

      // Check Merchant / Blacksmith / Portal / Raid Gates / Waystones proximity
      nearestInteract = null;
      if (buyerNpc && Math.hypot(buyerNpc.position.x - playerPos.x, buyerNpc.position.z - playerPos.z) < 5.0) nearestInteract = 'buyer';
      else if (blacksmithNpc && blacksmithNpc.group && Math.hypot(blacksmithNpc.group.position.x - playerPos.x, blacksmithNpc.group.position.z - playerPos.z) < 5.0) nearestInteract = 'blacksmith';
      else if (portalMesh && Math.hypot(portalMesh.position.x - playerPos.x, portalMesh.position.z - playerPos.z) < 5.2) nearestInteract = 'portal';
      else if (activeStreamedWorld && activeStreamedWorld.activeRaidGates) {
        var rgs = activeStreamedWorld.activeRaidGates;
        for (var gi = 0; gi < rgs.length; gi++) {
          if (!rgs[gi].cleared && Math.hypot(rgs[gi].def.x - playerPos.x, rgs[gi].def.z - playerPos.z) < 6.5) {
            nearestInteract = { kind: 'gate', gate: rgs[gi] };
            break;
          }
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

      updateLootLabels();
      updateHUD();

      // Sync co-op player state (~16Hz internal throttle)
      if (window.CoopNet && window.CoopNet.isConnected()) {
        window.CoopNet.sendState({
          x: playerPos.x, y: playerPos.y, z: playerPos.z, yaw: camYaw, realm: state.realm,
          hp: state.hp, maxHp: state.maxHp, action: state.blocking ? 'block' : (state.slashAnim > 0 ? 'slash' : 'idle')
        });
      }

      renderer.render(scene, camera);
    }

    function updateLootLabels() {
      var wrap = document.getElementById('loot-labels');
      if (!wrap || !camera) return;
      var w = window.innerWidth, h = window.innerHeight;
      var v = new THREE.Vector3();

      for (var i = 0; i < groundDrops.length; i++) {
        var drop = groundDrops[i];
        var d = Math.hypot(drop.group.position.x - playerPos.x, drop.group.position.z - playerPos.z);
        if (!drop.labelEl) {
          var el = document.createElement('div');
          el.className = 'world-label';
          el.textContent = drop.item.name;
          if (drop.item.rarity === 'cosmic') el.classList.add('cosmic-text');
          else el.style.color = RARITY_COLORS[drop.item.rarity] || '#fff';
          el.onclick = (function (dr) {
            return function (ev) {
              ev.stopPropagation();
              var dist = Math.hypot(dr.group.position.x - playerPos.x, dr.group.position.z - playerPos.z);
              if (dist <= PICKUP_RANGE + 2.5) collectLootDrop(dr);
              else showToast('Walk closer to pick up ' + dr.item.name);
            };
          })(drop);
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

    /* ==================== HUD & MODALS ==================== */
    function updateHUD() {
      var lvEl = document.getElementById('hud-lv');
      if (!lvEl) return;
      var RS = window.RpgSystems;
      lvEl.textContent = 'Lv ' + state.level;

      var rankEl = document.getElementById('hud-rank');
      if (rankEl) {
        var rInfo = RS ? RS.getRankInfo(state.rank) : { id: state.rank, title: state.rank + '-Rank', color: '#38bdf8' };
        rankEl.textContent = rInfo.id === 'M' ? 'Monarch' : (rInfo.id + '-Rank');
        rankEl.style.color = rInfo.color;
      }

      document.getElementById('hud-realm').textContent = REALMS[state.realm].name.split(' ')[0];
      document.getElementById('hud-gold').textContent = String(state.gold);
      document.getElementById('hud-wood').textContent = String(state.wood);
      var oreEl = document.getElementById('hud-ore');
      if (oreEl) oreEl.textContent = String(state.ore || 0);
      document.getElementById('hud-tp').textContent = state.tp + ' TP';
      document.getElementById('btn-talents').classList.toggle('has-tp', state.tp > 0);

      var camBtn = document.getElementById('btn-cam');
      if (camBtn) camBtn.textContent = state.cameraMode === 'first' ? '1P Cam' : '3P Cam';

      var qPill = document.getElementById('quest-pill');
      if (qPill && RS) {
        if (state.questIdx < RS.QUEST_CHAPTERS.length) {
          var q = RS.QUEST_CHAPTERS[state.questIdx];
          var parts = [];
          Object.keys(q.goals || {}).forEach(function (gk) {
            if (gk === 'realm') return;
            parts.push(gk + ' ' + (state.questProg[gk] || 0) + '/' + q.goals[gk]);
          });
          qPill.textContent = '📜 ' + q.title.replace(/^[IVX]+\.\s*/, '') + ' · ' + parts.join(', ');
        } else {
          qPill.textContent = '👑 Shadow Monarch — Raid Gates Active!';
        }
      }

      document.getElementById('hp-fill').style.width = clamp((state.hp / state.maxHp) * 100, 0, 100) + '%';
      document.getElementById('hp-text').textContent = Math.round(state.hp) + ' / ' + state.maxHp;
      document.getElementById('mp-fill').style.width = clamp((state.mp / state.maxMp) * 100, 0, 100) + '%';
      document.getElementById('mp-text').textContent = Math.round(state.mp) + ' / ' + state.maxMp;
      document.getElementById('xp-fill').style.width = clamp((state.xp / state.xpToNext) * 100, 0, 100) + '%';
      document.getElementById('xp-text').textContent = state.xp + ' / ' + state.xpToNext + ' XP';

      document.getElementById('btn-pot').textContent = 'POT (' + state.potions + ')';
      var cleaveBtn = document.getElementById('btn-cleave');
      if (cleaveBtn) cleaveBtn.textContent = state.cleaveCd > 0 ? ('CLEAVE ' + Math.ceil(state.cleaveCd) + 's') : 'CLEAVE';
      var dashBtn = document.getElementById('btn-dash');
      if (dashBtn) dashBtn.textContent = state.dashCd > 0 ? ('DASH ' + Math.ceil(state.dashCd) + 's') : 'DASH';
      var ariseBtn = document.getElementById('btn-arise');
      if (ariseBtn) ariseBtn.textContent = 'ARISE (' + (state.shadowCharges || 0) + ')';

      var gBtn = document.getElementById('btn-gather');
      var nearOre = false;
      if (activeStreamedWorld && activeStreamedWorld.activeChunkOres) {
        var ores = activeStreamedWorld.activeChunkOres;
        for (var oi = 0; oi < ores.length; oi++) {
          if (ores[oi].active && Math.hypot(ores[oi].x - playerPos.x, ores[oi].z - playerPos.z) < 5.2) { nearOre = true; break; }
        }
      }
      if (nearestLoot) {
        gBtn.textContent = 'PICK UP (E)';
        gBtn.classList.add('loot-ready');
      } else if (nearestInteract === 'buyer') {
        gBtn.textContent = 'SELL WOOD';
        gBtn.classList.add('loot-ready');
      } else if (nearestInteract === 'blacksmith') {
        gBtn.textContent = 'FORGE (E)';
        gBtn.classList.add('loot-ready');
      } else if (nearestInteract === 'portal') {
        gBtn.textContent = 'PORTAL (E)';
        gBtn.classList.remove('loot-ready');
      } else if (nearestInteract && typeof nearestInteract === 'object' && nearestInteract.kind === 'gate') {
        gBtn.textContent = 'ENTER GATE';
        gBtn.classList.add('loot-ready');
      } else if (nearestInteract && typeof nearestInteract === 'object' && nearestInteract.kind === 'waystone') {
        gBtn.textContent = 'WAYSTONE';
        gBtn.classList.add('loot-ready');
      } else if (nearOre) {
        gBtn.textContent = 'MINE ORE';
        gBtn.classList.add('loot-ready');
      } else {
        gBtn.textContent = 'GATHER (E)';
        gBtn.classList.remove('loot-ready');
      }

      var tb = document.getElementById('target-bar');
      if (targetMonster && !targetMonster.dead) {
        tb.style.display = 'block';
        var tTag = targetMonster.def.temperament === 'hostile' ? '[Hostile] ' : targetMonster.def.temperament === 'passive' ? '[Docile] ' : '';
        var sTag = targetMonster.def.fightStyle ? (' · ' + targetMonster.def.fightStyle) : '';
        document.getElementById('target-name').textContent = tTag + targetMonster.def.name + ' (Lv ' + targetMonster.def.level + sTag + ')';
        var tf = document.getElementById('target-hp-fill');
        tf.style.width = clamp((targetMonster.hp / targetMonster.maxHp) * 100, 0, 100) + '%';
        tf.style.background = targetMonster.def.temperament === 'hostile' ? '#ef4444' : targetMonster.def.temperament === 'passive' ? '#4ade80' : '#f59e0b';
      } else {
        tb.style.display = 'none';
      }
    }

    function openModal(kind) {
      activeModal = kind;
      var RS = window.RpgSystems;
      var bd = document.getElementById('modal-backdrop');
      var title = document.getElementById('modal-title');
      var body = document.getElementById('modal-body');
      body.textContent = '';
      bd.style.display = 'flex';

      if (kind === 'bag') {
        title.textContent = 'Inventory & Equipment';
        var eqStrip = document.createElement('div'); eqStrip.className = 'buff-strip';
        SLOT_DEFS.forEach(function (sd) {
          var it = getEquippedItem(sd.id);
          var c = document.createElement('span'); c.className = 'buff-chip';
          c.textContent = sd.icon + ' ' + sd.label + ': ' + (it ? it.name : 'None');
          if (it && it.rarity === 'cosmic') c.classList.add('cosmic-text');
          eqStrip.appendChild(c);
        });
        body.appendChild(eqStrip);

        var grid = document.createElement('div'); grid.className = 'grid-cards';
        state.inventory.forEach(function (it) {
          var isEq = state.equipped[it.slot] === it.uid;
          var card = document.createElement('div'); card.className = 'card' + (isEq ? ' equipped' : '');
          var nm = document.createElement('div'); nm.style.fontWeight = '800'; nm.textContent = it.name;
          if (it.rarity === 'cosmic') nm.classList.add('cosmic-text');
          else nm.style.color = RARITY_COLORS[it.rarity] || '#fff';
          var meta = document.createElement('div'); meta.style.fontSize = '11px'; meta.style.color = '#cbd5e1';
          meta.textContent = it.rarity.toUpperCase() + ' · ' + it.slot + ' · Lv ' + it.level;
          var stTxt = document.createElement('div'); stTxt.style.fontSize = '11px';
          stTxt.textContent = Object.keys(it.stats || {}).map(function (k) { return k + ' +' + it.stats[k]; }).join(', ');
          var eqBtn = document.createElement('button'); eqBtn.type = 'button'; eqBtn.textContent = isEq ? 'Equipped' : 'Equip';
          eqBtn.onclick = function () { state.equipped[it.slot] = it.uid; recomputeBuffs(); syncEquippedRigColors(); saveGame(); openModal('bag'); updateHUD(); };
          card.appendChild(nm); card.appendChild(meta); card.appendChild(stTxt); card.appendChild(eqBtn);
          if (!isEq) {
            var sell = document.createElement('button'); sell.type = 'button';
            var val = Math.round(10 * (RARITY_MULT[it.rarity] || 1) * (1 + it.level * 0.25));
            sell.textContent = 'Sell (' + val + 'g)'; sell.style.background = '#78350f';
            sell.onclick = function () {
              state.inventory = state.inventory.filter(function (x) { return x.uid !== it.uid; });
              state.gold += val; saveGame(); openModal('bag'); updateHUD();
            };
            card.appendChild(sell);
          }
          grid.appendChild(card);
        });
        body.appendChild(grid);
        return;
      }

      if (kind === 'quests') {
        title.textContent = 'Quest Journal & Hunter System';
        var rInfo = RS ? RS.getRankInfo(state.rank) : { title: state.rank + '-Rank', dmgMult: 1, maxShadows: 1, color: '#38bdf8' };
        var sk = state.skills || { mining: { level: 1 }, woodcutting: { level: 1 }, smithing: { level: 1 } };
        var summary = document.createElement('div'); summary.className = 'buff-strip';
        [
          { t: 'Hunter: ' + rInfo.title + ' (' + Math.round((rInfo.dmgMult - 1) * 100) + '% ATK)', c: rInfo.color },
          { t: 'Shadows: ' + shadowAllies.length + '/' + rInfo.maxShadows + ' · Essence: ' + (state.shadowCharges || 0), c: '#a78bfa' },
          { t: 'Mining Lv ' + sk.mining.level + ' · Woodcutting Lv ' + sk.woodcutting.level + ' · Smithing Lv ' + sk.smithing.level, c: '#fbbf24' }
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
          gl.textContent = 'Goals: ' + gp.join(' · ') + ' → Rank ' + q.rankReward;
          card.appendChild(h); card.appendChild(st); card.appendChild(gl);
          gridQ.appendChild(card);
        });
        body.appendChild(gridQ);
        return;
      }

      if (kind === 'forge') {
        var smithLv = (state.skills && state.skills.smithing) ? state.skills.smithing.level : 1;
        title.textContent = 'Blacksmith Forge (Smithing Lv ' + smithLv + ')';
        var res = document.createElement('div'); res.className = 'buff-strip';
        ['🪵 Wood: ' + state.wood, '⛏️ Ore: ' + (state.ore || 0), '🪙 Gold: ' + state.gold].forEach(function (txt) {
          var c = document.createElement('span'); c.className = 'buff-chip'; c.textContent = txt; res.appendChild(c);
        });
        body.appendChild(res);

        var recipes = RS ? RS.FORGE_RECIPES : [];
        var fGrid = document.createElement('div'); fGrid.className = 'grid-cards';
        recipes.forEach(function (rc) {
          var card = document.createElement('div'); card.className = 'card';
          var nm = document.createElement('strong'); nm.textContent = rc.name;
          if (rc.rarity === 'cosmic') nm.classList.add('cosmic-text');
          else nm.style.color = RARITY_COLORS[rc.rarity] || '#fff';
          var meta = document.createElement('div'); meta.style.fontSize = '11px'; meta.style.color = '#cbd5e1';
          meta.textContent = rc.rarity.toUpperCase() + ' · ' + rc.slot + ' · ' + Object.keys(rc.stats).map(function (k) { return k + ' +' + rc.stats[k]; }).join(', ');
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
              kind: 'gear', name: rc.name, slot: rc.slot, rarity: rc.rarity,
              level: Math.max(state.level, rc.smithReq * 3), stats: Object.assign({}, rc.stats)
            };
            state.inventory.push(newItem);
            state.equipped[rc.slot] = newItem.uid;
            if (RS && RS.grantSkillXp) RS.grantSkillXp(state.skills, 'smithing', 32);
            recomputeBuffs(); syncEquippedRigColors();
            advanceQuest('forge', 1, state.realm);
            playTone(660, 0.2, 'triangle', 0.08);
            showToast('Forged & Equipped ' + rc.name + '!', 2500);
            saveGame(); openModal('forge'); updateHUD();
          };
          card.appendChild(nm); card.appendChild(meta); card.appendChild(cost); card.appendChild(btn);
          fGrid.appendChild(card);
        });
        body.appendChild(fGrid);
        return;
      }

      if (kind === 'map') {
        title.textContent = 'World Map — ' + REALMS[state.realm].name + ' (2.88km × 2.88km)';
        var mapWrap = document.createElement('div'); mapWrap.style.textAlign = 'center';
        var canvasMap = document.createElement('canvas');
        canvasMap.id = 'world-map-canvas'; canvasMap.width = 360; canvasMap.height = 360;
        canvasMap.style.cssText = 'width:100%;max-width:340px;height:auto;border-radius:10px;border:2px solid #475569;display:block;margin:0 auto 8px;';
        mapWrap.appendChild(canvasMap);
        var legend = document.createElement('div'); legend.style.cssText = 'font-size:11px;color:#cbd5e1;margin-bottom:8px;';
        legend.textContent = 'Gold = Village/Waystone · Blue/Red = Raid Gate · Bridges connect creeks & caldera magma rivers';
        mapWrap.appendChild(legend);
        body.appendChild(mapWrap);
        if (window.WorldEngine && window.WorldEngine.renderWorldMapCanvas) {
          window.WorldEngine.renderWorldMapCanvas(canvasMap, state.realm, playerPos.x, playerPos.z, camYaw, null);
        }

        var wGrid = document.createElement('div'); wGrid.className = 'grid-cards';
        var pois = (window.WorldEngine && window.WorldEngine.getPoiSpecs) ? window.WorldEngine.getPoiSpecs(state.realm) : [];
        pois.forEach(function (poi, idx) {
          var unlocked = idx === 0 || !!state.discoveredWaystones[poi.id];
          var card = document.createElement('div'); card.className = 'card';
          var nm = document.createElement('strong'); nm.textContent = '🌀 ' + poi.name;
          var d = Math.round(Math.hypot(poi.x - playerPos.x, poi.z - playerPos.z));
          var sub = document.createElement('span'); sub.style.fontSize = '11px'; sub.style.color = '#cbd5e1';
          sub.textContent = '(' + poi.x + ', ' + poi.z + ') · ' + d + 'm away';
          var tp = document.createElement('button'); tp.type = 'button';
          tp.textContent = 'Fast Travel';
          tp.onclick = function () {
            state.discoveredWaystones[poi.id] = true;
            playerPos.x = poi.x; playerPos.z = poi.z + 10;
            playerPos.y = getTerrainHeight(playerPos.x, playerPos.z) + 1.75;
            camPitch = -0.06; camYaw = 0;
            if (activeStreamedWorld) activeStreamedWorld.updateStreaming(playerPos.x, playerPos.z, 0.016);
            closeModal(); saveGame(); updateHUD();
            showToast('Teleported to ' + poi.name + '!', 2000);
          };
          card.appendChild(nm); card.appendChild(sub); card.appendChild(tp); wGrid.appendChild(card);
        });
        body.appendChild(wGrid);
        return;
      }

      if (kind === 'talents') {
        title.textContent = 'Talents (' + TALENT_NODES.length + ' Nodes · ' + state.tp + ' TP)';
        var topRow = document.createElement('div'); topRow.className = 'pill-bar';
        var resetBtn = document.createElement('button'); resetBtn.type = 'button'; resetBtn.className = 'pill-btn danger';
        resetBtn.textContent = Date.now() < talentResetConfirmUntil ? 'Confirm Reset TP?' : '♻️ Reset TP';
        resetBtn.onclick = function () {
          if (Date.now() < talentResetConfirmUntil) {
            var refund = 0;
            for (var i = 0; i < TALENT_NODES.length; i++) { if (state.talents[TALENT_NODES[i].id]) refund += TALENT_NODES[i].cost; }
            state.talents = {}; state.tp += refund; talentResetConfirmUntil = 0;
            recomputeBuffs(); saveGame(); showToast('Refunded ' + refund + ' TP!'); openModal('talents'); updateHUD();
          } else {
            talentResetConfirmUntil = Date.now() + 4000;
            resetBtn.classList.add('confirm');
            resetBtn.textContent = 'Confirm Reset TP?';
          }
        };
        topRow.appendChild(resetBtn);
        body.appendChild(topRow);

        var activeStrip = document.createElement('div'); activeStrip.className = 'buff-strip';
        activeStrip.id = 'active-buff-strip';
        body.appendChild(activeStrip);

        // Preserve search input DOM element so cursor focus never drops while typing
        var searchIn = document.createElement('input');
        searchIn.className = 'search-input';
        searchIn.placeholder = 'Search buff keywords (crit, speed, loot, regen, wood…)';
        searchIn.value = talentSearch;
        searchIn.oninput = function () { talentSearch = searchIn.value; renderTalentList(); };
        body.appendChild(searchIn);

        var catBar = document.createElement('div'); catBar.className = 'pill-bar';
        ['All Buffs'].concat(TALENT_CATS).forEach(function (c) {
          var b = document.createElement('button'); b.type = 'button';
          b.className = 'pill-btn' + (talentCat === c ? ' active' : '');
          b.textContent = c === 'All Buffs' ? '🌈 All Buffs' : c;
          b.onclick = function () {
            talentCat = c;
            Array.prototype.forEach.call(catBar.children, function (el) { el.classList.remove('active'); });
            b.classList.add('active');
            renderTalentList();
          };
          catBar.appendChild(b);
        });
        body.appendChild(catBar);

        var listWrap = document.createElement('div'); listWrap.id = 'talent-list-wrap';
        body.appendChild(listWrap);
        renderTalentList();
        return;
      }

      if (kind === 'bestiary') {
        title.textContent = 'Bestiary (' + BESTIARY.length + ' Monsters)';
        var bGrid = document.createElement('div'); bGrid.className = 'grid-cards';
        BESTIARY.slice(0, 80).forEach(function (b) {
          var k = state.bestiaryKills[b.id] || 0;
          var card = document.createElement('div'); card.className = 'card';
          var ti = b.temperament === 'hostile' ? '⚔️ Hostile' : b.temperament === 'passive' ? '🌿 Docile' : 'Neutral';
          card.innerHTML = '<strong style="color:' + b.color + '">' + b.name + '</strong>' +
            '<span style="font-size:11px;color:#cbd5e1">Lv ' + b.level + ' · ' + REALMS[b.realm].name + ' · ' + ti + (b.fightStyle ? ' · ' + b.fightStyle : '') + '</span>' +
            '<span style="font-size:11px;color:#ffe06b">Defeated: ' + k + '</span>';
          bGrid.appendChild(card);
        });
        var note = document.createElement('p'); note.style.fontSize = '11px'; note.style.color = '#94a3b8';
        note.textContent = 'Showing first 80 of 320 Bestiary entries.';
        body.appendChild(note); body.appendChild(bGrid);
        return;
      }

      if (kind === 'realms') {
        title.textContent = 'Realm Portal (10 Realms)';
        var rGrid = document.createElement('div'); rGrid.className = 'grid-cards';
        REALMS.forEach(function (rm) {
          var unlocked = state.level >= rm.minLv || rm.id <= state.maxRealmUnlocked;
          var card = document.createElement('div'); card.className = 'card' + (rm.id === state.realm ? ' equipped' : '');
          var t = document.createElement('strong'); t.textContent = (rm.id + 1) + '. ' + rm.name;
          var sub = document.createElement('span'); sub.style.fontSize = '11px'; sub.style.color = '#cbd5e1'; sub.textContent = 'Min Lv ' + rm.minLv;
          var go = document.createElement('button'); go.type = 'button';
          go.textContent = rm.id === state.realm ? 'Current Realm' : (unlocked ? 'Travel' : 'Locked (Lv ' + rm.minLv + ')');
          go.disabled = !unlocked || rm.id === state.realm;
          go.onclick = function () { closeModal(); loadRealm(rm.id, true); saveGame(); showToast('Entered ' + rm.name); };
          card.appendChild(t); card.appendChild(sub); card.appendChild(go); rGrid.appendChild(card);
        });
        body.appendChild(rGrid);
        return;
      }

      if (kind === 'buyer') {
        title.textContent = 'Timber Buyer';
        var priceEach = Math.round(8 * (1 + (buffs.goldFind || 0) / 100));
        var info = document.createElement('p');
        info.textContent = 'You carry ' + state.wood + ' Wood. Current rate: ' + priceEach + ' Gold per Wood.';
        var sellAll = document.createElement('button'); sellAll.type = 'button'; sellAll.className = 'pill-btn active';
        sellAll.textContent = 'Sell All Wood (+' + (state.wood * priceEach) + 'g)';
        sellAll.onclick = function () {
          if (state.wood <= 0) { showToast('No wood to sell!'); return; }
          var earned = state.wood * priceEach;
          state.gold += earned; state.wood = 0;
          playTone(740, 0.16, 'triangle', 0.08);
          showToast('Sold wood for +' + earned + 'g!');
          saveGame(); openModal('buyer'); updateHUD();
        };
        body.appendChild(info); body.appendChild(sellAll);
      }
    }

    function renderTalentList() {
      var wrap = document.getElementById('talent-list-wrap');
      var strip = document.getElementById('active-buff-strip');
      if (!wrap) return;
      if (strip) {
        strip.textContent = '';
        var summaryKeys = [['atk','ATK'],['critChance','Crit%'],['armor','ARM'],['maxHp','HP'],['spellPower','SpPow%'],['moveSpeed','Spd%'],['woodYield','Wood%'],['goldFind','Gold%'],['lootLuck','Luck%']];
        summaryKeys.forEach(function (pair) {
          var ch = document.createElement('span'); ch.className = 'buff-chip';
          ch.textContent = pair[1] + ': ' + Math.round(buffs[pair[0]] || 0);
          strip.appendChild(ch);
        });
      }

      var q = talentSearch.trim().toLowerCase();
      var list = TALENT_NODES.filter(function (n) {
        if (talentCat !== 'All Buffs' && n.cat !== talentCat) return false;
        if (q && (n.name + ' ' + n.label + ' ' + n.cat).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      // Default "All Buffs" tab mixes 12 distinct buffs first so variety is visible immediately
      var display = [];
      if (talentCat === 'All Buffs' && !q) {
        var seen = {};
        for (var i = 0; i < list.length && display.length < 12; i++) {
          var n = list[i];
          if (!state.talents[n.id] && !seen[n.key]) { seen[n.key] = true; display.push(n); }
        }
        for (var j = 0; j < list.length && display.length < 36; j++) {
          if (display.indexOf(list[j]) === -1 && !state.talents[list[j].id]) display.push(list[j]);
        }
      } else {
        display = list.slice(0, 48);
      }

      wrap.textContent = '';
      var grid = document.createElement('div'); grid.className = 'grid-cards';
      display.forEach(function (node) {
        var owned = !!state.talents[node.id];
        var card = document.createElement('div'); card.className = 'card' + (owned ? ' equipped' : '');
        var h = document.createElement('strong'); h.textContent = node.icon + ' ' + node.name;
        var sub = document.createElement('span'); sub.style.fontSize = '11px'; sub.style.color = '#cbd5e1';
        sub.textContent = '+' + node.value + node.unit + ' ' + node.label + ' · ' + node.cat;
        var btn = document.createElement('button'); btn.type = 'button';
        btn.textContent = owned ? 'Unlocked' : ('Unlock (' + node.cost + ' TP)');
        btn.disabled = owned || state.tp < node.cost;
        btn.onclick = function () {
          if (state.tp < node.cost || state.talents[node.id]) return;
          state.tp -= node.cost; state.talents[node.id] = 1;
          recomputeBuffs(); saveGame(); playTone(600, 0.1, 'triangle', 0.06);
          document.getElementById('modal-title').textContent = 'Talents (' + TALENT_NODES.length + ' Nodes · ' + state.tp + ' TP)';
          renderTalentList(); updateHUD();
        };
        card.appendChild(h); card.appendChild(sub); card.appendChild(btn); grid.appendChild(card);
      });
      wrap.appendChild(grid);
    }

    function closeModal() {
      activeModal = null;
      document.getElementById('modal-backdrop').style.display = 'none';
    }

    /* ==================== MULTI-TOUCH & KEYBOARD INPUT ==================== */
    function bindControls() {
      var joy = document.getElementById('joystick-zone');
      var knob = document.getElementById('joystick-knob');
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

      // Camera drag on open canvas (independent touch ID)
      var wrap = document.getElementById('canvas-wrap');
      wrap.addEventListener('touchstart', function (e) {
        if (!state.running || lookTouchId !== null) return;
        var t = e.changedTouches[0]; lookTouchId = t.identifier;
        lookLast.x = t.clientX; lookLast.y = t.clientY;
      }, { passive: true });
      wrap.addEventListener('touchmove', function (e) {
        if (!state.running) return;
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i];
          if (t.identifier === lookTouchId) {
            camYaw -= (t.clientX - lookLast.x) * 0.006;
            camPitch = clamp(camPitch - (t.clientY - lookLast.y) * 0.005, -0.95, 0.95);
            lookLast.x = t.clientX; lookLast.y = t.clientY;
          }
        }
      }, { passive: true });
      function endLook(e) {
        for (var i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === lookTouchId) lookTouchId = null;
        }
      }
      wrap.addEventListener('touchend', endLook); wrap.addEventListener('touchcancel', endLook);

      // Mouse look
      wrap.addEventListener('mousedown', function (e) { if (state.running && e.button === 0) { mouseLooking = true; lookLast.x = e.clientX; lookLast.y = e.clientY; } });
      window.addEventListener('mousemove', function (e) {
        if (!mouseLooking || !state.running) return;
        camYaw -= (e.clientX - lookLast.x) * 0.0045;
        camPitch = clamp(camPitch - (e.clientY - lookLast.y) * 0.004, -0.95, 0.95);
        lookLast.x = e.clientX; lookLast.y = e.clientY;
      });
      window.addEventListener('mouseup', function () { mouseLooking = false; });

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
      document.getElementById('btn-gather').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); performGatherOrInteract(); });
      document.getElementById('btn-pot').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); usePotion(); });
      var cleaveBtn = document.getElementById('btn-cleave');
      if (cleaveBtn) cleaveBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); performHeavyCleave(); });
      var dashBtn = document.getElementById('btn-dash');
      if (dashBtn) dashBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); performShadowDash(); });
      var ariseBtn = document.getElementById('btn-arise');
      if (ariseBtn) ariseBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); performArise(); });

      document.querySelectorAll('.spell-btn').forEach(function (sb) {
        sb.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); castSpell(Number(sb.getAttribute('data-spell'))); });
      });

      document.getElementById('btn-bag').onclick = function () { openModal('bag'); };
      var qBtn = document.getElementById('btn-quests'); if (qBtn) qBtn.onclick = function () { openModal('quests'); };
      var qPillEl = document.getElementById('quest-pill'); if (qPillEl) qPillEl.onclick = function () { openModal('quests'); };
      var fBtn = document.getElementById('btn-forge'); if (fBtn) fBtn.onclick = function () { openModal('forge'); };
      var mBtn = document.getElementById('btn-map'); if (mBtn) mBtn.onclick = function () { openModal('map'); };
      document.getElementById('btn-talents').onclick = function () { openModal('talents'); };
      document.getElementById('btn-bestiary').onclick = function () { openModal('bestiary'); };
      document.getElementById('btn-realms').onclick = function () { openModal('realms'); };
      var cBtn = document.getElementById('btn-cam'); if (cBtn) cBtn.onclick = function () { toggleCameraMode(); };
      document.getElementById('modal-close').onclick = closeModal;
      document.getElementById('modal-backdrop').addEventListener('click', function (e) { if (e.target.id === 'modal-backdrop') closeModal(); });

      window.addEventListener('keydown', function (e) {
        keys[e.code] = true;
        if (activeModal && e.code === 'Escape') { closeModal(); return; }
        if (!state.running) return;
        if (e.code === 'Space' && grounded) { playerVel.y = 10.2 * (1 + (buffs.jumpBoost || 0) / 100); grounded = false; }
        else if (e.code === 'KeyE') performGatherOrInteract();
        else if (e.code === 'KeyF' || e.code === 'KeyJ') performSlash();
        else if (e.code === 'KeyR') performHeavyCleave();
        else if (e.code === 'KeyQ') performArise();
        else if (e.code === 'KeyH') usePotion();
        else if (e.code === 'KeyV') toggleCameraMode();
        else if (e.code === 'KeyC') {
          if (!state.blocking) state.blockStartAt = animTime;
          state.blocking = true; blockBtn.classList.add('active');
        }
        else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') performShadowDash();
        else if (e.code === 'Digit1') castSpell(0);
        else if (e.code === 'Digit2') castSpell(1);
        else if (e.code === 'Digit3') castSpell(2);
        else if (e.code === 'Digit4') castSpell(3);
        else if (e.code === 'KeyI') openModal('bag');
        else if (e.code === 'KeyK') openModal('quests');
        else if (e.code === 'KeyG') openModal('forge');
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
      state.hp = state.maxHp; state.mp = state.maxMp;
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
          state.hp = state.maxHp; state.mp = state.maxMp;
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
