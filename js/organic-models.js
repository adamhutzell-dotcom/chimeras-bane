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

  function makePainterlyMat(opts) {
    var params = {
      color: opts.color !== undefined ? opts.color : 0xffffff,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.86,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
      map: opts.map || null,
      bumpMap: opts.bumpMap || null,
      bumpScale: opts.bumpScale !== undefined ? opts.bumpScale : 0.04,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1,
      vertexColors: !!opts.vertexColors,
      side: opts.side || THREE.FrontSide
    };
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

  /* ==================== WEAPON & SHIELD RIG (FIRST PERSON) ==================== */
  function buildOrganicWeaponRig(camera, scene) {
    var PA = global.PainterlyArt;
    var gTex = PA ? PA.makeGearTextures() : {};
    var weaponRig = new THREE.Group();

    // Right-hand sculpted fantasy broadsword (curved fuller blade + winged S-guard + wrapped hilt)
    var swGroup = new THREE.Group();
    swGroup.name = 'swordGroup';
    swGroup.position.set(0.47, -0.35, -0.72);
    swGroup.rotation.set(0.18, -0.28, -0.18);

    var hiltMat = makePainterlyMat({ color: 0x6b4228, roughness: 0.88 });
    var hiltGeo = buildOrganicLathe([[0.032, -0.02], [0.025, 0.04], [0.03, 0.12], [0.026, 0.2], [0.035, 0.24]], 10, 0.002, 4);
    var hilt = new THREE.Mesh(hiltGeo, hiltMat);
    swGroup.add(hilt);

    // Pommel orb
    var pommelMat = makePainterlyMat({ color: 0xf5c84c, roughness: 0.35, metalness: 0.65 });
    var pommelGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.045, 10, 8), 0.004, 5, 9);
    var pommel = new THREE.Mesh(pommelGeo, pommelMat);
    pommel.position.y = -0.02;
    swGroup.add(pommel);

    // Sweeping winged S-crossguard
    var guardPts = [
      new THREE.Vector3(-0.14, 0.25, 0.01),
      new THREE.Vector3(-0.07, 0.21, 0.0),
      new THREE.Vector3(0, 0.23, 0),
      new THREE.Vector3(0.07, 0.21, 0.0),
      new THREE.Vector3(0.14, 0.25, -0.01)
    ];
    var guardGeo = buildVariableTube(guardPts, function (u) { return 0.014 + Math.sin(u * Math.PI) * 0.018; }, 14, 8);
    var guard = new THREE.Mesh(guardGeo, pommelMat);
    swGroup.add(guard);

    // Sculpted leaf/flame-tapered broadsword blade
    var bladeProfile = [
      [0, 0.66], [-0.034, 0.48], [-0.046, 0.28], [-0.038, 0.02],
      [0, 0], [0.038, 0.02], [0.046, 0.28], [0.034, 0.48]
    ];
    var bladeGeo = buildExtrudedContour(bladeProfile, 0.014, 0.009, 12, true);
    var swordBladeMat = makePainterlyMat({
      color: 0xd9e4f2,
      map: gTex.bladeMap || null,
      roughness: 0.36,
      metalness: 0.55,
      emissive: 0x000000,
      emissiveIntensity: 0
    });
    var swordMesh = new THREE.Mesh(bladeGeo, swordBladeMat);
    swordMesh.position.y = 0.24;
    addSoftContour(swordMesh, 1.045, 0x1a1520);
    swGroup.add(swordMesh);

    // Glowing arcane fuller crystal inlay
    var inlay = new THREE.Mesh(
      buildExtrudedContour([[0, 0.22], [-0.012, 0.1], [0, 0.01], [0.012, 0.1]], 0.022, 0.003, 6, true),
      pommelMat
    );
    inlay.position.y = 0.26;
    swGroup.add(inlay);

    // Sweeping painterly slash crescent arc attached to camera view
    var slashArcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, 0.35, -0.9),
      new THREE.Vector3(0.15, 0.08, -1.05),
      new THREE.Vector3(-0.35, -0.22, -0.95)
    ]);
    var slashArcMat = new THREE.MeshBasicMaterial({
      color: 0xfff0b3,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    var slashArcMesh = new THREE.Mesh(
      buildVariableTube(slashArcCurve.points, function (u) { return Math.sin(u * Math.PI) * 0.065; }, 16, 6, false),
      slashArcMat
    );
    weaponRig.add(slashArcMesh);
    weaponRig.add(swGroup);

    // Left-hand curved medieval heater shield
    var shieldGroup = new THREE.Group();
    shieldGroup.rotation.set(0.06, -0.78, 0);

    var shieldContour = [
      [0, 0.28], [-0.21, 0.24], [-0.24, 0.02], [-0.15, -0.18],
      [0, -0.31], [0.15, -0.18], [0.24, 0.02], [0.21, 0.24]
    ];
    var shGeo = buildExtrudedContour(shieldContour, 0.04, 0.016, 12, true);
    // Curve shield gently around vertical axis for organic dome shape
    var sPos = shGeo.attributes.position;
    for (var si = 0; si < sPos.count; si++) {
      var sx = sPos.getX(si), sy = sPos.getY(si), sz = sPos.getZ(si);
      sPos.setZ(si, sz - (sx * sx * 0.48 + sy * sy * 0.16));
    }
    shGeo.computeVertexNormals();

    var shieldMat = makePainterlyMat({
      color: 0x9b6434,
      map: gTex.shieldMap || null,
      roughness: 0.72,
      metalness: 0.15
    });
    var shBody = new THREE.Mesh(shGeo, shieldMat);
    addSoftContour(shBody, 1.045, 0x1a1520);

    var rimContour = [
      [0, 0.305], [-0.232, 0.26], [-0.264, 0.02], [-0.168, -0.20],
      [0, -0.338], [0.168, -0.20], [0.264, 0.02], [0.232, 0.26]
    ];
    var rimGeo = buildExtrudedContour(rimContour, 0.028, 0.012, 12, true);
    var rPos = rimGeo.attributes.position;
    for (var ri = 0; ri < rPos.count; ri++) {
      var rx = rPos.getX(ri), ry = rPos.getY(ri), rz = rPos.getZ(ri);
      rPos.setZ(ri, rz - 0.012 - (rx * rx * 0.48 + ry * ry * 0.16));
    }
    rimGeo.computeVertexNormals();
    var shRim = new THREE.Mesh(rimGeo, makePainterlyMat({ color: 0x3b4254, roughness: 0.45, metalness: 0.6 }));

    var bossGeo = buildOrganicLathe([[0, 0.045], [0.04, 0.038], [0.085, 0.01], [0.1, 0]], 12, 0.002, 5);
    bossGeo.rotateX(Math.PI / 2);
    var boss = new THREE.Mesh(bossGeo, pommelMat);
    boss.position.z = 0.022;

    shieldGroup.add(shRim, shBody, boss);
    weaponRig.add(shieldGroup);

    camera.add(weaponRig);
    scene.add(camera);

    return {
      weaponRig: weaponRig,
      swordMesh: swordMesh,
      swordBladeMat: swordBladeMat,
      shieldGroup: shieldGroup,
      shieldMat: shieldMat,
      slashArcMesh: slashArcMesh,
      slashArcMat: slashArcMat
    };
  }

  /* ==================== ENVIRONMENT BUILDERS ==================== */
  function buildOrganicTree(realm, idx) {
    var PA = global.PainterlyArt;
    var barkTex = PA ? PA.makeBarkTexture(realm.trunk) : {};
    var isBlossom = (realm.id === 0 && idx % 4 === 1);
    var folTex = PA ? PA.makeFoliageTexture(isBlossom ? '#ebe4cf' : realm.tree, realm.accent) : {};

    var tg = new THREE.Group();
    var seed = idx * 1.37 + realm.id * 7.1;
    var scaleVar = 0.85 + hash3(idx, realm.id, 3, seed) * 0.42;

    var barkMat = makePainterlyMat({
      color: 0xffffff,
      map: barkTex.map || null,
      bumpMap: barkTex.bumpMap || null,
      bumpScale: 0.08,
      roughness: 0.94
    });
    var leafMat = makePainterlyMat({
      color: 0xffffff,
      map: folTex.map || null,
      bumpMap: folTex.bumpMap || null,
      bumpScale: 0.07,
      roughness: 0.88,
      vertexColors: true
    });

    // Flared gnarly root stump (stays grounded when felled)
    var stumpGeo = buildOrganicLathe(
      [[0.74, 0], [0.56, 0.14], [0.46, 0.38], [0.4, 0.65], [0.01, 0.66]],
      10, 0.06, seed
    );
    var stump = new THREE.Mesh(stumpGeo, barkMat);
    stump.castShadow = true; stump.receiveShadow = true;
    tg.add(stump);

    // Three sprawling organic roots into the earth
    for (var r = 0; r < 3; r++) {
      var ra = (r / 3) * Math.PI * 2 + seed;
      var rootPts = [
        new THREE.Vector3(Math.cos(ra) * 0.35, 0.35, Math.sin(ra) * 0.35),
        new THREE.Vector3(Math.cos(ra) * 0.72, 0.14, Math.sin(ra) * 0.72),
        new THREE.Vector3(Math.cos(ra) * 1.05, -0.05, Math.sin(ra) * 1.05)
      ];
      var rootMesh = new THREE.Mesh(buildVariableTube(rootPts, function (u) { return 0.18 * (1 - u * 0.65); }, 8, 6), barkMat);
      tg.add(rootMesh);
    }

    // Upper tree pivot (shakes & falls when chopped)
    var pivot = new THREE.Group();
    pivot.position.y = 0.55;

    var leanX = (hash3(idx, 1, 2, seed) - 0.5) * 0.85;
    var leanZ = (hash3(idx, 4, 5, seed) - 0.5) * 0.85;
    var h = 3.5 + hash3(idx, 7, 8, seed) * 1.1;

    var trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.4, h * 0.38, leanZ * 0.4),
      new THREE.Vector3(-leanX * 0.15, h * 0.75, leanZ * 0.6),
      new THREE.Vector3(leanX * 0.35, h, -leanZ * 0.2)
    ];
    var trunkGeo = buildVariableTube(trunkPts, function (u) { return (0.4 - u * 0.22); }, 12, 8);
    var trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.castShadow = true; trunk.receiveShadow = true;
    pivot.add(trunk);

    var topPt = trunkPts[3];
    // Forked organic branches
    var branchCount = realm.id === 2 ? 4 : 3;
    for (var b = 0; b < branchCount; b++) {
      var ba = (b / branchCount) * Math.PI * 2 + seed * 0.8;
      var bx = topPt.x + Math.cos(ba) * (1.2 + (b % 2) * 0.4);
      var bz = topPt.z + Math.sin(ba) * (1.2 + (b % 2) * 0.4);
      var by = h * (0.72 + (b % 2) * 0.12) + (realm.id === 2 ? 0.5 : 0.65);
      var bPts = [
        new THREE.Vector3(topPt.x * 0.6, h * 0.68, topPt.z * 0.6),
        new THREE.Vector3((topPt.x + bx) * 0.5, by + 0.2, (topPt.z + bz) * 0.5),
        new THREE.Vector3(bx, by, bz)
      ];
      pivot.add(new THREE.Mesh(buildVariableTube(bPts, function (u) { return 0.15 * (1 - u * 0.58); }, 8, 6), barkMat));

      // Species-styled organic canopy cluster
      if (realm.id === 2) {
        // Sunscorch Dunes: arched desert palm frond fans
        var frondGeo = buildExtrudedContour(
          [[0, 0], [0.25, 0.3], [0.95, 0.18], [1.6, -0.35], [0.9, -0.15], [0.3, -0.05]],
          0.04, 0.015, 8, false
        );
        var frond = new THREE.Mesh(frondGeo, makePainterlyMat({ color: realm.tree, map: folTex.map || null, roughness: 0.85 }));
        frond.position.set(topPt.x, h + 0.05, topPt.z);
        frond.rotation.y = ba;
        frond.rotation.z = -0.15;
        pivot.add(frond);
      } else {
        var puffGeo = new THREE.IcosahedronGeometry(realm.id === 1 || realm.id === 3 ? 1.22 : 1.42, 2);
        puffGeo.scale(1.15, realm.id === 1 || realm.id === 3 ? 0.82 : 0.88, 1.1);
        sculptOrganicGeo(puffGeo, 0.26, 2.0, seed + b * 2.1, 'canopy');
        var puff = new THREE.Mesh(puffGeo, leafMat);
        puff.position.set(bx * 0.88, by + 0.45, bz * 0.88);
        puff.castShadow = true; puff.receiveShadow = true;
        pivot.add(puff);
      }
    }

    // Crown top organic foliage billow
    if (realm.id !== 2) {
      var crownGeo = new THREE.IcosahedronGeometry(realm.id === 1 || realm.id === 3 ? 1.38 : 1.65, 2);
      crownGeo.scale(1.08, realm.id === 1 || realm.id === 3 ? 1.18 : 0.9, 1.08);
      sculptOrganicGeo(crownGeo, 0.28, 1.9, seed + 9.4, 'canopy');
      var crown = new THREE.Mesh(crownGeo, leafMat);
      crown.position.set(topPt.x, h + (realm.id === 1 || realm.id === 3 ? 1.15 : 0.85), topPt.z);
      crown.castShadow = true; crown.receiveShadow = true;
      pivot.add(crown);

      // Astral / Crystal / Void realms get glowing blossoms/spores nestled in canopy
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
      // Palm crown heart + coconuts/dates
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
    var bTex = PA ? PA.makeBarkTexture('#5b3a22') : {};

    var hg = new THREE.Group();
    hg.position.set(x, 0, z);
    hg.rotation.y = rotY;

    var stoneMat = makePainterlyMat({ color: 0x8a877d, roughness: 0.94, vertexColors: true });
    var wallMat = makePainterlyMat({ color: 0xffffff, map: cTex.wallMap || null, roughness: 0.9 });
    var roofMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.roofMap || null,
      bumpMap: cTex.roofBump || null,
      bumpScale: 0.09,
      roughness: 0.85
    });
    var timberMat = makePainterlyMat({ color: 0x6b4528, map: bTex.map || null, roughness: 0.9 });
    var glowWinMat = makePainterlyMat({ color: 0xffe49e, emissive: 0xffb347, emissiveIntensity: 0.95, roughness: 0.3 });

    // Mossy irregular stone foundation skirt
    var baseGeo = buildExtrudedContour(
      [[-2.75, -2.35], [2.75, -2.35], [2.82, 2.35], [-2.82, 2.35]],
      0.55, 0.08, 6, false
    );
    baseGeo.rotateX(Math.PI / 2);
    sculptOrganicGeo(baseGeo, 0.07, 1.8, 3.1 + x, 'stone');
    var base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = 0.25;
    hg.add(base);

    // Tapered organic timber-frame plaster body (gently wider at eaves)
    var bodyShape = [
      [-2.5, 0.45], [2.5, 0.45], [2.7, 3.35], [0, 4.95], [-2.7, 3.35]
    ];
    var bodyGeo = buildExtrudedContour(bodyShape, 4.4, 0.06, 6, false);
    sculptOrganicGeo(bodyGeo, 0.04, 1.4, 5.2 + z);
    var body = new THREE.Mesh(bodyGeo, wallMat);
    body.castShadow = true; body.receiveShadow = true;
    hg.add(body);

    // Exposed gnarled timber beams along corners & eaves
    [[-2.55, 2.2], [2.55, 2.2], [-2.55, -2.2], [2.55, -2.2]].forEach(function (cp, ci) {
      var postPts = [
        new THREE.Vector3(cp[0], 0.4, cp[1]),
        new THREE.Vector3(cp[0] * 1.04, 1.9, cp[1] * 1.01),
        new THREE.Vector3(cp[0] * 1.06, 3.4, cp[1] * 1.02)
      ];
      hg.add(new THREE.Mesh(buildVariableTube(postPts, function () { return 0.14; }, 6, 6), timberMat));
    });

    // Sagging storybook curved gable roof
    var roofGeo = buildExtrudedContour(
      [[-3.35, 3.05], [-1.75, 4.25], [0, 5.28], [1.75, 4.25], [3.35, 3.05], [2.95, 2.8], [0, 4.78], [-2.95, 2.8]],
      5.15, 0.08, 12, false
    );
    sculptOrganicGeo(roofGeo, 0.055, 1.6, 8.7 + x);
    var roof = new THREE.Mesh(roofGeo, roofMat);
    roof.castShadow = true; roof.receiveShadow = true;
    hg.add(roof);

    // Crooked fieldstone chimney
    var chimPts = [
      new THREE.Vector3(1.55, 3.6, -1.1),
      new THREE.Vector3(1.68, 4.8, -1.05),
      new THREE.Vector3(1.62, 5.85, -1.12)
    ];
    var chimney = new THREE.Mesh(buildVariableTube(chimPts, function (u) { return 0.44 - u * 0.08; }, 8, 7), stoneMat);
    hg.add(chimney);

    // Arched storybook front plank door
    var doorGeo = buildExtrudedContour(
      [[-0.58, 0.45], [-0.55, 1.65], [-0.32, 2.15], [0, 2.28], [0.32, 2.15], [0.55, 1.65], [0.58, 0.45]],
      0.16, 0.03, 10, false
    );
    var door = new THREE.Mesh(doorGeo, timberMat);
    door.position.z = 2.29;
    hg.add(door);

    // Glowing round/arched leaded windows
    [-1.45, 1.45].forEach(function (wx) {
      var winFrame = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 14), timberMat);
      winFrame.position.set(wx, 2.05, 2.31);
      var winGlass = new THREE.Mesh(new THREE.CircleGeometry(0.38, 14), glowWinMat);
      winGlass.position.set(wx, 2.05, 2.29);
      hg.add(winFrame, winGlass);
    });

    // Side glowing windows
    [-2.74, 2.74].forEach(function (sx) {
      var sg = new THREE.Mesh(new THREE.CircleGeometry(0.44, 12), glowWinMat);
      sg.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      sg.position.set(sx, 2.0, 0);
      hg.add(sg);
    });

    return hg;
  }

  function buildTimberBuyerNpc() {
    var PA = global.PainterlyArt;
    var bark = PA ? PA.makeBarkTexture('#6b472b') : {};
    var cloth = PA ? PA.makeCreatureTexture('#2f7a3e', 'organic') : {};
    var skin = PA ? PA.makeCreatureTexture('#f1c27d', 'organic') : {};

    var npc = new THREE.Group();
    npc.position.set(6, 0, -4);

    var tunicMat = makePainterlyMat({ color: 0x8f5b2c, roughness: 0.88 });
    var cloakMat = makePainterlyMat({ color: 0xffffff, map: cloth.map || null, roughness: 0.86 });
    var skinMat = makePainterlyMat({ color: 0xffffff, map: skin.map || null, roughness: 0.8 });
    var woodMat = makePainterlyMat({ color: 0xffffff, map: bark.map || null, roughness: 0.92 });

    // Layered woodland forester robe & tunic
    var robeGeo = buildOrganicLathe([[0.58, 0.02], [0.5, 0.55], [0.44, 1.15], [0.48, 1.48], [0.22, 1.65]], 12, 0.025, 4.1);
    var robe = new THREE.Mesh(robeGeo, tunicMat);
    addSoftContour(robe, 1.04);
    npc.add(robe);

    // Draped forest cloak over shoulders
    var cloakGeo = buildOrganicLathe([[0.64, 0.45], [0.54, 1.15], [0.46, 1.56], [0.25, 1.68]], 12, 0.03, 7.7);
    cloakGeo.scale(1.05, 1, 0.92);
    var cloak = new THREE.Mesh(cloakGeo, cloakMat);
    cloak.position.z = -0.08;
    npc.add(cloak);

    // Sculpted head + beard
    var headGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.36, 12, 10), 0.03, 4.2, 2.5);
    var head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.98;
    npc.add(head);

    var beardGeo = buildOrganicLathe([[0.04, -0.28], [0.22, -0.14], [0.28, 0.06], [0.16, 0.14]], 10, 0.03, 8.2);
    var beard = new THREE.Mesh(beardGeo, makePainterlyMat({ color: 0x6b4b32, roughness: 0.92 }));
    beard.position.set(0, 1.82, 0.16);
    npc.add(beard);

    // Floppy wide-brimmed forester hat
    var hatGeo = buildOrganicLathe([[0.68, 0], [0.64, 0.05], [0.38, 0.12], [0.32, 0.36], [0.15, 0.62], [0.02, 0.72]], 14, 0.045, 5.9);
    var hat = new THREE.Mesh(hatGeo, cloakMat);
    hat.position.y = 2.22;
    hat.rotation.z = 0.08;
    addSoftContour(hat, 1.045);
    npc.add(hat);

    // Bundle of cut timber logs strapped on back
    for (var l = 0; l < 3; l++) {
      var logPts = [new THREE.Vector3(-0.22 + l * 0.22, 0.95, -0.45), new THREE.Vector3(-0.2 + l * 0.2, 1.58, -0.48)];
      npc.add(new THREE.Mesh(buildVariableTube(logPts, function () { return 0.1; }, 6, 7), woodMat));
    }

    // Warm hand lantern
    var glowMat = makePainterlyMat({ color: 0xffe484, emissive: 0xffa726, emissiveIntensity: 1.2, roughness: 0.3 });
    var lan = new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(0.14, 1), 0.02, 4, 1), glowMat);
    lan.position.set(0.54, 1.15, 0.32);
    npc.add(lan);

    return npc;
  }

  function buildOrganicPortal(realm) {
    var PA = global.PainterlyArt;
    var vTex = PA ? PA.makePortalVortexTexture(realm.accent) : null;
    var stoneTex = PA ? PA.makeCreatureTexture('#556070', 'stone') : {};

    var portal = new THREE.Group();
    var stoneMat = makePainterlyMat({
      color: 0xffffff,
      map: stoneTex.map || null,
      bumpMap: stoneTex.bumpMap || null,
      bumpScale: 0.08,
      roughness: 0.92,
      vertexColors: true
    });

    // Organic weathered horseshoe arch made of sculpted stone segments
    var archPts = [];
    for (var i = 0; i <= 10; i++) {
      var ang = -0.2 + (i / 10) * (Math.PI + 0.4);
      archPts.push(new THREE.Vector3(Math.cos(ang) * 2.35, 2.25 + Math.sin(ang) * 2.35, (Math.sin(i * 1.7) * 0.12)));
    }
    var archGeo = buildVariableTube(archPts, function (u) {
      return 0.36 + Math.sin(u * Math.PI * 5) * 0.05 + (1 - Math.abs(u - 0.5) * 2) * 0.12;
    }, 24, 9);
    sculptOrganicGeo(archGeo, 0.09, 2.2, 11.3, 'stone');
    var arch = new THREE.Mesh(archGeo, stoneMat);
    addSoftContour(arch, 1.03);
    portal.add(arch);

    // Mossy stone plinth bases
    [-2.25, 2.25].forEach(function (px, idx) {
      var plinth = new THREE.Mesh(sculptOrganicGeo(new THREE.DodecahedronGeometry(0.85, 1), 0.14, 2.4, 3.1 + idx, 'stone'), stoneMat);
      plinth.scale.set(1.15, 0.65, 1.15);
      plinth.position.set(px, 0.32, 0);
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
    var bTex = PA ? PA.makeBarkTexture('#5b3a22') : {};
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    var woodMat = makePainterlyMat({ color: 0xffffff, map: bTex.map || null, roughness: 0.92 });
    var postPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 1.3, 0.03),
      new THREE.Vector3(0.02, 2.55, -0.02),
      new THREE.Vector3(0.45, 2.75, 0)
    ];
    g.add(new THREE.Mesh(buildVariableTube(postPts, function (u) { return 0.13 - u * 0.05; }, 10, 6), woodMat));

    var orbMat = makePainterlyMat({ color: 0xffe9a3, emissive: 0xff9f1c, emissiveIntensity: 1.25, roughness: 0.3 });
    var bulb = new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.18, 10, 8), 0.02, 4, 2.1), orbMat);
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
    var sTex = PA ? PA.makeCreatureTexture(hexColor || '#6e737b', 'stone') : {};
    var mat = makePainterlyMat({ color: 0xffffff, map: sTex.map || null, bumpMap: sTex.bumpMap || null, bumpScale: 0.06, roughness: 0.94, vertexColors: true });
    var geo = sculptOrganicGeo(new THREE.IcosahedronGeometry(0.85, 2), 0.22, 2.4, seed || 4.1, 'stone');
    geo.scale(1.25, 0.72, 1.08);
    var m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(scale || 1);
    return m;
  }

  /* ==================== ORGANIC MONSTER SCULPTOR (14 ARCHETYPES) ==================== */
  function buildOrganicMonsterMesh(def) {
    var PA = global.PainterlyArt;
    var arch = def.archetype;
    var pat = (arch === 'wolf' || arch === 'boar' || arch === 'minotaur') ? 'fur'
      : (arch === 'drake' || arch === 'chimera') ? 'scales'
      : (arch === 'golem') ? 'stone'
      : (arch === 'slime') ? 'slime' : 'organic';

    var cTex = PA ? PA.makeCreatureTexture(def.color, pat) : {};
    var bodyMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.map || null,
      bumpMap: cTex.bumpMap || null,
      bumpScale: 0.05,
      roughness: arch === 'slime' ? 0.25 : 0.85,
      transparent: arch === 'slime' || arch === 'wraith',
      opacity: arch === 'slime' ? 0.84 : (arch === 'wraith' ? 0.9 : 1),
      emissive: (arch === 'wraith' || arch === 'elemental') ? new THREE.Color(def.color) : 0x000000,
      emissiveIntensity: (arch === 'wraith' || arch === 'elemental') ? 0.35 : 0,
      vertexColors: arch !== 'slime'
    });

    var g = new THREE.Group();
    var anim = { kind: arch, legs: [], wings: [], floatParts: [], bodyPart: null, tailPart: null };

    function attach(mesh, x, y, z, noOutline) {
      mesh.position.set(x || 0, y || 0, z || 0);
      if (!noOutline && arch !== 'slime' && arch !== 'wraith' && arch !== 'elemental') addSoftContour(mesh, 1.055);
      g.add(mesh);
      return mesh;
    }

    function addJointedLimb(hx, hy, hz, pts, radFn, phase, mat, noOutline) {
      var piv = new THREE.Group();
      piv.position.set(hx, hy, hz);
      var m = new THREE.Mesh(buildVariableTube(pts, radFn, 9, 6), mat || bodyMat);
      if (!noOutline) addSoftContour(m, 1.055);
      piv.add(m);
      g.add(piv);
      anim.legs.push({ mesh: piv, phase: phase });
      return piv;
    }

    var boneMat = makePainterlyMat({ color: 0xf2ead3, roughness: 0.72 });
    var darkMat = makePainterlyMat({ color: 0x2c242b, roughness: 0.85 });
    var steelMat = makePainterlyMat({ color: 0x94a3b8, roughness: 0.4, metalness: 0.65 });
    var woodMat = makePainterlyMat({ color: 0x6b4423, roughness: 0.9 });

    if (arch === 'slime') {
      // Melted organic dome with ruffled base & floating translucent core
      var domeGeo = buildOrganicLathe(
        [[0.94, 0.02], [0.96, 0.14], [0.82, 0.45], [0.66, 0.86], [0.36, 1.14], [0, 1.22]],
        18, 0.08, 3.2
      );
      var dome = attach(new THREE.Mesh(domeGeo, bodyMat), 0, 0, 0, true);
      anim.bodyPart = dome;

      var coreCol = new THREE.Color(def.color).multiplyScalar(0.55);
      var coreMat = makePainterlyMat({ color: coreCol, emissive: coreCol, emissiveIntensity: 0.6, roughness: 0.3 });
      var core = attach(new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(0.32, 1), 0.06, 3, 2), coreMat), 0, 0.56, 0, true);
      anim.floatParts.push(core);
    } else if (arch === 'spider') {
      // Mottled bulbous abdomen + cephalothorax + fangs + 8 joint-pivoted curved legs
      var abdGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.56, 14, 12), 0.06, 3.5, 4.1, 'body');
      abdGeo.scale(1.0, 0.85, 1.25);
      attach(new THREE.Mesh(abdGeo, bodyMat), 0, 0.56, -0.35);

      var cephGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.34, 12, 10), 0.03, 4.2, 1.9, 'body');
      cephGeo.scale(1.0, 0.8, 1.1);
      attach(new THREE.Mesh(cephGeo, bodyMat), 0, 0.48, 0.36);

      [-0.12, 0.12].forEach(function (fx) {
        var fPts = [new THREE.Vector3(fx, 0.44, 0.6), new THREE.Vector3(fx * 1.4, 0.36, 0.78), new THREE.Vector3(fx * 0.5, 0.22, 0.82)];
        attach(new THREE.Mesh(buildVariableTube(fPts, function (u) { return 0.055 * (1 - u * 0.7); }, 6, 6), darkMat), 0, 0, 0, true);
      });

      for (var side = -1; side <= 1; side += 2) {
        for (var l = 0; l < 4; l++) {
          var zOff = 0.28 - l * 0.22;
          var legPts = [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.48, 0.36, (1.5 - l) * 0.12),
            new THREE.Vector3(side * 0.79, -0.06, (1.5 - l) * 0.2),
            new THREE.Vector3(side * 0.88, -0.44, (1.5 - l) * 0.24)
          ];
          addJointedLimb(side * 0.26, 0.48, zOff, legPts, function (u) { return 0.072 * (1 - u * 0.55); }, l * 1.3 + (side > 0 ? 0 : Math.PI));
        }
      }
    } else if (arch === 'wolf' || arch === 'boar') {
      var torsoCurve = [
        new THREE.Vector3(0, 0.72, -0.58),
        new THREE.Vector3(0, 0.78, -0.1),
        new THREE.Vector3(0, 0.84, 0.42)
      ];
      var torsoGeo = buildVariableTube(torsoCurve, function (u) {
        return arch === 'boar' ? (0.34 + Math.sin(u * Math.PI) * 0.18) : (0.28 + Math.sin(u * Math.PI) * 0.15);
      }, 14, 12);
      sculptOrganicGeo(torsoGeo, 0.035, 3.2, 6.2, 'body');
      anim.bodyPart = attach(new THREE.Mesh(torsoGeo, bodyMat), 0, 0, 0);

      var headGeo = sculptOrganicGeo(new THREE.SphereGeometry(arch === 'boar' ? 0.34 : 0.3, 12, 10), 0.04, 4, 2.7, 'body');
      headGeo.scale(0.92, 0.88, 1.28);
      attach(new THREE.Mesh(headGeo, bodyMat), 0, 0.96, 0.76);

      if (arch === 'wolf') {
        [-0.17, 0.17].forEach(function (ex) {
          var earPts = [new THREE.Vector3(ex, 1.15, 0.68), new THREE.Vector3(ex * 1.25, 1.44, 0.62)];
          attach(new THREE.Mesh(buildVariableTube(earPts, function (u) { return 0.09 * (1 - u * 0.8); }, 6, 6), bodyMat), 0, 0, 0, true);
        });
        var wTail = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.14, -0.42), new THREE.Vector3(0, 0.02, -0.72)];
        var tailPiv = new THREE.Group();
        tailPiv.position.set(0, 0.76, -0.6);
        tailPiv.add(new THREE.Mesh(buildVariableTube(wTail, function (u) { return 0.08 + Math.sin(u * Math.PI) * 0.07; }, 10, 7), bodyMat));
        g.add(tailPiv);
        anim.tailPart = tailPiv;
      } else {
        [-0.16, 0.16].forEach(function (tx) {
          var tuskPts = [new THREE.Vector3(tx, 0.84, 0.98), new THREE.Vector3(tx * 1.65, 0.96, 1.16), new THREE.Vector3(tx * 1.35, 1.16, 1.06)];
          attach(new THREE.Mesh(buildVariableTube(tuskPts, function (u) { return 0.055 * (1 - u * 0.8); }, 8, 6), boneMat), 0, 0, 0, true);
        });
      }

      [-0.24, 0.24].forEach(function (lx, si) {
        [-0.4, 0.42].forEach(function (lz, fi) {
          var lp = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(lx * 0.12, -0.31, -0.08), new THREE.Vector3(0, -0.61, 0.04)];
          addJointedLimb(lx, 0.65, lz, lp, function (u) { return 0.11 * (1 - u * 0.35); }, (si + fi) * 1.5);
        });
      });
    } else if (arch === 'drake' || arch === 'harpy') {
      var bodyLathe = buildOrganicLathe(
        [[0.04, -0.4], [0.36, -0.1], [0.48, 0.35], [0.38, 0.78], [0.18, 1.0]],
        14, 0.04, 3.3, 'body'
      );
      bodyLathe.rotateX(0.32);
      anim.bodyPart = attach(new THREE.Mesh(bodyLathe, bodyMat), 0, 1.05, 0);

      var neckPts = [new THREE.Vector3(0, 1.48, 0.25), new THREE.Vector3(0, 1.78, 0.48), new THREE.Vector3(0, 1.94, 0.72)];
      attach(new THREE.Mesh(buildVariableTube(neckPts, function (u) { return 0.22 - u * 0.06; }, 8, 8), bodyMat), 0, 0, 0);
      var dHead = sculptOrganicGeo(new THREE.SphereGeometry(0.28, 12, 10), 0.04, 4, 5.1, 'body');
      dHead.scale(0.9, 0.85, 1.38);
      attach(new THREE.Mesh(dHead, bodyMat), 0, 1.96, 0.88);

      if (arch === 'harpy') {
        // Curved raptor beak & feathered head crest
        var beakPts = [new THREE.Vector3(0, 1.96, 1.22), new THREE.Vector3(0, 1.92, 1.45), new THREE.Vector3(0, 1.76, 1.48)];
        attach(new THREE.Mesh(buildVariableTube(beakPts, function (u) { return 0.09 * (1 - u * 0.8); }, 6, 6), makePainterlyMat({ color: 0xf59e0b, roughness: 0.5 })), 0, 0, 0, true);
        var crestPts = [new THREE.Vector3(0, 2.16, 0.84), new THREE.Vector3(0, 2.38, 0.55), new THREE.Vector3(0, 2.28, 0.28)];
        attach(new THREE.Mesh(buildVariableTube(crestPts, function (u) { return 0.08 * (1 - u * 0.7); }, 6, 6), bodyMat), 0, 0, 0, true);
      } else {
        // Curved drake horns
        [-1, 1].forEach(function (hs) {
          var dhPts = [new THREE.Vector3(hs * 0.16, 2.12, 0.78), new THREE.Vector3(hs * 0.34, 2.36, 0.48)];
          attach(new THREE.Mesh(buildVariableTube(dhPts, function (u) { return 0.07 * (1 - u * 0.75); }, 6, 6), boneMat), 0, 0, 0, true);
        });
      }

      var wingCol = new THREE.Color(def.color).multiplyScalar(0.8);
      var wingMat = makePainterlyMat({ color: wingCol, roughness: 0.75, side: THREE.DoubleSide });
      [-1, 1].forEach(function (side) {
        var wingGroup = new THREE.Group();
        wingGroup.position.set(side * 0.28, 1.48, 0.05);
        var wPts = [
          [0, 0], [side * 0.65, 0.55], [side * 1.45, 0.45],
          [side * 1.15, -0.05], [side * 0.85, -0.32], [side * 0.42, -0.18], [0, -0.35]
        ];
        var wGeo = buildExtrudedContour(wPts, 0.03, 0.01, 10, true);
        var wMesh = new THREE.Mesh(wGeo, wingMat);
        addSoftContour(wMesh, 1.04);
        wingGroup.add(wMesh);
        g.add(wingGroup);
        anim.wings.push({ mesh: wingGroup, side: side });
      });

      var dtPts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.14, -0.14, -0.53), new THREE.Vector3(-0.08, 0.04, -1.07)];
      var dTailPiv = new THREE.Group();
      dTailPiv.position.set(0, 0.88, -0.35);
      dTailPiv.add(new THREE.Mesh(buildVariableTube(dtPts, function (u) { return 0.16 * (1 - u * 0.82); }, 10, 7), bodyMat));
      g.add(dTailPiv);
      anim.tailPart = dTailPiv;
    } else if (arch === 'wraith' || arch === 'elemental') {
      if (arch === 'wraith') {
        var shroudGeo = buildOrganicLathe(
          [[0.78, 0.18], [0.64, 0.65], [0.46, 1.35], [0.38, 1.92], [0.16, 2.2]],
          16, 0.12, 8.8, 'body'
        );
        anim.bodyPart = attach(new THREE.Mesh(shroudGeo, bodyMat), 0, 0, 0, true);
        var cowlGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.42, 12, 10), 0.06, 3.6, 2.2, 'body');
        cowlGeo.scale(1, 1.15, 1.18);
        attach(new THREE.Mesh(cowlGeo, bodyMat), 0, 2.15, 0.08, true);
        [-1, 1].forEach(function (side) {
          var armPts = [new THREE.Vector3(side * 0.35, 1.65, 0.1), new THREE.Vector3(side * 0.72, 1.42, 0.42), new THREE.Vector3(side * 0.62, 1.24, 0.68)];
          attach(new THREE.Mesh(buildVariableTube(armPts, function (u) { return 0.12 * (1 - u * 0.7); }, 8, 6), bodyMat), 0, 0, 0, true);
        });
      } else {
        var coreGeo = sculptOrganicGeo(new THREE.IcosahedronGeometry(0.62, 2), 0.16, 2.8, 7.1, 'body');
        anim.bodyPart = attach(new THREE.Mesh(coreGeo, bodyMat), 0, 1.65, 0, true);
        for (var r = 0; r < 2; r++) {
          var ribPts = [];
          for (var k = 0; k <= 8; k++) {
            var ka = (k / 8) * Math.PI * 2 + r * 1.5;
            ribPts.push(new THREE.Vector3(Math.cos(ka) * 0.78, 0.65 + (k / 8) * 1.75, Math.sin(ka) * 0.78));
          }
          var rib = attach(new THREE.Mesh(buildVariableTube(ribPts, function (u) { return Math.sin(u * Math.PI) * 0.14; }, 16, 6, false), bodyMat), 0, 0, 0, true);
          anim.floatParts.push(rib);
        }
      }
    } else if (arch === 'chimera') {
      var cTorsoPts = [new THREE.Vector3(0, 0.96, -0.78), new THREE.Vector3(0, 1.05, 0), new THREE.Vector3(0, 1.16, 0.72)];
      anim.bodyPart = attach(new THREE.Mesh(buildVariableTube(cTorsoPts, function (u) { return 0.44 + Math.sin(u * Math.PI) * 0.22; }, 14, 12), bodyMat), 0, 0, 0);

      var maneMat = makePainterlyMat({ color: 0xd97706, roughness: 0.9 });
      var mane = attach(new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(0.56, 2), 0.12, 3.8, 1.5), maneMat), -0.42, 1.52, 0.96);
      mane.scale.set(1.05, 1.05, 0.85);
      var lHead = attach(new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.36, 12, 10), 0.04, 4, 2), bodyMat), -0.42, 1.52, 1.16);
      lHead.scale.set(0.95, 0.9, 1.2);

      var goatMat = makePainterlyMat({ color: 0xfde68a, roughness: 0.82 });
      var gHead = attach(new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.34, 12, 10), 0.04, 4, 6), goatMat), 0.42, 1.55, 1.1);
      gHead.scale.set(0.85, 0.9, 1.25);
      [-1, 1].forEach(function (hs) {
        var ghPts = [new THREE.Vector3(0.42 + hs * 0.14, 1.78, 1.02), new THREE.Vector3(0.42 + hs * 0.34, 2.15, 0.82), new THREE.Vector3(0.42 + hs * 0.44, 2.24, 0.56)];
        attach(new THREE.Mesh(buildVariableTube(ghPts, function (u) { return 0.075 * (1 - u * 0.72); }, 8, 6), darkMat), 0, 0, 0, true);
      });

      var sTailPts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.48, 0.25, -0.53),
        new THREE.Vector3(0.25, 0.85, -0.63),
        new THREE.Vector3(0.35, 1.12, -0.23)
      ];
      var serpentMat = makePainterlyMat({ color: 0x22c55e, roughness: 0.68 });
      var cTailPiv = new THREE.Group();
      cTailPiv.position.set(0, 1.0, -0.82);
      cTailPiv.add(new THREE.Mesh(buildVariableTube(sTailPts, function (u) { return 0.14 - u * 0.04; }, 14, 8), serpentMat));
      var viperHead = new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.2, 10, 8), 0.03, 4, 9), serpentMat);
      viperHead.position.set(0.35, 1.12, -0.14);
      viperHead.scale.set(0.85, 0.7, 1.35);
      cTailPiv.add(viperHead);
      g.add(cTailPiv);
      anim.tailPart = cTailPiv;

      var cWingMat = makePainterlyMat({ color: 0x7c1d6f, roughness: 0.7, side: THREE.DoubleSide });
      [-1, 1].forEach(function (side) {
        var wg = new THREE.Group();
        wg.position.set(side * 0.42, 1.42, 0.1);
        var wPts = [[0, 0], [side * 0.85, 0.75], [side * 1.75, 0.55], [side * 1.4, -0.1], [side * 0.9, -0.4], [0, -0.35]];
        var wm = new THREE.Mesh(buildExtrudedContour(wPts, 0.04, 0.01, 10, true), cWingMat);
        addSoftContour(wm, 1.04);
        wg.add(wm);
        g.add(wg);
        anim.wings.push({ mesh: wg, side: side });
      });

      [-0.36, 0.36].forEach(function (lx, si) {
        [-0.58, 0.55].forEach(function (lz, fi) {
          var lp = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(lx * 0.1, -0.43, -0.08), new THREE.Vector3(0, -0.8, 0.06)];
          addJointedLimb(lx, 0.85, lz, lp, function (u) { return 0.16 * (1 - u * 0.3); }, (si + fi) * 1.4);
        });
      });
    } else {
      var isHeavy = (arch === 'golem' || arch === 'minotaur' || arch === 'orc');
      var torsoGeo;
      if (arch === 'golem') {
        torsoGeo = sculptOrganicGeo(new THREE.IcosahedronGeometry(0.68, 2), 0.16, 2.3, 4.4, 'stone');
        torsoGeo.scale(1.08, 1.18, 0.85);
      } else if (arch === 'skeleton') {
        torsoGeo = buildOrganicLathe([[0.22, 0], [0.16, 0.25], [0.34, 0.55], [0.36, 0.88], [0.16, 1.05]], 12, 0.04, 5.2, 'body');
        torsoGeo.scale(1.1, 1, 0.72);
      } else {
        torsoGeo = buildOrganicLathe([[0.32, 0], [0.36, 0.35], [0.52, 0.75], [0.46, 1.06], [0.22, 1.18]], 14, 0.04, 3.1, 'body');
        torsoGeo.scale(isHeavy ? 1.18 : 0.96, 1, 0.78);
      }
      anim.bodyPart = attach(new THREE.Mesh(torsoGeo, bodyMat), 0, 0.72, 0);

      var hScale = arch === 'goblin' ? 1.15 : 1.0;
      var headGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.36 * hScale, 12, 10), arch === 'golem' ? 0.08 : 0.04, 4.2, 6.4, 'body');
      if (arch === 'minotaur') headGeo.scale(1.05, 0.95, 1.28);
      attach(new THREE.Mesh(headGeo, bodyMat), 0, 2.02, arch === 'minotaur' ? 0.14 : 0.04);

      if (arch === 'goblin') {
        [-1, 1].forEach(function (side) {
          var ePts = [new THREE.Vector3(side * 0.32, 2.08, 0), new THREE.Vector3(side * 0.75, 2.2, -0.08), new THREE.Vector3(side * 0.95, 2.04, -0.14)];
          attach(new THREE.Mesh(buildVariableTube(ePts, function (u) { return 0.11 * (1 - u * 0.8); }, 6, 6), bodyMat), 0, 0, 0);
        });
        // Gnarled wooden club
        var clubPts = [new THREE.Vector3(0.54, 0.78, 0.28), new THREE.Vector3(0.56, 1.08, 0.72)];
        attach(new THREE.Mesh(buildVariableTube(clubPts, function (u) { return 0.05 + u * 0.08; }, 7, 6), woodMat), 0, 0, 0, true);
      } else if (arch === 'orc') {
        // Protruding tusks & heavy curved cleaver with haft
        [-0.14, 0.14].forEach(function (tx) {
          var ot = [new THREE.Vector3(tx, 1.88, 0.34), new THREE.Vector3(tx * 1.15, 2.04, 0.44)];
          attach(new THREE.Mesh(buildVariableTube(ot, function (u) { return 0.045 * (1 - u * 0.8); }, 5, 5), boneMat), 0, 0, 0, true);
        });
        var orcHaft = [new THREE.Vector3(0.72, 0.72, 0.18), new THREE.Vector3(0.72, 0.92, 0.68)];
        attach(new THREE.Mesh(buildVariableTube(orcHaft, function () { return 0.045; }, 6, 6), woodMat), 0, 0, 0, true);
        var axeBlade = new THREE.Mesh(buildExtrudedContour([[0, 0], [0.28, 0.16], [0.34, -0.18], [0, -0.08]], 0.04, 0.01, 6, false), steelMat);
        axeBlade.rotation.y = Math.PI / 2;
        attach(axeBlade, 0.72, 0.92, 0.68);
      } else if (arch === 'skeleton') {
        // Curved sabre
        var sabrePts = [new THREE.Vector3(0.54, 0.8, 0.26), new THREE.Vector3(0.5, 1.08, 0.75), new THREE.Vector3(0.45, 1.32, 0.98)];
        attach(new THREE.Mesh(buildVariableTube(sabrePts, function (u) { return 0.04 * (1 - u * 0.55); }, 8, 5), steelMat), 0, 0, 0, true);
      } else if (arch === 'minotaur') {
        [-1, 1].forEach(function (side) {
          var hPts = [new THREE.Vector3(side * 0.28, 2.22, 0.1), new THREE.Vector3(side * 0.68, 2.48, 0.22), new THREE.Vector3(side * 0.76, 2.86, 0.42)];
          attach(new THREE.Mesh(buildVariableTube(hPts, function (u) { return 0.11 * (1 - u * 0.78); }, 10, 7), boneMat), 0, 0, 0);
        });
        var mHaft = [new THREE.Vector3(0.72, 0.72, 0.18), new THREE.Vector3(0.76, 1.02, 0.78)];
        attach(new THREE.Mesh(buildVariableTube(mHaft, function () { return 0.055; }, 6, 6), woodMat), 0, 0, 0, true);
        var mAxe = new THREE.Mesh(buildExtrudedContour([[0, 0.28], [0.38, 0.42], [0.46, 0], [0.38, -0.42], [0, -0.28]], 0.05, 0.01, 8, false), steelMat);
        mAxe.rotation.y = Math.PI / 2;
        attach(mAxe, 0.76, 1.02, 0.78);
      } else if (arch === 'golem') {
        var runeCore = new THREE.Mesh(
          sculptOrganicGeo(new THREE.OctahedronGeometry(0.22, 0), 0.03, 5, 1),
          makePainterlyMat({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.2, roughness: 0.3 })
        );
        attach(runeCore, 0, 1.32, 0.56, true);
      }

      [-1, 1].forEach(function (side) {
        var armPts = [
          new THREE.Vector3(side * (isHeavy ? 0.62 : 0.46), 1.62, 0),
          new THREE.Vector3(side * (isHeavy ? 0.78 : 0.58), 1.18, 0.14),
          new THREE.Vector3(side * (isHeavy ? 0.72 : 0.52), 0.78, 0.26)
        ];
        attach(new THREE.Mesh(buildVariableTube(armPts, function (u) { return (isHeavy ? 0.18 : 0.12) * (1 - u * 0.15); }, 8, 7), bodyMat), 0, 0, 0);

        var legPts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 0.04, -0.38, 0.06), new THREE.Vector3(0, -0.74, 0)];
        addJointedLimb(side * 0.24, 0.78, 0, legPts, function (u) { return (isHeavy ? 0.19 : 0.13) * (1 - u * 0.25); }, side > 0 ? 0 : Math.PI);
      });
    }

    // Glowing expressive eyes positioned per archetype
    var eyeColor = def.temperament === 'hostile' ? 0xff2a2a : def.temperament === 'passive' ? 0x4ade80 : 0xffbe0b;
    var eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    var eyeY = arch === 'slime' ? 0.68 : arch === 'spider' ? 0.54 : (arch === 'wolf' || arch === 'boar' ? 1.04 : arch === 'drake' || arch === 'harpy' ? 2.02 : arch === 'chimera' ? 1.6 : arch === 'wraith' ? 2.18 : arch === 'elemental' ? 1.72 : 2.06);
    var eyeZ = arch === 'slime' ? 0.72 : arch === 'spider' ? 0.70 : (arch === 'wolf' || arch === 'boar' ? 1.12 : arch === 'drake' || arch === 'harpy' ? 1.24 : arch === 'chimera' ? 1.50 : arch === 'wraith' ? 0.50 : arch === 'elemental' ? 0.62 : (arch === 'minotaur' ? 0.58 : arch === 'goblin' ? 0.46 : 0.43));
    if (arch === 'chimera') {
      // Eyes for Lion head and Goat head
      [[-0.54, 1.6, 1.5], [-0.3, 1.6, 1.5], [0.32, 1.62, 1.44], [0.52, 1.62, 1.44]].forEach(function (ep) {
        var em = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), eyeMat);
        em.position.set(ep[0], ep[1], ep[2]);
        g.add(em);
      });
    } else {
      [-0.13, 0.13].forEach(function (ex) {
        var e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), eyeMat);
        e.position.set(ex, eyeY, eyeZ);
        g.add(e);
      });
    }

    // Boss crown & aura ring
    if (def.boss) {
      var aura = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.18, 24),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.05;
      g.add(aura);
    }

    // Soft feathered ground contact shadow
    var shadowC = document.createElement('canvas');
    shadowC.width = 64; shadowC.height = 64;
    var sctx = shadowC.getContext('2d');
    var sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    sg.addColorStop(0, 'rgba(12,10,18,0.48)');
    sg.addColorStop(0.7, 'rgba(12,10,18,0.18)');
    sg.addColorStop(1, 'rgba(12,10,18,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    var sTex = new THREE.CanvasTexture(shadowC);
    var sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    g.add(sh);

    g.scale.setScalar(def.scale);
    g.userData.anim = anim;
    return g;
  }

  function buildRemotePlayerAvatar() {
    var PA = global.PainterlyArt;
    var cloakTex = PA ? PA.makeCreatureTexture('#38bdf8', 'organic') : {};
    var av = new THREE.Group();
    var cloakMat = makePainterlyMat({ color: 0xffffff, map: cloakTex.map || null, roughness: 0.8 });
    var cloak = new THREE.Mesh(buildOrganicLathe([[0.48, 0.04], [0.42, 0.65], [0.36, 1.25], [0.22, 1.48]], 12, 0.03, 1.9), cloakMat);
    addSoftContour(cloak, 1.05);
    var hood = new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.32, 10, 8), 0.03, 4, 3.1), cloakMat);
    hood.position.y = 1.66;
    addSoftContour(hood, 1.05);
    av.add(cloak, hood);
    return av;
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
    buildTimberBuyerNpc: buildTimberBuyerNpc,
    buildOrganicPortal: buildOrganicPortal,
    buildGatherNode: buildGatherNode,
    buildLanternPost: buildLanternPost,
    buildOrganicBoulder: buildOrganicBoulder,
    buildOrganicMonsterMesh: buildOrganicMonsterMesh,
    buildRemotePlayerAvatar: buildRemotePlayerAvatar
  };
})(window);
