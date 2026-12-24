    'use strict';

    /* ==================== CORE CONSTANTS & PURE DATA ==================== */
    var WORLD_HALF = 120;
    var SAVE_KEY = 'chimeras_bane_save_v3';
    var VILLAGE_SAFE_R = 18;
    var TREE_COUNT = 84;
    var NODE_COUNT = 24;
    var MONSTER_COUNT = 28;
    var PICKUP_RANGE = 5.0;

    var REALMS = [
      { id: 0, name: 'Emerald Meadows', minLv: 1,  sky: '#7aa9cf', fog: '#b5c8d1', ground: '#4e5f34', groundAlt: '#3f4e2a', tree: '#3b4d27', trunk: '#4b3726', accent: '#c9b468', archPool: ['slime','wolf','boar','goblin','elemental'] },
      { id: 1, name: 'Whispering Pines', minLv: 5, sky: '#6ca6c1', fog: '#94bccf', ground: '#3e6e48', groundAlt: '#335c3b', tree: '#1d5336', trunk: '#533522', accent: '#80e5ff', archPool: ['wolf','boar','spider','goblin','skeleton','elemental'] },
      { id: 2, name: 'Sunscorch Dunes', minLv: 10, sky: '#ffbe76', fog: '#f5cfa0', ground: '#d4a359', groundAlt: '#bc8d47', tree: '#7f8c39', trunk: '#7d5b34', accent: '#ff7b00', archPool: ['spider','skeleton','orc','boar','harpy','drake'] },
      { id: 3, name: 'Frostfang Peaks', minLv: 16, sky: '#9fc5e8', fog: '#c8dff2', ground: '#d7e6f5', groundAlt: '#b8cfe6', tree: '#3b6d7c', trunk: '#4f4038', accent: '#00f6ff', archPool: ['wolf','golem','wraith','elemental','minotaur','drake'] },
      { id: 4, name: 'Ashen Caldera', minLv: 22,   sky: '#593330', fog: '#7c453e', ground: '#4a3d3c', groundAlt: '#382d2d', tree: '#5e2f28', trunk: '#261e1d', accent: '#ff5226', archPool: ['orc','golem','drake','minotaur','skeleton','chimera'] },
      { id: 5, name: 'Sunken Marsh', minLv: 28,    sky: '#4b6e68', fog: '#66887f', ground: '#465e46', groundAlt: '#354935', tree: '#2f5946', trunk: '#423828', accent: '#7cffb2', archPool: ['slime','spider','skeleton','wraith','boar','chimera'] },
      { id: 6, name: 'Crystal Caverns', minLv: 35, sky: '#2f2957', fog: '#483e7a', ground: '#4f487a', groundAlt: '#3d3763', tree: '#69c2ff', trunk: '#3a345c', accent: '#ff66f0', archPool: ['elemental','golem','spider','wraith','drake','chimera'] },
      { id: 7, name: 'Stormspire Ridge', minLv: 42,sky: '#34495e', fog: '#526c84', ground: '#5a6b7c', groundAlt: '#485766', tree: '#2d566d', trunk: '#3d3a3a', accent: '#6be7ff', archPool: ['harpy','golem','elemental','wraith','drake','chimera'] },
      { id: 8, name: 'Voidrift Wastes', minLv: 50, sky: '#1e1033', fog: '#321a52', ground: '#38244f', groundAlt: '#2b1a3d', tree: '#9c27b0', trunk: '#20132e', accent: '#ff2bd6', archPool: ['wraith','minotaur','orc','skeleton','drake','chimera'] },
      { id: 9, name: 'Astral Sanctum', minLv: 60,  sky: '#141338', fog: '#242263', ground: '#2c316e', groundAlt: '#212557', tree: '#56e2ff', trunk: '#4f3b8f', accent: '#ffe66d', archPool: ['elemental','wraith','golem','drake','minotaur','chimera'] }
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
      { id: 'slime',     label: 'Slime',     baseHex: '#486b42', hp: 1.0, atk: 0.7, speed: 3.2, scale: 0.9 },
      { id: 'wolf',      label: 'Wolf',      baseHex: '#656a72', hp: 1.1, atk: 1.15, speed: 5.5, scale: 1.0 },
      { id: 'goblin',    label: 'Goblin',    baseHex: '#546835', hp: 1.05, atk: 1.0, speed: 4.5, scale: 0.95 },
      { id: 'orc',       label: 'Orc',       baseHex: '#425729', hp: 1.55, atk: 1.35, speed: 3.9, scale: 1.25 },
      { id: 'spider',    label: 'Spider',    baseHex: '#3d3540', hp: 1.05, atk: 1.1, speed: 4.9, scale: 1.05 },
      { id: 'skeleton',  label: 'Skeleton',  baseHex: '#c8bfa8', hp: 1.1, atk: 1.1, speed: 4.1, scale: 1.05 },
      { id: 'elemental', label: 'Elemental', baseHex: '#488aa8', hp: 1.3, atk: 1.2, speed: 3.7, scale: 1.1 },
      { id: 'boar',      label: 'Boar',      baseHex: '#664733', hp: 1.25, atk: 1.05, speed: 4.7, scale: 1.0 },
      { id: 'golem',     label: 'Golem',     baseHex: '#645f59', hp: 2.1, atk: 1.35, speed: 2.8, scale: 1.45 },
      { id: 'wraith',    label: 'Wraith',    baseHex: '#4f445c', hp: 1.25, atk: 1.4, speed: 4.6, scale: 1.1 },
      { id: 'drake',     label: 'Drake',     baseHex: '#8c3b2b', hp: 1.85, atk: 1.55, speed: 4.8, scale: 1.35 },
      { id: 'minotaur',  label: 'Minotaur',  baseHex: '#69391e', hp: 2.0, atk: 1.5, speed: 3.8, scale: 1.5 },
      { id: 'harpy',     label: 'Harpy',     baseHex: '#7a5469', hp: 1.1, atk: 1.2, speed: 5.2, scale: 1.0 },
      { id: 'chimera',   label: 'Chimera',   baseHex: '#6b3848', hp: 3.2, atk: 1.85, speed: 4.4, scale: 1.7 }
    ];

    var BESTIARY_PREFIXES = [
      'Moss', 'Bramble', 'Dawn', 'Dusk', 'Timber', 'Ash', 'Frost', 'Gale',
      'Cinder', 'Iron', 'Amber', 'Obsidian', 'Gloom', 'Blight', 'Storm', 'Runic',
      'Crystal', 'Void', 'Astral', 'Elder', 'Radiant', 'Shadow', 'Apex'
    ];

    function pickMonsterTemperament(archetypeId, isBoss, seed) {
      if (isBoss) return 'hostile';
      if (archetypeId === 'wolf' || archetypeId === 'orc' || archetypeId === 'drake' ||
          archetypeId === 'minotaur' || archetypeId === 'wraith' || archetypeId === 'chimera') {
        return 'hostile';
      }
      if (archetypeId === 'slime' || archetypeId === 'elemental') return 'passive';
      var r = Math.abs(Math.sin((seed || 1) * 12.9898) * 43758.5453) % 1;
      if (r < 0.34) return 'passive';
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
          var pref = BESTIARY_PREFIXES[(v + a * 2) % BESTIARY_PREFIXES.length];
          list.push({
            id: 'm_' + idx,
            name: (isBoss ? '👑 ' : '') + pref + ' ' + arch.label,
            archetype: arch.id,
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
      potions: 3,
      tp: 2,
      hp: 120,
      maxHp: 120,
      mp: 60,
      maxMp: 60,
      blocking: false,
      attackCd: 0,
      slashAnim: 0,
      cooldowns: [0, 0, 0, 0],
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
    var trees = [], gatherNodes = [], monsters = [], groundDrops = [], projectiles = [], particles = [], vfxEffects = [], landmarks = [];
    var portalMesh = null, buyerNpc = null, groundMesh = null, hemiLight = null, sunLight = null, rimLight = null;
    var waterMat = null, grassUniforms = { uTime: { value: 0 } };
    var poolLights = { portal: null, lanterns: [], flash: null, flashTimer: 0 };
    var galaxyTex = null;
    var remoteAvatars = new Map();
    var targetMonster = null;
    var nearestLoot = null;
    var nearestInteract = null;
    var titleAngle = 0;
    var animTime = 0;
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
          gold: state.gold, wood: state.wood, potions: state.potions, tp: state.tp,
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
        ['realm','maxRealmUnlocked','level','xp','xpToNext','gold','wood','potions','tp','uidCounter'].forEach(function (k) {
          if (typeof d[k] === 'number' && isFinite(d[k])) state[k] = d[k];
        });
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
      m.respawnTimer = m.def.boss ? 28 : 16;
      if (m.group) m.group.visible = false;
      if (targetMonster === m) targetMonster = null;

      var xpGain = Math.round(m.def.xp * (1 + (buffs.xpGain || 0) / 100));
      var goldGain = Math.round(m.def.gold * (1 + (buffs.goldFind || 0) / 100));
      state.xp += xpGain;
      state.gold += goldGain;
      state.bestiaryKills[m.def.id] = (state.bestiaryKills[m.def.id] || 0) + 1;
      spawnFloatText('+' + xpGain + ' XP  +' + goldGain + 'g', '#ffe06b');
      checkLevelUp();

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
        camera = new THREE.PerspectiveCamera(65, w / h, 0.1, 280);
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
    function clearWorld() {
      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }
      groundDrops.forEach(function (d) {
        if (d.labelEl && d.labelEl.parentNode) d.labelEl.parentNode.removeChild(d.labelEl);
      });
      trees = []; gatherNodes = []; monsters = []; groundDrops = []; projectiles = []; particles = []; vfxEffects = []; landmarks = [];
      portalMesh = null; buyerNpc = null; waterMat = null; targetMonster = null; nearestLoot = null; nearestInteract = null;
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

    function loadRealm(realmIdx, spawnAtPortal) {
      clearWorld();
      state.realm = clamp(realmIdx, 0, REALMS.length - 1);
      var realm = REALMS[state.realm];
      var PA = window.PainterlyArt;
      var OM = window.OrganicModels;

      worldGroup = new THREE.Group();
      scene.add(worldGroup);

      scene.background = new THREE.Color(realm.sky);
      scene.fog = new THREE.FogExp2(realm.fog, 0.0072);
      if (hemiLight) hemiLight.color.set(realm.sky);

      // Painterly Sky Dome & Horizon Sun/Moon Glow
      if (PA && PA.buildSkyDome) {
        worldGroup.add(PA.buildSkyDome(realm));
      }

      // 360° Distant Hazy Mountain Ring for Witcher 3 / Elder Scrolls horizon depth
      if (OM) {
        var mtnGeo = new THREE.CylinderGeometry(168, 195, 42, 64, 4, true);
        var mPos = mtnGeo.attributes.position;
        for (var mi = 0; mi < mPos.count; mi++) {
          var mx = mPos.getX(mi), my = mPos.getY(mi), mz = mPos.getZ(mi);
          if (my > -10) {
            var ang = Math.atan2(mz, mx);
            var peak = Math.sin(ang * 5 + realm.id) * 14 + Math.cos(ang * 11 - realm.id * 2) * 8 + Math.sin(ang * 23) * 4;
            mPos.setY(mi, my + peak * ((my + 21) / 42));
          }
        }
        mtnGeo.computeVertexNormals();
        var mtnMat = OM.makePainterlyMat({
          color: new THREE.Color(realm.fog).lerp(new THREE.Color(realm.groundAlt || realm.ground), 0.36),
          roughness: 0.96,
          side: THREE.DoubleSide
        });
        var mtnRing = new THREE.Mesh(mtnGeo, mtnMat);
        mtnRing.position.y = 8;
        worldGroup.add(mtnRing);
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

      // Sculpted 96x96 High-Detail Terrain with full multi-map PBR + biome vertex shading
      var geo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, 96, 96);
      geo.rotateX(-Math.PI / 2);
      var pos = geo.attributes.position;
      var vCols = new Float32Array(pos.count * 3);
      for (var i = 0; i < pos.count; i++) {
        var gx = pos.getX(i), gz = pos.getZ(i);
        var gy = getTerrainHeight(gx, gz);
        pos.setY(i, gy);

        // Natural valley grass shading + damp soil around pond & trail verges
        var shade = clamp(0.84 + gy * 0.07, 0.68, 1.14);
        var cr = shade, cg = shade, cb = shade * 0.97;
        if (state.realm === 0) {
          cr *= 0.88; cg *= 1.05; cb *= 0.82;
          if (gy < -0.15) {
            cr *= 0.78; cg *= 0.80; cb *= 0.76;
          }
          var pathDist = Math.abs(gx) + Math.max(0, gz - 12) * 0.6;
          if (gz > -13 && gz < 18 && pathDist < 3.6) {
            var pf = 1 - pathDist / 3.6;
            cr = cr * (1 - pf * 0.35) + 1.05 * pf * 0.35;
            cg = cg * (1 - pf * 0.35) + 0.91 * pf * 0.35;
            cb = cb * (1 - pf * 0.35) + 0.72 * pf * 0.35;
          }
        }
        vCols[i * 3] = cr;
        vCols[i * 3 + 1] = cg;
        vCols[i * 3 + 2] = cb;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
      geo.computeVertexNormals();

      var tTex = PA ? PA.makeTerrainTextures(realm) : {};
      var groundMat = OM
        ? OM.makePainterlyMat({
            color: 0xffffff,
            map: tTex.map || null,
            normalMap: tTex.normalMap || null,
            normalScale: new THREE.Vector2(1.25, 1.25),
            roughnessMap: tTex.roughnessMap || null,
            roughness: tTex.roughnessMap ? 1.0 : 0.94,
            envMapIntensity: 0.55,
            vertexColors: true
          })
        : new THREE.MeshToonMaterial({ color: realm.ground, gradientMap: toonGrad });
      groundMesh = new THREE.Mesh(geo, groundMat);
      groundMesh.receiveShadow = true;
      worldGroup.add(groundMesh);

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
          if (OM && OM.buildOrganicCottage) {
            worldGroup.add(OM.buildOrganicCottage(c[0], c[1], c[2]));
          }
        });

        // Warm glowing village lantern posts
        if (OM && OM.buildLanternPost) {
          [[-4.8, -8.5], [4.8, -8.5], [-7.5, 4.5], [7.5, 4.5]].forEach(function (lp) {
            var lpost = OM.buildLanternPost(lp[0], lp[1]);
            worldGroup.add(lpost);
            lanternPosts.push(lpost);
          });
        }

        // Sculpted Timber Buyer NPC
        if (OM && OM.buildTimberBuyerNpc) {
          buyerNpc = OM.buildTimberBuyerNpc();
          worldGroup.add(buyerNpc);
        }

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

        // Rippling Normal-Mapped Reflective Pond Water at (24, 26)
        if (PA && PA.makeWaterNormalMap) {
          var wNorm = PA.makeWaterNormalMap();
          waterMat = new THREE.MeshStandardMaterial({
            color: 0x2a4547,
            normalMap: wNorm,
            normalScale: new THREE.Vector2(0.55, 0.55),
            roughness: 0.08,
            metalness: 0.28,
            envMapIntensity: 1.9,
            transparent: true,
            opacity: 0.88
          });
          var pondMesh = new THREE.Mesh(new THREE.CircleGeometry(10.2, 32), waterMat);
          pondMesh.rotation.x = -Math.PI / 2;
          pondMesh.position.set(24, -0.22, 26);
          pondMesh.receiveShadow = true;
          worldGroup.add(pondMesh);

          if (OM && OM.buildOrganicBoulder) {
            for (var sb = 0; sb < 5; sb++) {
              var sba = sb * 1.25 + 0.4;
              var sbx = 24 + Math.cos(sba) * 9.1, sbz = 26 + Math.sin(sba) * 9.1;
              var shoreRock = OM.buildOrganicBoulder(realm.groundAlt, 0.85 + (sb % 3) * 0.25, sb + 12.1);
              shoreRock.position.set(sbx, getTerrainHeight(sbx, sbz) + 0.1, sbz);
              shoreRock.rotation.y = sba;
              worldGroup.add(shoreRock);
            }
          }
        }
      }

      // Winding Dirt Roads / Trails (ground-hugging PBR road ribbons)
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

      // Hilltop Stone Watchtower for skyline depth across all realms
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

      // 110 Choppable Organic Trees (avoiding pond, mill, and watchtower footprints)
      for (var t = 0; t < TREE_COUNT; t++) {
        var tx, tz;
        if (state.realm === 0 && t < 8) {
          var a8 = (t / 8) * Math.PI * 2 + 0.25;
          var r8 = 21 + (t % 2) * 3.5;
          tx = Math.cos(a8) * r8; tz = Math.sin(a8) * r8;
        } else {
          var ang = (t * 2.39996) + state.realm;
          var rad = (state.realm === 0 ? 27 : 14) + ((t * 19.7) % (WORLD_HALF - 34));
          tx = clamp(Math.cos(ang) * rad, -WORLD_HALF + 8, WORLD_HALF - 8);
          tz = clamp(Math.sin(ang) * rad, -WORLD_HALF + 8, WORLD_HALF - 8);
        }
        if (state.realm === 0) {
          if (Math.hypot(tx - 24, tz - 26) < 12.2) { tx -= 13; tz -= 9; }
          if (Math.hypot(tx - millX, tz - millZ) < 6.8) { tx -= 8; }
        }
        if (Math.hypot(tx - wtX, tz - wtZ) < 6.8) { tx += 8; tz += 6; }

        var ty = getTerrainHeight(tx, tz);
        var treeBuilt = OM && OM.buildOrganicTree
          ? OM.buildOrganicTree(realm, t)
          : { group: new THREE.Group(), pivot: new THREE.Group() };
        treeBuilt.group.position.set(tx, ty, tz);
        worldGroup.add(treeBuilt.group);
        trees.push({
          group: treeBuilt.group, pivot: treeBuilt.pivot,
          x: tx, z: tz, y: ty, hp: 3, maxHp: 3,
          felled: false, fallAmt: 0, fallDir: Math.random() * Math.PI * 2, shake: 0, respawn: 0
        });
      }

      // 24 Sculpted Crystal & Ore Gather Nodes
      for (var gn = 0; gn < NODE_COUNT; gn++) {
        var na = (gn / NODE_COUNT) * Math.PI * 2 + state.realm * 0.7;
        var nr = 24 + ((gn * 17) % 72);
        var nx = Math.cos(na) * nr, nz = Math.sin(na) * nr;
        if (state.realm === 0 && Math.hypot(nx - 24, nz - 26) < 11) { nx -= 12; }
        var ny = getTerrainHeight(nx, nz);
        var kind = gn % 2 === 0 ? 'crystal' : 'ore';
        var ng = OM && OM.buildGatherNode ? OM.buildGatherNode(kind, realm, gn) : new THREE.Group();
        ng.position.set(nx, ny, nz);
        worldGroup.add(ng);
        gatherNodes.push({ group: ng, x: nx, z: nz, y: ny, active: true, respawn: 0, kind: kind });
      }

      // Wind-Swaying Instanced Grass & Wildflower Tufts (1 draw call for 460 tufts!)
      if (PA && PA.makeGrassTuftTexture && THREE.InstancedMesh) {
        var tuftCount = 460;
        var grassTex = PA.makeGrassTuftTexture(realm.ground, realm.accent);
        var tuftGeo = buildGrassTuftClusterGeo();
        var tuftMat = new THREE.MeshLambertMaterial({ map: grassTex, alphaTest: 0.35, side: THREE.DoubleSide });
        tuftMat.onBeforeCompile = function (shader) {
          shader.uniforms.uTime = grassUniforms.uTime;
          shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n  float wPhase = position.x * 0.7;\n  #ifdef USE_INSTANCING\n  wPhase = instanceMatrix[3][0] * 0.42 + instanceMatrix[3][2] * 0.36;\n  #endif\n  float sway = sin(uTime * 1.9 + wPhase) * 0.14 * uv.y;\n  transformed.x += sway;\n  transformed.z += sway * 0.45;'
          );
        };
        var tuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
        var dummy = new THREE.Object3D();
        var placed = 0;
        for (var gi = 0; gi < tuftCount * 2 && placed < tuftCount; gi++) {
          var ga = gi * 2.39996 + state.realm * 1.7;
          var gr = 17.5 + ((gi * 23.1) % (WORLD_HALF - 22));
          var gx2 = Math.cos(ga) * gr, gz2 = Math.sin(ga) * gr;
          if (state.realm === 0 && (Math.hypot(gx2, gz2) < 16.5 || Math.hypot(gx2 - 24, gz2 - 26) < 8.8)) continue;
          dummy.position.set(gx2, getTerrainHeight(gx2, gz2) - 0.04, gz2);
          dummy.rotation.set(0, (gi * 1.17) % (Math.PI * 2), 0);
          var gs = 0.78 + ((gi * 13) % 10) * 0.07;
          dummy.scale.set(gs, gs * (0.85 + (gi % 4) * 0.14), gs);
          dummy.updateMatrix();
          tuftMesh.setMatrixAt(placed++, dummy.matrix);
        }
        tuftMesh.count = placed;
        tuftMesh.instanceMatrix.needsUpdate = true;
        worldGroup.add(tuftMesh);
      }

      // Sculpted Fieldstone Perimeter Boulders + Poly Haven 3D Photogrammetry Props
      if (OM && OM.buildOrganicBoulder) {
        var bCount = (THREE.GLTFLoader && state.realm <= 5) ? 12 : 32;
        for (var bi = 0; bi < bCount; bi++) {
          var ba = bi * 2.71 + state.realm * 0.9;
          var br = 24 + ((bi * 29) % 82);
          var bx = Math.cos(ba) * br, bz = Math.sin(ba) * br;
          if (state.realm === 0 && Math.hypot(bx - 24, bz - 26) < 10.5) continue;
          var boulder = OM.buildOrganicBoulder(realm.groundAlt, 0.75 + (bi % 4) * 0.38, bi + state.realm * 7);
          boulder.position.set(bx, getTerrainHeight(bx, bz) + 0.12, bz);
          boulder.rotation.y = ba;
          worldGroup.add(boulder);
        }
      }
      if (OM && OM.populatePolyHavenProps) {
        OM.populatePolyHavenProps(worldGroup, realm, getTerrainHeight, lanternPosts);
      }

      // Sync pooled dynamic PointLights without shader recompilation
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

      // Spawn Monsters from realm-matched BESTIARY
      var pool = BESTIARY.filter(function (b) { return b.realm === state.realm; });
      if (!pool.length) pool = BESTIARY.slice(0, 20);
      for (var mIdx = 0; mIdx < MONSTER_COUNT; mIdx++) {
        var def = mIdx === 0 ? (pool.find(function (b) { return b.boss; }) || pool[pool.length - 1]) : pool[mIdx % pool.length];
        var ma = (mIdx / MONSTER_COUNT) * Math.PI * 2 + Math.random() * 0.2;
        var mr = mIdx === 0 ? 44 : (26 + ((mIdx * 11) % 68));
        var mx = Math.cos(ma) * mr, mz = Math.sin(ma) * mr;
        var my = getTerrainHeight(mx, mz);
        var mg = buildMonsterMesh(def);
        mg.position.set(mx, my, mz);
        worldGroup.add(mg);
        monsters.push({
          def: def, group: mg, hp: def.maxHp, maxHp: def.maxHp,
          homeX: mx, homeZ: mz, wanderX: mx, wanderZ: mz, wanderTimer: 1 + Math.random() * 3,
          dead: false, provoked: false, slowTimer: 0, attackTimer: 0.8 + Math.random(),
          respawnTimer: 0, hitFlash: 0, moving: false
        });
      }

      // Player position + locked flat horizon
      playerPos.x = 0; playerPos.z = spawnAtPortal ? -4.5 : 7.5;
      playerPos.y = getTerrainHeight(playerPos.x, playerPos.z) + 1.75;
      playerVel.x = 0; playerVel.y = 0; playerVel.z = 0;
      camYaw = 0; camPitch = -0.05;
      camera.position.set(playerPos.x, playerPos.y, playerPos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = camYaw;
      camera.rotation.x = camPitch;
      camera.rotation.z = 0;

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

      buildWeaponRig();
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
      state.attackCd = Math.max(0.22, 0.56 / (1 + (buffs.atkSpeed || 0) / 100));
      state.slashAnim = 1.0;
      playTone(190, 0.1, 'sawtooth', 0.05);
      if (window.CoopNet && window.CoopNet.isConnected()) window.CoopNet.sendEvent('slash', {});

      var reach = 4.6 + (buffs.reach || 0);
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
          if (dot > 0.2 || dist < 2.4) { bestD = dist; bestM = m; }
        }
      }
      if (bestM) {
        dealDamageToMonster(bestM, buffs.atk, false);
        return;
      }

      // Otherwise chop nearby tree!
      var bestT = null, bestTD = 5.2;
      for (var t = 0; t < trees.length; t++) {
        var tr = trees[t];
        if (tr.felled) continue;
        var td = Math.hypot(tr.x - playerPos.x, tr.z - playerPos.z);
        if (td < bestTD) { bestTD = td; bestT = tr; }
      }
      if (bestT) chopTree(bestT);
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
            dealDamageToMonster(m, buffs.atk * sp.dmgMult, true);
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
      projectiles.push({ mesh: pGroup, colorHex: colHexStr, colorNum: col, vx: dirX * 28, vy: dirY * 28, vz: dirZ * 28, dmg: buffs.atk * sp.dmgMult, life: 1.4, trailT: 0 });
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
      if (nearestInteract === 'portal') { openModal('realms'); return; }

      for (var i = 0; i < gatherNodes.length; i++) {
        var gn = gatherNodes[i];
        if (!gn.active) continue;
        if (Math.hypot(gn.x - playerPos.x, gn.z - playerPos.z) < 4.5) {
          gn.active = false; gn.respawn = 35; gn.group.visible = false;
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
        if (!tr.felled && Math.hypot(tr.x - playerPos.x, tr.z - playerPos.z) < 5.0) { chopTree(tr); return; }
      }
      showToast('Nothing in range to gather');
    }

    /* ==================== GAME LOOP ==================== */
    function updateGame(dt) {
      if (!scene || !camera) return;
      animTime += dt;
      grassUniforms.uTime.value = animTime;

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
        if (poolLights.portal) {
          poolLights.portal.intensity = 1.2 + Math.sin(animTime * 2.8) * 0.28;
        }
        for (var lpi = 0; lpi < poolLights.lanterns.length; lpi++) {
          var pl = poolLights.lanterns[lpi];
          if (state.realm === 0) {
            pl.intensity = 1.12 + Math.sin(animTime * 7.5 + lpi * 2.1) * 0.14;
          }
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

      if (!state.running) {
        // Orbit around Safe Village plaza with strictly locked horizon (Z = 0)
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
        if (buyerNpc) buyerNpc.position.y = 0;
        stepEnvironmentFX();
        renderer.render(scene, camera);
        return;
      }

      // Regen HP/MP
      state.hp = Math.min(state.maxHp, state.hp + (buffs.hpRegen || 0) * dt);
      state.mp = Math.min(state.maxMp, state.mp + (buffs.mpRegen || 0) * dt);
      if (state.attackCd > 0) state.attackCd = Math.max(0, state.attackCd - dt);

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

      var moveSpd = 9.2 * (1 + (buffs.moveSpeed || 0) / 100) * (state.blocking ? 0.6 : 1);
      var sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
      var vx = (mx * cosY + mz * sinY) * moveSpd;
      var vz = (-mx * sinY + mz * cosY) * moveSpd;

      playerPos.x = clamp(playerPos.x + vx * dt, -WORLD_HALF + 4, WORLD_HALF - 4);
      playerPos.z = clamp(playerPos.z + vz * dt, -WORLD_HALF + 4, WORLD_HALF - 4);

      playerVel.y -= 24 * dt;
      playerPos.y += playerVel.y * dt;
      var groundY = getTerrainHeight(playerPos.x, playerPos.z) + 1.75;
      if (playerPos.y <= groundY) {
        playerPos.y = groundY;
        playerVel.y = 0;
        grounded = true;
      }

      // Apply locked horizon camera transform
      camera.position.set(playerPos.x, playerPos.y, playerPos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = camYaw;
      camera.rotation.x = camPitch;
      camera.rotation.z = 0;

      if (sunLight && sunLight.target) {
        sunLight.position.set(playerPos.x + 36, playerPos.y + 44, playerPos.z + 32);
        sunLight.target.position.set(playerPos.x, playerPos.y - 1.75, playerPos.z);
      }

      stepEnvironmentFX();

      // Animate weapon/shield rig, slash crescent arc & live Cosmic equipped shimmer
      if (weaponRig) {
        var sw = weaponRig.getObjectByName('swordGroup');
        if (sw) {
          if (state.slashAnim > 0) {
            state.slashAnim = Math.max(0, state.slashAnim - dt * 4.5);
            var swing = Math.sin((1 - state.slashAnim) * Math.PI);
            sw.rotation.x = 0.18 - swing * 1.15;
            sw.rotation.y = -0.28 + swing * 0.9;
            sw.rotation.z = -0.18 - swing * 0.35;
            if (slashArcMat && slashArcMesh) {
              slashArcMat.opacity = Math.sin(state.slashAnim * Math.PI) * 0.85;
              slashArcMesh.rotation.z = (0.5 - state.slashAnim) * 0.65;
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
      if (buyerNpc) buyerNpc.position.y = 0;

      // Trees falling / respawn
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

      // Gather nodes respawn & crystal shimmer
      for (var gn = 0; gn < gatherNodes.length; gn++) {
        var node = gatherNodes[gn];
        if (!node.active) {
          node.respawn -= dt;
          if (node.respawn <= 0) { node.active = true; node.group.visible = true; }
        } else if (node.kind === 'crystal' && node.group.userData.spinTarget) {
          node.group.userData.spinTarget.rotation.y += dt * 0.65;
        }
      }

      // Projectiles & trailing glow motes
      for (var p = projectiles.length - 1; p >= 0; p--) {
        var pr = projectiles[p];
        pr.life -= dt;
        pr.trailT = (pr.trailT || 0) + dt;
        pr.mesh.position.x += pr.vx * dt; pr.mesh.position.y += pr.vy * dt; pr.mesh.position.z += pr.vz * dt;
        pr.mesh.rotation.y += dt * 7;
        if (pr.trailT > 0.04) {
          pr.trailT = 0;
          spawnPainterlyBurst(pr.mesh.position.x, pr.mesh.position.y, pr.mesh.position.z, pr.colorHex || '#ff6b2b', 1, 0.35);
        }
        var hit = false;
        for (var mi = 0; mi < monsters.length; mi++) {
          var mm = monsters[mi];
          if (mm.dead) continue;
          if (Math.hypot(mm.group.position.x - pr.mesh.position.x, mm.group.position.z - pr.mesh.position.z) < 1.3 * mm.def.scale) {
            dealDamageToMonster(mm, pr.dmg, true); hit = true; break;
          }
        }
        if (hit || pr.life <= 0) {
          if (hit) spawnPainterlyBurst(pr.mesh.position.x, pr.mesh.position.y, pr.mesh.position.z, pr.colorHex || '#ff6b2b', 10, 2.2);
          worldGroup.remove(pr.mesh); projectiles.splice(p, 1);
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

      // Monsters AI (Hostile / Neutral / Passive temperaments) & Organic Animations
      var inVillage = (state.realm === 0 && Math.hypot(playerPos.x, playerPos.z) < VILLAGE_SAFE_R);
      var closestTarget = null, closestTD = 26;
      for (var i = 0; i < monsters.length; i++) {
        var m = monsters[i];
        if (m.dead) {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) {
            m.dead = false; m.hp = m.maxHp; m.provoked = false; m.slowTimer = 0;
            m.group.position.set(m.homeX, getTerrainHeight(m.homeX, m.homeZ), m.homeZ);
            m.group.visible = true;
          }
          continue;
        }
        if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
        var mdx = playerPos.x - m.group.position.x, mdz = playerPos.z - m.group.position.z;
        var mDist = Math.hypot(mdx, mdz);
        if (mDist < closestTD) { closestTD = mDist; closestTarget = m; }

        var spd = m.def.speed * (m.slowTimer > 0 ? 0.5 : 1);
        var shouldChase = false, shouldFlee = false;
        m.moving = false;

        if (m.def.temperament === 'hostile') {
          if (!inVillage && mDist < 11) shouldChase = true;
        } else if (m.def.temperament === 'neutral') {
          if (inVillage || mDist > 24) m.provoked = false;
          if (m.provoked && !inVillage) shouldChase = true;
        } else if (m.def.temperament === 'passive') {
          if (m.hp < m.maxHp && mDist < 14) shouldFlee = true;
        }

        if (shouldChase) {
          if (mDist > 2.1 + m.def.scale * 0.45) {
            m.group.position.x += (mdx / mDist) * spd * dt;
            m.group.position.z += (mdz / mDist) * spd * dt;
            m.moving = true;
          } else {
            m.attackTimer -= dt;
            if (m.attackTimer <= 0) {
              m.attackTimer = 1.25;
              if (Math.random() * 100 < (buffs.dodge || 0)) {
                spawnFloatText('DODGE', '#7ef7a5');
              } else {
                var incoming = Math.max(1, m.def.atk - (buffs.armor || 0) * 0.55);
                if (state.blocking) incoming *= 1 - (buffs.blockGuard || 45) / 100;
                incoming = Math.max(1, Math.round(incoming));
                state.hp -= incoming;
                flashDamage();
                spawnFloatText('-' + incoming, '#ff6b6b');
                if ((buffs.thorns || 0) > 0) {
                  var refl = Math.max(1, Math.round(incoming * buffs.thorns / 100));
                  m.hp -= refl;
                  if (m.hp <= 0) killMonster(m);
                  if (m.dead) continue;
                }
                if (state.hp <= 0) {
                  state.hp = state.maxHp; state.mp = state.maxMp;
                  playerPos.x = 0; playerPos.z = 7.5; playerPos.y = getTerrainHeight(0, 7.5) + 1.75;
                  showToast('Defeated! Returned to Safe Spawn.', 2400);
                }
              }
            }
          }
          m.group.rotation.y = Math.atan2(mdx, mdz);
        } else if (shouldFlee) {
          m.group.position.x = clamp(m.group.position.x - (mdx / Math.max(0.1, mDist)) * spd * 0.9 * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
          m.group.position.z = clamp(m.group.position.z - (mdz / Math.max(0.1, mDist)) * spd * 0.9 * dt, -WORLD_HALF + 6, WORLD_HALF - 6);
          m.group.rotation.y = Math.atan2(-mdx, -mdz);
          m.moving = true;
        } else {
          // Gentle natural wandering around home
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
        if (m.def.archetype === 'wraith' || m.def.archetype === 'elemental') m.group.position.y += Math.sin(animTime * 2.5 + i) * 0.25;

        // Lifelike 3D GLB animations (breathing, stride bounce, hovering wings, and hitFlash glow)
        var anim = m.group.userData && m.group.userData.anim;
        if (anim) {
          var pop = m.hitFlash > 0 ? (1 + (m.hitFlash / 0.14) * 0.12) : 1;
          m.group.scale.set(m.def.scale * pop, m.def.scale * (2 - pop), m.def.scale * pop);
          if (anim.visualPivot) {
            var breathe = Math.sin(animTime * 2.6 + i) * 0.025;
            var strideT = m.moving ? animTime * 9.5 + i : animTime * 2.2 + i;
            var bob = m.moving ? Math.abs(Math.sin(strideT)) * 0.09 : Math.sin(strideT) * 0.02;
            var hoverOff = (anim.hoverBase || 0) + (anim.hoverBase ? Math.sin(animTime * 2.8 + i) * 0.12 : 0);
            anim.visualPivot.position.y = bob + hoverOff;
            anim.visualPivot.rotation.z = m.moving ? Math.sin(strideT) * 0.045 : Math.sin(animTime * 1.4 + i) * 0.015;
            anim.visualPivot.rotation.x = m.moving ? 0.07 : 0;
            anim.visualPivot.scale.set(1 - breathe * 0.4, 1 + breathe, 1 - breathe * 0.4);
          }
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

      // Check Timber Buyer / Portal proximity
      nearestInteract = null;
      if (buyerNpc && Math.hypot(buyerNpc.position.x - playerPos.x, buyerNpc.position.z - playerPos.z) < 5.0) nearestInteract = 'buyer';
      else if (portalMesh && Math.hypot(portalMesh.position.x - playerPos.x, portalMesh.position.z - playerPos.z) < 5.2) nearestInteract = 'portal';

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
      lvEl.textContent = 'Lv ' + state.level;
      document.getElementById('hud-realm').textContent = REALMS[state.realm].name.split(' ')[0];
      document.getElementById('hud-gold').textContent = String(state.gold);
      document.getElementById('hud-wood').textContent = String(state.wood);
      document.getElementById('hud-tp').textContent = state.tp + ' TP';
      document.getElementById('btn-talents').classList.toggle('has-tp', state.tp > 0);

      document.getElementById('hp-fill').style.width = clamp((state.hp / state.maxHp) * 100, 0, 100) + '%';
      document.getElementById('hp-text').textContent = Math.round(state.hp) + ' / ' + state.maxHp;
      document.getElementById('mp-fill').style.width = clamp((state.mp / state.maxMp) * 100, 0, 100) + '%';
      document.getElementById('mp-text').textContent = Math.round(state.mp) + ' / ' + state.maxMp;
      document.getElementById('xp-fill').style.width = clamp((state.xp / state.xpToNext) * 100, 0, 100) + '%';
      document.getElementById('xp-text').textContent = state.xp + ' / ' + state.xpToNext + ' XP';

      document.getElementById('btn-pot').textContent = 'POT (' + state.potions + ')';
      var gBtn = document.getElementById('btn-gather');
      if (nearestLoot) {
        gBtn.textContent = 'PICK UP (E)';
        gBtn.classList.add('loot-ready');
      } else if (nearestInteract === 'buyer') {
        gBtn.textContent = 'SELL WOOD';
        gBtn.classList.add('loot-ready');
      } else if (nearestInteract === 'portal') {
        gBtn.textContent = 'PORTAL (E)';
        gBtn.classList.remove('loot-ready');
      } else {
        gBtn.textContent = 'GATHER (E)';
        gBtn.classList.remove('loot-ready');
      }

      var tb = document.getElementById('target-bar');
      if (targetMonster && !targetMonster.dead) {
        tb.style.display = 'block';
        var tTag = targetMonster.def.temperament === 'hostile' ? '[Hostile] ' : targetMonster.def.temperament === 'passive' ? '[Docile] ' : '';
        document.getElementById('target-name').textContent = tTag + targetMonster.def.name + ' (Lv ' + targetMonster.def.level + ')';
        var tf = document.getElementById('target-hp-fill');
        tf.style.width = clamp((targetMonster.hp / targetMonster.maxHp) * 100, 0, 100) + '%';
        tf.style.background = targetMonster.def.temperament === 'hostile' ? '#ef4444' : targetMonster.def.temperament === 'passive' ? '#4ade80' : '#f59e0b';
      } else {
        tb.style.display = 'none';
      }
    }

    function openModal(kind) {
      activeModal = kind;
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
            '<span style="font-size:11px;color:#cbd5e1">Lv ' + b.level + ' · ' + REALMS[b.realm].name + ' · ' + ti + '</span>' +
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
      blockBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); blockTouchIds.add(e.pointerId); state.blocking = true; blockBtn.classList.add('active'); });
      function endBlock(e) { blockTouchIds.delete(e.pointerId); if (blockTouchIds.size === 0) { state.blocking = false; blockBtn.classList.remove('active'); } }
      blockBtn.addEventListener('pointerup', endBlock); blockBtn.addEventListener('pointercancel', endBlock);

      document.getElementById('btn-jump').addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (grounded) { playerVel.y = 10.2 * (1 + (buffs.jumpBoost || 0) / 100); grounded = false; }
      });
      document.getElementById('btn-gather').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); performGatherOrInteract(); });
      document.getElementById('btn-pot').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); usePotion(); });

      document.querySelectorAll('.spell-btn').forEach(function (sb) {
        sb.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); castSpell(Number(sb.getAttribute('data-spell'))); });
      });

      document.getElementById('btn-bag').onclick = function () { openModal('bag'); };
      document.getElementById('btn-talents').onclick = function () { openModal('talents'); };
      document.getElementById('btn-bestiary').onclick = function () { openModal('bestiary'); };
      document.getElementById('btn-realms').onclick = function () { openModal('realms'); };
      document.getElementById('modal-close').onclick = closeModal;
      document.getElementById('modal-backdrop').addEventListener('click', function (e) { if (e.target.id === 'modal-backdrop') closeModal(); });

      window.addEventListener('keydown', function (e) {
        keys[e.code] = true;
        if (activeModal && e.code === 'Escape') { closeModal(); return; }
        if (!state.running) return;
        if (e.code === 'Space' && grounded) { playerVel.y = 10.2 * (1 + (buffs.jumpBoost || 0) / 100); grounded = false; }
        else if (e.code === 'KeyE') performGatherOrInteract();
        else if (e.code === 'KeyF' || e.code === 'KeyJ') performSlash();
        else if (e.code === 'KeyQ') usePotion();
        else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { state.blocking = true; blockBtn.classList.add('active'); }
        else if (e.code === 'Digit1') castSpell(0);
        else if (e.code === 'Digit2') castSpell(1);
        else if (e.code === 'Digit3') castSpell(2);
        else if (e.code === 'Digit4') castSpell(3);
        else if (e.code === 'KeyI') openModal('bag');
        else if (e.code === 'KeyT') openModal('talents');
        else if (e.code === 'KeyB') openModal('bestiary');
        else if (e.code === 'KeyR') openModal('realms');
      });
      window.addEventListener('keyup', function (e) {
        keys[e.code] = false;
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { state.blocking = false; blockBtn.classList.remove('active'); }
      });

      window.addEventListener('resize', function () { if (renderer && camera) initRendererAndCameraSafe(); });
    }

    /* ==================== START & BOOTSTRAP ==================== */
    function startGame() {
      if (state.running) return;
      if (!scene || !camera || !renderer) { showToast('World still loading…'); return; }
      state.running = true;
      document.getElementById('title-screen').style.display = 'none';
      document.getElementById('hud').style.display = 'block';
      document.getElementById('crosshair').style.display = 'block';
      playerPos.x = 0; playerPos.z = 7.5; playerPos.y = getTerrainHeight(0, 7.5) + 1.75;
      camYaw = 0; camPitch = -0.05;
      camera.rotation.order = 'YXZ';
      camera.rotation.z = 0;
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
