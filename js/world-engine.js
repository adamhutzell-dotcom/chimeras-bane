(function (global) {
  'use strict';

  var WORLD_HALF = 1440;     // 2,880m x 2,880m = 8.29 km^2 (~144x larger area than old 240x240)
  var CHUNK_SIZE = 120;      // 120m streamed chunks
  var TERRAIN_SEGS = 36;     // 36x36 vertices per 120m chunk (~3.33m quads, exact barycentric match)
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
    return -64 + Math.sin(z * 0.006) * 68 + Math.cos(z * 0.014) * 22;
  }

  function getCrossCreekZ(x, realmIdx) {
    if (realmIdx === 4) return 150 + Math.sin(x * 0.006) * 58;
    return 118 + Math.sin(x * 0.0055) * 62 + Math.cos(x * 0.013) * 18;
  }

  function getPondSpecs(realmIdx) {
    var base;
    if (realmIdx === 2) { // Oasis pools
      base = [{ x: 38, z: 36, r: 9.5 }, { x: 210, z: -110, r: 15 }, { x: -240, z: 160, r: 18 }];
    } else if (realmIdx === 4) { // Magma caldera lakes
      base = [{ x: 40, z: 36, r: 9.0 }, { x: -260, z: -120, r: 22 }, { x: 290, z: 220, r: 24 }];
    } else {
      var raw = [
        { x: 36,   z: 36,   r: 9.2 },
        { x: 185,  z: -85,  r: 16 },
        { x: -195, z: -135, r: 19 },
        { x: -145, z: 260,  r: 21 },
        { x: 270,  z: 215,  r: 18 },
        { x: 420,  z: -340, r: 21 }
      ];
      base = raw.map(function (p, i) {
        if (realmIdx === 0 && i === 0) return { x: 36, z: 36, r: 9.2 };
        return {
          x: p.x + ((realmIdx * 37 + i * 19) % 24) - 12,
          z: p.z + ((realmIdx * 23 + i * 31) % 24) - 12,
          r: p.r
        };
      });
    }
    // Guarantee ZERO ponds overlap ANY village, hamlet, outpost, or castle city
    var pois = getPoiSpecs(realmIdx);
    return base.filter(function (pd) {
      for (var i = 0; i < pois.length; i++) {
        var poi = pois[i];
        var minClear = poi.r + pd.r + 14;
        if (Math.hypot(pd.x - poi.x, pd.z - poi.z) < minClear) return false;
      }
      return true;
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

  var poiSpecCache = {};
  var pondSpecCache = {};
  var bridgeSpecCache = {};

  function getWaterLevel(realmIdx) {
    return realmIdx === 4 ? -0.45 : -0.35;
  }

  /* Pure continental macro land elevation (before carving creeks, ponds, or settlements) */
  function getMacroTerrainHeight(x, z, realmIdx) {
    var r = realmIdx !== undefined ? realmIdx : 0;
    var h = Math.sin(x * 0.018 + r) * Math.cos(z * 0.017 - r * 0.5) * 5.2
          + Math.sin((x + z) * 0.0085 + r * 0.4) * 6.8
          + Math.cos(x * 0.055) * Math.sin(z * 0.052) * 1.25;

    if (r === 2) { // Wind-swept dry desert dunes with oases & canyon wadi
      h = Math.sin(x * 0.03 + z * 0.012) * 3.8 + Math.cos(z * 0.04) * 2.1 + Math.sin(x * 0.009) * 5.5 + 3.8;
    } else if (r === 3 || r === 7) { // Peaks & Stormspire cliffs
      h = h * 1.55 + Math.max(0, Math.sin(x * 0.025) * Math.cos(z * 0.025)) * 12.0 + 3.4;
    } else if (r === 5) { // Sunken Marshlands — still swampy (~31% water), reduced from flooding 53%+
      h = h * 0.45 + 1.25;
    } else if (r === 8 || r === 9) { // Smooth undulating Voidrift & Astral plateaus (zero sheer cliff walls)
      var rawP = (h + 3.6) * 0.65;
      h = rawP + Math.sin(rawP * 1.4) * 0.42 + Math.sin(x * 0.03) * 0.35;
    } else {
      // Lift lush/caldera/cavern continents so rivers & lakes stand out instead of flooding ~50% of the map
      var realmLift = (r === 6) ? 3.8 : (r === 4 ? 3.45 : 3.45);
      h += realmLift;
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
    return h;
  }

  function getBridgeSpecs(realmIdx) {
    var r = realmIdx !== undefined ? realmIdx : 0;
    if (bridgeSpecCache[r]) return bridgeSpecCache[r];

    var wl = getWaterLevel(r);
    var pois = getPoiSpecs(r);
    var ponds = getPondSpecs(r);
    var style = r === 4 ? 'obsidian' : r === 6 ? 'crystal' : r === 5 ? 'boardwalk' : (r === 1 || r === 3) ? 'timber' : 'stone';
    var targets = [
      { id: 'b0', axis: 'ns', coord: -52,  wid: 5.6 },
      { id: 'b1', axis: 'ns', coord: -185, wid: 5.4 },
      { id: 'b2', axis: 'ns', coord: 185,  wid: 5.4 },
      { id: 'b3', axis: 'ew', coord: 115,  wid: 5.6 },
      { id: 'b4', axis: 'ew', coord: -195, wid: 5.4 }
    ];

    var placed = [];
    function isCrossingValid(bx, bz, yaw, len, axis) {
      // Must stay clear of settlements, ponds, the other river's confluence, and other bridges
      for (var i = 0; i < pois.length; i++) {
        if (Math.hypot(bx - pois[i].x, bz - pois[i].z) < pois[i].r + 24) return null;
      }
      for (var p = 0; p < ponds.length; p++) {
        if (Math.hypot(bx - ponds[p].x, bz - ponds[p].z) < ponds[p].r + 24) return null;
      }
      if (axis === 'ns') {
        if (Math.abs(bz - getCrossCreekZ(bx, r)) < 34) return null;
      } else {
        if (Math.abs(bx - getCreekCenterX(bz, r)) < 34) return null;
      }
      for (var k = 0; k < placed.length; k++) {
        if (Math.hypot(bx - placed[k].x, bz - placed[k].z) < 62) return null;
      }

      // Verify BOTH banks beyond the bridge ends are solid dry land (never floating in a lake or pond!)
      var cy = Math.cos(yaw), sy = Math.sin(yaw);
      var halfL = len * 0.5;
      var bankDists = [halfL + 4, halfL + 12, halfL + 22, halfL + 36];
      var leftSum = 0, rightSum = 0;
      for (var d = 0; d < bankDists.length; d++) {
        var dist = bankDists[d];
        var lx1 = bx - dist * cy, lz1 = bz + dist * sy;
        var rx1 = bx + dist * cy, rz1 = bz - dist * sy;
        // Make sure neither bank point hits either creek or any pond!
        if (Math.abs(lx1 - getCreekCenterX(lz1, r)) < 11.5 || Math.abs(rx1 - getCreekCenterX(rz1, r)) < 11.5) return null;
        if (Math.abs(lz1 - getCrossCreekZ(lx1, r)) < 10.5 || Math.abs(rz1 - getCrossCreekZ(rx1, r)) < 10.5) return null;
        for (var pp = 0; pp < ponds.length; pp++) {
          var pd = ponds[pp];
          if (Math.hypot(lx1 - pd.x, lz1 - pd.z) < pd.r + 5 || Math.hypot(rx1 - pd.x, rz1 - pd.z) < pd.r + 5) return null;
        }
        var lh = getMacroTerrainHeight(lx1, lz1, r);
        var rh = getMacroTerrainHeight(rx1, rz1, r);
        if (lh < wl + 0.55 || rh < wl + 0.55) return null;
        if (d < 2) { leftSum += lh; rightSum += rh; }
      }
      var leftH = leftSum * 0.5;
      var rightH = rightSum * 0.5;
      if (Math.abs(leftH - rightH) > 2.4) return null;
      return { leftH: leftH, rightH: rightH };
    }

    for (var ti = 0; ti < targets.length; ti++) {
      var tg = targets[ti];
      var found = null;
      for (var step = 0; step <= 28 && !found; step++) {
        var signs = step === 0 ? [0] : [1, -1];
        for (var si = 0; si < signs.length && !found; si++) {
          var c = tg.coord + signs[si] * step * 16;
          if (Math.abs(c) > 540) continue;
          var bx, bz, yaw;
          if (tg.axis === 'ns') {
            bz = c;
            bx = getCreekCenterX(bz, r);
            var dxDz = (getCreekCenterX(bz + 2, r) - getCreekCenterX(bz - 2, r)) / 4;
            yaw = Math.atan2(dxDz, 1);
          } else {
            bx = c;
            bz = getCrossCreekZ(bx, r);
            var dzDx = (getCrossCreekZ(bx + 2, r) - getCrossCreekZ(bx - 2, r)) / 4;
            yaw = Math.atan2(1, dzDx);
          }
          var banks = isCrossingValid(bx, bz, yaw, 26, tg.axis);
          if (banks) {
            var leftY = Math.max(wl + 0.92, banks.leftH + 0.05);
            var rightY = Math.max(wl + 0.92, banks.rightH + 0.05);
            found = {
              id: tg.id,
              x: +bx.toFixed(2),
              z: +bz.toFixed(2),
              yaw: yaw,
              len: 26,
              wid: tg.wid,
              style: style,
              leftY: +leftY.toFixed(3),
              rightY: +rightY.toFixed(3),
              baseY: +((leftY + rightY) * 0.5).toFixed(3),
              archH: 0.95
            };
          }
        }
      }
      if (found) placed.push(found);
    }

    bridgeSpecCache[r] = placed;
    return placed;
  }

  /* Exact Three.js Y-rotation inverse: local (lx, lz) where planks span [-len/2..+len/2] along local X */
  function worldToBridgeLocal(x, z, b) {
    var dx = x - b.x, dz = z - b.z;
    var cy = Math.cos(b.yaw), sy = Math.sin(b.yaw);
    return {
      lx: dx * cy - dz * sy,
      lz: dx * sy + dz * cy
    };
  }

  function getBridgeDeckElevation(x, z, realmIdx) {
    var bridges = getBridgeSpecs(realmIdx);
    for (var i = 0; i < bridges.length; i++) {
      var b = bridges[i];
      var loc = worldToBridgeLocal(x, z, b);
      var halfL = b.len * 0.5;
      var halfW = b.wid * 0.5;
      if (Math.abs(loc.lx) <= halfL + 1.8 && Math.abs(loc.lz) <= halfW + 0.45) {
        var u = clamp((loc.lx + halfL) / b.len, 0, 1);
        var ly = b.leftY !== undefined ? b.leftY : (b.baseY !== undefined ? b.baseY : 0.5);
        var ry = b.rightY !== undefined ? b.rightY : (b.baseY !== undefined ? b.baseY : 0.5);
        var arch = Math.sin(u * Math.PI) * (b.archH || 0.95);
        var deckY = ly * (1 - u) + ry * u + arch;
        var blend = 1 - smoothstep(halfL - 0.8, halfL + 1.8, Math.abs(loc.lx));
        return { onBridge: true, y: deckY, blend: blend, bridge: b, lx: loc.lx, lz: loc.lz };
      }
    }
    return null;
  }

  /* Pure terrain mesh ground height — rivers flow cleanly UNDER bridges, villages & towns stay strictly high & dry! */
  function getGroundHeight(x, z, realmIdx) {
    var r = realmIdx !== undefined ? realmIdx : 0;
    var wl = getWaterLevel(r);
    var h = getMacroTerrainHeight(x, z, r);

    // Compute village/town/castle water-exclusion factor (0 inside every settlement -> 1 far away)
    var pois = getPoiSpecs(r);
    var waterAllowed = 1.0;
    for (var ps = 0; ps < pois.length; ps++) {
      var spoi = pois[ps];
      var sdist = Math.hypot(x - spoi.x, z - spoi.z);
      var safeInner = spoi.r + 14;
      var safeOuter = spoi.r + 34;
      if (sdist < safeOuter) {
        waterAllowed = Math.min(waterAllowed, smoothstep(safeInner, safeOuter, sdist));
      }
    }

    // Carve main creek & cross creek with elevation-adaptive wide sloping banks (ZERO vertical canyon walls!)
    if (waterAllowed > 0.01) {
      var elevAboveW = Math.max(0, h - wl - 2.0);
      var bankOuter1 = 15.5 + Math.min(28, elevAboveW * 1.75);
      var cX = getCreekCenterX(z, r);
      var cdx = Math.abs(x - cX);
      if (cdx < bankOuter1) {
        var cf = (1 - smoothstep(3.6, bankOuter1, cdx)) * waterAllowed;
        var bed = wl - 1.35;
        h = h * (1 - cf) + Math.min(h, bed) * cf;
      }
      var elevAboveW2 = Math.max(0, h - wl - 2.0);
      var bankOuter2 = 14.5 + Math.min(28, elevAboveW2 * 1.75);
      var cZ = getCrossCreekZ(x, r);
      var cdz = Math.abs(z - cZ);
      if (cdz < bankOuter2) {
        var cf2 = (1 - smoothstep(3.4, bankOuter2, cdz)) * waterAllowed;
        h = h * (1 - cf2) + Math.min(h, wl - 1.28) * cf2;
      }
    }

    // Carve ponds with wide natural shorelines ONLY outside villages/towns/castles
    var ponds = getPondSpecs(r);
    for (var pi = 0; pi < ponds.length; pi++) {
      var pd = ponds[pi];
      var dPond = Math.hypot(x - pd.x, z - pd.z);
      var pondOuter = pd.r + 6.5 + Math.min(18, Math.max(0, h - wl - 2.0) * 1.2);
      if (dPond < pondOuter) {
        var pf = (1 - smoothstep(pd.r * 0.45, pondOuter, dPond)) * waterAllowed;
        h = h * (1 - pf) + (wl - 1.2) * pf;
      }
    }

    // Grade bridge approach embankments smoothly over 22m to match EACH bank's exact leftY/rightY!
    var bridges = getBridgeSpecs(r);
    for (var bi = 0; bi < bridges.length; bi++) {
      var b = bridges[bi];
      var loc = worldToBridgeLocal(x, z, b);
      var halfL = b.len * 0.5;
      var halfW = b.wid * 0.5;
      var absX = Math.abs(loc.lx);
      var absZ = Math.abs(loc.lz);
      if (absZ < halfW + 10.5) {
        var latF = 1 - smoothstep(halfW + 1.2, halfW + 10.5, absZ);
        if (absX < halfL - 2.6) {
          // Ensure clean open waterway right beneath the bridge arch
          var chF = (1 - smoothstep(halfL - 5.5, halfL - 2.6, absX)) * latF;
          h = h * (1 - chF) + Math.min(h, wl - 1.35) * chF;
        } else if (absX >= halfL - 2.0 && absX <= halfL + 22.0) {
          // Long, seamless approach ramp flush with this end of the bridge deck (no walls/cliffs!)
          var sideY = loc.lx < 0 ? (b.leftY !== undefined ? b.leftY : b.baseY) : (b.rightY !== undefined ? b.rightY : b.baseY);
          var rampF = (1 - smoothstep(halfL + 2.5, halfL + 22.0, absX)) * smoothstep(halfL - 2.2, halfL - 0.1, absX) * latF;
          h = h * (1 - rampF) + (sideY - 0.04) * rampF;
        }
      }
    }

    // Flatten village / town / castle plazas HIGH & DRY strictly above water level!
    for (var p = 0; p < pois.length; p++) {
      var poi = pois[p];
      var dist = Math.hypot(x - poi.x, z - poi.z);
      if (dist < poi.r + 20) {
        var flatTarget = (poi.id === 'haven' || p === 0)
          ? Math.max(0.45, wl + 0.95)
          : Math.max(wl + 2.3, 2.2 + Math.abs(Math.sin(poi.x * 0.017 + poi.z * 0.013)) * 2.1);
        var flatInner = poi.kind === 'castle_city' ? poi.r + 2.5 : poi.r + 1.5;
        var f = 1 - smoothstep(flatInner, poi.r + 20, dist);
        h = h * (1 - f) + flatTarget * f;
      }
    }

    // Keep Raid Gate plazas on dry rock pads above water level
    var gates = getRaidGateSpecs(r);
    for (var gi = 0; gi < gates.length; gi++) {
      var dg = Math.hypot(x - gates[gi].x, z - gates[gi].z);
      if (dg < 16) {
        var gf = 1 - smoothstep(8, 16, dg);
        h = h * (1 - gf) + Math.max(h, wl + 1.65) * gf;
      }
    }

    return h;
  }

  /* Exact barycentric elevation matching the rendered PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, TERRAIN_SEGS, TERRAIN_SEGS) triangles */
  function getChunkMeshGroundHeight(x, z, realmIdx) {
    var r = realmIdx !== undefined ? realmIdx : 0;
    var cx = Math.round(x / CHUNK_SIZE);
    var cz = Math.round(z / CHUNK_SIZE);
    var x0 = cx * CHUNK_SIZE;
    var z0 = cz * CHUNK_SIZE;
    var halfC = CHUNK_SIZE * 0.5;
    var cell = CHUNK_SIZE / TERRAIN_SEGS;
    var fx = clamp((x - (x0 - halfC)) / cell, 0, TERRAIN_SEGS - 1e-6);
    var fz = clamp((z - (z0 - halfC)) / cell, 0, TERRAIN_SEGS - 1e-6);
    var ix = Math.floor(fx);
    var iz = Math.floor(fz);
    var u = fx - ix;
    var v = fz - iz;
    var gx0 = x0 - halfC + ix * cell;
    var gz0 = z0 - halfC + iz * cell;
    var gx1 = gx0 + cell;
    var gz1 = gz0 + cell;
    var h01 = getGroundHeight(gx0, gz1, r);
    var h10 = getGroundHeight(gx1, gz0, r);
    if (u + v <= 1.0) {
      var h00 = getGroundHeight(gx0, gz0, r);
      return h00 + u * (h10 - h00) + v * (h01 - h00);
    }
    var h11 = getGroundHeight(gx1, gz1, r);
    return h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  }

  /* Walkable elevation (returns exact rendered triangle height, or bridge deck surface when standing on a bridge) */
  function getTerrainHeight(x, z, realmIdx) {
    var r = realmIdx !== undefined ? realmIdx : 0;
    var h = getChunkMeshGroundHeight(x, z, r);
    var bridge = getBridgeDeckElevation(x, z, r);
    if (bridge && bridge.onBridge) {
      h = Math.max(h, h * (1 - bridge.blend) + bridge.y * bridge.blend);
    }
    return h;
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

    var leftY = b.leftY !== undefined ? b.leftY : (b.baseY !== undefined ? b.baseY : 0.5);
    var rightY = b.rightY !== undefined ? b.rightY : (b.baseY !== undefined ? b.baseY : 0.5);
    var archH = b.archH || 0.95;

    function sampleBridgeY(lxVal) {
      var u = clamp((lxVal + b.len * 0.5) / b.len, 0, 1);
      return leftY * (1 - u) + rightY * u + Math.sin(u * Math.PI) * archH;
    }

    // Arched bridge planks/stone span matching getBridgeDeckElevation exactly!
    var segs = 16;
    var segLen = b.len / segs;
    for (var i = 0; i < segs; i++) {
      var lx = -b.len * 0.5 + (i + 0.5) * segLen;
      var archY = sampleBridgeY(lx);
      var dyDx = (sampleBridgeY(lx + 0.5) - sampleBridgeY(lx - 0.5));
      var slope = Math.atan2(dyDx, 1.0);
      var plank = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.16, 0.36, b.wid), deckMat);
      plank.position.set(lx, archY - 0.18, 0);
      plank.rotation.z = slope;
      plank.castShadow = true; plank.receiveShadow = true;
      grp.add(plank);

      if (i % 2 === 0 || i === segs - 1) {
        [-b.wid * 0.46, b.wid * 0.46].forEach(function (pz) {
          var post = new THREE.Mesh(new THREE.BoxGeometry(0.30, 1.12, 0.30), railMat);
          post.position.set(lx, archY + 0.48, pz);
          post.castShadow = true;
          grp.add(post);
        });
      }
      if (i === 0 || i === 4 || i === segs - 5 || i === segs - 1) {
        [-b.wid * 0.4, b.wid * 0.4].forEach(function (pz) {
          var pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.2, 0.68), deckMat);
          pier.position.set(lx, archY - 2.6, pz);
          pier.castShadow = true; pier.receiveShadow = true;
          grp.add(pier);
        });
      }
    }
    // Arched side handrails following the bridge curve cleanly
    for (var rSeg = 0; rSeg < segs; rSeg++) {
      var rlx = -b.len * 0.5 + (rSeg + 0.5) * segLen;
      var rArchY = sampleBridgeY(rlx);
      var rSlope = Math.atan2(sampleBridgeY(rlx + 0.5) - sampleBridgeY(rlx - 0.5), 1.0);
      [-b.wid * 0.46, b.wid * 0.46].forEach(function (rz) {
        var rail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.16, 0.14, 0.18), railMat);
        rail.position.set(rlx, rArchY + 0.96, rz);
        rail.rotation.z = rSlope;
        grp.add(rail);
      });
    }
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
    var rockTex = (rIdx === 0 || rIdx === 1 || rIdx === 5) && PA && PA.makeMossyRockTextures
      ? PA.makeMossyRockTextures(2, 2)
      : (PA && PA.makeRockTextures ? PA.makeRockTextures(2, 2) : (PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(2, 2) : {}));
    var rockMat = OM.makePainterlyMat({
      color: (rIdx === 4 ? 0x4b4244 : rIdx === 3 ? 0xcfd8e3 : 0xa5a29a),
      map: rockTex.map || null,
      normalMap: rockTex.normalMap || null,
      roughnessMap: rockTex.roughnessMap || null,
      roughness: rockTex.roughnessMap ? 1.0 : 0.92,
      metalness: 0.05
    });
    var grassTex = PA && PA.makeGrassTuftTexture ? PA.makeGrassTuftTexture(realm.ground, realm.accent) : null;
    var grassTint = new THREE.Color(realm.ground || '#6da34d').lerp(new THREE.Color(0xcce69c), 0.28);
    var tuftMat = new THREE.MeshStandardMaterial({
      color: grassTint,
      map: grassTex,
      alphaTest: 0.35,
      roughness: 0.92,
      metalness: 0.0,
      emissive: grassTint.clone().multiplyScalar(0.28),
      emissiveIntensity: 1.0,
      side: THREE.DoubleSide
    });
    if (deps && deps.grassUniforms) {
      tuftMat.onBeforeCompile = function (shader) {
        shader.uniforms.uTime = deps.grassUniforms.uTime;
        shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n  float wp = 0.0;\n  #ifdef USE_INSTANCING\n  wp = instanceMatrix[3][0] * 0.4 + instanceMatrix[3][2] * 0.35;\n  #endif\n  transformed.x += sin(uTime * 1.9 + wp) * 0.14 * uv.y;'
        );
      };
    }

    // Reflective water / glowing magma surface material (physical clearcoat in 4K Ultra; lightweight Standard on Fast/High mobile)
    var isUltraDesktop = (global.__cbGfxQuality === 'ultra') && !(typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 900);
    var waterCol = rIdx === 4 ? 0xd93814 : (rIdx === 3 ? 0x99d6f2 : (rIdx === 5 ? 0x2b4032 : (rIdx === 8 ? 0x3b185f : (rIdx === 9 ? 0x1b2654 : 0x1f5c6b))));
    var WaterMatCtor = (rIdx !== 4 && isUltraDesktop && THREE.MeshPhysicalMaterial) ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    var waterMatOpts = {
      color: waterCol,
      normalMap: PA && PA.makeWaterNormalMap ? PA.makeWaterNormalMap() : null,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughness: rIdx === 4 ? 0.35 : (rIdx === 3 ? 0.05 : 0.08),
      metalness: rIdx === 4 ? 0.1 : (rIdx === 3 ? 0.42 : 0.30),
      envMapIntensity: rIdx === 4 ? 0.6 : 1.5,
      emissive: rIdx === 4 ? 0xff4500 : (rIdx === 6 ? 0x3b82f6 : (rIdx === 8 ? 0x7e22ce : 0x0a2530)),
      emissiveIntensity: rIdx === 4 ? 0.92 : (rIdx === 6 || rIdx === 8 ? 0.32 : 0.14),
      transparent: rIdx !== 4,
      opacity: rIdx === 4 ? 1.0 : 0.85
    };
    if (WaterMatCtor === THREE.MeshPhysicalMaterial) {
      waterMatOpts.clearcoat = 0.92;
      waterMatOpts.clearcoatRoughness = 0.06;
      waterMatOpts.reflectivity = 0.95;
    }
    var waterMat = new WaterMatCtor(waterMatOpts);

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

      // 1. 36x36 Terrain Mesh for this 120m x 120m chunk (exact match with getChunkMeshGroundHeight)
      var segs = TERRAIN_SEGS;
      var geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs);
      geo.rotateX(-Math.PI / 2);
      var pos = geo.attributes.position;
      var vCols = new Float32Array(pos.count * 3);
      var waterLv = getWaterLevel(rIdx);

      for (var i = 0; i < pos.count; i++) {
        var lx = pos.getX(i), lz = pos.getZ(i);
        var wx = x0 + lx, wz = z0 + lz;
        var wy = getGroundHeight(wx, wz, rIdx);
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
          if (poi.waystone && OM.buildWaystoneMonument) {
            var wy = getTerrainHeight(poi.x + 8.5, poi.z + 5.5, rIdx);
            var mon = OM.buildWaystoneMonument(poi.x + 8.5, wy, poi.z + 5.5, realm.accent || '#38bdf8');
            cg.add(mon);
            activeColliders.push({ type: 'circle', x: poi.x + 8.5, z: poi.z + 5.5, r: 0.95, chunkKey: key });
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
            // Interior Courtyard Building colliders (NW Barracks, NE Forge Hall, SE Tavern)
            addBoxCollider(poi.x - 12.4, poi.z - 12.2, 3.8, 2.9, key);
            addBoxCollider(poi.x + 12.4, poi.z - 12.2, 4.0, 3.0, key);
            addBoxCollider(poi.x + 11.8, poi.z + 12.6, 4.6, 3.4, key);

            // Helper to spawn an enterable walk-in labeled medieval shop with an interior Shopkeeper NPC!
            var placeEnterableShop = function (sCfg) {
              if (!OM.buildEnterableShopBuilding) return;
              var sy = getTerrainHeight(sCfg.x, sCfg.z, rIdx);
              var built = OM.buildEnterableShopBuilding(Object.assign({}, sCfg, { y: sy }));
              cg.add(built.group);
              for (var ci = 0; ci < built.colliders.length; ci++) {
                var col = built.colliders[ci];
                activeColliders.push({ type: 'circle', x: col.x, z: col.z, r: col.r, chunkKey: key });
              }
              if (OM.buildAnimatedGuardOrNpc) {
                var glbUrl = sCfg.shopType === 'blacksmith' ? 'assets/cc0/village/blacksmith_npc.glb' : 'assets/cc0/village/merchant_npc.glb';
                var keeper = OM.buildAnimatedGuardOrNpc(glbUrl, 1.84, built.interiorNpcPos.facingYaw);
                keeper.group.position.set(built.interiorNpcPos.x, sy + 0.08, built.interiorNpcPos.z);
                cg.add(keeper.group);
              }
              activeStations.push({
                id: sCfg.id, kind: 'stall', stallKind: sCfg.stallKind || 'peddler',
                name: sCfg.signTitle || 'Medieval Shop',
                x: built.interactPos.x, y: sy, z: built.interactPos.z,
                group: built.group, chunkKey: key
              });
            };

            // Outer Castle Town District: Bustling medieval town ring with 3 Walk-In Labeled Shops, Cottages & Watchtowers
            placeEnterableShop({ id: poi.id + '_shop_arm', shopType: 'armory', stallKind: 'weapons', signTitle: 'CITADEL ARMORY', signSub: 'Weapons · Tools · Gear', x: poi.x - 28.5, z: poi.z + 2.0, rotY: Math.PI / 2, accent: '#dc2626' });
            placeEnterableShop({ id: poi.id + '_shop_gen', shopType: 'general', stallKind: 'peddler', signTitle: 'ROYAL GENERAL STORE', signSub: 'Supplies · Gems · Trade', x: poi.x + 28.5, z: poi.z - 2.0, rotY: -Math.PI / 2, accent: '#eab308' });
            placeEnterableShop({ id: poi.id + '_shop_inn', shopType: 'tavern', stallKind: 'angler', signTitle: 'CROWN & ANCHOR INN', signSub: 'Fishing Poles · Meals', x: poi.x - 28.5, z: poi.z + 15.5, rotY: Math.PI * 0.42, accent: '#d97706' });
            var placeCastleOuter = function (mesh, bx, bz, hx, hz) {
              if (!mesh) return;
              mesh.position.y = getTerrainHeight(bx, bz, rIdx);
              cg.add(mesh);
              addBoxCollider(bx, bz, hx, hz, key);
            };
            if (OM.buildOrganicCottage) {
              [
                [poi.x - 15.5, poi.z + 29.5, 0.25], [poi.x + 15.5, poi.z + 29.5, -0.25],
                [poi.x - 26.5, poi.z + 28.0, 0.48], [poi.x + 26.5, poi.z + 28.0, -0.48],
                [poi.x + 28.5, poi.z + 14.5, -1.45], [poi.x - 28.5, poi.z - 12.5, 1.55],
                [poi.x + 28.5, poi.z - 14.5, -1.55]
              ].forEach(function (cc) {
                placeCastleOuter(OM.buildOrganicCottage(cc[0], cc[1], cc[2]), cc[0], cc[1], 3.1, 2.7);
              });
            }
            if (OM.buildTownGuildHouse) {
              placeCastleOuter(OM.buildTownGuildHouse(poi.x - 16.5, poi.z - 28.5, 0.08, 'chapel', '#2563eb'), poi.x - 16.5, poi.z - 28.5, 3.6, 4.4);
              placeCastleOuter(OM.buildTownGuildHouse(poi.x + 16.5, poi.z - 28.5, -0.1, 'apothecary', '#15803d'), poi.x + 16.5, poi.z - 28.5, 3.4, 2.9);
            }

            // Courtyard Stalls, Shrine, Cooking Hearth & Soil Plots
            addStallStation(cg, { id: poi.id + '_wep', stallKind: 'weapons', name: 'Citadel Arms & Tools Stall', x: poi.x + 11.2, z: poi.z - 2.5, rotY: -Math.PI / 2, color: '#a82828', trim: '#cbd5e1' }, key);
            addStallStation(cg, { id: poi.id + '_ang', stallKind: 'angler', name: 'Citadel Angler & Tackle', x: poi.x + 11.2, z: poi.z + 5.5, rotY: -Math.PI / 2, color: '#1d4ed8', trim: '#93c5fd' }, key);
            addStallStation(cg, { id: poi.id + '_hrb', stallKind: 'herbalist', name: 'Botanical & Seed Stall', x: poi.x - 11.2, z: poi.z - 2.5, rotY: Math.PI / 2, color: '#15803d', trim: '#fde047' }, key);
            addStallStation(cg, { id: poi.id + '_ped', stallKind: 'peddler', name: 'Merchant Guild Peddler', x: poi.x - 11.2, z: poi.z + 5.5, rotY: Math.PI / 2, color: '#7e22ce', trim: '#f5d0fe' }, key);
            addShrineStation(cg, poi.id + '_shrine', poi.x, poi.z + 4.8, poi.tint || '#73d4ff', key);
            addHearthStation(cg, poi.id + '_hearth', poi.x - 5.4, poi.z + 9.2, key);
            addFarmStation(cg, poi.id + '_f0', (nextFarmSlot++) % 8, poi.x - 13.5, poi.z + 11.5, key);
            addFarmStation(cg, poi.id + '_f1', (nextFarmSlot++) % 8, poi.x - 13.5, poi.z + 14.5, key);
          } else {
            var placeSettlementBldg = function (mesh, bx, bz, hx, hz) {
              if (!mesh) return;
              mesh.position.y = getTerrainHeight(bx, bz, rIdx);
              cg.add(mesh);
              addBoxCollider(bx, bz, hx, hz, key);
            };
            var placeVillageShop = function (sCfg) {
              if (!OM.buildEnterableShopBuilding) return;
              var sy = getTerrainHeight(sCfg.x, sCfg.z, rIdx);
              var built = OM.buildEnterableShopBuilding(Object.assign({}, sCfg, { y: sy }));
              cg.add(built.group);
              for (var ci = 0; ci < built.colliders.length; ci++) {
                var col = built.colliders[ci];
                activeColliders.push({ type: 'circle', x: col.x, z: col.z, r: col.r, chunkKey: key });
              }
              if (OM.buildAnimatedGuardOrNpc) {
                var glbUrl = sCfg.shopType === 'blacksmith' ? 'assets/cc0/village/blacksmith_npc.glb' : 'assets/cc0/village/merchant_npc.glb';
                var keeper = OM.buildAnimatedGuardOrNpc(glbUrl, 1.84, built.interiorNpcPos.facingYaw);
                keeper.group.position.set(built.interiorNpcPos.x, sy + 0.08, built.interiorNpcPos.z);
                cg.add(keeper.group);
              }
              activeStations.push({
                id: sCfg.id, kind: 'stall', stallKind: sCfg.stallKind || 'peddler',
                name: sCfg.signTitle || 'Village Shop',
                x: built.interactPos.x, y: sy, z: built.interactPos.z,
                group: built.group, chunkKey: key
              });
            };
            if (poi.kind === 'hamlet' || poi.kind === 'village') {
              // Rich 11-Building Medieval Village: 3 Walk-In Labeled Shops + Blacksmith + Chapel + 5 Houses + Windmill/Tower!
              placeVillageShop({ id: poi.id + '_inn', shopType: 'tavern', stallKind: 'angler', signTitle: 'GOLDEN FLAGON INN', signSub: 'Fishing Poles · Meals', x: poi.x - 13.5, z: poi.z - 11.5, rotY: 0.42, accent: '#f59e0b' });
              placeVillageShop({ id: poi.id + '_gen', shopType: 'general', stallKind: 'peddler', signTitle: 'GENERAL STORE', signSub: 'Bars · Runes · Sell', x: poi.x + 14.5, z: poi.z + 1.5, rotY: -Math.PI * 0.52, accent: '#eab308' });
              placeVillageShop({ id: poi.id + '_arm', shopType: 'armory', stallKind: 'weapons', signTitle: 'VILLAGE ARMORY', signSub: 'Blades · Pickaxes · Axes', x: poi.x - 15.0, z: poi.z + 7.5, rotY: Math.PI * 0.46, accent: '#dc2626' });
              if (OM.buildTownGuildHouse) {
                placeSettlementBldg(OM.buildTownGuildHouse(poi.x + 1.5, poi.z - 18.5, 0.05, 'chapel', realm.accent), poi.x + 1.5, poi.z - 18.5, 3.6, 4.4);
                placeSettlementBldg(OM.buildTownGuildHouse(poi.x - 1.5, poi.z + 20.5, Math.PI, 'apothecary', '#15803d'), poi.x - 1.5, poi.z + 20.5, 3.4, 2.9);
              }
              if (OM.buildBlacksmithHall) {
                placeSettlementBldg(OM.buildBlacksmithHall(poi.x + 13.5, poi.z - 13.5, -0.58), poi.x + 13.5, poi.z - 13.5, 4.0, 3.1);
              }
              if (OM.buildOrganicCottage) {
                [
                  [poi.x - 21.5, poi.z - 2.5, 1.45],
                  [poi.x + 11.5, poi.z + 15.5, -2.55],
                  [poi.x - 11.5, poi.z + 18.5, 2.65],
                  [poi.x + 22.5, poi.z - 6.5, -1.65],
                  [poi.x - 22.0, poi.z - 15.5, 0.65]
                ].forEach(function (vc) {
                  placeSettlementBldg(OM.buildOrganicCottage(vc[0], vc[1], vc[2]), vc[0], vc[1], 3.1, 2.8);
                });
              }
              if (poi.kind === 'hamlet' && OM.buildWindmill) {
                var mill = OM.buildWindmill(poi.x + 21.5, poi.z - 18.5, -0.5);
                mill.position.y = getTerrainHeight(poi.x + 21.5, poi.z - 18.5, rIdx) - 0.1;
                cg.add(mill);
                activeColliders.push({ type: 'circle', x: poi.x + 21.5, z: poi.z - 18.5, r: 2.35, chunkKey: key });
                if (deps && deps.landmarks) deps.landmarks.push({ mesh: mill, kind: 'windmill', chunkKey: key });
              } else if (OM.buildStoneWatchtower) {
                var vwt = OM.buildStoneWatchtower(poi.x + 20.5, poi.z + 12.5, 0.4);
                vwt.position.y = getTerrainHeight(poi.x + 20.5, poi.z + 12.5, rIdx) - 0.15;
                cg.add(vwt);
                activeColliders.push({ type: 'circle', x: poi.x + 20.5, z: poi.z + 12.5, r: 2.6, chunkKey: key });
              }
            } else if (poi.kind === 'keep' || poi.kind === 'outpost') {
              // Fortified Keep Town: Walk-in Armory, Guardhouse Barracks, Stone Forge Hall, Watchtowers & 4 Cottages
              placeVillageShop({ id: poi.id + '_arm', shopType: 'armory', stallKind: 'weapons', signTitle: 'GARRISON ARMORY', signSub: 'Weapons · Tools · Gear', x: poi.x + 14.5, z: poi.z + 1.5, rotY: -Math.PI * 0.5, accent: '#dc2626' });
              if (OM.buildTownGuildHouse) {
                placeSettlementBldg(OM.buildTownGuildHouse(poi.x - 11.5, poi.z - 10.5, 0.35, 'barracks', realm.accent), poi.x - 11.5, poi.z - 10.5, 3.9, 3.0);
              }
              if (OM.buildBlacksmithHall) {
                placeSettlementBldg(OM.buildBlacksmithHall(poi.x + 10.5, poi.z - 12.5, -0.42), poi.x + 10.5, poi.z - 12.5, 4.1, 3.1);
              }
              if (OM.buildOrganicCottage) {
                [
                  [poi.x - 14.5, poi.z + 8.5, 1.25],
                  [poi.x - 14.5, poi.z - 1.5, 1.5],
                  [poi.x + 10.5, poi.z + 14.5, -2.5],
                  [poi.x - 6.5, poi.z + 16.5, 2.8]
                ].forEach(function (kc) {
                  placeSettlementBldg(OM.buildOrganicCottage(kc[0], kc[1], kc[2]), kc[0], kc[1], 3.1, 2.8);
                });
              }
              var wt = OM.buildStoneWatchtower(poi.x + 15.5, poi.z + 10.5, p * 0.7);
              wt.position.y = getTerrainHeight(poi.x + 15.5, poi.z + 10.5, rIdx) - 0.2;
              cg.add(wt);
              activeColliders.push({ type: 'circle', x: poi.x + 15.5, z: poi.z + 10.5, r: 2.65, chunkKey: key });
            } else if (poi.kind === 'camp') {
              placeVillageShop({ id: poi.id + '_gen', shopType: 'general', stallKind: 'peddler', signTitle: 'OUTPOST TRADING POST', signSub: 'Supplies · Sell Loot', x: poi.x + 12.5, z: poi.z + 2.5, rotY: -Math.PI * 0.5, accent: '#eab308' });
              if (OM.buildOrganicCottage) {
                placeSettlementBldg(OM.buildOrganicCottage(poi.x - 10.5, poi.z - 8.5, 0.35), poi.x - 10.5, poi.z - 8.5, 3.1, 2.7);
                placeSettlementBldg(OM.buildOrganicCottage(poi.x - 11.5, poi.z + 7.5, 1.3), poi.x - 11.5, poi.z + 7.5, 3.1, 2.7);
              }
              if (OM.buildTownGuildHouse) {
                placeSettlementBldg(OM.buildTownGuildHouse(poi.x + 9.5, poi.z - 9.5, -0.4, 'apothecary', realm.accent), poi.x + 9.5, poi.z - 9.5, 3.4, 2.8);
              }
            }
            // Add village Stall, Shrine, Hearth & Farm Patch in every frontier hamlet/outpost
            addStallStation(cg, { id: poi.id + '_stall', stallKind: p % 2 === 0 ? 'peddler' : 'weapons', name: poi.name + ' Supply Stall', x: poi.x - 3.5, z: poi.z + 7.5, rotY: 0.2, color: '#9a3412', trim: '#fde68a' }, key);
            addShrineStation(cg, poi.id + '_shrine', poi.x + 4.5, poi.z - 6.5, '#73d4ff', key);
            addHearthStation(cg, poi.id + '_hearth', poi.x + 1.5, poi.z + 4.5, key);
            addFarmStation(cg, poi.id + '_farm', (nextFarmSlot++) % 8, poi.x - 8.5, poi.z + 4.5, key);
          }
        }
      }

      // 4. Bridges whose center falls in this chunk (with side-railing guard colliders so crossing stays dry & smooth)
      var bridges = getBridgeSpecs(rIdx);
      for (var bi = 0; bi < bridges.length; bi++) {
        var br = bridges[bi];
        if (Math.abs(br.x - x0) <= halfC && Math.abs(br.z - z0) <= halfC) {
          cg.add(createBridgeMesh(br, rIdx));
          var cyB = Math.cos(br.yaw), syB = Math.sin(br.yaw);
          var railOff = br.wid * 0.5 + 0.25;
          for (var rp = -br.len * 0.44; rp <= br.len * 0.44 + 0.01; rp += 3.2) {
            [-railOff, railOff].forEach(function (rlz) {
              var wxR = br.x + rp * cyB + rlz * syB;
              var wzR = br.z - rp * syB + rlz * cyB;
              activeColliders.push({ type: 'circle', x: wxR, z: wzR, r: 0.34, chunkKey: key });
            });
          }
        }
      }

      // 4b. Abundant, easy-to-find Shoreline Fishing Spots along creeks & ponds
      var methodsOrder = ['net', 'fly', 'cage', 'harpoon', 'astral'];
      if (minTerrainY < waterLv + 0.25) {
        var spotPlaced = [];
        for (var fi = 0; fi < 36 && spotPlaced.length < 5; fi++) {
          var fx = x0 + (hash2(cx * 23 + fi, cz * 37, rIdx + 51) - 0.5) * (CHUNK_SIZE - 8);
          var fz = z0 + (hash2(cz * 29 + fi, cx * 41, rIdx + 61) - 0.5) * (CHUNK_SIZE - 8);
          var fwy = getTerrainHeight(fx, fz, rIdx);
          if (fwy > waterLv - 0.05 || fwy < waterLv - 1.55) continue;
          if (getBridgeDeckElevation(fx, fz, rIdx)) continue;
          var hasDryShore = (
            getTerrainHeight(fx + 3.8, fz, rIdx) > waterLv + 0.22 ||
            getTerrainHeight(fx - 3.8, fz, rIdx) > waterLv + 0.22 ||
            getTerrainHeight(fx, fz + 3.8, rIdx) > waterLv + 0.22 ||
            getTerrainHeight(fx, fz - 3.8, rIdx) > waterLv + 0.22
          );
          if (!hasDryShore) continue;
          var tooClose = false;
          for (var sp = 0; sp < spotPlaced.length; sp++) {
            if (Math.hypot(spotPlaced[sp].x - fx, spotPlaced[sp].z - fz) < 13.5) { tooClose = true; break; }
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
      // Guarantee accessible fishing pier spot + wooden pier in center creek bank chunk
      if (cx === Math.round(getCreekCenterX(-14, rIdx) / CHUNK_SIZE) && cz === 0) {
        var pierX = getCreekCenterX(-16, rIdx) - 3.8, pierZ = -16;
        var pSpot = OM.buildFishingSpotGroup ? OM.buildFishingSpotGroup('net', 77) : new THREE.Group();
        pSpot.position.set(pierX, waterLv + 0.04, pierZ);
        cg.add(pSpot);
        if (OM.buildWoodenPierGroup) {
          cg.add(OM.buildWoodenPierGroup(pierX - 3.6, waterLv, pierZ, Math.PI * 0.5));
        }
        activeFishingSpots.push({ id: 'fs_pier_net', methodId: 'net', x: pierX, y: waterLv, z: pierZ, group: pSpot, chunkKey: key });
      }
      // Place harbor ship, shoreline wooden pier, AND guaranteed bright fishing spots on every pond!
      if (rIdx !== 4) {
        var rPonds = getPondSpecs(rIdx);
        for (var hpi = 0; hpi < rPonds.length; hpi++) {
          var hpd = rPonds[hpi];
          if (Math.round(hpd.x / CHUNK_SIZE) !== cx || Math.round(hpd.z / CHUNK_SIZE) !== cz) continue;
          if (OM.buildWoodenPierGroup) {
            cg.add(OM.buildWoodenPierGroup(hpd.x - hpd.r * 0.78, waterLv, hpd.z, Math.PI * 0.5));
          }
          // Guarantee 2 clear shoreline fishing spots at each pond so players always see beacons nearby
          var pMeth1 = methodsOrder[hpi % 5];
          var pf1x = hpd.x - hpd.r * 0.62, pf1z = hpd.z - hpd.r * 0.35;
          var ps1 = OM.buildFishingSpotGroup ? OM.buildFishingSpotGroup(pMeth1, 200 + hpi) : new THREE.Group();
          ps1.position.set(pf1x, waterLv + 0.04, pf1z);
          cg.add(ps1);
          activeFishingSpots.push({ id: 'fs_pond_' + hpi + '_a', methodId: pMeth1, x: pf1x, y: waterLv, z: pf1z, group: ps1, chunkKey: key });

          var pMeth2 = methodsOrder[(hpi + 1) % 5];
          var pf2x = hpd.x + hpd.r * 0.58, pf2z = hpd.z + hpd.r * 0.38;
          var ps2 = OM.buildFishingSpotGroup ? OM.buildFishingSpotGroup(pMeth2, 240 + hpi) : new THREE.Group();
          ps2.position.set(pf2x, waterLv + 0.04, pf2z);
          cg.add(ps2);
          activeFishingSpots.push({ id: 'fs_pond_' + hpi + '_b', methodId: pMeth2, x: pf2x, y: waterLv, z: pf2z, group: ps2, chunkKey: key });

          if (hpd.r >= 22 && OM.buildHarborShipGroup) {
            cg.add(OM.buildHarborShipGroup(hpd.x + hpd.r * 0.2, waterLv, hpd.z + hpd.r * 0.12, hpi * 1.4 + 0.6));
          }
        }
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

      // 6. Abundant Ore Veins scattered all over the map (Copper / Iron / Mithril / Astral)
      var oreEntries = [];
      var oreTarget = 10;
      for (var oi = 0; oi < 24 && oreEntries.length < oreTarget; oi++) {
        var oh1 = hash2(cx * 47 + oi * 13, cz * 53 + oi * 7, rIdx + 33);
        var oh2 = hash2(cz * 41 - oi * 11, cx * 61 + oi * 17, rIdx + 44);
        var ox = x0 + (oh1 - 0.5) * (CHUNK_SIZE - 12);
        var oz = z0 + (oh2 - 0.5) * (CHUNK_SIZE - 12);
        if (!isClearTerrain(ox, oz)) continue;
        var tooCloseOre = false;
        for (var oe = 0; oe < oreEntries.length; oe++) {
          if (Math.hypot(oreEntries[oe].x - ox, oreEntries[oe].z - oz) < 11.5) { tooCloseOre = true; break; }
        }
        if (tooCloseOre) continue;
        var oy = getTerrainHeight(ox, oz, rIdx);
        var oreTier = Math.min(3, Math.floor((rIdx + (oh1 > 0.64 ? 1 : 0)) / 2.5));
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
      var isCompactChunk = (global.__cbGfxQuality !== 'ultra') || (typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 900);
      var gMax = isCompactChunk ? 40 : 75;
      var dummy = new THREE.Object3D();
      var bushIM = new THREE.InstancedMesh(bushGeo, bushMat, 14);
      var rockIM = new THREE.InstancedMesh(rockGeo, rockMat, 12);
      var logIM = new THREE.InstancedMesh(logGeo, barkMat, 5);
      var tuftIM = new THREE.InstancedMesh(tuftGeo, tuftMat, gMax);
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

      var gTries = isCompactChunk ? 62 : 110;
      for (var gi2 = 0; gi2 < gTries && gCnt < gMax; gi2++) {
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
      var minTR = 0.68 + rad, minTR2 = minTR * minTR;
      var minOR = 0.92 + rad, minOR2 = minOR * minOR;
      for (var pass = 0; pass < 2; pass++) {
        // Static chunk colliders (Walls, Buildings, Stalls, Boulders) with fast scalar pre-reject
        for (var i = 0; i < activeColliders.length; i++) {
          var c = activeColliders[i];
          if (c.type === 'circle') {
            var minR = c.r + rad;
            var dx = rx - c.x;
            if (dx > minR || dx < -minR) continue;
            var dz = rz - c.z;
            if (dz > minR || dz < -minR) continue;
            var d2 = dx * dx + dz * dz;
            if (d2 < minR * minR) {
              var d = Math.sqrt(d2) || 0.001;
              var push = (minR - d) / d;
              rx += dx * push;
              rz += dz * push;
            }
          } else {
            var minX = c.minX - rad, maxX = c.maxX + rad;
            if (rx <= minX || rx >= maxX) continue;
            var minZ = c.minZ - rad, maxZ = c.maxZ + rad;
            if (rz <= minZ || rz >= maxZ) continue;
            var penL = rx - minX, penR = maxX - rx;
            var penT = rz - minZ, penB = maxZ - rz;
            var minP = Math.min(penL, penR, penT, penB);
            if (minP === penL) rx = minX;
            else if (minP === penR) rx = maxX;
            else if (minP === penT) rz = minZ;
            else rz = maxZ;
          }
        }
        // Standing Trees
        for (var ti = 0; ti < activeChunkTrees.length; ti++) {
          var tr = activeChunkTrees[ti];
          if (tr.felled) continue;
          var tdx = rx - tr.x;
          if (tdx > minTR || tdx < -minTR) continue;
          var tdz = rz - tr.z;
          if (tdz > minTR || tdz < -minTR) continue;
          var td2 = tdx * tdx + tdz * tdz;
          if (td2 < minTR2) {
            var td = Math.sqrt(td2) || 0.001;
            rx = tr.x + (tdx / td) * minTR;
            rz = tr.z + (tdz / td) * minTR;
          }
        }
        // Active Ore Veins
        for (var oi = 0; oi < activeChunkOres.length; oi++) {
          var ov = activeChunkOres[oi];
          if (!ov.active) continue;
          var odx = rx - ov.x;
          if (odx > minOR || odx < -minOR) continue;
          var odz = rz - ov.z;
          if (odz > minOR || odz < -minOR) continue;
          var od2 = odx * odx + odz * odz;
          if (od2 < minOR2) {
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

    var lastCx = 99999, lastCz = 99999, lastRad = -1;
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
        if (ud.bobber) ud.bobber.position.y = 0.16 + Math.sin(clk * 3.8 + f) * 0.08;
        if (ud.fish) {
          var fAng = clk * 2.2 + (ud.seed || f) * 1.7;
          var jump = Math.max(0, Math.sin(fAng));
          ud.fish.position.x = Math.cos(fAng * 0.5) * 0.65;
          ud.fish.position.z = Math.sin(fAng * 0.5) * 0.65;
          ud.fish.position.y = 0.12 + jump * 0.92;
          ud.fish.rotation.y = -fAng * 0.5 + Math.PI * 0.5;
          ud.fish.rotation.x = -Math.cos(fAng) * 0.65;
        }
        if (ud.beacon && ud.beacon.material) {
          ud.beacon.material.opacity = 0.18 + Math.sin(clk * 2.6 + f) * 0.09;
        }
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

      var isMob = typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 900;
      var curRad = (global.__cbGfxQuality === 'ultra' && !isMob) ? ACTIVE_RADIUS : 1;
      var cx = Math.round(px / CHUNK_SIZE);
      var cz = Math.round(pz / CHUNK_SIZE);
      if (cx === lastCx && cz === lastCz && curRad === lastRad) return;
      lastCx = cx; lastCz = cz; lastRad = curRad;

      var needed = new Set();
      for (var dx = -curRad; dx <= curRad; dx++) {
        for (var dz = -curRad; dz <= curRad; dz++) {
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
    // Realm-matched fantastical landmarks representing each realm name (clean 360 HDRI horizon — no cylinder wall!)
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

  /* ==================== OVERHAULED CARTOGRAPHER TOPOGRAPHIC WORLD MAP ==================== */
  var mapOffscreen = null;
  function renderWorldMapCanvas(canvas, realmIdx, px, pz, pyaw, viewOpts) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    var opts = viewOpts || {};
    var halfSpan = clamp(opts.halfSpan || 520, 180, WORLD_HALF);
    var cx = opts.cx !== undefined ? clamp(opts.cx, -WORLD_HALF + halfSpan, WORLD_HALF - halfSpan) : clamp(px * 0.35, -WORLD_HALF + halfSpan, WORLD_HALF - halfSpan);
    var cz = opts.cz !== undefined ? clamp(opts.cz, -WORLD_HALF + halfSpan, WORLD_HALF - halfSpan) : clamp(pz * 0.35, -WORLD_HALF + halfSpan, WORLD_HALF - halfSpan);

    function toMap(wx, wz) {
      return [((wx - (cx - halfSpan)) / (halfSpan * 2)) * w, ((wz - (cz - halfSpan)) / (halfSpan * 2)) * h];
    }

    // Per-realm rich cartographic biome palette: [lowRGB, midRGB, highRGB, waterDeepRGB, waterShallowRGB]
    var palettes = {
      0: [[74, 114, 62],  [102, 140, 74], [148, 152, 114], [32, 92, 152],  [66, 146, 198]],
      1: [[46, 86, 62],   [68, 108, 76],  [118, 134, 118], [28, 82, 132],  [62, 132, 174]],
      2: [[194, 146, 84], [218, 174, 106],[172, 122, 74],  [32, 124, 146], [76, 176, 184]],
      3: [[176, 202, 224],[214, 230, 244],[244, 249, 255], [46, 108, 162], [116, 176, 214]],
      4: [[58, 44, 42],   [86, 60, 52],   [128, 72, 54],   [228, 72, 18],  [255, 148, 42]],
      5: [[56, 82, 58],   [76, 104, 72],  [104, 122, 90],  [36, 74, 62],   [64, 108, 92]],
      6: [[54, 48, 96],   [82, 70, 132],  [136, 106, 186], [42, 78, 156],  [96, 146, 226]],
      7: [[68, 84, 102],  [98, 114, 134], [148, 164, 184], [34, 76, 124],  [72, 122, 174]],
      8: [[44, 26, 66],   [72, 42, 104],  [124, 66, 164],  [92, 24, 132],  [158, 56, 206]],
      9: [[36, 44, 98],   [64, 76, 148],  [122, 138, 206], [28, 54, 128],  [82, 136, 224]]
    };
    var pal = palettes[realmIdx] || palettes[0];
    var wl = getWaterLevel(realmIdx);

    // 1. Smooth Shaded Topographic Terrain Relief (180x180 ImageData with NW hillshading & contours)
    var gridN = 180;
    if (!mapOffscreen) {
      mapOffscreen = document.createElement('canvas');
      mapOffscreen.width = gridN;
      mapOffscreen.height = gridN;
    }
    var octx = mapOffscreen.getContext('2d');
    var img = octx.createImageData(gridN, gridN);
    var data = img.data;
    var stepW = (halfSpan * 2) / gridN;
    var elevBuf = new Float32Array(gridN * gridN);
    for (var gy = 0; gy < gridN; gy++) {
      var wz = (cz - halfSpan) + (gy + 0.5) * stepW;
      for (var gx = 0; gx < gridN; gx++) {
        var wx = (cx - halfSpan) + (gx + 0.5) * stepW;
        elevBuf[gy * gridN + gx] = getGroundHeight(wx, wz, realmIdx);
      }
    }
    for (var py = 0; py < gridN; py++) {
      for (var pxI = 0; pxI < gridN; pxI++) {
        var idx = py * gridN + pxI;
        var e = elevBuf[idx];
        var eL = elevBuf[py * gridN + Math.max(0, pxI - 1)];
        var eU = elevBuf[Math.max(0, py - 1) * gridN + pxI];
        var rC, gC, bC;

        if (e < wl) {
          var depth = clamp((wl - e) / 1.4, 0, 1);
          rC = pal[4][0] * (1 - depth) + pal[3][0] * depth;
          gC = pal[4][1] * (1 - depth) + pal[3][1] * depth;
          bC = pal[4][2] * (1 - depth) + pal[3][2] * depth;
          // Subtle shoreline foam highlight
          if (depth < 0.16) {
            rC = rC * 0.72 + 235 * 0.28;
            gC = gC * 0.72 + 245 * 0.28;
            bC = bC * 0.72 + 255 * 0.28;
          }
        } else if (realmIdx === 4 && e > 36) {
          // Glowing volcano caldera rim & magma core
          var vt = clamp((e - 36) / 22, 0, 1);
          rC = 148 + vt * 107; gC = 64 + vt * 76; bC = 42 - vt * 20;
        } else {
          var t = clamp((e - wl) / 16, 0, 1);
          var lo = t < 0.5 ? pal[0] : pal[1];
          var hi = t < 0.5 ? pal[1] : pal[2];
          var lt = t < 0.5 ? (t * 2) : ((t - 0.5) * 2);
          rC = lo[0] + (hi[0] - lo[0]) * lt;
          gC = lo[1] + (hi[1] - lo[1]) * lt;
          bC = lo[2] + (hi[2] - lo[2]) * lt;

          // Directional NW sun hillshading
          var slopeX = (e - eL) / Math.max(1, stepW);
          var slopeY = (e - eU) / Math.max(1, stepW);
          var shade = clamp(1.0 + (-slopeX * 0.9 - slopeY * 0.9) * 0.52, 0.68, 1.30);
          rC *= shade; gC *= shade; bC *= shade;

          // Subtle topographic contour line every 4.5m elevation
          var modE = ((e % 4.5) + 4.5) % 4.5;
          if (modE < 0.22) {
            rC *= 0.87; gC *= 0.87; bC *= 0.87;
          }
          // Subtle shoreline sand/bank band
          if (e < wl + 0.55) {
            rC = rC * 0.82 + 194 * 0.18;
            gC = gC * 0.82 + 178 * 0.18;
            bC = bC * 0.82 + 140 * 0.18;
          }
        }
        var p4 = idx * 4;
        data[p4]     = clamp(Math.round(rC), 0, 255);
        data[p4 + 1] = clamp(Math.round(gC), 0, 255);
        data[p4 + 2] = clamp(Math.round(bC), 0, 255);
        data[p4 + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(mapOffscreen, 0, 0, w, h);

    // 2. Subtle Cartographic Coordinate Grid
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.09)';
    ctx.lineWidth = 1;
    for (var gl = 1; gl < 6; gl++) {
      var gxLine = (gl / 6) * w;
      var gyLine = (gl / 6) * h;
      ctx.beginPath(); ctx.moveTo(gxLine, 0); ctx.lineTo(gxLine, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, gyLine); ctx.lineTo(w, gyLine); ctx.stroke();
    }
    ctx.restore();

    // 3. Illustrated Roads connecting main village/outpost to surrounding settlements & bridges
    var pois = getPoiSpecs(realmIdx);
    var bridges = getBridgeSpecs(realmIdx);
    if (pois.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 224, 178, 0.55)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 5]);
      var hub = toMap(pois[0].x, pois[0].z);
      for (var rp = 1; rp < pois.length; rp++) {
        var dst = toMap(pois[rp].x, pois[rp].z);
        var midX = (hub[0] + dst[0]) * 0.5 + ((rp % 2 === 0 ? 1 : -1) * 18);
        var midY = (hub[1] + dst[1]) * 0.5 + ((rp % 2 === 0 ? -1 : 1) * 14);
        ctx.beginPath();
        ctx.moveTo(hub[0], hub[1]);
        ctx.quadraticCurveTo(midX, midY, dst[0], dst[1]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Volcano Craters (Realm 4)
    var vols = getVolcanoSpecs(realmIdx);
    for (var v = 0; v < vols.length; v++) {
      var vp = toMap(vols[v].x, vols[v].z);
      if (vp[0] < -20 || vp[0] > w + 20 || vp[1] < -20 || vp[1] > h + 20) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(vp[0], vp[1], Math.max(6, (vols[v].craterR / (halfSpan * 2)) * w), 0, Math.PI * 2);
      ctx.fillStyle = '#ff5722';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 5. Angled Bridges spanning rivers cleanly
    for (var b = 0; b < bridges.length; b++) {
      var br = bridges[b];
      var bp = toMap(br.x, br.z);
      if (bp[0] < -24 || bp[0] > w + 24 || bp[1] < -24 || bp[1] > h + 24) continue;
      var bLenPx = Math.max(14, (br.len / (halfSpan * 2)) * w * 1.15);
      var bWidPx = Math.max(5.5, (br.wid / (halfSpan * 2)) * w * 1.4);
      ctx.save();
      ctx.translate(bp[0], bp[1]);
      ctx.rotate(-br.yaw);
      ctx.fillStyle = '#e7c98f';
      ctx.strokeStyle = '#2b1b0e';
      ctx.lineWidth = 2;
      ctx.fillRect(-bLenPx * 0.5, -bWidPx * 0.5, bLenPx, bWidPx);
      ctx.strokeRect(-bLenPx * 0.5, -bWidPx * 0.5, bLenPx, bWidPx);
      ctx.restore();
    }

    // Helper for crisp pill-backed labels
    function drawMapLabel(text, lx, ly, color) {
      ctx.save();
      ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
      var tw = ctx.measureText(text).width;
      var padX = 6, boxH = 17;
      var bx = clamp(lx - tw * 0.5 - padX, 6, w - tw - padX * 2 - 6);
      var by = clamp(ly - boxH * 0.5, 6, h - boxH - 6);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.84)';
      ctx.strokeStyle = 'rgba(232, 198, 128, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw + padX * 2, boxH, 6);
      else ctx.rect(bx, by, tw + padX * 2, boxH);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = color || '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + (tw + padX * 2) * 0.5, by + boxH * 0.5 + 0.5);
      ctx.restore();
    }

    // 6. Dungeon Raid Gates (glowing portals)
    var gates = getRaidGateSpecs(realmIdx);
    for (var g = 0; g < gates.length; g++) {
      var gp = toMap(gates[g].x, gates[g].z);
      if (gp[0] < -20 || gp[0] > w + 20 || gp[1] < -20 || gp[1] > h + 20) continue;
      ctx.save();
      ctx.beginPath(); ctx.arc(gp[0], gp[1], 10, 0, Math.PI * 2);
      ctx.fillStyle = gates[g].red ? 'rgba(239,68,68,0.28)' : 'rgba(56,189,248,0.28)';
      ctx.fill();
      ctx.beginPath(); ctx.arc(gp[0], gp[1], 5.5, 0, Math.PI * 2);
      ctx.fillStyle = gates[g].red ? '#ef4444' : '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();
      drawMapLabel(gates[g].rank + ' Gate', gp[0], gp[1] - 17, gates[g].red ? '#fca5a5' : '#bae6fd');
    }

    // 6b. Named World Boss Lairs (crimson-gold crown emblems!)
    var namedBosses = (global.RpgSystems && global.RpgSystems.NAMED_WORLD_BOSSES)
      ? global.RpgSystems.NAMED_WORLD_BOSSES.filter(function (nb) { return nb.realm === realmIdx; })
      : [];
    for (var nbi = 0; nbi < namedBosses.length; nbi++) {
      var nb = namedBosses[nbi];
      var nbp = toMap(nb.x, nb.z);
      if (nbp[0] < -24 || nbp[0] > w + 24 || nbp[1] < -24 || nbp[1] > h + 24) continue;
      ctx.save();
      ctx.beginPath(); ctx.arc(nbp[0], nbp[1], 13, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(220, 38, 38, 0.34)'; ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.beginPath(); ctx.arc(nbp[0], nbp[1], 7, 0, Math.PI * 2);
      ctx.fillStyle = '#991b1b'; ctx.fill();
      ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde047'; ctx.fillText('👑', nbp[0], nbp[1] + 0.5);
      ctx.restore();
      drawMapLabel('👑 ' + nb.name.split(',')[0] + ' (Lv ' + nb.level + ')', nbp[0], nbp[1] - 18, '#fde047');
    }

    // 6c. Active Clue Scroll Dig Marker (when active clue step is a dig site in this realm)
    if (viewOpts && viewOpts.clueDig && viewOpts.clueDig.realm === realmIdx) {
      var cd = viewOpts.clueDig;
      var cdp = toMap(cd.x, cd.z);
      if (cdp[0] >= -24 && cdp[0] <= w + 24 && cdp[1] >= -24 && cdp[1] <= h + 24) {
        ctx.save();
        ctx.beginPath(); ctx.arc(cdp[0], cdp[1], 14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.34)'; ctx.fill();
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2; ctx.setLineDash([4, 3]); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cdp[0] - 6, cdp[1] - 6); ctx.lineTo(cdp[0] + 6, cdp[1] + 6);
        ctx.moveTo(cdp[0] + 6, cdp[1] - 6); ctx.lineTo(cdp[0] - 6, cdp[1] + 6);
        ctx.stroke();
        ctx.restore();
        drawMapLabel('🗺️ ' + (cd.label || 'Clue Dig X'), cdp[0], cdp[1] - 19, '#fde047');
      }
    }

    // 6d. Nearby Scattered Ore Veins (diamond ore markers)
    if (viewOpts && viewOpts.ores && viewOpts.ores.length) {
      ctx.save();
      for (var oi = 0; oi < viewOpts.ores.length; oi++) {
        var ore = viewOpts.ores[oi];
        if (!ore || ore.active === false) continue;
        var op = toMap(ore.x, ore.z);
        if (op[0] < -10 || op[0] > w + 10 || op[1] < -10 || op[1] > h + 10) continue;
        ctx.fillStyle = ore.color || '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(op[0], op[1] - 4.5);
        ctx.lineTo(op[0] + 4.2, op[1]);
        ctx.lineTo(op[0], op[1] + 4.5);
        ctx.lineTo(op[0] - 4.2, op[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6e. Highlighted Fishing Spots (bright aqua glowing beacons with gold centers)
    if (viewOpts && viewOpts.fishingSpots && viewOpts.fishingSpots.length) {
      ctx.save();
      for (var fi2 = 0; fi2 < viewOpts.fishingSpots.length; fi2++) {
        var fsp = viewOpts.fishingSpots[fi2];
        if (!fsp) continue;
        var fp = toMap(fsp.x, fsp.z);
        if (fp[0] < -14 || fp[0] > w + 14 || fp[1] < -14 || fp[1] > h + 14) continue;
        ctx.beginPath(); ctx.arc(fp[0], fp[1], 7.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.32)'; ctx.fill();
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.arc(fp[0], fp[1], 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047'; ctx.fill();
      }
      ctx.restore();
    }

    // 7. Villages, Hamlets & Walled Castle Cities
    for (var p = 0; p < pois.length; p++) {
      var poi = pois[p];
      var mp = toMap(poi.x, poi.z);
      if (mp[0] < -24 || mp[0] > w + 24 || mp[1] < -24 || mp[1] > h + 24) continue;
      ctx.save();
      if (poi.kind === 'castle_city') {
        // Soft aura + fortified battlement crest
        ctx.beginPath(); ctx.arc(mp[0], mp[1], 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)'; ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
        ctx.fillRect(mp[0] - 9, mp[1] - 6, 18, 13);
        ctx.fillRect(mp[0] - 10, mp[1] - 11, 4.5, 6);
        ctx.fillRect(mp[0] - 2.2, mp[1] - 11, 4.5, 6);
        ctx.fillRect(mp[0] + 5.5, mp[1] - 11, 4.5, 6);
        ctx.strokeRect(mp[0] - 9, mp[1] - 6, 18, 13);
        // Gate doorway
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(mp[0] - 2.5, mp[1] + 1, 5, 6);
      } else {
        // Warm golden village/waystone house emblem
        ctx.beginPath(); ctx.arc(mp[0], mp[1], 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)'; ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#1e1b18'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mp[0], mp[1] - 8);
        ctx.lineTo(mp[0] + 8, mp[1] - 1);
        ctx.lineTo(mp[0] + 6, mp[1] - 1);
        ctx.lineTo(mp[0] + 6, mp[1] + 7);
        ctx.lineTo(mp[0] - 6, mp[1] + 7);
        ctx.lineTo(mp[0] - 6, mp[1] - 1);
        ctx.lineTo(mp[0] - 8, mp[1] - 1);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      drawMapLabel(poi.name, mp[0], mp[1] + 19, poi.kind === 'castle_city' ? '#7dd3fc' : '#fde68a');
    }

    // 8. Hero Position + Directional Sight Cone
    var pp = toMap(px, pz);
    if (pp[0] >= -20 && pp[0] <= w + 20 && pp[1] >= -20 && pp[1] <= h + 20) {
      ctx.save();
      ctx.translate(pp[0], pp[1]);
      ctx.rotate(-pyaw);
      // Translucent view cone
      var coneGrad = ctx.createRadialGradient(0, 0, 2, 0, -24, 34);
      coneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
      coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 34, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.closePath();
      ctx.fill();

      // Glowing player chevron
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(7.5, 7); ctx.lineTo(0, 3.2); ctx.lineTo(-7.5, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 9. Antique Vignette Frame + Compass Rose + Dynamic Scale Bar
    var vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.38, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10, 12, 18, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Compass Rose (Top-Right)
    ctx.save();
    var rx = w - 34, ry = 34;
    ctx.beginPath(); ctx.arc(rx, ry, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 16, 28, 0.8)'; ctx.fill();
    ctx.strokeStyle = 'rgba(232, 198, 128, 0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#f87171';
    ctx.beginPath(); ctx.moveTo(rx, ry - 14); ctx.lineTo(rx + 4, ry); ctx.lineTo(rx - 4, ry); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(rx, ry + 14); ctx.lineTo(rx + 4, ry); ctx.lineTo(rx - 4, ry); ctx.closePath(); ctx.fill();
    ctx.font = '900 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a'; ctx.fillText('N', rx, ry - 15.5);
    ctx.restore();

    // Scale Bar (Bottom-Left)
    ctx.save();
    var meterSpan = halfSpan <= 320 ? 100 : (halfSpan <= 700 ? 200 : 400);
    var barPx = (meterSpan / (halfSpan * 2)) * w;
    var sx = 14, sy = h - 18;
    ctx.fillStyle = 'rgba(12, 16, 28, 0.82)';
    ctx.fillRect(sx - 4, sy - 14, barPx + 14, 22);
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + barPx, sy);
    ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 2);
    ctx.moveTo(sx + barPx, sy - 4); ctx.lineTo(sx + barPx, sy + 2);
    ctx.stroke();
    ctx.font = '800 10px system-ui, sans-serif'; ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'left'; ctx.fillText(meterSpan + 'm', sx + 2, sy - 4);
    ctx.restore();

    return { cx: cx, cz: cz, halfSpan: halfSpan, w: w, h: h };
  }

  global.WorldEngine = {
    WORLD_HALF: WORLD_HALF,
    CHUNK_SIZE: CHUNK_SIZE,
    getGroundHeight: getGroundHeight,
    getTerrainHeight: getTerrainHeight,
    getWaterLevel: getWaterLevel,
    getPoiSpecs: getPoiSpecs,
    getPondSpecs: getPondSpecs,
    getBridgeSpecs: getBridgeSpecs,
    getBridgeDeckElevation: getBridgeDeckElevation,
    getRaidGateSpecs: getRaidGateSpecs,
    createStreamedWorld: createStreamedWorld,
    renderWorldMapCanvas: renderWorldMapCanvas
  };
})(window);
