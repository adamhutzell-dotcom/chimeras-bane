(function (global) {
  'use strict';

  var WORLD_HALF = 1440;     // 2,880m x 2,880m = 8.29 km^2 (~144x larger area than old 240x240)
  var CHUNK_SIZE = 120;      // 120m streamed chunks
  var ACTIVE_RADIUS = 2;     // 5x5 = 600m x 600m active streamed radius around player

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function hash2(x, z, seed) {
    var n = Math.sin(x * 127.1 + z * 311.7 + (seed || 0) * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  /* ==================== DETERMINISTIC REALM WATER, ROADS, BRIDGES & VOLCANOS ==================== */
  function getCreekCenterX(z, realmIdx) {
    if (realmIdx === 2) return -180 + Math.sin(z * 0.0045) * 90; // Desert canyon wadi
    if (realmIdx === 4) return -85 + Math.sin(z * 0.0065) * 75 + Math.cos(z * 0.015) * 20; // Magma river
    return -56 + Math.sin(z * 0.006) * 72 + Math.cos(z * 0.014) * 24;
  }

  function getCrossCreekZ(x, realmIdx) {
    if (realmIdx === 4) return 150 + Math.sin(x * 0.006) * 58;
    return 115 + Math.sin(x * 0.0055) * 65 + Math.cos(x * 0.013) * 20;
  }

  function getPondSpecs(realmIdx) {
    var base = [
      { x: 24,   z: 26,   r: 9.8 },
      { x: 185,  z: -85,  r: 16 },
      { x: -195, z: -135, r: 19 },
      { x: -145, z: 260,  r: 22 },
      { x: 270,  z: 215,  r: 18 },
      { x: 420,  z: -340, r: 21 }
    ];
    if (realmIdx === 2) { // Oasis pools
      return [{ x: 26, z: 28, r: 10 }, { x: 210, z: -110, r: 15 }, { x: -240, z: 160, r: 18 }];
    }
    if (realmIdx === 4) { // Magma caldera lakes
      return [{ x: 28, z: 26, r: 9 }, { x: -260, z: -120, r: 22 }, { x: 290, z: 220, r: 24 }];
    }
    return base.map(function (p, i) {
      return {
        x: p.x + ((realmIdx * 37 + i * 19) % 28) - 14,
        z: p.z + ((realmIdx * 23 + i * 31) % 28) - 14,
        r: p.r
      };
    });
  }

  function getVolcanoSpecs(realmIdx) {
    if (realmIdx !== 4) return [];
    return [
      { x: 0,    z: -165, r: 92,  height: 54, craterR: 22 },
      { x: -390, z: 250,  r: 112, height: 64, craterR: 26 },
      { x: 430,  z: -310, r: 105, height: 58, craterR: 24 },
      { x: 480,  z: 380,  r: 95,  height: 50, craterR: 20 }
    ];
  }

  function getPoiSpecs(realmIdx) {
    if (realmIdx === 0) {
      return [
        { id: 'haven',       name: 'Sunlit Haven',      kind: 'village',     x: 0,    z: 0,    r: 25, waystone: true },
        { id: 'millbrook',   name: 'Millbrook Hamlet',  kind: 'hamlet',      x: -260, z: 180,  r: 20, waystone: true },
        { id: 'eastwatch',   name: 'Eastwatch Citadel', kind: 'castle_city', x: 195,  z: -215, r: 34, waystone: true, tint: '#3b82f6' },
        { id: 'briarwood',   name: 'Timber Camp',       kind: 'camp',        x: -360, z: -290, r: 18, waystone: true },
        { id: 'stonebridge', name: 'Southbrook Inn',    kind: 'hamlet',      x: 110,  z: 330,  r: 18, waystone: true }
      ];
    }
    var rNames = [
      ['Meadow Outpost', 'Watchtower Keep', 'Ancient Grove'],
      ['Pinewatch Lodge', 'Silverpine Citadel', 'Frosttimber Tower'],
      ['Oasis Caravan', 'Sandstone Citadel', 'Sun Temple'],
      ['Glacier Bastion', 'Icewind Keep', 'Frozen Watch'],
      ['Emberhold Plaza', 'Emberhold Fortress', 'Obsidian Altar'],
      ['Mirehaven Pier', 'Boardwalk Watch', 'Bog Shrine'],
      ['Prism Sanctum', 'Amethyst Citadel', 'Crystal Forge'],
      ['Tempest Keep', 'Stormspire Citadel', 'Thunder Shrine'],
      ['Voidwatch Bastion', 'Shadow Obelisk', 'Abyssal Gate'],
      ['Starlight Atrium', 'Astral Citadel', 'Monarch Throne']
    ][realmIdx] || ['Outpost', 'Citadel', 'Shrine'];
    var hasCastle = (realmIdx === 1 || realmIdx === 2 || realmIdx === 4 || realmIdx === 6 || realmIdx === 7 || realmIdx === 9);
    var tintMap = ['#3b82f6', '#22c55e', '#f59e0b', '#38bdf8', '#ef4444', '#84cc16', '#c084fc', '#60a5fa', '#a855f7', '#ec4899'];
    return [
      { id: 'r_camp_' + realmIdx,  name: rNames[0], kind: 'outpost', x: 0,    z: 0,    r: 22, waystone: true },
      { id: 'r_tower_' + realmIdx, name: rNames[1], kind: hasCastle ? 'castle_city' : 'keep', x: 240, z: -225, r: hasCastle ? 34 : 20, waystone: true, tint: tintMap[realmIdx] || '#3b82f6' },
      { id: 'r_shrine_' + realmIdx,name: rNames[2], kind: 'hamlet',  x: -270, z: 190,  r: 20, waystone: true }
    ];
  }

  function getRaidGateSpecs(realmIdx) {
    var gates = [
      { id: 'gate_e_' + realmIdx, rank: realmIdx === 0 ? 'E-Rank' : (realmIdx < 3 ? 'D-Rank' : realmIdx < 6 ? 'C-Rank' : realmIdx < 8 ? 'B-Rank' : 'S-Rank'),
        red: (realmIdx >= 3), name: 'Crimson Gate', x: -135, z: -72, realm: realmIdx },
      { id: 'gate_b_' + realmIdx, rank: realmIdx < 2 ? 'D-Rank' : realmIdx < 5 ? 'B-Rank' : realmIdx < 8 ? 'A-Rank' : 'Monarch',
        red: true, name: 'Abyssal Dungeon Gate', x: 260, z: 165, realm: realmIdx },
      { id: 'gate_s_' + realmIdx, rank: realmIdx === 0 ? 'C-Rank' : 'S-Rank',
        red: (realmIdx % 2 === 1 || realmIdx >= 4), name: 'Boss Raid Gate', x: -340, z: 295, realm: realmIdx }
    ];
    return gates;
  }

  function getBridgeSpecs(realmIdx) {
    var cx0 = getCreekCenterX(0, realmIdx);
    var cxN = getCreekCenterX(-180, realmIdx);
    var cxS = getCreekCenterX(180, realmIdx);
    var czE = getCrossCreekZ(110, realmIdx);
    var czW = getCrossCreekZ(-220, realmIdx);
    var style = realmIdx === 4 ? 'obsidian' : realmIdx === 6 ? 'crystal' : realmIdx === 5 ? 'boardwalk' : (realmIdx === 1 || realmIdx === 3) ? 'timber' : 'stone';
    return [
      { id: 'b0', x: cx0, z: 0,    yaw: 0,           len: 20, wid: 5.4, style: style },
      { id: 'b1', x: cxN, z: -180, yaw: 0.08,        len: 20, wid: 5.2, style: style },
      { id: 'b2', x: cxS, z: 180,  yaw: -0.06,       len: 20, wid: 5.2, style: style },
      { id: 'b3', x: 110, z: czE,  yaw: Math.PI / 2, len: 20, wid: 5.4, style: style },
      { id: 'b4', x: -220,z: czW,  yaw: Math.PI / 2, len: 20, wid: 5.2, style: style }
    ];
  }

  function getBridgeDeckElevation(x, z, realmIdx) {
    var bridges = getBridgeSpecs(realmIdx);
    for (var i = 0; i < bridges.length; i++) {
      var b = bridges[i];
      var dx = x - b.x, dz = z - b.z;
      var cy = Math.cos(-b.yaw), sy = Math.sin(-b.yaw);
      var lx = dx * cy - dz * sy;
      var lz = dx * sy + dz * cy;
      var halfL = b.len * 0.5;
      var halfW = b.wid * 0.5;
      if (Math.abs(lx) <= halfL + 1.5 && Math.abs(lz) <= halfW + 0.4) {
        var spanT = clamp(1 - Math.abs(lx) / halfL, 0, 1);
        var arch = Math.sin(spanT * Math.PI * 0.5) * 1.15;
        return { onBridge: true, y: 0.35 + arch, blend: smoothstep(halfL + 1.5, halfL - 0.5, Math.abs(lx)) };
      }
    }
    return null;
  }

  function getTerrainHeight(x, z, realmIdx) {
    var r = realmIdx !== undefined ? realmIdx : 0;
    // Macro rolling landscape + high ridges far out
    var h = Math.sin(x * 0.018 + r) * Math.cos(z * 0.017 - r * 0.5) * 5.2
          + Math.sin((x + z) * 0.0085 + r * 0.4) * 6.8
          + Math.cos(x * 0.055) * Math.sin(z * 0.052) * 1.25;

    if (r === 2) { // Wind-swept dunes
      h = Math.sin(x * 0.03 + z * 0.012) * 3.8 + Math.cos(z * 0.04) * 2.1 + Math.sin(x * 0.009) * 5.5;
    } else if (r === 3 || r === 7) { // Peaks & Stormspire cliffs
      h = h * 1.55 + Math.max(0, Math.sin(x * 0.025) * Math.cos(z * 0.025)) * 12.0;
    } else if (r === 5) { // Low marshlands
      h = h * 0.45 - 0.2;
    } else if (r === 8 || r === 9) { // Voidrift terraces & Astral plateau
      h = Math.round((h * 0.8) / 2.2) * 2.2 + Math.sin(x * 0.05) * 0.35;
    }

    // Volcanos in Ashen Caldera (Realm 4)
    var vols = getVolcanoSpecs(r);
    for (var vi = 0; vi < vols.length; vi++) {
      var vol = vols[vi];
      var vd = Math.hypot(x - vol.x, z - vol.z);
      if (vd < vol.r) {
        var slope = Math.pow(1 - vd / vol.r, 1.35) * vol.height;
        if (vd < vol.craterR) {
          var crT = smoothstep(0, vol.craterR, vd);
          var craterFloor = vol.height * 0.32;
          slope = craterFloor * (1 - crT) + slope * crT;
        }
        h = Math.max(h, slope);
      }
    }

    // Carve main creek & cross creek (skip near spawn plaza 0,0)
    var distSpawn = Math.hypot(x, z);
    if (distSpawn > 28) {
      var cX = getCreekCenterX(z, r);
      var cdx = Math.abs(x - cX);
      if (cdx < 10.5) {
        var cf = 1 - smoothstep(3.5, 10.5, cdx);
        var bed = -1.75;
        h = h * (1 - cf) + Math.min(h, bed) * cf;
      }
      var cZ = getCrossCreekZ(x, r);
      var cdz = Math.abs(z - cZ);
      if (cdz < 9.5) {
        var cf2 = 1 - smoothstep(3.2, 9.5, cdz);
        h = h * (1 - cf2) + Math.min(h, -1.65) * cf2;
      }
    }

    // Carve ponds
    var ponds = getPondSpecs(r);
    for (var pi = 0; pi < ponds.length; pi++) {
      var pd = ponds[pi];
      var dPond = Math.hypot(x - pd.x, z - pd.z);
      if (dPond < pd.r + 3.5) {
        var pf = 1 - smoothstep(pd.r * 0.52, pd.r + 3.5, dPond);
        h = h * (1 - pf) + (-1.55) * pf;
      }
    }

    // Flatten village / POI plazas AFTER water carving so every settlement sits high & dry
    var pois = getPoiSpecs(r);
    for (var p = 0; p < pois.length; p++) {
      var poi = pois[p];
      var dist = Math.hypot(x - poi.x, z - poi.z);
      if (dist < poi.r + 14) {
        var flatTarget = (poi.id === 'haven' || p === 0) ? 0.0 : (1.85 + Math.abs(Math.sin(poi.x * 0.017 + poi.z * 0.013)) * 2.1);
        var flatInner = poi.kind === 'castle_city' ? poi.r * 0.88 : poi.r * 0.78;
        var f = 1 - smoothstep(flatInner, poi.r + 14, dist);
        h = h * (1 - f) + flatTarget * f;
      }
    }

    // Keep Raid Gate plazas on dry rock pads above water level
    var gates = getRaidGateSpecs(r);
    for (var gi = 0; gi < gates.length; gi++) {
      var dg = Math.hypot(x - gates[gi].x, z - gates[gi].z);
      if (dg < 16) {
        var gf = 1 - smoothstep(8, 16, dg);
        h = h * (1 - gf) + Math.max(h, 1.2) * gf;
      }
    }

    // Elevate smoothly when walking on bridges!
    var bridge = getBridgeDeckElevation(x, z, r);
    if (bridge && bridge.onBridge) {
      h = Math.max(h, h * (1 - bridge.blend) + bridge.y * bridge.blend);
    }

    return h;
  }

  function getWaterLevel(realmIdx) {
    return realmIdx === 4 ? -0.45 : -0.35;
  }

  /* ==================== MATERIAL & TEXTURE FACTORIES ==================== */
  function createBridgeMesh(b, realmIdx) {
    var OM = global.OrganicModels;
    var PA = global.PainterlyArt;
    var grp = new THREE.Group();
    grp.position.set(b.x, 0, b.z);
    grp.rotation.y = b.yaw;

    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(3, 1) : {};
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : {};
    var deckMat, railMat;
    if (b.style === 'obsidian') {
      deckMat = OM.makePainterlyMat({ color: 0x3b2c32, map: sTex.map || null, normalMap: sTex.normalMap || null, roughness: 0.72, metalness: 0.25 });
      railMat = OM.makePainterlyMat({ color: 0xff6b2b, emissive: 0xaa3010, emissiveIntensity: 0.35, roughness: 0.5 });
    } else if (b.style === 'crystal') {
      deckMat = OM.makePainterlyMat({ color: 0x67e8f9, emissive: 0x3b82f6, emissiveIntensity: 0.28, roughness: 0.25, metalness: 0.2 });
      railMat = OM.makePainterlyMat({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.35, roughness: 0.3 });
    } else if (b.style === 'timber' || b.style === 'boardwalk') {
      deckMat = OM.makePainterlyMat({ color: 0xd8c3a6, map: tTex.map || null, normalMap: tTex.normalMap || null, roughness: 0.88 });
      railMat = deckMat;
    } else {
      deckMat = OM.makePainterlyMat({ color: 0xded9cf, map: sTex.map || null, normalMap: sTex.normalMap || null, roughness: 0.9 });
      railMat = OM.makePainterlyMat({ color: 0xb8b2a6, map: sTex.map || null, roughness: 0.92 });
    }

    // Arched bridge planks/stone span
    var segs = 12;
    var segLen = b.len / segs;
    for (var i = 0; i < segs; i++) {
      var lx = -b.len * 0.5 + (i + 0.5) * segLen;
      var t = clamp(1 - Math.abs(lx) / (b.len * 0.5), 0, 1);
      var archY = 0.32 + Math.sin(t * Math.PI * 0.5) * 1.15;
      var slope = (lx < 0 ? 1 : -1) * Math.cos(t * Math.PI * 0.5) * 0.11;
      var plank = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.12, 0.34, b.wid), deckMat);
      plank.position.set(lx, archY - 0.16, 0);
      plank.rotation.z = slope;
      plank.castShadow = true; plank.receiveShadow = true;
      grp.add(plank);

      if (i % 2 === 0) {
        [-b.wid * 0.46, b.wid * 0.46].forEach(function (pz) {
          var post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.28), railMat);
          post.position.set(lx, archY + 0.45, pz);
          post.castShadow = true;
          grp.add(post);
        });
      }
      if (i === 2 || i === segs - 3) {
        [-b.wid * 0.4, b.wid * 0.4].forEach(function (pz) {
          var pier = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 3.2, 7), deckMat);
          pier.position.set(lx, archY - 1.6, pz);
          grp.add(pier);
        });
      }
    }
    // Bridge side rails
    [-b.wid * 0.46, b.wid * 0.46].forEach(function (rz) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(b.len, 0.14, 0.18), railMat);
      rail.position.set(0, 1.45, rz);
      grp.add(rail);
    });
    return grp;
  }

  function createOreVeinMesh(tier) {
    var OM = global.OrganicModels;
    var g = new THREE.Group();
    var rockMat = OM.makePainterlyMat({ color: 0x52525b, roughness: 0.92, metalness: 0.08 });
    var ores = [
      { name: 'Copper',  color: 0xd97745, emissive: 0x6b2e12 },
      { name: 'Iron',    color: 0x94a3b8, emissive: 0x334155 },
      { name: 'Mithril', color: 0x38bdf8, emissive: 0x0369a1 },
      { name: 'Astral',  color: 0xc084fc, emissive: 0x7e22ce }
    ];
    var spec = ores[clamp(tier, 0, ores.length - 1)];
    var oreMat = OM.makePainterlyMat({
      color: spec.color, emissive: spec.emissive, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.72
    });
    var base = new THREE.Mesh(OM.sculptOrganicGeo(new THREE.DodecahedronGeometry(0.95, 1), 0.16, 2.4, tier + 1.3, 'stone'), rockMat);
    base.scale.set(1.15, 0.85, 1.0);
    base.position.y = 0.55;
    base.castShadow = true; base.receiveShadow = true;
    g.add(base);
    for (var i = 0; i < 4; i++) {
      var a = i * 1.55;
      var nug = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), oreMat);
      nug.position.set(Math.cos(a) * 0.62, 0.62 + (i % 2) * 0.3, Math.sin(a) * 0.56);
      nug.rotation.set(a, a * 0.7, 0);
      nug.castShadow = true;
      g.add(nug);
    }
    return { group: g, tierName: spec.name };
  }

  function createRaidGateMesh(gate) {
    var OM = global.OrganicModels;
    var PA = global.PainterlyArt;
    var g = new THREE.Group();
    g.position.set(gate.x, getTerrainHeight(gate.x, gate.z, gate.realm), gate.z);

    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(2, 2) : {};
    var pillarMat = OM.makePainterlyMat({
      color: gate.red ? 0x5c2b2e : 0x3b4860,
      map: sTex.map || null, normalMap: sTex.normalMap || null, roughness: 0.88
    });
    var gateColor = gate.red ? '#ff3b3b' : '#38bdf8';
    var vTex = PA ? PA.makePortalVortexTexture(gateColor) : null;

    var archPts = [];
    for (var i = 0; i <= 14; i++) {
      var a = (i / 14) * Math.PI;
      archPts.push(new THREE.Vector3(-Math.cos(a) * 2.1, 0.3 + Math.sin(a) * 3.8, 0));
    }
    var archGeo = OM.buildVariableTube(archPts, function (u) { return 0.42 + Math.sin(u * Math.PI) * 0.14; }, 16, 8);
    var arch = new THREE.Mesh(archGeo, pillarMat);
    arch.castShadow = true;
    g.add(arch);

    var vortex = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 24),
      new THREE.MeshBasicMaterial({ map: vTex, color: vTex ? 0xffffff : (gate.red ? 0xff4040 : 0x38bdf8), transparent: true, opacity: 0.88, side: THREE.DoubleSide })
    );
    vortex.position.y = 2.25;
    g.add(vortex);

    var ring = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.55, 24),
      new THREE.MeshBasicMaterial({ color: gate.red ? 0xff4444 : 0x38bdf8, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    g.userData.vortex = vortex;
    return g;
  }

  /* ==================== CHUNK STREAMER & BIOME WORLD MANAGER ==================== */
  function createStreamedWorld(worldGroup, realm, deps) {
    var OM = global.OrganicModels;
    var PA = global.PainterlyArt;
    var rIdx = realm.id;
    var chunks = new Map();

    // Shared instanced geometries & materials for this realm
    var tTex = PA ? PA.makeTerrainTextures(realm) : {};
    var groundMat = OM.makePainterlyMat({
      color: 0xffffff,
      map: tTex.map || null,
      normalMap: tTex.normalMap || null,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: tTex.roughnessMap || null,
      roughness: tTex.roughnessMap ? 1.0 : 0.94,
      envMapIntensity: 0.55,
      vertexColors: true
    });

    var barkTex = PA ? PA.makeBarkTexture(realm.trunk) : {};
    var barkMat = OM.makePainterlyMat({ color: 0xffffff, map: barkTex.map || null, normalMap: barkTex.normalMap || null, roughness: 0.92 });
    var leafAlpha = PA && PA.makeLeafBranchAlphaTexture ? PA.makeLeafBranchAlphaTexture(realm.tree, realm.accent) : null;
    var canopyMat = OM.makePainterlyMat({
      color: 0xffffff,
      map: leafAlpha || null,
      alphaTest: leafAlpha ? 0.36 : 0,
      roughness: 0.84,
      side: leafAlpha ? THREE.DoubleSide : THREE.FrontSide
    });
    var bushMat = OM.makePainterlyMat({ color: new THREE.Color(realm.tree).multiplyScalar(1.05), map: leafAlpha || null, alphaTest: leafAlpha ? 0.32 : 0, roughness: 0.88, side: THREE.DoubleSide });
    var rockMat = OM.makePainterlyMat({ color: realm.groundAlt || '#5b5954', roughness: 0.92, metalness: 0.06 });
    var grassTex = PA && PA.makeGrassTuftTexture ? PA.makeGrassTuftTexture(realm.ground, realm.accent) : null;
    var tuftMat = new THREE.MeshLambertMaterial({ map: grassTex, alphaTest: 0.35, side: THREE.DoubleSide });
    if (deps && deps.grassUniforms) {
      tuftMat.onBeforeCompile = function (shader) {
        shader.uniforms.uTime = deps.grassUniforms.uTime;
        shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n  float wp = 0.0;\n  #ifdef USE_INSTANCING\n  wp = instanceMatrix[3][0] * 0.4 + instanceMatrix[3][2] * 0.35;\n  #endif\n  transformed.x += sin(uTime * 1.9 + wp) * 0.14 * uv.y;'
        );
      };
    }

    // Reflective water / magma surface material
    var waterCol = rIdx === 4 ? 0xd93814 : (rIdx === 3 ? 0x99d6f2 : (rIdx === 5 ? 0x2b4032 : (rIdx === 8 ? 0x3b185f : (rIdx === 9 ? 0x1b2654 : 0x284e57))));
    var waterMat = new THREE.MeshStandardMaterial({
      color: waterCol,
      normalMap: PA && PA.makeWaterNormalMap ? PA.makeWaterNormalMap() : null,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: rIdx === 3 ? 0.06 : 0.12,
      metalness: rIdx === 3 ? 0.38 : 0.25,
      emissive: rIdx === 4 ? 0xff4500 : (rIdx === 6 ? 0x3b82f6 : (rIdx === 8 ? 0x7e22ce : 0x000000)),
      emissiveIntensity: rIdx === 4 ? 0.85 : (rIdx === 6 || rIdx === 8 ? 0.28 : 0),
      transparent: rIdx !== 4,
      opacity: rIdx === 4 ? 1.0 : 0.86
    });

    // Build shared reusable low-poly geometries for instancing (bushes, logs, rocks, tufts)
    var bushGeo = new THREE.IcosahedronGeometry(0.95, 1);
    var rockGeo = OM.sculptOrganicGeo(new THREE.DodecahedronGeometry(1.1, 1), 0.18, 2.2, rIdx + 3.1, 'stone');
    var logGeo = new THREE.CylinderGeometry(0.32, 0.38, 4.2, 7);
    logGeo.rotateZ(Math.PI / 2);
    var tuftGeo = deps && deps.buildTuftGeo ? deps.buildTuftGeo() : new THREE.PlaneGeometry(0.8, 0.8);

    // Macro Distant Horizon Silhouettes (Volcanos, Castle Towers, Crystal Spires, Void Monoliths, Astral Columns)
    var macroGroup = new THREE.Group();
    worldGroup.add(macroGroup);
    buildMacroRealmLandmarks(macroGroup, realm, OM, PA);

    // Active global interactives tracked across chunks
    var activeChunkTrees = [];
    var activeChunkOres = [];
    var activeRaidGates = [];
    var activeFishingSpots = [];
    var activeStations = [];
    var activeColliders = [];

    // Spawn Realm Raid Gates (visible far landmarks)
    var gateDefs = getRaidGateSpecs(rIdx);
    for (var gi = 0; gi < gateDefs.length; gi++) {
      var gm = createRaidGateMesh(gateDefs[gi]);
      worldGroup.add(gm);
      activeRaidGates.push({ def: gateDefs[gi], group: gm, cleared: false });
      activeColliders.push({ type: 'circle', x: gateDefs[gi].x - 2.15, z: gateDefs[gi].z, r: 0.7, chunkKey: '__static__' });
      activeColliders.push({ type: 'circle', x: gateDefs[gi].x + 2.15, z: gateDefs[gi].z, r: 0.7, chunkKey: '__static__' });
    }

    var treeTierNames = ['Oak', 'Silver Birch', 'Ironwood', 'Ashen Cedar', 'Astralwood'];

    function addBoxCollider(cxB, czB, halfW, halfD, chunkKey) {
      activeColliders.push({
        type: 'box',
        minX: cxB - halfW, maxX: cxB + halfW,
        minZ: czB - halfD, maxZ: czB + halfD,
        chunkKey: chunkKey
      });
    }

    function addStallStation(cg, stallCfg, chunkKey) {
      var sx = stallCfg.x, sz = stallCfg.z, sy = getTerrainHeight(sx, sz, rIdx);
      if (OM.buildUsableStallMesh) {
        var mesh = OM.buildUsableStallMesh({
          x: sx, y: sy, z: sz, rotY: stallCfg.rotY || 0,
          color: stallCfg.color, trim: stallCfg.trim
        });
        cg.add(mesh);
      }
      addBoxCollider(sx, sz, 1.55, 1.0, chunkKey);
      activeStations.push({
        id: stallCfg.id, kind: 'stall', subKind: stallCfg.stallKind,
        name: stallCfg.name, x: sx, y: sy, z: sz, chunkKey: chunkKey
      });
    }

    function addShrineStation(cg, id, x, z, color, chunkKey) {
      var y = getTerrainHeight(x, z, rIdx);
      var mesh = OM.buildPrayerShrine ? OM.buildPrayerShrine(x, y, z, color || '#73d4ff') : null;
      if (mesh) cg.add(mesh);
      activeColliders.push({ type: 'circle', x: x, z: z, r: 1.45, chunkKey: chunkKey });
      activeStations.push({
        id: id, kind: 'shrine', subKind: 'prayer', name: 'Prayer Shrine',
        x: x, y: y, z: z, group: mesh, chunkKey: chunkKey
      });
    }

    function addHearthStation(cg, id, x, z, chunkKey) {
      var y = getTerrainHeight(x, z, rIdx);
      var mesh = OM.buildCampfireHearth ? OM.buildCampfireHearth(x, y, z) : null;
      if (mesh) cg.add(mesh);
      activeColliders.push({ type: 'circle', x: x, z: z, r: 0.78, chunkKey: chunkKey });
      activeStations.push({
        id: id, kind: 'hearth', subKind: 'cook', name: 'Cooking Hearth',
        x: x, y: y, z: z, group: mesh, chunkKey: chunkKey
      });
    }

    function addFarmStation(cg, id, slotIdx, x, z, chunkKey) {
      var y = getTerrainHeight(x, z, rIdx);
      var mesh = OM.buildFarmSoilPlot ? OM.buildFarmSoilPlot(x, y, z) : null;
      if (mesh) cg.add(mesh);
      activeStations.push({
        id: id, kind: 'farm', subKind: 'herb', slotIdx: slotIdx, name: 'Herb Soil Patch',
        x: x, y: y, z: z, group: mesh, chunkKey: chunkKey
      });
    }

    var nextFarmSlot = 0;

    function buildChunk(cx, cz) {
      var key = cx + ',' + cz;
      if (chunks.has(key)) return;
      var cg = new THREE.Group();
      var x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE;
      var halfC = CHUNK_SIZE * 0.5;
      var minTerrainY = 999;

      // 1. 28x28 Terrain Mesh for this 120m x 120m chunk
      var segs = 28;
      var geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs);
      geo.rotateX(-Math.PI / 2);
      var pos = geo.attributes.position;
      var vCols = new Float32Array(pos.count * 3);
      var waterLv = getWaterLevel(rIdx);

      for (var i = 0; i < pos.count; i++) {
        var lx = pos.getX(i), lz = pos.getZ(i);
        var wx = x0 + lx, wz = z0 + lz;
        var wy = getTerrainHeight(wx, wz, rIdx);
        pos.setY(i, wy);
        if (wy < minTerrainY) minTerrainY = wy;

        var shade = clamp(0.84 + wy * 0.035, 0.58, 1.18);
        var cr = shade, cgC = shade, cb = shade;
        if (rIdx === 0) { cr *= 0.88; cgC *= 1.05; cb *= 0.82; }
        else if (rIdx === 4 && wy > 32) { cr = 0.85; cgC = 0.32; cb = 0.22; }
        else if (rIdx === 3 && wy > 7) { cr = 1.06; cgC = 1.10; cb = 1.16; }
        if (wy < waterLv + 0.35) { cr *= 0.72; cgC *= 0.74; cb *= 0.70; }
        vCols[i * 3] = cr; vCols[i * 3 + 1] = cgC; vCols[i * 3 + 2] = cb;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
      geo.computeVertexNormals();
      var gMesh = new THREE.Mesh(geo, groundMat);
      gMesh.position.set(x0, 0, z0);
      gMesh.receiveShadow = true;
      cg.add(gMesh);

      // 2. Water / Magma sheet if chunk dips below water level
      if (minTerrainY < waterLv + 0.2) {
        var wPlane = new THREE.Mesh(new THREE.PlaneGeometry(CHUNK_SIZE + 1, CHUNK_SIZE + 1), waterMat);
        wPlane.rotation.x = -Math.PI / 2;
        wPlane.position.set(x0, waterLv, z0);
        wPlane.receiveShadow = true;
        cg.add(wPlane);
      }

      // 3. Villages, Castle Cities, Windmills, Stalls, Shrines & Farm Plots
      var pois = getPoiSpecs(rIdx);
      for (var p = 0; p < pois.length; p++) {
        var poi = pois[p];
        if (Math.abs(poi.x - x0) <= halfC && Math.abs(poi.z - z0) <= halfC) {
          var py = getTerrainHeight(poi.x, poi.z, rIdx);
          if (poi.waystone && OM.buildOrganicPortal) {
            var stoneP = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 3.4, 7), rockMat);
            stoneP.position.set(poi.x + 8.5, py + 1.6, poi.z + 5.5);
            stoneP.castShadow = true;
            var runeRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.55, 0.07, 6, 16),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
            );
            runeRing.position.set(poi.x + 8.5, py + 3.4, poi.z + 5.5);
            cg.add(stoneP, runeRing);
            activeColliders.push({ type: 'circle', x: poi.x + 8.5, z: poi.z + 5.5, r: 0.72, chunkKey: key });
          }

          if (rIdx === 0 && p === 0) {
            // Central Sunlit Haven Stalls, Prayer Shrine, Hearth & Farm Beds (cleanly outside central walkways)
            addStallStation(cg, { id: 'st_haven_angler', stallKind: 'angler', name: 'Haven Angler & Tackle Stall', x: -10.5, z: 9.5, rotY: 0.45, color: '#1d4ed8', trim: '#93c5fd' }, key);
            addStallStation(cg, { id: 'st_haven_herb', stallKind: 'herbalist', name: 'Apothecary & Seed Stall', x: -14.5, z: 3.2, rotY: Math.PI / 2, color: '#15803d', trim: '#fde047' }, key);
            addStallStation(cg, { id: 'st_haven_peddler', stallKind: 'peddler', name: 'Wandering Curio Stall', x: 13.8, z: 7.8, rotY: -0.75, color: '#7e22ce', trim: '#f5d0fe' }, key);
            addShrineStation(cg, 'shrine_haven', 14.2, -5.8, '#67e8f9', key);
            addHearthStation(cg, 'hearth_haven', 2.4, -8.5, key);
            addFarmStation(cg, 'farm_haven_0', 0, -16.5, -2.5, key);
            addFarmStation(cg, 'farm_haven_1', 1, -16.5, 1.0, key);
          } else if (poi.kind === 'castle_city') {
            if (OM.buildCastleCityGroup) {
              var castleMesh = OM.buildCastleCityGroup({ x: poi.x, y: py, z: poi.z, tint: poi.tint || realm.accent });
              cg.add(castleMesh);
            }
            // Perimeter curtain wall colliders leaving South Gate [-3.5..+3.5] cleanly passable!
            addBoxCollider(poi.x, poi.z - 19.5, 20.5, 1.25, key);
            addBoxCollider(poi.x - 19.5, poi.z, 1.25, 20.5, key);
            addBoxCollider(poi.x + 19.5, poi.z, 1.25, 20.5, key);
            addBoxCollider(poi.x - 11.55, poi.z + 19.5, 8.05, 1.25, key);
            addBoxCollider(poi.x + 11.55, poi.z + 19.5, 8.05, 1.25, key);
            activeColliders.push({ type: 'circle', x: poi.x - 4.75, z: poi.z + 19.65, r: 1.9, chunkKey: key });
            activeColliders.push({ type: 'circle', x: poi.x + 4.75, z: poi.z + 19.65, r: 1.9, chunkKey: key });
            addBoxCollider(poi.x, poi.z - 10.6, 5.5, 4.2, key); // Grand Keep

            // Courtyard Stalls, Shrine, Cooking Hearth & Soil Plots
            addStallStation(cg, { id: poi.id + '_wep', stallKind: 'weapons', name: 'Citadel Arms & Temper Stall', x: poi.x + 11.2, z: poi.z - 2.5, rotY: -Math.PI / 2, color: '#a82828', trim: '#cbd5e1' }, key);
            addStallStation(cg, { id: poi.id + '_ang', stallKind: 'angler', name: 'Citadel Fishmonger Stall', x: poi.x + 11.2, z: poi.z + 5.5, rotY: -Math.PI / 2, color: '#1d4ed8', trim: '#93c5fd' }, key);
            addStallStation(cg, { id: poi.id + '_hrb', stallKind: 'herbalist', name: 'Botanical & Seed Stall', x: poi.x - 11.2, z: poi.z - 2.5, rotY: Math.PI / 2, color: '#15803d', trim: '#fde047' }, key);
            addStallStation(cg, { id: poi.id + '_ped', stallKind: 'peddler', name: 'Merchant Guild Peddler', x: poi.x - 11.2, z: poi.z + 5.5, rotY: Math.PI / 2, color: '#7e22ce', trim: '#f5d0fe' }, key);
            addShrineStation(cg, poi.id + '_shrine', poi.x, poi.z + 4.8, poi.tint || '#73d4ff', key);
            addHearthStation(cg, poi.id + '_hearth', poi.x - 5.4, poi.z + 9.2, key);
            addFarmStation(cg, poi.id + '_f0', (nextFarmSlot++) % 8, poi.x - 13.5, poi.z + 11.5, key);
            addFarmStation(cg, poi.id + '_f1', (nextFarmSlot++) % 8, poi.x - 13.5, poi.z + 14.5, key);
          } else {
            if (poi.kind === 'hamlet' || poi.kind === 'village' || poi.kind === 'outpost') {
              var c1 = OM.buildOrganicCottage(poi.x - 9, poi.z - 6, 0.45);
              c1.position.y = py;
              cg.add(c1);
              addBoxCollider(poi.x - 9, poi.z - 6, 3.2, 2.8, key);
              if (poi.kind === 'hamlet') {
                var mill = OM.buildWindmill(poi.x + 12, poi.z - 9, -0.5);
                mill.position.y = getTerrainHeight(poi.x + 12, poi.z - 9, rIdx) - 0.1;
                cg.add(mill);
                activeColliders.push({ type: 'circle', x: poi.x + 12, z: poi.z - 9, r: 2.35, chunkKey: key });
                if (deps && deps.landmarks) deps.landmarks.push({ mesh: mill, kind: 'windmill', chunkKey: key });
              }
            }
            if (poi.kind === 'keep' || poi.kind === 'outpost') {
              var wt = OM.buildStoneWatchtower(poi.x + 11, poi.z + 8, p * 0.7);
              wt.position.y = getTerrainHeight(poi.x + 11, poi.z + 8, rIdx) - 0.2;
              cg.add(wt);
              activeColliders.push({ type: 'circle', x: poi.x + 11, z: poi.z + 8, r: 2.65, chunkKey: key });
            }
            if (poi.kind === 'camp') {
              var c2 = OM.buildOrganicCottage(poi.x - 6, poi.z - 6, 0.2);
              c2.position.y = py;
              cg.add(c2);
              addBoxCollider(poi.x - 6, poi.z - 6, 3.0, 2.6, key);
            }
            // Add village Stall, Shrine, Hearth & Farm Patch in every frontier hamlet/outpost
            addStallStation(cg, { id: poi.id + '_stall', stallKind: p % 2 === 0 ? 'peddler' : 'weapons', name: poi.name + ' Supply Stall', x: poi.x - 3.5, z: poi.z + 7.5, rotY: 0.2, color: '#9a3412', trim: '#fde68a' }, key);
            addShrineStation(cg, poi.id + '_shrine', poi.x + 4.5, poi.z - 6.5, '#73d4ff', key);
            addHearthStation(cg, poi.id + '_hearth', poi.x + 1.5, poi.z + 4.5, key);
            addFarmStation(cg, poi.id + '_farm', (nextFarmSlot++) % 8, poi.x - 8.5, poi.z + 4.5, key);
          }
        }
      }

      // 4. Bridges whose center falls in this chunk
      var bridges = getBridgeSpecs(rIdx);
      for (var bi = 0; bi < bridges.length; bi++) {
        var br = bridges[bi];
        if (Math.abs(br.x - x0) <= halfC && Math.abs(br.z - z0) <= halfC) {
          cg.add(createBridgeMesh(br, rIdx));
        }
      }

      // 4b. Shoreline Fishing Spots along creeks & ponds
      var methodsOrder = ['net', 'fly', 'cage', 'harpoon', 'astral'];
      if (minTerrainY < waterLv + 0.15) {
        var spotPlaced = [];
        for (var fi = 0; fi < 22 && spotPlaced.length < 3; fi++) {
          var fx = x0 + (hash2(cx * 23 + fi, cz * 37, rIdx + 51) - 0.5) * (CHUNK_SIZE - 10);
          var fz = z0 + (hash2(cz * 29 + fi, cx * 41, rIdx + 61) - 0.5) * (CHUNK_SIZE - 10);
          var fwy = getTerrainHeight(fx, fz, rIdx);
          if (fwy > waterLv - 0.08 || fwy < waterLv - 1.35) continue;
          if (getBridgeDeckElevation(fx, fz, rIdx)) continue;
          var hasDryShore = (
            getTerrainHeight(fx + 3.4, fz, rIdx) > waterLv + 0.25 ||
            getTerrainHeight(fx - 3.4, fz, rIdx) > waterLv + 0.25 ||
            getTerrainHeight(fx, fz + 3.4, rIdx) > waterLv + 0.25 ||
            getTerrainHeight(fx, fz - 3.4, rIdx) > waterLv + 0.25
          );
          if (!hasDryShore) continue;
          var tooClose = false;
          for (var sp = 0; sp < spotPlaced.length; sp++) {
            if (Math.hypot(spotPlaced[sp].x - fx, spotPlaced[sp].z - fz) < 20) { tooClose = true; break; }
          }
          if (tooClose) continue;
          var mIdx = Math.abs(cx * 3 + cz * 5 + fi + rIdx) % 5;
          var mId = methodsOrder[mIdx];
          var spotGrp = OM.buildFishingSpotGroup ? OM.buildFishingSpotGroup(mId, fi + cx) : new THREE.Group();
          spotGrp.position.set(fx, waterLv + 0.04, fz);
          cg.add(spotGrp);
          var fObj = { id: 'fs_' + key + '_' + fi, methodId: mId, x: fx, y: waterLv, z: fz, group: spotGrp, chunkKey: key };
          spotPlaced.push(fObj);
          activeFishingSpots.push(fObj);
        }
      }
      // Guarantee accessible fishing pier spot in center creek bank chunk
      if (cx === Math.round(getCreekCenterX(-14, rIdx) / CHUNK_SIZE) && cz === 0) {
        var pierX = getCreekCenterX(-16, rIdx) - 3.8, pierZ = -16;
        var pSpot = OM.buildFishingSpotGroup ? OM.buildFishingSpotGroup('net', 77) : new THREE.Group();
        pSpot.position.set(pierX, waterLv + 0.04, pierZ);
        cg.add(pSpot);
        activeFishingSpots.push({ id: 'fs_pier_net', methodId: 'net', x: pierX, y: waterLv, z: pierZ, group: pSpot, chunkKey: key });
      }

      // Helper to check if point sits inside pond, creek, or village center
      function isClearTerrain(tx, tz) {
        var wy = getTerrainHeight(tx, tz, rIdx);
        if (wy < waterLv + 0.55) return false;
        if (rIdx === 4 && wy > 28) return false;
        for (var pi = 0; pi < pois.length; pi++) {
          if (Math.hypot(tx - pois[pi].x, tz - pois[pi].z) < pois[pi].r + 5) return false;
        }
        return true;
      }

      // 5. Trees (Choppable trees with woodTier progression)
      var treeEntries = [];
      var treeQuota = (rIdx === 2 || rIdx === 4) ? 4 : (rIdx === 1 || rIdx === 0) ? 10 : 7;
      for (var ti = 0; ti < treeQuota; ti++) {
        var h1 = hash2(cx * 31 + ti, cz * 17 - ti, rIdx + 1);
        var h2 = hash2(cz * 29 + ti, cx * 19 + ti, rIdx + 9);
        var tx = x0 + (h1 - 0.5) * (CHUNK_SIZE - 14);
        var tz = z0 + (h2 - 0.5) * (CHUNK_SIZE - 14);
        if (!isClearTerrain(tx, tz)) continue;
        var ty = getTerrainHeight(tx, tz, rIdx);
        var treeBuilt = OM.buildOrganicTree(realm, Math.abs(cx * 13 + cz * 7 + ti));
        treeBuilt.group.position.set(tx, ty, tz);
        cg.add(treeBuilt.group);
        var wTier = Math.min(4, Math.floor(rIdx * 0.45 + (h1 > 0.68 ? 1 : 0)));
        var tObj = {
          group: treeBuilt.group, pivot: treeBuilt.pivot,
          x: tx, z: tz, y: ty, hp: 3 + wTier, maxHp: 3 + wTier,
          woodTier: wTier, treeName: treeTierNames[wTier] || 'Oak',
          felled: false, fallAmt: 0, fallDir: h1 * Math.PI * 2, shake: 0, respawn: 0,
          chunkKey: key
        };
        treeEntries.push(tObj);
        activeChunkTrees.push(tObj);
      }

      // 6. Ore Veins (Mining spots: Copper / Iron / Mithril / Astral)
      var oreEntries = [];
      var oreQuota = 3;
      for (var oi = 0; oi < oreQuota; oi++) {
        var oh1 = hash2(cx * 47 + oi, cz * 53 + oi, rIdx + 33);
        var oh2 = hash2(cz * 41 - oi, cx * 61 + oi, rIdx + 44);
        var ox = x0 + (oh1 - 0.5) * (CHUNK_SIZE - 18);
        var oz = z0 + (oh2 - 0.5) * (CHUNK_SIZE - 18);
        if (!isClearTerrain(ox, oz)) continue;
        var oy = getTerrainHeight(ox, oz, rIdx);
        var oreTier = Math.min(3, Math.floor((rIdx + (oh1 > 0.72 ? 1 : 0)) / 2.6));
        var oreBuilt = createOreVeinMesh(oreTier);
        oreBuilt.group.position.set(ox, oy, oz);
        oreBuilt.group.rotation.y = oh2 * Math.PI * 2;
        cg.add(oreBuilt.group);
        var oObj = {
          kind: 'ore',
          tier: oreTier,
          tierName: oreBuilt.tierName,
          group: oreBuilt.group,
          x: ox, z: oz, y: oy,
          active: true, respawn: 0, chunkKey: key
        };
        oreEntries.push(oObj);
        activeChunkOres.push(oObj);
      }

      // 7. Instanced Bushes, Rocks (with Solid Colliders), Fallen Logs & Meadow Grass Tufts
      var dummy = new THREE.Object3D();
      var bushIM = new THREE.InstancedMesh(bushGeo, bushMat, 14);
      var rockIM = new THREE.InstancedMesh(rockGeo, rockMat, 12);
      var logIM = new THREE.InstancedMesh(logGeo, barkMat, 5);
      var tuftIM = new THREE.InstancedMesh(tuftGeo, tuftMat, 75);
      var bCnt = 0, rCnt = 0, lCnt = 0, gCnt = 0;

      for (var bi2 = 0; bi2 < 24 && bCnt < 14; bi2++) {
        var bx = x0 + (hash2(cx + bi2, cz, 5) - 0.5) * (CHUNK_SIZE - 8);
        var bz = z0 + (hash2(cz, cx + bi2, 6) - 0.5) * (CHUNK_SIZE - 8);
        if (!isClearTerrain(bx, bz)) continue;
        dummy.position.set(bx, getTerrainHeight(bx, bz, rIdx) + 0.35, bz);
        dummy.rotation.set(0, bi2 * 1.1, 0);
        var bs = 0.65 + hash2(bi2, cx, 7) * 0.75;
        dummy.scale.set(bs * 1.25, bs * 0.78, bs * 1.25);
        dummy.updateMatrix();
        bushIM.setMatrixAt(bCnt++, dummy.matrix);
      }
      bushIM.count = bCnt; bushIM.instanceMatrix.needsUpdate = true;
      cg.add(bushIM);

      for (var ri2 = 0; ri2 < 20 && rCnt < 12; ri2++) {
        var rx = x0 + (hash2(cx * 3 + ri2, cz, 11) - 0.5) * (CHUNK_SIZE - 8);
        var rz = z0 + (hash2(cz * 3, cx + ri2, 12) - 0.5) * (CHUNK_SIZE - 8);
        if (!isClearTerrain(rx, rz)) continue;
        var ry = getTerrainHeight(rx, rz, rIdx);
        dummy.position.set(rx, ry + 0.25, rz);
        dummy.rotation.set(ri2 * 0.2, ri2 * 1.7, 0);
        var rs = 0.6 + hash2(ri2, cz, 13) * 1.35;
        dummy.scale.set(rs, rs * 0.72, rs);
        dummy.updateMatrix();
        rockIM.setMatrixAt(rCnt++, dummy.matrix);
        if (rs >= 0.78) {
          activeColliders.push({ type: 'circle', x: rx, z: rz, r: rs * 0.85, chunkKey: key });
        }
      }
      rockIM.count = rCnt; rockIM.instanceMatrix.needsUpdate = true;
      cg.add(rockIM);

      for (var li2 = 0; li2 < 10 && lCnt < 5; li2++) {
        var lx2 = x0 + (hash2(cx + li2, cz * 2, 21) - 0.5) * (CHUNK_SIZE - 12);
        var lz2 = z0 + (hash2(cz + li2, cx * 2, 22) - 0.5) * (CHUNK_SIZE - 12);
        if (!isClearTerrain(lx2, lz2)) continue;
        dummy.position.set(lx2, getTerrainHeight(lx2, lz2, rIdx) + 0.22, lz2);
        dummy.rotation.set(0, hash2(li2, cx, 23) * Math.PI * 2, 0.05);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        logIM.setMatrixAt(lCnt++, dummy.matrix);
      }
      logIM.count = lCnt; logIM.instanceMatrix.needsUpdate = true;
      cg.add(logIM);

      for (var gi2 = 0; gi2 < 110 && gCnt < 75; gi2++) {
        var gx2 = x0 + (hash2(cx * 7 + gi2, cz * 5, 31) - 0.5) * (CHUNK_SIZE - 4);
        var gz2 = z0 + (hash2(cz * 7 + gi2, cx * 5, 32) - 0.5) * (CHUNK_SIZE - 4);
        var gy2 = getTerrainHeight(gx2, gz2, rIdx);
        if (gy2 < waterLv + 0.35) continue;
        dummy.position.set(gx2, gy2 - 0.04, gz2);
        dummy.rotation.set(0, (gi2 * 1.17) % 6.28, 0);
        var gs = 0.8 + (gi2 % 5) * 0.14;
        dummy.scale.set(gs, gs * (0.9 + (gi2 % 3) * 0.15), gs);
        dummy.updateMatrix();
        tuftIM.setMatrixAt(gCnt++, dummy.matrix);
      }
      tuftIM.count = gCnt; tuftIM.instanceMatrix.needsUpdate = true;
      cg.add(tuftIM);

      worldGroup.add(cg);
      chunks.set(key, { group: cg, key: key, trees: treeEntries, ores: oreEntries });
    }

    function unloadChunk(key) {
      var ch = chunks.get(key);
      if (!ch) return;
      worldGroup.remove(ch.group);
      for (var i = activeChunkTrees.length - 1; i >= 0; i--) {
        if (activeChunkTrees[i].chunkKey === key) activeChunkTrees.splice(i, 1);
      }
      for (var j = activeChunkOres.length - 1; j >= 0; j--) {
        if (activeChunkOres[j].chunkKey === key) activeChunkOres.splice(j, 1);
      }
      for (var fi = activeFishingSpots.length - 1; fi >= 0; fi--) {
        if (activeFishingSpots[fi].chunkKey === key) activeFishingSpots.splice(fi, 1);
      }
      for (var si = activeStations.length - 1; si >= 0; si--) {
        if (activeStations[si].chunkKey === key) activeStations.splice(si, 1);
      }
      for (var ci = activeColliders.length - 1; ci >= 0; ci--) {
        if (activeColliders[ci].chunkKey === key) activeColliders.splice(ci, 1);
      }
      if (deps && deps.landmarks) {
        for (var k = deps.landmarks.length - 1; k >= 0; k--) {
          if (deps.landmarks[k].chunkKey === key) deps.landmarks.splice(k, 1);
        }
      }
      chunks.delete(key);
    }

    function resolveCollision(nx, nz, radius) {
      var rad = radius || 0.55;
      var rx = nx, rz = nz;
      for (var pass = 0; pass < 2; pass++) {
        // Static chunk colliders (Walls, Buildings, Stalls, Boulders)
        for (var i = 0; i < activeColliders.length; i++) {
          var c = activeColliders[i];
          if (c.type === 'circle') {
            var dx = rx - c.x, dz = rz - c.z;
            var d2 = dx * dx + dz * dz;
            var minR = c.r + rad;
            if (d2 < minR * minR) {
              var d = Math.sqrt(d2) || 0.001;
              var push = (minR - d) / d;
              rx += dx * push;
              rz += dz * push;
            }
          } else {
            var minX = c.minX - rad, maxX = c.maxX + rad;
            var minZ = c.minZ - rad, maxZ = c.maxZ + rad;
            if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
              var penL = rx - minX, penR = maxX - rx;
              var penT = rz - minZ, penB = maxZ - rz;
              var minP = Math.min(penL, penR, penT, penB);
              if (minP === penL) rx = minX;
              else if (minP === penR) rx = maxX;
              else if (minP === penT) rz = minZ;
              else rz = maxZ;
            }
          }
        }
        // Standing Trees
        for (var ti = 0; ti < activeChunkTrees.length; ti++) {
          var tr = activeChunkTrees[ti];
          if (tr.felled) continue;
          var tdx = rx - tr.x, tdz = rz - tr.z;
          var td2 = tdx * tdx + tdz * tdz;
          var minTR = 0.68 + rad;
          if (td2 < minTR * minTR) {
            var td = Math.sqrt(td2) || 0.001;
            rx = tr.x + (tdx / td) * minTR;
            rz = tr.z + (tdz / td) * minTR;
          }
        }
        // Active Ore Veins
        for (var oi = 0; oi < activeChunkOres.length; oi++) {
          var ov = activeChunkOres[oi];
          if (!ov.active) continue;
          var odx = rx - ov.x, odz = rz - ov.z;
          var od2 = odx * odx + odz * odz;
          var minOR = 0.92 + rad;
          if (od2 < minOR * minOR) {
            var od = Math.sqrt(od2) || 0.001;
            rx = ov.x + (odx / od) * minOR;
            rz = ov.z + (odz / od) * minOR;
          }
        }
      }
      return {
        x: clamp(rx, -WORLD_HALF + 6, WORLD_HALF - 6),
        z: clamp(rz, -WORLD_HALF + 6, WORLD_HALF - 6)
      };
    }

    function addStaticCollider(col) {
      col.chunkKey = '__static__';
      activeColliders.push(col);
    }

    var lastCx = 99999, lastCz = 99999;
    function updateStreaming(px, pz, dt, animClock) {
      if (waterMat && waterMat.normalMap) {
        waterMat.normalMap.offset.x = (waterMat.normalMap.offset.x + dt * 0.03) % 1;
        waterMat.normalMap.offset.y = (waterMat.normalMap.offset.y + dt * 0.02) % 1;
      }
      for (var g = 0; g < activeRaidGates.length; g++) {
        if (activeRaidGates[g].group.userData.vortex) {
          activeRaidGates[g].group.userData.vortex.rotation.z += dt * 1.4;
        }
      }
      var clk = animClock || 0;
      for (var f = 0; f < activeFishingSpots.length; f++) {
        var fs = activeFishingSpots[f];
        if (!fs.group || !fs.group.userData) continue;
        var ud = fs.group.userData;
        var pWave = (clk * 1.6 + (ud.seed || 0)) % (Math.PI * 2);
        if (ud.ring1) {
          var s1 = 0.85 + Math.sin(pWave) * 0.25;
          ud.ring1.scale.set(s1, s1, 1);
        }
        if (ud.ring2) {
          var s2 = 0.9 + Math.cos(pWave * 0.8) * 0.22;
          ud.ring2.scale.set(s2, s2, 1);
        }
        if (ud.bobber) ud.bobber.position.y = 0.1 + Math.sin(clk * 3.8 + f) * 0.06;
      }
      for (var s = 0; s < activeStations.length; s++) {
        var st = activeStations[s];
        if (!st.group || !st.group.userData) continue;
        if (st.group.userData.orb) {
          st.group.userData.orb.rotation.y += dt * 1.4;
          st.group.userData.orb.position.y = 2.38 + Math.sin(clk * 2.4 + s) * 0.09;
        }
        if (st.group.userData.flame) {
          var sc = 0.9 + Math.sin(clk * 11 + s * 2) * 0.18;
          st.group.userData.flame.scale.set(1, sc, 1);
        }
      }

      var cx = Math.round(px / CHUNK_SIZE);
      var cz = Math.round(pz / CHUNK_SIZE);
      if (cx === lastCx && cz === lastCz) return;
      lastCx = cx; lastCz = cz;

      var needed = new Set();
      for (var dx = -ACTIVE_RADIUS; dx <= ACTIVE_RADIUS; dx++) {
        for (var dz = -ACTIVE_RADIUS; dz <= ACTIVE_RADIUS; dz++) {
          var ncx = cx + dx, ncz = cz + dz;
          var k = ncx + ',' + ncz;
          needed.add(k);
          if (!chunks.has(k)) buildChunk(ncx, ncz);
        }
      }
      chunks.forEach(function (_, k) {
        if (!needed.has(k)) unloadChunk(k);
      });
    }

    updateStreaming(0, 0, 0.016, 0);

    return {
      updateStreaming: updateStreaming,
      activeChunkTrees: activeChunkTrees,
      activeChunkOres: activeChunkOres,
      activeRaidGates: activeRaidGates,
      activeFishingSpots: activeFishingSpots,
      activeStations: activeStations,
      activeColliders: activeColliders,
      resolveCollision: resolveCollision,
      addStaticCollider: addStaticCollider,
      pois: getPoiSpecs(rIdx),
      bridges: getBridgeSpecs(rIdx)
    };
  }

  /* ==================== BIOME-SPECIFIC MACRO LANDMARKS (VOLCANOS, SPIRES, MONOLITHS) ==================== */
  function buildMacroRealmLandmarks(group, realm, OM, PA) {
    var r = realm.id;
    // 360 distant horizon ridge
    var mtnGeo = new THREE.CylinderGeometry(1180, 1340, 150, 64, 3, true);
    var mPos = mtnGeo.attributes.position;
    for (var mi = 0; mi < mPos.count; mi++) {
      var mx = mPos.getX(mi), my = mPos.getY(mi), mz = mPos.getZ(mi);
      if (my > -30) {
        var ang = Math.atan2(mz, mx);
        var peak = Math.sin(ang * 6 + r) * 58 + Math.cos(ang * 13 - r * 2) * 32 + Math.sin(ang * 27) * 16;
        mPos.setY(mi, my + peak * ((my + 75) / 150));
      }
    }
    mtnGeo.computeVertexNormals();
    var mtnMat = OM.makePainterlyMat({
      color: new THREE.Color(realm.fog).lerp(new THREE.Color(realm.groundAlt || realm.ground), 0.35),
      roughness: 0.96, side: THREE.DoubleSide
    });
    var mtn = new THREE.Mesh(mtnGeo, mtnMat);
    mtn.position.y = 34;
    group.add(mtn);

    // Realm-matched fantastical landmarks representing each realm name
    if (r === 4) { // Ashen Caldera: glowing magma pools atop volcanic calderas!
      var vols = getVolcanoSpecs(r);
      var lavaGlowMat = new THREE.MeshBasicMaterial({ color: 0xff4d00, side: THREE.DoubleSide });
      var rimGlowMat = OM.makePainterlyMat({ color: 0xff6b2b, emissive: 0xff3000, emissiveIntensity: 0.95, roughness: 0.5 });
      for (var vi = 0; vi < vols.length; vi++) {
        var v = vols[vi];
        var pool = new THREE.Mesh(new THREE.CircleGeometry(v.craterR * 0.92, 24), lavaGlowMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(v.x, v.height * 0.38, v.z);
        var plume = new THREE.Mesh(new THREE.CylinderGeometry(8, v.craterR * 0.7, 45, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
        plume.position.set(v.x, v.height * 0.58 + 18, v.z);
        var glowRing = new THREE.Mesh(new THREE.TorusGeometry(v.craterR * 0.85, 1.4, 8, 24), rimGlowMat);
        glowRing.rotation.x = Math.PI / 2;
        glowRing.position.set(v.x, v.height * 0.88, v.z);
        group.add(pool, plume, glowRing);
      }
    } else if (r === 3 || r === 6 || r === 7 || r === 8 || r === 9) {
      // Crystal Spires, Ice Glaciers, Lightning Spires, Floating Void Monoliths, Astral Colonnades
      var col = r === 3 ? 0x99e2ff : r === 6 ? 0xc084fc : r === 7 ? 0x38bdf8 : r === 8 ? 0x6b21a8 : 0xfde047;
      var spireMat = OM.makePainterlyMat({
        color: col, emissive: col, emissiveIntensity: r === 3 ? 0.18 : 0.45, roughness: 0.22, metalness: 0.35
      });
      for (var si = 0; si < 24; si++) {
        var sa = (si / 24) * Math.PI * 2 + r * 0.4;
        var sr = 85 + (si % 5) * 145;
        var sx = Math.cos(sa) * sr, sz = Math.sin(sa) * sr;
        var sy = getTerrainHeight(sx, sz, r);
        var h = 18 + (si % 4) * 11;
        var spire = new THREE.Mesh(new THREE.ConeGeometry(3.2 + (si % 3), h, r === 9 ? 8 : 5), spireMat);
        spire.position.set(sx, sy + (r === 8 ? h * 0.65 + 14 : h * 0.45), sz);
        if (r === 8 || r === 6) spire.rotation.z = ((si % 3) - 1) * 0.16;
        group.add(spire);
      }
    }
  }

  /* ==================== PAINTERLY OVERHEAD WORLD MAP RENDERER ==================== */
  function renderWorldMapCanvas(canvas, realmIdx, px, pz, pyaw, activeQuests) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    ctx.fillStyle = realmIdx === 4 ? '#2b1917' : realmIdx === 3 ? '#c8dceb' : realmIdx === 2 ? '#c79c59' : realmIdx >= 6 ? '#1c1836' : '#3d542d';
    ctx.fillRect(0, 0, w, h);

    function toMap(wx, wz) {
      return [((wx + WORLD_HALF) / (WORLD_HALF * 2)) * w, ((wz + WORLD_HALF) / (WORLD_HALF * 2)) * h];
    }

    // Terrain contour grid sampling (64x64 quick contour)
    var step = 8;
    for (var y = 0; y < h; y += step) {
      for (var x = 0; x < w; x += step) {
        var wx = (x / w) * (WORLD_HALF * 2) - WORLD_HALF;
        var wz = (y / h) * (WORLD_HALF * 2) - WORLD_HALF;
        var elev = getTerrainHeight(wx, wz, realmIdx);
        var wl = getWaterLevel(realmIdx);
        if (elev < wl + 0.1) {
          ctx.fillStyle = realmIdx === 4 ? '#ea580c' : '#2563eb';
        } else if (realmIdx === 4 && elev > 24) {
          ctx.fillStyle = elev > 42 ? '#f97316' : '#572a24';
        } else {
          var alpha = clamp((elev + 4) / 28, 0, 0.36);
          ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(2) + ')';
        }
        ctx.fillRect(x, y, step, step);
      }
    }

    // Draw Bridges
    var bridges = getBridgeSpecs(realmIdx);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    for (var b = 0; b < bridges.length; b++) {
      var bp = toMap(bridges[b].x, bridges[b].z);
      ctx.strokeRect(bp[0] - 4, bp[1] - 4, 8, 8);
    }

    // Draw Villages / Castle Cities / POIs
    var pois = getPoiSpecs(realmIdx);
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    for (var p = 0; p < pois.length; p++) {
      var poi = pois[p];
      var mp = toMap(poi.x, poi.z);
      if (poi.kind === 'castle_city') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(mp[0] - 6, mp[1] - 5, 12, 10);
        ctx.fillRect(mp[0] - 7, mp[1] - 8, 3, 4);
        ctx.fillRect(mp[0] - 1.5, mp[1] - 8, 3, 4);
        ctx.fillRect(mp[0] + 4, mp[1] - 8, 3, 4);
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
        ctx.strokeRect(mp[0] - 6, mp[1] - 5, 12, 10);
      } else {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(mp[0], mp[1], 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.fillText(poi.name, mp[0], mp[1] + (p === 0 ? 15 : (p % 2 === 1 ? -10 : 14)));
    }

    // Draw Dungeon Raid Gates
    var gates = getRaidGateSpecs(realmIdx);
    for (var g = 0; g < gates.length; g++) {
      var gp = toMap(gates[g].x, gates[g].z);
      ctx.fillStyle = gates[g].red ? '#ef4444' : '#38bdf8';
      ctx.beginPath(); ctx.arc(gp[0], gp[1], 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe4e6';
      ctx.fillText(gates[g].rank + ' Gate', gp[0], gp[1] + (g === 0 ? -11 : -8));
    }

    // Player Position + Facing Arrow
    var pp = toMap(px, pz);
    ctx.save();
    ctx.translate(pp[0], pp[1]);
    ctx.rotate(-pyaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  global.WorldEngine = {
    WORLD_HALF: WORLD_HALF,
    CHUNK_SIZE: CHUNK_SIZE,
    getTerrainHeight: getTerrainHeight,
    getWaterLevel: getWaterLevel,
    getPoiSpecs: getPoiSpecs,
    getBridgeSpecs: getBridgeSpecs,
    getRaidGateSpecs: getRaidGateSpecs,
    createStreamedWorld: createStreamedWorld,
    renderWorldMapCanvas: renderWorldMapCanvas
  };
})(window);
