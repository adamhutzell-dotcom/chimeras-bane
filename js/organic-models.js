/* ==================== ORGANIC SCULPTED 3D MODELS ==================== */
/* ZERO top-level THREE. calls! Called only after THREE is ready. */
(function (global) {
  'use strict';

  function hash3(x, y, z, seed) {
    var n = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + (seed || 1) * 53.17) * 43758.5453;
    return n - Math.floor(n);
  }

  function fbm3(x, y, z, freq, seed) {
    var f = freq || 2.1;
    var a = Math.sin(x * f + seed) * Math.cos(y * f * 1.17 - seed * 0.7) * Math.sin(z * f * 0.91 + seed * 1.3);
    var b = Math.sin(x * f * 2.3 + y * f * 1.9 + seed * 2.1) * Math.cos(z * f * 2.5 - seed) * 0.45;
    return a + b;
  }

  function bakeVerticalAO(geo, minBrightness, maxBrightness) {
    var pos = geo.attributes.position;
    if (!pos) return geo;
    var count = pos.count;
    var minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < count; i++) {
      var y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    var span = Math.max(0.001, maxY - minY);
    var lo = minBrightness !== undefined ? minBrightness : 0.72;
    var hi = maxBrightness !== undefined ? maxBrightness : 1.04;
    var colors = new Float32Array(count * 3);
    for (var j = 0; j < count; j++) {
      var hT = (pos.getY(j) - minY) / span;
      var ao = lo + hT * (hi - lo);
      colors[j * 3] = Math.min(1.08, ao * (0.98 + hT * 0.05));
      colors[j * 3 + 1] = Math.min(1.08, ao * (0.98 + hT * 0.03));
      colors[j * 3 + 2] = Math.min(1.05, ao * (0.96 - hT * 0.04));
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  /* Sculpt vertices organically & bake soft ambient occlusion vertex tint */
  function sculptOrganicGeo(geo, amp, freq, seed, shadeMode) {
    var pos = geo.attributes.position;
    var count = pos.count;
    for (var i = 0; i < count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var n = fbm3(x, y, z, freq || 2.4, seed || 1.7);
      var len = Math.sqrt(x * x + y * y + z * z) || 1;
      var nx = x / len, ny = y / len, nz = z / len;
      var d = n * (amp || 0.12);
      pos.setXYZ(i, x + nx * d, y + ny * d, z + nz * d);
    }
    if (shadeMode) {
      bakeVerticalAO(geo, shadeMode === 'canopy' ? 0.64 : 0.72, shadeMode === 'canopy' ? 1.08 : 1.06);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /* Variable-radius curved organic tube along CatmullRomCurve3 (trunks, limbs, horns, tails) */
  function buildVariableTube(pts, radiusFn, tubularSegs, radialSegs, capEnds) {
    var curve = new THREE.CatmullRomCurve3(pts);
    var tSegs = tubularSegs || 16;
    var rSegs = radialSegs || 8;
    var frames = curve.computeFrenetFrames(tSegs, false);
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var i = 0; i <= tSegs; i++) {
      var u = i / tSegs;
      var p = curve.getPointAt(u);
      var N = frames.normals[i];
      var B = frames.binormals[i];
      var rad = Math.max(0.004, radiusFn(u));
      for (var j = 0; j <= rSegs; j++) {
        var v = j / rSegs;
        var theta = v * Math.PI * 2;
        var sin = Math.sin(theta);
        var cos = -Math.cos(theta);
        var vx = p.x + rad * (cos * N.x + sin * B.x);
        var vy = p.y + rad * (cos * N.y + sin * B.y);
        var vz = p.z + rad * (cos * N.z + sin * B.z);
        positions.push(vx, vy, vz);
        uvs.push(v, u);
      }
    }

    var stride = rSegs + 1;
    for (var a = 0; a < tSegs; a++) {
      for (var b = 0; b < rSegs; b++) {
        var i0 = a * stride + b;
        var i1 = (a + 1) * stride + b;
        var i2 = (a + 1) * stride + (b + 1);
        var i3 = a * stride + (b + 1);
        indices.push(i0, i1, i3);
        indices.push(i1, i2, i3);
      }
    }

    if (capEnds !== false) {
      var pStart = curve.getPointAt(0);
      var startCenterIdx = positions.length / 3;
      positions.push(pStart.x, pStart.y, pStart.z);
      uvs.push(0.5, 0);
      for (var s = 0; s < rSegs; s++) {
        indices.push(startCenterIdx, s, s + 1);
      }
      var pEnd = curve.getPointAt(1);
      var endCenterIdx = positions.length / 3;
      positions.push(pEnd.x, pEnd.y, pEnd.z);
      uvs.push(0.5, 1);
      var lastRing = tSegs * stride;
      for (var e = 0; e < rSegs; e++) {
        indices.push(endCenterIdx, lastRing + e + 1, lastRing + e);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    bakeVerticalAO(geo, 0.74, 1.04);
    geo.computeVertexNormals();
    return geo;
  }

  /* Organic lathe mesh with subtle hand-sculpted wobble */
  function buildOrganicLathe(profilePairs, segs, noiseAmp, seed, shadeMode) {
    var pts = profilePairs.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var geo = new THREE.LatheGeometry(pts, segs || 14);
    if (noiseAmp) sculptOrganicGeo(geo, noiseAmp, 3.2, seed || 2.3, shadeMode || 'body');
    else {
      bakeVerticalAO(geo, 0.76, 1.04);
      geo.computeVertexNormals();
    }
    return geo;
  }

  /* Smooth curved 2D silhouette extruded with organic bevel */
  function buildExtrudedContour(pts2D, depth, bevelSize, curveSegs, closedSpline) {
    var shape = new THREE.Shape();
    if (closedSpline) {
      shape.moveTo(pts2D[0][0], pts2D[0][1]);
      var vecs = pts2D.slice(1).map(function (p) { return new THREE.Vector2(p[0], p[1]); });
      vecs.push(new THREE.Vector2(pts2D[0][0], pts2D[0][1]));
      shape.splineThru(vecs);
    } else {
      shape.moveTo(pts2D[0][0], pts2D[0][1]);
      for (var i = 1; i < pts2D.length; i++) {
        shape.lineTo(pts2D[i][0], pts2D[i][1]);
      }
      shape.closePath();
    }
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth || 0.08,
      bevelEnabled: (bevelSize || 0) > 0,
      bevelThickness: bevelSize || 0.02,
      bevelSize: bevelSize || 0.02,
      bevelSegments: 2,
      curveSegments: curveSegs || 12
    });
    geo.translate(0, 0, -(depth || 0.08) * 0.5);
    bakeVerticalAO(geo, 0.82, 1.04);
    geo.computeVertexNormals();
    return geo;
  }

  var omSharedUnitPlane = null;
  var omSharedContactShadowTex = null;
  var omMatCache = new Map();

  function getUnitLeafPlane() {
    if (!omSharedUnitPlane) {
      var p = new THREE.PlaneGeometry(1, 1);
      omSharedUnitPlane = p.index && p.toNonIndexed ? p.toNonIndexed() : p;
    }
    return omSharedUnitPlane;
  }

  function mergeMeshEntries(entries, withVertexColor) {
    if (!entries || !entries.length) return new THREE.BufferGeometry();
    var m4 = THREE.Matrix4 ? new THREE.Matrix4() : null;
    var q = THREE.Quaternion ? new THREE.Quaternion() : null;
    var e = THREE.Euler ? new THREE.Euler() : null;
    var p = new THREE.Vector3();
    var sc = new THREE.Vector3();

    var prepared = [];
    var totalVerts = 0;
    for (var i = 0; i < entries.length; i++) {
      var ent = entries[i];
      var g = (ent.geo.index && ent.geo.toNonIndexed) ? ent.geo.toNonIndexed() : ent.geo.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      if (m4 && q && e && (ent.x || ent.y || ent.z || ent.rx || ent.ry || ent.rz || (ent.sx !== undefined && ent.sx !== 1) || (ent.sy !== undefined && ent.sy !== 1) || (ent.sz !== undefined && ent.sz !== 1))) {
        p.set(ent.x || 0, ent.y || 0, ent.z || 0);
        e.set(ent.rx || 0, ent.ry || 0, ent.rz || 0);
        q.setFromEuler(e);
        sc.set(ent.sx !== undefined ? ent.sx : 1, ent.sy !== undefined ? ent.sy : 1, ent.sz !== undefined ? ent.sz : 1);
        m4.compose(p, q, sc);
        g.applyMatrix4(m4);
      }
      totalVerts += g.attributes.position.count;
      prepared.push(g);
    }

    var outPos = new Float32Array(totalVerts * 3);
    var outNorm = new Float32Array(totalVerts * 3);
    var outUv = new Float32Array(totalVerts * 2);
    var outCol = withVertexColor ? new Float32Array(totalVerts * 3) : null;

    var vOff = 0;
    for (var j = 0; j < prepared.length; j++) {
      var pg = prepared[j];
      var pAttr = pg.attributes.position;
      var nAttr = pg.attributes.normal;
      var uAttr = pg.attributes.uv;
      var cAttr = pg.attributes.color;
      var cnt = pAttr.count;
      for (var k = 0; k < cnt; k++) {
        var d3 = (vOff + k) * 3;
        var d2 = (vOff + k) * 2;
        outPos[d3] = pAttr.getX(k);
        outPos[d3 + 1] = pAttr.getY(k);
        outPos[d3 + 2] = pAttr.getZ(k);
        outNorm[d3] = nAttr ? nAttr.getX(k) : 0;
        outNorm[d3 + 1] = nAttr ? nAttr.getY(k) : 1;
        outNorm[d3 + 2] = nAttr ? nAttr.getZ(k) : 0;
        outUv[d2] = uAttr ? uAttr.getX(k) : 0;
        outUv[d2 + 1] = uAttr ? uAttr.getY(k) : 0;
        if (outCol) {
          outCol[d3] = cAttr ? cAttr.getX(k) : 1;
          outCol[d3 + 1] = cAttr ? cAttr.getY(k) : 1;
          outCol[d3 + 2] = cAttr ? cAttr.getZ(k) : 1;
        }
      }
      vOff += cnt;
    }

    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
    if (outCol) merged.setAttribute('color', new THREE.BufferAttribute(outCol, 3));
    return merged;
  }

  function makePainterlyMat(opts) {
    var params = {
      color: opts.color !== undefined ? opts.color : 0xffffff,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.88,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.04,
      map: opts.map || null,
      normalMap: opts.normalMap || null,
      normalScale: opts.normalScale || new THREE.Vector2(1.0, 1.0),
      roughnessMap: opts.roughnessMap || null,
      bumpMap: opts.normalMap ? null : (opts.bumpMap || null),
      bumpScale: opts.bumpScale !== undefined ? opts.bumpScale : 0.04,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1,
      alphaTest: opts.alphaTest || 0,
      envMapIntensity: opts.envMapIntensity !== undefined ? opts.envMapIntensity : 1.0,
      vertexColors: !!opts.vertexColors,
      side: opts.side || THREE.FrontSide
    };
    if (opts.depthWrite !== undefined) params.depthWrite = !!opts.depthWrite;
    if (opts.polygonOffset) {
      params.polygonOffset = true;
      params.polygonOffsetFactor = opts.polygonOffsetFactor || -1;
      params.polygonOffsetUnits = opts.polygonOffsetUnits || -1;
    }
    return new THREE.MeshStandardMaterial(params);
  }

  /* Lifelike PBR mode: no cartoon ink outlines */
  function addSoftContour(mesh) {
    if (mesh && mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    return null;
  }

  /* ==================== WEAPON, WAND, SHIELD & LOOT 3D PACKS ==================== */
  function selectWeaponAssetUrl(item) {
    var name = item && item.name ? item.name.toLowerCase() : '';
    var rar = item && item.rarity ? item.rarity : 'common';
    if (name.indexOf('pickaxe') !== -1 || name.indexOf('pick ') !== -1) {
      return '__pickaxe__';
    }
    if (name.indexOf('wand') !== -1 || name.indexOf('scepter') !== -1 || name.indexOf('rod') !== -1) {
      return 'assets/cc0/weapons/wand.glb';
    }
    if (name.indexOf('staff') !== -1 || name.indexOf('stave') !== -1) {
      return (rar === 'legendary' || rar === 'mythic' || rar === 'cosmic')
        ? 'assets/cc0/weapons/wizard_staff.glb'
        : 'assets/cc0/weapons/staff.glb';
    }
    if (name.indexOf('axe') !== -1 || name.indexOf('hatchet') !== -1 || name.indexOf('cleaver') !== -1) {
      return 'assets/cc0/weapons/battleaxe.glb';
    }
    if (name.indexOf('dagger') !== -1 || name.indexOf('dirk') !== -1) {
      return 'assets/cc0/weapons/dagger.glb';
    }
    if (name.indexOf('saber') !== -1 || name.indexOf('sabre') !== -1 || name.indexOf('scimitar') !== -1) {
      return 'assets/ph/models/wooden_handle_saber/wooden_handle_saber.gltf';
    }
    if (name.indexOf('claymore') !== -1 || rar === 'legendary') return 'assets/cc0/weapons/claymore.glb';
    if (rar === 'cosmic' || rar === 'mythic') return 'assets/cc0/weapons/magicsword.glb';
    if (rar === 'rare' || rar === 'epic') return 'assets/cc0/weapons/broadsword.glb';
    return 'assets/cc0/weapons/longsword.glb';
  }

  function selectShieldAssetUrl(item) {
    var name = item && item.name ? item.name.toLowerCase() : '';
    var rar = item && item.rarity ? item.rarity : 'common';
    if (name.indexOf('kite') !== -1 || rar === 'epic') return 'assets/cc0/weapons/kite_shield.glb';
    if (name.indexOf('heater') !== -1 || rar === 'legendary' || rar === 'mythic' || rar === 'cosmic') {
      return 'assets/cc0/weapons/heater_shield.glb';
    }
    if (name.indexOf('steel') !== -1 || rar === 'rare') return 'assets/cc0/weapons/buckler_shield.glb';
    if (name.indexOf('buckler') !== -1 && name.indexOf('oak') === -1) return 'assets/cc0/weapons/buckler_shield.glb';
    return 'assets/cc0/weapons/round_shield.glb';
  }

  function selectLootAssetUrl(item) {
    if (!item) return 'assets/cc0/equip/amulet.glb';
    if (item.kind === 'potion') return 'assets/cc0/equip/potion_health.glb';
    var slot = item.slot || 'amulet';
    if (slot === 'weapon') return selectWeaponAssetUrl(item);
    if (slot === 'shield') return selectShieldAssetUrl(item);
    if (slot === 'helmet') {
      return (item.rarity === 'legendary' || item.rarity === 'mythic' || item.rarity === 'cosmic')
        ? 'assets/cc0/equip/crown.glb' : 'assets/cc0/equip/helmet.glb';
    }
    if (slot === 'armor') return 'assets/cc0/equip/armor.glb';
    if (slot === 'gloves') return 'assets/cc0/equip/gauntlet.glb';
    if (slot === 'boots') return 'assets/cc0/equip/spellbook.glb';
    if (slot === 'ring') return 'assets/cc0/equip/ring.glb';
    return 'assets/cc0/equip/amulet.glb';
  }

  function buildProceduralPickaxeGroup(item) {
    var g = new THREE.Group();
    var rar = (item && item.rarity) || 'common';
    var headCol = rar === 'cosmic' ? 0x38bdf8 : rar === 'mythic' ? 0xf97316 : rar === 'legendary' ? 0xfbbf24 : rar === 'epic' ? 0xa855f7 : rar === 'rare' ? 0x3b82f6 : 0x94a3b8;
    var haft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.032, 0.85, 8),
      makePainterlyMat({ color: 0x6b4423, roughness: 0.85 })
    );
    haft.position.y = 0.425;
    var collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.09, 8),
      makePainterlyMat({ color: headCol, metalness: 0.82, roughness: 0.3 })
    );
    collar.position.y = 0.78;
    var headMat = makePainterlyMat({ color: headCol, metalness: 0.88, roughness: 0.25, emissive: rar === 'cosmic' || rar === 'legendary' ? headCol : 0x000000, emissiveIntensity: 0.35 });
    var bladeCurve = [
      new THREE.Vector3(0, 0.69, -0.34),
      new THREE.Vector3(0, 0.78, -0.14),
      new THREE.Vector3(0, 0.80, 0),
      new THREE.Vector3(0, 0.78, 0.14),
      new THREE.Vector3(0, 0.69, 0.34)
    ];
    var pickHead = new THREE.Mesh(buildVariableTube(bladeCurve, function (u) { return Math.sin(u * Math.PI) * 0.042 + 0.008; }, 16, 6, false), headMat);
    haft.castShadow = true; collar.castShadow = true; pickHead.castShadow = true;
    g.add(haft, collar, pickHead);
    return g;
  }

  function buildOrganicWeaponRig(camera, scene) {
    var PA = global.PainterlyArt;
    var gTex = PA ? PA.makeGearTextures() : {};
    var weaponRig = new THREE.Group();

    var swGroup = new THREE.Group();
    swGroup.name = 'swordGroup';
    swGroup.position.set(0.42, -0.48, -0.78);
    swGroup.rotation.set(0.24, -0.32, -0.22);

    // Compact fallback mesh while GLB weapon streams in (~100ms)
    var swFallback = new THREE.Group();
    var pommelMat = makePainterlyMat({ color: 0xc99f44, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.3 });
    var hiltMat = makePainterlyMat({ color: 0x4e321e, roughness: 0.85, metalness: 0.05 });
    var hilt = new THREE.Mesh(buildOrganicLathe([[0.024, 0], [0.022, 0.16]], 8, 0.001, 2), hiltMat);
    var guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.03), pommelMat);
    guard.position.y = 0.16;
    var bladeProfile = [[0, 0.44], [-0.022, 0.30], [-0.028, 0.02], [0, 0], [0.028, 0.02], [0.022, 0.30]];
    var swordBladeMat = makePainterlyMat({
      color: 0xd9e4f2,
      map: gTex.bladeMap || null,
      normalMap: gTex.bladeNormal || null,
      roughnessMap: gTex.bladeRough || null,
      roughness: 0.42,
      metalness: 0.86,
      envMapIntensity: 1.4,
      emissive: 0x000000,
      emissiveIntensity: 0
    });
    var swordMesh = new THREE.Mesh(buildExtrudedContour(bladeProfile, 0.01, 0.005, 8, true), swordBladeMat);
    swordMesh.position.y = 0.17;
    swFallback.add(hilt, guard, swordMesh);
    swGroup.add(swFallback);

    var swGlbHolder = new THREE.Group();
    swGroup.add(swGlbHolder);

    var slashArcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 0.25, -0.9),
      new THREE.Vector3(0.10, 0.05, -1.02),
      new THREE.Vector3(-0.30, -0.18, -0.92)
    ]);
    var slashArcMat = new THREE.MeshBasicMaterial({
      color: 0xfff0b3,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    var slashArcMesh = new THREE.Mesh(
      buildVariableTube(slashArcCurve.points, function (u) { return Math.sin(u * Math.PI) * 0.05; }, 14, 6, false),
      slashArcMat
    );
    weaponRig.add(slashArcMesh);
    weaponRig.add(swGroup);

    // Left-hand curved shield tucked neatly low at the left peripheral edge
    var shieldGroup = new THREE.Group();
    shieldGroup.rotation.set(0.08, -0.88, 0);

    var shFallback = new THREE.Group();
    var shieldMat = makePainterlyMat({
      color: 0xffffff,
      map: gTex.shieldMap || null,
      normalMap: gTex.shieldNormal || null,
      roughnessMap: gTex.shieldRough || null,
      roughness: 0.82,
      metalness: 0.18
    });
    var shBody = new THREE.Mesh(
      buildExtrudedContour([[0, 0.20], [-0.15, 0.16], [-0.17, 0], [-0.10, -0.14], [0, -0.22], [0.10, -0.14], [0.17, 0], [0.15, 0.16]], 0.025, 0.008, 8, true),
      shieldMat
    );
    shFallback.add(shBody);
    shieldGroup.add(shFallback);

    var shGlbHolder = new THREE.Group();
    shieldGroup.add(shGlbHolder);
    weaponRig.add(shieldGroup);

    camera.add(weaponRig);
    scene.add(camera);

    var stateVis = { weaponUrl: '', shieldUrl: '', weaponMats: [], shieldMats: [] };

    function setEquippedVisuals(weaponItem, shieldItem) {
      var wUrl = selectWeaponAssetUrl(weaponItem);
      var sUrl = selectShieldAssetUrl(shieldItem);
      var wKey = wUrl + (wUrl === '__pickaxe__' && weaponItem ? ('_' + weaponItem.rarity) : '');

      if (wKey !== stateVis.weaponUrl) {
        stateVis.weaponUrl = wKey;
        if (wUrl === '__pickaxe__') {
          while (swGlbHolder.children.length) swGlbHolder.remove(swGlbHolder.children[0]);
          stateVis.weaponMats.length = 0;
          var pk = buildProceduralPickaxeGroup(weaponItem);
          pk.scale.setScalar(0.88);
          pk.rotation.y = 0.25;
          swGlbHolder.add(pk);
          swFallback.visible = false;
        } else {
          loadCachedGltf(wUrl, function (gltf) {
            if (stateVis.weaponUrl !== wKey || !gltf || !gltf.scene) return;
            while (swGlbHolder.children.length) swGlbHolder.remove(swGlbHolder.children[0]);
            stateVis.weaponMats.length = 0;

            var model = gltf.scene.clone();
            var box0 = new THREE.Box3().setFromObject(model);
            var sz0 = new THREE.Vector3(); box0.getSize(sz0);
            var targetLen = (wUrl.indexOf('staff') !== -1) ? 0.92 : (wUrl.indexOf('wand') !== -1) ? 0.56 : 0.78;
            var sc = targetLen / Math.max(sz0.y, 0.05);
            model.scale.setScalar(sc);
            var box = new THREE.Box3().setFromObject(model);
            var ctr = new THREE.Vector3(); box.getCenter(ctr);
            var sz = new THREE.Vector3(); box.getSize(sz);

            var wrap = new THREE.Group();
            model.position.set(-ctr.x, -box.min.y, -ctr.z);
            wrap.add(model);
            if (sz.x < sz.z * 0.45) wrap.rotation.y = Math.PI / 2 + 0.35;
            else wrap.rotation.y = 0.35;

            model.traverse(function (n) {
              if (n.isMesh && n.material) {
                n.castShadow = false;
                var cm = n.material.clone();
                cm.envMapIntensity = 1.25;
                stateVis.weaponMats.push(cm);
                n.material = cm;
              }
            });
            swGlbHolder.add(wrap);
            swFallback.visible = false;
          });
        }
      }

      if (sUrl !== stateVis.shieldUrl) {
        stateVis.shieldUrl = sUrl;
        loadCachedGltf(sUrl, function (gltf) {
          if (stateVis.shieldUrl !== sUrl || !gltf || !gltf.scene) return;
          while (shGlbHolder.children.length) shGlbHolder.remove(shGlbHolder.children[0]);
          stateVis.shieldMats.length = 0;

          var model = gltf.scene.clone();
          var box0 = new THREE.Box3().setFromObject(model);
          var sz0 = new THREE.Vector3(); box0.getSize(sz0);
          var sc = 0.44 / Math.max(0.05, sz0.y);
          model.scale.setScalar(sc);
          var box = new THREE.Box3().setFromObject(model);
          var ctr = new THREE.Vector3(); box.getCenter(ctr);
          model.position.set(-ctr.x, -ctr.y, -ctr.z);
          model.traverse(function (n) {
            if (n.isMesh && n.material) {
              n.castShadow = false;
              var cm = n.material.clone();
              cm.envMapIntensity = 1.15;
              stateVis.shieldMats.push(cm);
              n.material = cm;
            }
          });
          shGlbHolder.add(model);
          shFallback.visible = false;
        });
      }
    }

    return {
      weaponRig: weaponRig,
      swordMesh: swordMesh,
      swordBladeMat: swordBladeMat,
      shieldGroup: shieldGroup,
      shieldMat: shieldMat,
      slashArcMesh: slashArcMesh,
      slashArcMat: slashArcMat,
      weaponGlbMats: stateVis.weaponMats,
      shieldGlbMats: stateVis.shieldMats,
      setEquippedVisuals: setEquippedVisuals
    };
  }

  function buildOrganicLootRelic(item, hexColor) {
    var g = new THREE.Group();
    var r = (item && item.rarity) || 'common';
    var glowMat = makePainterlyMat({
      color: hexColor,
      emissive: hexColor,
      emissiveIntensity: r === 'common' ? 0.35 : 0.75,
      roughness: 0.25,
      metalness: 0.35
    });
    var core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
    core.position.y = 0.38;
    g.add(core);

    var url = selectLootAssetUrl(item);
    if (url === '__pickaxe__') {
      var pkM = buildProceduralPickaxeGroup(item);
      pkM.scale.setScalar(0.85);
      pkM.position.y = 0.1;
      core.visible = false;
      g.add(pkM);
    } else {
      loadCachedGltf(url, function (gltf) {
        if (!gltf || !gltf.scene) return;
        var model = gltf.scene.clone();
        var box0 = new THREE.Box3().setFromObject(model);
        var sz0 = new THREE.Vector3(); box0.getSize(sz0);
        var maxD = Math.max(sz0.x, sz0.y, sz0.z, 0.05);
        var target = item && item.kind === 'potion' ? 0.52 : (item && item.slot === 'weapon') ? 0.85 : 0.62;
        var sc = target / maxD;
        model.scale.setScalar(sc);
        var box = new THREE.Box3().setFromObject(model);
        var ctr = new THREE.Vector3(); box.getCenter(ctr);
        model.position.set(-ctr.x, 0.38 - ctr.y, -ctr.z);
        model.traverse(function (n) {
          if (n.isMesh && n.material) {
            n.castShadow = true;
            var cm = n.material.clone();
            if (r === 'legendary' || r === 'mythic' || r === 'cosmic') {
              cm.emissive = new THREE.Color(hexColor);
              cm.emissiveIntensity = 0.25;
            }
            n.material = cm;
          }
        });
        core.visible = false;
        g.add(model);
      });
    }
    return { group: g, mat: glowMat };
  }

  /* ==================== ENVIRONMENT BUILDERS ==================== */
  function buildOrganicTree(realm, idx) {
    var PA = global.PainterlyArt;
    var barkTex = PA ? PA.makeBarkTexture(realm.trunk) : {};
    var isBlossom = (realm.id === 0 && idx % 4 === 1);
    var folColor = realm.id === 0
      ? (isBlossom ? '#ddd4be' : (idx % 3 === 0 ? '#405128' : (idx % 3 === 1 ? '#516332' : '#354521')))
      : realm.tree;
    var leafAlphaTex = PA && PA.makeLeafBranchAlphaTexture ? PA.makeLeafBranchAlphaTexture(folColor, realm.accent) : null;
    var folTex = !leafAlphaTex && PA ? PA.makeFoliageTexture(folColor, realm.accent) : {};

    var tg = new THREE.Group();
    var seed = idx * 1.37 + realm.id * 7.1;
    var scaleVar = 0.88 + hash3(idx, realm.id, 3, seed) * 0.44;

    var barkKey = 'bark_' + (realm.trunk || 'def');
    var barkMat = omMatCache.get(barkKey);
    if (!barkMat) {
      barkMat = makePainterlyMat({
        color: 0xffffff,
        map: barkTex.map || null,
        normalMap: barkTex.normalMap || null,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: barkTex.roughnessMap || null,
        roughness: barkTex.roughnessMap ? 1.0 : 0.94
      });
      omMatCache.set(barkKey, barkMat);
    }

    var leafKey = 'leaf_' + folColor + '_' + (realm.accent || '');
    var leafCardMat = omMatCache.get(leafKey);
    if (!leafCardMat) {
      leafCardMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: leafAlphaTex || (folTex ? folTex.map : null) || null,
        alphaTest: leafAlphaTex ? 0.4 : 0,
        side: THREE.DoubleSide,
        roughness: 0.82,
        metalness: 0.02,
        envMapIntensity: 0.65
      });
      omMatCache.set(leafKey, leafCardMat);
    }

    // Flared gnarly root stump + 3 sprawling roots batched into 1 static base mesh
    var baseBarkEntries = [];
    var stumpGeo = buildOrganicLathe(
      [[0.74, 0], [0.56, 0.14], [0.46, 0.38], [0.4, 0.65], [0.01, 0.66]],
      8, 0.06, seed
    );
    baseBarkEntries.push({ geo: stumpGeo });

    for (var r = 0; r < 3; r++) {
      var ra = (r / 3) * Math.PI * 2 + seed;
      var rootPts = [
        new THREE.Vector3(Math.cos(ra) * 0.35, 0.35, Math.sin(ra) * 0.35),
        new THREE.Vector3(Math.cos(ra) * 0.72, 0.14, Math.sin(ra) * 0.72),
        new THREE.Vector3(Math.cos(ra) * 1.05, -0.05, Math.sin(ra) * 1.05)
      ];
      baseBarkEntries.push({ geo: buildVariableTube(rootPts, function (u) { return 0.18 * (1 - u * 0.65); }, 6, 5) });
    }
    var baseMesh = new THREE.Mesh(mergeMeshEntries(baseBarkEntries, false), barkMat);
    baseMesh.castShadow = true; baseMesh.receiveShadow = true;
    tg.add(baseMesh);

    // Upper tree pivot (shakes & falls when chopped)
    var pivot = new THREE.Group();
    pivot.position.y = 0.55;

    var leanX = (hash3(idx, 1, 2, seed) - 0.5) * 0.85;
    var leanZ = (hash3(idx, 4, 5, seed) - 0.5) * 0.85;
    var h = 3.6 + hash3(idx, 7, 8, seed) * 1.25;

    var trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.4, h * 0.38, leanZ * 0.4),
      new THREE.Vector3(-leanX * 0.15, h * 0.75, leanZ * 0.6),
      new THREE.Vector3(leanX * 0.35, h, -leanZ * 0.2)
    ];
    var upperBarkEntries = [{ geo: buildVariableTube(trunkPts, function (u) { return (0.4 - u * 0.24); }, 10, 7) }];
    var leafEntries = [];
    var unitPlane = getUnitLeafPlane();

    function addFoliageBough(cx, cy, cz, rad, bSeed) {
      if (!leafAlphaTex) {
        var fb = new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(rad * 0.72, 2), 0.24, 2.0, bSeed, 'canopy'), makePainterlyMat({
          color: 0xffffff, map: folTex ? folTex.map : null, bumpMap: folTex ? folTex.bumpMap : null, roughness: 0.88, vertexColors: true
        }));
        fb.position.set(cx, cy, cz);
        fb.castShadow = true;
        pivot.add(fb);
        return;
      }
      var cardCount = 3;
      for (var c = 0; c < cardCount; c++) {
        var ox = (hash3(c, 1, 9, bSeed) - 0.5) * rad * 0.68;
        var oy = (hash3(c, 2, 8, bSeed) - 0.38) * rad * 0.52;
        var oz = (hash3(c, 3, 7, bSeed) - 0.5) * rad * 0.68;
        leafEntries.push({
          geo: unitPlane,
          x: cx + ox, y: cy + oy, z: cz + oz,
          rx: (hash3(c, 4, 6, bSeed) - 0.5) * 1.25 + (c === 0 ? Math.PI * 0.36 : 0),
          ry: (c / cardCount) * Math.PI * 2 + bSeed,
          rz: (hash3(c, 5, 5, bSeed) - 0.5) * 0.85,
          sx: rad * 2.25, sy: rad * 2.05, sz: 1
        });
      }
    }

    var topPt = trunkPts[3];
    // Forked organic branches
    var branchCount = 4;
    for (var b = 0; b < branchCount; b++) {
      var ba = (b / branchCount) * Math.PI * 2 + seed * 0.8;
      var bx = topPt.x + Math.cos(ba) * (1.28 + (b % 2) * 0.45);
      var bz = topPt.z + Math.sin(ba) * (1.28 + (b % 2) * 0.45);
      var by = h * (0.68 + (b % 2) * 0.14) + (realm.id === 2 ? 0.5 : 0.65);
      var bPts = [
        new THREE.Vector3(topPt.x * 0.6, h * 0.64, topPt.z * 0.6),
        new THREE.Vector3((topPt.x + bx) * 0.52, by + 0.18, (topPt.z + bz) * 0.52),
        new THREE.Vector3(bx, by, bz)
      ];
      upperBarkEntries.push({ geo: buildVariableTube(bPts, function (u) { return 0.15 * (1 - u * 0.62); }, 6, 5) });

      if (realm.id === 2) {
        var frondGeo = buildExtrudedContour(
          [[0, 0], [0.25, 0.3], [0.95, 0.18], [1.6, -0.35], [0.9, -0.15], [0.3, -0.05]],
          0.04, 0.015, 8, false
        );
        var frond = new THREE.Mesh(frondGeo, makePainterlyMat({ color: realm.tree, map: folTex ? folTex.map : null, roughness: 0.85 }));
        frond.position.set(topPt.x, h + 0.05, topPt.z);
        frond.rotation.y = ba;
        frond.rotation.z = -0.15;
        frond.castShadow = true;
        pivot.add(frond);
      } else {
        addFoliageBough(bx * 0.92, by + 0.35, bz * 0.92, realm.id === 1 || realm.id === 3 ? 1.15 : 1.32, seed + b * 2.1);
      }
    }

    // Merge trunk + 4 branches into 1 mesh
    var upperBarkMesh = new THREE.Mesh(mergeMeshEntries(upperBarkEntries, false), barkMat);
    upperBarkMesh.castShadow = true;
    pivot.add(upperBarkMesh);

    if (realm.id !== 2) {
      addFoliageBough(topPt.x, h + (realm.id === 1 || realm.id === 3 ? 1.05 : 0.78), topPt.z, realm.id === 1 || realm.id === 3 ? 1.25 : 1.48, seed + 9.4);
      addFoliageBough(topPt.x + 0.35, h + 1.15, topPt.z - 0.3, 1.05, seed + 14.2);

      if (leafEntries.length) {
        var foliageMesh = new THREE.Mesh(mergeMeshEntries(leafEntries, false), leafCardMat);
        foliageMesh.castShadow = true;
        pivot.add(foliageMesh);
      }

      if (realm.id >= 6 || realm.id === 4) {
        var glowMat = makePainterlyMat({
          color: realm.accent,
          emissive: realm.accent,
          emissiveIntensity: 0.85,
          roughness: 0.4
        });
        for (var sp = 0; sp < 4; sp++) {
          var sa = sp * 1.6 + seed;
          var orb = new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(0.16, 1), 0.04, 4, seed + sp), glowMat);
          orb.position.set(topPt.x + Math.cos(sa) * 1.1, h + 0.3 + (sp % 2) * 0.65, topPt.z + Math.sin(sa) * 1.1);
          pivot.add(orb);
        }
      }
    } else {
      var palmCore = new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(0.5, 1), 0.1, 3, seed), barkMat);
      palmCore.position.set(topPt.x, h, topPt.z);
      pivot.add(palmCore);
    }

    tg.add(pivot);
    tg.scale.setScalar(scaleVar);
    return { group: tg, pivot: pivot };
  }

  function buildOrganicCottage(x, z, rotY) {
    var PA = global.PainterlyArt;
    var cTex = PA ? PA.makeCottageTextures() : {};
    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(3, 1) : {};
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : (PA ? PA.makeBarkTexture('#4d321c') : {});

    var hg = new THREE.Group();
    hg.position.set(x, 0, z);
    hg.rotation.y = rotY;

    var stoneMat = makePainterlyMat({
      color: 0xffffff,
      map: sTex.map || null,
      normalMap: sTex.normalMap || null,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: sTex.roughnessMap || null,
      roughness: sTex.roughnessMap ? 1.0 : 0.94
    });
    var wallMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.wallMap || null,
      normalMap: cTex.wallNormal || null,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: cTex.wallRough || null,
      roughness: cTex.wallRough ? 1.0 : 0.9
    });
    var roofMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.roofMap || null,
      normalMap: cTex.roofNormal || null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: cTex.roofRough || null,
      roughness: cTex.roofRough ? 1.0 : 0.86
    });
    var timberMat = makePainterlyMat({
      color: 0xffffff,
      map: tTex.map || null,
      normalMap: tTex.normalMap || null,
      roughnessMap: tTex.roughnessMap || null,
      roughness: tTex.roughnessMap ? 1.0 : 0.9
    });
    var shutterMat = makePainterlyMat({ color: 0x3b2a1d, map: tTex.map || null, roughness: 0.86 });
    var ironMat = makePainterlyMat({ color: 0x2a2d34, roughness: 0.38, metalness: 0.88, envMapIntensity: 1.2 });
    var glassMat = makePainterlyMat({
      color: 0xffe29a,
      emissive: 0xff9d33,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.12
    });

    // Ashlar fieldstone foundation skirt (extends -0.95m underground so cottages never float on slopes) + front stone steps
    var baseGeo = new THREE.BoxGeometry(5.6, 1.57, 4.7);
    var base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = -0.165;
    base.castShadow = true; base.receiveShadow = true;
    hg.add(base);

    var step1 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.68), stoneMat);
    step1.position.set(0, 0.11, 2.65);
    step1.castShadow = true; step1.receiveShadow = true;
    var step2 = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.40, 0.42), stoneMat);
    step2.position.set(0, 0.20, 2.48);
    step2.castShadow = true; step2.receiveShadow = true;
    hg.add(step1, step2);

    // Timber-frame plastered cottage shell (ground & slightly overhanging upper gable)
    var bodyShape = [
      [-2.55, 0.56], [2.55, 0.56], [2.72, 3.38], [0, 5.10], [-2.72, 3.38]
    ];
    var bodyGeo = buildExtrudedContour(bodyShape, 4.4, 0.03, 4, false);
    var body = new THREE.Mesh(bodyGeo, wallMat);
    body.castShadow = true; body.receiveShadow = true;
    hg.add(body);

    // Structural Tudor oak corner posts, horizontal lintel beams & diagonal braces
    function addBeam(w, h, d, bx, by, bz, rz) {
      var bm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), timberMat);
      bm.position.set(bx, by, bz);
      if (rz) bm.rotation.z = rz;
      bm.castShadow = true; bm.receiveShadow = true;
      hg.add(bm);
    }
    [[-2.58, 2.18], [2.58, 2.18], [-2.58, -2.18], [2.58, -2.18]].forEach(function (cp) {
      addBeam(0.24, 2.86, 0.24, cp[0], 1.98, cp[1], 0);
    });
    // Front & back horizontal belt beams & gable crossbeams
    [-2.23, 2.23].forEach(function (fz) {
      addBeam(5.48, 0.22, 0.16, 0, 3.34, fz, 0);
      addBeam(5.22, 0.18, 0.16, 0, 0.64, fz, 0);
      addBeam(3.6, 0.16, 0.14, 0, 4.08, fz, 0);
      addBeam(0.16, 2.65, 0.14, -0.95, 2.0, fz, 0);
      addBeam(0.16, 2.65, 0.14, 0.95, 2.0, fz, 0);
      addBeam(0.14, 1.55, 0.14, -1.78, 2.58, fz, 0.56);
      addBeam(0.14, 1.55, 0.14, 1.78, 2.58, fz, -0.56);
    });
    // Side eaves plates & vertical studs
    [-2.62, 2.62].forEach(function (sx) {
      addBeam(0.16, 0.22, 4.58, sx, 3.34, 0, 0);
      addBeam(0.16, 2.68, 0.18, sx, 1.98, 0, 0);
    });

    // Multi-layered overhanging slate shingle roof with ridge beam & bargeboards
    var roofGeo = buildExtrudedContour(
      [[-3.45, 2.98], [-1.75, 4.22], [0, 5.42], [1.75, 4.22], [3.45, 2.98], [3.12, 2.74], [0, 4.98], [-3.12, 2.74]],
      5.28, 0.05, 8, false
    );
    var roof = new THREE.Mesh(roofGeo, roofMat);
    roof.castShadow = true; roof.receiveShadow = true;
    hg.add(roof);
    addBeam(0.24, 0.26, 5.44, 0, 5.36, 0, 0);

    // Timber porch awning over front door
    var porchRoof = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.95), roofMat);
    porchRoof.position.set(0, 2.78, 2.64);
    porchRoof.rotation.x = 0.28;
    porchRoof.castShadow = true;
    hg.add(porchRoof);
    addBeam(0.12, 0.72, 0.12, -0.76, 2.48, 2.66, 0);
    addBeam(0.12, 0.72, 0.12, 0.76, 2.48, 2.66, 0);

    // Heavy oak plank front door with recessed surround, iron hinges & latch ring
    var doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.96, 0.16), timberMat);
    doorFrame.position.set(0, 1.54, 2.25);
    var doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.82, 0.12), shutterMat);
    doorLeaf.position.set(0, 1.48, 2.28);
    var hTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.04), ironMat);
    hTop.position.set(-0.08, 1.96, 2.34);
    var hBot = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.04), ironMat);
    hBot.position.set(-0.08, 0.96, 2.34);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 10), ironMat);
    ring.position.set(0.32, 1.38, 2.36);
    hg.add(doorFrame, doorLeaf, hTop, hBot, ring);

    // Framed paned Tudor casement windows with shutters & stone sills (front & sides)
    function addWindow(wx, wy, wz, ry) {
      var wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = ry || 0;
      var pane = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.88), glassMat);
      var fTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.10, 0.12), timberMat); fTop.position.y = 0.48;
      var fSill = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 0.18), stoneMat); fSill.position.y = -0.49;
      var fL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.92, 0.12), timberMat); fL.position.x = -0.41;
      var fR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.92, 0.12), timberMat); fR.position.x = 0.41;
      var mV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.88, 0.06), timberMat); mV.position.z = 0.02;
      var mH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.06), timberMat); mH.position.z = 0.02;
      var shutL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.86, 0.06), shutterMat); shutL.position.set(-0.62, 0, 0.03);
      var shutR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.86, 0.06), shutterMat); shutR.position.set(0.62, 0, 0.03);
      wg.add(pane, fTop, fSill, fL, fR, mV, mH, shutL, shutR);
      hg.add(wg);
    }
    addWindow(-1.72, 1.98, 2.26, 0);
    addWindow(1.72, 1.98, 2.26, 0);
    addWindow(-2.68, 2.02, -0.65, -Math.PI / 2);
    addWindow(2.68, 2.02, -0.65, Math.PI / 2);

    // Tapered fieldstone chimney with beveled hearth cap
    var chimBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.8, 0.96), stoneMat);
    chimBase.position.set(1.62, 4.45, -1.08);
    chimBase.castShadow = true; chimBase.receiveShadow = true;
    var chimFlue = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.05, 0.78), stoneMat);
    chimFlue.position.set(1.62, 5.85, -1.08);
    var chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.16, 0.94), stoneMat);
    chimCap.position.set(1.62, 6.38, -1.08);
    hg.add(chimBase, chimFlue, chimCap);

    return hg;
  }

  function buildTimberBuyerNpc() {
    var npc = new THREE.Group();
    npc.position.set(6, 0, -4);

    loadCachedGltf('assets/cc0/village/merchant_npc.glb', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var model = (gltf.animations && gltf.animations.length) ? cloneSkinnedGltf(gltf) : gltf.scene.clone();
      normalizeGlbToHeight(model, 1.90, true);
      model.traverse(function (n) {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          if (n.material) n.material.envMapIntensity = 1.15;
        }
      });
      var holder = new THREE.Group();
      holder.rotation.y = -0.62;
      holder.add(model);
      npc.add(holder);
      npc.userData.animCtrl = createAnimController(model, gltf.animations, holder);
    });

    return npc;
  }

  function buildOrganicPortal(realm) {
    var PA = global.PainterlyArt;
    var vTex = PA ? PA.makePortalVortexTexture(realm.accent) : null;
    var stoneTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(2, 2) : (PA ? PA.makeCreatureTexture('#556070', 'stone') : {});

    var portal = new THREE.Group();
    var stoneMat = makePainterlyMat({
      color: 0xffffff,
      map: stoneTex.map || null,
      normalMap: stoneTex.normalMap || null,
      roughnessMap: stoneTex.roughnessMap || null,
      roughness: stoneTex.roughnessMap ? 1.0 : 0.92,
      vertexColors: true
    });

    // Organic weathered horseshoe arch anchored cleanly into plinths
    var archPts = [];
    for (var i = 0; i <= 12; i++) {
      var ang = -0.62 + (i / 12) * (Math.PI + 1.24);
      archPts.push(new THREE.Vector3(Math.cos(ang) * 2.35, 2.25 + Math.sin(ang) * 2.35, (Math.sin(i * 1.7) * 0.12)));
    }
    var archGeo = buildVariableTube(archPts, function (u) {
      return 0.38 + Math.sin(u * Math.PI * 5) * 0.05 + (1 - Math.abs(u - 0.5) * 2) * 0.12;
    }, 24, 9);
    sculptOrganicGeo(archGeo, 0.09, 2.2, 11.3, 'stone');
    var arch = new THREE.Mesh(archGeo, stoneMat);
    addSoftContour(arch, 1.03);
    portal.add(arch);

    // Mossy stone plinth bases
    [-2.05, 2.05].forEach(function (px, idx) {
      var plinth = new THREE.Mesh(sculptOrganicGeo(new THREE.DodecahedronGeometry(0.92, 1), 0.14, 2.4, 3.1 + idx, 'stone'), stoneMat);
      plinth.scale.set(1.18, 0.85, 1.18);
      plinth.position.set(px, 0.44, 0);
      addSoftContour(plinth, 1.03);
      portal.add(plinth);
    });

    // Glowing etched runic stones around the arch
    var runeMat = makePainterlyMat({ color: realm.accent, emissive: realm.accent, emissiveIntensity: 1.1, roughness: 0.35 });
    for (var r = 1; r < 8; r++) {
      var ra = (r / 8) * Math.PI;
      var rune = new THREE.Mesh(sculptOrganicGeo(new THREE.OctahedronGeometry(0.16, 0), 0.03, 5, r), runeMat);
      rune.position.set(Math.cos(ra) * 2.35, 2.25 + Math.sin(ra) * 2.35, 0.32);
      portal.add(rune);
    }

    // Swirling painterly vortex disc
    var pDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 28),
      new THREE.MeshBasicMaterial({ map: vTex, color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    pDisc.position.y = 2.35;
    portal.add(pDisc);
    portal.userData.disc = pDisc;
    return portal;
  }

  function buildGatherNode(kind, realm, idx) {
    var PA = global.PainterlyArt;
    var sTex = PA ? PA.makeCreatureTexture('#788292', 'stone') : {};
    var ng = new THREE.Group();
    var seed = idx * 3.1 + realm.id * 5.7;

    var baseMat = makePainterlyMat({ color: 0xffffff, map: sTex.map || null, roughness: 0.93, vertexColors: true });
    var baseRock = new THREE.Mesh(sculptOrganicGeo(new THREE.DodecahedronGeometry(0.68, 1), 0.16, 2.8, seed, 'stone'), baseMat);
    baseRock.scale.set(1.2, 0.58, 1.1);
    baseRock.position.y = 0.25;
    ng.add(baseRock);

    var spinGroup = new THREE.Group();
    if (kind === 'crystal') {
      var cryMat = makePainterlyMat({
        color: realm.accent,
        emissive: realm.accent,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        metalness: 0.2
      });
      for (var c = 0; c < 5; c++) {
        var ca = (c / 5) * Math.PI * 2 + seed;
        var h = c === 0 ? 1.15 : (0.55 + hash3(c, idx, 1, seed) * 0.45);
        var spire = new THREE.Mesh(
          buildOrganicLathe([[0.01, h], [0.16, h * 0.72], [0.22, 0.15], [0.18, 0]], 6, 0.025, seed + c),
          cryMat
        );
        if (c > 0) {
          spire.position.set(Math.cos(ca) * 0.28, 0.25, Math.sin(ca) * 0.28);
          spire.rotation.z = -Math.cos(ca) * 0.42;
          spire.rotation.x = Math.sin(ca) * 0.42;
        } else {
          spire.position.y = 0.3;
        }
        addSoftContour(spire, 1.06, 0x161224);
        spinGroup.add(spire);
      }
    } else {
      // Gleaming ore boulder with golden/mythril protruding veins
      var oreMat = makePainterlyMat({ color: 0xffe066, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.75 });
      var boulder = new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(0.56, 1), 0.14, 3.2, seed + 2, 'stone'), baseMat);
      boulder.position.y = 0.55;
      addSoftContour(boulder, 1.05);
      spinGroup.add(boulder);
      for (var v = 0; v < 4; v++) {
        var va = (v / 4) * Math.PI * 2 + seed;
        var vein = new THREE.Mesh(sculptOrganicGeo(new THREE.DodecahedronGeometry(0.2, 0), 0.04, 4, seed + v), oreMat);
        vein.position.set(Math.cos(va) * 0.42, 0.55 + (v % 2) * 0.18, Math.sin(va) * 0.42);
        spinGroup.add(vein);
      }
    }
    ng.add(spinGroup);
    ng.userData.spinTarget = spinGroup;
    return ng;
  }

  function buildLanternPost(x, z) {
    var PA = global.PainterlyArt;
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : (PA ? PA.makeBarkTexture('#5b3a22') : {});
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    var woodMat = makePainterlyMat({
      color: 0xffffff,
      map: tTex.map || null,
      normalMap: tTex.normalMap || null,
      roughnessMap: tTex.roughnessMap || null,
      roughness: tTex.roughnessMap ? 1.0 : 0.92
    });
    var postPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 1.3, 0.03),
      new THREE.Vector3(0.02, 2.55, -0.02),
      new THREE.Vector3(0.45, 2.75, 0)
    ];
    var postM = new THREE.Mesh(buildVariableTube(postPts, function (u) { return 0.13 - u * 0.05; }, 10, 6), woodMat);
    postM.castShadow = true;
    g.add(postM);

    var orbMat = makePainterlyMat({ color: 0xffe9a3, emissive: 0xff9f1c, emissiveIntensity: 1.25, roughness: 0.3 });
    var bulb = new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.18, 10, 8), 0.02, 4, 2.1), orbMat);
    bulb.name = 'fallbackBulb';
    bulb.position.set(0.45, 2.45, 0);
    g.add(bulb);

    if (PA) {
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: PA.makeGlowSpriteTexture('#ffb347'),
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      }));
      halo.position.set(0.45, 2.45, 0);
      halo.scale.set(1.8, 1.8, 1);
      g.add(halo);
    }
    return g;
  }

  function buildOrganicBoulder(hexColor, scale, seed) {
    var PA = global.PainterlyArt;
    var sTex = PA ? PA.makeCreatureTexture(hexColor || '#6a6d72', 'stone') : {};
    var mat = makePainterlyMat({
      color: 0xffffff,
      map: sTex.map || null,
      normalMap: sTex.normalMap || null,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: sTex.roughnessMap || null,
      roughness: sTex.roughnessMap ? 1.0 : 0.94,
      vertexColors: true
    });
    var geo = sculptOrganicGeo(new THREE.IcosahedronGeometry(0.85, 2), 0.22, 2.4, seed || 4.1, 'stone');
    geo.scale(1.25, 0.72, 1.08);
    var m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(scale || 1);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* ==================== REALMS & FRONTIER LANDMARKS & ROADS ==================== */
  function buildWindmill(x, z, rotY) {
    var PA = global.PainterlyArt;
    var cTex = PA ? PA.makeCottageTextures() : {};
    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(3, 1) : (PA ? PA.makeCreatureTexture('#747066', 'stone') : {});
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : (PA ? PA.makeBarkTexture('#4a321d') : {});

    var g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY || 0;

    var stoneMat = makePainterlyMat({
      color: 0xffffff,
      map: sTex.map || null,
      normalMap: sTex.normalMap || null,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: sTex.roughnessMap || null,
      roughness: sTex.roughnessMap ? 1.0 : 0.94
    });
    var wallMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.wallMap || null,
      normalMap: cTex.wallNormal || null,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: cTex.wallRough || null,
      roughness: cTex.wallRough ? 1.0 : 0.9
    });
    var roofMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.roofMap || null,
      normalMap: cTex.roofNormal || null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: cTex.roofRough || null,
      roughness: cTex.roofRough ? 1.0 : 0.86
    });
    var timberMat = makePainterlyMat({
      color: 0xffffff,
      map: tTex.map || null,
      normalMap: tTex.normalMap || null,
      roughnessMap: tTex.roughnessMap || null,
      roughness: tTex.roughnessMap ? 1.0 : 0.9
    });
    var sailMat = makePainterlyMat({
      color: 0xd4cbb4,
      roughness: 0.92,
      side: THREE.DoubleSide
    });
    var winMat = makePainterlyMat({ color: 0xffd788, emissive: 0xd9822b, emissiveIntensity: 0.72, roughness: 0.4 });

    // Stone lower drum
    var baseGeo = new THREE.CylinderGeometry(2.05, 2.35, 2.1, 12);
    var base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = 1.05;
    base.castShadow = true; base.receiveShadow = true;
    g.add(base);

    // Tapered plaster upper shaft
    var bodyGeo = new THREE.CylinderGeometry(1.5, 2.02, 4.1, 12);
    var body = new THREE.Mesh(bodyGeo, wallMat);
    body.position.y = 4.15;
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // Timber belt rings
    [2.12, 4.2, 6.18].forEach(function (by, bi) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(2.05 - bi * 0.25, 0.11, 7, 16), timberMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = by;
      ring.castShadow = true;
      g.add(ring);
    });

    // Steep wooden conical mill cap
    var capGeo = new THREE.ConeGeometry(1.86, 2.15, 12);
    var cap = new THREE.Mesh(capGeo, roofMat);
    cap.position.y = 7.2;
    cap.castShadow = true; cap.receiveShadow = true;
    g.add(cap);

    // Timber doorway & warm lantern slit
    var door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.55, 0.22), timberMat);
    door.position.set(0, 0.85, 2.15);
    door.castShadow = true;
    g.add(door);

    var win = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), winMat);
    win.position.set(0, 3.85, 1.85);
    g.add(win);

    // Axle hub + 4 weathered lattice windmill sails
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.85, 10), timberMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, 5.65, 1.72);
    hub.castShadow = true;
    g.add(hub);

    var rotor = new THREE.Group();
    rotor.position.set(0, 5.65, 2.08);
    for (var i = 0; i < 4; i++) {
      var armWrap = new THREE.Group();
      armWrap.rotation.z = (i * Math.PI) / 2;

      var spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.9, 0.14), timberMat);
      spar.position.y = 1.95;
      spar.castShadow = true;
      armWrap.add(spar);

      var sail = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 3.1), sailMat);
      sail.position.set(0.48, 2.25, 0.04);
      sail.rotation.y = 0.14;
      sail.castShadow = true;
      sail.receiveShadow = true;
      armWrap.add(sail);

      rotor.add(armWrap);
    }
    g.add(rotor);
    g.userData.rotor = rotor;
    return g;
  }

  function buildStoneWatchtower(x, z, rotY) {
    var PA = global.PainterlyArt;
    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(3, 3) : (PA ? PA.makeCreatureTexture('#6f6c64', 'stone') : {});
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : (PA ? PA.makeBarkTexture('#49311e') : {});

    var g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY || 0;

    var stoneMat = makePainterlyMat({
      color: 0xffffff,
      map: sTex.map || null,
      normalMap: sTex.normalMap || null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: sTex.roughnessMap || null,
      roughness: sTex.roughnessMap ? 1.0 : 0.94
    });
    var timberMat = makePainterlyMat({
      color: 0xffffff,
      map: tTex.map || null,
      normalMap: tTex.normalMap || null,
      roughnessMap: tTex.roughnessMap || null,
      roughness: tTex.roughnessMap ? 1.0 : 0.9
    });

    // Plinth + tapered keep shaft + corbelled battlement deck
    var plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.95, 1.4, 12), stoneMat);
    plinth.position.y = 0.7;
    plinth.castShadow = true; plinth.receiveShadow = true;
    g.add(plinth);

    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.55, 6.2, 12), stoneMat);
    shaft.position.y = 4.4;
    shaft.castShadow = true; shaft.receiveShadow = true;
    g.add(shaft);

    var deck = new THREE.Mesh(new THREE.CylinderGeometry(2.48, 2.18, 0.75, 12), stoneMat);
    deck.position.y = 7.75;
    deck.castShadow = true; deck.receiveShadow = true;
    g.add(deck);

    // Battlement merlons
    for (var m = 0; m < 8; m++) {
      var ma = (m / 8) * Math.PI * 2;
      var merlon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.42), stoneMat);
      merlon.position.set(Math.sin(ma) * 2.18, 8.42, Math.cos(ma) * 2.18);
      merlon.rotation.y = ma;
      merlon.castShadow = true;
      g.add(merlon);
    }

    // Arched oak door & arrow slits
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 0.25), timberMat);
    door.position.set(0, 0.95, 2.58);
    door.castShadow = true;
    g.add(door);

    var slitMat = makePainterlyMat({ color: 0xffd07a, emissive: 0xd97706, emissiveIntensity: 0.75, roughness: 0.35 });
    [3.4, 5.6].forEach(function (sy) {
      var slit = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.65), slitMat);
      slit.position.set(0, sy, 2.38);
      g.add(slit);
    });

    // Iron brazier flame beacon at summit
    var brazier = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.28, 0.42, 8),
      makePainterlyMat({ color: 0x3b3d42, metalness: 0.72, roughness: 0.55 })
    );
    brazier.position.y = 8.32;
    g.add(brazier);

    return g;
  }

  function buildDirtRoadRibbon(pts, width, getHeightFn, roadTex) {
    if (!pts || pts.length < 2) return new THREE.Group();
    var vecs = pts.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); });
    var curve = new THREE.CatmullRomCurve3(vecs);
    var segs = 76;
    var w = width || 3.4;

    var pos = [];
    var uvs = [];
    var cols = [];
    var indices = [];

    for (var i = 0; i <= segs; i++) {
      var t = i / segs;
      var pt = curve.getPoint(t);
      var tan = curve.getTangent(t).normalize();
      var perpX = -tan.z;
      var perpZ = tan.x;
      var halfW = (w * 0.5) * (0.92 + Math.sin(t * 21.0) * 0.08);

      // 3 vertices across road width (left shoulder, crown center, right shoulder)
      for (var s = -1; s <= 1; s++) {
        var rx = pt.x + perpX * halfW * s;
        var rz = pt.z + perpZ * halfW * s;
        var ry = getHeightFn(rx, rz) + (s === 0 ? 0.08 : 0.035);
        pos.push(rx, ry, rz);
        uvs.push(s === -1 ? 0 : (s === 0 ? 0.5 : 1.0), t * 1.4);
        // Subtle darker muddy shoulder darkening
        var shade = s === 0 ? 1.0 : 0.72;
        cols.push(shade, shade * 0.96, shade * 0.92);
      }

      if (i < segs) {
        var row = i * 3;
        var next = (i + 1) * 3;
        indices.push(row, row + 1, next);
        indices.push(row + 1, next + 1, next);
        indices.push(row + 1, row + 2, next + 1);
        indices.push(row + 2, next + 2, next + 1);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    var mat = makePainterlyMat({
      color: 0xffffff,
      map: roadTex && roadTex.map ? roadTex.map : null,
      normalMap: roadTex && roadTex.normalMap ? roadTex.normalMap : null,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: roadTex && roadTex.roughnessMap ? roadTex.roughnessMap : null,
      roughness: roadTex && roadTex.roughnessMap ? 1.0 : 0.96,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexColors: true
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function buildWoodenFence(pts, getHeightFn) {
    var PA = global.PainterlyArt;
    var woodMat = omMatCache.get('fence_wood');
    if (!woodMat) {
      var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : (PA ? PA.makeBarkTexture('#4d3521') : {});
      woodMat = makePainterlyMat({
        color: 0xffffff,
        map: tTex.map || null,
        normalMap: tTex.normalMap || null,
        roughnessMap: tTex.roughnessMap || null,
        roughness: tTex.roughnessMap ? 1.0 : 0.94
      });
      omMatCache.set('fence_wood', woodMat);
    }

    var g = new THREE.Group();
    if (!pts || pts.length < 2) return g;

    var entries = [];
    var postGeo = new THREE.CylinderGeometry(0.085, 0.105, 1.05, 6);
    for (var i = 0; i < pts.length; i++) {
      var x1 = pts[i][0];
      var z1 = pts[i][1];
      var y1 = getHeightFn(x1, z1);
      entries.push({
        geo: postGeo,
        x: x1, y: y1 + 0.46, z: z1,
        rz: ((i % 3) - 1) * 0.04
      });

      if (i < pts.length - 1) {
        var x2 = pts[i + 1][0];
        var z2 = pts[i + 1][1];
        var y2 = getHeightFn(x2, z2);
        var pA = new THREE.Vector3(x1, y1, z1);
        var pB = new THREE.Vector3(x2, y2, z2);
        var dist = pA.distanceTo(pB);
        var mid = pA.clone().lerp(pB, 0.5);
        var yaw = Math.atan2(x2 - x1, z2 - z1);
        var railGeo = new THREE.CylinderGeometry(0.045, 0.052, dist + 0.12, 5);
        railGeo.rotateX(Math.PI / 2);
        [0.42, 0.78].forEach(function (rh) {
          entries.push({
            geo: railGeo,
            x: mid.x, y: mid.y + rh, z: mid.z,
            ry: yaw
          });
        });
      }
    }
    var merged = new THREE.Mesh(mergeMeshEntries(entries, false), woodMat);
    merged.castShadow = true;
    merged.receiveShadow = true;
    g.add(merged);
    return g;
  }

  /* ==================== SKELETAL ANIMATION CLONING & MIXER ==================== */
  function cloneSkinnedGltf(gltf) {
    var src = gltf.scene;
    var clone = src.clone(true);
    var cloneNodes = {};
    clone.traverse(function (n) {
      if (n.name) cloneNodes[n.name] = n;
    });
    clone.traverse(function (n) {
      if (n.isSkinnedMesh && n.skeleton) {
        var newBones = [];
        for (var i = 0; i < n.skeleton.bones.length; i++) {
          var bName = n.skeleton.bones[i].name;
          newBones.push(cloneNodes[bName] || n.skeleton.bones[i]);
        }
        n.bind(new THREE.Skeleton(newBones, n.skeleton.boneInverses), n.bindMatrix);
        n.frustumCulled = false;
      }
    });
    return clone;
  }

  function createAnimController(root, animations, visualPivot) {
    if (!animations || !animations.length || !THREE.AnimationMixer) return null;
    var mixer = new THREE.AnimationMixer(root);
    var actions = {};
    var hipsBone = root.getObjectByName('Hips') || root.getObjectByName('Pelvis') || null;
    var baseHipsY = hipsBone ? hipsBone.position.y : 0;

    for (var i = 0; i < animations.length; i++) {
      var clip = animations[i].clone();
      // Upgrade choppy linear keyframes to smooth Catmull-Rom spline curves for fluid, lifelike movement
      if (THREE.InterpolateSmooth !== undefined && clip.tracks) {
        for (var t = 0; t < clip.tracks.length; t++) {
          var tr = clip.tracks[t];
          if (tr && tr.times && tr.times.length >= 3 && tr.setInterpolation) {
            tr.setInterpolation(THREE.InterpolateSmooth);
          }
        }
      }
      var act = mixer.clipAction(clip);
      if (clip.name === 'Attack') {
        act.setLoop(THREE.LoopOnce, 1);
        act.clampWhenFinished = false;
      } else {
        act.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[clip.name] = act;
    }

    var idleAct = actions.Idle || null;
    var walkAct = actions.Walk || null;
    var atkAct = actions.Attack || null;
    if (idleAct) { idleAct.enabled = true; idleAct.setEffectiveWeight(1); idleAct.play(); }
    if (walkAct) { walkAct.enabled = true; walkAct.setEffectiveWeight(0); walkAct.play(); }

    var ctrl = {
      mixer: mixer,
      actions: actions,
      current: 'Idle',
      attackTimer: 0,
      walkWeight: 0,
      smoothScale: 1.0,
      phase: Math.random() * Math.PI * 2,
      leanPitch: 0,
      bankRoll: 0,
      setState: function (name, speedScale) {
        if (name === 'Attack' && atkAct) {
          ctrl.attackTimer = 0.56;
          atkAct.reset().setEffectiveTimeScale(speedScale || 1.15).setEffectiveWeight(1).play();
          if (idleAct) idleAct.setEffectiveWeight(0.15);
          if (walkAct) walkAct.setEffectiveWeight(0.15);
          ctrl.current = 'Attack';
          return;
        }
        if (ctrl.attackTimer > 0) return;
        if (name === 'Walk' || name === 'Idle') ctrl.current = name;
      },
      update: function (dt, moving, moveSpeedFactor, turnRate) {
        var safeDt = Math.min(0.05, Math.max(0.0001, dt || 0.016));
        var targetWalk = moving ? 1.0 : 0.0;
        var blendRate = 1 - Math.exp(-(moving ? 10.5 : 8.5) * safeDt);
        ctrl.walkWeight += (targetWalk - ctrl.walkWeight) * blendRate;
        var tgtScale = moving ? Math.max(0.55, Math.min(1.85, moveSpeedFactor || 1.0)) : 1.0;
        ctrl.smoothScale += (tgtScale - ctrl.smoothScale) * (1 - Math.exp(-9.0 * safeDt));

        if (ctrl.attackTimer > 0) {
          ctrl.attackTimer = Math.max(0, ctrl.attackTimer - safeDt);
          var atkAlpha = Math.min(1, ctrl.attackTimer / 0.14);
          if (atkAct) atkAct.setEffectiveWeight(atkAlpha);
          if (idleAct) idleAct.setEffectiveWeight((1 - atkAlpha) * (1 - ctrl.walkWeight));
          if (walkAct) walkAct.setEffectiveWeight((1 - atkAlpha) * ctrl.walkWeight);
          if (ctrl.attackTimer === 0) {
            if (atkAct) atkAct.stop();
            ctrl.current = moving ? 'Walk' : 'Idle';
          }
        } else {
          if (idleAct) {
            idleAct.enabled = true;
            idleAct.setEffectiveWeight(Math.max(0.001, 1 - ctrl.walkWeight));
            idleAct.setEffectiveTimeScale(0.92);
          }
          if (walkAct) {
            walkAct.enabled = true;
            walkAct.setEffectiveWeight(ctrl.walkWeight);
            walkAct.setEffectiveTimeScale(ctrl.smoothScale);
          }
        }

        mixer.update(safeDt);

        // Prevent skeletal Hips animation dip from ever pushing character feet below y = 0
        if (hipsBone && hipsBone.position.y < baseHipsY - 0.015) {
          hipsBone.position.y = baseHipsY - 0.015;
        }

        // Subtle, fluid forward momentum lean + turn banking on visual wrapper
        if (visualPivot) {
          ctrl.phase += safeDt * (moving ? (6.4 * ctrl.smoothScale) : 1.8);
          var goalPitch = ctrl.walkWeight * Math.min(0.11, 0.055 * ctrl.smoothScale);
          var goalBank = Math.max(-0.12, Math.min(0.12, -(turnRate || 0) * 0.055 * ctrl.walkWeight));
          var pBlend = 1 - Math.exp(-9.5 * safeDt);
          ctrl.leanPitch += (goalPitch - ctrl.leanPitch) * pBlend;
          ctrl.bankRoll += (goalBank - ctrl.bankRoll) * pBlend;
          visualPivot.rotation.x = ctrl.leanPitch;
          visualPivot.rotation.z = ctrl.bankRoll + Math.sin(ctrl.phase) * 0.018 * ctrl.walkWeight;
          // Gentle positive-only weight shift on stride (never drops below 0!)
          visualPivot.position.y = Math.abs(Math.sin(ctrl.phase)) * 0.032 * ctrl.walkWeight;
        }
      }
    };
    return ctrl;
  }

  /* ==================== REAL 3D SKELETAL MONSTER & DRAGON LOADER (30 SCULPTED CC0 GLBs) ==================== */
  var MONSTER_GLB_SPECS = {
    treant:         { url: 'assets/cc0/monsters/treant.glb?v=20',         height: 2.05, rotY: 0 },
    wolf:           { url: 'assets/cc0/monsters/wolf.glb?v=20',           height: 1.28, rotY: 0 },
    boar:           { url: 'assets/cc0/monsters/boar.glb?v=20',           height: 1.22, rotY: 0 },
    goblin:         { url: 'assets/cc0/monsters/goblin.glb?v=20',         height: 1.56, rotY: 0 },
    spider:         { url: 'assets/cc0/monsters/spider.glb?v=20',         height: 1.18, rotY: 0 },
    skeleton:       { url: 'assets/cc0/monsters/skeleton.glb?v=20',       height: 2.05, rotY: 0 },
    orc:            { url: 'assets/cc0/monsters/orc.glb?v=20',            height: 2.12, rotY: 0 },
    gargoyle:       { url: 'assets/cc0/monsters/gargoyle.glb?v=20',       height: 2.08, rotY: 0 },
    golem:          { url: 'assets/cc0/monsters/golem.glb?v=20',          height: 2.28, rotY: 0 },
    abyssal:        { url: 'assets/cc0/monsters/abyssal.glb?v=20',        height: 2.18, rotY: 0 },
    wyvern:         { url: 'assets/cc0/monsters/wyvern.glb?v=20',         height: 2.18, rotY: 0 },
    minotaur:       { url: 'assets/cc0/monsters/minotaur.glb?v=20',       height: 2.26, rotY: 0 },
    werewolf:       { url: 'assets/cc0/monsters/werewolf.glb?v=20',       height: 2.04, rotY: 0 },
    chimera:        { url: 'assets/cc0/monsters/chimera.glb?v=20',        height: 2.35, rotY: 0 },
    troll:          { url: 'assets/cc0/monsters/troll.glb?v=20',          height: 2.24, rotY: 0 },
    ogre:           { url: 'assets/cc0/monsters/ogre.glb?v=20',           height: 2.32, rotY: 0 },
    lich:           { url: 'assets/cc0/monsters/lich.glb?v=20',           height: 2.08, rotY: 0 },
    griffin:        { url: 'assets/cc0/monsters/griffin.glb?v=20',        height: 2.15, rotY: 0 },
    cerberus:       { url: 'assets/cc0/monsters/cerberus.glb?v=20',       height: 1.65, rotY: 0 },
    manticore:      { url: 'assets/cc0/monsters/manticore.glb?v=20',      height: 2.18, rotY: 0 },
    mimic:          { url: 'assets/cc0/monsters/mimic.glb?v=17',          height: 1.52, rotY: 0 },
    dragon_emerald: { url: 'assets/cc0/monsters/dragon_emerald.glb?v=20', height: 2.38, rotY: 0, isDragon: true },
    dragon_crimson: { url: 'assets/cc0/monsters/dragon_crimson.glb?v=20', height: 2.52, rotY: 0, isDragon: true },
    dragon_frost:   { url: 'assets/cc0/monsters/dragon_frost.glb?v=20',   height: 2.48, rotY: 0, isDragon: true },
    dragon_storm:   { url: 'assets/cc0/monsters/dragon_storm.glb?v=20',   height: 2.48, rotY: 0, isDragon: true },
    dragon_venom:   { url: 'assets/cc0/monsters/dragon_venom.glb?v=20',   height: 2.36, rotY: 0, isDragon: true },
    dragon_solar:   { url: 'assets/cc0/monsters/dragon_solar.glb?v=20',   height: 2.58, rotY: 0, isDragon: true },
    dragon_shadow:  { url: 'assets/cc0/monsters/dragon_shadow.glb?v=20',  height: 2.56, rotY: 0, isDragon: true },
    dragon_undead:  { url: 'assets/cc0/monsters/dragon_undead.glb?v=20',  height: 2.60, rotY: 0, isDragon: true },
    dragon_elder:   { url: 'assets/cc0/monsters/dragon_elder.glb?v=20',   height: 2.88, rotY: 0, isDragon: true }
  };

  function normalizeGlbToHeight(root, targetHeight, groundOnY0) {
    root.position.set(0, 0, 0);
    root.scale.setScalar(1);
    root.updateMatrixWorld(true);
    // Compute exact local bounding box directly from mesh geometries (bulletproof for SkinnedMeshes too!)
    var box = new THREE.Box3();
    var invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    var tmpMat = new THREE.Matrix4();
    var tmpBox = new THREE.Box3();
    var foundMesh = false;
    root.traverse(function (n) {
      if (n.isMesh && n.geometry) {
        if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
        if (n.geometry.boundingBox && !n.geometry.boundingBox.isEmpty()) {
          tmpBox.copy(n.geometry.boundingBox);
          tmpMat.multiplyMatrices(invRoot, n.matrixWorld);
          tmpBox.applyMatrix4(tmpMat);
          box.union(tmpBox);
          foundMesh = true;
        }
      }
    });
    if (!foundMesh || box.isEmpty()) box.setFromObject(root);
    var size = new THREE.Vector3();
    var center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    var maxSpan = Math.max(0.05, size.y);
    var sc = targetHeight / maxSpan;
    root.scale.setScalar(sc);
    root.position.set(
      -center.x * sc,
      groundOnY0 ? (-box.min.y * sc + 0.025) : (-center.y * sc),
      -center.z * sc
    );
    return size.clone().multiplyScalar(sc);
  }

  /* ==================== 9 ARTICULATED 3D QUADRUPED WINGED DRAGON VARIANTS ==================== */
  var DRAGON_SPECS = {
    dragon_emerald: { scales: '#1d7a46', belly: '#a7e3a1', wing: '#2cb67d', horn: '#d6cca9', eye: '#fbbf24', breath: '#34d399', height: 2.35, wingSpan: 2.55, hornStyle: 'antler',  tailStyle: 'spade' },
    dragon_crimson: { scales: '#a61c1c', belly: '#f59e0b', wing: '#dc4c18', horn: '#2d2522', eye: '#ff5a1f', breath: '#ff4500', height: 2.55, wingSpan: 2.80, hornStyle: 'swept',   tailStyle: 'spike' },
    dragon_frost:   { scales: '#1d6fa5', belly: '#e0f2fe', wing: '#67c8f8', horn: '#bae6fd', eye: '#38bdf8', breath: '#38bdf8', height: 2.52, wingSpan: 2.75, hornStyle: 'crystal', tailStyle: 'crystal' },
    dragon_storm:   { scales: '#27449c', belly: '#facc15', wing: '#38bdf8', horn: '#fde047', eye: '#fef08a', breath: '#60a5fa', height: 2.48, wingSpan: 2.85, hornStyle: 'swept',   tailStyle: 'fork' },
    dragon_venom:   { scales: '#2f5d2b', belly: '#bef264', wing: '#65a30d', horn: '#4b3e2a', eye: '#a3e635', breath: '#84cc16', height: 2.40, wingSpan: 2.65, hornStyle: 'curved',  tailStyle: 'stinger' },
    dragon_solar:   { scales: '#c88c1a', belly: '#fef3c7', wing: '#fbbf24', horn: '#fffbeb', eye: '#fde047', breath: '#facc15', height: 2.62, wingSpan: 2.95, hornStyle: 'crown',   tailStyle: 'spade' },
    dragon_shadow:  { scales: '#201930', belly: '#5b457d', wing: '#9333ea', horn: '#c4b5fd', eye: '#d946ef', breath: '#a855f7', height: 2.60, wingSpan: 2.92, hornStyle: 'curved',  tailStyle: 'crescent' },
    dragon_undead:  { scales: '#d6cfc0', belly: '#334155', wing: '#0ea5e9', horn: '#f1f5f9', eye: '#38bdf8', breath: '#38bdf8', height: 2.65, wingSpan: 2.90, hornStyle: 'bone',    tailStyle: 'mace', undead: true },
    dragon_elder:   { scales: '#52142a', belly: '#f59e0b', wing: '#d946ef', horn: '#fde68a', eye: '#f43f5e', breath: '#ff2bd6', height: 2.95, wingSpan: 3.35, hornStyle: 'elder4',  tailStyle: 'tri' }
  };

  function makeDragonWingMesh(side, span, wingMat, boneMat) {
    var pivot = new THREE.Group();
    // Upper wing arm going up & outward
    var armLen = span * 0.44;
    var foreLen = span * 0.56;
    var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, armLen, 7), boneMat);
    arm.rotation.z = side * -1.02;
    arm.position.set(side * armLen * 0.42, armLen * 0.24, 0.08);
    arm.castShadow = true;
    pivot.add(arm);

    var wrist = new THREE.Vector3(side * armLen * 0.84, armLen * 0.48, 0.16);
    var elbow = new THREE.Vector3(side * armLen * 0.36, armLen * 0.22, -0.04);

    // Wrist spur / claw
    var spur = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), boneMat);
    spur.position.copy(wrist).add(new THREE.Vector3(0, 0.12, 0.09));
    spur.rotation.x = 0.5;
    pivot.add(spur);

    // 4 fanned wing fingers radiating outward & backward
    var tips = [
      new THREE.Vector3(side * (armLen * 0.84 + foreLen * 0.96), armLen * 0.52 + foreLen * 0.22, -0.18),
      new THREE.Vector3(side * (armLen * 0.84 + foreLen * 0.78), armLen * 0.28, -0.68),
      new THREE.Vector3(side * (armLen * 0.84 + foreLen * 0.44), -0.02, -0.96),
      new THREE.Vector3(side * (armLen * 0.42), -0.14, -0.92)
    ];
    for (var fi = 0; fi < tips.length; fi++) {
      var dir = tips[fi].clone().sub(wrist);
      var fLen = dir.length();
      var finger = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.046, fLen, 6), boneMat);
      finger.position.copy(wrist).addScaledVector(dir, 0.5);
      finger.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      finger.castShadow = true;
      pivot.add(finger);
    }

    // Continuous leathery scalloped wing membrane triangles
    var flankFront = new THREE.Vector3(side * 0.12, 0.05, 0.10);
    var flankBack = new THREE.Vector3(side * 0.12, -0.12, -0.78);
    var triVerts = [];
    function pushTri(a, b, c) {
      triVerts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
    pushTri(flankFront, wrist, elbow);
    pushTri(elbow, wrist, tips[3]);
    pushTri(flankFront, elbow, flankBack);
    pushTri(elbow, tips[3], flankBack);
    pushTri(wrist, tips[0], tips[1]);
    pushTri(wrist, tips[1], tips[2]);
    pushTri(wrist, tips[2], tips[3]);

    var memGeo = new THREE.BufferGeometry();
    memGeo.setAttribute('position', new THREE.Float32BufferAttribute(triVerts, 3));
    memGeo.computeVertexNormals();
    var mem = new THREE.Mesh(memGeo, wingMat);
    mem.castShadow = true;
    pivot.add(mem);
    return pivot;
  }

  function makeDragonLeg(isFront, side, scaleMat, clawMat) {
    var hip = new THREE.Group();
    var thighLen = isFront ? 0.52 : 0.58;
    var shinLen = isFront ? 0.46 : 0.48;
    var thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, thighLen, 8), scaleMat);
    thigh.position.set(0, -thighLen * 0.45, isFront ? 0.05 : -0.08);
    thigh.rotation.x = isFront ? -0.22 : 0.28;
    thigh.castShadow = true;
    hip.add(thigh);

    var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, shinLen, 7), scaleMat);
    shin.position.set(0, -thighLen * 0.85 - shinLen * 0.42, isFront ? -0.02 : -0.12);
    shin.rotation.x = isFront ? 0.18 : -0.18;
    shin.castShadow = true;
    hip.add(shin);

    var footY = -(thighLen * 0.85 + shinLen * 0.84);
    var paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), scaleMat);
    paw.scale.set(1.05, 0.55, 1.35);
    paw.position.set(0, footY, isFront ? 0.08 : 0.0);
    hip.add(paw);

    for (var c = -1; c <= 1; c++) {
      var claw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 5), clawMat);
      claw.rotation.x = Math.PI * 0.44;
      claw.position.set(c * 0.065, footY - 0.02, (isFront ? 0.08 : 0.0) + 0.15);
      hip.add(claw);
    }
    return hip;
  }

  function buildDragonVisual(arch, colorHex, isShadowAlly, anim) {
    var sp = DRAGON_SPECS[arch] || DRAGON_SPECS.dragon_crimson;
    var root = new THREE.Group();

    var scaleCol = new THREE.Color(isShadowAlly ? '#1d2244' : sp.scales);
    if (!isShadowAlly && colorHex) scaleCol.lerp(new THREE.Color(colorHex), 0.22);
    var bellyCol = new THREE.Color(isShadowAlly ? '#312e81' : sp.belly);
    var wingCol = new THREE.Color(isShadowAlly ? '#6366f1' : sp.wing);
    var hornCol = new THREE.Color(isShadowAlly ? '#c4b5fd' : sp.horn);
    var eyeCol = new THREE.Color(isShadowAlly ? '#38bdf8' : sp.eye);
    var breathCol = new THREE.Color(isShadowAlly ? '#818cf8' : sp.breath);

    var scaleMat = new THREE.MeshStandardMaterial({
      color: scaleCol, roughness: 0.46, metalness: sp.hornStyle === 'crown' ? 0.45 : 0.18,
      emissive: isShadowAlly ? new THREE.Color(0x3730a3) : new THREE.Color(0x000000),
      emissiveIntensity: isShadowAlly ? 0.55 : 0,
      transparent: isShadowAlly, opacity: isShadowAlly ? 0.90 : 1.0
    });
    var bellyMat = new THREE.MeshStandardMaterial({
      color: bellyCol, roughness: 0.55, metalness: 0.12,
      emissive: sp.undead ? breathCol : (isShadowAlly ? new THREE.Color(0x4f46e5) : new THREE.Color(0x000000)),
      emissiveIntensity: sp.undead ? 0.55 : (isShadowAlly ? 0.4 : 0)
    });
    var wingMat = new THREE.MeshStandardMaterial({
      color: wingCol, roughness: 0.52, metalness: 0.1, side: THREE.DoubleSide,
      transparent: true, opacity: isShadowAlly ? 0.72 : 0.88,
      emissive: isShadowAlly ? new THREE.Color(0x4f46e5) : breathCol,
      emissiveIntensity: isShadowAlly ? 0.55 : 0.16
    });
    var hornMat = new THREE.MeshStandardMaterial({ color: hornCol, roughness: 0.34, metalness: 0.25 });
    var eyeMat = new THREE.MeshBasicMaterial({ color: eyeCol });
    var throatMat = new THREE.MeshBasicMaterial({ color: breathCol });

    [scaleMat, bellyMat, wingMat, hornMat].forEach(function (m) {
      m.userData = { baseEmissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000), baseEmissiveIntensity: m.emissiveIntensity || 0 };
      if (anim && anim.mats) anim.mats.push(m);
    });

    var bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.98;
    root.add(bodyPivot);

    // Muscular chest, barrel torso & haunches
    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), scaleMat);
    chest.scale.set(0.92, 0.88, 1.32);
    chest.position.set(0, 0.14, 0.44);
    chest.castShadow = true;
    bodyPivot.add(chest);

    var midBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 1.15, 10), scaleMat);
    midBody.rotation.x = Math.PI / 2;
    midBody.scale.set(0.92, 1.0, 0.84);
    midBody.position.set(0, 0.08, -0.05);
    midBody.castShadow = true;
    bodyPivot.add(midBody);

    var haunch = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), scaleMat);
    haunch.scale.set(0.95, 0.86, 1.15);
    haunch.position.set(0, 0.06, -0.58);
    haunch.castShadow = true;
    bodyPivot.add(haunch);

    // Armored belly scutes (or glowing undead ribcage)
    for (var bi = 0; bi < 6; bi++) {
      var scute = new THREE.Mesh(
        sp.undead ? new THREE.TorusGeometry(0.36 - bi * 0.018, 0.045, 6, 12, Math.PI * 1.15) : new THREE.SphereGeometry(0.38 - bi * 0.02, 8, 6),
        sp.undead ? hornMat : bellyMat
      );
      if (sp.undead) {
        scute.rotation.x = Math.PI * 0.5;
        scute.rotation.z = -Math.PI * 0.07;
        scute.position.set(0, 0.04, 0.52 - bi * 0.22);
      } else {
        scute.scale.set(0.86, 0.36, 0.56);
        scute.position.set(0, -0.22 + bi * 0.01, 0.56 - bi * 0.22);
      }
      bodyPivot.add(scute);
    }
    if (sp.undead) {
      var core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), throatMat);
      core.scale.set(0.85, 0.85, 1.8);
      core.position.set(0, 0.08, 0.1);
      bodyPivot.add(core);
    }

    // Dorsal spine ridge down the back
    for (var ds = 0; ds < 7; ds++) {
      var spn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26 + (ds === 2 ? 0.10 : 0), 5), hornMat);
      spn.position.set(0, 0.52 - ds * 0.02, 0.58 - ds * 0.22);
      spn.rotation.x = -0.35;
      bodyPivot.add(spn);
    }

    // Articulated Sinuous Neck + Sculpted Dragon Head + Hinged Jaw
    var neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.34, 0.86);
    bodyPivot.add(neckPivot);

    var n1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 0.62, 9), scaleMat);
    n1.rotation.x = 0.55;
    n1.position.set(0, 0.24, 0.20);
    n1.castShadow = true;
    neckPivot.add(n1);

    var n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.56, 9), scaleMat);
    n2.rotation.x = 0.26;
    n2.position.set(0, 0.66, 0.36);
    n2.castShadow = true;
    neckPivot.add(n2);

    for (var ns = 0; ns < 3; ns++) {
      var nSp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.20, 5), hornMat);
      nSp.position.set(0, 0.24 + ns * 0.23, 0.02 + ns * 0.08);
      nSp.rotation.x = -0.75;
      neckPivot.add(nSp);
    }

    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.94, 0.44);
    neckPivot.add(headPivot);

    var cranium = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), scaleMat);
    cranium.scale.set(0.95, 0.82, 1.25);
    cranium.castShadow = true;
    headPivot.add(cranium);

    var snout = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.17, 0.52), scaleMat);
    snout.position.set(0, -0.02, 0.36);
    snout.castShadow = true;
    headPivot.add(snout);

    var noseTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 6), scaleMat);
    noseTip.rotation.x = Math.PI * 0.5;
    noseTip.position.set(0, -0.01, 0.68);
    headPivot.add(noseTip);

    // Glowing Elemental Throat Inside Mouth
    var throat = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), throatMat);
    throat.position.set(0, -0.08, 0.28);
    headPivot.add(throat);

    // Lower Hinged Jaw with Fangs
    var jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.10, 0.10);
    headPivot.add(jawPivot);
    var jaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.44), bellyMat);
    jaw.position.set(0, -0.04, 0.22);
    jawPivot.add(jaw);
    for (var fg = -1; fg <= 1; fg += 2) {
      var fangU = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.12, 5), hornMat);
      fangU.rotation.x = Math.PI;
      fangU.position.set(fg * 0.09, -0.12, 0.52);
      headPivot.add(fangU);
      var fangL = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 5), hornMat);
      fangL.position.set(fg * 0.07, 0.03, 0.38);
      jawPivot.add(fangL);
    }

    // Brow ridges & Glowing Slitted Eyes
    for (var es = -1; es <= 1; es += 2) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), eyeMat);
      eye.scale.set(0.65, 0.72, 1.25);
      eye.position.set(es * 0.16, 0.06, 0.18);
      headPivot.add(eye);
      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.24), hornMat);
      brow.position.set(es * 0.17, 0.12, 0.18);
      brow.rotation.z = es * -0.25;
      headPivot.add(brow);
    }

    // Swept Draconic Horns (Variant Styles!)
    var hornCount = sp.hornStyle === 'elder4' ? 2 : 1;
    for (var hs = -1; hs <= 1; hs += 2) {
      for (var hc = 0; hc < hornCount; hc++) {
        var hLen = sp.hornStyle === 'elder4' ? (0.72 - hc * 0.16) : (sp.hornStyle === 'crown' ? 0.65 : 0.58);
        var horn = new THREE.Mesh(new THREE.ConeGeometry(0.068 - hc * 0.014, hLen, 7), hornMat);
        horn.position.set(hs * (0.16 + hc * 0.12), 0.24 - hc * 0.08, -0.22 - hc * 0.04);
        horn.rotation.x = -0.95 - hc * 0.18;
        horn.rotation.z = hs * (-0.36 - hc * 0.26);
        headPivot.add(horn);
        if (sp.hornStyle === 'antler' || sp.hornStyle === 'crystal') {
          var tine = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.26, 5), hornMat);
          tine.position.set(hs * 0.25, 0.34, -0.20);
          tine.rotation.z = hs * -0.5;
          headPivot.add(tine);
        }
      }
      // Cheek frill spike
      var frill = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 5), hornMat);
      frill.position.set(hs * 0.22, -0.02, -0.10);
      frill.rotation.z = hs * -1.15;
      frill.rotation.x = -0.5;
      headPivot.add(frill);
    }

    // 4 Articulated Quadruped Clawed Legs
    var legFL = makeDragonLeg(true, -1, scaleMat, hornMat); legFL.position.set(-0.46, -0.04, 0.56); bodyPivot.add(legFL);
    var legFR = makeDragonLeg(true,  1, scaleMat, hornMat); legFR.position.set( 0.46, -0.04, 0.56); bodyPivot.add(legFR);
    var legBL = makeDragonLeg(false,-1, scaleMat, hornMat); legBL.position.set(-0.44, -0.02, -0.58); bodyPivot.add(legBL);
    var legBR = makeDragonLeg(false, 1, scaleMat, hornMat); legBR.position.set( 0.44, -0.02, -0.58); bodyPivot.add(legBR);

    // Huge Articulated Bat-like Dragon Wings
    var wingL = makeDragonWingMesh(-1, sp.wingSpan, wingMat, scaleMat);
    wingL.position.set(-0.34, 0.36, 0.28);
    bodyPivot.add(wingL);
    var wingR = makeDragonWingMesh(1, sp.wingSpan, wingMat, scaleMat);
    wingR.position.set(0.34, 0.36, 0.28);
    bodyPivot.add(wingR);

    // Sinuous 5-Segment Whipping Tail + Variant Spade/Spike Tip
    var tailSegs = [];
    var tailParent = bodyPivot;
    for (var ts = 0; ts < 5; ts++) {
      var segPivot = new THREE.Group();
      segPivot.position.set(0, ts === 0 ? 0.04 : -0.02, ts === 0 ? -0.92 : -0.44);
      var rTop = 0.26 * Math.pow(0.76, ts);
      var rBot = 0.26 * Math.pow(0.76, ts + 1);
      var segMesh = new THREE.Mesh(new THREE.CylinderGeometry(rBot, rTop, 0.48, 7), scaleMat);
      segMesh.rotation.x = Math.PI / 2;
      segMesh.position.z = -0.22;
      segMesh.castShadow = true;
      segPivot.add(segMesh);
      var tRidge = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), hornMat);
      tRidge.position.set(0, rTop + 0.05, -0.22);
      tRidge.rotation.x = -0.4;
      segPivot.add(tRidge);
      if (ts === 4) {
        var tip = new THREE.Mesh(
          sp.tailStyle === 'mace' ? new THREE.DodecahedronGeometry(0.18, 0) : new THREE.ConeGeometry(0.16, 0.42, 4),
          hornMat
        );
        tip.rotation.x = -Math.PI / 2;
        tip.scale.set(1.3, 1.0, 0.45);
        tip.position.set(0, 0, -0.52);
        segPivot.add(tip);
      }
      tailParent.add(segPivot);
      tailSegs.push(segPivot);
      tailParent = segPivot;
    }

    // Normalize overall standing height cleanly on y = 0
    normalizeGlbToHeight(root, sp.height || 2.5, true);

    var dTime = Math.random() * 10;
    var atkPulse = 0;
    var ctrl = {
      setState: function (stName) {
        if (stName === 'Attack') atkPulse = 1.0;
      },
      update: function (dt, moving, speedScale) {
        var spd = (speedScale || 1.0);
        dTime += dt * (moving ? 5.2 * spd : 2.1);
        if (atkPulse > 0) atkPulse = Math.max(0, atkPulse - dt * 2.2);

        // Quadruped walking stride
        var stride = moving ? 0.56 : 0.04;
        var sA = Math.sin(dTime) * stride;
        var sB = Math.sin(dTime + Math.PI) * stride;
        legFL.rotation.x = sA;
        legBR.rotation.x = sA * 0.9;
        legFR.rotation.x = sB;
        legBL.rotation.x = sB * 0.9;

        // Majestic dragon wing beats (faster during attack & stalking)
        var flapFreq = moving ? 1.05 : 0.85;
        var flapAmp = atkPulse > 0 ? 0.55 : (moving ? 0.36 : 0.18);
        var flap = Math.sin(dTime * flapFreq) * flapAmp + (atkPulse * 0.32);
        wingL.rotation.z = 0.22 + flap;
        wingR.rotation.z = -0.22 - flap;
        wingL.rotation.y = 0.16 - flap * 0.25;
        wingR.rotation.y = -0.16 + flap * 0.25;

        // Neck lunge & jaw roar during breath/melee attack
        neckPivot.rotation.x = Math.sin(dTime * 0.7) * 0.06 + atkPulse * 0.34;
        headPivot.rotation.x = -atkPulse * 0.22;
        jawPivot.rotation.x = 0.08 + Math.abs(Math.sin(dTime * 0.6)) * 0.06 + atkPulse * 0.55;

        // Sinuous tail sway
        for (var ti = 0; ti < tailSegs.length; ti++) {
          tailSegs[ti].rotation.y = Math.sin(dTime * 0.9 - ti * 0.65) * (0.14 + ti * 0.04);
        }
      }
    };

    return { group: root, ctrl: ctrl };
  }

  function buildOrganicMonsterMesh(def, opts) {
    opts = opts || {};
    var arch = def.archetype;
    var isShadowAlly = !!opts.shadowAlly;

    var g = new THREE.Group();
    var visualPivot = new THREE.Group();
    g.add(visualPivot);

    var anim = {
      kind: arch,
      visualPivot: visualPivot,
      ctrl: null,
      mats: [],
      isShadowAlly: isShadowAlly
    };

    var spec = MONSTER_GLB_SPECS[arch] || MONSTER_GLB_SPECS.goblin;
    var tintCol = new THREE.Color(isShadowAlly ? '#38bdf8' : (def.color || '#ffffff'));
    var tintAmt = spec.isDragon ? 0.10 : 0.18;
    loadCachedGltf(spec.url, function (gltf) {
      if (!gltf || !gltf.scene) return;
      var holder = new THREE.Group();
      var model = (gltf.animations && gltf.animations.length) ? cloneSkinnedGltf(gltf) : gltf.scene.clone();
      model.traverse(function (n) {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          if (n.material) {
            var cloneMat = function (m) {
              var cm = m.clone();
              if (isShadowAlly) {
                if (cm.color) cm.color.setHex(0x161b33);
                cm.emissive = new THREE.Color(0x4f46e5);
                cm.emissiveIntensity = 0.72;
                cm.transparent = true;
                cm.opacity = 0.88;
              } else if (cm.color) {
                cm.color.lerp(tintCol, tintAmt);
              }
              cm.envMapIntensity = 1.12;
              cm.userData = cm.userData || {};
              cm.userData.baseEmissive = cm.emissive ? cm.emissive.clone() : new THREE.Color(0x000000);
              cm.userData.baseEmissiveIntensity = cm.emissiveIntensity || 0;
              anim.mats.push(cm);
              return cm;
            };
            n.material = Array.isArray(n.material) ? n.material.map(cloneMat) : cloneMat(n.material);
          }
        }
      });
      normalizeGlbToHeight(model, spec.height, true);
      holder.rotation.y = spec.rotY || 0;
      holder.add(model);
      visualPivot.add(holder);
      anim.ctrl = createAnimController(model, gltf.animations, visualPivot);
    });

    g.scale.setScalar(def.scale || 1);
    g.userData.anim = anim;
    return g;
  }

  /* ==================== ANIMATED 3D HERO KNIGHT (3RD PERSON + SOCKETED GEAR) ==================== */
  function buildHeroCharacterMesh() {
    var root = new THREE.Group();
    var ctrlHolder = {
      group: root,
      ctrl: null,
      rightHandSocket: new THREE.Group(),
      leftHandSocket: new THREE.Group(),
      weaponUrl: '',
      shieldUrl: '',
      slashTrailMat: null,
      slashTrailMesh: null,
      heroMats: [],
      setEquipment: function (weaponItem, shieldItem) {
        var wUrl = selectWeaponAssetUrl(weaponItem);
        var sUrl = selectShieldAssetUrl(shieldItem);
        var wKey = wUrl + (wUrl === '__pickaxe__' && weaponItem ? ('_' + weaponItem.rarity) : '');
        if (wKey !== ctrlHolder.weaponUrl) {
          ctrlHolder.weaponUrl = wKey;
          if (wUrl === '__pickaxe__') {
            while (ctrlHolder.rightHandSocket.children.length) ctrlHolder.rightHandSocket.remove(ctrlHolder.rightHandSocket.children[0]);
            var pk = buildProceduralPickaxeGroup(weaponItem);
            pk.rotation.x = Math.PI * 0.44;
            pk.position.set(-0.02, -0.34, 0.08);
            ctrlHolder.rightHandSocket.add(pk);
          } else {
            loadCachedGltf(wUrl, function (gltf) {
              if (ctrlHolder.weaponUrl !== wKey || !gltf || !gltf.scene) return;
              while (ctrlHolder.rightHandSocket.children.length) ctrlHolder.rightHandSocket.remove(ctrlHolder.rightHandSocket.children[0]);
              var m = gltf.scene.clone();
              var b0 = new THREE.Box3().setFromObject(m);
              var sz0 = new THREE.Vector3(); b0.getSize(sz0);
              var tLen = (wUrl.indexOf('staff') !== -1) ? 1.45 : (wUrl.indexOf('wand') !== -1) ? 0.72 : 1.05;
              var sc = tLen / Math.max(0.05, sz0.y);
              m.scale.setScalar(sc);
              var box = new THREE.Box3().setFromObject(m);
              var ctr = new THREE.Vector3(); box.getCenter(ctr);
              var sz = new THREE.Vector3(); box.getSize(sz);
              var wrap = new THREE.Group();
              m.position.set(-ctr.x, -box.min.y, -ctr.z);
              if (sz.x > sz.z * 1.4) m.rotation.y = Math.PI / 2;
              wrap.add(m);
              wrap.rotation.x = Math.PI * 0.44;
              wrap.position.set(-0.02, -0.34, 0.08);
              m.traverse(function (n) { if (n.isMesh) { n.castShadow = true; } });
              ctrlHolder.rightHandSocket.add(wrap);
            });
          }
        }
        if (sUrl !== ctrlHolder.shieldUrl) {
          ctrlHolder.shieldUrl = sUrl;
          loadCachedGltf(sUrl, function (gltf) {
            if (ctrlHolder.shieldUrl !== sUrl || !gltf || !gltf.scene) return;
            while (ctrlHolder.leftHandSocket.children.length) ctrlHolder.leftHandSocket.remove(ctrlHolder.leftHandSocket.children[0]);
            var m = gltf.scene.clone();
            var b0 = new THREE.Box3().setFromObject(m);
            var sz0 = new THREE.Vector3(); b0.getSize(sz0);
            var sc = 0.62 / Math.max(0.05, sz0.y);
            m.scale.setScalar(sc);
            var box = new THREE.Box3().setFromObject(m);
            var ctr = new THREE.Vector3(); box.getCenter(ctr);
            m.position.set(-ctr.x, -ctr.y, -ctr.z);
            m.rotation.y = Math.PI / 2;
            var wrap = new THREE.Group();
            wrap.add(m);
            wrap.position.set(0.08, -0.30, 0.06);
            m.traverse(function (n) { if (n.isMesh) { n.castShadow = true; } });
            ctrlHolder.leftHandSocket.add(wrap);
          });
        }
      }
    };

    // Crescent 3D sword arc ribbon attached to hero chest height
    var arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 1.35, 0.45),
      new THREE.Vector3(0.15, 1.15, 1.25),
      new THREE.Vector3(-0.95, 0.92, 0.55)
    ]);
    ctrlHolder.slashTrailMat = new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    ctrlHolder.slashTrailMesh = new THREE.Mesh(
      buildVariableTube(arcCurve.points, function (u) { return Math.sin(u * Math.PI) * 0.14; }, 16, 6, false),
      ctrlHolder.slashTrailMat
    );
    root.add(ctrlHolder.slashTrailMesh);

    loadCachedGltf('assets/cc0/village/player_hero.glb', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var model = cloneSkinnedGltf(gltf);
      normalizeGlbToHeight(model, 1.88, true);
      model.traverse(function (n) {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          if (n.material) {
            var cm = n.material.clone();
            cm.envMapIntensity = 1.22;
            ctrlHolder.heroMats.push(cm);
            n.material = cm;
          }
        }
      });
      // Attach equipment sockets cleanly to skeleton hand/arm bones
      var armR = model.getObjectByName('ArmR');
      var armL = model.getObjectByName('ArmL');
      if (armR) armR.add(ctrlHolder.rightHandSocket);
      else model.add(ctrlHolder.rightHandSocket);
      if (armL) armL.add(ctrlHolder.leftHandSocket);
      else model.add(ctrlHolder.leftHandSocket);

      var heroPivot = new THREE.Group();
      heroPivot.add(model);
      root.add(heroPivot);
      ctrlHolder.ctrl = createAnimController(model, gltf.animations, heroPivot);
    });

    return ctrlHolder;
  }

  function buildAnimatedGuardOrNpc(url, targetHeight, facingYaw) {
    var holder = new THREE.Group();
    if (facingYaw) holder.rotation.y = facingYaw;
    var ctrlRef = { group: holder, ctrl: null };
    loadCachedGltf(url, function (gltf) {
      if (!gltf || !gltf.scene) return;
      var model = (gltf.animations && gltf.animations.length) ? cloneSkinnedGltf(gltf) : gltf.scene.clone();
      normalizeGlbToHeight(model, targetHeight || 1.92, true);
      model.traverse(function (n) {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          if (n.material && n.material.envMapIntensity !== undefined) n.material.envMapIntensity = 1.15;
        }
      });
      var npcPivot = new THREE.Group();
      npcPivot.add(model);
      holder.add(npcPivot);
      ctrlRef.ctrl = createAnimController(model, gltf.animations, npcPivot);
      holder.userData.animCtrl = ctrlRef.ctrl;
    });
    return ctrlRef;
  }

  function buildRemotePlayerAvatar() {
    var av = new THREE.Group();
    loadCachedGltf('assets/cc0/village/player_hero.glb', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var model = cloneSkinnedGltf(gltf);
      normalizeGlbToHeight(model, 1.88, true);
      model.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      var avPivot = new THREE.Group();
      avPivot.add(model);
      av.add(avPivot);
      var c = createAnimController(model, gltf.animations, avPivot);
      if (c) av.userData.animCtrl = c;
    });
    return av;
  }

  var omGltfCache = {};
  var omGltfLoading = {};

  function loadCachedGltf(url, cb) {
    if (omGltfCache[url]) { cb(omGltfCache[url]); return; }
    if (!THREE.GLTFLoader) return;
    if (omGltfLoading[url]) { omGltfLoading[url].push(cb); return; }
    omGltfLoading[url] = [cb];
    try {
      var loader = new THREE.GLTFLoader();
      loader.load(url, function (gltf) {
        omGltfCache[url] = gltf;
        var list = omGltfLoading[url] || [];
        delete omGltfLoading[url];
        for (var i = 0; i < list.length; i++) list[i](gltf);
      }, undefined, function () {
        delete omGltfLoading[url];
      });
    } catch (_) {
      delete omGltfLoading[url];
    }
  }

  function populatePolyHavenProps(worldGroup, realm, getHeightFn, lanternPosts) {
    if (!worldGroup || !THREE.GLTFLoader) return;

    // 1. Real photogrammetry mossy granite boulders (rock_moss_set_01)
    if (realm.id <= 5) {
      loadCachedGltf('assets/ph/models/rocks/rock_moss_set_01.gltf', function (gltf) {
        if (!worldGroup.parent || !gltf || !gltf.scene) return;
        var pool = [];
        gltf.scene.children.forEach(function (ch) {
          if (ch.isMesh || (ch.children && ch.children.length)) pool.push(ch);
        });
        if (!pool.length) pool = [gltf.scene];

        function spawnRock(rx, rz, sc, rotY, seedIdx) {
          var src = pool[seedIdx % pool.length];
          var rock = src.clone();
          var ry = getHeightFn(rx, rz) + 0.28 * sc;
          rock.position.set(rx, ry, rz);
          rock.rotation.set(((seedIdx % 3) - 1) * 0.08, rotY, 0);
          rock.scale.setScalar(sc);
          rock.traverse(function (n) {
            if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
          });
          worldGroup.add(rock);
        }

        if (realm.id === 0) {
          // 6 mossy rocks framing the valley pond shoreline (24, 26)
          for (var pb = 0; pb < 6; pb++) {
            var pba = pb * 1.05 + 0.35;
            spawnRock(24 + Math.cos(pba) * 9.3, 26 + Math.sin(pba) * 9.3, 0.95 + (pb % 3) * 0.25, pba + 0.8, pb);
          }
          // Road & village border clusters
          [[7.5, 16.5, 1.05], [-6.5, 18.2, 1.2], [-27.5, 19.5, 1.3], [32.5, -31.0, 1.45]].forEach(function (rp, ri) {
            spawnRock(rp[0], rp[1], rp[2], ri * 1.4, ri + 1);
          });
        }

        // 10 scattered natural woodland / ridge boulders
        for (var wi = 0; wi < 10; wi++) {
          var wa = wi * 2.48 + realm.id * 1.1;
          var wr = 24 + ((wi * 29) % 72);
          var wx = Math.cos(wa) * wr, wz = Math.sin(wa) * wr;
          if (realm.id === 0 && Math.hypot(wx - 24, wz - 26) < 11.5) continue;
          spawnRock(wx, wz, 1.0 + (wi % 4) * 0.35, wa, wi);
        }
      });
    }

    // 2. High-end Medieval Village, Smithy, Market Stall, Well & Windmill Props (Realm 0)
    if (realm.id === 0) {
      var placeGroundedProp = function (url, targetHeight, placements, withShadow) {
        loadCachedGltf(url, function (gltf) {
          if (!worldGroup.parent || !gltf || !gltf.scene) return;
          placements.forEach(function (pl) {
            var wrap = new THREE.Group();
            var model = gltf.scene.clone();
            normalizeGlbToHeight(model, targetHeight * (pl[3] || 1), true);
            model.traverse(function (n) {
              if (n.isMesh) {
                n.castShadow = withShadow !== false;
                n.receiveShadow = true;
                if (n.material && n.material.envMapIntensity !== undefined) n.material.envMapIntensity = 1.05;
              }
            });
            wrap.add(model);
            wrap.position.set(pl[0], getHeightFn(pl[0], pl[1]) - 0.01, pl[1]);
            wrap.rotation.y = pl[2] || 0;
            worldGroup.add(wrap);
          });
        });
      };

      // Oak wine barrels (replaces explosive barrels near cottages, stall, windmill & watchtower)
      placeGroundedProp('assets/ph/models/wine_barrel_01/wine_barrel_01.gltf', 0.96, [
        [-8.1, -6.1, 0.4, 1.0], [-7.3, -5.6, 1.2, 0.92],
        [8.2, -7.0, -0.5, 1.0], [9.0, -6.4, 0.9, 0.9],
        [7.7, -2.5, 0.3, 0.95],
        [-31.4, 22.8, 0.8, 1.04], [-32.2, 21.8, 2.1, 0.94], [-30.8, 21.9, -0.4, 0.9],
        [35.4, -36.4, 0.3, 1.02]
      ]);

      // Weathered wooden supply crates
      placeGroundedProp('assets/ph/models/wooden_crate_01/wooden_crate_01.gltf', 0.78, [
        [-11.8, -5.2, 0.35, 1.0], [-12.5, -4.7, 1.1, 0.82],
        [9.5, -3.9, -0.3, 1.0], [10.1, -4.6, 0.45, 0.86],
        [-30.5, 23.8, 0.25, 1.05], [-31.3, 24.4, 1.4, 0.85],
        [36.3, -36.0, 0.7, 0.95]
      ], false);

      // Rustic water well + wooden water buckets
      placeGroundedProp('assets/cc0/village/water_well.glb', 2.45, [[-5.6, 1.4, 0.45, 1.0]]);
      placeGroundedProp('assets/ph/models/wooden_bucket_01/wooden_bucket_01.gltf', 0.46, [
        [-4.5, 1.5, 0.2, 1.0], [-7.8, -6.8, -0.7, 0.95], [12.3, -3.8, 0.4, 1.0]
      ], false);

      // Covered market stall behind Timber Buyer + treasure chest + woodcutter hatchet
      placeGroundedProp('assets/cc0/village/market_stall.glb', 2.95, [[8.6, -2.9, -0.62, 1.0]]);
      placeGroundedProp('assets/ph/models/treasure_chest/treasure_chest.gltf', 0.62, [
        [7.2, -3.4, -0.5, 1.0], [-8.8, -8.8, 0.5, 0.95]
      ], false);
      placeGroundedProp('assets/ph/models/wooden_axe_02/wooden_axe_02.gltf', 0.68, [
        [6.9, -4.5, 0.8, 1.0]
      ], false);

      // Village Blacksmith forge workstation (anvil + hearth; animated blacksmith spawned separately)
      placeGroundedProp('assets/cc0/village/anvil.glb', 0.92, [[10.7, -2.1, 0.35, 1.0]], false);
      placeGroundedProp('assets/ph/models/stone_fire_pit/stone_fire_pit.gltf', 0.58, [[11.5, -0.6, 0.0, 1.0]], false);

      // Wooden wagon cart, quest notice board, road signpost, tavern table & alley rats
      placeGroundedProp('assets/cc0/village/wooden_cart.glb', 1.25, [[-3.1, 11.4, 0.42, 1.0]]);
      placeGroundedProp('assets/cc0/village/quest_board.glb', 2.15, [[-7.4, -2.4, 0.65, 1.0]]);
      placeGroundedProp('assets/cc0/village/signpost.glb', 2.10, [[3.8, 10.6, -0.5, 1.0]]);
      placeGroundedProp('assets/ph/models/outdoor_table_chair_set_01/outdoor_table_chair_set_01.gltf', 0.88, [
        [-9.4, -2.1, 0.48, 1.0]
      ]);
      placeGroundedProp('assets/ph/models/street_rat/street_rat.gltf', 0.22, [
        [-31.1, 23.3, 1.2, 1.0], [-8.6, -5.8, -0.8, 1.0]
      ], false);

      // Photogrammetry medieval goblets & brass candleholders on Haven Village tavern table & stalls
      placeGroundedProp('assets/ph/models/brass_goblets/brass_goblets.gltf', 0.24, [
        [-9.3, -2.0, 0.4, 1.0], [8.5, -2.8, -0.3, 1.0]
      ], false);
      placeGroundedProp('assets/ph/models/brass_candleholders/brass_candleholders.gltf', 0.34, [
        [-9.55, -2.2, 0.7, 1.0], [10.3, -2.2, 0.2, 1.0]
      ], false);

      // Chunk 1 4K Poly Haven Medieval Village Street Lamps, Barrel Clusters, Market Baskets & Tavern Jugs
      placeGroundedProp('assets/ph/glb/street_lamp_01.glb?v=23', 3.65, [
        [-6.5, 6.2, 0.2, 1.0], [6.5, 6.2, -0.2, 1.0],
        [-15.2, -4.5, 0.8, 1.0], [15.2, -4.5, -0.8, 1.0],
        [-13.5, 17.5, 0.4, 1.0], [13.5, 17.5, -0.4, 1.0],
        [-2.8, -22.5, 0.0, 1.0], [2.8, -22.5, 0.0, 1.0]
      ], true);
      placeGroundedProp('assets/ph/glb/wooden_barrels_01.glb?v=23', 1.15, [
        [-17.2, 5.2, 0.4, 1.0], [17.4, 4.8, -0.5, 1.0],
        [15.8, -11.5, 1.1, 0.95], [-16.0, -13.2, 0.2, 1.0]
      ], true);
      placeGroundedProp('assets/ph/glb/wicker_basket_01.glb?v=23', 0.62, [
        [7.6, -2.1, 0.3, 1.0], [-7.9, -1.8, -0.4, 0.95],
        [-15.4, 3.6, 0.6, 1.0], [16.2, -2.4, -0.7, 0.92]
      ], false);
      placeGroundedProp('assets/ph/glb/wooden_lantern_01.glb?v=23', 0.56, [
        [-4.2, 2.2, 0.1, 1.0], [4.2, 2.2, -0.1, 1.0]
      ], false);
      placeGroundedProp('assets/ph/glb/jug_01.glb?v=23', 0.36, [
        [-9.1, -2.35, 0.2, 1.0], [9.2, -2.6, 0.8, 1.0]
      ], false);

      if (lanternPosts && lanternPosts.length) {
        loadCachedGltf('assets/ph/models/lantern/Lantern_01.gltf', function (gltf) {
          if (!worldGroup.parent || !gltf || !gltf.scene) return;
          gltf.scene.traverse(function (n) {
            if (n.isMesh && n.material) {
              n.castShadow = true;
              var mats = Array.isArray(n.material) ? n.material : [n.material];
              mats.forEach(function (m) {
                var mName = (m.name || '').toLowerCase();
                if (mName.indexOf('glass') !== -1) {
                  m.color.setHex(0xffe49c);
                  m.emissive.setHex(0xffa73b);
                  m.emissiveIntensity = 1.45;
                  m.roughness = 0.2;
                } else {
                  m.transmission = 0;
                  m.transparent = false;
                  m.opacity = 1;
                  m.metalness = 0.85;
                  m.roughness = 0.35;
                }
              });
            }
          });
          for (var i = 0; i < lanternPosts.length; i++) {
            var post = lanternPosts[i];
            var fb = post.getObjectByName('fallbackBulb');
            if (fb) fb.visible = false;
            var lantern = gltf.scene.clone();
            lantern.position.set(0.45, 2.22, 0);
            lantern.scale.setScalar(1.9);
            post.add(lantern);
          }
        });
      }
    }

    // 3. Real Poly Haven Photogrammetry Nature Dressing across ALL Realms (boulders, moss rocks, ferns, shrubs, stumps, fallen trunks)
    var placeRealmAsset = function (url, targetHeight, coords, withShadow) {
      loadCachedGltf(url, function (gltf) {
        if (!worldGroup.parent || !gltf || !gltf.scene) return;
        coords.forEach(function (pt) {
          var wrap = new THREE.Group();
          var model = gltf.scene.clone();
          normalizeGlbToHeight(model, targetHeight * (pt[3] || 1), true);
          model.traverse(function (n) {
            if (n.isMesh) {
              n.castShadow = withShadow !== false;
              n.receiveShadow = true;
              if (n.material && n.material.envMapIntensity !== undefined) n.material.envMapIntensity = 1.0;
            }
          });
          wrap.add(model);
          wrap.position.set(pt[0], getHeightFn(pt[0], pt[1]) - 0.04, pt[1]);
          wrap.rotation.y = pt[2] || 0;
          worldGroup.add(wrap);
        });
      });
    };

    var boulderPts = [], mossRockPts = [], fernPts = [], shrubPts = [], stumpPts = [], logPts = [];
    for (var bi = 0; bi < 12; bi++) {
      var ang = bi * 2.399 + realm.id * 0.77;
      var rad = 22 + ((bi * 31 + realm.id * 17) % 86);
      var bx = Math.cos(ang) * rad, bz = Math.sin(ang) * rad;
      if (realm.id === 0 && Math.hypot(bx - 24, bz - 26) < 11.5) continue;
      if (bi % 2 === 0) boulderPts.push([bx, bz, ang, 0.85 + (bi % 4) * 0.35]);
      else mossRockPts.push([bx, bz, ang + 0.9, 0.9 + (bi % 3) * 0.32]);
    }
    placeRealmAsset('assets/ph/models/boulder_01/boulder_01.gltf', 2.0, boulderPts, true);
    placeRealmAsset('assets/ph/models/rock_moss_set_02/rock_moss_set_02.gltf', 1.45, mossRockPts, true);

    if (realm.id === 0 || realm.id === 1 || realm.id === 5) {
      for (var fi = 0; fi < 16; fi++) {
        var fa = fi * 1.97 + realm.id * 0.53;
        var fr = 15 + ((fi * 23) % 72);
        var fx = Math.cos(fa) * fr, fz = Math.sin(fa) * fr;
        if (Math.hypot(fx, fz) < 14) continue;
        if (realm.id === 0 && Math.hypot(fx - 24, fz - 26) < 10.5) continue;
        fernPts.push([fx, fz, fa, 0.85 + (fi % 3) * 0.25]);
      }
      for (var si = 0; si < 12; si++) {
        var sa = si * 2.61 + realm.id * 0.91;
        var sr = 18 + ((si * 27) % 78);
        var sx = Math.cos(sa) * sr, sz = Math.sin(sa) * sr;
        if (Math.hypot(sx, sz) < 16) continue;
        if (realm.id === 0 && Math.hypot(sx - 24, sz - 26) < 11.5) continue;
        shrubPts.push([sx, sz, sa, 0.85 + (si % 3) * 0.28]);
      }
      placeRealmAsset('assets/ph/models/fern_02/fern_02.gltf', 0.95, fernPts, false);
      placeRealmAsset('assets/ph/models/shrub_01/shrub_01.gltf', 1.35, shrubPts, true);
    }

    if (realm.id <= 5) {
      for (var ti = 0; ti < 7; ti++) {
        var ta = ti * 2.13 + realm.id * 1.37;
        var tr = 19 + ((ti * 29) % 68);
        var tx = Math.cos(ta) * tr, tz = Math.sin(ta) * tr;
        if (realm.id === 0 && Math.hypot(tx - 24, tz - 26) < 11.5) continue;
        if (ti % 2 === 0) stumpPts.push([tx, tz, ta, 0.9 + (ti % 3) * 0.2]);
        else logPts.push([tx, tz, ta + 0.5, 0.95 + (ti % 2) * 0.28]);
      }
      placeRealmAsset('assets/ph/models/tree_stump_01/tree_stump_01.gltf', 0.92, stumpPts, true);
      placeRealmAsset('assets/ph/models/dead_tree_trunk_02/dead_tree_trunk_02.gltf', 1.15, logPts, true);
    }
  }

  /* ==================== MEDIEVAL TOWN, VILLAGE & CASTLE ARCHITECTURE (POLY HAVEN PBR) ==================== */
  function makeArchMaterials(tintHex) {
    var PA = global.PainterlyArt;
    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(3, 2) : {};
    var cTex = PA ? PA.makeCottageTextures() : {};
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : {};
    return {
      stone: makePainterlyMat({
        color: 0xf4f1ea, map: sTex.map || null, normalMap: sTex.normalMap || null,
        normalScale: new THREE.Vector2(1.2, 1.2), roughnessMap: sTex.roughnessMap || null,
        roughness: sTex.roughnessMap ? 1.0 : 0.92
      }),
      plaster: makePainterlyMat({
        color: 0xfefaf0, map: cTex.wallMap || null, normalMap: cTex.wallNormal || null,
        normalScale: new THREE.Vector2(0.95, 0.95), roughnessMap: cTex.wallRough || null,
        roughness: cTex.wallRough ? 1.0 : 0.9
      }),
      roof: makePainterlyMat({
        color: 0xffffff, map: cTex.roofMap || null, normalMap: cTex.roofNormal || null,
        normalScale: new THREE.Vector2(1.15, 1.15), roughnessMap: cTex.roofRough || null,
        roughness: cTex.roofRough ? 1.0 : 0.85
      }),
      timber: makePainterlyMat({
        color: 0xffffff, map: tTex.map || null, normalMap: tTex.normalMap || null,
        roughnessMap: tTex.roughnessMap || null, roughness: tTex.roughnessMap ? 1.0 : 0.88
      }),
      iron: makePainterlyMat({ color: 0x262930, roughness: 0.36, metalness: 0.86, envMapIntensity: 1.25 }),
      glass: makePainterlyMat({ color: 0xffe49c, emissive: 0xff9f38, emissiveIntensity: 0.78, roughness: 0.22, metalness: 0.1 }),
      ember: makePainterlyMat({ color: 0xff6a1a, emissive: 0xff4500, emissiveIntensity: 1.65, roughness: 0.4 }),
      banner: makePainterlyMat({ color: tintHex || '#991b1b', roughness: 0.8, side: THREE.DoubleSide })
    };
  }

  function addGableRoof(parent, w, d, wallTopY, ridgeH, roofMat, timberMat) {
    var slopeLen = Math.hypot(w * 0.5 + 0.55, ridgeH);
    var slopeAng = Math.atan2(ridgeH, w * 0.5 + 0.55);
    [-1, 1].forEach(function (side) {
      var slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, d + 0.95), roofMat);
      slab.position.set(side * (w * 0.25 + 0.16), wallTopY + ridgeH * 0.5, 0);
      slab.rotation.z = -side * slopeAng;
      slab.castShadow = true; slab.receiveShadow = true;
      parent.add(slab);
    });
    var ridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, d + 1.1), timberMat);
    ridge.position.set(0, wallTopY + ridgeH + 0.08, 0);
    ridge.castShadow = true;
    parent.add(ridge);
    // Triangular gable end walls
    var gShape = new THREE.Shape();
    gShape.moveTo(-w * 0.5, 0); gShape.lineTo(w * 0.5, 0); gShape.lineTo(0, ridgeH); gShape.closePath();
    var gGeo = new THREE.ShapeGeometry(gShape);
    [-d * 0.5 + 0.03, d * 0.5 - 0.03].forEach(function (gz, idx) {
      var gm = new THREE.Mesh(gGeo, timberMat);
      gm.position.set(0, wallTopY, gz);
      if (idx === 0) gm.rotation.y = Math.PI;
      parent.add(gm);
    });
  }

  function buildMedievalTavern(x, z, rotY, tintHex) {
    var m = makeArchMaterials(tintHex || '#b45309');
    var g = new THREE.Group();
    g.position.set(x || 0, 0, z || 0);
    g.rotation.y = rotY || 0;

    // Deep stone plinth foundation (never floats on hills)
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.7, 6.4), m.stone);
    plinth.position.y = -0.15;
    plinth.castShadow = true; plinth.receiveShadow = true;
    g.add(plinth);

    // Ground floor ashlar stone tavern hall
    var ground = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.0, 5.8), m.stone);
    ground.position.y = 2.1;
    ground.castShadow = true; ground.receiveShadow = true;
    g.add(ground);

    // Overhanging 2nd-story half-timbered jetty upper floor
    var upper = new THREE.Mesh(new THREE.BoxGeometry(8.85, 2.75, 6.45), m.plaster);
    upper.position.y = 4.95;
    upper.castShadow = true; upper.receiveShadow = true;
    g.add(upper);

    // Heavy timber framing beams & corner posts
    [-4.38, -1.5, 1.5, 4.38].forEach(function (bx) {
      [-3.2, 3.2].forEach(function (bz) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.85, 0.24), m.timber);
        post.position.set(bx, 4.95, bz);
        post.castShadow = true;
        g.add(post);
      });
    });
    [3.62, 6.28].forEach(function (by) {
      var beamF = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.24, 6.62), m.timber);
      beamF.position.y = by;
      beamF.castShadow = true;
      g.add(beamF);
    });

    addGableRoof(g, 8.95, 6.5, 6.32, 2.85, m.roof, m.timber);

    // Tall stone chimney stack on the side
    var chim = new THREE.Mesh(new THREE.BoxGeometry(1.15, 9.8, 1.15), m.stone);
    chim.position.set(3.5, 4.9, -2.55);
    chim.castShadow = true; chim.receiveShadow = true;
    g.add(chim);

    // Oak tavern entrance door + timber porch awning + hanging inn sign
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.45, 0.28), m.timber);
    door.position.set(0, 1.9, 2.95);
    g.add(door);
    var awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.45), m.roof);
    awning.position.set(0, 3.35, 3.55);
    awning.rotation.x = 0.26;
    awning.castShadow = true;
    g.add(awning);
    [-1.15, 1.15].forEach(function (px) {
      var col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.65, 0.18), m.timber);
      col.position.set(px, 2.0, 4.1);
      col.castShadow = true;
      g.add(col);
    });
    var signArm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.08), m.iron);
    signArm.position.set(2.35, 3.65, 3.4);
    var signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.09), m.banner);
    signBoard.position.set(2.55, 3.15, 3.4);
    g.add(signArm, signBoard);

    // Glowing paned tavern windows (front & back, 2 floors)
    [-2.75, 2.75].forEach(function (wx) {
      var w1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.14), m.glass);
      w1.position.set(wx, 2.25, 2.92);
      g.add(w1);
    });
    [-2.8, 0, 2.8].forEach(function (wx) {
      var w2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.18, 0.14), m.glass);
      w2.position.set(wx, 5.0, 3.24);
      var w2b = w2.clone();
      w2b.position.z = -3.24;
      g.add(w2, w2b);
    });
    return g;
  }

  function buildBlacksmithHall(x, z, rotY) {
    var m = makeArchMaterials('#9a3412');
    var g = new THREE.Group();
    g.position.set(x || 0, 0, z || 0);
    g.rotation.y = rotY || 0;

    // Deep ashlar stone foundation
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.65, 5.6), m.stone);
    plinth.position.y = -0.18;
    plinth.castShadow = true; plinth.receiveShadow = true;
    g.add(plinth);

    // Main stone smithy workshop
    var mainHall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 4.9), m.stone);
    mainHall.position.set(-1.3, 2.4, 0);
    mainHall.castShadow = true; mainHall.receiveShadow = true;
    g.add(mainHall);
    addGableRoof(g, 5.0, 5.1, 4.2, 2.1, m.roof, m.timber);

    // Covered open-air timber forge bay on the right
    var porchRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 4.8), m.roof);
    porchRoof.position.set(2.35, 3.35, 0);
    porchRoof.rotation.z = -0.28;
    porchRoof.castShadow = true;
    g.add(porchRoof);
    [-2.0, 2.0].forEach(function (pz) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.05, 0.24), m.timber);
      post.position.set(3.55, 1.75, pz);
      post.castShadow = true;
      g.add(post);
    });

    // Massive stone forge furnace & chimney with glowing embers
    var furnace = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.2, 1.65), m.stone);
    furnace.position.set(2.1, 1.55, -1.25);
    furnace.castShadow = true; furnace.receiveShadow = true;
    var stack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.4, 1.1), m.stone);
    stack.position.set(2.1, 4.9, -1.25);
    stack.castShadow = true;
    var coals = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.7), m.ember);
    coals.position.set(2.1, 1.45, -0.45);
    var anvilBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.65, 8), m.timber);
    anvilBlock.position.set(2.25, 0.85, 0.95);
    var anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.36), m.iron);
    anvilTop.position.set(2.25, 1.30, 0.95);
    g.add(furnace, stack, coals, anvilBlock, anvilTop);

    // Door & warm workshop window
    var door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.24), m.timber);
    door.position.set(-1.3, 1.7, 2.48);
    var win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.14), m.glass);
    win.position.set(-2.55, 2.55, 2.48);
    g.add(door, win);
    return g;
  }

  function buildTownGuildHouse(x, z, rotY, variant, tintHex) {
    var v = variant || 'hall';
    var m = makeArchMaterials(tintHex || (v === 'chapel' ? '#2563eb' : v === 'barracks' ? '#b91c1c' : '#15803d'));
    var g = new THREE.Group();
    g.position.set(x || 0, 0, z || 0);
    g.rotation.y = rotY || 0;

    if (v === 'barracks') {
      // Fortified Stone Guardhouse Barracks with crenellated parapet & heraldic banners
      var plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.6, 5.4), m.stone);
      plinth.position.y = -0.18;
      plinth.castShadow = true; plinth.receiveShadow = true;
      var body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.4, 5.0), m.stone);
      body.position.y = 2.8;
      body.castShadow = true; body.receiveShadow = true;
      var parapet = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.36, 5.3), m.stone);
      parapet.position.y = 5.1;
      g.add(plinth, body, parapet);
      for (var mx = -3.0; mx <= 3.01; mx += 1.5) {
        [-2.45, 2.45].forEach(function (mz) {
          var mer = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.38), m.stone);
          mer.position.set(mx, 5.6, mz);
          mer.castShadow = true;
          g.add(mer);
        });
      }
      var gDoor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 0.28), m.timber);
      gDoor.position.set(0, 1.85, 2.52);
      loadCachedGltf('assets/ph/glb/large_castle_door.glb?v=23', function (gltf) {
        if (!g.parent || !gltf || !gltf.scene) return;
        var dr = gltf.scene.clone();
        normalizeGlbToHeight(dr, 2.65, true);
        dr.position.set(0, 0.62, 2.62);
        dr.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        g.add(dr);
      });
      var bL = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.1), m.banner);
      bL.position.set(-2.15, 3.25, 2.56);
      var bR = bL.clone(); bR.position.x = 2.15;
      g.add(gDoor, bL, bR);
      return g;
    }

    if (v === 'chapel') {
      // Stone Village Chapel & Bell Tower Spire
      var cPlinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.65, 8.8), m.stone);
      cPlinth.position.y = -0.18;
      cPlinth.castShadow = true; cPlinth.receiveShadow = true;
      var nave = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.2, 8.2), m.stone);
      nave.position.y = 2.7;
      nave.castShadow = true; nave.receiveShadow = true;
      g.add(cPlinth, nave);
      addGableRoof(g, 6.2, 8.3, 4.8, 2.55, m.roof, m.timber);
      var belfry = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.6, 2.4), m.stone);
      belfry.position.set(0, 7.2, 2.4);
      belfry.castShadow = true;
      var spire = new THREE.Mesh(new THREE.ConeGeometry(1.95, 3.8, 4), m.roof);
      spire.position.set(0, 11.4, 2.4);
      spire.rotation.y = Math.PI / 4;
      spire.castShadow = true;
      var roseWin = new THREE.Mesh(new THREE.CircleGeometry(0.72, 16), m.glass);
      roseWin.position.set(0, 4.65, 4.14);
      var cDoor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.28), m.timber);
      cDoor.position.set(0, 1.9, 4.14);
      loadCachedGltf('assets/ph/glb/large_castle_door.glb?v=23', function (gltf) {
        if (!g.parent || !gltf || !gltf.scene) return;
        var dr = gltf.scene.clone();
        normalizeGlbToHeight(dr, 2.8, true);
        dr.position.set(0, 0.62, 4.24);
        dr.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        g.add(dr);
      });
      g.add(belfry, spire, roseWin, cDoor);
      return g;
    }

    // Default: Two-Story Timber & Plaster Guild Hall / Apothecary Shop
    var w = v === 'apothecary' ? 6.0 : 7.4;
    var d = v === 'apothecary' ? 4.8 : 5.4;
    var hPlinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.65, d + 0.5), m.stone);
    hPlinth.position.y = -0.18;
    hPlinth.castShadow = true; hPlinth.receiveShadow = true;
    var hWall = new THREE.Mesh(new THREE.BoxGeometry(w, 4.0, d), m.plaster);
    hWall.position.y = 2.6;
    hWall.castShadow = true; hWall.receiveShadow = true;
    g.add(hPlinth, hWall);
    [-w * 0.49, 0, w * 0.49].forEach(function (px) {
      [-d * 0.49, d * 0.49].forEach(function (pz) {
        var tm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.05, 0.22), m.timber);
        tm.position.set(px, 2.6, pz);
        g.add(tm);
      });
    });
    var midBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.22, d + 0.24), m.timber);
    midBeam.position.y = 2.8;
    g.add(midBeam);
    addGableRoof(g, w + 0.15, d + 0.1, 4.62, 2.35, m.roof, m.timber);
    var hDoor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.25, 0.24), m.timber);
    hDoor.position.set(0, 1.72, d * 0.5 + 0.04);
    var hBan = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.75), m.banner);
    hBan.position.set(-w * 0.28, 3.45, d * 0.5 + 0.08);
    g.add(hDoor, hBan);
    [-w * 0.28, w * 0.28].forEach(function (wx) {
      var wn = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 0.14), m.glass);
      wn.position.set(wx, 1.95, d * 0.5 + 0.04);
      var wn2 = wn.clone(); wn2.position.y = 3.7;
      if (wx < 0) g.add(wn); else g.add(wn, wn2);
    });
    return g;
  }

  /* ==================== CASTLE CITIES, STALLS, FISHING, FARMING, SHRINES ==================== */
  function buildCastleCityGroup(cfg) {
    cfg = cfg || {};
    var PA = global.PainterlyArt;
    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(4, 2) : (PA ? PA.makeCreatureTexture('#6c717a', 'stone') : {});
    var cTex = PA ? PA.makeCottageTextures() : {};
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 2) : (PA ? PA.makeBarkTexture('#49311e') : {});
    var tint = cfg.tint || '#4d7cb8';

    var stoneMat = makePainterlyMat({
      color: cfg.stoneTint || 0xf3f0ea,
      map: sTex.map || null,
      normalMap: sTex.normalMap || null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: sTex.roughnessMap || null,
      roughness: sTex.roughnessMap ? 1.0 : 0.92
    });
    var slateTex = PA && PA.makeSlateRoofTextures ? PA.makeSlateRoofTextures(2, 2) : null;
    var roofMat = makePainterlyMat({
      color: cfg.roofTint || 0xffffff,
      map: (slateTex && slateTex.map) || cTex.roofMap || null,
      normalMap: (slateTex && slateTex.normalMap) || cTex.roofNormal || null,
      roughnessMap: (slateTex && slateTex.roughnessMap) || cTex.roofRough || null,
      roughness: ((slateTex && slateTex.roughnessMap) || cTex.roofRough) ? 1.0 : 0.85
    });
    var timberMat = makePainterlyMat({
      color: 0xffffff,
      map: tTex.map || null,
      normalMap: tTex.normalMap || null,
      roughnessMap: tTex.roughnessMap || null,
      roughness: tTex.roughnessMap ? 1.0 : 0.9
    });
    var bannerMat = makePainterlyMat({ color: tint, roughness: 0.8, side: THREE.DoubleSide });
    var winMat = makePainterlyMat({ color: 0xffe49c, emissive: 0xd9872b, emissiveIntensity: 0.8, roughness: 0.35 });

    var g = new THREE.Group();
    g.position.set(cfg.x || 0, cfg.y || 0, cfg.z || 0);
    g.rotation.y = cfg.rotY || 0;

    function addCurtainWall(wx, wz, len, rotY) {
      var wg = new THREE.Group();
      wg.position.set(wx, 0, wz);
      wg.rotation.y = rotY || 0;
      var body = new THREE.Mesh(new THREE.BoxGeometry(len, 6.2, 2.3), stoneMat);
      body.position.y = 3.1;
      body.castShadow = true; body.receiveShadow = true;
      wg.add(body);
      var walkway = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 2.55), stoneMat);
      walkway.position.y = 6.2;
      wg.add(walkway);
      var count = Math.max(2, Math.floor(len / 2.2));
      for (var m = 0; m < count; m++) {
        var mx = -len * 0.5 + 1.1 + m * (len / count);
        var merlonF = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.42), stoneMat);
        merlonF.position.set(mx, 6.8, 1.05);
        merlonF.castShadow = true;
        wg.add(merlonF);
      }
      g.add(wg);
    }

    function addBastionTower(tx, tz, rad, h, addSpire) {
      var tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      var drum = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.96, rad * 1.06, h, 14), stoneMat);
      drum.position.y = h * 0.5;
      drum.castShadow = true; drum.receiveShadow = true;
      tg.add(drum);
      var collar = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.08, rad * 0.96, 0.85, 14), stoneMat);
      collar.position.y = h + 0.35;
      tg.add(collar);
      var roof = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.24, rad * 1.65, 14), roofMat);
      roof.position.y = h + 0.8 + rad * 0.82;
      roof.castShadow = true;
      tg.add(roof);
      if (addSpire) {
        var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6), timberMat);
        pole.position.y = h + 0.8 + rad * 1.65 + 1.0;
        tg.add(pole);
        var flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85), bannerMat);
        flag.position.set(0.75, h + 0.8 + rad * 1.65 + 1.7, 0);
        tg.add(flag);
      }
      for (var w = 0; w < 4; w++) {
        var ang = (w * Math.PI) / 2;
        var slit = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.72), winMat);
        slit.position.set(Math.sin(ang) * (rad + 0.02), h * 0.62, Math.cos(ang) * (rad + 0.02));
        slit.rotation.y = ang;
        tg.add(slit);
      }
      g.add(tg);
    }

    // Perimeter Curtain Walls (South opens cleanly x in [-3.6, +3.6])
    addCurtainWall(0, -19.5, 39.2, 0);
    addCurtainWall(-19.5, 0, 39.2, Math.PI / 2);
    addCurtainWall(19.5, 0, 39.2, Math.PI / 2);
    addCurtainWall(-11.55, 19.5, 15.9, 0);
    addCurtainWall(11.55, 19.5, 15.9, 0);

    // Overhead Gatehouse Arch & Crest (Walkable cleanly underneath y < 4.7)
    var gateLintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.2, 3.1), stoneMat);
    gateLintel.position.set(0, 6.2, 19.5);
    gateLintel.castShadow = true; gateLintel.receiveShadow = true;
    g.add(gateLintel);
    var gateTimber = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 3.25), timberMat);
    gateTimber.position.set(0, 4.65, 19.5);
    g.add(gateTimber);
    var gateBannerL = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.5), bannerMat);
    gateBannerL.position.set(-4.35, 4.8, 21.3);
    g.add(gateBannerL);
    var gateBannerR = gateBannerL.clone();
    gateBannerR.position.x = 4.35;
    g.add(gateBannerR);

    // 4 Corner Bastion Towers + 2 Gatehouse Towers
    addBastionTower(-19.5, -19.5, 2.85, 10.6, true);
    addBastionTower(19.5, -19.5, 2.85, 10.6, true);
    addBastionTower(-19.5, 19.5, 2.85, 10.2, false);
    addBastionTower(19.5, 19.5, 2.85, 10.2, false);
    addBastionTower(-4.75, 19.65, 1.85, 8.9, true);
    addBastionTower(4.75, 19.65, 1.85, 8.9, true);

    // Central Grand Citadel Keep
    var keep = new THREE.Group();
    keep.position.set(0, 0, -10.6);
    var keepBody = new THREE.Mesh(new THREE.BoxGeometry(10.8, 9.6, 8.2), stoneMat);
    keepBody.position.y = 4.8;
    keepBody.castShadow = true; keepBody.receiveShadow = true;
    keep.add(keepBody);
    var keepRoof = new THREE.Mesh(new THREE.ConeGeometry(7.9, 4.2, 4), roofMat);
    keepRoof.position.y = 11.7;
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.castShadow = true;
    keep.add(keepRoof);
    var spire = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.1, 5.8, 10), stoneMat);
    spire.position.y = 12.2;
    keep.add(spire);
    var spireCap = new THREE.Mesh(new THREE.ConeGeometry(2.15, 3.8, 10), roofMat);
    spireCap.position.y = 16.9;
    keep.add(spireCap);
    var spireBanner = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.1), bannerMat);
    spireBanner.position.set(1.05, 19.2, 0);
    keep.add(spireBanner);
    var keepDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.35), timberMat);
    keepDoor.position.set(0, 1.9, 4.12);
    keep.add(keepDoor);
    [-3.4, 3.4].forEach(function (wx) {
      var win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.85), winMat);
      win.position.set(wx, 5.8, 4.14);
      keep.add(win);
    });
    g.add(keep);

    // Cobblestone Courtyard Apron
    var pTex = PA && PA.makePlazaTexture ? PA.makePlazaTexture() : {};
    var court = new THREE.Mesh(
      new THREE.PlaneGeometry(36.8, 36.8),
      makePainterlyMat({
        color: 0xffffff,
        map: pTex.map || null,
        normalMap: pTex.normalMap || null,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughnessMap: pTex.roughnessMap || null,
        roughness: pTex.roughnessMap ? 1.0 : 0.92
      })
    );
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0.04;
    court.receiveShadow = true;
    g.add(court);

    // Grand Poly Haven Photogrammetry Horse Monument on a Carved Stone Plinth in Castle Courtyard
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 2.6), stoneMat);
    plinth.position.set(0, 0.58, 1.8);
    plinth.castShadow = true; plinth.receiveShadow = true;
    g.add(plinth);
    loadCachedGltf('assets/ph/models/horse_statue_01/horse_statue_01.gltf', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      var statue = gltf.scene.clone();
      normalizeGlbToHeight(statue, 2.45, true);
      statue.position.set(0, 1.16, 1.8);
      statue.traverse(function (n) {
        if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
      });
      g.add(statue);
    });

    // Flank Citadel Keep entrance with Poly Haven brass candleholders + 4K Iron-Studded Castle Door
    loadCachedGltf('assets/ph/glb/large_castle_door.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      var cDoor = gltf.scene.clone();
      normalizeGlbToHeight(cDoor, 4.15, true);
      cDoor.position.set(0, 0.04, -6.38);
      cDoor.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(cDoor);
    });
    loadCachedGltf('assets/ph/models/brass_candleholders/brass_candleholders.gltf', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      [-2.35, 2.35].forEach(function (cx) {
        var ped = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.05, 0.65), stoneMat);
        ped.position.set(cx, 0.52, -5.85);
        g.add(ped);
        var ch = gltf.scene.clone();
        normalizeGlbToHeight(ch, 0.62, true);
        ch.position.set(cx, 1.05, -5.85);
        g.add(ch);
      });
    });

    // 4K Poly Haven Fortress Cannons flanking Gatehouse & Citadel Courtyard + Street Lamps & Barrels
    loadCachedGltf('assets/ph/glb/cannon_01.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      [[-8.2, 16.5, 0], [8.2, 16.5, 0], [-9.2, -5.8, 0.25], [9.2, -5.8, -0.25]].forEach(function (pt) {
        var can = gltf.scene.clone();
        normalizeGlbToHeight(can, 1.48, true);
        can.position.set(pt[0], 0.04, pt[1]);
        can.rotation.y = pt[2];
        can.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        g.add(can);
      });
    });
    loadCachedGltf('assets/ph/glb/street_lamp_01.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      [[-6.8, 12.2], [6.8, 12.2], [-7.5, -2.5], [7.5, -2.5]].forEach(function (pt) {
        var lp = gltf.scene.clone();
        normalizeGlbToHeight(lp, 3.85, true);
        lp.position.set(pt[0], 0.04, pt[1]);
        lp.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        g.add(lp);
      });
    });
    loadCachedGltf('assets/ph/glb/wooden_barrels_01.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      [[-15.2, -5.5, 0.4], [15.4, 5.2, -0.5]].forEach(function (pt) {
        var br = gltf.scene.clone();
        normalizeGlbToHeight(br, 1.18, true);
        br.position.set(pt[0], 0.04, pt[1]);
        br.rotation.y = pt[2];
        br.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        g.add(br);
      });
    });
    loadCachedGltf('assets/ph/glb/modular_fort_01.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      [[-11.8, 22.8, 0], [11.8, 22.8, Math.PI]].forEach(function (pt) {
        var ft = gltf.scene.clone();
        normalizeGlbToHeight(ft, 4.6, true);
        ft.position.set(pt[0], 0.0, pt[1]);
        ft.rotation.y = pt[2];
        ft.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        g.add(ft);
      });
    });

    // Interior Citadel Courtyard Buildings (NW Barracks, NE Blacksmith Hall, SE Royal Tavern)
    g.add(buildTownGuildHouse(-12.4, -12.2, 0.35, 'barracks', tint));
    g.add(buildBlacksmithHall(12.4, -12.2, -0.35));
    g.add(buildMedievalTavern(11.8, 12.6, Math.PI + 0.32, tint));

    return g;
  }

  /* Crisp painted 3D medieval oak & brass store signboard readable in-world */
  function makeShopSignboardMesh(titleText, subtitleText, accentHex) {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    var ctx = c.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#3e2715');
    grad.addColorStop(0.5, '#2b1a0e');
    grad.addColorStop(1, '#1e1209');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);
    // Double brass border frame
    ctx.strokeStyle = accentHex || '#e8c166';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, 18, 476, 124);
    // Crisp Store Name
    ctx.fillStyle = '#fff8dc';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(titleText || 'SHOP').slice(0, 24), 256, subtitleText ? 64 : 82);
    if (subtitleText) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 21px sans-serif';
      ctx.fillText(String(subtitleText).slice(0, 34), 256, 114);
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    var board = new THREE.Group();
    var plate = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.90, 0.12),
      [
        makePainterlyMat({ color: 0x3b2412, roughness: 0.85 }),
        makePainterlyMat({ color: 0x3b2412, roughness: 0.85 }),
        makePainterlyMat({ color: 0x3b2412, roughness: 0.85 }),
        makePainterlyMat({ color: 0x3b2412, roughness: 0.85 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.12, emissive: 0x261a08, emissiveIntensity: 0.35 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.12, emissive: 0x261a08, emissiveIntensity: 0.35 })
      ]
    );
    plate.castShadow = true;
    board.add(plate);
    return board;
  }

  /* Walk-In Enterable Medieval Shop Building with Open Doorway, Poly Haven 3D Interior & Labeled Signboard */
  function buildEnterableShopBuilding(cfg) {
    cfg = cfg || {};
    var x = cfg.x || 0, y = cfg.y || 0, z = cfg.z || 0, rotY = cfg.rotY || 0;
    var shopType = cfg.shopType || 'general';
    var titleText = cfg.signTitle || 'GENERAL STORE';
    var subText = cfg.signSub || 'Enter & Trade';
    var accent = cfg.accent || '#e8c166';
    var m = makeArchMaterials(accent);

    var g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    var W = 8.4, D = 7.2, H = 3.85, T = 0.42;
    var doorW = 2.8, doorH = 3.05;

    // Deep slope-proof stone plinth base (sits flush at y=0.05 inside so walking in is seamless!)
    var floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 1.35, D + 0.5), m.stone);
    floor.position.y = -0.625;
    floor.castShadow = true; floor.receiveShadow = true;
    g.add(floor);

    // Interior warm oak plank floorboards
    var planks = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, 0.06, D - 0.6), m.timber);
    planks.position.y = 0.05;
    planks.receiveShadow = true;
    g.add(planks);

    // Solid Back Wall, Left Wall, Right Wall (using stone lower wainscot + plaster upper walls)
    var backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), m.stone);
    backWall.position.set(0, H * 0.5, -D * 0.5 + T * 0.5);
    backWall.castShadow = true; backWall.receiveShadow = true;
    var leftWall = new THREE.Mesh(new THREE.BoxGeometry(T, H, D), m.plaster);
    leftWall.position.set(-W * 0.5 + T * 0.5, H * 0.5, 0);
    leftWall.castShadow = true; leftWall.receiveShadow = true;
    var rightWall = new THREE.Mesh(new THREE.BoxGeometry(T, H, D), m.plaster);
    rightWall.position.set(W * 0.5 - T * 0.5, H * 0.5, 0);
    rightWall.castShadow = true; rightWall.receiveShadow = true;
    g.add(backWall, leftWall, rightWall);

    // Front Wall split into Left Pillar, Right Pillar, and Overhead Doorway Lintel (OPEN 2.8m WALK-IN DOORWAY!)
    var sideW = (W - doorW) * 0.5;
    var fLeft = new THREE.Mesh(new THREE.BoxGeometry(sideW, H, T), m.plaster);
    fLeft.position.set(-(doorW * 0.5 + sideW * 0.5), H * 0.5, D * 0.5 - T * 0.5);
    fLeft.castShadow = true; fLeft.receiveShadow = true;
    var fRight = new THREE.Mesh(new THREE.BoxGeometry(sideW, H, T), m.plaster);
    fRight.position.set(doorW * 0.5 + sideW * 0.5, H * 0.5, D * 0.5 - T * 0.5);
    fRight.castShadow = true; fRight.receiveShadow = true;
    var fLintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.3, H - doorH, T + 0.08), m.timber);
    fLintel.position.set(0, doorH + (H - doorH) * 0.5, D * 0.5 - T * 0.5);
    fLintel.castShadow = true;
    g.add(fLeft, fRight, fLintel);

    // Timber Doorway Jambs + Corner Beams + Side Windows
    [-doorW * 0.5, doorW * 0.5].forEach(function (dx) {
      var jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, doorH + 0.1, T + 0.14), m.timber);
      jamb.position.set(dx, doorH * 0.5, D * 0.5 - T * 0.5);
      jamb.castShadow = true;
      g.add(jamb);
    });
    [-W * 0.49, W * 0.49].forEach(function (cx) {
      [-D * 0.49, D * 0.49].forEach(function (cz) {
        var beam = new THREE.Mesh(new THREE.BoxGeometry(0.26, H + 0.05, 0.26), m.timber);
        beam.position.set(cx, H * 0.5, cz);
        g.add(beam);
      });
    });
    [-2.8, 2.8].forEach(function (wx) {
      var winF = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.16), m.glass);
      winF.position.set(wx, 2.15, D * 0.5 - 0.12);
      g.add(winF);
    });

    // Timber Ceiling Beams & Pitched Clay-Shingle Gable Roof + Stone Chimney
    var ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.18, D + 0.2), m.timber);
    ceiling.position.y = H + 0.06;
    g.add(ceiling);
    addGableRoof(g, W + 0.25, D + 0.2, H + 0.14, 2.55, m.roof, m.timber);

    var chim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 7.6, 1.05), m.stone);
    chim.position.set(W * 0.36, 3.8, -D * 0.34);
    chim.castShadow = true;
    g.add(chim);

    // Crisp 3D Hanging Labeled Store Signboard right above the open doorway
    var sign = makeShopSignboardMesh(titleText, subText, accent);
    sign.position.set(0, doorH + 0.58, D * 0.5 + 0.24);
    g.add(sign);

    // Real Poly Haven 3D Interior Furniture, Counters, Shelves, Barrels & Lanterns!
    var smallPropRe = /wooden_bowl_01|jug_01|wooden_hammer_01|book_encyclopedia_set_01|wicker_basket_01|antique_katana_01|wooden_lantern_01|wine_bottles_01/;
    var placeInterior = function (url, hVal, lx, ly, lz, ry) {
      var casts = hVal >= 0.9 && !smallPropRe.test(url);
      loadCachedGltf(url, function (gltf) {
        if (!gltf || !gltf.scene) return;
        var obj = gltf.scene.clone();
        normalizeGlbToHeight(obj, hVal, true);
        obj.position.x += lx;
        obj.position.y += ly;
        obj.position.z += lz;
        if (ry) obj.rotation.y = ry;
        obj.traverse(function (n) { if (n.isMesh) { n.castShadow = casts; n.receiveShadow = true; } });
        g.add(obj);
      });
    };

    // 4K Poly Haven Gothic Chandelier inside ceiling + exterior medieval wooden door lantern + warm glow
    var chandUrl = (shopType === 'chapel' || shopType === 'tavern')
      ? 'assets/ph/glb/Chandelier_01.glb?v=23'
      : 'assets/ph/glb/Chandelier_02.glb?v=23';
    placeInterior(chandUrl, 0.96, 0, H - 0.96, 0.35, 0);
    placeInterior('assets/ph/glb/wooden_lantern_01.glb?v=23', 0.48, -1.78, 2.38, D * 0.5 + 0.14, 0);
    placeInterior('assets/ph/glb/wooden_lantern_01.glb?v=23', 0.48, 1.78, 2.38, D * 0.5 + 0.14, 0);
    var PA = global.PainterlyArt;
    if (PA) {
      var lGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: PA.makeGlowSpriteTexture('#ffd98a'), transparent: true, opacity: 0.68, depthWrite: false }));
      lGlow.position.set(0, H - 0.75, 0.35);
      lGlow.scale.set(2.6, 2.6, 1);
      g.add(lGlow);
    }

    if (shopType === 'blacksmith') {
      placeInterior('assets/cc0/village/anvil.glb', 0.96, -1.9, 0.08, 0.5, 0.4);
      placeInterior('assets/ph/glb/wooden_hammer_01.glb?v=23', 0.46, -1.65, 1.02, 0.52, 0.7);
      placeInterior('assets/ph/glb/antique_katana_01.glb?v=23', 1.12, 0.55, 1.12, -1.5, 1.57);
      placeInterior('assets/ph/glb/GothicCommode_01.glb?v=19', 1.05, 0.6, 0.08, -1.5, 0);
      placeInterior('assets/ph/glb/wooden_display_shelves_01.glb?v=23', 1.95, -3.15, 0.08, -1.55, Math.PI * 0.5);
      placeInterior('assets/ph/glb/wooden_barrels_01.glb?v=23', 1.02, 3.05, 0.08, -2.15, 0.2);
      placeInterior('assets/ph/glb/wooden_stool_02.glb?v=23', 0.58, -2.5, 0.08, 1.35, 0.3);
      var hearthEmber = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 1.0), m.ember);
      hearthEmber.position.set(2.6, 0.85, -2.4);
      g.add(hearthEmber);
    } else if (shopType === 'tavern') {
      placeInterior('assets/ph/glb/GothicCommode_01.glb?v=19', 1.05, 0, 0.08, -1.55, 0);
      placeInterior('assets/ph/glb/wine_bottles_01.glb?v=19', 0.42, 0.55, 1.12, -1.55, 0.2);
      placeInterior('assets/ph/glb/jug_01.glb?v=23', 0.36, -0.45, 1.12, -1.55, -0.3);
      placeInterior('assets/ph/glb/wooden_barrels_01.glb?v=23', 1.05, -3.05, 0.08, -2.1, 0.4);
      placeInterior('assets/ph/glb/GothicBed_01.glb?v=23', 1.75, 2.75, 0.08, -1.95, -Math.PI * 0.5);
      placeInterior('assets/ph/glb/round_wooden_table_01.glb?v=19', 0.85, -2.35, 0.08, 1.1, 0);
      placeInterior('assets/ph/glb/wooden_bowl_01.glb?v=23', 0.22, -2.35, 0.93, 1.1, 0.2);
      placeInterior('assets/ph/glb/wooden_stool_02.glb?v=23', 0.58, -1.35, 0.08, 1.15, 0.1);
      placeInterior('assets/ph/glb/wooden_table_02.glb?v=19', 0.85, 2.35, 0.08, 1.1, 0.3);
      placeInterior('assets/ph/glb/jug_01.glb?v=23', 0.34, 2.35, 0.93, 1.1, 0.5);
      placeInterior('assets/ph/glb/wooden_stool_02.glb?v=23', 0.58, 1.35, 0.08, 1.15, -0.2);
    } else if (shopType === 'apothecary') {
      placeInterior('assets/ph/glb/GothicCommode_01.glb?v=19', 1.05, 0, 0.08, -1.55, 0);
      placeInterior('assets/ph/glb/GothicCabinet_01.glb?v=19', 2.25, -3.1, 0.08, -1.8, Math.PI * 0.5);
      placeInterior('assets/ph/glb/wooden_display_shelves_01.glb?v=23', 1.95, 3.1, 0.08, -1.75, -Math.PI * 0.5);
      placeInterior('assets/ph/glb/book_encyclopedia_set_01.glb?v=23', 0.34, 0.12, 1.12, -1.55, 0.15);
      placeInterior('assets/ph/glb/wine_bottles_01.glb?v=19', 0.40, -0.45, 1.12, -1.55, 0);
      placeInterior('assets/ph/glb/wooden_bowl_01.glb?v=23', 0.22, 0.58, 1.12, -1.55, 0.4);
      placeInterior('assets/ph/glb/wicker_basket_01.glb?v=23', 0.62, -2.85, 0.08, 0.45, 0.3);
      placeInterior('assets/ph/glb/jug_01.glb?v=23', 0.36, 2.75, 0.08, 0.55, -0.2);
      placeInterior('assets/ph/glb/potted_plant_02.glb?v=19', 1.15, 3.0, 0.08, 1.6, 0);
      placeInterior('assets/ph/glb/potted_plant_02.glb?v=19', 1.05, -3.0, 0.08, 1.6, 1.2);
    } else if (shopType === 'chapel') {
      placeInterior('assets/ph/glb/marble_bust_01.glb?v=19', 1.45, 0, 1.05, -2.2, 0);
      var altar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.02, 1.25), m.stone);
      altar.position.set(0, 0.54, -2.2);
      g.add(altar);
      placeInterior('assets/ph/glb/book_encyclopedia_set_01.glb?v=23', 0.34, 0.58, 1.06, -1.95, -0.2);
      placeInterior('assets/ph/models/brass_candleholders/brass_candleholders.gltf', 0.62, -1.1, 1.05, -2.1, 0);
      placeInterior('assets/ph/models/brass_candleholders/brass_candleholders.gltf', 0.62, 1.1, 1.05, -2.1, 0);
      placeInterior('assets/ph/glb/wooden_table_02.glb?v=19', 0.65, -2.3, 0.08, 0.8, 0);
      placeInterior('assets/ph/glb/wooden_table_02.glb?v=19', 0.65, 2.3, 0.08, 0.8, 0);
      placeInterior('assets/ph/glb/wooden_stool_02.glb?v=23', 0.56, -1.35, 0.08, 0.9, 0);
      placeInterior('assets/ph/glb/wooden_stool_02.glb?v=23', 0.56, 1.35, 0.08, 0.9, 0);
    } else {
      // Armory / General Store / Angler Shop
      placeInterior('assets/ph/glb/GothicCommode_01.glb?v=19', 1.05, 0, 0.08, -1.55, 0);
      placeInterior('assets/ph/glb/antique_katana_01.glb?v=23', 1.08, 0.45, 1.12, -1.52, 1.57);
      placeInterior('assets/ph/glb/wooden_hammer_01.glb?v=23', 0.42, -0.52, 1.12, -1.52, 0.5);
      placeInterior('assets/ph/glb/book_encyclopedia_set_01.glb?v=23', 0.34, 0.0, 1.12, -1.52, 0.1);
      placeInterior('assets/ph/glb/wooden_display_shelves_01.glb?v=23', 1.98, -3.1, 0.08, -1.7, Math.PI * 0.5);
      placeInterior('assets/ph/glb/GothicCabinet_01.glb?v=19', 2.25, 3.1, 0.08, -1.7, -Math.PI * 0.5);
      placeInterior('assets/ph/glb/wooden_barrels_01.glb?v=23', 1.02, -3.05, 0.08, 1.45, 0.2);
      placeInterior('assets/ph/glb/wicker_basket_01.glb?v=23', 0.62, -2.15, 0.08, 1.65, 0.5);
      placeInterior('assets/ph/glb/wooden_bowl_01.glb?v=23', 0.22, -0.15, 1.12, -1.35, 0);
      placeInterior('assets/ph/glb/jug_01.glb?v=23', 0.34, 2.35, 0.08, 0.35, -0.4);
      placeInterior('assets/ph/models/treasure_chest/treasure_chest.gltf', 0.72, 2.9, 0.08, 1.4, -0.6);
    }

    // Generate rotation-aware U-shaped wall colliders leaving the 2.8m front doorway & interior 100% WALKABLE!
    var cy = Math.cos(rotY), sy = Math.sin(rotY);
    function toWorld(lx, lz) {
      return { x: x + lx * cy + lz * sy, z: z - lx * sy + lz * cy };
    }
    var colliders = [];
    // Back wall
    for (var bx = -3.8; bx <= 3.81; bx += 1.52) {
      var bp = toWorld(bx, -D * 0.5 + 0.25);
      colliders.push({ type: 'circle', x: bp.x, z: bp.z, r: 0.72 });
    }
    // Left & Right walls
    for (var sz = -2.6; sz <= 3.21; sz += 1.45) {
      var lp = toWorld(-W * 0.5 + 0.25, sz);
      var rp = toWorld(W * 0.5 - 0.25, sz);
      colliders.push({ type: 'circle', x: lp.x, z: lp.z, r: 0.70 });
      colliders.push({ type: 'circle', x: rp.x, z: rp.z, r: 0.70 });
    }
    // Front Left & Right wall pillars (leaving [-1.4..+1.4] doorway completely open!)
    [-3.1, -2.05, 2.05, 3.1].forEach(function (fx) {
      var fp = toWorld(fx, D * 0.5 - 0.22);
      colliders.push({ type: 'circle', x: fp.x, z: fp.z, r: 0.62 });
    });

    var npcWorld = toWorld(0, -2.35);
    var counterWorld = toWorld(0, -1.1);
    return {
      group: g,
      colliders: colliders,
      interiorNpcPos: { x: npcWorld.x, z: npcWorld.z, facingYaw: rotY },
      interactPos: { x: counterWorld.x, z: counterWorld.z }
    };
  }

  function buildUsableStallMesh(cfg) {
    cfg = cfg || {};
    var g = new THREE.Group();
    g.position.set(cfg.x || 0, cfg.y || 0, cfg.z || 0);
    g.rotation.y = cfg.rotY || 0;

    // Real 3D Market Stall GLB + 4K Poly Haven Barrels, Wicker Basket & Wooden Lantern
    loadCachedGltf('assets/cc0/village/market_stall.glb', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var st = gltf.scene.clone();
      normalizeGlbToHeight(st, 2.95, true);
      st.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(st);
    });
    loadCachedGltf('assets/ph/glb/wooden_barrels_01.glb?v=23', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var bar = gltf.scene.clone();
      normalizeGlbToHeight(bar, 0.96, true);
      bar.position.set(-1.62, 0, 0.32);
      bar.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(bar);
    });
    loadCachedGltf('assets/ph/glb/wicker_basket_01.glb?v=23', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var bsk = gltf.scene.clone();
      normalizeGlbToHeight(bsk, 0.58, true);
      bsk.position.set(1.52, 0, 0.35);
      bsk.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(bsk);
    });
    loadCachedGltf('assets/ph/glb/wooden_lantern_01.glb?v=23', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var lnt = gltf.scene.clone();
      normalizeGlbToHeight(lnt, 0.44, true);
      lnt.position.set(1.18, 2.25, 0.72);
      g.add(lnt);
    });
    // Painted Wooden Store Signboard mounted on the stall fascia
    if (cfg.name) {
      var sign = makeShopSignboardMesh(cfg.name.replace(/\s+Stall$/i, ''), 'Tap to Trade', cfg.trim || '#fde047');
      sign.scale.setScalar(0.72);
      sign.position.set(0, 2.85, 0.85);
      g.add(sign);
    }
    return g;
  }

  var _fishSignTexCache = {};
  function makeFishingBillboardTex(label, colHex) {
    var key = label + '|' + colHex;
    if (_fishSignTexCache[key]) return _fishSignTexCache[key];
    var c = document.createElement('canvas');
    c.width = 256; c.height = 72;
    var ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(7, 25, 42, 0.86)';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(8, 8, 240, 56, 16); ctx.fill(); }
    else ctx.fillRect(8, 8, 240, 56);
    ctx.strokeStyle = colHex || '#38bdf8';
    ctx.lineWidth = 4;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(8, 8, 240, 56, 16); ctx.stroke(); }
    else ctx.strokeRect(8, 8, 240, 56);
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f0f9ff';
    ctx.fillText(label || '🎣 FISHING', 128, 37);
    var t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    _fishSignTexCache[key] = t;
    return t;
  }

  function buildFishingSpotGroup(methodId, seed) {
    var colMap = {
      net: '#38bdf8',
      fly: '#4ade80',
      harpoon: '#fbbf24',
      cage: '#c084fc',
      astral: '#818cf8'
    };
    var lblMap = {
      net: '🎣 NET FISH',
      fly: '🎣 FLY FISH',
      harpoon: '🎣 HARPOON',
      cage: '🎣 CAGE FISH',
      astral: '🎣 ASTRAL FISH'
    };
    var col = colMap[methodId] || '#38bdf8';
    var g = new THREE.Group();

    // Wide high-contrast animated water splash rings
    var ring1 = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 0.06;
    g.add(ring1);

    var ring2 = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.74, 24),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false })
    );
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 0.05;
    g.add(ring2);

    // Tall translucent skyward beacon beam so fishing spots are easily spotted across hills & trees!
    var beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.48, 8.6, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    beacon.position.y = 4.35;
    g.add(beacon);

    // Bright red-and-white floating fishing buoy bobber
    var bobber = new THREE.Group();
    var bobTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makePainterlyMat({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.55, roughness: 0.28 })
    );
    var bobBot = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      makePainterlyMat({ color: '#f8fafc', emissive: '#e0f2fe', emissiveIntensity: 0.35, roughness: 0.3 })
    );
    var bobPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.52, 6),
      makePainterlyMat({ color: '#fde047', emissive: '#facc15', emissiveIntensity: 0.65, roughness: 0.3 })
    );
    bobPin.position.y = 0.32;
    bobber.add(bobTop, bobBot, bobPin);
    bobber.position.y = 0.16;
    g.add(bobber);

    // Animated leaping silver-aqua fish above the ripple
    var fishGrp = new THREE.Group();
    var fishBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      makePainterlyMat({ color: '#bae6fd', emissive: col, emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.25 })
    );
    fishBody.scale.set(0.55, 0.72, 1.85);
    var fishTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.32, 4),
      makePainterlyMat({ color: col, emissive: col, emissiveIntensity: 0.5, roughness: 0.3 })
    );
    fishTail.rotation.x = Math.PI * 0.5;
    fishTail.position.z = -0.42;
    fishGrp.add(fishBody, fishTail);
    fishGrp.position.set(0.55, 0.45, 0);
    g.add(fishGrp);

    var PA = global.PainterlyArt;
    if (PA) {
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: PA.makeGlowSpriteTexture(col),
        transparent: true,
        opacity: 0.82,
        depthWrite: false
      }));
      glow.position.y = 0.7;
      glow.scale.set(2.8, 2.8, 1);
      g.add(glow);
    }

    // Crisp floating billboard sign visible from afar
    var signSpr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeFishingBillboardTex(lblMap[methodId] || '🎣 FISHING', col),
      transparent: true,
      depthWrite: false
    }));
    signSpr.position.y = 2.65;
    signSpr.scale.set(2.65, 0.75, 1);
    g.add(signSpr);

    g.userData.ring1 = ring1;
    g.userData.ring2 = ring2;
    g.userData.bobber = bobber;
    g.userData.fish = fishGrp;
    g.userData.beacon = beacon;
    g.userData.seed = seed || 0;
    return g;
  }

  /* Distinctive 3D Death Reaper NPC (Soul & Lost-Item Reclaimer in Safe Haven) */
  function buildDeathReaperNpc() {
    var g = new THREE.Group();
    var cloakMat = makePainterlyMat({ color: '#130e1c', emissive: '#2e1065', emissiveIntensity: 0.25, roughness: 0.85 });
    var trimMat = makePainterlyMat({ color: '#a855f7', emissive: '#7e22ce', emissiveIntensity: 0.65, roughness: 0.45 });
    var boneMat = makePainterlyMat({ color: '#e2e8f0', roughness: 0.5 });
    var bladeMat = makePainterlyMat({ color: '#cbd5e1', emissive: '#38bdf8', emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.2 });

    // Flowing tattered reaper robe (organic tapered cape, zero ground ring)
    var robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 1.55, 12), cloakMat);
    robe.position.y = 0.82;
    robe.castShadow = true;
    g.add(robe);

    var shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), cloakMat);
    shoulders.scale.set(1.18, 0.65, 0.85);
    shoulders.position.y = 1.56;
    g.add(shoulders);

    var sash = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 16), trimMat);
    sash.rotation.x = Math.PI * 0.5;
    sash.position.y = 1.15;
    g.add(sash);

    // Deep pointed hood + skull face + glowing cyan eyes
    var hood = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 12), cloakMat);
    hood.position.set(0, 2.02, -0.02);
    hood.rotation.x = -0.14;
    g.add(hood);

    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), boneMat);
    skull.scale.set(0.88, 1.05, 0.92);
    skull.position.set(0, 1.84, 0.08);
    g.add(skull);

    var eyeMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    [-0.06, 0.06].forEach(function (ex) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
      eye.position.set(ex, 1.86, 0.23);
      g.add(eye);
    });

    // Tall Obsidian Reaper Scythe held at right side
    var scythe = new THREE.Group();
    var staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.45, 8), makePainterlyMat({ color: '#1e1b2e', roughness: 0.7 }));
    staff.position.y = 1.22;
    var blade = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 6, 16, Math.PI * 0.68), bladeMat);
    blade.position.set(-0.28, 2.26, 0);
    blade.rotation.z = -0.35;
    blade.scale.set(1.25, 0.82, 0.4);
    scythe.add(staff, blade);
    scythe.position.set(0.46, 0.04, 0.14);
    scythe.rotation.z = -0.12;
    g.add(scythe);

    var PA = global.PainterlyArt;
    if (PA) {
      var aura = new THREE.Sprite(new THREE.SpriteMaterial({
        map: PA.makeGlowSpriteTexture('#a855f7'),
        transparent: true,
        opacity: 0.68,
        depthWrite: false
      }));
      aura.position.y = 1.45;
      aura.scale.set(2.4, 2.4, 1);
      g.add(aura);
    }

    var lblSpr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeFishingBillboardTex('💀 DEATH · RECLAIM', '#c084fc'),
      transparent: true,
      depthWrite: false
    }));
    lblSpr.position.y = 2.78;
    lblSpr.scale.set(2.5, 0.68, 1);
    g.add(lblSpr);

    var ctrl = {
      update: function (dt) {
        var t = (performance.now ? performance.now() : Date.now()) * 0.0022;
        robe.position.y = 0.82 + Math.sin(t) * 0.06;
        shoulders.position.y = 1.56 + Math.sin(t) * 0.06;
        hood.position.y = 2.02 + Math.sin(t) * 0.06;
        skull.position.y = 1.84 + Math.sin(t) * 0.06;
        scythe.rotation.z = -0.12 + Math.sin(t * 0.8) * 0.04;
      }
    };
    return { group: g, ctrl: ctrl };
  }

  function buildFarmSoilPlot(x, y, z) {
    var PA = global.PainterlyArt;
    var tTex = PA && PA.makeTimberTextures ? PA.makeTimberTextures(1, 1) : {};
    var frameMat = makePainterlyMat({ color: '#7a5938', map: tTex.map || null, roughness: 0.92 });
    var soilMat = makePainterlyMat({ color: '#3b281a', roughness: 0.98 });

    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);

    var border = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 2.35), frameMat);
    border.position.y = 0.14;
    border.castShadow = true; border.receiveShadow = true;
    g.add(border);

    var loam = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.31, 2.02), soilMat);
    loam.position.y = 0.15;
    loam.receiveShadow = true;
    g.add(loam);

    var cropGroup = new THREE.Group();
    cropGroup.position.y = 0.32;
    g.add(cropGroup);

    function setCropVisual(stage, tintHex) {
      while (cropGroup.children.length) cropGroup.remove(cropGroup.children[0]);
      if (!stage || stage <= 0) return;
      var stemMat = makePainterlyMat({ color: stage >= 3 ? (tintHex || '#6fe388') : '#4fa856', emissive: stage >= 3 ? (tintHex || '#3da658') : '#000000', emissiveIntensity: stage >= 3 ? 0.45 : 0, roughness: 0.72 });
      var bloomMat = makePainterlyMat({ color: tintHex || '#ffe078', emissive: tintHex || '#ffba42', emissiveIntensity: 0.55, roughness: 0.5 });
      var positions = [[-0.52, -0.52], [0.52, -0.52], [-0.52, 0.52], [0.52, 0.52]];
      positions.forEach(function (pos) {
        var h = stage === 1 ? 0.24 : (stage === 2 ? 0.55 : 0.92);
        var tuft = new THREE.Mesh(new THREE.ConeGeometry(stage === 1 ? 0.1 : 0.22, h, 6), stemMat);
        tuft.position.set(pos[0], h * 0.5, pos[1]);
        cropGroup.add(tuft);
        if (stage >= 3) {
          var bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), bloomMat);
          bud.position.set(pos[0], h + 0.08, pos[1]);
          cropGroup.add(bud);
        }
      });
    }

    g.userData.setCropVisual = setCropVisual;
    return g;
  }

  function buildPrayerShrine(x, y, z, colorHex) {
    var PA = global.PainterlyArt;
    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(2, 2) : {};
    var col = colorHex || '#73d4ff';
    var stoneMat = makePainterlyMat({ color: 0xe6e2da, map: sTex.map || null, normalMap: sTex.normalMap || null, roughness: 0.82 });

    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);

    // Carved ashlar stone altar steps (extends below y=0 so it never floats on slopes)
    var step1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 2.8), stoneMat);
    step1.position.y = -0.25;
    step1.castShadow = true; step1.receiveShadow = true;
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 1.35), stoneMat);
    plinth.position.y = 0.72;
    plinth.castShadow = true; plinth.receiveShadow = true;
    g.add(step1, plinth);

    // Real Poly Haven Photogrammetry Marble Bust Sanctuary Statue + Brass Candleholders
    loadCachedGltf('assets/ph/glb/marble_bust_01.glb?v=19', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var bust = gltf.scene.clone();
      normalizeGlbToHeight(bust, 1.38, true);
      bust.position.y += 1.24;
      bust.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(bust);
    });
    loadCachedGltf('assets/ph/models/brass_candleholders/brass_candleholders.gltf', function (gltf) {
      if (!gltf || !gltf.scene) return;
      [-0.85, 0.85].forEach(function (cx) {
        var ch = gltf.scene.clone();
        normalizeGlbToHeight(ch, 0.56, true);
        ch.position.set(cx, 0.22, 0.72);
        ch.traverse(function (n) { if (n.isMesh) { n.castShadow = true; } });
        g.add(ch);
      });
    });

    if (PA) {
      var halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: PA.makeGlowSpriteTexture(col),
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      }));
      halo.position.y = 2.35;
      halo.scale.set(2.2, 2.2, 1);
      g.add(halo);
      g.userData.orb = halo;
    }
    return g;
  }

  function buildWaystoneMonument(x, y, z, colorHex) {
    var PA = global.PainterlyArt;
    var sTex = PA && PA.makeStoneWallTextures ? PA.makeStoneWallTextures(2, 2) : {};
    var col = colorHex || '#38bdf8';
    var stoneMat = makePainterlyMat({ color: 0xded9cf, map: sTex.map || null, normalMap: sTex.normalMap || null, roughness: 0.85 });

    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);

    var base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, 2.1), stoneMat);
    base.position.y = -0.18;
    base.castShadow = true; base.receiveShadow = true;
    var column = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 1.15), stoneMat);
    column.position.y = 1.02;
    column.castShadow = true; column.receiveShadow = true;
    var cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.38), stoneMat);
    cap.position.y = 1.82;
    cap.castShadow = true;
    g.add(base, column, cap);

    // Real Poly Haven Photogrammetry Statue + Iron Lantern Beacon (replaces raw cylinder+torus!)
    loadCachedGltf('assets/ph/glb/marble_bust_01.glb?v=19', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var bust = gltf.scene.clone();
      normalizeGlbToHeight(bust, 1.28, true);
      bust.position.y += 1.94;
      bust.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(bust);
    });
    loadCachedGltf('assets/ph/models/lantern/Lantern_01.gltf', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var lt = gltf.scene.clone();
      normalizeGlbToHeight(lt, 0.58, true);
      lt.position.set(0, 0.34, 0.78);
      g.add(lt);
    });
    if (PA) {
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: PA.makeGlowSpriteTexture(col),
        transparent: true,
        opacity: 0.58,
        depthWrite: false
      }));
      glow.position.y = 2.85;
      glow.scale.set(2.0, 2.0, 1);
      g.add(glow);
    }
    return g;
  }

  function buildCampfireHearth(x, y, z) {
    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);

    // Real Poly Haven Photogrammetry Stone Fire Pit (replaces raw cone/dodecahedron campfire!)
    loadCachedGltf('assets/ph/models/stone_fire_pit/stone_fire_pit.gltf', function (gltf) {
      if (!gltf || !gltf.scene) return;
      var pit = gltf.scene.clone();
      normalizeGlbToHeight(pit, 0.74, true);
      pit.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(pit);
    });

    var PA = global.PainterlyArt;
    if (PA) {
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: PA.makeGlowSpriteTexture('#ff8b2b'),
        transparent: true,
        opacity: 0.88,
        depthWrite: false
      }));
      glow.position.y = 0.72;
      glow.scale.set(2.1, 2.1, 1);
      g.add(glow);
      var core = new THREE.Sprite(new THREE.SpriteMaterial({
        map: PA.makeGlowSpriteTexture('#ffe08a'),
        transparent: true,
        opacity: 0.92,
        depthWrite: false
      }));
      core.position.y = 0.55;
      core.scale.set(1.05, 1.35, 1);
      g.add(core);
      g.userData.flame = core;
    }
    return g;
  }

  /* ==================== REAL 3D CREATURE PORTRAIT SNAPSHOT RENDERER ==================== */
  var omPortrait3DCache = new Map();
  var omPortraitRT = null;
  var omPortraitScene = null;
  var omPortraitCam = null;

  function renderObjectToPortraitUrl(renderer, obj3d, colorHex, isBoss) {
    if (!renderer || !obj3d) return null;
    try {
      var sz = 128;
      if (!omPortraitRT) {
        omPortraitRT = new THREE.WebGLRenderTarget(sz, sz, {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          format: THREE.RGBAFormat
        });
        omPortraitScene = new THREE.Scene();
        omPortraitScene.add(new THREE.HemisphereLight(0xdbeafe, 0x2a2433, 1.35));
        var kL = new THREE.DirectionalLight(0xfff4d6, 1.85);
        kL.position.set(3.5, 5.2, 4.5);
        omPortraitScene.add(kL);
        var rL = new THREE.DirectionalLight(0x60a5fa, 0.95);
        rL.position.set(-4.0, 2.5, -3.5);
        omPortraitScene.add(rL);
        omPortraitCam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
      }

      var wrap = new THREE.Group();
      wrap.add(obj3d);
      // 3/4 heroic showcase angle
      wrap.rotation.y = 0.46;
      omPortraitScene.add(wrap);

      var box = new THREE.Box3().setFromObject(wrap);
      var size = new THREE.Vector3();
      var center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      var maxDim = Math.max(0.6, size.x, size.y, size.z);
      var dist = (maxDim / (2 * Math.tan((omPortraitCam.fov * Math.PI) / 360))) * 1.24;
      omPortraitCam.position.set(center.x, center.y + size.y * 0.14, center.z + dist);
      omPortraitCam.lookAt(center.x, center.y + size.y * 0.04, center.z);

      var prevTarget = renderer.getRenderTarget();
      var prevClearAlpha = renderer.getClearAlpha ? renderer.getClearAlpha() : 1;
      var prevClearCol = new THREE.Color();
      if (renderer.getClearColor) renderer.getClearColor(prevClearCol);

      renderer.setRenderTarget(omPortraitRT);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(omPortraitScene, omPortraitCam);

      var pixels = new Uint8Array(sz * sz * 4);
      renderer.readRenderTargetPixels(omPortraitRT, 0, 0, sz, sz, pixels);

      renderer.setRenderTarget(prevTarget);
      renderer.setClearColor(prevClearCol, prevClearAlpha);
      omPortraitScene.remove(wrap);

      // Composite upright PNG over rich creature-tinted frame backdrop
      var outC = document.createElement('canvas');
      outC.width = sz; outC.height = sz;
      var octx = outC.getContext('2d');
      var col = new THREE.Color(colorHex || '#6b7280');
      var rgb = Math.round(col.r * 255) + ',' + Math.round(col.g * 255) + ',' + Math.round(col.b * 255);
      var bg = octx.createRadialGradient(sz * 0.5, sz * 0.44, 8, sz * 0.5, sz * 0.5, sz * 0.62);
      bg.addColorStop(0, isBoss ? 'rgba(220,70,40,0.58)' : 'rgba(' + rgb + ',0.45)');
      bg.addColorStop(0.65, 'rgba(16,20,30,0.96)');
      bg.addColorStop(1, '#090b12');
      octx.fillStyle = bg;
      octx.fillRect(0, 0, sz, sz);

      var tmpC = document.createElement('canvas');
      tmpC.width = sz; tmpC.height = sz;
      var tctx = tmpC.getContext('2d');
      var imgData = tctx.createImageData(sz, sz);
      var dst = imgData.data;
      for (var y = 0; y < sz; y++) {
        var srcY = sz - 1 - y;
        for (var x = 0; x < sz; x++) {
          var sIdx = (srcY * sz + x) * 4;
          var dIdx = (y * sz + x) * 4;
          dst[dIdx]     = pixels[sIdx];
          dst[dIdx + 1] = pixels[sIdx + 1];
          dst[dIdx + 2] = pixels[sIdx + 2];
          dst[dIdx + 3] = pixels[sIdx + 3];
        }
      }
      tctx.putImageData(imgData, 0, 0);
      octx.drawImage(tmpC, 0, 0);

      octx.strokeStyle = isBoss ? '#f59e0b' : 'rgba(232,198,128,0.58)';
      octx.lineWidth = 4;
      octx.strokeRect(2, 2, sz - 4, sz - 4);
      return outC.toDataURL('image/png');
    } catch (_) {
      return null;
    }
  }

  function renderCreaturePortraitDataUrl(renderer, archId, colorHex, isBoss, onReady) {
    var key = String(archId || 'goblin') + '|' + String(colorHex || '') + '|' + (isBoss ? '1' : '0');
    if (omPortrait3DCache.has(key)) return omPortrait3DCache.get(key);

    var spec = MONSTER_GLB_SPECS[archId];
    if (!spec) return null;
    if (omGltfCache[spec.url] && omGltfCache[spec.url].scene) {
      var gltf = omGltfCache[spec.url];
      var model = (gltf.animations && gltf.animations.length) ? cloneSkinnedGltf(gltf) : gltf.scene.clone();
      var tintCol = new THREE.Color(colorHex || '#ffffff');
      var tintAmt = spec.isDragon ? 0.10 : 0.18;
      model.traverse(function (n) {
        if (n.isMesh && n.material) {
          var cloneM = function (m) {
            var cm = m.clone();
            if (cm.color) cm.color.lerp(tintCol, tintAmt);
            return cm;
          };
          n.material = Array.isArray(n.material) ? n.material.map(cloneM) : cloneM(n.material);
        }
      });
      normalizeGlbToHeight(model, spec.height || 1.8, true);
      var url2 = renderObjectToPortraitUrl(renderer, model, colorHex, isBoss);
      if (url2) {
        omPortrait3DCache.set(key, url2);
        return url2;
      }
      return null;
    }

    // Trigger async load so subsequent refresh renders real 3D GLB portrait
    if (typeof onReady === 'function') {
      loadCachedGltf(spec.url, function () {
        var readyUrl = renderCreaturePortraitDataUrl(renderer, archId, colorHex, isBoss, null);
        if (readyUrl) onReady(readyUrl);
      });
    }
    return null;
  }

  function buildWoodenPierGroup(x, waterLv, z, rotY) {
    var g = new THREE.Group();
    g.position.set(x || 0, (waterLv || -0.35) - 0.12, z || 0);
    g.rotation.y = rotY || 0;
    loadCachedGltf('assets/ph/glb/modular_wooden_pier.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      var pier = gltf.scene.clone();
      normalizeGlbToHeight(pier, 2.35, true);
      pier.position.y -= 0.72;
      pier.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(pier);
    });
    loadCachedGltf('assets/ph/glb/wooden_lantern_01.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      var lt = gltf.scene.clone();
      normalizeGlbToHeight(lt, 0.52, true);
      lt.position.set(0.8, 1.35, 1.4);
      g.add(lt);
    });
    return g;
  }

  function buildHarborShipGroup(x, waterLv, z, rotY) {
    var g = new THREE.Group();
    g.position.set(x || 0, (waterLv || -0.35) - 0.55, z || 0);
    g.rotation.y = rotY || 0;
    loadCachedGltf('assets/ph/glb/ship_pinnace.glb?v=23', function (gltf) {
      if (!g.parent || !gltf || !gltf.scene) return;
      var ship = gltf.scene.clone();
      normalizeGlbToHeight(ship, 12.5, true);
      ship.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      g.add(ship);
    });
    return g;
  }

  global.OrganicModels = {
    sculptOrganicGeo: sculptOrganicGeo,
    buildVariableTube: buildVariableTube,
    buildOrganicLathe: buildOrganicLathe,
    buildExtrudedContour: buildExtrudedContour,
    makePainterlyMat: makePainterlyMat,
    addSoftContour: addSoftContour,
    buildOrganicWeaponRig: buildOrganicWeaponRig,
    buildOrganicTree: buildOrganicTree,
    buildOrganicCottage: buildOrganicCottage,
    buildMedievalTavern: buildMedievalTavern,
    buildBlacksmithHall: buildBlacksmithHall,
    buildTownGuildHouse: buildTownGuildHouse,
    buildTimberBuyerNpc: buildTimberBuyerNpc,
    buildOrganicPortal: buildOrganicPortal,
    buildGatherNode: buildGatherNode,
    buildLanternPost: buildLanternPost,
    buildOrganicBoulder: buildOrganicBoulder,
    buildWindmill: buildWindmill,
    buildStoneWatchtower: buildStoneWatchtower,
    buildDirtRoadRibbon: buildDirtRoadRibbon,
    buildWoodenFence: buildWoodenFence,
    buildCastleCityGroup: buildCastleCityGroup,
    makeShopSignboardMesh: makeShopSignboardMesh,
    buildEnterableShopBuilding: buildEnterableShopBuilding,
    buildWaystoneMonument: buildWaystoneMonument,
    buildUsableStallMesh: buildUsableStallMesh,
    buildFishingSpotGroup: buildFishingSpotGroup,
    buildDeathReaperNpc: buildDeathReaperNpc,
    buildWoodenPierGroup: buildWoodenPierGroup,
    buildHarborShipGroup: buildHarborShipGroup,
    buildFarmSoilPlot: buildFarmSoilPlot,
    buildPrayerShrine: buildPrayerShrine,
    buildCampfireHearth: buildCampfireHearth,
    populatePolyHavenProps: populatePolyHavenProps,
    buildOrganicMonsterMesh: buildOrganicMonsterMesh,
    buildDragonVisual: buildDragonVisual,
    DRAGON_SPECS: DRAGON_SPECS,
    renderCreaturePortraitDataUrl: renderCreaturePortraitDataUrl,
    buildOrganicLootRelic: buildOrganicLootRelic,
    buildHeroCharacterMesh: buildHeroCharacterMesh,
    buildAnimatedGuardOrNpc: buildAnimatedGuardOrNpc,
    buildRemotePlayerAvatar: buildRemotePlayerAvatar,
    loadCachedGltf: loadCachedGltf,
    normalizeGlbToHeight: normalizeGlbToHeight,
    cloneSkinnedGltf: cloneSkinnedGltf,
    createAnimController: createAnimController,
    selectWeaponAssetUrl: selectWeaponAssetUrl,
    selectShieldAssetUrl: selectShieldAssetUrl,
    MONSTER_GLB_SPECS: MONSTER_GLB_SPECS
  };
})(window);
