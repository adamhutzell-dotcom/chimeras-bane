/* ==========================================================================
   CHIMERA'S BANE - RPG PROGRESSION, SKILLING, PRAYERS, 1,201-NODE SKILL WEB,
   DRAGONS, SOUL BURIAL & SEARCHABLE WIKI DATA
   Pure domain tables and helpers with zero third-party copyright references.
   ========================================================================== */
(function (global) {
  'use strict';

  var HUNTER_RANKS = [
    { id: 'E', title: 'Initiate Ranger',  color: '#94a3b8', dmgMult: 1.00, maxShadows: 1 },
    { id: 'D', title: 'Ironbound Warden', color: '#22c55e', dmgMult: 1.15, maxShadows: 2 },
    { id: 'C', title: 'Silvercrest Knight',color: '#38bdf8', dmgMult: 1.32, maxShadows: 2 },
    { id: 'B', title: 'Vanguard Captain', color: '#818cf8', dmgMult: 1.52, maxShadows: 3 },
    { id: 'A', title: 'Crimson Sovereign',color: '#f59e0b', dmgMult: 1.76, maxShadows: 4 },
    { id: 'S', title: 'Astral Sentinel',  color: '#ec4899', dmgMult: 2.05, maxShadows: 5 },
    { id: 'M', title: 'Shadow Architect', color: '#c084fc', dmgMult: 2.40, maxShadows: 6 }
  ];

  /* Buryable Soul Remains & Dragon Bones that train Prayer from Lv 0 upward */
  var SOUL_REMAINS = [
    { id: 'soul_wisp',   name: 'Restless Beast Soul',  icon: '👻', tier: 1, prayerXp: 32,  spiritRestore: 14, gold: 10, color: '#cbd5e1', desc: 'A lingering spirit left by fallen woodland beasts. Bury it to honor the fallen and earn +32 Prayer XP (+14 Prayer Spirit).' },
    { id: 'soul_feral',  name: 'Feral Spirit Essence', icon: '🦴', tier: 2, prayerXp: 64,  spiritRestore: 22, gold: 22, color: '#7dd3fc', desc: 'Condensed spirit essence from formidable raiders, golems, and monsters. Bury for +64 Prayer XP (+22 Prayer Spirit).' },
    { id: 'soul_abyss',  name: 'Abyssal Soul Core',    icon: '💜', tier: 3, prayerXp: 118, spiritRestore: 34, gold: 44, color: '#c084fc', desc: 'Potent soul-matter harvested from abyssal knights, minotaurs, and raid guardians. Bury for +118 Prayer XP (+34 Spirit).' },
    { id: 'soul_dragon', name: 'Draconic Soul & Bones',icon: '🐉', tier: 4, prayerXp: 210, spiritRestore: 52, gold: 88, color: '#fb923c', desc: 'Ancient bone-ash and blazing soul-spark of a slain Dragon. Burying grants +210 Prayer XP and restores +52 Prayer Spirit.' },
    { id: 'soul_elder',  name: 'Elder Dragon Relic',   icon: '👑', tier: 5, prayerXp: 420, spiritRestore: 85, gold: 185, color: '#f472b6', desc: 'Radiant mythic remains of an Elder Dragon or Apex Boss. Burying grants a massive +420 Prayer XP and +85 Prayer Spirit.' }
  ];

  var QUEST_CHAPTERS = [
    {
      id: 'q1',
      title: '1. Oakheart Provenance',
      story: 'Eastwatch Castle requires timber, copper ore, and fewer roaming goblins near the south walls. Bury fallen souls to awaken your Prayer devotion.',
      goals: { chop: 4, mine: 3, kill: 4 },
      rewards: { xp: 140, prayerXp: 45, gold: 80, tp: 3, potions: 2, seeds: { seed_meadowleaf: 3, seed_bloodroot: 2 } },
      rankReward: 'D'
    },
    {
      id: 'q2',
      title: '2. Angler & Hearth',
      story: 'Stock the castle larder: catch fresh fish from shoreline spots, cook rations over a fire, and harvest a herb plot.',
      goals: { fish: 4, cook: 3, farm: 1 },
      rewards: { xp: 240, prayerXp: 65, gold: 130, tp: 3, seeds: { seed_sunsage: 3, seed_ironweed: 2 }, gear: { name: 'Steel Hatchet', slot: 'weapon', rarity: 'uncommon', level: 4, toolKind: 'axe', toolTier: 1, stats: { atk: 12, woodYield: 18 } } },
      rankReward: 'D'
    },
    {
      id: 'q3',
      title: '3. Town Forge & Tempering',
      story: 'Visit a Town Blacksmith or Castle Citadel forge to craft equipment and temper any piece with monster-dropped materials.',
      goals: { forge: 1, upgrade: 1, kill: 6 },
      rewards: { xp: 360, prayerXp: 90, gold: 210, tp: 4, seeds: { seed_frostbloom: 3 }, gear: { name: 'Steel Pickaxe', slot: 'weapon', rarity: 'uncommon', level: 5, toolKind: 'pickaxe', toolTier: 1, stats: { atk: 13, oreYield: 18 } } },
      rankReward: 'C'
    },
    {
      id: 'q4',
      title: '4. Whispering Woods & Emerald Drakes',
      story: 'Patrol Whispering Pines, gather Ironwood logs, and drive back Barkheart Treants and Emerald Meadow Drakes.',
      goals: { realm: 1, realmKill: 8, mine: 5 },
      rewards: { xp: 620, prayerXp: 140, gold: 340, tp: 5, potions: 3, seeds: { seed_ashmoss: 3, seed_moonpetal: 2 } },
      rankReward: 'B'
    },
    {
      id: 'q5',
      title: '5. Sunstone Dune Armada',
      story: 'Cross Sandstone Citadel gates, raise Protection Prayers in combat, and slay 10 desert prowlers and Solar Drakes.',
      goals: { realm: 2, realmKill: 10, fish: 5 },
      rewards: { xp: 980, prayerXp: 220, gold: 520, tp: 6, seeds: { seed_moonpetal: 3 }, gear: { name: 'Mithril Broadaxe', slot: 'weapon', rarity: 'rare', level: 12, toolKind: 'axe', toolTier: 2, stats: { atk: 24, woodYield: 28, critChance: 6 } } },
      rankReward: 'A'
    },
    {
      id: 'q6',
      title: '6. Emberhold Dragon Siege',
      story: 'Descend into the volcanic wastes near Emberhold Fortress, mine Mithril, and break the Crimson Dragon brood.',
      goals: { realm: 3, realmKill: 12, mine: 6, bossKill: 1 },
      rewards: { xp: 1650, prayerXp: 360, gold: 900, tp: 8, seeds: { seed_starspire: 3 }, gear: { name: 'Mithril War-Pick', slot: 'weapon', rarity: 'epic', level: 18, toolKind: 'pickaxe', toolTier: 2, stats: { atk: 32, oreYield: 35, armor: 8 } } },
      rankReward: 'S'
    },
    {
      id: 'q7',
      title: '7. Sovereign of the Astral Spire',
      story: 'Enter Astral Citadel, temper mythic gear in town, and topple the Elder Dragons and Void-forged Chimera Apex.',
      goals: { realm: 4, realmKill: 15, bossKill: 2, upgrade: 2 },
      rewards: { xp: 3200, prayerXp: 650, gold: 2200, tp: 12, potions: 5, seeds: { seed_starspire: 5 }, gear: { name: 'Astral Crownblade', slot: 'weapon', rarity: 'cosmic', level: 28, toolKind: 'axe', toolTier: 3, stats: { atk: 68, critChance: 15, lifesteal: 6, woodYield: 45 } } },
      rankReward: 'M'
    }
  ];

  var FORGE_RECIPES = [
    { id: 'f_iron_hatchet',  name: 'Iron Woodcutter Hatchet',  slot: 'axe',        toolKind: 'axe',        toolTier: 0, rarity: 'common',    wood: 2,  ore: 2,  gold: 35,   smithReq: 1, stats: { woodYield: 18 } },
    { id: 'f_iron_pick',     name: 'Iron Miner Pickaxe',       slot: 'pickaxe',    toolKind: 'pickaxe',    toolTier: 0, rarity: 'common',    wood: 2,  ore: 2,  gold: 35,   smithReq: 1, stats: { oreYield: 18 } },
    { id: 'f_willow_rod',    name: 'Willow Fly Fishing Pole',  slot: 'fishingRod', toolKind: 'fishingRod', toolTier: 0, rarity: 'common',    wood: 3,  ore: 1,  gold: 40,   smithReq: 1, stats: { fishBonus: 18 } },
    { id: 'f_steel_axe',     name: 'Steel Felling Axe',        slot: 'axe',        toolKind: 'axe',        toolTier: 1, rarity: 'uncommon',  wood: 5,  ore: 6,  gold: 120,  smithReq: 2, stats: { woodYield: 32 } },
    { id: 'f_steel_pick',    name: 'Steel Prospect Pickaxe',   slot: 'pickaxe',    toolKind: 'pickaxe',    toolTier: 1, rarity: 'uncommon',  wood: 4,  ore: 7,  gold: 125,  smithReq: 2, stats: { oreYield: 32 } },
    { id: 'f_steel_rod',     name: 'Steel-Reel Fishing Pole',  slot: 'fishingRod', toolKind: 'fishingRod', toolTier: 1, rarity: 'uncommon',  wood: 6,  ore: 4,  gold: 130,  smithReq: 2, stats: { fishBonus: 32 } },
    { id: 'f_oak_shield',    name: 'Tempered Kite Shield',     slot: 'shield',     rarity: 'uncommon',     wood: 6,  ore: 5,  gold: 95,   smithReq: 2, stats: { armor: 14, maxHp: 35, blockGuard: 10 } },
    { id: 'f_iron_hauberk',  name: 'Vanguard Scale Mail',      slot: 'armor',      rarity: 'rare',         wood: 5,  ore: 9,  gold: 180,  smithReq: 3, stats: { armor: 22, maxHp: 75 } },
    { id: 'f_mithril_axe',   name: 'Mithril Cleaver Axe',      slot: 'axe',        toolKind: 'axe',        toolTier: 2, rarity: 'rare',      wood: 8,  ore: 12, gold: 320,  smithReq: 4, stats: { woodYield: 52 } },
    { id: 'f_mithril_pick',  name: 'Mithril Deep-Delver Pick', slot: 'pickaxe',    toolKind: 'pickaxe',    toolTier: 2, rarity: 'rare',      wood: 6,  ore: 14, gold: 340,  smithReq: 4, stats: { oreYield: 52 } },
    { id: 'f_mithril_rod',   name: 'Mithril Tackle Pole',      slot: 'fishingRod', toolKind: 'fishingRod', toolTier: 2, rarity: 'rare',      wood: 10, ore: 8,  gold: 330,  smithReq: 4, stats: { fishBonus: 52 } },
    { id: 'f_dragon_ward',   name: 'Dragonscale Ward Shield',  slot: 'shield',     rarity: 'epic',         wood: 8,  ore: 14, gold: 420,  smithReq: 5, stats: { armor: 30, maxHp: 95, blockGuard: 16, bossDmg: 10 } },
    { id: 'f_runic_blade',   name: 'Runic Bastion Longsword',  slot: 'weapon',     rarity: 'epic',         wood: 9,  ore: 16, gold: 480,  smithReq: 5, stats: { atk: 44, critChance: 10, lifesteal: 3 } },
    { id: 'f_astral_axe',    name: 'Astralwood Felling Axe',   slot: 'axe',        toolKind: 'axe',        toolTier: 3, rarity: 'legendary', wood: 14, ore: 20, gold: 920,  smithReq: 7, stats: { woodYield: 85 } },
    { id: 'f_astral_pick',   name: 'Astral Riftbreaker Pick',  slot: 'pickaxe',    toolKind: 'pickaxe',    toolTier: 3, rarity: 'legendary', wood: 12, ore: 24, gold: 960,  smithReq: 7, stats: { oreYield: 85 } },
    { id: 'f_astral_rod',    name: 'Astral Sovereign Rod',     slot: 'fishingRod', toolKind: 'fishingRod', toolTier: 3, rarity: 'legendary', wood: 16, ore: 14, gold: 940,  smithReq: 7, stats: { fishBonus: 85 } },
    { id: 'f_aegis_plate',   name: 'Sovereign Aegis Cuirass',  slot: 'armor',      rarity: 'cosmic',       wood: 16, ore: 28, gold: 1650, smithReq: 9, stats: { armor: 52, maxHp: 220, spellPower: 22 } }
  ];

  var FISHING_METHODS = [
    { id: 'net', name: 'Small Mesh Net', icon: '🕸️', reqLv: 1, xpMult: 1.0, desc: 'Drag shallow reefs and creek edges for schooling minnows, perch, and smelt.' },
    { id: 'fly', name: 'Feathered Fly Rod', icon: '🎣', reqLv: 10, xpMult: 1.15, desc: 'Flick bright flies over river rapids for agile trout, grayling, and salmon.' },
    { id: 'cage', name: 'River Cage Trap', icon: '🧺', reqLv: 20, xpMult: 1.25, desc: 'Lower wicker and iron traps for clawed mudcrabs, river lobsters, and eels.' },
    { id: 'harpoon', name: 'Barbed Iron Harpoon', icon: '🔱', reqLv: 35, xpMult: 1.4, desc: 'Skewer heavy ocean-grade swordfish, magma rays, and armored sturgeon.' },
    { id: 'astral', name: 'Astral Prism Line', icon: '✨', reqLv: 55, xpMult: 1.65, desc: 'Cast enchanted star-silk across mystical pools for cosmic leviathans.' }
  ];

  var FISH_SPECIES = (function () {
    var netNames = [
      'Silver Minnow', 'Creek Dace', 'Reed Shiner', 'Spotted Ruffe', 'Meadow Chub',
      'Mossy Gudgeon', 'Golden Bleak', 'Copper Bitterling', 'Pearl Smelt', 'Brook Loach',
      'Green Stickleback', 'Sunlit Bleak', 'Clearwater Rudd', 'Striped Bullhead', 'Pebble Stonefish',
      'Willow Vendace', 'Amber Ide', 'Dewdrop Whitefish', 'Banded Perch', 'Glade Tench',
      'Rush Bream', 'Velvet Carp', 'Jade Crucian', 'Luminous Herring', 'Kingfisher Sardine'
    ];
    var flyNames = [
      'Brook Trout', 'Silver Grayling', 'Highland Char', 'Emerald Rainfish', 'Copper Dolly',
      'Cobalt Ide', 'Cascade Salmon', 'Sunbeam Steelhead', 'Redfin Asp', 'Bracken Shad',
      'Saffron Charr', 'Whispering Dory', 'Swift Tigerfish', 'Speckled Burbot', 'Mossback Pike',
      'Amber Zander', 'Frostwind Smelt', 'Bramble Perch', 'Ochre Mahseer', 'Cinder Chub',
      'Mire Barbel', 'Gilded Huchen', 'Twilight Walleye', 'Spire Muskie', 'Gale Taimen',
      'Crown Salmon'
    ];
    var cageNames = [
      'Creek Crayfish', 'Blue Mudcrab', 'River Prawn', 'Mossback Hermit', 'Pebble Squat',
      'Thornback Crab', 'Amber Scampi', 'Ironclaw Crayfish', 'Gilded Fiddler', 'Shale Krill',
      'Dune Sandcrab', 'Basalt Langoustine', 'Opal Mantis-Shrimp', 'Coral Spidercrab', 'Banded Barnacle-Crab',
      'Rune Spiderling', 'Spiny Reef-Lobster', 'Brimstone Kingcrab', 'Ruby Rock-Lobster', 'Twilight Hermit',
      'Pearlback Crab', 'Tidewarden Lobster', 'Sunken Dreadcrab', 'Prism Glass-Prawn', 'Obsidian Kraken-Crab'
    ];
    var harpoonNames = [
      'Silver Barracuda', 'Reef Snapper', 'Bluefin Bonito', 'Bronze Amberjack', 'Dune Tarpon',
      'Canyon Gar', 'Storm Mackerel', 'Sabre Needlefish', 'Ironpike Grouper', 'Sable Halibut',
      'Tidecutter Tuna', 'Gilded Sailfish', 'Lance Swordfish', 'Cinder Stingray', 'Vanguard Sturgeon',
      'Basalt Sawfish', 'Magma Hammerhead', 'Dread Thresher', 'Volcanic Marlin', 'Obsidian Manta',
      'Tempest Blue-Shark', 'Titan Paddlefish', 'Ashen Coelacanth', 'Rift Barrage-Ray', 'Monarch Leviathan-Pike'
    ];
    var astralNames = [
      'Lumen Jellyfin', 'Starlight Goby', 'Nebula Lanternfish', 'Moonveil Koi', 'Ether Glassfish',
      'Prism Seahorse', 'Celestial Eel', 'Aether Loach', 'Solstice Trout', 'Comet Sail-Carp',
      'Void Angler', 'Eclipse Oarfish', 'Quasar Lionfish', 'Nova Triggerfish', 'Halo Ribbon-Eel',
      'Glimmer Nautilus', 'Sovereign Sturgeon', 'Corona Manta', 'Boreal Wyrmfish', 'Chrono Coelacanth',
      'Infinity Sturgeon', 'Seraphim Sailfin', 'Vortex Sea-Serpent', 'Astral Whale-Shark', 'Mythic Chimera-Ray'
    ];

    var pools = [
      { method: 'net', names: netNames, lvStart: 1, lvStep: 1.6, healBase: 12, healStep: 1.35, xpBase: 14, realmBias: [0, 1] },
      { method: 'fly', names: flyNames, lvStart: 10, lvStep: 2.1, healBase: 22, healStep: 2.15, xpBase: 26, realmBias: [0, 1, 2] },
      { method: 'cage', names: cageNames, lvStart: 20, lvStep: 2.3, healBase: 32, healStep: 2.6, xpBase: 38, realmBias: [1, 2, 3] },
      { method: 'harpoon', names: harpoonNames, lvStart: 35, lvStep: 2.2, healBase: 48, healStep: 3.4, xpBase: 58, realmBias: [2, 3, 4] },
      { method: 'astral', names: astralNames, lvStart: 55, lvStep: 1.85, healBase: 76, healStep: 5.0, xpBase: 92, realmBias: [3, 4] }
    ];

    var out = [];
    var rarities = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'cosmic'];
    for (var pi = 0; pi < pools.length; pi++) {
      var p = pools[pi];
      for (var i = 0; i < p.names.length; i++) {
        var reqLv = Math.min(99, Math.max(1, Math.round(p.lvStart + i * p.lvStep)));
        var cookLv = Math.max(1, Math.min(98, reqLv - 1 + (i % 3)));
        var heal = Math.round(p.healBase + i * p.healStep);
        var xp = Math.round(p.xpBase + reqLv * 2.2 + i * 3);
        var rarIdx = Math.min(5, Math.floor((reqLv / 99) * 5.2));
        out.push({
          id: 'fish_' + p.method + '_' + i,
          name: p.names[i],
          method: p.method,
          reqLv: reqLv,
          cookLv: cookLv,
          heal: heal,
          xp: xp,
          cookXp: Math.round(xp * 1.15),
          gold: Math.max(4, Math.round(heal * 0.95 + reqLv * 0.7)),
          rarity: rarities[rarIdx],
          realms: p.realmBias
        });
      }
    }
    return out;
  })();

  var LOG_TYPES = [
    { id: 'log_oak', name: 'Oak Log', wcLv: 1, toolTier: 0, xp: 16, fmLv: 1, fmXp: 24, gold: 6, color: '#8b5e34' },
    { id: 'log_birch', name: 'Silver Birch Log', wcLv: 12, toolTier: 0, xp: 28, fmLv: 10, fmXp: 40, gold: 14, color: '#d4c9b2' },
    { id: 'log_ironwood', name: 'Ironwood Log', wcLv: 26, toolTier: 1, xp: 44, fmLv: 22, fmXp: 64, gold: 28, color: '#5c5f68' },
    { id: 'log_ash', name: 'Ashen Cedar Log', wcLv: 45, toolTier: 2, xp: 68, fmLv: 40, fmXp: 95, gold: 52, color: '#9c422c' },
    { id: 'log_astral', name: 'Astralwood Log', wcLv: 68, toolTier: 3, xp: 105, fmLv: 60, fmXp: 145, gold: 96, color: '#8b5cf6' }
  ];

  var LOG_USES = [
    { id: 'use_campfire', name: 'Kindle Wild Campfire', desc: 'Spend 1 log anywhere in the wild to light a cooking fire hearth and gain Firemaking XP.' },
    { id: 'use_haft', name: 'Carve Tool & Weapon Haft', desc: 'Shape 3 logs + 40g into a Reinforced Haft (+1 Tempered Shard for upgrading).' },
    { id: 'use_bundle', name: 'Pack Construction Timber', desc: 'Sell logs cleanly at any Timber Buyer or Stall for instant Gold & Merchant rep.' },
    { id: 'use_forge', name: 'Forge Weapons, Axes & Shields', desc: 'Combine logs with mined ore at any Town Blacksmith Anvil to craft higher-tier tools and armor.' }
  ];

  var SEEDS = [
    { id: 'seed_meadowleaf', name: 'Meadowleaf Seed', herbId: 'herb_meadowleaf', reqLv: 1,  growSec: 180,  xpPlant: 18,  xpHarvest: 48,  minYield: 3, maxYield: 5, tint: '#6ee7b7', gold: 8 },
    { id: 'seed_bloodroot',  name: 'Bloodroot Spore', herbId: 'herb_bloodroot',  reqLv: 8,  growSec: 300,  xpPlant: 26,  xpHarvest: 76,  minYield: 3, maxYield: 5, tint: '#f87171', gold: 14 },
    { id: 'seed_sunsage',    name: 'Sunsage Kernel',  herbId: 'herb_sunsage',    reqLv: 15, growSec: 420,  xpPlant: 36,  xpHarvest: 108, minYield: 3, maxYield: 6, tint: '#facc15', gold: 22 },
    { id: 'seed_frostbloom', name: 'Frostbloom Seed', herbId: 'herb_frostbloom', reqLv: 24, growSec: 540,  xpPlant: 48,  xpHarvest: 145, minYield: 3, maxYield: 6, tint: '#38bdf8', gold: 30 },
    { id: 'seed_ironweed',   name: 'Ironweed Bulb',   herbId: 'herb_ironweed',   reqLv: 34, growSec: 660,  xpPlant: 62,  xpHarvest: 185, minYield: 4, maxYield: 6, tint: '#a8a29e', gold: 42 },
    { id: 'seed_ashmoss',    name: 'Ashmoss Cutting', herbId: 'herb_ashmoss',    reqLv: 44, growSec: 840,  xpPlant: 80,  xpHarvest: 240, minYield: 4, maxYield: 7, tint: '#fb923c', gold: 56 },
    { id: 'seed_moonpetal',  name: 'Moonpetal Bulb',  herbId: 'herb_moonpetal',  reqLv: 58, growSec: 1020, xpPlant: 105, xpHarvest: 310, minYield: 4, maxYield: 7, tint: '#c084fc', gold: 78 },
    { id: 'seed_starspire',  name: 'Starspire Acorn', herbId: 'herb_starspire',  reqLv: 74, growSec: 1200, xpPlant: 140, xpHarvest: 420, minYield: 4, maxYield: 8, tint: '#f472b6', gold: 115 }
  ];

  var HERBS = [
    { id: 'herb_meadowleaf', name: 'Meadowleaf Herb', color: '#4ade80' },
    { id: 'herb_bloodroot', name: 'Crimson Bloodroot', color: '#ef4444' },
    { id: 'herb_sunsage', name: 'Golden Sunsage', color: '#facc15' },
    { id: 'herb_frostbloom', name: 'Glacier Frostbloom', color: '#38bdf8' },
    { id: 'herb_ironweed', name: 'Bastion Ironweed', color: '#cbd5e1' },
    { id: 'herb_ashmoss', name: 'Ember Ashmoss', color: '#f97316' },
    { id: 'herb_moonpetal', name: 'Lunar Moonpetal', color: '#c084fc' },
    { id: 'herb_starspire', name: 'Astral Starspire', color: '#f472b6' }
  ];

  var BREW_RECIPES = [
    { id: 'brew_minor', name: 'Meadow Healing Vial', icon: '🧪', reqLv: 1, xp: 26, mats: { herb_meadowleaf: 2 }, effect: 'potions', count: 2, gold: 15, desc: 'Brews +2 Field Healing Potions (Restores 45%+ HP on drink).' },
    { id: 'brew_prayer', name: 'Sunsage Prayer Incense', icon: '🕯️', reqLv: 6, xp: 38, mats: { herb_meadowleaf: 1, herb_sunsage: 2 }, effect: 'prayer', val: 65, desc: 'Restores 65 Prayer Spirit instantly and awakens devotion.' },
    { id: 'brew_blood', name: 'Bloodroot Draught', icon: '🩸', reqLv: 12, xp: 52, mats: { herb_bloodroot: 2, herb_meadowleaf: 1 }, effect: 'potions', count: 4, desc: 'Distills +4 enriched Healing Potions cleanly.' },
    { id: 'brew_mana', name: 'Frostbloom Arcane Tonic', icon: '🔷', reqLv: 18, xp: 66, mats: { herb_frostbloom: 2, herb_sunsage: 1 }, effect: 'mana', val: 120, desc: 'Refills full Mana and grants +25% Spell Power for 60s.' },
    { id: 'brew_ward', name: 'Ironweed Bastion Flask', icon: '🛡️', reqLv: 26, xp: 84, mats: { herb_ironweed: 2, herb_frostbloom: 1 }, effect: 'wardBuff', val: 60, desc: 'Hardens skin: +28% Armor Defense & +40 Max HP for 60s.' },
    { id: 'brew_fury', name: 'Ashmoss Berserk Vial', icon: '🔥', reqLv: 36, xp: 112, mats: { herb_ashmoss: 2, herb_bloodroot: 2 }, effect: 'furyBuff', val: 60, desc: 'Ignites weapons: +25% Weapon Damage & +10% Crit for 60s.' },
    { id: 'brew_luck', name: 'Moonpetal Fortune Elixir', icon: '🍀', reqLv: 48, xp: 145, mats: { herb_moonpetal: 2, herb_sunsage: 2 }, effect: 'luckBuff', val: 90, desc: 'Sharpens fortune: +6% Loot Luck & +20% Gold drops for 90s.' },
    { id: 'brew_astral', name: 'Starspire Sovereign Tonic', icon: '🌌', reqLv: 65, xp: 210, mats: { herb_starspire: 2, herb_moonpetal: 1, herb_bloodroot: 2 }, effect: 'astralBuff', val: 90, desc: 'Full HP, Mana & Prayer + +25% All Damage for 90s.' }
  ];

  var UPGRADE_MATS = [
    { id: 'mat_fang', name: 'Monster Fang', icon: '🦴', tier: 1, color: '#e2e8f0', desc: 'Dropped by common beasts (Wolves, Boars, Spiders, Goblins). Upgrades gear +1 to +3 at Town Forges.' },
    { id: 'mat_shard', name: 'Tempered Shard', icon: '🔷', tier: 2, color: '#38bdf8', desc: 'Dropped by Skeletons, Orcs, Golems & carved from logs. Upgrades gear +3 to +6 at Town Forges.' },
    { id: 'mat_core', name: 'Runic Core', icon: '💠', tier: 3, color: '#a78bfa', desc: 'Dropped by Wraiths, Treants, Drakes & Gate Guardians. Upgrades gear +5 to +8 at Town Forges.' },
    { id: 'mat_bone', name: 'Wyrmbone Plate', icon: '🐉', tier: 4, color: '#fb923c', desc: 'Dropped by Dragons, Wyverns, Abyssal Knights & Mini-Bosses. Upgrades gear +7 to +9 at Town Forges.' },
    { id: 'mat_essence', name: 'Astral Essence', icon: '✨', tier: 5, color: '#f472b6', desc: 'Dropped by Elder Dragons, Realm Bosses & Chimera Hydras. Required for final +9 to +10 Mythic Tempering.' }
  ];

  function getUpgradeCost(curUpLv) {
    var lv = curUpLv || 0;
    if (lv >= 10) return null;
    var gold = Math.round(35 * Math.pow(1.48, lv));
    var mats = {};
    if (lv < 3) mats.mat_fang = lv + 2;
    else if (lv < 6) { mats.mat_shard = lv - 1; mats.mat_fang = 2; }
    else if (lv < 8) { mats.mat_core = lv - 4; mats.mat_shard = 3; }
    else if (lv === 8) { mats.mat_bone = 3; mats.mat_core = 2; }
    else { mats.mat_essence = 2; mats.mat_bone = 3; }
    return { gold: gold, mats: mats, nextLv: lv + 1, gainPct: 12 };
  }

  /* 32 Rich Monster & Dragon Loot Items — Usable in Combat, Crafting, Infusing, Reading, Refining & Selling at Stalls */
  var MONSTER_LOOT_CATALOG = [
    // Combat Buff Consumables (7)
    { id: 'ml_whetstone',   cat: 'relic', icon: '🪨', name: 'Whetstone Oil',         tier: 1, gold: 18, color: '#fb923c', useKind: 'buff', buffKey: 'furyBuff',   dur: 90,  short: '+25% Weapon ATK & +10% Crit (90s)', desc: 'Coat your weapon edge in honing oil dropped by raiders and warriors to unleash +25% Weapon Attack and +10% Crit Chance for 90 seconds.' },
    { id: 'ml_ironbark',    cat: 'relic', icon: '🛡️', name: 'Ironbark Salve',        tier: 1, gold: 20, color: '#4ade80', useKind: 'buff', buffKey: 'wardBuff',   dur: 90,  short: '+28% Armor & +40 Max HP (90s)',     desc: 'Resinous bark balm dropped by treants, boars, and golems. Rub onto armor for +28% Armor Defense and +40 Max HP for 90 seconds.' },
    { id: 'ml_aethercry',   cat: 'relic', icon: '🔮', name: 'Aether Crystal',        tier: 2, gold: 28, color: '#38bdf8', useKind: 'mana', buffKey: 'manaBuff',   dur: 75,  short: 'Full Mana + +25% Spell Power (75s)', desc: 'Humming mana shard harvested from gargoyles, spiders, and magical beasts. Refills 100% Mana and empowers spells by +25% for 75s.' },
    { id: 'ml_swiftfeath',  cat: 'relic', icon: '🪶', name: 'Swiftwind Feather',     tier: 2, gold: 24, color: '#a5f3fc', useKind: 'buff', buffKey: 'hasteBuff',  dur: 90,  short: '+22% Move Speed & +18% Atk Spd (90s)', desc: 'Wind-blessed plume dropped by winged foes and dire wolves. Grants +22% Move Speed and +18% Attack Speed for 90 seconds.' },
    { id: 'ml_clovertok',   cat: 'relic', icon: '🍀', name: 'Lucky Clover Token',    tier: 2, gold: 32, color: '#86efac', useKind: 'buff', buffKey: 'luckBuff',   dur: 120, short: '+6% Loot Luck & +20% Gold (120s)',  desc: 'Enchanted hunter charm that sharpens drop tables with +6% Loot Luck and +20% Gold Find for 2 full minutes.' },
    { id: 'ml_spiritlant',  cat: 'relic', icon: '🏮', name: 'Spirit Lantern',        tier: 3, gold: 42, color: '#67e8f9', useKind: 'prayer', val: 100,                  short: 'Restores 100% Prayer Spirit + +35 Prayer XP', desc: 'A sanctified lantern carrying serene embers. Using it instantly refills your entire Prayer Spirit bar and grants +35 Prayer XP.' },
    { id: 'ml_dragonblood', cat: 'relic', icon: '🩸', name: 'Dragonblood Vial',      tier: 4, gold: 85, color: '#f43f5e', useKind: 'astral', buffKey: 'astralBuff', dur: 90, short: 'Full HP/MP/Prayer + +25% All Dmg (90s)', desc: 'Volatile ruby essence distilled from slain Dragons. Restores full HP, Mana, and Prayer Spirit while granting +25% All Damage for 90s.' },

    // Enchantment Gemstones — Infuse directly into currently equipped Weapon/Armor for permanent stat upgrades! (6)
    { id: 'ml_gem_ruby',    cat: 'gem', icon: '♦️', name: 'Ruby Emberstone',        tier: 2, gold: 48, color: '#ef4444', useKind: 'infuse', statKey: 'atk',        statVal: 2, slotPref: 'weapon', short: 'Infuse Weapon: +2 permanent ATK', desc: 'Fiery uncut ruby dropped by fiery monsters and red dragons. Use in Bag to socket into your equipped Weapon for permanent +2 Attack Power, or sell at Stalls.' },
    { id: 'ml_gem_sapph',   cat: 'gem', icon: '💎', name: 'Sapphire Frostgem',      tier: 2, gold: 48, color: '#38bdf8', useKind: 'infuse', statKey: 'spellPower', statVal: 3, slotPref: 'weapon', short: 'Infuse Weapon: +3% permanent Spell Power', desc: 'Glacial sapphire crystal. Socket into your equipped Weapon for permanent +3% Spell Power, or trade with City Merchants.' },
    { id: 'ml_gem_emrld',   cat: 'gem', icon: '❇️', name: 'Emerald Vitality Gem',   tier: 2, gold: 52, color: '#22c55e', useKind: 'infuse', statKey: 'maxHp',      statVal: 12, slotPref: 'armor', short: 'Infuse Armor/Weapon: +12 permanent Max HP', desc: 'Verdant heart-gem pulsing with vigor. Infuse into your equipped Armor (or Weapon) for permanent +12 Max HP.' },
    { id: 'ml_gem_topaz',   cat: 'gem', icon: '🔶', name: 'Sunfire Topaz',          tier: 3, gold: 74, color: '#f59e0b', useKind: 'infuse', statKey: 'critChance', statVal: 1, slotPref: 'weapon', short: 'Infuse Weapon: +1% permanent Crit Chance', desc: 'Radiant solar gemstone dropped by desert and solar drakes. Socket into your equipped Weapon for permanent +1% Crit Chance.' },
    { id: 'ml_gem_amethyst',cat: 'gem', icon: '🟣', name: 'Amethyst Soulstone',     tier: 4, gold: 96, color: '#c084fc', useKind: 'infuse', statKey: 'lifesteal',  statVal: 1, slotPref: 'weapon', short: 'Infuse Weapon: +1% permanent Lifesteal', desc: 'Rare violet soul-crystal from shadow dragons and abyssal champions. Infuse into your equipped Weapon for permanent +1% Lifesteal!' },
    { id: 'ml_gem_diamond', cat: 'gem', icon: '💠', name: 'Starlight Prism Gem',    tier: 5, gold: 165,color: '#f472b6', useKind: 'infuse', statKey: 'bossDmg',    statVal: 3, slotPref: 'weapon', short: 'Infuse Weapon: +3% permanent Dragon/Boss Dmg', desc: 'Mythic astral prism dropped by Elder Dragons and Apex Bosses. Infuses +3% permanent Boss & Dragon Damage into your equipped Weapon!' },

    // Tomes, Scrolls & Coin Pouches — Instant Progression & Economy! (6)
    { id: 'ml_coin_pouch',  cat: 'treasure', icon: '👛', name: 'Raider Coin Pouch',     tier: 1, gold: 25, color: '#facc15', useKind: 'gold', minGold: 22, maxGold: 55, short: 'Open for 22–55 Gold immediately', desc: 'A heavy leather pouch stuffed with frontier coins dropped by goblins, orcs, and bandits. Open right in Bag for instant Gold!' },
    { id: 'ml_royal_chest', cat: 'treasure', icon: '🧰', name: 'Dragon Hoard Strongbox',tier: 4, gold: 120,color: '#fbbf24', useKind: 'gold', minGold: 110, maxGold: 240, short: 'Open for 110–240 Gold + Materials', desc: 'Gilded coffer recovered from Dragon lairs and Raid Bosses. Crack it open for a hefty Gold hoard and bonus tempering materials!' },
    { id: 'ml_skill_scroll',cat: 'scroll',   icon: '📜', name: 'Artisan Skill Scroll',  tier: 2, gold: 45, color: '#fde68a', useKind: 'skillXp', xpVal: 75, short: 'Read: +75 XP to a random Profession', desc: 'Illustrated guild manual dropped by elite foes. Read in Bag to immediately earn +75 XP in Fishing, Mining, Woodcutting, Smithing, Farming, Herblore, or Summoning.' },
    { id: 'ml_war_manual',  cat: 'scroll',   icon: '📕', name: 'Tome of Combat Mastery',tier: 3, gold: 80, color: '#f87171', useKind: 'heroXp', xpVal: 140, short: 'Read: +140 Hero Combat XP', desc: 'Battle-worn treatise detailing strikes and parries. Reading grants +140 Character XP toward your next Level & Talent Points.' },
    { id: 'ml_prayer_tome', cat: 'scroll',   icon: '📖', name: 'Hymnal of Devotion',    tier: 2, gold: 55, color: '#7dd3fc', useKind: 'prayerXp', xpVal: 95, short: 'Read: +95 Prayer XP & +40 Spirit', desc: 'Sacred parchment recovered from ancient ruins and undead wyrms. Reading grants +95 Prayer XP and restores +40 Prayer Spirit.' },
    { id: 'ml_talent_orb',  cat: 'scroll',   icon: '🌟', name: 'Starspark Insight Orb', tier: 5, gold: 220,color: '#fde047', useKind: 'tp', tpVal: 1, short: 'Absorb: +1 Talent Point (TP) permanently!', desc: 'Exceedingly rare glowing spark dropped by Elder Dragons and Realm Bosses. Absorb it to gain +1 Talent Point for the 1,201-node Skill Constellation!' },

    // Monster Parts & Dragon Scales — Refine into Upgrade Materials OR Sell at Town Stalls! (8)
    { id: 'ml_wolf_pelt',   cat: 'parts', icon: '🦊', name: 'Thick Dire Pelt',       tier: 1, gold: 16, color: '#94a3b8', useKind: 'refine', matId: 'mat_fang',    matQty: 1, short: 'Refine -> +1 Monster Fang, or Sell at Stalls', desc: 'Tough woodland pelt prized by castle tanners. Refine right in Bag into +1 Monster Fang for tempering, or sell to Town Stalls for 16g.' },
    { id: 'ml_boar_tusk',   cat: 'parts', icon: '🐗', name: 'Ivory Razor Tusk',      tier: 1, gold: 18, color: '#e5dcc5', useKind: 'refine', matId: 'mat_fang',    matQty: 1, short: 'Refine -> +1 Monster Fang, or Sell at Stalls', desc: 'Curved razorback tusk. Carve into +1 Monster Fang for +1..+3 gear tempering or trade at Market Stalls for 18g.' },
    { id: 'ml_spider_silk', cat: 'parts', icon: '🕸️', name: 'Spidersilk Skein',      tier: 2, gold: 26, color: '#cbd5e1', useKind: 'refine', matId: 'mat_shard',   matQty: 1, short: 'Refine -> +1 Tempered Shard, or Sell at Stalls', desc: 'Tensile crystalline silk spun by Dread Spiders. Bind into +1 Tempered Shard or sell to city tailors for 26g.' },
    { id: 'ml_iron_scrap',  cat: 'parts', icon: '⚙️', name: 'Golem Core Fragment',   tier: 2, gold: 32, color: '#94a3b8', useKind: 'refine', matId: 'mat_shard',   matQty: 2, short: 'Refine -> +2 Tempered Shards, or Sell at Stalls', desc: 'Dense runic iron cracked off Golems and Orc armor. Refine into +2 Tempered Shards or sell at Stalls for 32g.' },
    { id: 'ml_runic_dust',  cat: 'parts', icon: '✨', name: 'Leyline Rune Dust',     tier: 3, gold: 48, color: '#a78bfa', useKind: 'refine', matId: 'mat_core',    matQty: 1, short: 'Refine -> +1 Runic Core, or Sell at Stalls', desc: 'Shimmering arcane powder from Treants, Gargoyles, and Wraiths. Condense into +1 Runic Core for +5..+8 tempering.' },
    { id: 'ml_emerald_sc',  cat: 'parts', icon: '🐉', name: 'Emerald Dragon Scale',  tier: 3, gold: 64, color: '#34d399', useKind: 'refine', matId: 'mat_bone',    matQty: 1, short: 'Refine -> +1 Wyrmbone Plate, or Sell at Stalls', desc: 'Iridescent forest-dragon plate impervious to venom. Refine into +1 Wyrmbone Plate or sell to Citadel Armorers for 64g.' },
    { id: 'ml_crimson_sc',  cat: 'parts', icon: '🔥', name: 'Crimson Dragon Scale',  tier: 4, gold: 88, color: '#f97316', useKind: 'refine', matId: 'mat_bone',    matQty: 2, short: 'Refine -> +2 Wyrmbone Plates, or Sell at Stalls', desc: 'Heat-forged ruby scale pried from Flame & Solar Dragons. Refine into +2 Wyrmbone Plates or sell at Stalls for 88g.' },
    { id: 'ml_elder_heart', cat: 'parts', icon: '💜', name: 'Elder Dragon Heartscale',tier: 5,gold: 180,color: '#f472b6', useKind: 'refine', matId: 'mat_essence', matQty: 1, short: 'Refine -> +1 Astral Essence, or Sell at Stalls', desc: 'Pulsing cosmic scale from an Abyssal Elder Dragon. Refine into +1 Astral Essence for +10 Mythic Tempering, or sell at Stalls for 180g!' },

    // Merchant Treasure Relics — High-value trade goods for Town Stalls & NPCs! (5)
    { id: 'ml_silver_cup',  cat: 'treasure', icon: '🏆', name: 'Silver Frontier Goblet', tier: 1, gold: 34, color: '#e2e8f0', useKind: 'trade', short: 'Merchant Treasure · Sell at Town Stalls (34g)', desc: 'Engraved silver goblet plundered by frontier raiders. Bring to any Town Stall or Merchant NPC to sell for 34 Gold.' },
    { id: 'ml_runic_comp',  cat: 'treasure', icon: '🧭', name: 'Gilded Wayfarer Compass',tier: 2, gold: 62, color: '#fbbf24', useKind: 'trade', short: 'Merchant Treasure · Sell at Town Stalls (62g)', desc: 'Brass-and-lapis navigator compass coveted by Castle Guild traders. Sell at any Town Stall for 62 Gold.' },
    { id: 'ml_jade_idol',   cat: 'treasure', icon: '🗿', name: 'Carved Jade Idol',       tier: 3, gold: 105,color: '#34d399', useKind: 'trade', short: 'Merchant Treasure · Sell at Town Stalls (105g)', desc: 'Ancient carved idol unearthed by dungeon guardians. Town Stalls pay 105 Gold for intact pieces.' },
    { id: 'ml_astral_orb',  cat: 'treasure', icon: '🔮', name: 'Astral Orrery Sphere',   tier: 4, gold: 175,color: '#c084fc', useKind: 'trade', short: 'Merchant Treasure · Sell at Town Stalls (175g)', desc: 'Spinning celestial brass sphere dropped in high realms. Sell at any Citadel Stall for 175 Gold.' },
    { id: 'ml_hoard_crown', cat: 'treasure', icon: '👑', name: 'Dragon Hoard Diadem',    tier: 5, gold: 310,color: '#fde047', useKind: 'trade', short: 'Rare Hoard Relic · Sell at Town Stalls (310g)', desc: 'Jeweled crown plucked from an Elder Dragon hoard. Commands a massive 310 Gold price at Castle Market Stalls!' },

    // Smelted Metal Bars & Coal — Refine into Ore + Smithing XP, or Sell at Shops! (10)
    { id: 'ml_bar_copper',  cat: 'bar', icon: '🟧', name: 'Copper Ingot Bar',        tier: 1, gold: 14, color: '#ea580c', useKind: 'smelt', oreQty: 2, smithXp: 24, short: 'Work at Forge/Bag: +2 Ore & +24 Smith XP', desc: 'Refined copper bar cast from frontier veins. Break down into +2 Forging Ore & +24 Smithing XP or sell to Blacksmiths.' },
    { id: 'ml_bar_bronze',  cat: 'bar', icon: '🟫', name: 'Bronze Alloy Bar',        tier: 1, gold: 19, color: '#b45309', useKind: 'smelt', oreQty: 3, smithXp: 34, short: 'Work: +3 Ore & +34 Smithing XP', desc: 'Tin-and-copper bronze ingot used for starter tools and armor rivets. Yields +3 Ore & +34 Smithing XP.' },
    { id: 'ml_coal_lump',   cat: 'bar', icon: '⚫', name: 'Anthracite Coal Lump',    tier: 1, gold: 16, color: '#64748b', useKind: 'smelt', oreQty: 2, smithXp: 30, short: 'Forge Fuel: +2 Ore & +30 Smithing XP', desc: 'Hot-burning forge coal dropped by cavern beasts and mined veins. Fuels smelting for +2 Ore & +30 Smithing XP.' },
    { id: 'ml_bar_iron',    cat: 'bar', icon: '⬜', name: 'Wrought Iron Bar',        tier: 2, gold: 28, color: '#cbd5e1', useKind: 'smelt', oreQty: 4, smithXp: 48, short: 'Work: +4 Ore & +48 Smithing XP', desc: 'Solid iron ingot prized by village smiths. Convert into +4 Forging Ore & +48 Smithing XP.' },
    { id: 'ml_bar_silver',  cat: 'bar', icon: '🩶', name: 'Sanctified Silver Bar',   tier: 2, gold: 44, color: '#e2e8f0', useKind: 'prayerXp', xpVal: 65, short: 'Consecrate: +65 Prayer XP & +30 Spirit', desc: 'Pure silver bar blessed against undead and liches. Consecrate for +65 Prayer XP or sell for 44g.' },
    { id: 'ml_bar_gold',    cat: 'bar', icon: '🟨', name: 'Refined Gold Bullion',    tier: 3, gold: 88, color: '#facc15', useKind: 'gold', minGold: 85, maxGold: 135, short: 'Mint into 85–135 Gold coins immediately', desc: 'Stamped royal bullion bar. Mint directly into 85–135 Gold coins or trade at City Shops.' },
    { id: 'ml_bar_mithril', cat: 'bar', icon: '🟦', name: 'Mithril Bar',             tier: 3, gold: 76, color: '#38bdf8', useKind: 'smelt', oreQty: 7, smithXp: 95, matId: 'mat_shard', matQty: 1, short: 'Work: +7 Ore, +1 Shard & +95 Smith XP', desc: 'Feather-light blue-steel alloy bar. Grants +7 Forging Ore, +1 Tempered Shard & +95 Smithing XP!' },
    { id: 'ml_bar_adamant', cat: 'bar', icon: '🟩', name: 'Adamantite Bar',          tier: 4, gold: 128,color: '#22c55e', useKind: 'smelt', oreQty: 10,smithXp: 145,matId: 'mat_core', matQty: 1, short: 'Work: +10 Ore, +1 Runic Core & +145 Smith XP', desc: 'Dense emerald-green fortress metal. Yields +10 Ore, +1 Runic Core & +145 Smithing XP!' },
    { id: 'ml_bar_runite',  cat: 'bar', icon: '💠', name: 'Runite Sovereign Bar',    tier: 4, gold: 210,color: '#06b6d4', useKind: 'smelt', oreQty: 14,smithXp: 210,matId: 'mat_bone', matQty: 1, short: 'Work: +14 Ore, +1 Wyrmbone & +210 Smith XP', desc: 'Legendary cyan-blue high-realm metal bar. Yields +14 Ore, +1 Wyrmbone Plate & +210 Smithing XP!' },
    { id: 'ml_bar_astral',  cat: 'bar', icon: '🌌', name: 'Astral Sovereign Ingot',  tier: 5, gold: 380,color: '#e879f9', useKind: 'smelt', oreQty: 20,smithXp: 340,matId: 'mat_essence', matQty: 1, short: 'Work: +20 Ore, +1 Astral Essence & +340 Smith XP', desc: 'Star-forged mythic ingot from the highest Rare Drop Table. Grants +20 Ore, +1 Astral Essence & +340 Smithing XP!' },

    // Elemental & Arcane Runes — Channel for Instant Mana, Spell Power, Prayer & XP! (8)
    { id: 'ml_rune_ember',  cat: 'rune', icon: '🔥', name: 'Ember Spell Rune',       tier: 1, gold: 14, color: '#f97316', useKind: 'buff', buffKey: 'furyBuff', dur: 65, short: 'Channel: +25% ATK & +10% Crit (65s)', desc: 'Fire-inscribed runestone dropped by frontier casters. Channel for a 65s damage & crit surge.' },
    { id: 'ml_rune_frost',  cat: 'rune', icon: '❄️', name: 'Glacial Ward Rune',      tier: 1, gold: 14, color: '#38bdf8', useKind: 'buff', buffKey: 'wardBuff', dur: 65, short: 'Channel: +28% Armor & +40 Max HP (65s)', desc: 'Frost-etched ward stone. Channel to encase armor in protective rime (+28% Armor & +40 Max HP).' },
    { id: 'ml_rune_storm',  cat: 'rune', icon: '⚡', name: 'Tempest Haste Rune',     tier: 2, gold: 22, color: '#fde047', useKind: 'buff', buffKey: 'hasteBuff', dur: 70, short: 'Channel: +22% Move & +18% Atk Spd (70s)', desc: 'Crackling storm glyph. Channel to surge with +22% Move Speed and +18% Attack Speed.' },
    { id: 'ml_rune_nature', cat: 'rune', icon: '🌿', name: 'Nature Harvest Rune',    tier: 2, gold: 24, color: '#4ade80', useKind: 'skillXp', xpVal: 65, short: 'Channel: +65 XP to a Gathering Skill', desc: 'Verdant druidic glyph. Channel to infuse +65 XP into Fishing, Mining, Woodcutting, or Farming.' },
    { id: 'ml_rune_soul',   cat: 'rune', icon: '💠', name: 'Soul Devotion Rune',     tier: 2, gold: 28, color: '#67e8f9', useKind: 'prayer', val: 85, short: 'Channel: Full Prayer Spirit + +35 Prayer XP', desc: 'Luminous spirit glyph used by clerics. Restores full Prayer Spirit and awards +35 Prayer XP.' },
    { id: 'ml_rune_blood',  cat: 'rune', icon: '🩸', name: 'Blood Conduit Rune',     tier: 3, gold: 52, color: '#ef4444', useKind: 'astral', buffKey: 'astralBuff', dur: 60, short: 'Channel: Full Vitals + +25% All Dmg (60s)', desc: 'Crimson combat rune from high realms & the Rare Drop Table. Refills HP/MP/Prayer + +25% Damage!' },
    { id: 'ml_rune_chaos',  cat: 'rune', icon: '🌀', name: 'Chaos Surge Rune',       tier: 3, gold: 46, color: '#c084fc', useKind: 'mana', buffKey: 'manaBuff', dur: 90, short: 'Channel: Full Mana + +25% Spell Power (90s)', desc: 'Volatile spell glyph that refills Mana and amplifies spells by +25% for 90s.' },
    { id: 'ml_rune_astral', cat: 'rune', icon: '✨', name: 'Astral Insight Rune',    tier: 4, gold: 92, color: '#f472b6', useKind: 'heroXp', xpVal: 220, short: 'Channel: +220 Hero Combat XP', desc: 'Celestial glyph radiating ancient mastery. Channel to claim +220 Character XP.' },

    // Additional Socketable Gemstones (3 -> 9 total gems!)
    { id: 'ml_gem_opal',    cat: 'gem', icon: '⚪', name: 'Moonlit Opal',            tier: 1, gold: 24, color: '#e2e8f0', useKind: 'infuse', statKey: 'moveSpeed', statVal: 2, slotPref: 'boots', short: 'Infuse Boots/Gear: +2% permanent Move Speed', desc: 'Iridescent stone that lightens stride. Infuse into equipped Boots (or Weapon) for +2% permanent Move Speed.' },
    { id: 'ml_gem_jade',    cat: 'gem', icon: '🟢', name: 'Verdant Jade Stone',      tier: 1, gold: 28, color: '#34d399', useKind: 'infuse', statKey: 'armor',     statVal: 2, slotPref: 'armor', short: 'Infuse Armor/Gear: +2 permanent Armor', desc: 'Dense green stone prized by fortress armorers. Infuse into equipped Armor for +2 permanent Armor.' },
    { id: 'ml_gem_onyx',    cat: 'gem', icon: '🖤', name: 'Onyx Bloodstone',         tier: 5, gold: 185,color: '#a855f7', useKind: 'infuse', statKey: 'critDmg',   statVal: 5, slotPref: 'weapon', short: 'Infuse Weapon: +5% permanent Crit Damage', desc: 'Ultra-rare volcanic obsidian gem from the Rare Drop Table. Infuses +5% permanent Crit Damage!' },

    // Dedicated Gathering Consumables: Fishing Bait, Mining Oil & Woodcutting Resin (5)
    { id: 'ml_angler_bait', cat: 'relic', icon: '🪱', name: 'Spiced River Bait',     tier: 1, gold: 16, color: '#38bdf8', useKind: 'buff', buffKey: 'fishBuff', dur: 150, short: '+35% Fishing Yield & Wider Crit Spot (150s)', desc: 'Aromatic angler bait sold at Tackle Shops & dropped by marsh foes. Boosts Fishing Yield by +35% for 2.5 minutes!' },
    { id: 'ml_feather_pack',cat: 'relic', icon: '🪶', name: 'Fine Fly Feathers',     tier: 1, gold: 14, color: '#e2e8f0', useKind: 'buff', buffKey: 'fishBuff', dur: 120, short: '+35% Fishing Yield & Fly Speed (120s)', desc: 'Bright plumage tied onto fly hooks & fletched arrows. Activates +35% Fishing Yield for 2 minutes.' },
    { id: 'ml_miner_oil',   cat: 'relic', icon: '⛏️', name: 'Vein-Seeker Pick Oil',  tier: 2, gold: 26, color: '#fbbf24', useKind: 'buff', buffKey: 'mineBuff', dur: 150, short: '+35% Mining Ore Yield (150s)', desc: 'Alchemical pickaxe lubricant that cleaves ore veins cleanly (+35% Mining Yield for 2.5 minutes).' },
    { id: 'ml_wood_resin',  cat: 'relic', icon: '🪓', name: 'Forester Edge Resin',   tier: 2, gold: 26, color: '#86efac', useKind: 'buff', buffKey: 'woodBuff', dur: 150, short: '+35% Woodcutting Log Yield (150s)', desc: 'Treated pine resin rubbed onto hatchet blades for +35% Woodcutting Yield for 2.5 minutes.' },
    { id: 'ml_prayer_inc',  cat: 'relic', icon: '🕯️', name: 'Sanctuary Incense Cone',tier: 2, gold: 34, color: '#67e8f9', useKind: 'prayerXp', xpVal: 80, short: 'Burn: +80 Prayer XP & +40 Spirit', desc: 'Fragrant chapel incense. Burn from Bag to earn +80 Prayer XP and restore +40 Spirit.' },

    // Additional Monster Species Parts (Troll, Ogre, Lich, Griffin, Cerberus, Manticore — ALL refine into Upgrade Mats!) (6)
    { id: 'ml_troll_blood', cat: 'parts', icon: '🧪', name: 'Regenerating Troll Ichors',tier: 2, gold: 34, color: '#4ade80', useKind: 'refine', matId: 'mat_shard', matQty: 2, short: 'Refine -> +2 Tempered Shards, or Sell (34g)', desc: 'Thick regenerating blood harvested from Forest Trolls. Refine into +2 Tempered Shards or sell.' },
    { id: 'ml_ogre_sinew',  cat: 'parts', icon: '🦴', name: 'Thick Ogre Hide',       tier: 2, gold: 38, color: '#a8a29e', useKind: 'refine', matId: 'mat_core',  matQty: 1, short: 'Refine -> +1 Runic Core, or Sell (38g)', desc: 'Tough brute leather from Ogres. Refine into +1 Runic Core for mid-tier tempering.' },
    { id: 'ml_lich_phyl',   cat: 'parts', icon: '💀', name: 'Cracked Lich Phylactery',tier: 3, gold: 66, color: '#a78bfa', useKind: 'refine', matId: 'mat_core',  matQty: 2, short: 'Refine -> +2 Runic Cores, or Sell (66g)', desc: 'Necromantic soul vessel shattered off a Lich. Condense into +2 Runic Cores or trade.' },
    { id: 'ml_griff_plume', cat: 'parts', icon: '🦅', name: 'Stormwing Talon Plume', tier: 3, gold: 58, color: '#fde68a', useKind: 'refine', matId: 'mat_core',  matQty: 1, short: 'Refine -> +1 Runic Core, or Sell (58g)', desc: 'Razor-edged golden feather from a Stormwing Griffin. Refine into +1 Runic Core or trade.' },
    { id: 'ml_cerb_fang',   cat: 'parts', icon: '🔥', name: 'Hellhound Ember Fang',  tier: 4, gold: 92, color: '#fb7185', useKind: 'refine', matId: 'mat_bone',  matQty: 1, short: 'Refine -> +1 Wyrmbone Plate, or Sell (92g)', desc: 'Searing canine from a Three-Headed Cerberus. Refine into +1 Wyrmbone Plate.' },
    { id: 'ml_mant_sting',  cat: 'parts', icon: '🦂', name: 'Manticore Venom Stinger',tier: 4, gold: 86, color: '#f97316', useKind: 'refine', matId: 'mat_bone',  matQty: 1, short: 'Refine -> +1 Wyrmbone Plate, or Sell (86g)', desc: 'Barbed scorpion tail tip from a Manticore. Refine into +1 Wyrmbone Plate or sell.' },

    // Equipment Upgrade & Enchantment Catalysts (8)
    { id: 'ml_cat_flux',    cat: 'gem', icon: '🔥', name: 'Master Tempering Flux',   tier: 2, gold: 55, color: '#fb923c', useKind: 'refine', matId: 'mat_core', matQty: 2, short: 'Use: +2 Runic Cores for Forge Tempering', desc: 'Purified blacksmith flux that accelerates high-level gear tempering (+2 Runic Cores).' },
    { id: 'ml_cat_rivet',   cat: 'gem', icon: '🔩', name: 'Fortress Armor Rivets',   tier: 2, gold: 48, color: '#94a3b8', useKind: 'infuse', statKey: 'maxHp', statVal: 18, slotPref: 'armor', short: 'Infuse Armor: +18 permanent Max HP', desc: 'Tempered steel reinforcement rivets. Apply directly to equipped Armor for +18 Max HP.' },
    { id: 'ml_cat_wax',     cat: 'gem', icon: '🛡️', name: 'Sanctified Shield Wax',   tier: 2, gold: 52, color: '#38bdf8', useKind: 'infuse', statKey: 'blockGuard', statVal: 2, slotPref: 'shield', short: 'Infuse Shield: +2% permanent Block Guard', desc: 'Blessed beeswax and iron filings. Polish onto your Shield for +2% permanent Block Guard.' },
    { id: 'ml_cat_hone',    cat: 'gem', icon: '⚔️', name: 'Razor Honing Stone',      tier: 3, gold: 78, color: '#facc15', useKind: 'infuse', statKey: 'atk', statVal: 3, slotPref: 'weapon', short: 'Infuse Weapon: +3 permanent ATK', desc: 'Fine whetstone shard dropped by elite warriors. Infuses +3 permanent Attack Power into your Weapon.' },
    { id: 'ml_cat_siphon',  cat: 'gem', icon: '🧪', name: 'Lifesteal Siphon Vial',   tier: 4, gold: 135,color: '#f43f5e', useKind: 'infuse', statKey: 'lifesteal', statVal: 1, slotPref: 'weapon', short: 'Infuse Weapon: +1% permanent Lifesteal', desc: 'Rare crimson catalyst from the Rare Drop Table. Infuses +1% permanent Lifesteal into your Weapon!' },
    { id: 'ml_cat_boss',    cat: 'gem', icon: '🐉', name: 'Wyrmslayer Etching Kit',  tier: 4, gold: 140,color: '#f97316', useKind: 'infuse', statKey: 'bossDmg', statVal: 4, slotPref: 'weapon', short: 'Infuse Weapon: +4% permanent Boss Dmg', desc: 'Engraves anti-dragon glyphs onto your equipped Weapon for +4% permanent Boss & Dragon Damage.' },
    { id: 'ml_satchel',     cat: 'treasure', icon: '🎒', name: 'Merchant Coin Satchel', tier: 2, gold: 65, color: '#fbbf24', useKind: 'gold', minGold: 60, maxGold: 115, short: 'Open for 60–115 Gold immediately', desc: 'Heavy canvas satchel stamped with guild seals. Open right from Bag for 60–115 Gold!' },
    { id: 'ml_royal_coffer',cat: 'treasure', icon: '👑', name: 'Royal Treasury Coffer', tier: 5, gold: 240,color: '#fde047', useKind: 'gold', minGold: 220, maxGold: 420, short: 'Open for 220–420 Gold + Materials', desc: 'Locked sovereign treasury box from Named Bosses & Clue Caskets. Open for 220–420 Gold!' }
  ];

  /* Protection Prayers gated by Prayer Skill Level (starts at Lv 0; bury Souls & finish Quests to level!) */
  var PRAYERS = [
    { id: 'p_steel',   short: 'Melee',   name: 'Aegis of Steel',  icon: '🛡️', reqLv: 1,  drain: 1.3, tag: '-45% Melee',     desc: 'Reduces incoming close-range claw, bite, and blade strikes by 45%.' },
    { id: 'p_valor',   short: 'Valor',   name: 'Vow of Valor',    icon: '⚔️', reqLv: 3,  drain: 1.4, tag: '+22% Damage',    desc: 'Increases physical Sword, Axe, and Arcane Spell damage by 22%.' },
    { id: 'p_wards',   short: 'Breath',  name: 'Veil of Wards',   icon: '🔮', reqLv: 5,  drain: 1.5, tag: '-50% Breath/Rng',desc: 'Wards off Dragon Breath, Venom Bolts, and Arcane projectiles (-50% dmg).' },
    { id: 'p_harvest', short: 'Leech',   name: 'Soul Harvest',    icon: '🩸', reqLv: 8,  drain: 1.4, tag: '+4% LS & Luck',  desc: 'Converts 4% of hit damage to HP and grants +3% Loot Luck.' },
    { id: 'p_bulwark', short: 'Boss',    name: "Titan's Bulwark", icon: '👑', reqLv: 12, drain: 2.0, tag: '-55% Boss/AoE',  desc: 'Braces against Elder Dragon slams and Boss telegraphed attacks (-55% dmg).' }
  ];

  /* ==========================================================================
     MASSIVE 1,201-NODE CONNECTED CONSTELLATION SKILL TREE
     1 Central Root + 8 Radiating Domains x 150 Unique Connected Nodes = 1,201!
     Zero duplicate IDs, zero overlapping coordinates, deterministic layout.
     ========================================================================== */
  var SKILL_DOMAINS = [
    { id: 'Vanguard',   label: 'Blade & Vanguard',   icon: '⚔️', color: '#f97316', angleDeg: -90 },
    { id: 'Blood',      label: 'Blood & Vitality',   icon: '🩸', color: '#ef4444', angleDeg: -45 },
    { id: 'Arcane',     label: 'Arcane & Elements',  icon: '🔮', color: '#38bdf8', angleDeg: 0 },
    { id: 'Arise',      label: 'Arise & Soulcraft',  icon: '💀', color: '#a855f7', angleDeg: 45 },
    { id: 'Devotion',   label: 'Devotion & Prayers', icon: '🙏', color: '#67e8f9', angleDeg: 90 },
    { id: 'Fortune',    label: 'Fortune & Mobility', icon: '🍀', color: '#facc15', angleDeg: 135 },
    { id: 'Harvest',    label: 'Wilds & Harvest',    icon: '🎣', color: '#4ade80', angleDeg: 180 },
    { id: 'Dragonbane', label: 'Artisan & Dragonbane',icon: '🐉', color: '#fb7185', angleDeg: 225 }
  ];

  var SKILL_TREE = (function buildMassiveSkillWeb() {
    var nodes = [];
    // Central Origin (0, 0 in constellation space)
    nodes.push({
      id: 'st_awakened',
      name: "Adventurer's Heart",
      branch: 'Core',
      tier: 'root',
      icon: '🌟',
      x: 0,
      y: 0,
      req: [],
      cost: 1,
      summary: '+20 Max HP · +10 Max Mana · +10 Prayer Spirit',
      effects: { maxHp: 20, maxMp: 10, prayerMax: 10 }
    });

    var domainSpecs = {
      Vanguard: {
        icons: ['⚔️', '🗡️', '🪓', '💥', '🎯', '🛡️'],
        subNames: ['Edge', 'Cleave', 'Duelist', 'Execution', 'Bastion', 'Warlord'],
        prefixes: ['Honed', 'Keen', 'Shatter', 'Relentless', 'Ironclad', 'Tempered', 'Fierce', 'Savage', 'Valiant', 'Titan', 'Vanguard', 'Ravager', 'Imperial', 'Runed', 'Sovereign'],
        nouns: ['Strike', 'Form', 'Stance', 'Edge', 'Thrust', 'Guard', 'Valor', 'Impact', 'Focus', 'Sweep'],
        stats: [
          { k: 'atk', v: 3, u: '', l: 'Attack Power' },
          { k: 'critChance', v: 0.6, u: '%', l: 'Crit Chance' },
          { k: 'critDmg', v: 2.5, u: '%', l: 'Crit Damage' },
          { k: 'atkSpeed', v: 1.2, u: '%', l: 'Attack Speed' },
          { k: 'reach', v: 0.04, u: 'm', l: 'Strike Reach' },
          { k: 'blockGuard', v: 1.2, u: '%', l: 'Block Guard' }
        ],
        notables: [
          { name: 'Crimson Edge', icon: '⚔️', cost: 1, effects: { atk: 10, critChance: 3 }, summary: '+10 Attack Power · +3% Crit Chance' },
          { name: 'Rending Momentum', icon: '💥', cost: 2, effects: { critChance: 6, critDmg: 18 }, summary: '+6% Crit Chance · +18% Crit Damage' },
          { name: 'Spinning Tempest', icon: '🌀', cost: 2, effects: { atkSpeed: 12, bossDmg: 18 }, summary: '+12% Attack Speed · +18% Boss Damage' },
          { name: 'Executioner Crest', icon: '🗡️', cost: 2, effects: { atk: 18, critDmg: 24 }, summary: '+18 Attack Power · +24% Crit Damage' },
          { name: 'Blade Sovereign', icon: '👑', cost: 3, effects: { atk: 28, critChance: 8, atkSpeed: 12 }, summary: '+28 Attack Power · +8% Crit · +12% Atk Speed' }
        ]
      },
      Blood: {
        icons: ['🩸', '❤️', '🦇', '💖', '🧱', '🏰'],
        subNames: ['Vitality', 'Sanguine', 'Fortitude', 'Regrowth', 'Thorns', 'Immortal'],
        prefixes: ['Crimson', 'Vital', 'Sanguine', 'Unbroken', 'Enduring', 'Robust', 'Tempered', 'Feral', 'Hearty', 'Stalwart', 'Scarlet', 'Resolute', 'Iron', 'Undying', 'Bloodbound'],
        nouns: ['Pulse', 'Vein', 'Heart', 'Shell', 'Resolve', 'Vigour', 'Bastion', 'Aegis', 'Marrow', 'Pact'],
        stats: [
          { k: 'maxHp', v: 16, u: '', l: 'Vitality HP' },
          { k: 'maxHp', v: 14, u: '', l: 'Max HP' },
          { k: 'armor', v: 2, u: '', l: 'Armor' },
          { k: 'hpRegen', v: 0.35, u: '/s', l: 'HP Regen' },
          { k: 'thorns', v: 1.5, u: '%', l: 'Thorns Reflect' },
          { k: 'potPower', v: 2.0, u: '%', l: 'Heal Power' }
        ],
        notables: [
          { name: 'Crimson Vitality', icon: '❤️', cost: 1, effects: { maxHp: 32, hpRegen: 0.8 }, summary: '+32 Max HP · +0.8 HP/s' },
          { name: 'Ironclad Stance', icon: '🛡️', cost: 2, effects: { armor: 14, maxHp: 50 }, summary: '+14 Armor · +50 Max HP' },
          { name: 'Unbroken Resolve', icon: '💖', cost: 2, effects: { maxHp: 85, hpRegen: 2.2, dodge: 4 }, summary: '+85 Max HP · +2.2 HP/s · +4% Dodge' },
          { name: 'Soul Leech', icon: '🦇', cost: 5, effects: { lifesteal: 2.5, atk: 12 }, summary: '+2.5% Soul Leech (Lifesteal) · +12 Attack Power' },
          { name: 'Blood Sovereign', icon: '👑', cost: 7, effects: { lifesteal: 4, maxHp: 110, armor: 20 }, summary: '+4% Soul Leech (Lifesteal) · +110 Max HP · +20 Armor' }
        ]
      },
      Arcane: {
        icons: ['🔮', '🔥', '❄️', '⚡', '⏱️', '🌌'],
        subNames: ['Pyromancy', 'Cryomancy', 'Tempest', 'Chrono', 'Aether', 'Archmage'],
        prefixes: ['Starlight', 'Ember', 'Glacial', 'Voltaic', 'Chrono', 'Astral', 'Luminous', 'Runic', 'Mystic', 'Prism', 'Celestial', 'Radiant', 'Nova', 'Ether', 'Void'],
        nouns: ['Conduit', 'Spark', 'Glyph', 'Flow', 'Surge', 'Weave', 'Channel', 'Prism', 'Focus', 'Halo'],
        stats: [
          { k: 'spellPower', v: 2.5, u: '%', l: 'Spell Power' },
          { k: 'maxMp', v: 8, u: '', l: 'Max Mana' },
          { k: 'mpRegen', v: 0.25, u: '/s', l: 'Mana Regen' },
          { k: 'cdr', v: 0.8, u: '%', l: 'Cooldown Cut' },
          { k: 'manaSave', v: 0.8, u: '%', l: 'Mana Savings' },
          { k: 'critChance', v: 0.5, u: '%', l: 'Spell Crit' }
        ],
        notables: [
          { name: 'Starlight Conduit', icon: '🔮', cost: 1, effects: { maxMp: 18, spellPower: 15 }, summary: '+18 Max Mana · +15% Spell Power' },
          { name: 'Chrono Glyph', icon: '⏱️', cost: 2, effects: { cdr: 14, manaSave: 12 }, summary: '-14% Spell Cooldowns · +12% Mana Savings' },
          { name: 'Astral Surge', icon: '⚡', cost: 2, effects: { spellPower: 26, maxMp: 24 }, summary: '+26% Spell Power · +24 Max Mana' },
          { name: 'Prismatic Torrent', icon: '🔥', cost: 2, effects: { spellPower: 22, mpRegen: 1.1, cdr: 8 }, summary: '+22% Spell Power · +1.1 MP/s · -8% CD' },
          { name: 'Astral Archmage', icon: '🌌', cost: 3, effects: { spellPower: 34, maxMp: 45, mpRegen: 1.4 }, summary: '+34% Spell Power · +45 Max Mana · +1.4 MP/s' }
        ]
      },
      Arise: {
        icons: ['💀', '👥', '🔗', '👾', '🕯️', '🦇'],
        subNames: ['Binding', 'Tether', 'Legion', 'Phantasm', 'Dominion', 'Monarch'],
        prefixes: ['Shadow', 'Spectral', 'Phantom', 'Umbral', 'Ethereal', 'Wraith', 'Bound', 'Dusk', 'Sovereign', 'Nether', 'Hollow', 'Grave', 'Eclipse', 'Echo', 'Abyssal'],
        nouns: ['Tether', 'Seal', 'Bond', 'Vessel', 'Call', 'Pact', 'Legion', 'Aura', 'Grasp', 'Crown'],
        stats: [
          { k: 'soulCapture', v: 0.6, u: '%', l: 'Soul Capture %' },
          { k: 'summonDmg', v: 2.0, u: '%', l: 'Summon ATK' },
          { k: 'maxMp', v: 5, u: '', l: 'Max Mana' },
          { k: 'prayerMax', v: 3, u: '', l: 'Spirit Pool' },
          { k: 'atk', v: 2, u: '', l: 'Shadow Might' },
          { k: 'prayerXpBonus', v: 2.0, u: '%', l: 'Soul Burial XP' }
        ],
        notables: [
          { id: 'st_arise_1', name: 'Soul Binder', icon: '💀', cost: 1, effects: { maxShadows: 1, soulCapture: 12 }, summary: 'Unlock Arise Roster · Max 1 Summon · +12% Beast Soul Capture' },
          { id: 'st_arise_2', name: 'Twin Vessel', icon: '👥', cost: 1, effects: { maxShadows: 1, soulCapture: 14, summonDmg: 16 }, summary: 'Max 2 Simultaneous Summons · +14% Soul Capture · +16% Summon ATK' },
          { id: 'st_arise_3', name: 'Soul Resonance', icon: '🔗', cost: 2, effects: { soulCapture: 16, summonDmg: 20, maxMp: 22 }, summary: '+16% Beast Soul Capture · +20% Summon ATK · +22 Max Mana' },
          { name: 'Abyssal Soul Leech', icon: '🦇', cost: 5, effects: { lifesteal: 2.0, soulCapture: 14, summonDmg: 22, bossDmg: 10 }, summary: '+2% Soul Leech (Lifesteal) · +14% Soul Capture · +22% Summon ATK' },
          { id: 'st_arise_cap', name: 'Sovereign Pact', icon: '👾', cost: 3, effects: { maxShadows: 1, soulCapture: 20, summonDmg: 28 }, summary: 'Fully Unlocked: 3 Simultaneous Summons · +20% Capture · +28% Summon ATK' }
        ]
      },
      Devotion: {
        icons: ['🙏', '🕯️', '✨', '🛡️', '☀️', '👑'],
        subNames: ['Burial', 'Vow', 'Sanctuary', 'Radiance', 'Zeal', 'Seraph'],
        prefixes: ['Sacred', 'Hallowed', 'Devout', 'Blessed', 'Solemn', 'Radiant', 'Sanctified', 'Pious', 'Reverent', 'Holy', 'Chanted', 'Shrine', 'Venerable', 'Pure', 'Exalted'],
        nouns: ['Rite', 'Hymn', 'Vow', 'Flame', 'Grace', 'Ward', 'Censer', 'Chant', 'Oath', 'Blessing'],
        stats: [
          { k: 'prayerMax', v: 4, u: '', l: 'Max Prayer Spirit' },
          { k: 'prayerSave', v: 1.0, u: '%', l: 'Prayer Drain Save' },
          { k: 'prayerXpBonus', v: 2.5, u: '%', l: 'Soul Burial XP' },
          { k: 'armor', v: 1.5, u: '', l: 'Holy Armor' },
          { k: 'potPower', v: 2.0, u: '%', l: 'Healing Grace' },
          { k: 'maxHp', v: 9, u: '', l: 'Sanctified HP' }
        ],
        notables: [
          { name: 'Rite of Burial', icon: '🕯️', cost: 1, effects: { prayerXpBonus: 25, prayerMax: 18 }, summary: '+25% Prayer XP from Burying Souls · +18 Max Spirit' },
          { name: 'Devout Spirit', icon: '🙏', cost: 1, effects: { prayerMax: 30, mpRegen: 0.7 }, summary: '+30 Max Prayer Spirit · +0.7 MP/s' },
          { name: 'Blessed Vow', icon: '✨', cost: 2, effects: { prayerSave: 24, potPower: 14 }, summary: '-24% Prayer Spirit Drain · +14% Heal Power' },
          { name: 'Sanctuary Ward', icon: '🛡️', cost: 2, effects: { armor: 16, prayerMax: 35, prayerSave: 12 }, summary: '+16 Armor · +35 Prayer Spirit · -12% Drain' },
          { name: 'Radiant Zealot', icon: '👑', cost: 3, effects: { prayerMax: 55, prayerSave: 20, prayerXpBonus: 40, atk: 14 }, summary: '+55 Spirit · -20% Drain · +40% Burial XP · +14 ATK' }
        ]
      },
      Fortune: {
        icons: ['🍀', '🪙', '👟', '💨', '💎', '✨'],
        subNames: ['Luck', 'Greed', 'Stride', 'Evasion', 'Pathfinder', 'Treasure'],
        prefixes: ['Lucky', 'Gilded', 'Fleet', 'Nimble', 'Silver', 'Golden', 'Swift', 'Keen', 'Cunning', 'Prosperous', 'Wanderer', 'Treasure', 'Clover', 'Agile', 'Aurelian'],
        nouns: ['Charm', 'Stride', 'Step', 'Coin', 'Eye', 'Sense', 'Dash', 'Signet', 'Wind', 'Boon'],
        stats: [
          { k: 'lootLuck', v: 0.35, u: '%', l: 'Loot Luck' },
          { k: 'goldFind', v: 2.5, u: '%', l: 'Gold Find' },
          { k: 'moveSpeed', v: 1.0, u: '%', l: 'Move Speed' },
          { k: 'dodge', v: 0.5, u: '%', l: 'Dodge Chance' },
          { k: 'xpGain', v: 1.5, u: '%', l: 'XP Gain' },
          { k: 'jumpBoost', v: 1.5, u: '%', l: 'Jump Boost' }
        ],
        notables: [
          { name: "Scavenger's Eye", icon: '🍀', cost: 1, effects: { lootLuck: 2, goldFind: 14 }, summary: '+2% Loot Luck · +14% Gold Find' },
          { name: 'Fleet Stride', icon: '👟', cost: 1, effects: { moveSpeed: 12, jumpBoost: 12 }, summary: '+12% Move Speed · +12% Jump Boost' },
          { name: 'Clover Signet', icon: '🪙', cost: 2, effects: { lootLuck: 2.5, xpGain: 12 }, summary: '+2.5% Loot Luck · +12% XP Gain' },
          { name: 'Phantom Evasion', icon: '💨', cost: 2, effects: { dodge: 8, moveSpeed: 10 }, summary: '+8% Dodge Chance · +10% Move Speed' },
          { name: 'Mythic Pathfinder', icon: '💎', cost: 3, effects: { lootLuck: 3.5, goldFind: 30, xpGain: 15 }, summary: '+3.5% Loot Luck · +30% Gold · +15% XP' }
        ]
      },
      Harvest: {
        icons: ['🎣', '🪓', '⛏️', '🌿', '🔥', '🌾'],
        subNames: ['Angler', 'Lumberjack', 'Prospector', 'Botanist', 'Alchemist', 'Mastery'],
        prefixes: ['Bountiful', 'Verdant', 'Deep', 'Seasoned', 'Rich', 'Hearty', 'Wild', 'Forest', 'River', 'Hearth', 'Lush', 'Golden', 'Prime', 'Sylvan', 'Abundant'],
        nouns: ['Cast', 'Swing', 'Strike', 'Sprout', 'Brew', 'Yield', 'Tide', 'Timber', 'Vein', 'Harvest'],
        stats: [
          { k: 'fishBonus', v: 2.5, u: '%', l: 'Fishing & Cook XP' },
          { k: 'woodYield', v: 3.0, u: '%', l: 'Woodcutting Yield' },
          { k: 'oreYield', v: 3.0, u: '%', l: 'Mining Yield' },
          { k: 'seedDrop', v: 2.0, u: '%', l: 'Seed Drop Rate' },
          { k: 'potPower', v: 2.2, u: '%', l: 'Food & Potion Heal' },
          { k: 'xpGain', v: 1.2, u: '%', l: 'All XP Gain' }
        ],
        notables: [
          { name: 'Hearty Swings', icon: '⛏️', cost: 1, effects: { woodYield: 22, oreYield: 22 }, summary: '+22% Woodcutting & Mining Yield' },
          { name: "Angler's Touch", icon: '🎣', cost: 1, effects: { fishBonus: 20, seedDrop: 16 }, summary: '+20% Fishing & Cooking XP · +16% Seed Drops' },
          { name: "Herbalist's Vigour", icon: '🌿', cost: 2, effects: { potPower: 22, hpRegen: 2.0 }, summary: '+22% Food & Potion Heal · +2.0 HP/s' },
          { name: 'Deep Vein Mastery', icon: '🪓', cost: 2, effects: { oreYield: 28, woodYield: 28, goldFind: 12 }, summary: '+28% Ore & Wood Yield · +12% Gold' },
          { name: 'Grand Artisan Steward', icon: '🌾', cost: 3, effects: { fishBonus: 30, woodYield: 30, oreYield: 30, seedDrop: 25 }, summary: '+30% Fishing/Wood/Ore · +25% Seed Drops' }
        ]
      },
      Dragonbane: {
        icons: ['🐉', '🔥', '🔨', '🛡️', '👑', '⚡'],
        subNames: ['Wyrmslayer', 'Scaleward', 'Tempering', 'Breathguard', 'Apex', 'Legends'],
        prefixes: ['Dragonbane', 'Wyrmfire', 'Scalebreaker', 'Drake', 'Tempered', 'Anvil', 'Molten', 'Rift', 'Titan', 'Apex', 'Obsidian', 'Draconic', 'Elder', 'Flameforged', 'Mythic'],
        nouns: ['Bane', 'Ward', 'Temper', 'Edge', 'Fang', 'Shield', 'Oath', 'Might', 'Scale', 'Crest'],
        stats: [
          { k: 'bossDmg', v: 2.4, u: '%', l: 'Boss & Dragon Dmg' },
          { k: 'atk', v: 2.8, u: '', l: 'Slayer Attack' },
          { k: 'armor', v: 2.2, u: '', l: 'Dragonscale Armor' },
          { k: 'critDmg', v: 3.0, u: '%', l: 'Crit Damage' },
          { k: 'maxHp', v: 12, u: '', l: 'Wyrmheart HP' },
          { k: 'lootLuck', v: 0.3, u: '%', l: 'Relic Luck' }
        ],
        notables: [
          { name: 'Wyrmslayer Oath', icon: '🐉', cost: 1, effects: { bossDmg: 16, atk: 10 }, summary: '+16% Boss & Dragon Damage · +10 Attack' },
          { name: 'Dragonfire Ward', icon: '🛡️', cost: 2, effects: { armor: 18, maxHp: 60 }, summary: '+18 Armor · +60 Max HP against Dragon Breath' },
          { name: 'Master Tempering', icon: '🔨', cost: 2, effects: { atk: 16, armor: 12, critChance: 5 }, summary: '+16 Attack · +12 Armor · +5% Crit Chance' },
          { name: 'Scalebreaker Surge', icon: '🔥', cost: 2, effects: { bossDmg: 24, critDmg: 26 }, summary: '+24% Boss & Dragon Dmg · +26% Crit Damage' },
          { name: 'Bane of the Elder Wyrm', icon: '👑', cost: 6, effects: { bossDmg: 38, atk: 24, armor: 22, lifesteal: 2.5 }, summary: '+38% Boss & Dragon Dmg · +24 ATK · +22 ARM · +2.5% Soul Leech' }
        ]
      }
    };

    // Each of the 8 domains spans a 45-degree wedge of 150 uniquely placed connected nodes
    // Strict center-out architecture: ONLY ring 0 col 7 connects directly to st_awakened (center root),
    // ring 0 branches left/right outward from col 7, and rings 1..9 strictly require ring - 1 inward parents!
    for (var di = 0; di < SKILL_DOMAINS.length; di++) {
      var dom = SKILL_DOMAINS[di];
      var spec = domainSpecs[dom.id];
      var baseRad = (dom.angleDeg * Math.PI) / 180;
      var wedgeSpan = (40 * Math.PI) / 180; // keeps clear 5-degree gap between domains
      var ringIds = [];

      for (var ring = 0; ring < 10; ring++) {
        ringIds[ring] = [];
        var radius = 125 + ring * 105;
        for (var col = 0; col < 15; col++) {
          var subLane = Math.floor(col / 5); // 0, 1, 2
          var tFrac = (col + 0.5) / 15 - 0.5; // -0.467 .. +0.467
          var ang = baseRad + tFrac * wedgeSpan;
          var rJitter = ((col % 3) - 1) * 26;
          var rx = Math.round(Math.cos(ang) * (radius + rJitter));
          var ry = Math.round(Math.sin(ang) * (radius + rJitter));

          var seq = ring * 15 + col;
          var isNotable = (col === 7 && (ring === 0 || ring === 2 || ring === 4 || ring === 7 || ring === 9));
          var notableIdx = ring === 0 ? 0 : ring === 2 ? 1 : ring === 4 ? 2 : ring === 7 ? 3 : 4;
          var isMiniNotable = !isNotable && (col === 2 || col === 12) && (ring === 3 || ring === 6 || ring === 9);
          // Rare deep-rim Soul Leech minor nodes (ring 7..9 edge tips in Blood & Arise only, 4 TP each)
          var isDeepLeech = !isNotable && !isMiniNotable && ring >= 7 && (col === 0 || col === 14) && (dom.id === 'Blood' || dom.id === 'Arise');

          var nodeId, nodeName, nodeIcon, nodeCost, nodeEff, nodeSum, nodeTier;
          if (isNotable && spec.notables[notableIdx]) {
            var nt = spec.notables[notableIdx];
            nodeId = nt.id || ('st_' + dom.id.toLowerCase() + '_not_' + notableIdx);
            nodeName = nt.name;
            nodeIcon = nt.icon;
            nodeCost = nt.cost;
            nodeEff = Object.assign({}, nt.effects);
            nodeSum = nt.summary;
            nodeTier = notableIdx === 4 ? 'keystone' : 'notable';
          } else if (isDeepLeech) {
            nodeId = 'st_' + dom.id.toLowerCase() + '_n' + seq;
            nodeName = (dom.id === 'Blood' ? 'Crimson Soul Siphon' : 'Phantom Soul Siphon') + ' R' + (ring + 1) + '-' + (col === 0 ? 'L' : 'R');
            nodeIcon = '🦇';
            nodeCost = 4;
            nodeTier = 'notable';
            nodeEff = { lifesteal: 0.65, maxHp: 18 };
            nodeSum = '+0.65% Soul Leech (Lifesteal) · +18 Max HP';
          } else {
            nodeId = 'st_' + dom.id.toLowerCase() + '_n' + seq;
            var pref = spec.prefixes[(ring * 5 + col) % spec.prefixes.length];
            var subN = spec.subNames[(subLane * 2 + (ring % 2)) % spec.subNames.length];
            var noun = spec.nouns[(col * 3 + ring) % spec.nouns.length];
            var tierNum = Math.floor(ring / 2) + 1;
            var rom = ['I', 'II', 'III', 'IV', 'V'][Math.min(4, tierNum - 1)];
            nodeName = isMiniNotable
              ? (pref + ' ' + subN + ' ' + noun)
              : (pref + ' ' + noun + ' ' + rom + '-' + (col + 1));
            nodeIcon = spec.icons[(col + ring) % spec.icons.length];
            nodeCost = isMiniNotable ? 2 : 1;
            nodeTier = isMiniNotable ? 'notable' : 'minor';
            var stA = spec.stats[(col + ring) % spec.stats.length];
            var stB = spec.stats[(col + ring + 2) % spec.stats.length];
            var scale = (1 + ring * 0.14) * (isMiniNotable ? 1.8 : 1.0);
            var valA = stA.v < 1 ? +(stA.v * scale).toFixed(2) : Math.max(1, Math.round(stA.v * scale));
            nodeEff = {};
            nodeEff[stA.k] = valA;
            nodeSum = '+' + valA + stA.u + ' ' + stA.l;
            if (isMiniNotable || ring >= 4) {
              var valB = stB.v < 1 ? +(stB.v * scale * 0.75).toFixed(2) : Math.max(1, Math.round(stB.v * scale * 0.75));
              nodeEff[stB.k] = (nodeEff[stB.k] || 0) + valB;
              nodeSum += ' · +' + valB + stB.u + ' ' + stB.l;
            }
          }

          // Strict Center-Out Parent Connections:
          // Ring 0 col 7 -> st_awakened; ring 0 left/right chain strictly outward from col 7;
          // Rings 1..9 strictly require inward ring - 1 parent!
          var reqs = [];
          if (ring === 0) {
            if (col === 7) reqs.push('st_awakened');
            else if (col < 7) reqs.push('__PENDING_R0_' + (col + 1));
            else reqs.push('__PENDING_R0_' + (col - 1));
          } else {
            reqs.push(ringIds[ring - 1][col]);
            if (isNotable && col === 7) {
              reqs.push(ringIds[ring - 1][5]);
              reqs.push(ringIds[ring - 1][9]);
            } else if (col > 0 && (ring + col) % 4 === 0) {
              reqs.push(ringIds[ring - 1][col - 1]);
            }
          }

          ringIds[ring][col] = nodeId;
          nodes.push({
            id: nodeId,
            name: nodeName,
            branch: dom.id,
            tier: nodeTier,
            ring: ring,
            icon: nodeIcon,
            x: rx,
            y: ry,
            req: reqs,
            cost: nodeCost,
            summary: nodeSum,
            effects: nodeEff
          });
        }
      }

      // Resolve ring 0 horizontal links cleanly
      var startIdx = nodes.length - 150;
      for (var c0 = 0; c0 < 15; c0++) {
        var n0 = nodes[startIdx + c0];
        n0.req = n0.req.map(function (r) {
          if (r.indexOf('__PENDING_R0_') === 0) {
            var targetCol = parseInt(r.replace('__PENDING_R0_', ''), 10);
            return ringIds[0][targetCol];
          }
          return r;
        });
      }
    }

    return nodes;
  })();

  /* Complete Bestiary Metadata (14 Classic Legged Archetypes + 9 True Dragon Variants = 23!) */
  var MONSTER_CATALOG_META = {
    treant:   { family: 'Elemental', biome: 'Meadows, Pines & Sunken Marsh', lore: 'Ancient heartwood sentinels awakened by leyline surges.', weaknesses: ['Fireball', 'Axe/Slash'], resists: ['Water'], counterPrayer: 'Aegis of Steel', mechanics: 'Root-quaking AoE slams; vulnerable to Fireball & Felling Axes.', drops: ['Runic Core (58%)', 'Ironwood & Starspire Seeds (40%)', 'Feral Spirit Essence', 'Timber Axes'] },
    wolf:     { family: 'Beast', biome: 'Meadows, Pines & Frostfang Peaks', lore: 'Swift pack hunters stalking border roads and pine hollows.', weaknesses: ['Fireball', 'Pierce'], resists: ['Frost'], counterPrayer: 'Aegis of Steel', mechanics: 'High-speed pounce telegraph lane; leaps across open turf.', drops: ['Monster Fang (68%)', 'Meadowleaf & Bloodroot Seeds (34%)', 'Restless Beast Soul', 'Hunter Boots'] },
    goblin:   { family: 'Humanoid', biome: 'Meadows & Whispering Pines Outskirts', lore: 'Opportunistic scavengers armed with notched blades near frontier walls.', weaknesses: ['Slash', 'Valor'], resists: [], counterPrayer: 'Aegis of Steel', mechanics: 'Agile duelist flurries and flanking steps.', drops: ['Monster Fang (62%)', 'Iron/Steel Weapons & Tools (24%)', 'Restless Beast Soul', 'Starter Seeds'] },
    orc:      { family: 'Humanoid', biome: 'Sunscorch Dunes, Caldera & Void Wastes', lore: 'Heavy-shouldered raiders forged in brutal desert skirmishes.', weaknesses: ['Arcane Bolt', 'Slash'], resists: ['Physical'], counterPrayer: 'Aegis of Steel', mechanics: 'Heavy cleave swings; shield-parry leaves them wide open.', drops: ['Tempered Shard (64%)', 'Steel & Mithril Axes/Picks (22%)', 'Feral Spirit Essence', 'Ironweed Seeds'] },
    spider:   { family: 'Beast', biome: 'Meadows, Dunes, Marsh & Caverns', lore: 'Venom-fanged arachnids spinning crystalline snares in shadowed groves.', weaknesses: ['Fireball', 'Slash'], resists: ['Venom'], counterPrayer: 'Veil of Wards', mechanics: 'Fires venomous web bolts from range; Veil of Wards halves hit dmg.', drops: ['Tempered Shard (50%)', 'Frostbloom Seeds (38%)', 'Restless Beast Soul', 'Rare Rings & Wands'] },
    skeleton: { family: 'Undead', biome: 'Dunes, Sunken Marsh & Ancient Ruins', lore: 'Restless legionnaires animated by forgotten battlefield oaths.', weaknesses: ['Crush', 'Vow of Valor'], resists: ['Cold', 'Arrow'], counterPrayer: 'Aegis of Steel', mechanics: 'Sword-and-shield duelist strikes; guard-break counterable.', drops: ['Tempered Shard (56%)', 'Steel Tools & Kite Shields (24%)', 'Feral Spirit Essence', 'Sunsage Seeds'] },
    gargoyle: { family: 'Elemental', biome: 'Dunes, Peaks, Caverns, Stormspire & Sanctum', lore: 'Carved fortress watchers imbued with storm-runes.', weaknesses: ['Pickaxe/Crush', 'Arcane'], resists: ['Physical'], counterPrayer: 'Veil of Wards', mechanics: 'Winged swoops & stone bolts; Veil of Wards mitigates ranged volleys.', drops: ['Tempered Shard (62%)', 'Runic Core (35%)', 'Feral Spirit Essence', 'Mithril Pickaxes'] },
    boar:     { family: 'Beast', biome: 'Meadows, Pines, Dunes & Marsh', lore: 'Thick-hided tusked chargers fiercely territorial of clearings.', weaknesses: ['Pierce', 'Frost Nova'], resists: [], counterPrayer: 'Aegis of Steel', mechanics: 'Straight-line tusk charge with red telegraph lane.', drops: ['Monster Fang (72%)', 'Herbs & Meadowleaf Seeds (35%)', 'Restless Beast Soul', 'Reinforced Armor'] },
    golem:    { family: 'Elemental', biome: 'Peaks, Caldera, Caverns & Citadel Ridges', lore: 'Colossal animated monoliths bound by glowing mineral cores.', weaknesses: ['Pickaxe/Crush', 'Arcane Bolt'], resists: ['Fire', 'Slash'], counterPrayer: "Titan's Bulwark", mechanics: 'Slow hulking seismic stomps; very high armor rating.', drops: ['Tempered Shard (74%)', 'Runic Core (45%)', 'Feral Spirit Essence', 'Heavy Pickaxes'] },
    abyssal:  { family: 'Undead', biome: 'Caldera, Stormspire, Voidrift & Sanctum', lore: 'Armored rift-champions sworn to darken the outer realms.', weaknesses: ['Frost Nova', 'Vow of Valor'], resists: ['Dark'], counterPrayer: 'Aegis of Steel', mechanics: 'Blazing blade combos & arcane surges; parry or use Aegis of Steel.', drops: ['Wyrmbone Plate (60%)', 'Ashmoss & Moonpetal Seeds (40%)', 'Abyssal Soul Core', 'Epic Blades'] },
    wyvern:   { family: 'Dragon', biome: 'Dunes, Peaks, Caldera & Caverns', lore: 'Lesser winged draconic predators patrolling rocky mesas.', weaknesses: ['Frost Nova', 'Pierce'], resists: ['Fire'], counterPrayer: 'Veil of Wards', mechanics: 'Winged fire-bolt barrages + aerial charge lanes.', drops: ['Wyrmbone Plate (72%)', 'Draconic Soul & Bones', 'Astral Essence (26%)', 'Legendary Sabers'] },
    minotaur: { family: 'Beast', biome: 'Frostfang Peaks, Caldera, Voidrift & Sanctum', lore: 'Towering horned juggernauts guarding mountain passes and ruins.', weaknesses: ['Arcane', 'Heavy Cleave'], resists: ['Knockback'], counterPrayer: "Titan's Bulwark", mechanics: 'Horned bull rush charge across 9m telegraph lane; dodge sideways.', drops: ['Runic Core (65%)', 'Wyrmbone Plate (42%)', 'Abyssal Soul Core', 'Great-Axes'] },
    werewolf: { family: 'Beast', biome: 'Whispering Pines, Frostfang Peaks, Marsh & Ridge', lore: 'Lunar-cursed stalkers that hunt at blinding sprint speeds.', weaknesses: ['Silver/Vow of Valor', 'Fireball'], resists: ['Cold'], counterPrayer: 'Aegis of Steel', mechanics: 'Frenzied claw combos & leap pounces.', drops: ['Monster Fang (75%)', 'Runic Core (38%)', 'Feral Spirit Essence', 'Bloodroot Seeds'] },
    chimera:   { family: 'Boss', biome: 'Deep Realm Wilds & Raid Gates (Apex Boss)', lore: 'Tri-aspect apex abomination whose roar shatters castle masonry.', weaknesses: ["Titan's Bulwark", 'All Magic'], resists: ['Stuns'], counterPrayer: "Titan's Bulwark", mechanics: 'Multi-phase boss slams + ranged bolts; raises with ARISE after defeat!', drops: ['Astral Essence (95%)', 'Elder Dragon Relic', 'Wyrmbone Plate (100%)', 'Cosmic Gear'] },
    troll:     { family: 'Beast', biome: 'Emerald Meadows, Whispering Pines & Sunken Marsh', lore: 'Moss-backed regenerating brutes lurking along dense forest trails and marsh edges.', weaknesses: ['Fireball', 'Slash'], resists: ['Poison'], counterPrayer: 'Aegis of Steel', mechanics: 'Heavy ground-slam shockwaves; burn them down swiftly with Fireball.', drops: ['Tempered Shard (62%)', 'Runic Core (32%)', 'Feral Spirit Essence', 'Timber Axes'] },
    ogre:      { family: 'Humanoid', biome: 'Whispering Pines, Sunscorch Dunes & Ashen Caldera', lore: 'Towering club-wielding juggernauts that claim rocky ridges as their hunting grounds.', weaknesses: ['Arcane Bolt', 'Frost Nova'], resists: ['Physical'], counterPrayer: 'Aegis of Steel', mechanics: 'Crushing overhead slams with wide telegraph rings; dodge or parry cleanly.', drops: ['Tempered Shard (68%)', 'Runic Core (36%)', 'Feral Spirit Essence', 'Heavy Battleaxes'] },
    lich:      { family: 'Undead', biome: 'Sunken Marsh, Crystal Caverns, Voidrift & Sanctum', lore: 'Crowned necromantic arch-sorcerers hovering over ancient ruin stones.', weaknesses: ['Vow of Valor', 'Fireball'], resists: ['Cold', 'Dark'], counterPrayer: 'Veil of Wards', mechanics: 'Casts high-damage necrotic bolt volleys; Veil of Wards halves spell damage.', drops: ['Runic Core (64%)', 'Wyrmbone Plate (40%)', 'Abyssal Soul Core', 'Arcane Staves & Wands'] },
    griffin:   { family: 'Beast', biome: 'Emerald Meadows, Frostfang Peaks, Stormspire & Sanctum', lore: 'Winged eagle-lion apex predators diving from high cliffs onto travelers.', weaknesses: ['Frost Nova', 'Pierce'], resists: ['Wind'], counterPrayer: 'Aegis of Steel', mechanics: 'Lightning-fast aerial dive charges across 9m telegraph lanes.', drops: ['Tempered Shard (60%)', 'Runic Core (42%)', 'Feral Spirit Essence', 'Swift Boots & Blades'] },
    cerberus:  { family: 'Beast', biome: 'Ashen Caldera, Stormspire, Voidrift & Sanctum', lore: 'Three-headed volcanic war-hounds guarding the gates of deep realms.', weaknesses: ['Frost Nova', 'Vow of Valor'], resists: ['Fire'], counterPrayer: 'Aegis of Steel', mechanics: 'Relentless triple-jaw lunge charges and blistering sprint speed.', drops: ['Wyrmbone Plate (64%)', 'Abyssal Soul Core', 'Ashmoss Seeds (45%)', 'Epic & Legendary Helms'] },
    manticore: { family: 'Beast', biome: 'Sunscorch Dunes, Ashen Caldera, Caverns & Voidrift', lore: 'Winged leonine hunters armed with venomous barbed scorpion tails.', weaknesses: ['Frost Nova', 'Slash'], resists: ['Poison'], counterPrayer: 'Veil of Wards', mechanics: 'Fires venomous tail-spine volleys from mid-range before swooping in.', drops: ['Runic Core (65%)', 'Wyrmbone Plate (48%)', 'Abyssal Soul Core', 'Venom-Tempered Weapons'] },
    mimic:     { family: 'Boss', biome: 'Ambush Event (Tree Chopping, Mining & Fishing)', lore: 'Covetous fanged treasure chests that ambush unwary woodcutters, miners, and anglers.', weaknesses: ['Fireball', 'Slash'], resists: ['Knockback'], counterPrayer: 'Aegis of Steel', mechanics: 'Sudden ambush beside gathering nodes! Defeating one yields rich gold, high-tier gear, and Tiered Clue Scrolls!', drops: ['Tiered Clue Scroll (75%)', 'Huge Gold Hoard (3.5x)', 'Rare–Cosmic Gear', 'Upgrade Materials'] },

    /* 9 True Quadruped Winged Dragon Variants */
    dragon_emerald: { family: 'Dragon', biome: 'Emerald Meadows & Whispering Pines', lore: 'Forest-scaled verdant dragons with sweeping antler horns and jade wings that guard ancient glades.', weaknesses: ['Fireball', 'Frost Nova'], resists: ['Poison', 'Nature'], counterPrayer: 'Veil of Wards', mechanics: 'Quadruped prowler firing emerald venom-flame breath & tail sweeps.', drops: ['Wyrmbone Plate (70%)', 'Draconic Soul & Bones (100%)', 'Meadowleaf & Sunsage Seeds', 'Rare Dragonbane Arms'] },
    dragon_crimson: { family: 'Dragon', biome: 'Ashen Caldera & Sunscorch Dunes', lore: 'Classic ruby-plated fire dragons whose molten throats ignite the sky above volcanic peaks.', weaknesses: ['Frost Nova', 'Arcane Bolt'], resists: ['Fire'], counterPrayer: 'Veil of Wards', mechanics: 'Launches blazing magma breath orbs and volcanic wing-slam AoEs.', drops: ['Wyrmbone Plate (85%)', 'Draconic Soul & Bones (100%)', 'Ashmoss Seeds (55%)', 'Epic & Legendary Blades'] },
    dragon_frost:   { family: 'Dragon', biome: 'Frostfang Peaks & Crystal Caverns', lore: 'Crystalline sapphire dragons crowned in glacial ice-spires that freeze intruders solid.', weaknesses: ['Fireball', 'Vow of Valor'], resists: ['Frost', 'Water'], counterPrayer: 'Veil of Wards', mechanics: 'Exhales piercing cryo-shards that slow targets + armored tail crush.', drops: ['Wyrmbone Plate (82%)', 'Draconic Soul & Bones (100%)', 'Frostbloom Seeds (60%)', 'Glacial Helms & Shields'] },
    dragon_storm:   { family: 'Dragon', biome: 'Stormspire Ridge & Crystal Caverns', lore: 'Cobalt-and-gold sky dragons with crackling dorsal lightning-fins.', weaknesses: ['Frost Nova', 'Earth/Crush'], resists: ['Lightning', 'Wind'], counterPrayer: 'Veil of Wards', mechanics: 'High-velocity thunderbolt breath and swift swooping charge lanes.', drops: ['Wyrmbone Plate (84%)', 'Draconic Soul & Bones (100%)', 'Runic Core (70%)', 'Stormforged Weapons'] },
    dragon_venom:   { family: 'Dragon', biome: 'Sunken Marsh & Whispering Pines', lore: 'Acid-spined swamp dragons with translucent mossy wings dripping corrosive bile.', weaknesses: ['Fireball', 'Arcane Bolt'], resists: ['Venom', 'Acid'], counterPrayer: 'Veil of Wards', mechanics: 'Spits lingering caustic acid globes and rushes through mire water.', drops: ['Wyrmbone Plate (78%)', 'Draconic Soul & Bones (100%)', 'Bloodroot & Ashmoss Seeds', 'Venomfang Gear'] },
    dragon_solar:   { family: 'Dragon', biome: 'Sunscorch Dunes & Astral Sanctum', lore: 'Burnished gold radiant dragons crowned with sun-forged crests of blinding brilliance.', weaknesses: ['Shadow/Arise', 'Frost Nova'], resists: ['Fire', 'Light'], counterPrayer: 'Veil of Wards', mechanics: 'Fires scorching solar beams and golden shockwave slams.', drops: ['Wyrmbone Plate (88%)', 'Draconic Soul & Bones (100%)', 'Astral Essence (45%)', 'Sunfire Legendary Gear'] },
    dragon_shadow:  { family: 'Dragon', biome: 'Voidrift Wastes & Astral Sanctum', lore: 'Obsidian-scaled void dragons with glowing violet wing membranes torn from eclipsed skies.', weaknesses: ['Vow of Valor', 'Fireball'], resists: ['Dark', 'Arcane'], counterPrayer: "Titan's Bulwark", mechanics: 'Unleashes void-pulse barrages and dark lunge combos.', drops: ['Wyrmbone Plate (90%)', 'Draconic Soul & Bones (100%)', 'Astral Essence (58%)', 'Moonpetal Seeds & Mythic Gear'] },
    dragon_undead:  { family: 'Dragon', biome: 'Sunken Marsh, Voidrift Wastes & Ruins', lore: 'Colossal ivory-ribbed Bonecrest Wyrms bound together by spectral azure soul-flames.', weaknesses: ['Vow of Valor', 'Fireball'], resists: ['Cold', 'Venom'], counterPrayer: "Titan's Bulwark", mechanics: 'Breathes ghostly frost-necro flames and slams with bone-plated claws.', drops: ['Wyrmbone Plate (92%)', 'Elder Dragon Relic (65%)', 'Astral Essence (52%)', 'Sovereign Necro Gear'] },
    dragon_elder:   { family: 'Dragon', biome: 'All High Realms & Raid Gates (Apex Dragon Boss)', lore: 'Four-horned primordial Elder Dragons towering over castles with cosmic-ember wings.', weaknesses: ["Titan's Bulwark", 'Frost Nova', 'Dragonbane Tree'], resists: ['Fire', 'Stuns'], counterPrayer: "Titan's Bulwark", mechanics: 'Multi-phase elemental dragon breath + seismic AoE slams + high Soul Capture prize!', drops: ['Elder Dragon Relic (100%)', 'Astral Essence (100%)', 'Wyrmbone Plate (100%)', 'Starspire Seeds & Cosmic Gear'] }
  };

  /* Structured Searchable, Filterable & Sortable Wiki Codex */
  var WIKI_ENTRIES = [
    { id: 'w_equip_cmp', cat: 'Equipment & Bag', tier: 'Early', level: 1, title: 'Equipment Tab, Stat Comparison & Buffs', tags: ['equip', 'compare', 'buffs', 'select multiple', 'salvage'], body: 'Open the dedicated Equip tab to view all 8 equipped slots, your full active Buff breakdown, and tap Compare on any item to inspect exact green/red stat deltas side-by-side against what you are wearing. Toggle Select Multiple to batch-sell or salvage unused gear into Upgrade Materials.' },
    { id: 'w_bag_desc', cat: 'Equipment & Bag', tier: 'Early', level: 1, title: 'Bag Inventory, Item Descriptions & Multi-Select', tags: ['bag', 'description', 'select multiple', 'souls', 'sell'], body: 'Bag holds all non-equipment items: Potions, Cooked & Raw Fish, Tree Logs, Ores, Seeds, Herbs, Upgrade Materials, and Buryable Souls & Dragon Bones. Tap Description on any item to read full details, sources, and values, or use Select Multiple to bulk-sell, cook, or bury souls at once.' },
    { id: 'w_town_forge', cat: 'Upgrading & Forge', tier: 'Early', level: 1, title: 'Town-Only Blacksmith Forges & Tempering (+1 to +10)', tags: ['forge', 'town', 'city', 'temper', 'upgrade', 'smithing'], body: 'Forging and Tempering can only be performed inside Towns and Castle Cities! Walk up to the Village Blacksmith in Emerald Haven or any Castle Citadel Armorer / Arms Stall to craft tools & weapons or temper gear from +0 to +10 (+12% all stats per +1).' },
    { id: 'w_mat_tiers', cat: 'Materials & Drops', tier: 'Mid', level: 10, title: 'Upgrade Material Tiers (+1 through +10)', tags: ['materials', 'fang', 'shard', 'core', 'wyrmbone', 'essence'], body: '+1 to +3 require Monster Fangs (Wolves, Boars, Goblins); +4 to +6 require Tempered Shards (Orcs, Skeletons, Golems, or carving 3 Logs); +7 to +8 require Runic Cores (Treants, Storm Dragons, Minotaurs); +9 requires Wyrmbone Plates (Dragons & Abyssal Knights); +10 requires Astral Essence (Elder Dragons & Bosses).' },
    { id: 'w_tools_tier', cat: 'Upgrading & Forge', tier: 'Early', level: 4, title: 'High-Tier Axes & Pickaxes Requirement', tags: ['axe', 'pickaxe', 'woodcutting', 'mining', 'tools'], body: 'Higher-level trees (Ironwood, Ashen Cedar, Astralwood) and rich ore veins (Iron, Mithril, Astral) require a matching Axe or Pickaxe Tool Tier in your inventory. Craft upgrades at Town Forges, earn them from Quests, or buy them at Citadel Arms Stalls.' },
    { id: 'w_prayers_combat', cat: 'Prayers & Arise', tier: 'Early', level: 0, title: 'In-Combat Quick Prayers & Starting at Level 0', tags: ['prayer', 'bury', 'souls', 'combat', 'shrine', 'level 0'], body: 'Prayer starts at Level 0! Slay monsters and dragons to collect Restless Souls and Dragon Bones, then press BURY on the HUD (or Bury in Bag) to earn Prayer XP and unlock Protection Prayers (Lv 1 Aegis of Steel, Lv 3 Vow of Valor, Lv 5 Veil of Wards, Lv 8 Soul Harvest, Lv 12 Titan Bulwark). Toggle them with 1 tap right on the bottom combat bar — no modal needed!' },
    { id: 'w_prayer_xp', cat: 'Prayers & Arise', tier: 'Early', level: 1, title: 'Training Prayer: Soul Burial & Quests', tags: ['prayer xp', 'bury', 'dragon bones', 'quests', 'devotion'], body: 'Burying Restless Beast Souls (+32 XP), Feral Spirits (+64 XP), Abyssal Cores (+118 XP), Draconic Soul & Bones (+210 XP), and Elder Dragon Relics (+420 XP) rapidly levels Prayer and restores Spirit. Completing story Quests also grants large Prayer XP rewards, and City Shrines restore full Spirit for free.' },
    { id: 'w_arise_summons', cat: 'Prayers & Arise', tier: 'Mid', level: 5, title: 'Arise Skill Tree, Beast Soul Capture & 3 Summons', tags: ['arise', 'summons', 'soul capture', 'roster', '3 summons'], body: 'Every slain beast or dragon rolls a percent chance to grant you permanent ownership of its Beast Soul in Skills -> Arise Summons. Unlock Soul Binder (1 Summon) -> Twin Vessel (2 Summons) -> Soul Resonance -> Sovereign Pact (3 Simultaneous Summons) in the Arise Constellation of the Skill Tree.' },
    { id: 'w_skill_web', cat: 'Prayers & Arise', tier: 'Early', level: 1, title: '1,201-Node Connected Skill Tree Constellation', tags: ['talents', 'skill tree', 'lifesteal', 'loot luck', 'dragonbane', '1201'], body: 'Open Talents to explore 1,201 unique connected nodes radiating across 8 Constellations: Blade & Vanguard, Blood & Vitality (Lifesteal), Arcane & Elements, Arise & Soulcraft, Devotion & Prayers, Fortune & Mobility (Loot Luck), Wilds & Harvest, and Artisan & Dragonbane. Drag to pan, zoom in/out, or search any stat.' },
    { id: 'w_dragons_guide', cat: 'Monsters & Dragons', tier: 'Mid', level: 8, title: 'Dragons of the 10 Realms (9 True Variants)', tags: ['dragons', 'emerald', 'crimson', 'frost', 'storm', 'venom', 'solar', 'shadow', 'undead', 'elder'], body: 'Nine distinct quadruped winged Dragon species roam the realms: Emerald Meadow Drakes, Crimson Ember Dragons, Glacial Frost Dragons, Stormscale Sky Dragons, Venomfang Bog Dragons, Golden Solar Dragons, Obsidian Shadow Dragons, Bonecrest Undead Wyrms, and towering Abyssal Elder Dragons. Every dragon drops Wyrmbone Plates and Draconic Souls!' },
    { id: 'w_dragon_tactics', cat: 'Monsters & Dragons', tier: 'Boss', level: 18, title: 'Fighting Dragons: Breath Counters & Weaknesses', tags: ['dragons', 'breath', 'veil of wards', 'titans bulwark', 'weakness'], body: 'Activate Veil of Wards on the combat prayer bar to cut Dragon elemental breath damage by 50%, and Titan Bulwark against Elder Dragon AoE slams (-55%). Use Frost Nova vs Crimson/Solar Dragons, Fireball vs Frost/Emerald/Undead Dragons, and invest in the Dragonbane Constellation.' },
    { id: 'w_biomes_early', cat: 'Monsters & Dragons', tier: 'Early', level: 1, title: 'Early Realms: Emerald Meadows & Whispering Pines', tags: ['meadows', 'pines', 'goblin', 'wolf', 'treant', 'emerald dragon'], body: 'Patrolled by Goblins, Dire Wolves, Razorback Boars, Dread Spiders, Barkheart Treants, Shadow Werewolves, and young Emerald Meadow Drakes. Ideal for gathering Oak/Birch logs, Copper/Iron ore, and Starter Seeds.' },
    { id: 'w_biomes_late', cat: 'Monsters & Dragons', tier: 'Late', level: 22, title: 'High Realms: Caldera, Stormspire, Voidrift & Sanctum', tags: ['caldera', 'stormspire', 'voidrift', 'sanctum', 'chimera', 'elder dragon'], body: 'Home to Crimson, Stormscale, Shadow, Bonecrest, and Elder Dragons alongside Abyssal Knights, Minotaurs, and Dread Chimeras. Yields Mithril/Astral veins, Wyrmbone Plates, Astral Essence, and Cosmic loot.' },
    { id: 'w_fishing', cat: 'Fishing & Cooking', tier: 'Early', level: 1, title: 'Fishing (126 Species · 5 Methods) & Cooking', tags: ['fishing', 'cooking', 'fish', 'net', 'fly', 'cage', 'harpoon', 'astral'], body: 'Select from 5 Fishing Methods in Skills -> Fish & Cook (Net Lv1, Fly Rod Lv10, Cage Trap Lv20, Harpoon Lv35, Astral Line Lv55) to catch 126 unique fish species along sparkling shorelines. Cook raw fish at City Hearths or Wild Campfires to heal up to 200+ HP via the EAT button.' },
    { id: 'w_farming', cat: 'Farming & Logs', tier: 'Early', level: 1, title: 'Farming Herb Plots & Herblore Brewing', tags: ['farming', 'herbs', 'seeds', 'potions', 'herblore'], body: 'Monsters, Dragons, Quests, and Herbalist Stalls provide 8 Seed varieties. Plant them in Town/Castle Soil Plots (8 patches, 4 visual growth stages), harvest fresh Herbs, and brew Healing Vials, Prayer Incense, Bastion Flasks, Berserk Vials, and Fortune Elixirs.' },
    { id: 'w_logs', cat: 'Farming & Logs', tier: 'Early', level: 1, title: 'Tree Logs: 4 Essential Uses', tags: ['logs', 'wood', 'campfire', 'firemaking', 'haft', 'sell'], body: 'Five wood tiers (Oak, Silver Birch, Ironwood, Ashen Cedar, Astralwood) can be used to: (1) Kindle Wild Campfires anywhere for Firemaking & Cooking, (2) Carve Tempered Shards, (3) Forge tools & armor at Town Forges, or (4) Sell at Timber Buyers & Market Stalls.' },
    { id: 'w_castles', cat: 'Towns & World', tier: 'Mid', level: 1, title: 'Walled Castle Cities, NPCs & Market Stalls', tags: ['castle', 'cities', 'npc', 'stalls', 'waystone', 'fast travel'], body: 'Realms host fortified Walled Castle Cities featuring open south gatehouses, Blacksmith Armorer Forges, Prayer Shrines, Cooking Hearths, Herb Soil Plots, 4 interactive Market Stalls, and wandering NPCs with advice, quests, and rotating random wares.' }
  ];

  /* Backwards-compatible grouped sections derived from WIKI_ENTRIES */
  var WIKI_SECTIONS = (function () {
    var groups = {};
    var order = [];
    WIKI_ENTRIES.forEach(function (e) {
      if (!groups[e.cat]) {
        groups[e.cat] = { id: 'wiki_' + e.cat.toLowerCase().replace(/[^a-z0-9]+/g, '_'), tab: e.cat, title: e.cat, items: [] };
        order.push(groups[e.cat]);
      }
      groups[e.cat].items.push({ h: e.title, b: e.body });
    });
    return order;
  })();

  function getRankInfo(id) {
    for (var i = 0; i < HUNTER_RANKS.length; i++) {
      if (HUNTER_RANKS[i].id === id) return HUNTER_RANKS[i];
    }
    return HUNTER_RANKS[0];
  }

  function skillXpToNext(lv) {
    if (lv <= 0) return 30; // Level 0 -> 1 requires 30 Prayer XP (1 buried soul or early quest!)
    return Math.round(45 * Math.pow(lv, 1.35) + 25);
  }

  function grantSkillXp(skillsObj, key, amount) {
    if (!skillsObj) return false;
    var s = skillsObj[key];
    if (!s) {
      s = { level: key === 'prayer' ? 0 : 1, xp: 0 };
      skillsObj[key] = s;
    }
    s.xp += amount;
    var leveled = false;
    while (s.xp >= skillXpToNext(s.level)) {
      s.xp -= skillXpToNext(s.level);
      s.level += 1;
      leveled = true;
    }
    return leveled;
  }

  function createTelegraphGround(kind, x, y, z, size, yaw, duration) {
    var mat = new THREE.MeshBasicMaterial({
      color: 0xff2a2a,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var geo;
    if (kind === 'lane') {
      geo = new THREE.PlaneGeometry(2.6, size || 9.0);
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, 0, (size || 9.0) * 0.45);
    } else {
      geo = new THREE.RingGeometry(0.4, size || 3.8, 28);
      geo.rotateX(-Math.PI / 2);
    }
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, (y || 0) + 0.08, z);
    mesh.rotation.y = yaw || 0;
    return { mesh: mesh, mat: mat, life: duration || 1.0, onFire: null };
  }

  /* ==================== 30 NAMED WORLD BOSSES (3 UNIQUE BOSSES PER REALM) ==================== */
  var NAMED_WORLD_BOSSES = [
    // Realm 0: Emerald Meadows (Lv 8 - 18)
    { id: 'nb_0_1', realm: 0, name: 'Vaelkor, Briar Sovereign',     title: 'Lord of the Thorngrove',   archetype: 'treant',         level: 9,   x: 129,  z: -91,  hpMult: 3.8, atkMult: 1.85, scale: 1.65, color: '#2d6a3e', fightStyle: 'slam',   breathHex: '#4ade80' },
    { id: 'nb_0_2', realm: 0, name: 'Gromak Iron-Tusk',             title: 'Warlord of the Wild Boars', archetype: 'boar',           level: 13,  x: -112, z: -165, hpMult: 4.1, atkMult: 1.95, scale: 1.68, color: '#7c3f26', fightStyle: 'charge', breathHex: '#f59e0b' },
    { id: 'nb_0_3', realm: 0, name: 'Aurex the Verdant Wyrm',       title: 'Crowned Meadow Dragon',    archetype: 'dragon_emerald', level: 18,  x: 245,  z: 110,  hpMult: 4.6, atkMult: 2.05, scale: 1.82, color: '#16a34a', fightStyle: 'dragon', breathHex: '#34d399' },
    // Realm 1: Whispering Pines (Lv 22 - 34)
    { id: 'nb_1_1', realm: 1, name: 'Grimfang the Pale Alpha',      title: 'Stalker of Silverpine',    archetype: 'werewolf',       level: 23,  x: -148, z: -141, hpMult: 4.2, atkMult: 1.95, scale: 1.68, color: '#475569', fightStyle: 'skirmish', breathHex: '#94a3b8' },
    { id: 'nb_1_2', realm: 1, name: 'Sylvaris the Rot-Weaver',      title: 'Broodmother of Pines',     archetype: 'spider',         level: 28,  x: 178,  z: 178,  hpMult: 4.4, atkMult: 2.00, scale: 1.72, color: '#3f2e4d', fightStyle: 'venom',  breathHex: '#84cc16' },
    { id: 'nb_1_3', realm: 1, name: 'Malakor Venomwing',            title: 'Blighted Canopy Wyrm',     archetype: 'dragon_venom',   level: 34,  x: -215, z: -260, hpMult: 4.9, atkMult: 2.12, scale: 1.86, color: '#365314', fightStyle: 'dragon', breathHex: '#84cc16' },
    // Realm 2: Sunscorch Dunes (Lv 40 - 54)
    { id: 'nb_2_1', realm: 2, name: 'Kharzul the Sand-Reaver',      title: 'Scourge of the Red Dunes', archetype: 'orc',            level: 41,  x: 144,  z: 136,  hpMult: 4.4, atkMult: 2.02, scale: 1.74, color: '#9a3412', fightStyle: 'slam',   breathHex: '#fb923c' },
    { id: 'nb_2_2', realm: 2, name: 'Veyra the Sun-Cursed',         title: 'Sovereign Bone Duelist',   archetype: 'skeleton',       level: 47,  x: -127, z: -165, hpMult: 4.6, atkMult: 2.08, scale: 1.68, color: '#d6c7a1', fightStyle: 'duelist',breathHex: '#facc15' },
    { id: 'nb_2_3', realm: 2, name: 'Solarius, Apex Sunwyrm',       title: 'Tyrant of the Zenith',     archetype: 'dragon_solar',   level: 54,  x: 265,  z: -80,  hpMult: 5.1, atkMult: 2.18, scale: 1.92, color: '#d97706', fightStyle: 'dragon', breathHex: '#fde047' },
    // Realm 3: Frostfang Peaks (Lv 60 - 76)
    { id: 'nb_3_1', realm: 3, name: 'Boreas the Glacier Titan',     title: 'Awakened Runic Colossus',  archetype: 'golem',          level: 62,  x: -72,  z: -130, hpMult: 4.8, atkMult: 2.05, scale: 1.85, color: '#64748b', fightStyle: 'slam',   breathHex: '#38bdf8' },
    { id: 'nb_3_2', realm: 3, name: 'Kraghor Frost-Horn',           title: 'Chieftain of the Peaks',   archetype: 'minotaur',       level: 69,  x: 159,  z: 130,  hpMult: 4.9, atkMult: 2.15, scale: 1.82, color: '#475569', fightStyle: 'charge', breathHex: '#7dd3fc' },
    { id: 'nb_3_3', realm: 3, name: 'Cryovex the Rime Monarch',     title: 'Ancient Glacial Dragon',   archetype: 'dragon_frost',   level: 76,  x: -207, z: -245, hpMult: 5.3, atkMult: 2.22, scale: 1.94, color: '#0284c7', fightStyle: 'dragon', breathHex: '#38bdf8' },
    // Realm 4: Ashen Caldera (Lv 82 - 98)
    { id: 'nb_4_1', realm: 4, name: 'Ignivar Cinder-Breaker',       title: 'Forgeborn War-Chief',      archetype: 'minotaur',       level: 83,  x: 150,  z: 112,  hpMult: 5.0, atkMult: 2.14, scale: 1.84, color: '#7f1d1d', fightStyle: 'charge', breathHex: '#ff4500' },
    { id: 'nb_4_2', realm: 4, name: 'Pyraxia the Molten Maw',       title: 'Caldera Flame Wyrm',       archetype: 'dragon_crimson', level: 90,  x: -128, z: -215, hpMult: 5.4, atkMult: 2.25, scale: 1.94, color: '#b91c1c', fightStyle: 'dragon', breathHex: '#ff4500' },
    { id: 'nb_4_3', realm: 4, name: 'Chimera Prime, Ashen Bane',    title: 'Three-Headed Caldera God', archetype: 'chimera',        level: 98,  x: 245,  z: -91,  hpMult: 5.8, atkMult: 2.35, scale: 2.02, color: '#7c2d12', fightStyle: 'dragon', breathHex: '#ff2a00' },
    // Realm 5: Sunken Marsh (Lv 104 - 122)
    { id: 'nb_5_1', realm: 5, name: 'Bogrot the Elder Root',        title: 'Heart of the Drowned Fen', archetype: 'treant',         level: 105, x: -90,  z: -142, hpMult: 5.1, atkMult: 2.15, scale: 1.82, color: '#274d35', fightStyle: 'slam',   breathHex: '#4ade80' },
    { id: 'nb_5_2', realm: 5, name: 'Marrow-King Ozzrak',           title: 'Risen Bonecrest Dragon',   archetype: 'dragon_undead',  level: 113, x: 68,   z: 95,   hpMult: 5.5, atkMult: 2.28, scale: 1.96, color: '#a8a29e', fightStyle: 'dragon', breathHex: '#38bdf8' },
    { id: 'nb_5_3', realm: 5, name: 'Vexmira, Plague Sovereign',    title: 'Empress of the Mire',      archetype: 'dragon_venom',   level: 122, x: -292, z: -307, hpMult: 5.8, atkMult: 2.35, scale: 1.98, color: '#3f6212', fightStyle: 'dragon', breathHex: '#84cc16' },
    // Realm 6: Crystal Caverns (Lv 126 - 144)
    { id: 'nb_6_1', realm: 6, name: 'Amethystus the Faceted',       title: 'Living Prism Sentinel',    archetype: 'gargoyle',       level: 128, x: 145,  z: 180,  hpMult: 5.2, atkMult: 2.22, scale: 1.80, color: '#7e22ce', fightStyle: 'venom',  breathHex: '#c084fc' },
    { id: 'nb_6_2', realm: 6, name: 'Quartz-Lord Thalor',           title: 'Crystal Core Juggernaut',  archetype: 'golem',          level: 136, x: -144, z: -131, hpMult: 5.6, atkMult: 2.28, scale: 1.90, color: '#6366f1', fightStyle: 'slam',   breathHex: '#60a5fa' },
    { id: 'nb_6_3', realm: 6, name: 'Zephryx, Cavern Tempest',      title: 'Crystalline Storm Wyrm',   archetype: 'dragon_storm',   level: 144, x: 274,  z: -52,  hpMult: 6.0, atkMult: 2.40, scale: 1.98, color: '#2563eb', fightStyle: 'dragon', breathHex: '#60a5fa' },
    // Realm 7: Stormspire Ridge (Lv 148 - 166)
    { id: 'nb_7_1', realm: 7, name: 'Valkorion, Thunder-Knight',    title: 'Champion of the Squall',   archetype: 'abyssal',        level: 150, x: -97,  z: -155, hpMult: 5.4, atkMult: 2.28, scale: 1.78, color: '#1d4ed8', fightStyle: 'duelist',breathHex: '#38bdf8' },
    { id: 'nb_7_2', realm: 7, name: 'Tempestus Sky-Render',         title: 'Sovereign of Lightning',   archetype: 'dragon_storm',   level: 158, x: 169,  z: 121,  hpMult: 5.8, atkMult: 2.38, scale: 1.98, color: '#1e40af', fightStyle: 'dragon', breathHex: '#38bdf8' },
    { id: 'nb_7_3', realm: 7, name: 'Drakthar, Elder of Storms',    title: 'Ancient Ridge Wyrm',       archetype: 'dragon_elder',   level: 166, x: -207, z: -245, hpMult: 6.2, atkMult: 2.45, scale: 2.04, color: '#4c1d95', fightStyle: 'dragon', breathHex: '#c084fc' },
    // Realm 8: Voidrift Wastes (Lv 170 - 186)
    { id: 'nb_8_1', realm: 8, name: 'Malgrim, Abyssal Executioner', title: 'Rift-Walker Vanguard',     archetype: 'abyssal',        level: 172, x: 165,  z: 105,  hpMult: 5.7, atkMult: 2.35, scale: 1.82, color: '#581c87', fightStyle: 'duelist',breathHex: '#e879f9' },
    { id: 'nb_8_2', realm: 8, name: 'Umbrathor, Eclipse Dragon',    title: 'Devourer of Light',        archetype: 'dragon_shadow',  level: 179, x: -151, z: -150, hpMult: 6.1, atkMult: 2.45, scale: 2.00, color: '#3b0764', fightStyle: 'dragon', breathHex: '#a855f7' },
    { id: 'nb_8_3', realm: 8, name: 'Kaelgor, Sovereign of Ruin',   title: 'Voidrift Chimera',         archetype: 'chimera',        level: 186, x: 343,  z: -95,  hpMult: 6.5, atkMult: 2.52, scale: 2.08, color: '#701a75', fightStyle: 'dragon', breathHex: '#ff2bd6' },
    // Realm 9: Astral Sanctum (Lv 190 - 200)
    { id: 'nb_9_1', realm: 9, name: 'Aetherion, Star-Sovereign',    title: 'Celestial Solar Dragon',   archetype: 'dragon_solar',   level: 192, x: -103, z: -155, hpMult: 6.2, atkMult: 2.48, scale: 2.02, color: '#ca8a04', fightStyle: 'dragon', breathHex: '#fde047' },
    { id: 'nb_9_2', realm: 9, name: 'Vexis, Eternal Void-Wyrm',     title: 'Keeper of the Final Gate', archetype: 'dragon_elder',   level: 196, x: 147,  z: 131,  hpMult: 6.6, atkMult: 2.58, scale: 2.08, color: '#831843', fightStyle: 'dragon', breathHex: '#ff2bd6' },
    { id: 'nb_9_3', realm: 9, name: 'Nyxaria, Apex Chimera',        title: 'Supreme Boss of Realms',   archetype: 'chimera',        level: 200, x: -235, z: -245, hpMult: 7.2, atkMult: 2.70, scale: 2.15, color: '#581c87', fightStyle: 'dragon', breathHex: '#ff2bd6' }
  ];

  /* ==================== DAILY HUNTER TRIALS (RANDOMIZED EACH CALENDAR DAY) ==================== */
  var DAILY_MODIFIERS = [
    { id: 'blood_moon',  icon: '🩸', name: 'Crimson Surge',       desc: 'Named World Bosses & Night creatures grant +25% bonus trial rewards today.' },
    { id: 'iron_hunt',   icon: '⚔️', name: 'Vanguard Reckoning',  desc: 'Combat trials demand fierce discipline — complete all 4 for the Grand Trial Chest.' },
    { id: 'dragon_hunt', icon: '🐉', name: 'Wyrmslayer Mandate',  desc: 'Dragons stir across every realm. Hunt Named Bosses and claim Sovereign TP.' },
    { id: 'night_watch', icon: '🌙', name: 'Nocturnal Vigil',     desc: 'Nightfall empowers monsters with higher toughness and richer loot drops.' },
    { id: 'artisan_day', icon: '⚒️', name: 'Guildmaster Quota',   desc: 'Gather, fish, cook, and temper gear alongside monster hunting for massive XP.' }
  ];

  var DAILY_CHALLENGE_TEMPLATES = [
    { key: 'kill',      icon: '⚔️', title: 'Realm Purge',         descFn: function (g) { return 'Slay ' + g + ' monsters across any realm'; }, baseGoal: 12, scaleGoal: 0.08, xpMult: 1.0, goldMult: 1.0, tp: 1 },
    { key: 'nightKill', icon: '🌙', title: 'Nightfall Hunter',    descFn: function (g) { return 'Slay ' + g + ' night-empowered monsters after dark'; }, baseGoal: 5, scaleGoal: 0.04, xpMult: 1.35, goldMult: 1.3, tp: 2 },
    { key: 'namedBoss', icon: '👑', title: 'Named Boss Bounty',   descFn: function (g) { return 'Defeat ' + g + ' Named World Boss' + (g > 1 ? 'es' : '') + ' marked on the Map'; }, baseGoal: 1, scaleGoal: 0.01, xpMult: 1.8, goldMult: 1.75, tp: 2 },
    { key: 'dragon',    icon: '🐉', title: 'Draconic Cull',       descFn: function (g) { return 'Slay ' + g + ' Dragons or Wyverns'; }, baseGoal: 2, scaleGoal: 0.02, xpMult: 1.45, goldMult: 1.4, tp: 2 },
    { key: 'mine',      icon: '⛏️', title: 'Deep Vein Quota',     descFn: function (g) { return 'Mine ' + g + ' ore veins with a Pickaxe'; }, baseGoal: 6, scaleGoal: 0.03, xpMult: 0.85, goldMult: 0.9, tp: 1 },
    { key: 'chop',      icon: '🪓', title: 'Timberline Mandate',  descFn: function (g) { return 'Chop ' + g + ' trees with a Hatchet or Axe'; }, baseGoal: 6, scaleGoal: 0.03, xpMult: 0.85, goldMult: 0.9, tp: 1 },
    { key: 'fish',      icon: '🎣', title: 'Shoreline Angler',    descFn: function (g) { return 'Catch ' + g + ' fish from rivers or ponds'; }, baseGoal: 5, scaleGoal: 0.03, xpMult: 0.9, goldMult: 0.95, tp: 1 },
    { key: 'cook',      icon: '🔥', title: 'Hearth Provisions',   descFn: function (g) { return 'Cook ' + g + ' fish over a Hearth or Campfire'; }, baseGoal: 4, scaleGoal: 0.02, xpMult: 0.85, goldMult: 0.9, tp: 1 },
    { key: 'bury',      icon: '🙏', title: 'Rites of the Fallen', descFn: function (g) { return 'Bury ' + g + ' Soul Remains for Prayer XP'; }, baseGoal: 4, scaleGoal: 0.03, xpMult: 1.0, goldMult: 1.0, tp: 1 },
    { key: 'forge',     icon: '🔨', title: 'Master Tempering',    descFn: function (g) { return 'Forge or Temper ' + g + ' piece' + (g > 1 ? 's' : '') + ' of gear in Town'; }, baseGoal: 1, scaleGoal: 0.01, xpMult: 1.1, goldMult: 1.1, tp: 1 },
    { key: 'harvest',   icon: '🌿', title: 'Apothecary Yield',    descFn: function (g) { return 'Harvest ' + g + ' matured herb crop' + (g > 1 ? 's' : ''); }, baseGoal: 2, scaleGoal: 0.015, xpMult: 0.95, goldMult: 0.95, tp: 1 },
    { key: 'gate',      icon: '🌀', title: 'Dungeon Gate Clear',  descFn: function (g) { return 'Breach & clear ' + g + ' Raid Gate' + (g > 1 ? 's' : ''); }, baseGoal: 1, scaleGoal: 0.005, xpMult: 1.65, goldMult: 1.6, tp: 2 }
  ];

  function hashDateSeed(dateKey) {
    var s = String(dateKey || '2026-01-01');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1337;
  }

  function generateDailyChallenges(dateKey, heroLevel) {
    var lv = Math.max(1, Math.min(200, heroLevel || 1));
    var seed = hashDateSeed(dateKey);
    function nextRand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    var mod = DAILY_MODIFIERS[Math.floor(nextRand() * DAILY_MODIFIERS.length)];
    // Always guarantee at least 1 combat/boss trial + 1 night/dragon trial + 2 random varied trials (4 total per day)
    var combatPool = DAILY_CHALLENGE_TEMPLATES.slice(0, 4);
    var otherPool = DAILY_CHALLENGE_TEMPLATES.slice(4);
    function shuffle(arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(nextRand() * (i + 1));
        var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    }
    var picked = shuffle(combatPool).slice(0, 2).concat(shuffle(otherPool).slice(0, 2));
    var baseXp = Math.round(180 + Math.pow(lv, 1.48) * 34);
    var baseGold = Math.round(140 + lv * 22);

    var tasks = picked.map(function (tpl, idx) {
      var goal = Math.max(1, Math.round(tpl.baseGoal + lv * tpl.scaleGoal));
      if (tpl.key === 'namedBoss') goal = Math.min(3, goal);
      if (tpl.key === 'gate') goal = Math.min(2, goal);
      if (tpl.key === 'forge') goal = Math.min(3, goal);
      return {
        id: 'dt_' + dateKey + '_' + idx + '_' + tpl.key,
        key: tpl.key,
        icon: tpl.icon,
        title: tpl.title,
        desc: tpl.descFn(goal),
        goal: goal,
        prog: 0,
        claimed: false,
        rewards: {
          xp: Math.round(baseXp * tpl.xpMult),
          gold: Math.round(baseGold * tpl.goldMult),
          prayerXp: Math.round(45 + lv * 2.5),
          tp: tpl.tp
        }
      };
    });

    return {
      dateKey: dateKey,
      modifier: mod,
      tasks: tasks,
      grandClaimed: false,
      grandRewards: {
        xp: Math.round(baseXp * 2.4),
        gold: Math.round(baseGold * 2.6),
        prayerXp: Math.round(120 + lv * 4),
        tp: 3
      }
    };
  }

  /* ==================== 5-TIER CLUE SCROLLS & TREASURE TRAILS ==================== */
  var CLUE_TIERS = [
    { id: 'clue_easy',   tier: 1, name: 'Easy Clue Scroll',   short: 'Easy',   icon: '📜', color: '#4ade80', steps: 2, minRarity: 'rare',      highRarity: 'epic',      cosmicChance: 0.02, gearCount: 1, tp: 1, goldMult: 1.4, xpMult: 1.2, orbChance: 0.08, desc: 'A weathered parchment with 2 quick clues. Rewards Rare–Epic gear, gold, and materials.' },
    { id: 'clue_medium', tier: 2, name: 'Medium Clue Scroll', short: 'Medium', icon: '🗺️', color: '#38bdf8', steps: 3, minRarity: 'rare',      highRarity: 'legendary', cosmicChance: 0.06, gearCount: 2, tp: 1, goldMult: 2.2, xpMult: 1.8, orbChance: 0.18, desc: 'A wax-sealed trail map with 3 clues. Strong chance at Epic & Legendary weapons or armor.' },
    { id: 'clue_hard',   tier: 3, name: 'Hard Clue Scroll',   short: 'Hard',   icon: '🧭', color: '#c084fc', steps: 4, minRarity: 'epic',      highRarity: 'mythic',    cosmicChance: 0.14, gearCount: 2, tp: 2, goldMult: 3.4, xpMult: 2.6, orbChance: 0.35, desc: 'A ciphered ledger with 4 demanding tasks. High chance at Legendary & Mythic gear!' },
    { id: 'clue_elite',  tier: 4, name: 'Elite Clue Scroll',  short: 'Elite',  icon: '⚜️', color: '#fbbf24', steps: 5, minRarity: 'legendary', highRarity: 'mythic',    cosmicChance: 0.30, gearCount: 2, tp: 2, goldMult: 5.0, xpMult: 3.8, orbChance: 0.65, desc: 'A gilded royal mandate with 5 perilous clues. Strong odds at Mythic & Cosmic relics!' },
    { id: 'clue_master', tier: 5, name: 'Master Clue Scroll', short: 'Master', icon: '👑', color: '#ff2bd6', steps: 6, minRarity: 'mythic',    highRarity: 'cosmic',    cosmicChance: 0.55, gearCount: 3, tp: 3, goldMult: 7.5, xpMult: 5.5, orbChance: 1.00, desc: 'An astral sovereign cipher with 6 grand trials. Guarantees Mythic/Cosmic high-end loot + Talent Orb!' }
  ];

  function getClueTierDef(tierId) {
    for (var i = 0; i < CLUE_TIERS.length; i++) {
      if (CLUE_TIERS[i].id === tierId) return CLUE_TIERS[i];
    }
    return CLUE_TIERS[0];
  }

  function rollClueScrollTier(heroLevel, realmIdx, fromMimic) {
    var lv = Math.max(1, heroLevel || 1);
    var r = Math.max(0, realmIdx || 0);
    var score = Math.random() * 100 + Math.min(28, r * 3.2) + Math.min(18, lv * 0.12) + (fromMimic ? 12 : 0);
    if (score >= 106) return 'clue_master';
    if (score >= 86)  return 'clue_elite';
    if (score >= 62)  return 'clue_hard';
    if (score >= 34)  return 'clue_medium';
    return 'clue_easy';
  }

  function pickDryDigPoint(realmIdx) {
    var WE = global.WorldEngine;
    var wl = (WE && WE.getWaterLevel) ? WE.getWaterLevel(realmIdx) : -0.35;
    var pois = (WE && WE.getPoiSpecs) ? WE.getPoiSpecs(realmIdx) : [];
    for (var tries = 0; tries < 40; tries++) {
      var ang = Math.random() * Math.PI * 2;
      var dist = 95 + Math.random() * 520;
      var cx = Math.round(Math.cos(ang) * dist);
      var cz = Math.round(Math.sin(ang) * dist);
      var tooClose = false;
      for (var p = 0; p < pois.length; p++) {
        if (Math.hypot(cx - pois[p].x, cz - pois[p].z) < (pois[p].r || 24) + 24) { tooClose = true; break; }
      }
      if (tooClose) continue;
      var gh = (WE && WE.getGroundHeight) ? WE.getGroundHeight(cx, cz, realmIdx) : 1.0;
      if (gh >= wl + 0.65) return { x: cx, z: cz };
    }
    return { x: 145, z: -110 };
  }

  function generateClueTrail(tierId, heroLevel, currentRealm) {
    var def = getClueTierDef(tierId);
    var lv = Math.max(1, Math.min(200, heroLevel || 1));
    var rIdx = Math.max(0, Math.min(9, currentRealm || 0));
    var t = def.tier;

    var pool = [
      { key: 'kill',      icon: '⚔️', make: function () { var g = 4 + t * 3; return { key: 'kill', icon: '⚔️', goal: g, desc: 'Slay ' + g + ' monsters in any realm' }; } },
      { key: 'mine',      icon: '⛏️', make: function () { var g = 2 + t * 2; return { key: 'mine', icon: '⛏️', goal: g, desc: 'Mine ' + g + ' ore veins' }; } },
      { key: 'chop',      icon: '🪓', make: function () { var g = 2 + t * 2; return { key: 'chop', icon: '🪓', goal: g, desc: 'Chop ' + g + ' trees for logs' }; } },
      { key: 'fish',      icon: '🎣', make: function () { var g = 2 + t;     return { key: 'fish', icon: '🎣', goal: g, desc: 'Reel in ' + g + ' fish via the Catch Bar' }; } },
      { key: 'cook',      icon: '🔥', make: function () { var g = 2 + t;     return { key: 'cook', icon: '🔥', goal: g, desc: 'Cook ' + g + ' fish at a Hearth or Campfire' }; } },
      { key: 'bury',      icon: '🙏', make: function () { var g = 2 + t;     return { key: 'bury', icon: '🙏', goal: g, desc: 'Bury ' + g + ' Soul Remains' }; } }
    ];
    if (t >= 2) {
      pool.push({ key: 'dragon',    icon: '🐉', make: function () { var g = Math.min(4, t - 1); return { key: 'dragon', icon: '🐉', goal: g, desc: 'Slay ' + g + ' Dragon' + (g > 1 ? 's' : '') + ' or Wyvern' + (g > 1 ? 's' : '') }; } });
      pool.push({ key: 'nightKill', icon: '🌙', make: function () { var g = 2 + t; return { key: 'nightKill', icon: '🌙', goal: g, desc: 'Slay ' + g + ' night-empowered monsters after dark' }; } });
    }
    if (t >= 3) {
      pool.push({ key: 'namedBoss', icon: '👑', make: function () { var g = t >= 5 ? 2 : 1; return { key: 'namedBoss', icon: '👑', goal: g, desc: 'Defeat ' + g + ' Named World Boss' + (g > 1 ? 'es' : '') }; } });
      pool.push({ key: 'forge',     icon: '🔨', make: function () { return { key: 'forge', icon: '🔨', goal: 1, desc: 'Craft or Temper 1 item at a Town Forge' }; } });
    }

    var steps = [];
    var usedKeys = {};
    for (var s = 0; s < def.steps; s++) {
      // Final step (and step 1 on Hard+) is always a classic X-Marks-The-Spot Map Dig!
      if (s === def.steps - 1 || (t >= 3 && s === 1)) {
        var pt = pickDryDigPoint(rIdx);
        steps.push({
          key: 'dig',
          icon: '🗺️',
          goal: 1,
          prog: 0,
          realm: rIdx,
          x: pt.x,
          z: pt.z,
          desc: 'Travel to X (' + pt.x + ', ' + pt.z + ') marked on the World Map and tap DIG CLUE (E)'
        });
      } else {
        var avail = pool.filter(function (p) { return !usedKeys[p.key]; });
        if (!avail.length) avail = pool;
        var chosen = avail[Math.floor(Math.random() * avail.length)];
        usedKeys[chosen.key] = true;
        var stObj = chosen.make();
        stObj.prog = 0;
        steps.push(stObj);
      }
    }

    return {
      id: 'clue_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      tierId: def.id,
      tier: def.tier,
      name: def.name,
      short: def.short,
      color: def.color,
      icon: def.icon,
      stepIdx: 0,
      steps: steps,
      heroLevel: lv
    };
  }

  /* ==================== 2-STAGE WEIGHTED RARE DROP TABLE (RDT) ====================
     Monsters first roll a small access chance; ONLY on access do they roll this table! */
  var RARE_DROP_TABLE = [
    { id: 'ml_bar_mithril',   weight: 18, minQty: 1, maxQty: 2, minTier: 1, name: 'Mithril Bar',           icon: '🟦' },
    { id: 'ml_gem_sapph',     weight: 16, minQty: 1, maxQty: 1, minTier: 1, name: 'Sapphire Frostgem',     icon: '💎' },
    { id: 'ml_gem_emrld',     weight: 15, minQty: 1, maxQty: 1, minTier: 1, name: 'Emerald Vitality Gem',  icon: '❇️' },
    { id: 'ml_gem_ruby',      weight: 14, minQty: 1, maxQty: 1, minTier: 1, name: 'Ruby Emberstone',       icon: '♦️' },
    { id: 'ml_bar_adamant',   weight: 12, minQty: 1, maxQty: 2, minTier: 2, name: 'Adamantite Bar',        icon: '🟩' },
    { id: 'ml_rune_blood',    weight: 12, minQty: 2, maxQty: 4, minTier: 2, name: 'Blood Conduit Rune',    icon: '🩸' },
    { id: 'ml_skill_scroll',  weight: 11, minQty: 1, maxQty: 1, minTier: 1, name: 'Artisan Skill Scroll',  icon: '📜' },
    { id: 'ml_cat_flux',      weight: 10, minQty: 1, maxQty: 2, minTier: 1, name: 'Master Tempering Flux', icon: '🔥' },
    { id: 'ml_gem_topaz',     weight: 9,  minQty: 1, maxQty: 1, minTier: 2, name: 'Sunfire Topaz',         icon: '🔶' },
    { id: 'ml_bar_runite',    weight: 8,  minQty: 1, maxQty: 1, minTier: 3, name: 'Runite Sovereign Bar',  icon: '💠' },
    { id: 'ml_gem_amethyst',  weight: 7,  minQty: 1, maxQty: 1, minTier: 3, name: 'Amethyst Soulstone',    icon: '🟣' },
    { id: 'ml_war_manual',    weight: 7,  minQty: 1, maxQty: 1, minTier: 2, name: 'Tome of Combat Mastery',icon: '📕' },
    { id: 'ml_royal_chest',   weight: 6,  minQty: 1, maxQty: 1, minTier: 2, name: 'Dragon Hoard Strongbox',icon: '🧰' },
    { id: 'ml_cat_siphon',    weight: 5,  minQty: 1, maxQty: 1, minTier: 3, name: 'Lifesteal Siphon Vial', icon: '🧪' },
    { id: 'ml_gem_onyx',      weight: 4,  minQty: 1, maxQty: 1, minTier: 3, name: 'Onyx Bloodstone',       icon: '🖤' },
    { id: 'ml_bar_astral',    weight: 3,  minQty: 1, maxQty: 1, minTier: 4, name: 'Astral Sovereign Ingot',icon: '🌌' },
    { id: 'ml_gem_diamond',   weight: 2.5,minQty: 1, maxQty: 1, minTier: 3, name: 'Starlight Prism Gem',   icon: '💠' },
    { id: 'ml_talent_orb',    weight: 1.5,minQty: 1, maxQty: 1, minTier: 2, name: 'Starspark Insight Orb', icon: '🌟' },
    { id: 'ml_hoard_crown',   weight: 1.0,minQty: 1, maxQty: 1, minTier: 4, name: 'Dragon Hoard Diadem',   icon: '👑' }
  ];

  function rollRareDropTableEntry(realmIdx, isBoss) {
    var maxTier = isBoss ? 4 : Math.min(4, 1 + Math.floor((realmIdx || 0) / 2));
    var pool = RARE_DROP_TABLE.filter(function (e) { return e.minTier <= maxTier; });
    if (!pool.length) pool = RARE_DROP_TABLE.slice(0, 6);
    var totalW = 0;
    for (var i = 0; i < pool.length; i++) totalW += pool[i].weight;
    var roll = Math.random() * totalW;
    var acc = 0;
    for (var j = 0; j < pool.length; j++) {
      acc += pool[j].weight;
      if (roll <= acc) {
        var e = pool[j];
        var qty = e.minQty + Math.floor(Math.random() * (e.maxQty - e.minQty + 1));
        return { id: e.id, qty: qty, name: e.name, icon: e.icon };
      }
    }
    var last = pool[pool.length - 1];
    return { id: last.id, qty: last.minQty, name: last.name, icon: last.icon };
  }

  /* ==================== 12 ULTRA-RARE USEFUL 3D COMPANION PETS (ZERO COSMETIC-ONLY!) ==================== */
  var PET_CATALOG = [
    { id: 'pet_wolf_pup',     name: 'Timber Wolf Pup',       icon: '🐺', arch: 'wolf',           scale: 0.42, color: '#94a3b8', sources: ['wolf', 'werewolf', 'boar'],        perkLabel: '+6% Move Speed & +5% Hero XP',       buffs: { moveSpeed: 6, xpGain: 5 } },
    { id: 'pet_sproutling',   name: 'Barkheart Sproutling',  icon: '🌿', arch: 'treant',         scale: 0.34, color: '#4ade80', sources: ['treant', 'goblin', 'troll'],       perkLabel: '+10% Wood Yield & +15% Seed Drops',  buffs: { woodYield: 10, seedDrop: 15 } },
    { id: 'pet_pebble_golem', name: 'Runic Pebble Golem',    icon: '🪨', arch: 'golem',          scale: 0.34, color: '#a8a29e', sources: ['golem', 'gargoyle', 'orc', 'ogre'],perkLabel: '+10% Mining Yield & +8 Armor',       buffs: { oreYield: 10, armor: 8 } },
    { id: 'pet_gold_mimic',   name: 'Gilded Mimicling',      icon: '🧰', arch: 'mimic',          scale: 0.36, color: '#fbbf24', sources: ['mimic', 'skeleton'],               perkLabel: '+14% Gold Find & +4% Loot Luck',     buffs: { goldFind: 14, lootLuck: 4 } },
    { id: 'pet_silk_spider',  name: 'Crystalline Spiderling',icon: '🕷️', arch: 'spider',         scale: 0.42, color: '#c084fc', sources: ['spider', 'manticore'],             perkLabel: '+5% Crit Chance & +6% Attack Speed', buffs: { critChance: 5, atkSpeed: 6 } },
    { id: 'pet_storm_griffin',name: 'Stormwing Fledgling',   icon: '🦅', arch: 'griffin',        scale: 0.35, color: '#fde68a', sources: ['griffin', 'wyvern', 'minotaur'],   perkLabel: '+8% Fish Yield & +6% Move Speed',    buffs: { fishBonus: 8, moveSpeed: 6 } },
    { id: 'pet_hellhound',    name: 'Ember Cerberus Pup',    icon: '🔥', arch: 'cerberus',       scale: 0.36, color: '#fb7185', sources: ['cerberus', 'abyssal'],             perkLabel: '+3% Lifesteal & +8% Crit Damage',    buffs: { lifesteal: 3, critDmg: 8 } },
    { id: 'pet_lich_wisp',    name: 'Soulbound Phylactery',  icon: '💀', arch: 'lich',           scale: 0.36, color: '#a78bfa', sources: ['lich'],                            perkLabel: '+12% Spell Power & +12% Prayer XP',  buffs: { spellPower: 12, prayerXpBonus: 12 } },
    { id: 'pet_emerald_drake',name: 'Emerald Hatchling',     icon: '🐉', arch: 'dragon_emerald', scale: 0.32, color: '#34d399', sources: ['dragon_emerald', 'dragon_venom'],  perkLabel: '+10% Heal Power & +8% Herb/Wood',    buffs: { potPower: 10, woodYield: 8 } },
    { id: 'pet_crimson_drake',name: 'Crimson Emberling',     icon: '🔥', arch: 'dragon_crimson', scale: 0.32, color: '#f97316', sources: ['dragon_crimson', 'dragon_solar'],  perkLabel: '+8% Boss Damage & +6% Hero XP',      buffs: { bossDmg: 8, xpGain: 6 } },
    { id: 'pet_frost_drake',  name: 'Glacial Wyrmling',      icon: '❄️', arch: 'dragon_frost',   scale: 0.32, color: '#38bdf8', sources: ['dragon_frost', 'dragon_storm'],    perkLabel: '+10% Fishing Yield & +10% Mana Save',buffs: { fishBonus: 10, manaSave: 10 } },
    { id: 'pet_elder_drake',  name: 'Astral Sovereign Drake',icon: '👑', arch: 'dragon_elder',   scale: 0.30, color: '#ff2bd6', sources: ['dragon_elder', 'dragon_shadow', 'dragon_undead', 'chimera'], perkLabel: '+5% Loot Luck, +8% Boss Dmg & +8% XP', buffs: { lootLuck: 5, bossDmg: 8, xpGain: 8 } }
  ];

  function pickCompanionPetForMonster(archetype) {
    for (var i = 0; i < PET_CATALOG.length; i++) {
      if (PET_CATALOG[i].sources.indexOf(archetype) !== -1) return PET_CATALOG[i];
    }
    return PET_CATALOG[Math.floor(Math.random() * PET_CATALOG.length)];
  }

  global.RpgSystems = {
    HUNTER_RANKS: HUNTER_RANKS,
    SOUL_REMAINS: SOUL_REMAINS,
    QUEST_CHAPTERS: QUEST_CHAPTERS,
    FORGE_RECIPES: FORGE_RECIPES,
    FISHING_METHODS: FISHING_METHODS,
    FISH_SPECIES: FISH_SPECIES,
    LOG_TYPES: LOG_TYPES,
    LOG_USES: LOG_USES,
    SEEDS: SEEDS,
    HERBS: HERBS,
    BREW_RECIPES: BREW_RECIPES,
    UPGRADE_MATS: UPGRADE_MATS,
    MONSTER_LOOT_CATALOG: MONSTER_LOOT_CATALOG,
    RARE_DROP_TABLE: RARE_DROP_TABLE,
    rollRareDropTableEntry: rollRareDropTableEntry,
    PET_CATALOG: PET_CATALOG,
    pickCompanionPetForMonster: pickCompanionPetForMonster,
    NAMED_WORLD_BOSSES: NAMED_WORLD_BOSSES,
    DAILY_MODIFIERS: DAILY_MODIFIERS,
    generateDailyChallenges: generateDailyChallenges,
    CLUE_TIERS: CLUE_TIERS,
    getClueTierDef: getClueTierDef,
    rollClueScrollTier: rollClueScrollTier,
    generateClueTrail: generateClueTrail,
    getUpgradeCost: getUpgradeCost,
    PRAYERS: PRAYERS,
    SKILL_DOMAINS: SKILL_DOMAINS,
    SKILL_TREE: SKILL_TREE,
    MONSTER_CATALOG_META: MONSTER_CATALOG_META,
    WIKI_ENTRIES: WIKI_ENTRIES,
    WIKI_SECTIONS: WIKI_SECTIONS,
    getRankInfo: getRankInfo,
    skillXpToNext: skillXpToNext,
    grantSkillXp: grantSkillXp,
    createTelegraphGround: createTelegraphGround
  };
})(window);
