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

    var hiltMat = makePainterlyMat({ color: 0x4e321e, roughness: 0.85, metalness: 0.05 });
    var hiltGeo = buildOrganicLathe([[0.032, -0.02], [0.025, 0.04], [0.03, 0.12], [0.026, 0.2], [0.035, 0.24]], 10, 0.002, 4);
    var hilt = new THREE.Mesh(hiltGeo, hiltMat);
    swGroup.add(hilt);

    // Pommel orb & forged bronze guard
    var pommelMat = makePainterlyMat({ color: 0xc99f44, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.3 });
    var pommelGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.045, 10, 8), 0.004, 5, 9);
    var pommel = new THREE.Mesh(pommelGeo, pommelMat);
    pommel.position.y = -0.02;
    swGroup.add(pommel);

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

    // Sculpted Damascus steel broadsword blade with full PBR maps
    var bladeProfile = [
      [0, 0.66], [-0.034, 0.48], [-0.046, 0.28], [-0.038, 0.02],
      [0, 0], [0.038, 0.02], [0.046, 0.28], [0.034, 0.48]
    ];
    var bladeGeo = buildExtrudedContour(bladeProfile, 0.014, 0.009, 12, true);
    var swordBladeMat = makePainterlyMat({
      color: 0xd9e4f2,
      map: gTex.bladeMap || null,
      normalMap: gTex.bladeNormal || null,
      roughnessMap: gTex.bladeRough || null,
      roughness: 0.92,
      metalness: 0.86,
      envMapIntensity: 1.4,
      emissive: 0x000000,
      emissiveIntensity: 0
    });
    var swordMesh = new THREE.Mesh(bladeGeo, swordBladeMat);
    swordMesh.position.y = 0.24;
    addSoftContour(swordMesh);
    swGroup.add(swordMesh);

    var inlay = new THREE.Mesh(
      buildExtrudedContour([[0, 0.22], [-0.012, 0.1], [0, 0.01], [0.012, 0.1]], 0.022, 0.003, 6, true),
      pommelMat
    );
    inlay.position.y = 0.26;
    swGroup.add(inlay);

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
    var sPos = shGeo.attributes.position;
    for (var si = 0; si < sPos.count; si++) {
      var sx = sPos.getX(si), sy = sPos.getY(si), sz = sPos.getZ(si);
      sPos.setZ(si, sz - (sx * sx * 0.48 + sy * sy * 0.16));
    }
    shGeo.computeVertexNormals();

    var shieldMat = makePainterlyMat({
      color: 0xffffff,
      map: gTex.shieldMap || null,
      normalMap: gTex.shieldNormal || null,
      roughnessMap: gTex.shieldRough || null,
      roughness: 0.95,
      metalness: 0.12
    });
    var shBody = new THREE.Mesh(shGeo, shieldMat);
    addSoftContour(shBody);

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
    var shRim = new THREE.Mesh(rimGeo, makePainterlyMat({ color: 0x424a59, roughness: 0.38, metalness: 0.82, envMapIntensity: 1.25 }));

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
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: sTex.roughnessMap || null,
      roughness: sTex.roughnessMap ? 1.0 : 0.94
    });
    var wallMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.wallMap || null,
      normalMap: cTex.wallNormal || null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: cTex.wallRough || null,
      roughness: cTex.wallRough ? 1.0 : 0.9
    });
    var roofMat = makePainterlyMat({
      color: 0xffffff,
      map: cTex.roofMap || null,
      normalMap: cTex.roofNormal || null,
      normalScale: new THREE.Vector2(1.05, 1.05),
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
    var glowWinMat = makePainterlyMat({ color: 0xffe094, emissive: 0xffa73b, emissiveIntensity: 0.95, roughness: 0.3 });

    // Mossy irregular stone foundation skirt
    var baseGeo = buildExtrudedContour(
      [[-2.75, -2.35], [2.75, -2.35], [2.82, 2.35], [-2.82, 2.35]],
      0.55, 0.08, 6, false
    );
    baseGeo.rotateX(Math.PI / 2);
    sculptOrganicGeo(baseGeo, 0.07, 1.8, 3.1 + x, 'stone');
    var base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = 0.25;
    base.castShadow = true; base.receiveShadow = true;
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

    var tunicMat = makePainterlyMat({ color: 0x6f4524, roughness: 0.88, vertexColors: true });
    var cloakMat = makePainterlyMat({
      color: 0xffffff,
      map: cloth.map || null,
      normalMap: cloth.normalMap || null,
      roughnessMap: cloth.roughnessMap || null,
      roughness: cloth.roughnessMap ? 1.0 : 0.86,
      vertexColors: true
    });
    var skinMat = makePainterlyMat({
      color: 0xffffff,
      map: skin.map || null,
      normalMap: skin.normalMap || null,
      roughness: 0.8
    });
    var woodMat = makePainterlyMat({ color: 0xffffff, map: bark.map || null, roughness: 0.92 });

    // Layered woodland forester robe & tunic
    var robeGeo = buildOrganicLathe([[0.58, 0.02], [0.5, 0.55], [0.44, 1.15], [0.48, 1.48], [0.22, 1.65]], 12, 0.025, 4.1);
    var robe = new THREE.Mesh(robeGeo, tunicMat);
    addSoftContour(robe, 1.04);
    npc.add(robe);

    // Draped forest cloak over shoulders (cleanly outside chest tunic)
    var cloakGeo = buildOrganicLathe([[0.66, 0.45], [0.58, 1.15], [0.51, 1.56], [0.28, 1.68]], 12, 0.03, 7.7);
    cloakGeo.scale(1.12, 1, 1.04);
    var cloak = new THREE.Mesh(cloakGeo, cloakMat);
    cloak.position.z = -0.04;
    cloak.castShadow = true; cloak.receiveShadow = true;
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

  /* ==================== WITCHER / ELDER SCROLLS LANDMARKS & ROADS ==================== */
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
      normalMap: cTex.normalMap || null,
      normalScale: new THREE.Vector2(1.08, 1.08),
      roughnessMap: cTex.roughnessMap || null,
      roughness: arch === 'slime' ? 0.22 : (cTex.roughnessMap ? 1.0 : 0.88),
      metalness: arch === 'golem' ? 0.08 : 0.03,
      envMapIntensity: 0.9,
      transparent: arch === 'slime',
      opacity: arch === 'slime' ? 0.82 : 1,
      emissive: arch === 'elemental' ? new THREE.Color(def.color) : 0x000000,
      emissiveIntensity: arch === 'elemental' ? 0.22 : 0,
      vertexColors: arch !== 'slime'
    });

    var g = new THREE.Group();
    var anim = { kind: arch, legs: [], wings: [], floatParts: [], bodyPart: null, tailPart: null };

    function attach(mesh, x, y, z, noOutline) {
      mesh.position.set(x || 0, y || 0, z || 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (!noOutline && arch !== 'slime' && arch !== 'wraith' && arch !== 'elemental') addSoftContour(mesh, 1.055);
      g.add(mesh);
      return mesh;
    }

    function addJointedLimb(hx, hy, hz, pts, radFn, phase, mat, noOutline) {
      var piv = new THREE.Group();
      piv.position.set(hx, hy, hz);
      var m = new THREE.Mesh(buildVariableTube(pts, radFn, 9, 6), mat || bodyMat);
      m.castShadow = true;
      m.receiveShadow = true;
      if (!noOutline) addSoftContour(m, 1.055);
      piv.add(m);
      g.add(piv);
      anim.legs.push({ mesh: piv, phase: phase });
      return piv;
    }

    var boneMat = makePainterlyMat({ color: 0xd9cdb3, roughness: 0.78 });
    var darkMat = makePainterlyMat({ color: 0x262124, roughness: 0.88 });
    var steelMat = makePainterlyMat({ color: 0x7c8794, roughness: 0.36, metalness: 0.82, envMapIntensity: 1.3 });
    var woodMat = makePainterlyMat({ color: 0x573b22, roughness: 0.92 });

    if (arch === 'slime') {
      // Melted organic dome with ruffled base & floating translucent core
      var domeGeo = buildOrganicLathe(
        [[0.94, 0.02], [0.96, 0.14], [0.82, 0.45], [0.66, 0.86], [0.36, 1.14], [0, 1.22]],
        18, 0.08, 3.2
      );
      var dome = attach(new THREE.Mesh(domeGeo, bodyMat), 0, 0, 0, true);
      anim.bodyPart = dome;

      var coreCol = new THREE.Color(def.color).multiplyScalar(0.5);
      var coreMat = makePainterlyMat({ color: coreCol, emissive: coreCol, emissiveIntensity: 0.35, roughness: 0.35 });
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
        var tm = new THREE.Mesh(buildVariableTube(wTail, function (u) { return 0.08 + Math.sin(u * Math.PI) * 0.07; }, 10, 7), bodyMat);
        tm.castShadow = true;
        tailPiv.add(tm);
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
        var beakPts = [new THREE.Vector3(0, 1.96, 1.22), new THREE.Vector3(0, 1.92, 1.45), new THREE.Vector3(0, 1.76, 1.48)];
        attach(new THREE.Mesh(buildVariableTube(beakPts, function (u) { return 0.09 * (1 - u * 0.8); }, 6, 6), makePainterlyMat({ color: 0xb68a3e, roughness: 0.65 })), 0, 0, 0, true);
        var crestPts = [new THREE.Vector3(0, 2.16, 0.84), new THREE.Vector3(0, 2.38, 0.55), new THREE.Vector3(0, 2.28, 0.28)];
        attach(new THREE.Mesh(buildVariableTube(crestPts, function (u) { return 0.08 * (1 - u * 0.7); }, 6, 6), bodyMat), 0, 0, 0, true);
      } else {
        [-1, 1].forEach(function (hs) {
          var dhPts = [new THREE.Vector3(hs * 0.16, 2.12, 0.78), new THREE.Vector3(hs * 0.34, 2.36, 0.48)];
          attach(new THREE.Mesh(buildVariableTube(dhPts, function (u) { return 0.07 * (1 - u * 0.75); }, 6, 6), boneMat), 0, 0, 0, true);
        });
      }

      var wingMat = makePainterlyMat({
        color: 0xc2b2a4,
        map: cTex.map || null,
        normalMap: cTex.normalMap || null,
        roughnessMap: cTex.roughnessMap || null,
        roughness: cTex.roughnessMap ? 1.0 : 0.82,
        side: THREE.DoubleSide
      });
      [-1, 1].forEach(function (side) {
        var wingGroup = new THREE.Group();
        wingGroup.position.set(side * 0.28, 1.48, 0.05);
        var wPts = [
          [0, 0], [side * 0.65, 0.55], [side * 1.45, 0.45],
          [side * 1.15, -0.05], [side * 0.85, -0.32], [side * 0.42, -0.18], [0, -0.35]
        ];
        var wGeo = buildExtrudedContour(wPts, 0.03, 0.01, 10, true);
        var wMesh = new THREE.Mesh(wGeo, wingMat);
        wMesh.castShadow = true;
        wMesh.receiveShadow = true;
        wingGroup.add(wMesh);
        g.add(wingGroup);
        anim.wings.push({ mesh: wingGroup, side: side });
      });

      var dtPts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.14, -0.14, -0.53), new THREE.Vector3(-0.08, 0.04, -1.07)];
      var dTailPiv = new THREE.Group();
      dTailPiv.position.set(0, 0.88, -0.35);
      var dtm = new THREE.Mesh(buildVariableTube(dtPts, function (u) { return 0.16 * (1 - u * 0.82); }, 10, 7), bodyMat);
      dtm.castShadow = true;
      dTailPiv.add(dtm);
      g.add(dTailPiv);
      anim.tailPart = dTailPiv;
    } else if (arch === 'wraith' || arch === 'elemental') {
      if (arch === 'wraith') {
        var wShroudTex = PA ? PA.makeCreatureTexture('#3c393e', 'organic') : {};
        var shroudMat = makePainterlyMat({
          color: 0xffffff,
          map: wShroudTex.map || cTex.map || null,
          normalMap: wShroudTex.normalMap || cTex.normalMap || null,
          roughnessMap: wShroudTex.roughnessMap || cTex.roughnessMap || null,
          roughness: 0.94,
          vertexColors: true
        });
        var shroudGeo = buildOrganicLathe(
          [[0.78, 0.18], [0.64, 0.65], [0.46, 1.35], [0.38, 1.92], [0.16, 2.2]],
          16, 0.12, 8.8, 'body'
        );
        anim.bodyPart = attach(new THREE.Mesh(shroudGeo, shroudMat), 0, 0, 0, true);
        var cowlGeo = sculptOrganicGeo(new THREE.SphereGeometry(0.42, 12, 10), 0.06, 3.6, 2.2, 'body');
        cowlGeo.scale(1, 1.15, 1.18);
        attach(new THREE.Mesh(cowlGeo, shroudMat), 0, 2.15, 0.08, true);
        [-1, 1].forEach(function (side) {
          var armPts = [new THREE.Vector3(side * 0.35, 1.65, 0.1), new THREE.Vector3(side * 0.72, 1.42, 0.42), new THREE.Vector3(side * 0.62, 1.24, 0.68)];
          attach(new THREE.Mesh(buildVariableTube(armPts, function (u) { return 0.12 * (1 - u * 0.7); }, 8, 6), shroudMat), 0, 0, 0, true);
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

      var maneTex = PA ? PA.makeCreatureTexture('#4a311c', 'fur') : {};
      var maneMat = makePainterlyMat({
        color: 0xffffff,
        map: maneTex.map || null,
        normalMap: maneTex.normalMap || null,
        roughnessMap: maneTex.roughnessMap || null,
        roughness: maneTex.roughnessMap ? 1.0 : 0.92,
        vertexColors: true
      });
      var mane = attach(new THREE.Mesh(sculptOrganicGeo(new THREE.IcosahedronGeometry(0.56, 2), 0.12, 3.8, 1.5), maneMat), -0.42, 1.52, 0.96);
      mane.scale.set(1.05, 1.05, 0.85);
      var lHead = attach(new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.36, 12, 10), 0.04, 4, 2), bodyMat), -0.42, 1.52, 1.16);
      lHead.scale.set(0.95, 0.9, 1.2);

      var goatTex = PA ? PA.makeCreatureTexture('#8d7c63', 'fur') : {};
      var goatMat = makePainterlyMat({
        color: 0xffffff,
        map: goatTex.map || null,
        normalMap: goatTex.normalMap || null,
        roughnessMap: goatTex.roughnessMap || null,
        roughness: goatTex.roughnessMap ? 1.0 : 0.88,
        vertexColors: true
      });
      var gHead = attach(new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.34, 12, 10), 0.04, 4, 6), goatMat), 0.42, 1.55, 1.1);
      gHead.scale.set(0.85, 0.9, 1.25);
      [-1, 1].forEach(function (hs) {
        var ghPts = [new THREE.Vector3(0.42 + hs * 0.14, 1.78, 1.02), new THREE.Vector3(0.42 + hs * 0.34, 2.15, 0.82), new THREE.Vector3(0.42 + hs * 0.44, 2.24, 0.56)];
        attach(new THREE.Mesh(buildVariableTube(ghPts, function (u) { return 0.075 * (1 - u * 0.72); }, 8, 6), boneMat), 0, 0, 0, true);
      });

      var sTailPts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.48, 0.25, -0.53),
        new THREE.Vector3(0.25, 0.85, -0.63),
        new THREE.Vector3(0.35, 1.12, -0.23)
      ];
      var serpTex = PA ? PA.makeCreatureTexture('#3a482d', 'scales') : {};
      var serpentMat = makePainterlyMat({
        color: 0xffffff,
        map: serpTex.map || null,
        normalMap: serpTex.normalMap || null,
        roughnessMap: serpTex.roughnessMap || null,
        roughness: serpTex.roughnessMap ? 1.0 : 0.76,
        vertexColors: true
      });
      var cTailPiv = new THREE.Group();
      cTailPiv.position.set(0, 1.0, -0.82);
      var stm = new THREE.Mesh(buildVariableTube(sTailPts, function (u) { return 0.14 - u * 0.04; }, 14, 8), serpentMat);
      stm.castShadow = true;
      cTailPiv.add(stm);
      var viperHead = new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.2, 10, 8), 0.03, 4, 9), serpentMat);
      viperHead.position.set(0.35, 1.12, -0.14);
      viperHead.scale.set(0.85, 0.7, 1.35);
      viperHead.castShadow = true;
      cTailPiv.add(viperHead);
      g.add(cTailPiv);
      anim.tailPart = cTailPiv;

      var cWingTex = PA ? PA.makeCreatureTexture('#483135', 'organic') : {};
      var cWingMat = makePainterlyMat({
        color: 0xc2b2aa,
        map: cWingTex.map || null,
        normalMap: cWingTex.normalMap || null,
        roughnessMap: cWingTex.roughnessMap || null,
        roughness: cWingTex.roughnessMap ? 1.0 : 0.8,
        side: THREE.DoubleSide
      });
      [-1, 1].forEach(function (side) {
        var wg = new THREE.Group();
        wg.position.set(side * 0.42, 1.42, 0.1);
        var wPts = [[0, 0], [side * 0.85, 0.75], [side * 1.75, 0.55], [side * 1.4, -0.1], [side * 0.9, -0.4], [0, -0.35]];
        var wm = new THREE.Mesh(buildExtrudedContour(wPts, 0.04, 0.01, 10, true), cWingMat);
        wm.castShadow = true;
        wm.receiveShadow = true;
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
        var clubPts = [new THREE.Vector3(0.54, 0.78, 0.28), new THREE.Vector3(0.56, 1.08, 0.72)];
        attach(new THREE.Mesh(buildVariableTube(clubPts, function (u) { return 0.05 + u * 0.08; }, 7, 6), woodMat), 0, 0, 0, true);
      } else if (arch === 'orc') {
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
          makePainterlyMat({ color: 0x3b82a6, emissive: 0x25637d, emissiveIntensity: 0.75, roughness: 0.35 })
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

    // Small anatomical recessed eyes with subtle predatory glint (no giant cartoon dots)
    var eyeColor = def.temperament === 'hostile' ? 0xd96b27 : def.temperament === 'passive' ? 0x6ea35a : 0xc79232;
    var eyeSocketMat = new THREE.MeshStandardMaterial({ color: 0x161314, roughness: 0.95 });
    var eyeMat = new THREE.MeshStandardMaterial({
      color: eyeColor,
      emissive: eyeColor,
      emissiveIntensity: def.temperament === 'hostile' ? 0.35 : 0.14,
      roughness: 0.18,
      metalness: 0.15
    });
    var eyeY = arch === 'slime' ? 0.68 : arch === 'spider' ? 0.53 : (arch === 'wolf' || arch === 'boar' ? 1.02 : arch === 'drake' || arch === 'harpy' ? 2.0 : arch === 'chimera' ? 1.58 : arch === 'wraith' ? 2.16 : arch === 'elemental' ? 1.7 : 2.04);
    var eyeZ = arch === 'slime' ? 0.69 : arch === 'spider' ? 0.68 : (arch === 'wolf' || arch === 'boar' ? 1.1 : arch === 'drake' || arch === 'harpy' ? 1.21 : arch === 'chimera' ? 1.48 : arch === 'wraith' ? 0.46 : arch === 'elemental' ? 0.6 : (arch === 'minotaur' ? 0.55 : arch === 'goblin' ? 0.43 : 0.40));
    function addAnatomicalEye(ex, ey, ez) {
      var socket = new THREE.Mesh(new THREE.SphereGeometry(0.046, 7, 6), eyeSocketMat);
      socket.scale.set(1.15, 0.78, 0.65);
      socket.position.set(ex, ey, ez - 0.014);
      g.add(socket);

      var iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 6), eyeMat);
      iris.position.set(ex, ey, ez);
      g.add(iris);
    }
    if (arch === 'chimera') {
      [[-0.53, 1.58, 1.48], [-0.31, 1.58, 1.48], [0.33, 1.6, 1.42], [0.51, 1.6, 1.42]].forEach(function (ep) {
        addAnatomicalEye(ep[0], ep[1], ep[2]);
      });
    } else {
      [-0.115, 0.115].forEach(function (ex) {
        addAnatomicalEye(ex, eyeY, eyeZ);
      });
    }

    // Grounded champion ring
    if (def.boss) {
      var aura = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.14, 24),
        new THREE.MeshBasicMaterial({ color: 0xc29346, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.05;
      g.add(aura);
    }

    // Soft feathered ground contact shadow (shared across all monsters)
    if (!omSharedContactShadowTex) {
      var shadowC = document.createElement('canvas');
      shadowC.width = 64; shadowC.height = 64;
      var sctx = shadowC.getContext('2d');
      var sg = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      sg.addColorStop(0, 'rgba(12,10,18,0.48)');
      sg.addColorStop(0.7, 'rgba(12,10,18,0.18)');
      sg.addColorStop(1, 'rgba(12,10,18,0)');
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, 64, 64);
      omSharedContactShadowTex = new THREE.CanvasTexture(shadowC);
    }
    var sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.MeshBasicMaterial({ map: omSharedContactShadowTex, transparent: true, depthWrite: false })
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
    var cloakTex = PA ? PA.makeCreatureTexture('#3d5a73', 'organic') : {};
    var av = new THREE.Group();
    var cloakMat = makePainterlyMat({
      color: 0xffffff,
      map: cloakTex.map || null,
      normalMap: cloakTex.normalMap || null,
      roughnessMap: cloakTex.roughnessMap || null,
      roughness: cloakTex.roughnessMap ? 1.0 : 0.85,
      vertexColors: true
    });
    var cloak = new THREE.Mesh(buildOrganicLathe([[0.48, 0.04], [0.42, 0.65], [0.36, 1.25], [0.22, 1.48]], 12, 0.03, 1.9), cloakMat);
    cloak.castShadow = true; cloak.receiveShadow = true;
    var hood = new THREE.Mesh(sculptOrganicGeo(new THREE.SphereGeometry(0.32, 10, 8), 0.03, 4, 3.1), cloakMat);
    hood.position.y = 1.66;
    hood.castShadow = true; hood.receiveShadow = true;
    av.add(cloak, hood);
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

    // 2. Real medieval oak barrels & brass lanterns in Realm 0
    if (realm.id === 0) {
      loadCachedGltf('assets/ph/models/barrel/Barrel_01.gltf', function (gltf) {
        if (!worldGroup.parent || !gltf || !gltf.scene) return;
        gltf.scene.traverse(function (n) {
          if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
        });
        [
          [-8.1, -6.3, 0.4, 1.32], [-7.4, -5.7, 1.2, 1.18],
          [8.3, -7.1, -0.5, 1.3], [7.8, -6.3, 0.9, 1.16],
          [-31.4, 22.8, 0.8, 1.35], [-32.2, 21.8, 2.1, 1.22],
          [35.4, -36.4, 0.3, 1.34]
        ].forEach(function (bp) {
          var b = gltf.scene.clone();
          b.position.set(bp[0], getHeightFn(bp[0], bp[1]) - 0.01, bp[1]);
          b.rotation.y = bp[2];
          b.scale.setScalar(bp[3]);
          worldGroup.add(b);
        });
      });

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
    buildWindmill: buildWindmill,
    buildStoneWatchtower: buildStoneWatchtower,
    buildDirtRoadRibbon: buildDirtRoadRibbon,
    buildWoodenFence: buildWoodenFence,
    populatePolyHavenProps: populatePolyHavenProps,
    buildOrganicMonsterMesh: buildOrganicMonsterMesh,
    buildRemotePlayerAvatar: buildRemotePlayerAvatar
  };
})(window);
