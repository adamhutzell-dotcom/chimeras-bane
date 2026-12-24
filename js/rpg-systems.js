/* ==========================================================================
   CHIMERA'S BANE - RPG PROGRESSION, SKILLING, PRAYERS, SKILL TREE & WIKI DATA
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

  var QUEST_CHAPTERS = [
    {
      id: 'q1',
      title: '1. Oakheart Provenance',
      story: 'Eastwatch Castle requires timber, copper ore, and fewer roaming goblins near the south walls.',
      goals: { chop: 4, mine: 3, kill: 4 },
      rewards: { xp: 140, gold: 80, tp: 2, potions: 2, seeds: { seed_meadowleaf: 3, seed_bloodroot: 2 } },
      rankReward: 'D'
    },
    {
      id: 'q2',
      title: '2. Angler & Hearth',
      story: 'Stock the castle larder: catch fresh fish from shoreline spots, cook rations over a fire, and harvest a herb plot.',
      goals: { fish: 4, cook: 3, farm: 1 },
      rewards: { xp: 240, gold: 130, tp: 2, seeds: { seed_sunsage: 3, seed_ironweed: 2 }, gear: { name: 'Steel Hatchet', slot: 'weapon', rarity: 'uncommon', level: 4, toolKind: 'axe', toolTier: 1, stats: { atk: 12, woodYield: 18 } } },
      rankReward: 'D'
    },
    {
      id: 'q3',
      title: '3. Forge & Tempering',
      story: 'Use the Blacksmith anvil to craft equipment and temper any piece with monster-dropped materials.',
      goals: { forge: 1, upgrade: 1, kill: 6 },
      rewards: { xp: 360, gold: 210, tp: 3, seeds: { seed_frostbloom: 3 }, gear: { name: 'Steel Pickaxe', slot: 'weapon', rarity: 'uncommon', level: 5, toolKind: 'pickaxe', toolTier: 1, stats: { atk: 13, oreYield: 18 } } },
      rankReward: 'C'
    },
    {
      id: 'q4',
      title: '4. Whispering Woods Cleansing',
      story: 'Patrol Whispering Pines, gather Ironwood logs, and drive back Barkheart Treants.',
      goals: { realm: 1, realmKill: 8, mine: 5 },
      rewards: { xp: 620, gold: 340, tp: 3, potions: 3, seeds: { seed_ashmoss: 3, seed_moonpetal: 2 } },
      rankReward: 'B'
    },
    {
      id: 'q5',
      title: '5. Sunstone Dune Armada',
      story: 'Cross Sandstone Citadel gates, raise Protection Prayers at the shrine, and slay 10 desert prowlers.',
      goals: { realm: 2, realmKill: 10, fish: 5 },
      rewards: { xp: 980, gold: 520, tp: 4, seeds: { seed_moonpetal: 3 }, gear: { name: 'Mithril Broadaxe', slot: 'weapon', rarity: 'rare', level: 12, toolKind: 'axe', toolTier: 2, stats: { atk: 24, woodYield: 28, critChance: 6 } } },
      rankReward: 'A'
    },
    {
      id: 'q6',
      title: '6. Emberhold Siege',
      story: 'Descend into the volcanic wastes near Emberhold Fortress, mine Mithril, and break the Abyssal Vanguard.',
      goals: { realm: 3, realmKill: 12, mine: 6, bossKill: 1 },
      rewards: { xp: 1650, gold: 900, tp: 5, seeds: { seed_starspire: 3 }, gear: { name: 'Mithril War-Pick', slot: 'weapon', rarity: 'epic', level: 18, toolKind: 'pickaxe', toolTier: 2, stats: { atk: 32, oreYield: 35, armor: 8 } } },
      rankReward: 'S'
    },
    {
      id: 'q7',
      title: '7. Sovereign of the Astral Spire',
      story: 'Enter Astral Citadel, temper mythic gear, and topple the Void-forged Chimera Apex.',
      goals: { realm: 4, realmKill: 15, bossKill: 2, upgrade: 2 },
      rewards: { xp: 3200, gold: 2200, tp: 8, potions: 5, seeds: { seed_starspire: 5 }, gear: { name: 'Astral Crownblade', slot: 'weapon', rarity: 'cosmic', level: 28, toolKind: 'axe', toolTier: 3, stats: { atk: 68, critChance: 15, lifesteal: 6, woodYield: 45 } } },
      rankReward: 'M'
    }
  ];

  var FORGE_RECIPES = [
    { id: 'f_iron_hatchet', name: 'Iron Woodcutter Hatchet', slot: 'weapon', toolKind: 'axe', toolTier: 0, rarity: 'common', wood: 2, ore: 2, gold: 20, smithReq: 1, stats: { atk: 8, woodYield: 14 } },
    { id: 'f_iron_pick', name: 'Iron Miner Pickaxe', slot: 'weapon', toolKind: 'pickaxe', toolTier: 0, rarity: 'common', wood: 2, ore: 2, gold: 20, smithReq: 1, stats: { atk: 8, oreYield: 14 } },
    { id: 'f_steel_axe', name: 'Steel Felling Axe', slot: 'weapon', toolKind: 'axe', toolTier: 1, rarity: 'uncommon', wood: 5, ore: 6, gold: 85, smithReq: 2, stats: { atk: 15, woodYield: 24, armor: 3 } },
    { id: 'f_steel_pick', name: 'Steel Prospect Pickaxe', slot: 'weapon', toolKind: 'pickaxe', toolTier: 1, rarity: 'uncommon', wood: 4, ore: 7, gold: 90, smithReq: 2, stats: { atk: 16, oreYield: 26, critChance: 3 } },
    { id: 'f_oak_shield', name: 'Tempered Kite Shield', slot: 'shield', rarity: 'uncommon', wood: 6, ore: 5, gold: 75, smithReq: 2, stats: { armor: 14, maxHp: 35, blockGuard: 10 } },
    { id: 'f_iron_hauberk', name: 'Vanguard Scale Mail', slot: 'armor', rarity: 'rare', wood: 5, ore: 9, gold: 160, smithReq: 3, stats: { armor: 22, maxHp: 75 } },
    { id: 'f_mithril_axe', name: 'Mithril Cleaver Axe', slot: 'weapon', toolKind: 'axe', toolTier: 2, rarity: 'rare', wood: 8, ore: 12, gold: 240, smithReq: 4, stats: { atk: 29, woodYield: 36, critChance: 7, lifesteal: 2 } },
    { id: 'f_mithril_pick', name: 'Mithril Deep-Delver Pick', slot: 'weapon', toolKind: 'pickaxe', toolTier: 2, rarity: 'rare', wood: 6, ore: 14, gold: 260, smithReq: 4, stats: { atk: 30, oreYield: 40, armor: 7 } },
    { id: 'f_runic_blade', name: 'Runic Bastion Longsword', slot: 'weapon', rarity: 'epic', wood: 9, ore: 16, gold: 420, smithReq: 5, stats: { atk: 44, critChance: 10, lifesteal: 3 } },
    { id: 'f_astral_axe', name: 'Astralwood Greataxe', slot: 'weapon', toolKind: 'axe', toolTier: 3, rarity: 'legendary', wood: 14, ore: 20, gold: 780, smithReq: 7, stats: { atk: 60, woodYield: 55, critDmg: 28, lifesteal: 4 } },
    { id: 'f_astral_pick', name: 'Astral Riftbreaker Pick', slot: 'weapon', toolKind: 'pickaxe', toolTier: 3, rarity: 'legendary', wood: 12, ore: 24, gold: 820, smithReq: 7, stats: { atk: 62, oreYield: 60, armor: 16, critChance: 10 } },
    { id: 'f_aegis_plate', name: 'Sovereign Aegis Cuirass', slot: 'armor', rarity: 'cosmic', wood: 16, ore: 28, gold: 1400, smithReq: 9, stats: { armor: 52, maxHp: 220, spellPower: 22 } }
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
    { id: 'use_forge', name: 'Forge Weapons, Axes & Shields', desc: 'Combine logs with mined ore at any Blacksmith Anvil to craft higher-tier tools and armor.' }
  ];

  var SEEDS = [
    { id: 'seed_meadowleaf', name: 'Meadowleaf Seed', herbId: 'herb_meadowleaf', reqLv: 1, growSec: 16, xpPlant: 12, xpHarvest: 22, minYield: 2, maxYield: 4, tint: '#6ee7b7', gold: 8 },
    { id: 'seed_bloodroot', name: 'Bloodroot Spore', herbId: 'herb_bloodroot', reqLv: 8, growSec: 20, xpPlant: 18, xpHarvest: 34, minYield: 2, maxYield: 4, tint: '#f87171', gold: 14 },
    { id: 'seed_sunsage', name: 'Sunsage Kernel', herbId: 'herb_sunsage', reqLv: 15, growSec: 22, xpPlant: 24, xpHarvest: 48, minYield: 2, maxYield: 5, tint: '#facc15', gold: 22 },
    { id: 'seed_frostbloom', name: 'Frostbloom Seed', herbId: 'herb_frostbloom', reqLv: 24, growSec: 26, xpPlant: 32, xpHarvest: 62, minYield: 2, maxYield: 4, tint: '#38bdf8', gold: 30 },
    { id: 'seed_ironweed', name: 'Ironweed Bulb', herbId: 'herb_ironweed', reqLv: 34, growSec: 28, xpPlant: 42, xpHarvest: 80, minYield: 2, maxYield: 5, tint: '#a8a29e', gold: 42 },
    { id: 'seed_ashmoss', name: 'Ashmoss Cutting', herbId: 6, herbKey: 'herb_ashmoss', reqLv: 44, growSec: 32, xpPlant: 56, xpHarvest: 104, minYield: 3, maxYield: 5, tint: '#fb923c', gold: 56 },
    { id: 'seed_moonpetal', name: 'Moonpetal Bulb', herbId: 'herb_moonpetal', reqLv: 58, growSec: 34, xpPlant: 72, xpHarvest: 135, minYield: 2, maxYield: 4, tint: '#c084fc', gold: 78 },
    { id: 'seed_starspire', name: 'Starspire Acorn', herbId: 'herb_starspire', reqLv: 74, growSec: 38, xpPlant: 98, xpHarvest: 185, minYield: 2, maxYield: 4, tint: '#f472b6', gold: 115 }
  ];
  SEEDS.forEach(function (s) { if (typeof s.herbId === 'number') s.herbId = s.herbKey; });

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
    { id: 'mat_fang', name: 'Monster Fang', icon: '🦴', tier: 1, color: '#e2e8f0', desc: 'Dropped by common beasts (Wolves, Boars, Spiders, Goblins). Upgrades gear +1 to +3.' },
    { id: 'mat_shard', name: 'Tempered Shard', icon: '🔷', tier: 2, color: '#38bdf8', desc: 'Dropped by Skeletons, Orcs, Golems & carved from logs. Upgrades gear +3 to +6.' },
    { id: 'mat_core', name: 'Runic Core', icon: '💠', tier: 3, color: '#a78bfa', desc: 'Dropped by Wraiths, Trolls, Treants & Gate Guardians. Upgrades gear +5 to +8.' },
    { id: 'mat_bone', name: 'Wyrmbone Plate', icon: '🐉', tier: 4, color: '#fb923c', desc: 'Dropped by Demons, Wyrms & Realm Mini-Bosses. Upgrades gear +7 to +9.' },
    { id: 'mat_essence', name: 'Astral Essence', icon: '✨', tier: 5, color: '#f472b6', desc: 'Dropped by Realm Bosses & Chimera Hydras. Required for final +9 to +10 Mythic Tempering.' }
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

  var PRAYERS = [
    { id: 'p_steel', name: 'Aegis of Steel', icon: '🛡️', reqLv: 1, drain: 1.4, tag: 'Protects Melee', desc: 'Reduces incoming close-range claw, blade, and slam strikes by 45%.' },
    { id: 'p_valor', name: 'Vow of Valor', icon: '⚔️', reqLv: 3, drain: 1.5, tag: '+22% Damage', desc: 'Increases physical Sword, Axe, and Arcane Spell damage by 22%.' },
    { id: 'p_wards', name: 'Veil of Wards', icon: '🔮', reqLv: 5, drain: 1.6, tag: 'Protects Ranged', desc: 'Wards off Venom Bolts, Ember Orbs, and Arcane projectiles (-50% dmg).' },
    { id: 'p_harvest', name: 'Soul Harvest', icon: '🩸', reqLv: 7, drain: 1.4, tag: '+4% Lifesteal & Luck', desc: 'Converts 4% of hit damage to HP and grants +3% Loot Luck.' },
    { id: 'p_bulwark', name: "Titan's Bulwark", icon: '👑', reqLv: 10, drain: 2.1, tag: 'Protects Bosses', desc: 'Braces against Boss Charges and AoE telegraphed slams (-55% dmg).' }
  ];

  /* Connected Skill Tree: 28 zero-duplicate nodes across 5 radiating branches (Canvas 740x440) */
  var SKILL_TREE = [
    { id: 'st_awakened', name: "Adventurer's Heart", branch: 'Core', icon: '🌟', x: 370, y: 38, req: [], cost: 1, summary: '+20 Max HP · +10 Max Mana · +10 Prayer Spirit', effects: { maxHp: 20, maxMp: 10, prayerMax: 10 } },

    // Branch 1: Bloodreaver (Offense & Lifesteal)
    { id: 'st_blood_1', name: 'Crimson Edge', branch: 'Bloodreaver', icon: '⚔️', x: 76, y: 118, req: ['st_awakened'], cost: 1, summary: '+8 Attack Power · +2% Crit Chance', effects: { atk: 8, critChance: 2 } },
    { id: 'st_blood_ls1', name: 'Sanguine Fang', branch: 'Bloodreaver', icon: '🩸', x: 40, y: 205, req: ['st_blood_1'], cost: 1, summary: '+3% Lifesteal per Hit', effects: { lifesteal: 3 } },
    { id: 'st_blood_2', name: 'Rending Momentum', branch: 'Bloodreaver', icon: '💥', x: 112, y: 205, req: ['st_blood_1'], cost: 1, summary: '+6% Crit Chance · +18% Crit Damage', effects: { critChance: 6, critDmg: 18 } },
    { id: 'st_blood_ls2', name: 'Soul Leech', branch: 'Bloodreaver', icon: '🦇', x: 40, y: 300, req: ['st_blood_ls1'], cost: 2, summary: '+4% Lifesteal · +12 Attack Power', effects: { lifesteal: 4, atk: 12 } },
    { id: 'st_blood_3', name: 'Spinning Tempest', branch: 'Bloodreaver', icon: '🌀', x: 112, y: 300, req: ['st_blood_2'], cost: 1, summary: '+12% Attack Speed · +20% Boss Damage', effects: { atkSpeed: 12, bossDmg: 20 } },
    { id: 'st_blood_cap', name: 'Blood Sovereign', branch: 'Bloodreaver', icon: '👑', x: 76, y: 392, req: ['st_blood_ls2', 'st_blood_3'], cost: 2, summary: '+5% Lifesteal · +18 Attack · +8% Crit', effects: { lifesteal: 5, atk: 18, critChance: 8 } },

    // Branch 2: Pathfinder (Loot Luck in small steps & Gathering/Skilling)
    { id: 'st_luck_1', name: "Scavenger's Eye", branch: 'Pathfinder', icon: '🍀', x: 222, y: 118, req: ['st_awakened'], cost: 1, summary: '+2% Loot Luck · +12% Gold Find', effects: { lootLuck: 2, goldFind: 12 } },
    { id: 'st_gather_1', name: 'Hearty Swings', branch: 'Pathfinder', icon: '⛏️', x: 186, y: 205, req: ['st_luck_1'], cost: 1, summary: '+22% Woodcutting & Mining Yield', effects: { woodYield: 22, oreYield: 22 } },
    { id: 'st_luck_2', name: 'Silver Sense', branch: 'Pathfinder', icon: '🪙', x: 258, y: 205, req: ['st_luck_1'], cost: 1, summary: '+2% Loot Luck · +18% Gold Find', effects: { lootLuck: 2, goldFind: 18 } },
    { id: 'st_gather_2', name: "Angler's Touch", branch: 'Pathfinder', icon: '🎣', x: 186, y: 300, req: ['st_gather_1'], cost: 1, summary: '+15% Fishing & Cooking XP · +15% Seed Drops', effects: { fishBonus: 15, seedDrop: 15 } },
    { id: 'st_luck_3', name: 'Clover Signet', branch: 'Pathfinder', icon: '✨', x: 258, y: 300, req: ['st_luck_2'], cost: 2, summary: '+2% Loot Luck · +10% XP Gain', effects: { lootLuck: 2, xpGain: 10 } },
    { id: 'st_luck_cap', name: 'Mythic Pathfinder', branch: 'Pathfinder', icon: '💎', x: 222, y: 392, req: ['st_gather_2', 'st_luck_3'], cost: 2, summary: '+3% Loot Luck · +25% Gold · +20% Yield', effects: { lootLuck: 3, goldFind: 25, woodYield: 20, oreYield: 20 } },

    // Branch 3 (Center): Arise / Soulbinder (Manage Summons, 1->3 Slots, Beast Soul Capture %)
    { id: 'st_arise_1', name: 'Soul Binder', branch: 'Arise', icon: '💀', x: 370, y: 120, req: ['st_awakened'], cost: 1, summary: 'Unlock Arise Roster Management · Max 1 Summon · +12% Beast Soul Capture', effects: { maxShadows: 1, soulCapture: 12 } },
    { id: 'st_arise_2', name: 'Twin Vessel', branch: 'Arise', icon: '👥', x: 370, y: 205, req: ['st_arise_1'], cost: 1, summary: 'Max 2 Simultaneous Summons · +14% Soul Capture · +15% Summon Power', effects: { maxShadows: 1, soulCapture: 14, summonDmg: 15 } },
    { id: 'st_arise_3', name: 'Soul Resonance', branch: 'Arise', icon: '🔗', x: 370, y: 298, req: ['st_arise_2'], cost: 2, summary: '+16% Beast Soul Capture · +15% Summon Power · +2% Lifesteal', effects: { soulCapture: 16, summonDmg: 15, lifesteal: 2 } },
    { id: 'st_arise_cap', name: 'Sovereign Pact', branch: 'Arise', icon: '👾', x: 370, y: 392, req: ['st_arise_3'], cost: 2, summary: 'Fully Unlocked: 3 Simultaneous Summons · +20% Capture · +25% Summon ATK', effects: { maxShadows: 1, soulCapture: 20, summonDmg: 25 } },

    // Branch 4: Astral (Magic & Prayers)
    { id: 'st_arc_1', name: 'Starlight Conduit', branch: 'Astral', icon: '🔮', x: 518, y: 118, req: ['st_awakened'], cost: 1, summary: '+16 Max Mana · +15% Spell Power', effects: { maxMp: 16, spellPower: 15 } },
    { id: 'st_pray_1', name: 'Devout Spirit', branch: 'Astral', icon: '🕯️', x: 482, y: 205, req: ['st_arc_1'], cost: 1, summary: '+25 Max Prayer Spirit · +0.6 Mana Regen', effects: { prayerMax: 25, mpRegen: 0.6 } },
    { id: 'st_arc_2', name: 'Chrono Glyph', branch: 'Astral', icon: '⏱️', x: 554, y: 205, req: ['st_arc_1'], cost: 1, summary: '-15% Spell Cooldowns · +12% Mana Savings', effects: { cdr: 15, manaSave: 12 } },
    { id: 'st_pray_2', name: 'Blessed Vow', branch: 'Astral', icon: '🙏', x: 482, y: 300, req: ['st_pray_1'], cost: 1, summary: '-28% Prayer Spirit Drain · +10% Heal Power', effects: { prayerSave: 28, potPower: 10 } },
    { id: 'st_arc_3', name: 'Astral Surge', branch: 'Astral', icon: '⚡', x: 554, y: 300, req: ['st_arc_2'], cost: 2, summary: '+25% Spell Power · +22 Max Mana', effects: { spellPower: 25, maxMp: 22 } },
    { id: 'st_arc_cap', name: 'Astral Archmage', branch: 'Astral', icon: '🌌', x: 518, y: 392, req: ['st_pray_2', 'st_arc_3'], cost: 2, summary: '+30% Spell Power · +35 Max Mana · +1.2 MP/s', effects: { spellPower: 30, maxMp: 35, mpRegen: 1.2 } },

    // Branch 5: Vanguard (Armor, Mobility & Vitality)
    { id: 'st_van_1', name: 'Ironclad Stance', branch: 'Vanguard', icon: '🛡️', x: 664, y: 118, req: ['st_awakened'], cost: 1, summary: '+8 Armor · +30 Max HP', effects: { armor: 8, maxHp: 30 } },
    { id: 'st_van_2', name: 'Fleet Stride', branch: 'Vanguard', icon: '👟', x: 628, y: 205, req: ['st_van_1'], cost: 1, summary: '+14% Move Speed · +12% Jump', effects: { moveSpeed: 14, jumpBoost: 12 } },
    { id: 'st_van_3', name: 'Shield Bastion', branch: 'Vanguard', icon: '🧱', x: 700, y: 205, req: ['st_van_1'], cost: 1, summary: '+18% Block Guard · +12% Thorns', effects: { blockGuard: 18, thorns: 12 } },
    { id: 'st_van_4', name: "Herbalist's Vigour", branch: 'Vanguard', icon: '🌿', x: 628, y: 300, req: ['st_van_2'], cost: 1, summary: '+22% Food & Potion Heal · +2 HP/s Regen', effects: { potPower: 22, hpRegen: 2.0 } },
    { id: 'st_van_5', name: 'Unbroken Resolve', branch: 'Vanguard', icon: '❤️', x: 700, y: 300, req: ['st_van_3'], cost: 2, summary: '+60 Max HP · +14 Armor · +4% Dodge', effects: { maxHp: 60, armor: 14, dodge: 4 } },
    { id: 'st_van_cap', name: 'Immortal Bulwark', branch: 'Vanguard', icon: '🏰', x: 664, y: 392, req: ['st_van_4', 'st_van_5'], cost: 2, summary: '+20 Armor · +85 Max HP · +3% Lifesteal', effects: { armor: 20, maxHp: 85, lifesteal: 3 } }
  ];

  var MONSTER_CATALOG_META = {
    treant:   { biome: 'Meadows, Pines & Sunken Marsh', weaknesses: ['Fireball', 'Axe/Slash'], resists: ['Water'], mechanics: 'Root-quaking AoE slams; vulnerable to Fireball & Felling Axes.', drops: ['Runic Core (58%)', 'Ironwood & Starspire Seeds (40%)', 'Nature Greaves & Timber Axes'] },
    wolf:     { biome: 'Meadows, Pines & Frostfang Peaks', weaknesses: ['Fireball', 'Pierce'], resists: ['Frost'], mechanics: 'High-speed pounce telegraph lane; leaps across open turf.', drops: ['Monster Fang (68%)', 'Meadowleaf & Bloodroot Seeds (34%)', 'Hunter Boots & Capes'] },
    goblin:   { biome: 'Meadows & Whispering Pines Outskirts', weaknesses: ['Slash', 'Valor'], resists: [], mechanics: 'Agile duelist flurries and flanking steps.', drops: ['Monster Fang (62%)', 'Iron/Steel Weapons & Tools (24%)', 'Meadowleaf & Bloodroot Seeds (36%)'] },
    orc:      { biome: 'Sunscorch Dunes, Caldera & Void Wastes', weaknesses: ['Arcane Bolt', 'Slash'], resists: ['Physical'], mechanics: 'Heavy cleave swings; shield-parry leaves them wide open.', drops: ['Tempered Shard (64%)', 'Steel & Mithril Axes/Picks (22%)', 'Ironweed Seeds (32%)'] },
    spider:   { biome: 'Meadows, Dunes, Marsh & Caverns', weaknesses: ['Fireball', 'Slash'], resists: ['Venom'], mechanics: 'Fires venomous web bolts from range; Veil of Wards halves hit dmg.', drops: ['Tempered Shard (50%)', 'Frostbloom Seeds (38%)', 'Rare Rings & Wands (25%)'] },
    skeleton: { biome: 'Dunes, Sunken Marsh & Ancient Ruins', weaknesses: ['Crush', 'Vow of Valor'], resists: ['Cold', 'Arrow'], mechanics: 'Sword-and-shield duelist strikes; guard-break counterable.', drops: ['Tempered Shard (56%)', 'Steel Tools & Kite Shields (24%)', 'Sunsage Seeds (30%)'] },
    gargoyle: { biome: 'Dunes, Peaks, Caverns, Stormspire & Sanctum', weaknesses: ['Pickaxe/Crush', 'Arcane'], resists: ['Physical'], mechanics: 'Winged swoops & stone bolts; Veil of Wards mitigates ranged volleys.', drops: ['Tempered Shard (62%)', 'Runic Core (35%)', 'Mithril Pickaxes & Helms'] },
    boar:     { biome: 'Meadows, Pines, Dunes & Marsh', weaknesses: ['Pierce', 'Frost Nova'], resists: [], mechanics: 'Straight-line tusk charge with red telegraph lane.', drops: ['Monster Fang (72%)', 'Herbs & Meadowleaf Seeds (35%)', 'Reinforced Armor'] },
    golem:    { biome: 'Peaks, Caldera, Caverns & Citadel Ridges', weaknesses: ['Pickaxe/Crush', 'Arcane Bolt'], resists: ['Fire', 'Slash'], mechanics: 'Slow hulking seismic stomps; very high armor rating.', drops: ['Tempered Shard (74%)', 'Runic Core (45%)', 'Heavy Pickaxes & Cuirasses'] },
    abyssal:  { biome: 'Caldera, Stormspire, Voidrift & Sanctum', weaknesses: ['Frost Nova', 'Vow of Valor'], resists: ['Dark'], mechanics: 'Blazing blade combos & arcane surges; parry or use Aegis of Steel.', drops: ['Wyrmbone Plate (60%)', 'Ashmoss & Moonpetal Seeds (40%)', 'Epic Blades & Armor'] },
    wyvern:   { biome: 'Dunes, Peaks, Caldera & Caverns', weaknesses: ['Frost Nova', 'Pierce'], resists: ['Fire'], mechanics: 'Winged fire-bolt barrages + aerial charge lanes.', drops: ['Wyrmbone Plate (72%)', 'Astral Essence (26%)', 'Legendary Helmets & Sabers'] },
    minotaur: { biome: 'Frostfang Peaks, Caldera, Voidrift & Sanctum', weaknesses: ['Arcane', 'Heavy Cleave'], resists: ['Knockback'], mechanics: 'Horned bull rush charge across 9m telegraph lane; parry or dodge sideways.', drops: ['Runic Core (65%)', 'Wyrmbone Plate (42%)', 'Great-Axes & Heavy Mail'] },
    werewolf: { biome: 'Whispering Pines, Frostfang Peaks, Marsh & Ridge', weaknesses: ['Silver/Vow of Valor', 'Fireball'], resists: ['Cold'], mechanics: 'Frenzied claw combos & leap pounces at dusk.', drops: ['Monster Fang (75%)', 'Runic Core (38%)', 'Frostbloom & Bloodroot Seeds'] },
    chimera:  { biome: 'Deep Realm Wilds & Raid Gates (Apex Boss)', weaknesses: ['Titan Bulwark', 'All Magic'], resists: ['Stuns'], mechanics: 'Multi-phase boss slams + ranged bolts; raises with ARISE after defeat!', drops: ['Astral Essence (95%)', 'Wyrmbone Plate (100%)', 'Starspire Seeds & Cosmic Gear'] }
  };

  var WIKI_SECTIONS = [
    {
      id: 'wiki_upgrade',
      tab: 'Upgrading Gear',
      title: 'Equipment Tempering Bench (+1 to +10)',
      items: [
        { h: 'How Tempering Works', b: 'Open Blacksmith Forge and switch to the "Upgrade Gear" tab. Any equipped or bagged Weapon, Shield, or Armor can be tempered from +0 up to +10. Every +1 boosts all stats on that piece by +12%!' },
        { h: 'Material Tiers Required', b: '+1 to +3 require Monster Fangs & Gold; +4 to +6 require Tempered Shards; +7 to +8 use Runic Cores; +9 requires Wyrmbone Plates; and +10 Mythic Tempering needs Astral Essence from Raid Bosses.' },
        { h: 'High-Level Tools (Axes & Pickaxes)', b: 'Cutting Ironwood/Ashen/Astral trees or mining Mithril/Astral veins requires matching Axe or Pickaxe Tool Tier in your Bag or Weapon slot. Craft them at the Forge or earn them from Quests, Bosses & Weapon Stalls!' }
      ]
    },
    {
      id: 'wiki_drops',
      tab: 'Materials & Drops',
      title: 'Where to Obtain Materials, Seeds & Tools',
      items: [
        { h: 'Upgrade Materials', b: 'Monster Fangs drop from Plains/Woods beasts; Tempered Shards from Skeletons/Orcs/Golems (or carving 3 Logs); Runic Cores from Trolls/Treants/Wraiths; Wyrmbone Plates & Astral Essence from Emberhold/Astral Bosses.' },
        { h: 'Farming Seeds & Herbs', b: 'Every slain monster (~30-45% rate), Raid Gate clear, and Quest Chapter rewards Seeds. You can also purchase starter Seeds from Herbalist Market Stalls inside Castle Cities.' },
        { h: 'Stalls & Random Peddlers', b: 'Castle courtyards house 4 dedicated Stalls (Blacksmith Arms, Angler Tackle & Fish Market, Herbalist & Seeds, Timber & Supplies) plus wandering Peddlers carrying rare rotating stock.' }
      ]
    },
    {
      id: 'wiki_monsters',
      tab: 'Monsters & Biomes',
      title: 'Biomes, Weaknesses & Combat Styles',
      items: [
        { h: 'Eastwatch Plains & Whispering Woods', b: 'Early & mid-tier Slimes, Goblins, Wolves, Boars, Spiders, Skeletons, Trolls, and Barkheart Treants. Weak primarily to Fireball, Slash combos, and Axes.' },
        { h: 'Sunstone Dunes & Emberhold Wastes', b: 'Sand Orcs, Rock Golems, Brimstone Demons, and Flame Wyrms patrol dunes and volcanoes. Frost Nova exploits Demon & Wyrm heat weakness.' },
        { h: 'Astral Citadel & Rift Gates', b: 'Shadow Wraiths and Multi-headed Hydras guard Astral Islands and Red Raid Gates. Use Veil of Wards for bolts and Titan\'s Bulwark for red ground slams.' }
      ]
    },
    {
      id: 'wiki_skilling',
      tab: 'Fishing, Logs & Farming',
      title: 'Gathering, Cooking, Herblore & Firemaking',
      items: [
        { h: 'Fishing (126 Species · 5 Methods)', b: 'Open Skills -> Fishing to pick Net, Fly Rod, Cage Trap, Harpoon, or Astral Line. Stand by sparkling ripples along creeks or ponds and press Gather (E). Higher Fishing unlocks deadlier species healing up to 200 HP once cooked!' },
        { h: 'Cooking & Tree Log Uses', b: 'Raw fish heals little—cook it over a City Fire Hearth or use Logs -> "Kindle Wild Campfire" anywhere to gain Firemaking + Cooking XP. Tree Logs also forge tools, carve Tempered Shards, or sell for Gold!' },
        { h: 'Farming & Herblore Potions', b: 'Plant Seeds in the raised Soil Plots inside Villages & Castle Courtyards. Watch crops sprout through 4 stages (16–38s), harvest fresh Herbs, and brew them in Skills -> Herblore for Potions & Combat Tonics.' }
      ]
    },
    {
      id: 'wiki_combat',
      tab: 'Prayers, Arise & Tree',
      title: 'Protection Prayers, Arise Summons & Skill Tree',
      items: [
        { h: 'Protection Prayers', b: 'Open Prayers (or hotkey P) to toggle Aegis of Steel (-45% Melee), Veil of Wards (-50% Ranged/Magic), Titan\'s Bulwark (-55% Boss Slams), Vow of Valor (+22% Damage), or Soul Harvest (Lifesteal & Luck). Recharge Spirit at glowing City Shrines.' },
        { h: 'Arise & Beast Soul Capture', b: 'Every slain beast has a percent chance to yield an owned Beast Soul stored in Skills -> Arise! Unlock Soul Binder -> Twin Vessel -> Sovereign Pact in the center Skill Tree branch to raise Soul Capture % and command up to 3 summons at once, summon/dismiss by name, and train Summoning XP.' },
        { h: 'Connected Skill Tree', b: 'Earn Talent Points every Level & Quest. Unlock connected nodes outward from Adventurer\'s Heart across Bloodreaver (Lifesteal), Pathfinder (+2–3% Loot Luck & Yields), Arise (1 to 3 Summons), Astral (Magic/Prayers), and Vanguard (Defense).' }
      ]
    }
  ];

  function getRankInfo(id) {
    for (var i = 0; i < HUNTER_RANKS.length; i++) {
      if (HUNTER_RANKS[i].id === id) return HUNTER_RANKS[i];
    }
    return HUNTER_RANKS[0];
  }

  function skillXpToNext(lv) {
    return Math.round(45 * Math.pow(lv, 1.35) + 25);
  }

  function grantSkillXp(skillsObj, key, amount) {
    if (!skillsObj) return false;
    var s = skillsObj[key];
    if (!s) {
      s = { level: 1, xp: 0 };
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

  global.RpgSystems = {
    HUNTER_RANKS: HUNTER_RANKS,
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
    getUpgradeCost: getUpgradeCost,
    PRAYERS: PRAYERS,
    SKILL_TREE: SKILL_TREE,
    MONSTER_CATALOG_META: MONSTER_CATALOG_META,
    WIKI_SECTIONS: WIKI_SECTIONS,
    getRankInfo: getRankInfo,
    skillXpToNext: skillXpToNext,
    grantSkillXp: grantSkillXp,
    createTelegraphGround: createTelegraphGround
  };
})(window);
