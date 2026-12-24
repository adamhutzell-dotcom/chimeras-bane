(function (global) {
  'use strict';

  var HUNTER_RANKS = [
    { id: 'E', title: 'E-Rank Hunter',   color: '#94a3b8', maxShadows: 1, dmgMult: 1.00 },
    { id: 'D', title: 'D-Rank Hunter',   color: '#34d399', maxShadows: 1, dmgMult: 1.08 },
    { id: 'C', title: 'C-Rank Hunter',   color: '#38bdf8', maxShadows: 2, dmgMult: 1.16 },
    { id: 'B', title: 'B-Rank Hunter',   color: '#a78bfa', maxShadows: 2, dmgMult: 1.25 },
    { id: 'A', title: 'A-Rank Hunter',   color: '#fbbf24', maxShadows: 2, dmgMult: 1.36 },
    { id: 'S', title: 'S-Rank Hunter',   color: '#f97316', maxShadows: 3, dmgMult: 1.50 },
    { id: 'M', title: 'Shadow Monarch',  color: '#d946ef', maxShadows: 4, dmgMult: 1.72 }
  ];

  var QUEST_CHAPTERS = [
    {
      id: 'q1', rankReward: 'D',
      title: 'I. The System Awakening',
      giver: 'Haven Merchant & System',
      story: 'Dimensional Gates have fractured Emerald Meadows. Prove your E-Rank awakening by felling nearby beasts and mining raw ore from hillside veins.',
      goals: { kill: 4, mine: 2 },
      rewards: { xp: 180, gold: 65, tp: 2, potions: 2 }
    },
    {
      id: 'q2', rankReward: 'D',
      title: 'II. Steel of the Haven Forge',
      giver: 'Haven Blacksmith',
      story: 'A hunter is only as strong as their steel. Chop timber, gather ore, and forge custom war-gear at the Blacksmith Anvil.',
      goals: { chop: 4, forge: 1 },
      rewards: { xp: 320, gold: 110, tp: 2 }
    },
    {
      id: 'q3', rankReward: 'C',
      title: 'III. The Red Gate Breach',
      giver: 'System Warning',
      story: 'A glowing Dungeon Raid Gate pulses beyond Sunlit Haven. Enter any Raid Gate, defeat its guardian wave, and command "Arise!" to summon a Shadow Ally.',
      goals: { gate: 1, arise: 1 },
      rewards: { xp: 620, gold: 210, tp: 3 }
    },
    {
      id: 'q4', rankReward: 'B',
      title: 'IV. Shadows of Whispering Pines',
      giver: 'Watch Captain',
      story: 'Predators stalk the mist-shrouded timber bridges of Whispering Pines (Realm 2). Venture north through the Realm Portal and cull 6 beasts.',
      goals: { realmKill: 6, realm: 1 },
      rewards: { xp: 1150, gold: 340, tp: 3 }
    },
    {
      id: 'q5', rankReward: 'A',
      title: 'V. Trials of Sunscorch & Frostfang',
      giver: 'Expedition Vanguard',
      story: 'Cross the golden dunes and glacial peaks (Realms 3–4). Defeat monsters across the frontier and clear another Dungeon Raid Gate.',
      goals: { kill: 8, gate: 1 },
      rewards: { xp: 2400, gold: 580, tp: 4 }
    },
    {
      id: 'q6', rankReward: 'S',
      title: 'VI. Caldera of the Wyvern',
      giver: 'Ashbound Chronicler',
      story: 'In Ashen Caldera (Realm 5), glowing magma rivers guard ancient volcanic peaks. Slay 6 caldera beasts or defeat a Dungeon Boss to ascend to S-Rank.',
      goals: { realmKill: 6, realm: 4 },
      rewards: { xp: 4500, gold: 950, tp: 5 }
    },
    {
      id: 'q7', rankReward: 'M',
      title: 'VII. Rise of the Shadow Monarch',
      giver: 'Architect of the Veil',
      story: 'Breach Voidrift Wastes and Astral Sanctum (Realms 7–10). Conquer 2 Raid Gates and vanquish Bosses to claim the Shadow Monarch mantle!',
      goals: { bossKill: 2, gate: 1 },
      rewards: { xp: 9000, gold: 2200, tp: 8 }
    }
  ];

  var FORGE_RECIPES = [
    { id: 'f_iron_sword',   name: 'Forged Broadsword',    slot: 'weapon', rarity: 'rare',      smithReq: 1, wood: 3, ore: 3, gold: 25,  stats: { atk: 14, critChance: 4 } },
    { id: 'f_heater',       name: 'Knight Heater Shield', slot: 'shield', rarity: 'rare',      smithReq: 1, wood: 4, ore: 3, gold: 25,  stats: { armor: 11, blockGuard: 8 } },
    { id: 'f_wand',         name: 'Runed Crystal Staff',  slot: 'weapon', rarity: 'epic',      smithReq: 2, wood: 4, ore: 5, gold: 55,  stats: { atk: 18, spellPower: 26, maxMp: 24 } },
    { id: 'f_helm',         name: 'Vanguard Great Helm',  slot: 'helmet', rarity: 'epic',      smithReq: 2, wood: 2, ore: 6, gold: 60,  stats: { armor: 14, maxHp: 45 } },
    { id: 'f_claymore',     name: 'Dragonbane Claymore',  slot: 'weapon', rarity: 'legendary', smithReq: 3, wood: 5, ore: 9, gold: 120, stats: { atk: 34, critDmg: 22, bossDmg: 16 } },
    { id: 'f_plate',        name: 'Sovereign Plate Armor',slot: 'armor',  rarity: 'legendary', smithReq: 4, wood: 4, ore: 12, gold: 160, stats: { armor: 26, maxHp: 95 } },
    { id: 'f_monarch_blade',name: 'Astral Monarch Sword', slot: 'weapon', rarity: 'cosmic',    smithReq: 5, wood: 8, ore: 16, gold: 300, stats: { atk: 62, spellPower: 38, lifesteal: 8, bossDmg: 28 } }
  ];

  function getRankInfo(rankId) {
    for (var i = 0; i < HUNTER_RANKS.length; i++) {
      if (HUNTER_RANKS[i].id === rankId) return HUNTER_RANKS[i];
    }
    return HUNTER_RANKS[0];
  }

  function skillXpToNext(lv) {
    return Math.floor(45 * Math.pow(lv, 1.32));
  }

  function grantSkillXp(skillsObj, key, amt) {
    if (!skillsObj || !skillsObj[key]) return false;
    var s = skillsObj[key];
    s.xp += amt;
    var leveled = false;
    while (s.xp >= skillXpToNext(s.level)) {
      s.xp -= skillXpToNext(s.level);
      s.level += 1;
      leveled = true;
    }
    return leveled;
  }

  function createTelegraphGround(kind, x, y, z, radiusOrLen, yaw, duration) {
    var mat = new THREE.MeshBasicMaterial({
      color: 0xff2a2a,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var mesh;
    if (kind === 'lane') {
      mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, radiusOrLen), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -yaw;
      mesh.position.set(x + Math.sin(yaw) * (radiusOrLen * 0.5), y + 0.14, z + Math.cos(yaw) * (radiusOrLen * 0.5));
    } else {
      mesh = new THREE.Mesh(new THREE.RingGeometry(0.35, radiusOrLen, 28), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y + 0.14, z);
    }
    return { mesh: mesh, mat: mat, life: duration, maxLife: duration, kind: kind, x: x, z: z, radius: radiusOrLen, yaw: yaw };
  }

  global.RpgSystems = {
    HUNTER_RANKS: HUNTER_RANKS,
    QUEST_CHAPTERS: QUEST_CHAPTERS,
    FORGE_RECIPES: FORGE_RECIPES,
    getRankInfo: getRankInfo,
    skillXpToNext: skillXpToNext,
    grantSkillXp: grantSkillXp,
    createTelegraphGround: createTelegraphGround
  };
})(window);
