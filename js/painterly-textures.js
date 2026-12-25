/* ==================== PAINTERLY PROCEDURAL TEXTURE & SKY ENGINE ==================== */
/* ZERO top-level THREE. calls! Everything runs only after THREE is loaded. */
(function (global) {
  'use strict';

  var texCache = new Map();

  function seededRand(seed) {
    var s = (seed * 9301 + 49297) % 233280;
    return function () {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  function hexToRgb(hex) {
    var h = String(hex || '#888888').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16) || 0;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbStr(c, a) {
    var r = Math.max(0, Math.min(255, Math.round(c.r)));
    var g = Math.max(0, Math.min(255, Math.round(c.g)));
    var b = Math.max(0, Math.min(255, Math.round(c.b)));
    return a !== undefined ? 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')' : 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function shiftRgb(c, mult, add) {
    return {
      r: Math.max(0, Math.min(255, c.r * mult + (add || 0))),
      g: Math.max(0, Math.min(255, c.g * mult + (add || 0))),
      b: Math.max(0, Math.min(255, c.b * mult + (add || 0)))
    };
  }

  function mixRgb(a, b, t) {
    return {
      r: a.r + (b.r - a.r) * t,
      g: a.g + (b.g - a.g) * t,
      b: a.b + (b.b - a.b) * t
    };
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function finalizeTex(canvas, repeatX, repeatY, isColor) {
    var tex = new THREE.CanvasTexture(canvas);
    if (repeatX && repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (isColor !== false && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  function attachPolyHavenImage(tex, url) {
    if (!tex || !url || typeof THREE === 'undefined' || !THREE.ImageLoader) return tex;
    try {
      var il = new THREE.ImageLoader();
      il.load(url, function (img) {
        tex.image = img;
        if (tex.generateMipmaps !== false && THREE.LinearMipmapLinearFilter) {
          tex.minFilter = THREE.LinearMipmapLinearFilter;
        }
        tex.needsUpdate = true;
      });
    } catch (_) {}
    return tex;
  }

  function attachPolyHavenTiledMask(tex, targetCanvas, url, tilesX, tilesY, maskFn) {
    if (!tex || !targetCanvas || !url || typeof THREE === 'undefined' || !THREE.ImageLoader) return tex;
    try {
      var il = new THREE.ImageLoader();
      il.load(url, function (img) {
        var w = targetCanvas.width, h = targetCanvas.height;
        var tctx = targetCanvas.getContext('2d');
        tctx.clearRect(0, 0, w, h);
        var tw = w / (tilesX || 1), th = h / (tilesY || 1);
        for (var iy = 0; iy < (tilesY || 1); iy++) {
          for (var ix = 0; ix < (tilesX || 1); ix++) {
            tctx.drawImage(img, ix * tw, iy * th, tw, th);
          }
        }
        if (maskFn) maskFn(tctx, w, h);
        tex.image = targetCanvas;
        tex.needsUpdate = true;
      });
    } catch (_) {}
    return tex;
  }

  /* Synthesize seamless Sobel tangent-space normalMap + PBR roughnessMap from a height canvas */
  function buildPBRMapsFromHeight(heightCanvas, strength, roughMin, roughMax, repeatX, repeatY) {
    var w = heightCanvas.width, h = heightCanvas.height;
    var src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    var nCan = makeCanvas(w, h), nCtx = nCan.getContext('2d');
    var rCan = makeCanvas(w, h), rCtx = rCan.getContext('2d');
    var nImg = nCtx.createImageData(w, h), rImg = rCtx.createImageData(w, h);
    var nd = nImg.data, rd = rImg.data;
    var str = strength !== undefined ? strength : 2.4;
    var rLo = roughMin !== undefined ? roughMin : 0.48;
    var rHi = roughMax !== undefined ? roughMax : 0.94;

    function hAt(px, py) {
      var wx = (px + w) % w, wy = (py + h) % h;
      return src[(wy * w + wx) * 4] / 255;
    }

    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var tl = hAt(x - 1, y - 1), t = hAt(x, y - 1), tr = hAt(x + 1, y - 1);
        var l  = hAt(x - 1, y),     c = hAt(x, y),     r  = hAt(x + 1, y);
        var bl = hAt(x - 1, y + 1), b = hAt(x, y + 1), br = hAt(x + 1, y + 1);

        var dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
        var dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        var nx = -dx * str, ny = -dy * str, nz = 1.0;
        var inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        var idx = (y * w + x) * 4;

        nd[idx]     = Math.round((nx * inv * 0.5 + 0.5) * 255);
        nd[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
        nd[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
        nd[idx + 3] = 255;

        var rough = Math.round((rHi - c * (rHi - rLo)) * 255);
        rd[idx] = rd[idx + 1] = rd[idx + 2] = Math.max(0, Math.min(255, rough));
        rd[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    return {
      normalMap: finalizeTex(nCan, repeatX, repeatY, false),
      roughnessMap: finalizeTex(rCan, repeatX, repeatY, false)
    };
  }

  /* Soft watercolor / oil brushstroke stamp wrapped seamlessly across tile edges */
  function drawWrappedStroke(ctx, w, h, x, y, len, thick, angle, colorStr) {
    for (var ox = -1; ox <= 1; ox++) {
      for (var oy = -1; oy <= 1; oy++) {
        var px = x + ox * w;
        var py = y + oy * h;
        if (px < -len || px > w + len || py < -len || py > h + len) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillStyle = colorStr;
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.quadraticCurveTo(-len * 0.15, -thick * 0.85, len * 0.5, -thick * 0.15);
        ctx.quadraticCurveTo(len * 0.25, thick * 0.85, -len * 0.5, 0);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /* Soft painterly 32-step gouache shading ramp (replaces harsh 3-band toon step) */
  function makePainterlyGradient() {
    var key = 'grad_painterly';
    if (texCache.has(key)) return texCache.get(key);
    var c = makeCanvas(64, 1);
    var ctx = c.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0.00, '#5c586d');
    grad.addColorStop(0.28, '#8a8699');
    grad.addColorStop(0.55, '#c9c4cc');
    grad.addColorStop(0.82, '#efeae2');
    grad.addColorStop(1.00, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 1);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    texCache.set(key, tex);
    return tex;
  }

  /* Painterly terrain ground map + bump map tailored per realm */
  function makeTerrainTextures(realm) {
    var key = 'terrain_' + realm.id;
    if (texCache.has(key)) return texCache.get(key);

    var size = 512;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');

    var base = hexToRgb(realm.ground);
    var alt = hexToRgb(realm.groundAlt || realm.ground);
    var acc = hexToRgb(realm.accent || '#ffe066');
    var rand = seededRand(101 + realm.id * 37);

    ctx.fillStyle = rgbStr(base);
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Broad organic painterly turf/soil washes
    for (var i = 0; i < 420; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var len = 28 + rand() * 58;
      var thick = 8 + rand() * 18;
      var ang = (rand() - 0.5) * 1.4 + (realm.id === 2 ? 0.15 : 0);
      var col = mixRgb(base, alt, rand());
      col = shiftRgb(col, 0.86 + rand() * 0.28);
      drawWrappedStroke(ctx, size, size, x, y, len, thick, ang, rgbStr(col, 0.34));
      var bVal = Math.round(105 + rand() * 50);
      drawWrappedStroke(bctx, size, size, x, y, len * 0.9, thick * 0.8, ang, 'rgba(' + bVal + ',' + bVal + ',' + bVal + ',0.3)');
    }

    // Fine grass blades / sand ripples / lava cracks / crystal flecks
    for (var j = 0; j < 780; j++) {
      var gx = rand() * size;
      var gy = rand() * size;
      var glen = 10 + rand() * 20;
      var gthick = 2.5 + rand() * 4.5;
      var gang = realm.id === 2 ? (0.1 + rand() * 0.2) : (-Math.PI * 0.5 + (rand() - 0.5) * 0.9);
      var isHighlight = rand() > 0.45;
      var gCol = isHighlight ? shiftRgb(base, 1.24, 10) : shiftRgb(alt, 0.72);
      if (rand() < 0.06) gCol = mixRgb(gCol, acc, 0.6);
      drawWrappedStroke(ctx, size, size, gx, gy, glen, gthick, gang, rgbStr(gCol, 0.42));
      var bv = isHighlight ? 185 : 85;
      drawWrappedStroke(bctx, size, size, gx, gy, glen, gthick, gang, 'rgba(' + bv + ',' + bv + ',' + bv + ',0.38)');
    }

    // Tiny organic speckles (wildflowers, pebbles, embers, frost glint)
    for (var k = 0; k < 120; k++) {
      var sx = rand() * size;
      var sy = rand() * size;
      var sr = 1.6 + rand() * 3.4;
      var sc = rand() < 0.38 ? mixRgb(acc, { r: 255, g: 248, b: 225 }, 0.35) : shiftRgb(alt, 0.65);
      ctx.fillStyle = rgbStr(sc, 0.62);
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr * 1.2, sr * 0.85, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // High-frequency pixel-level soil/grass micro-grain + earthy desaturation for crisp realism
    var img = ctx.getImageData(0, 0, size, size);
    var bImg = bctx.getImageData(0, 0, size, size);
    var d = img.data, bd = bImg.data;
    for (var p = 0; p < d.length; p += 4) {
      var n = (rand() - 0.5) * 30;
      var lum = d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114;
      d[p]     = Math.max(0, Math.min(255, d[p] * 0.72 + lum * 0.22 + n));
      d[p + 1] = Math.max(0, Math.min(255, d[p + 1] * 0.72 + lum * 0.20 + n));
      d[p + 2] = Math.max(0, Math.min(255, d[p + 2] * 0.68 + lum * 0.16 + n));
      var bn = Math.max(0, Math.min(255, bd[p] + n * 1.6));
      bd[p] = bd[p + 1] = bd[p + 2] = bn;
    }
    ctx.putImageData(img, 0, 0);
    bctx.putImageData(bImg, 0, 0);

    var rep = 24;
    var pbr = buildPBRMapsFromHeight(bc, 2.8, 0.78, 0.96, rep, rep);
    var out = {
      map: finalizeTex(c, rep, rep, true),
      bumpMap: finalizeTex(bc, rep, rep, false),
      normalMap: pbr.normalMap,
      roughnessMap: pbr.roughnessMap
    };
    if (realm.id === 0) {
      attachPolyHavenImage(out.map, 'assets/ph/tex4k/grass/diff.webp?v=21');
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/grass/nor.webp?v=21');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/grass/rough.webp?v=21');
    } else if (realm.id === 1) {
      attachPolyHavenImage(out.map, 'assets/ph/tex4k/forest/diff.webp?v=21');
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/forest/nor.webp?v=21');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/forest/rough.webp?v=21');
    } else if (realm.id === 2) {
      attachPolyHavenImage(out.map, 'assets/ph/tex4k/sand/diff.webp?v=21');
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/sand/nor.webp?v=21');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/sand/rough.webp?v=21');
    } else if (realm.id === 3) {
      attachPolyHavenImage(out.map, 'assets/ph/tex4k/snow/diff.webp?v=21');
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/snow/nor.webp?v=21');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/snow/rough.webp?v=21');
    } else if (realm.id === 4) {
      attachPolyHavenImage(out.map, 'assets/ph/tex4k/volcanic/diff.webp?v=21');
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/volcanic/nor.webp?v=21');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/volcanic/rough.webp?v=21');
    } else if (realm.id === 5) {
      attachPolyHavenImage(out.map, 'assets/ph/tex4k/swamp/diff.webp?v=21');
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/swamp/nor.webp?v=21');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/swamp/rough.webp?v=21');
    } else {
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/volcanic/nor.webp?v=21');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/volcanic/rough.webp?v=21');
    }
    texCache.set(key, out);
    return out;
  }

  /* Organic cobblestone & moss-bordered village plaza texture */
  function makePlazaTexture() {
    var key = 'plaza_cobble';
    if (texCache.has(key)) return texCache.get(key);
    var size = 512;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');
    var rand = seededRand(777);

    // Warm mossy mortar base
    var grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
    grad.addColorStop(0, '#5e5546');
    grad.addColorStop(0.78, '#4e473a');
    grad.addColorStop(0.94, '#3e5230');
    grad.addColorStop(1, 'rgba(62,82,48,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#484848';
    bctx.fillRect(0, 0, size, size);

    // Concentric rings of weathered cobblestones
    var rings = 10;
    for (var r = 1; r <= rings; r++) {
      var rad = (r / (rings + 0.5)) * 238;
      var stones = Math.max(8, Math.round(r * 7.8));
      for (var s = 0; s < stones; s++) {
        var ang = (s / stones) * Math.PI * 2 + (r % 2) * 0.15 + (rand() - 0.5) * 0.05;
        var sx = 256 + Math.cos(ang) * rad;
        var sy = 256 + Math.sin(ang) * rad;
        var sw = 12 + rand() * 7;
        var sh = 8.5 + rand() * 4.5;
        var tone = 0.78 + rand() * 0.34;
        var stoneCol = { r: 168 * tone, g: 158 * tone, b: 140 * tone };
        if (r === rings) stoneCol = mixRgb(stoneCol, { r: 96, g: 112, b: 74 }, 0.38);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + Math.PI * 0.5);
        ctx.fillStyle = rgbStr(stoneCol, 0.96);
        ctx.beginPath();
        ctx.ellipse(0, 0, sw, sh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(36,30,22,0.58)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = rgbStr(shiftRgb(stoneCol, 1.15, 8), 0.38);
        ctx.beginPath();
        ctx.ellipse(-sw * 0.2, -sh * 0.2, sw * 0.5, sh * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        bctx.save();
        bctx.translate(sx, sy);
        bctx.rotate(ang + Math.PI * 0.5);
        bctx.fillStyle = '#dcdcdc';
        bctx.beginPath();
        bctx.ellipse(0, 0, sw * 0.92, sh * 0.92, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();
      }
    }

    var pbr = buildPBRMapsFromHeight(bc, 3.2, 0.52, 0.92, 0, 0);
    var out = {
      map: finalizeTex(c, 0, 0, true),
      bumpMap: finalizeTex(bc, 0, 0, false),
      normalMap: pbr.normalMap,
      roughnessMap: pbr.roughnessMap
    };
    attachPolyHavenTiledMask(out.map, makeCanvas(2048, 2048), 'assets/ph/tex4k/cobble/diff.webp?v=20', 5, 5, function (tctx, w, h) {
      tctx.save();
      tctx.globalCompositeOperation = 'destination-in';
      var rg = tctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.36, w * 0.5, h * 0.5, w * 0.5);
      rg.addColorStop(0, 'rgba(255,255,255,1)');
      rg.addColorStop(0.75, 'rgba(255,255,255,0.92)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      tctx.fillStyle = rg;
      tctx.fillRect(0, 0, w, h);
      tctx.restore();
    });
    attachPolyHavenTiledMask(out.normalMap, makeCanvas(2048, 2048), 'assets/ph/tex4k/cobble/nor.webp?v=20', 5, 5);
    attachPolyHavenTiledMask(out.roughnessMap, makeCanvas(2048, 2048), 'assets/ph/tex4k/cobble/rough.webp?v=20', 5, 5);
    texCache.set(key, out);
    return out;
  }

  /* Organic weathered tree bark texture + normal/roughness */
  function makeBarkTexture(hexColor) {
    var key = 'bark_' + hexColor;
    if (texCache.has(key)) return texCache.get(key);
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');
    var base = shiftRgb(hexToRgb(hexColor), 0.85);
    var rand = seededRand(303 + base.r + base.g);

    ctx.fillStyle = rgbStr(base);
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#757575';
    bctx.fillRect(0, 0, size, size);

    for (var i = 0; i < 240; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var len = 24 + rand() * 58;
      var thick = 2.5 + rand() * 6.5;
      var ang = Math.PI * 0.5 + (rand() - 0.5) * 0.22;
      var dark = rand() > 0.45;
      var col = dark ? shiftRgb(base, 0.55) : shiftRgb(base, 1.24, 6);
      drawWrappedStroke(ctx, size, size, x, y, len, thick, ang, rgbStr(col, 0.58));
      drawWrappedStroke(bctx, size, size, x, y, len, thick, ang, dark ? 'rgba(30,30,30,0.6)' : 'rgba(228,228,228,0.52)');
    }
    for (var k = 0; k < 28; k++) {
      var kx = rand() * size, ky = rand() * size;
      ctx.fillStyle = 'rgba(66, 98, 48, 0.34)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, 6 + rand() * 10, 4 + rand() * 6, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    var pbr = buildPBRMapsFromHeight(bc, 3.4, 0.78, 0.96, 1, 2);
    var out = {
      map: finalizeTex(c, 1, 2, true),
      bumpMap: finalizeTex(bc, 1, 2, false),
      normalMap: pbr.normalMap,
      roughnessMap: pbr.roughnessMap
    };
    attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/bark/nor.webp?v=20');
    attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/bark/rough.webp?v=20');
    if (base.r >= base.b) {
      attachPolyHavenImage(out.map, 'assets/ph/tex4k/bark/diff.webp?v=20');
    }
    texCache.set(key, out);
    return out;
  }

  /* Painterly layered foliage brushstroke texture */
  function makeFoliageTexture(hexColor, accentColor) {
    var key = 'foliage_' + hexColor + '_' + (accentColor || '');
    if (texCache.has(key)) return texCache.get(key);
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');
    var base = hexToRgb(hexColor);
    var acc = hexToRgb(accentColor || '#ffe066');
    var rand = seededRand(509 + base.g + base.b);

    ctx.fillStyle = rgbStr(shiftRgb(base, 0.82));
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#707070';
    bctx.fillRect(0, 0, size, size);

    for (var i = 0; i < 420; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var rx = 7 + rand() * 12;
      var ry = 4 + rand() * 7;
      var ang = rand() * Math.PI * 2;
      var t = rand();
      var col = t < 0.35 ? shiftRgb(base, 0.72) : t < 0.82 ? shiftRgb(base, 1.12, 6) : mixRgb(shiftRgb(base, 1.32, 16), acc, 0.22);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = rgbStr(col, 0.72);
      ctx.beginPath();
      ctx.moveTo(-rx, 0);
      ctx.quadraticCurveTo(0, -ry, rx, 0);
      ctx.quadraticCurveTo(0, ry, -rx, 0);
      ctx.fill();
      ctx.restore();

      var b = Math.round(90 + t * 145);
      drawWrappedStroke(bctx, size, size, x, y, rx * 1.6, ry * 0.9, ang, 'rgba(' + b + ',' + b + ',' + b + ',0.38)');
    }

    var out = {
      map: finalizeTex(c, 2, 2, true),
      bumpMap: finalizeTex(bc, 2, 2, false)
    };
    texCache.set(key, out);
    return out;
  }

  /* Soft organic creature / fur / scale / stone / ethereal texture */
  function makeCreatureTexture(hexColor, patternKind) {
    var kind = patternKind || 'organic';
    var key = 'cre_' + kind + '_' + hexColor;
    if (texCache.has(key)) return texCache.get(key);
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');
    var base = hexToRgb(hexColor);
    var rand = seededRand(911 + base.r * 3 + base.g * 5 + kind.length * 17);

    ctx.fillStyle = rgbStr(base);
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    if (kind === 'fur') {
      for (var f = 0; f < 520; f++) {
        var fx = rand() * size, fy = rand() * size;
        var flen = 10 + rand() * 18, fth = 2 + rand() * 3.5;
        var col = rand() > 0.45 ? shiftRgb(base, 1.24, 10) : shiftRgb(base, 0.7);
        drawWrappedStroke(ctx, size, size, fx, fy, flen, fth, Math.PI * 0.5 + (rand() - 0.5) * 0.35, rgbStr(col, 0.55));
        drawWrappedStroke(bctx, size, size, fx, fy, flen, fth, Math.PI * 0.5, rand() > 0.5 ? 'rgba(200,200,200,0.4)' : 'rgba(60,60,60,0.4)');
      }
    } else if (kind === 'scales') {
      var rows = 14, cols = 14;
      var cw = size / cols, ch = size / rows;
      for (var r = 0; r <= rows; r++) {
        for (var q = 0; q <= cols; q++) {
          var sx = q * cw + (r % 2) * (cw * 0.5);
          var sy = r * ch;
          var sc = shiftRgb(base, 0.85 + rand() * 0.38, rand() * 14);
          ctx.fillStyle = rgbStr(sc, 0.75);
          ctx.beginPath();
          ctx.arc(sx, sy, cw * 0.56, 0, Math.PI);
          ctx.fill();
          ctx.strokeStyle = rgbStr(shiftRgb(base, 0.55), 0.42);
          ctx.lineWidth = 1.6;
          ctx.stroke();

          bctx.fillStyle = 'rgba(205,205,205,0.45)';
          bctx.beginPath();
          bctx.arc(sx, sy, cw * 0.48, 0, Math.PI);
          bctx.fill();
        }
      }
    } else if (kind === 'stone') {
      for (var s = 0; s < 260; s++) {
        var stx = rand() * size, sty = rand() * size;
        var sc2 = rand() > 0.5 ? shiftRgb(base, 0.74) : shiftRgb(base, 1.22, 8);
        drawWrappedStroke(ctx, size, size, stx, sty, 14 + rand() * 34, 6 + rand() * 14, rand() * Math.PI, rgbStr(sc2, 0.42));
      }
      // Cracks & moss veins
      for (var cr = 0; cr < 14; cr++) {
        ctx.beginPath();
        var cx = rand() * size, cy = rand() * size;
        ctx.moveTo(cx, cy);
        for (var seg = 0; seg < 5; seg++) {
          cx += (rand() - 0.5) * 38;
          cy += (rand() - 0.5) * 38;
          ctx.lineTo(cx, cy);
        }
        ctx.strokeStyle = cr % 3 === 0 ? 'rgba(84,136,72,0.55)' : rgbStr(shiftRgb(base, 0.4), 0.65);
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    } else if (kind === 'slime') {
      var sg = ctx.createRadialGradient(128, 110, 12, 128, 128, 130);
      sg.addColorStop(0, rgbStr(shiftRgb(base, 1.45, 35), 0.95));
      sg.addColorStop(0.65, rgbStr(base, 0.9));
      sg.addColorStop(1, rgbStr(shiftRgb(base, 0.7), 0.95));
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, size, size);
      for (var b = 0; b < 45; b++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.14 + rand() * 0.25) + ')';
        ctx.beginPath();
        ctx.arc(rand() * size, rand() * size, 2 + rand() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Painterly dappled organic brushstroke skin
      for (var p = 0; p < 340; p++) {
        var px = rand() * size, py = rand() * size;
        var pcol = rand() > 0.5 ? shiftRgb(base, 1.18, 8) : shiftRgb(base, 0.8);
        drawWrappedStroke(ctx, size, size, px, py, 14 + rand() * 28, 5 + rand() * 11, rand() * Math.PI, rgbStr(pcol, 0.36));
        drawWrappedStroke(bctx, size, size, px, py, 14 + rand() * 28, 5 + rand() * 11, rand() * Math.PI, rand() > 0.5 ? 'rgba(175,175,175,0.28)' : 'rgba(90,90,90,0.28)');
      }
    }

    // Grounded, weathered realism pass (reduce toy-like saturation, add fine pore/hide grain)
    var cImg = ctx.getImageData(0, 0, size, size);
    var cd = cImg.data;
    for (var cp = 0; cp < cd.length; cp += 4) {
      var lum = cd[cp] * 0.299 + cd[cp + 1] * 0.587 + cd[cp + 2] * 0.114;
      var grain = (rand() - 0.5) * 20;
      cd[cp]     = Math.max(0, Math.min(255, cd[cp] * 0.72 + lum * 0.28 * 0.85 + grain));
      cd[cp + 1] = Math.max(0, Math.min(255, cd[cp + 1] * 0.72 + lum * 0.28 * 0.85 + grain));
      cd[cp + 2] = Math.max(0, Math.min(255, cd[cp + 2] * 0.72 + lum * 0.28 * 0.82 + grain));
    }
    ctx.putImageData(cImg, 0, 0);

    var pbr = buildPBRMapsFromHeight(bc, kind === 'stone' ? 3.2 : 2.3, kind === 'scales' ? 0.42 : 0.7, 0.94, 1, 1);
    var out = {
      map: finalizeTex(c, 1, 1, true),
      bumpMap: finalizeTex(bc, 1, 1, false),
      normalMap: pbr.normalMap,
      roughnessMap: pbr.roughnessMap
    };
    if (kind === 'stone') {
      attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/stone/nor.webp?v=20');
      attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/stone/rough.webp?v=20');
    }
    texCache.set(key, out);
    return out;
  }

  /* Cottage plaster & roof shingle textures + PBR normal/roughness */
  function makeCottageTextures() {
    var key = 'cottage_tex';
    if (texCache.has(key)) return texCache.get(key);
    var rand = seededRand(404);

    // Warm weathered stucco plaster
    var wc = makeCanvas(256, 256), wctx = wc.getContext('2d');
    var wbc = makeCanvas(256, 256), wbctx = wbc.getContext('2d');
    wctx.fillStyle = '#ddd0b4';
    wctx.fillRect(0, 0, 256, 256);
    wbctx.fillStyle = '#808080';
    wbctx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 320; i++) {
      var col = rand() > 0.5 ? 'rgba(242,232,212,0.35)' : 'rgba(176,158,128,0.32)';
      var x = rand() * 256, y = rand() * 256, len = 14 + rand() * 24, th = 5 + rand() * 9, a = rand() * Math.PI;
      drawWrappedStroke(wctx, 256, 256, x, y, len, th, a, col);
      drawWrappedStroke(wbctx, 256, 256, x, y, len, th, a, rand() > 0.5 ? 'rgba(180,180,180,0.35)' : 'rgba(85,85,85,0.35)');
    }
    var wPbr = buildPBRMapsFromHeight(wbc, 2.0, 0.82, 0.96, 1, 1);

    // Scalloped terracotta / weathered cedar roof shingles
    var rc = makeCanvas(256, 256), rctx = rc.getContext('2d');
    var rbc = makeCanvas(256, 256), rbctx = rbc.getContext('2d');
    rctx.fillStyle = '#6b2c24';
    rctx.fillRect(0, 0, 256, 256);
    rbctx.fillStyle = '#606060';
    rbctx.fillRect(0, 0, 256, 256);
    var rows = 10, cols = 9;
    var sw = 256 / cols, sh = 256 / rows;
    for (var r = 0; r < rows; r++) {
      for (var c2 = -1; c2 <= cols; c2++) {
        var sx = c2 * sw + (r % 2) * sw * 0.5;
        var sy = r * sh;
        var tone = 0.72 + rand() * 0.34;
        var sCol = { r: 158 * tone, g: 68 * tone, b: 50 * tone };
        if (rand() < 0.16) sCol = mixRgb(sCol, { r: 74, g: 102, b: 56 }, 0.45);
        rctx.fillStyle = rgbStr(sCol);
        rctx.beginPath();
        rctx.roundRect ? rctx.roundRect(sx + 1, sy + 1, sw - 2, sh + 3, [2, 2, 10, 10]) : rctx.rect(sx + 1, sy + 1, sw - 2, sh + 2);
        rctx.fill();
        rctx.strokeStyle = 'rgba(34,14,10,0.58)';
        rctx.lineWidth = 1.6;
        rctx.stroke();

        rbctx.fillStyle = '#d4d4d4';
        rbctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 2);
      }
    }
    var rPbr = buildPBRMapsFromHeight(rbc, 3.0, 0.7, 0.94, 2, 2);

    var out = {
      wallMap: finalizeTex(wc, 2, 2, true),
      wallNormal: wPbr.normalMap,
      wallRough: wPbr.roughnessMap,
      roofMap: finalizeTex(rc, 2, 2, true),
      roofBump: finalizeTex(rbc, 2, 2, false),
      roofNormal: rPbr.normalMap,
      roofRough: rPbr.roughnessMap
    };
    attachPolyHavenImage(out.wallMap, 'assets/ph/tex4k/plaster/diff.webp?v=20');
    attachPolyHavenImage(out.wallNormal, 'assets/ph/tex4k/plaster/nor.webp?v=20');
    attachPolyHavenImage(out.wallRough, 'assets/ph/tex4k/plaster/rough.webp?v=20');
    attachPolyHavenImage(out.roofMap, 'assets/ph/tex4k/roof/diff.webp?v=20');
    attachPolyHavenImage(out.roofNormal, 'assets/ph/tex4k/roof/nor.webp?v=20');
    attachPolyHavenImage(out.roofRough, 'assets/ph/tex4k/roof/rough.webp?v=20');
    texCache.set(key, out);
    return out;
  }

  function makeStoneWallTextures(rx, ry) {
    var repX = rx || 2, repY = ry || 2;
    var key = 'stone_wall_' + repX + '_' + repY;
    if (texCache.has(key)) return texCache.get(key);
    var sc = makeCanvas(128, 128), sctx = sc.getContext('2d');
    var sbc = makeCanvas(128, 128), sbctx = sbc.getContext('2d');
    sctx.fillStyle = '#7b766c'; sctx.fillRect(0, 0, 128, 128);
    sbctx.fillStyle = '#787878'; sbctx.fillRect(0, 0, 128, 128);
    var rand = seededRand(901);
    for (var i = 0; i < 65; i++) {
      var bx = rand() * 128, by = rand() * 128, bw = 18 + rand() * 20, bh = 10 + rand() * 12;
      var t = 0.72 + rand() * 0.36;
      sctx.fillStyle = rgbStr({ r: 125 * t, g: 120 * t, b: 110 * t }, 0.85);
      sctx.fillRect(bx, by, bw, bh);
      sbctx.fillStyle = rand() > 0.5 ? 'rgba(200,200,200,0.45)' : 'rgba(65,65,65,0.45)';
      sbctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    }
    var pbr = buildPBRMapsFromHeight(sbc, 2.8, 0.7, 0.96, repX, repY);
    var out = {
      map: attachPolyHavenImage(finalizeTex(sc, repX, repY, true), 'assets/ph/tex4k/castle/diff.webp?v=20'),
      normalMap: attachPolyHavenImage(pbr.normalMap, 'assets/ph/tex4k/castle/nor.webp?v=20'),
      roughnessMap: attachPolyHavenImage(pbr.roughnessMap, 'assets/ph/tex4k/castle/rough.webp?v=20')
    };
    texCache.set(key, out);
    return out;
  }

  function makeRockTextures(rx, ry) {
    var repX = rx || 2, repY = ry || 2;
    var key = 'rock_face_' + repX + '_' + repY;
    if (texCache.has(key)) return texCache.get(key);
    var sc = makeCanvas(128, 128), sctx = sc.getContext('2d');
    var sbc = makeCanvas(128, 128), sbctx = sbc.getContext('2d');
    sctx.fillStyle = '#6f6c66'; sctx.fillRect(0, 0, 128, 128);
    sbctx.fillStyle = '#7a7a7a'; sbctx.fillRect(0, 0, 128, 128);
    var pbr = buildPBRMapsFromHeight(sbc, 2.8, 0.74, 0.96, repX, repY);
    var out = {
      map: attachPolyHavenImage(finalizeTex(sc, repX, repY, true), 'assets/ph/tex4k/stone/diff.webp?v=20'),
      normalMap: attachPolyHavenImage(pbr.normalMap, 'assets/ph/tex4k/stone/nor.webp?v=20'),
      roughnessMap: attachPolyHavenImage(pbr.roughnessMap, 'assets/ph/tex4k/stone/rough.webp?v=20')
    };
    texCache.set(key, out);
    return out;
  }

  function makeMossyRockTextures(rx, ry) {
    var repX = rx || 2, repY = ry || 2;
    var key = 'mossy_rock_' + repX + '_' + repY;
    if (texCache.has(key)) return texCache.get(key);
    var sc = makeCanvas(128, 128), sctx = sc.getContext('2d');
    var sbc = makeCanvas(128, 128), sbctx = sbc.getContext('2d');
    sctx.fillStyle = '#5c6954'; sctx.fillRect(0, 0, 128, 128);
    sbctx.fillStyle = '#7a7a7a'; sbctx.fillRect(0, 0, 128, 128);
    var pbr = buildPBRMapsFromHeight(sbc, 2.8, 0.74, 0.96, repX, repY);
    var out = {
      map: attachPolyHavenImage(finalizeTex(sc, repX, repY, true), 'assets/ph/tex4k/mossy_rock/diff.webp?v=21'),
      normalMap: attachPolyHavenImage(pbr.normalMap, 'assets/ph/tex4k/mossy_rock/nor.webp?v=21'),
      roughnessMap: attachPolyHavenImage(pbr.roughnessMap, 'assets/ph/tex4k/mossy_rock/rough.webp?v=21')
    };
    texCache.set(key, out);
    return out;
  }

  function makeSlateRoofTextures(rx, ry) {
    var repX = rx || 2, repY = ry || 2;
    var key = 'roof_slate_' + repX + '_' + repY;
    if (texCache.has(key)) return texCache.get(key);
    var sc = makeCanvas(128, 128), sctx = sc.getContext('2d');
    var sbc = makeCanvas(128, 128), sbctx = sbc.getContext('2d');
    sctx.fillStyle = '#434b57'; sctx.fillRect(0, 0, 128, 128);
    sbctx.fillStyle = '#7a7a7a'; sbctx.fillRect(0, 0, 128, 128);
    var pbr = buildPBRMapsFromHeight(sbc, 3.0, 0.65, 0.92, repX, repY);
    var out = {
      map: attachPolyHavenImage(finalizeTex(sc, repX, repY, true), 'assets/ph/tex4k/roof_slate/diff.webp?v=21'),
      normalMap: attachPolyHavenImage(pbr.normalMap, 'assets/ph/tex4k/roof_slate/nor.webp?v=21'),
      roughnessMap: attachPolyHavenImage(pbr.roughnessMap, 'assets/ph/tex4k/roof_slate/rough.webp?v=21')
    };
    texCache.set(key, out);
    return out;
  }

  function applyTextureAnisotropy(aniso) {
    var val = Math.max(1, Math.min(16, aniso || 8));
    texCache.forEach(function (entry) {
      if (!entry) return;
      if (entry.isTexture) { entry.anisotropy = val; entry.needsUpdate = true; return; }
      Object.keys(entry).forEach(function (k) {
        var t = entry[k];
        if (t && t.isTexture) { t.anisotropy = val; t.needsUpdate = true; }
      });
    });
  }

  function makeTimberTextures(rx, ry) {
    var repX = rx || 1, repY = ry || 2;
    var key = 'timber_' + repX + '_' + repY;
    if (texCache.has(key)) return texCache.get(key);
    var tc = makeCanvas(128, 128), tctx = tc.getContext('2d');
    var tbc = makeCanvas(128, 128), tbctx = tbc.getContext('2d');
    tctx.fillStyle = '#5c4129'; tctx.fillRect(0, 0, 128, 128);
    tbctx.fillStyle = '#787878'; tbctx.fillRect(0, 0, 128, 128);
    var rand = seededRand(902);
    for (var i = 0; i < 60; i++) {
      var x = rand() * 128;
      tctx.fillStyle = rand() > 0.5 ? 'rgba(42,26,12,0.45)' : 'rgba(130,92,58,0.3)';
      tctx.fillRect(x, 0, 2 + rand() * 4, 128);
      tbctx.fillStyle = rand() > 0.5 ? '#555555' : '#9c9c9c';
      tbctx.fillRect(x, 0, 2 + rand() * 3, 128);
    }
    var pbr = buildPBRMapsFromHeight(tbc, 2.5, 0.72, 0.94, repX, repY);
    var out = {
      map: attachPolyHavenImage(finalizeTex(tc, repX, repY, true), 'assets/ph/tex4k/timber/diff.webp?v=20'),
      normalMap: attachPolyHavenImage(pbr.normalMap, 'assets/ph/tex4k/timber/nor.webp?v=20'),
      roughnessMap: attachPolyHavenImage(pbr.roughnessMap, 'assets/ph/tex4k/timber/rough.webp?v=20')
    };
    texCache.set(key, out);
    return out;
  }

  /* Damascus steel sword & oak heraldic shield PBR maps (enhanced with 4K Poly Haven metal_plate PBR) */
  function makeGearTextures() {
    var key = 'gear_tex';
    if (texCache.has(key)) return texCache.get(key);

    // Sword steel brushed Damascus swirls + height map for brushed metal roughness/normals
    var sc = makeCanvas(128, 256), sctx = sc.getContext('2d');
    var sbc = makeCanvas(128, 256), sbctx = sbc.getContext('2d');
    var sg = sctx.createLinearGradient(0, 0, 128, 0);
    sg.addColorStop(0, '#bfc9d8');
    sg.addColorStop(0.45, '#eef4ff');
    sg.addColorStop(0.5, '#7e90a8');
    sg.addColorStop(0.55, '#e8f0fc');
    sg.addColorStop(1, '#b6c2d2');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 256);
    sbctx.fillStyle = '#b4b4b4';
    sbctx.fillRect(0, 0, 128, 256);
    for (var i = 0; i < 75; i++) {
      sctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(92,108,132,0.09)';
      sctx.lineWidth = 1.4;
      sctx.beginPath();
      var y = (i / 75) * 256;
      sctx.moveTo(0, y);
      sctx.bezierCurveTo(42, y - 10, 86, y + 10, 128, y);
      sctx.stroke();

      sbctx.strokeStyle = i % 2 === 0 ? 'rgba(210,210,210,0.18)' : 'rgba(130,130,130,0.18)';
      sbctx.lineWidth = 1.2;
      sbctx.beginPath();
      sbctx.moveTo(0, y);
      sbctx.bezierCurveTo(42, y - 10, 86, y + 10, 128, y);
      sbctx.stroke();
    }
    var bPbr = buildPBRMapsFromHeight(sbc, 0.85, 0.22, 0.42, 1, 1);

    // Wood-grain heraldic shield face + height
    var shc = makeCanvas(256, 256), shctx = shc.getContext('2d');
    var shbc = makeCanvas(256, 256), shbctx = shbc.getContext('2d');
    shctx.fillStyle = '#7c4f28';
    shctx.fillRect(0, 0, 256, 256);
    shbctx.fillStyle = '#787878';
    shbctx.fillRect(0, 0, 256, 256);
    var rand = seededRand(818);
    for (var j = 0; j < 180; j++) {
      var sx = rand() * 256, sy = rand() * 256, slen = 40 + rand() * 60, sth = 3 + rand() * 5;
      var dark = rand() > 0.5;
      drawWrappedStroke(shctx, 256, 256, sx, sy, slen, sth, Math.PI * 0.5, dark ? 'rgba(48,28,12,0.42)' : 'rgba(154,106,62,0.3)');
      drawWrappedStroke(shbctx, 256, 256, sx, sy, slen, sth, Math.PI * 0.5, dark ? 'rgba(55,55,55,0.4)' : 'rgba(185,185,185,0.35)');
    }
    shctx.strokeStyle = 'rgba(218, 174, 68, 0.65)';
    shctx.lineWidth = 10;
    shctx.beginPath();
    shctx.arc(128, 128, 76, 0, Math.PI * 2);
    shctx.stroke();
    var shPbr = buildPBRMapsFromHeight(shbc, 2.4, 0.55, 0.88, 1, 1);

    var out = {
      bladeMap: attachPolyHavenImage(finalizeTex(sc, 1, 1, true), 'assets/ph/tex4k/metal/diff.webp?v=20'),
      bladeNormal: attachPolyHavenImage(bPbr.normalMap, 'assets/ph/tex4k/metal/nor.webp?v=20'),
      bladeRough: attachPolyHavenImage(bPbr.roughnessMap, 'assets/ph/tex4k/metal/rough.webp?v=20'),
      shieldMap: finalizeTex(shc, 1, 1, true),
      shieldNormal: shPbr.normalMap,
      shieldRough: shPbr.roughnessMap
    };
    texCache.set(key, out);
    return out;
  }

  /* Alpha-cutout painterly grass tuft sprite texture (for InstancedMesh ground dressing) */
  function makeGrassTuftTexture(groundHex, accentHex) {
    var key = 'grasstuft_' + groundHex + '_' + (accentHex || '');
    if (texCache.has(key)) return texCache.get(key);
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    var base = hexToRgb(groundHex);
    var acc = hexToRgb(accentHex || '#ffe066');
    var rand = seededRand(212 + base.g);

    ctx.clearRect(0, 0, 128, 128);
    for (var i = 0; i < 11; i++) {
      var bx = 26 + (i / 10) * 76 + (rand() - 0.5) * 8;
      var tipX = bx + (bx - 64) * 0.45 + (rand() - 0.5) * 16;
      var tipY = 18 + rand() * 36;
      var col = shiftRgb(base, 0.9 + rand() * 0.48, 14);
      var grad = ctx.createLinearGradient(bx, 126, tipX, tipY);
      grad.addColorStop(0, rgbStr(shiftRgb(base, 0.55)));
      grad.addColorStop(0.65, rgbStr(col));
      grad.addColorStop(1, rgbStr(shiftRgb(col, 1.25, 16)));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - 5, 128);
      ctx.quadraticCurveTo((bx + tipX) * 0.5 - 3, (128 + tipY) * 0.5, tipX, tipY);
      ctx.quadraticCurveTo((bx + tipX) * 0.5 + 4, (128 + tipY) * 0.5, bx + 5, 128);
      ctx.closePath();
      ctx.fill();
    }
    // Occasional tiny blossom
    if (rand() > 0.3) {
      for (var f = 0; f < 2; f++) {
        var fx = 42 + rand() * 44, fy = 34 + rand() * 32;
        ctx.fillStyle = rgbStr(mixRgb(acc, { r: 255, g: 255, b: 255 }, 0.25), 0.95);
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    var tex = finalizeTex(c, 0, 0, true);
    texCache.set(key, tex);
    return tex;
  }

  /* Photorealistic Poly Haven Equirectangular Sky Dome tailored per realm */
  function buildSkyDome(realm) {
    var skyGroup = new THREE.Group();
    var c = makeCanvas(512, 256);
    var ctx = c.getContext('2d');
    var sky = hexToRgb(realm.sky);
    var fog = hexToRgb(realm.fog);
    var acc = hexToRgb(realm.accent);
    var rand = seededRand(613 + realm.id * 41);

    var zenith = shiftRgb(sky, 0.72);
    var horizon = mixRgb(fog, { r: 255, g: 244, b: 224 }, realm.id >= 6 ? 0.1 : 0.22);
    var grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.00, rgbStr(zenith));
    grad.addColorStop(0.45, rgbStr(sky));
    grad.addColorStop(0.75, rgbStr(fog));
    grad.addColorStop(1.00, rgbStr(horizon));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Painterly watercolor cloud bands & wisps
    for (var i = 0; i < 48; i++) {
      var cx = rand() * 512;
      var cy = 52 + rand() * 88;
      var cw = 26 + rand() * 68;
      var ch = 8 + rand() * 16;
      var cloudCol = realm.id >= 7 ? mixRgb(acc, { r: 220, g: 230, b: 255 }, 0.65) : { r: 255, g: 249, b: 238 };
      var cg = ctx.createRadialGradient(cx, cy - ch * 0.2, 2, cx, cy, cw);
      cg.addColorStop(0, rgbStr(cloudCol, 0.44));
      cg.addColorStop(0.6, rgbStr(mixRgb(cloudCol, fog, 0.35), 0.2));
      cg.addColorStop(1, rgbStr(cloudCol, 0));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stars for dark/astral realms (4, 6, 7, 8, 9)
    if (realm.id >= 6 || realm.id === 4) {
      for (var st = 0; st < 110; st++) {
        ctx.fillStyle = st % 4 === 0 ? rgbStr(acc, 0.8) : 'rgba(255,250,235,0.75)';
        ctx.beginPath();
        ctx.arc(rand() * 512, rand() * 130, 0.7 + rand() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    var skyTex = finalizeTex(c, 0, 0, true);
    skyTex.minFilter = THREE.LinearFilter;
    skyTex.magFilter = THREE.LinearFilter;
    skyTex.generateMipmaps = false;
    var skyMapByRealm = {
      0: 'assets/ph/sky4k/day.webp?v=20',       // Poly Haven 4K: meadow_2 (Fields & Countryside)
      1: 'assets/ph/sky4k/forest.webp?v=20',    // Poly Haven 4K: alps_field (Forest & Woodland)
      2: 'assets/ph/sky4k/desert.webp?v=20',    // Poly Haven 4K: goegap (Desert & Arid)
      3: 'assets/ph/sky4k/dawn.webp?v=20',      // Poly Haven 4K: kiara_1_dawn (Mountains & Hills)
      4: 'assets/ph/sky4k/volcano.webp?v=20',   // Poly Haven 4K: the_sky_is_on_fire (Volcanic Dusk)
      5: 'assets/ph/sky4k/overcast.webp?v=20',  // Poly Haven 4K: overcast_soil_puresky (Coast & Marsh)
      6: 'assets/ph/sky4k/night.webp?v=20',     // Poly Haven 4K: satara_night (Starry Night)
      7: 'assets/ph/sky4k/storm.webp?v=20',     // Poly Haven 4K: kloofendal_48d_partly_cloudy_puresky (Stormy Crags)
      8: 'assets/ph/sky4k/sunset.webp?v=20',    // Poly Haven 4K: kloppenheim_02 (Twilight Rift)
      9: 'assets/ph/sky4k/night.webp?v=20'      // Poly Haven 4K: satara_night (Astral Sky)
    };
    attachPolyHavenImage(skyTex, skyMapByRealm[realm.id] || 'assets/ph/sky4k/day.webp?v=20');
    var domeMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false });
    var dome = new THREE.Mesh(
      new THREE.SphereGeometry(1500, 48, 32),
      domeMat
    );
    skyGroup.add(dome);

    // Secondary 4K Poly Haven Starry Night HDRI dome for seamless day -> night transition
    var nightTex = finalizeTex(c, 0, 0, true);
    nightTex.minFilter = THREE.LinearFilter;
    nightTex.magFilter = THREE.LinearFilter;
    nightTex.generateMipmaps = false;
    attachPolyHavenImage(nightTex, 'assets/ph/sky4k/night.webp?v=20');
    var nightMat = new THREE.MeshBasicMaterial({
      map: nightTex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      transparent: true,
      opacity: (realm.id === 6 || realm.id === 9) ? 0.0 : 0.0
    });
    var nightDome = new THREE.Mesh(
      new THREE.SphereGeometry(1470, 40, 26),
      nightMat
    );
    nightDome.visible = false;
    skyGroup.add(nightDome);

    // Painted glowing celestial sun/moon halo
    var orbC = makeCanvas(128, 128);
    var octx = orbC.getContext('2d');
    var og = octx.createRadialGradient(64, 64, 6, 64, 64, 62);
    og.addColorStop(0, '#fffef2');
    og.addColorStop(0.28, rgbStr(mixRgb(acc, { r: 255, g: 245, b: 200 }, 0.6), 0.92));
    og.addColorStop(0.65, rgbStr(acc, 0.28));
    og.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = og;
    octx.fillRect(0, 0, 128, 128);
    var orbMat = new THREE.SpriteMaterial({
      map: finalizeTex(orbC, 0, 0, true),
      transparent: true,
      opacity: realm.id <= 3 ? 0.32 : 0.85,
      fog: false,
      depthWrite: false
    });
    var sunSprite = new THREE.Sprite(orbMat);
    sunSprite.position.set(580, 440, -720);
    sunSprite.scale.set(220, 220, 1);
    skyGroup.add(sunSprite);

    skyGroup.userData.setNightBlend = function (nf) {
      var blend = Math.max(0, Math.min(1, nf || 0));
      if (realm.id === 6 || realm.id === 9) {
        nightDome.visible = false;
        domeMat.color.setRGB(1 - blend * 0.12, 1 - blend * 0.1, 1);
      } else {
        nightDome.visible = blend > 0.03;
        nightMat.opacity = blend * 0.92;
        var dayDim = 1 - blend * 0.42;
        domeMat.color.setRGB(dayDim, dayDim, Math.min(1, dayDim + blend * 0.1));
      }
      orbMat.opacity = (realm.id <= 3 ? 0.32 : 0.85) * (1 - blend * 0.65);
    };

    return skyGroup;
  }

  /* Soft radial glow sprite for lanterns, fires, healing wisps, runes */
  function makeGlowSpriteTexture(hexColor) {
    var key = 'glow_' + hexColor;
    if (texCache.has(key)) return texCache.get(key);
    var c = makeCanvas(64, 64);
    var ctx = c.getContext('2d');
    var col = hexToRgb(hexColor);
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,245,1)');
    g.addColorStop(0.35, rgbStr(col, 0.78));
    g.addColorStop(0.75, rgbStr(col, 0.2));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = finalizeTex(c, 0, 0, true);
    texCache.set(key, tex);
    return tex;
  }

  /* Animated painterly rune portal vortex canvas texture */
  function makePortalVortexTexture(accentHex) {
    var key = 'vortex_' + accentHex;
    if (texCache.has(key)) return texCache.get(key);
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    var acc = hexToRgb(accentHex);
    var core = mixRgb(acc, { r: 255, g: 252, b: 235 }, 0.75);
    var deep = shiftRgb(acc, 0.35);

    var rg = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    rg.addColorStop(0, rgbStr(core, 0.98));
    rg.addColorStop(0.42, rgbStr(acc, 0.85));
    rg.addColorStop(0.78, rgbStr(deep, 0.65));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 256, 256);

    for (var arm = 0; arm < 5; arm++) {
      ctx.beginPath();
      for (var i = 0; i < 48; i++) {
        var a = (arm * Math.PI * 2) / 5 + i * 0.14;
        var r = i * 2.4;
        var px = 128 + Math.cos(a) * r;
        var py = 128 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = arm % 2 === 0 ? rgbStr(core, 0.65) : rgbStr(acc, 0.55);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    var tex = finalizeTex(c, 0, 0, true);
    texCache.set(key, tex);
    return tex;
  }

  /* Crisp alpha-cutout tree branch & individual leaves texture for airy realistic trees */
  function makeLeafBranchAlphaTexture(hexColor, accentColor) {
    var key = 'leaf_alpha_' + hexColor + '_' + (accentColor || '');
    if (texCache.has(key)) return texCache.get(key);
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var base = hexToRgb(hexColor);
    var acc = hexToRgb(accentColor || '#e8e0c8');
    var rand = seededRand(1107 + base.r * 3 + base.g * 7);

    ctx.clearRect(0, 0, size, size);

    // Subtle dark woody twigs radiating from center
    ctx.strokeStyle = 'rgba(54, 38, 24, 0.9)';
    ctx.lineCap = 'round';
    for (var tw = 0; tw < 7; tw++) {
      var ta = (tw / 7) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.quadraticCurveTo(128 + Math.cos(ta + 0.25) * 42, 128 + Math.sin(ta + 0.25) * 42, 128 + Math.cos(ta) * 86, 128 + Math.sin(ta) * 86);
      ctx.stroke();
    }

    // 72 overlapping pointed leaves with shadow-to-sunlight gradient
    for (var i = 0; i < 72; i++) {
      var rad = 14 + Math.pow(rand(), 0.7) * 92;
      var ang = rand() * Math.PI * 2;
      var lx = 128 + Math.cos(ang) * rad;
      var ly = 128 + Math.sin(ang) * rad;
      var lLen = 13 + rand() * 14;
      var lWid = 5.5 + rand() * 5.5;
      var lRot = ang + (rand() - 0.5) * 0.9;
      var sunFactor = 0.72 + (1 - ly / size) * 0.42 + (rand() - 0.5) * 0.16;
      var col = shiftRgb(base, sunFactor, sunFactor > 1.0 ? 8 : 0);
      if (rand() < 0.08) col = mixRgb(col, acc, 0.28);

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lRot);
      ctx.fillStyle = rgbStr(col, 1);
      ctx.beginPath();
      ctx.moveTo(-lLen, 0);
      ctx.quadraticCurveTo(0, -lWid, lLen, 0);
      ctx.quadraticCurveTo(0, lWid, -lLen, 0);
      ctx.fill();
      ctx.strokeStyle = rgbStr(shiftRgb(col, 0.68), 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-lLen * 0.7, 0);
      ctx.lineTo(lLen * 0.65, 0);
      ctx.stroke();
      ctx.restore();
    }

    var tex = finalizeTex(c, 0, 0, true);
    texCache.set(key, tex);
    return tex;
  }

  /* Feathered country dirt road with wagon ruts, pebbles, and PBR normal/roughness maps */
  function makeDirtRoadTextures(realm) {
    var key = 'road_' + (realm ? realm.id : 0);
    if (texCache.has(key)) return texCache.get(key);
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');
    var rand = seededRand(1409 + (realm ? realm.id * 19 : 0));

    var base = realm && realm.id >= 4 ? hexToRgb(realm.groundAlt || '#6a5b4a') : { r: 158, g: 130, b: 92 };
    var mid = shiftRgb(base, 0.85);
    var edge = shiftRgb(base, 0.64);

    // Horizontal gradient with transparent feathered edges so road blends seamlessly into meadow grass
    var g = ctx.createLinearGradient(0, 0, size, 0);
    g.addColorStop(0.00, rgbStr(edge, 0));
    g.addColorStop(0.14, rgbStr(edge, 0.78));
    g.addColorStop(0.28, rgbStr(base, 0.96));
    g.addColorStop(0.50, rgbStr(mid, 0.98));
    g.addColorStop(0.72, rgbStr(base, 0.96));
    g.addColorStop(0.86, rgbStr(edge, 0.78));
    g.addColorStop(1.00, rgbStr(edge, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, size, size);

    // Subtle wagon ruts along u = 0.34 and 0.66
    [size * 0.34, size * 0.66].forEach(function (rx) {
      ctx.fillStyle = rgbStr(shiftRgb(base, 0.74), 0.38);
      ctx.fillRect(rx - 10, 0, 20, size);
      bctx.fillStyle = '#585858';
      bctx.fillRect(rx - 9, 0, 18, size);
    });

    // Pebbles & organic soil grit
    for (var i = 0; i < 320; i++) {
      var px = 36 + rand() * (size - 72);
      var py = rand() * size;
      var pr = 1.5 + rand() * 3.5;
      var col = rand() > 0.5 ? shiftRgb(base, 1.18, 8) : shiftRgb(base, 0.68);
      ctx.fillStyle = rgbStr(col, 0.55);
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.2, pr * 0.85, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = rand() > 0.5 ? 'rgba(220,220,220,0.4)' : 'rgba(65,65,65,0.4)';
      bctx.beginPath();
      bctx.arc(px, py, pr, 0, Math.PI * 2);
      bctx.fill();
    }

    var pbr = buildPBRMapsFromHeight(bc, 2.5, 0.76, 0.96, 1, 10);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 10);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    tex.needsUpdate = true;

    var out = {
      map: tex,
      normalMap: pbr.normalMap,
      roughnessMap: pbr.roughnessMap
    };
    attachPolyHavenTiledMask(out.map, makeCanvas(1024, 1024), 'assets/ph/tex4k/dirt/diff.webp?v=20', 1, 1, function (tctx, w, h) {
      tctx.save();
      tctx.globalCompositeOperation = 'destination-in';
      var fg = tctx.createLinearGradient(0, 0, w, 0);
      fg.addColorStop(0.00, 'rgba(255,255,255,0)');
      fg.addColorStop(0.16, 'rgba(255,255,255,0.82)');
      fg.addColorStop(0.30, 'rgba(255,255,255,1)');
      fg.addColorStop(0.70, 'rgba(255,255,255,1)');
      fg.addColorStop(0.84, 'rgba(255,255,255,0.82)');
      fg.addColorStop(1.00, 'rgba(255,255,255,0)');
      tctx.fillStyle = fg;
      tctx.fillRect(0, 0, w, h);
      tctx.restore();
    });
    attachPolyHavenImage(out.normalMap, 'assets/ph/tex4k/dirt/nor.webp?v=20');
    attachPolyHavenImage(out.roughnessMap, 'assets/ph/tex4k/dirt/rough.webp?v=20');
    texCache.set(key, out);
    return out;
  }

  /* Seamless animated water ripple normal map */
  function makeWaterNormalMap() {
    var key = 'water_normal';
    if (texCache.has(key)) return texCache.get(key);
    var size = 256;
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');
    var img = bctx.createImageData(size, size);
    var d = img.data;
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var u = (x / size) * Math.PI * 2;
        var v = (y / size) * Math.PI * 2;
        var h = Math.sin(u * 4 + v * 2) * 0.35 + Math.cos(u * 3 - v * 5) * 0.3 + Math.sin(u * 7 + v * 6) * 0.2 + Math.cos(u * 11 - v * 9) * 0.15;
        var val = Math.max(0, Math.min(255, Math.round((h * 0.5 + 0.5) * 255)));
        var idx = (y * size + x) * 4;
        d[idx] = d[idx + 1] = d[idx + 2] = val;
        d[idx + 3] = 255;
      }
    }
    bctx.putImageData(img, 0, 0);
    var pbr = buildPBRMapsFromHeight(bc, 1.4, 0.05, 0.15, 5, 5);
    texCache.set(key, pbr.normalMap);
    return pbr.normalMap;
  }

  var portraitCache = new Map();
  function makeMonsterPortraitDataUrl(archId, colorHex, isBoss) {
    var key = String(archId || 'beast') + '|' + String(colorHex || '#7a8a78') + '|' + (isBoss ? '1' : '0');
    if (portraitCache.has(key)) return portraitCache.get(key);
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var ctx = c.getContext('2d');
    var col = new THREE.Color(colorHex || '#7a8a78');
    var rgb = Math.round(col.r * 255) + ',' + Math.round(col.g * 255) + ',' + Math.round(col.b * 255);
    var dark = Math.round(col.r * 95) + ',' + Math.round(col.g * 95) + ',' + Math.round(col.b * 95);
    var light = Math.min(255, Math.round(col.r * 255 + 68)) + ',' + Math.min(255, Math.round(col.g * 255 + 68)) + ',' + Math.min(255, Math.round(col.b * 255 + 68));

    var bg = ctx.createRadialGradient(64, 54, 10, 64, 64, 74);
    bg.addColorStop(0, isBoss ? 'rgba(218,74,42,0.52)' : 'rgba(' + rgb + ',0.38)');
    bg.addColorStop(0.62, 'rgba(18,22,30,0.94)');
    bg.addColorStop(1, '#090b10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 128);

    // Painterly aura rings
    ctx.strokeStyle = isBoss ? 'rgba(255,190,90,0.34)' : 'rgba(' + light + ',0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.stroke();

    var a = String(archId || '').toLowerCase();
    ctx.save();
    ctx.translate(64, 70);

    // Body / shoulders base silhouette
    var bodyGrad = ctx.createLinearGradient(-34, -46, 36, 44);
    bodyGrad.addColorStop(0, 'rgb(' + light + ')');
    bodyGrad.addColorStop(0.5, 'rgb(' + rgb + ')');
    bodyGrad.addColorStop(1, 'rgb(' + dark + ')');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = 'rgba(10,12,16,0.9)';
    ctx.lineWidth = 2.5;

    if (a.indexOf('dragon') === 0 || a === 'wyvern' || a === 'chimera') {
      // Unmistakable Dragon Wings, Horned Snout, Fangs & Elemental Throat Glow
      for (var ws = -1; ws <= 1; ws += 2) {
        ctx.beginPath();
        ctx.moveTo(ws * 10, -4);
        ctx.quadraticCurveTo(ws * 46, -48, ws * 58, -14);
        ctx.lineTo(ws * 48, 8);
        ctx.lineTo(ws * 34, 2);
        ctx.lineTo(ws * 24, 16);
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + dark + ',0.92)';
        ctx.fill(); ctx.stroke();
      }
      // Muscular sinuous neck + armored belly plates
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-22, 42); ctx.quadraticCurveTo(-18, 2, -14, -18);
      ctx.lineTo(14, -18); ctx.quadraticCurveTo(18, 2, 22, 42);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Swept draconic horns (4 horns for Elder Dragon)
      var hCnt = (a === 'dragon_elder' || a === 'chimera') ? 2 : 1;
      for (var hs = -1; hs <= 1; hs += 2) {
        for (var hc = 0; hc < hCnt; hc++) {
          ctx.beginPath();
          ctx.moveTo(hs * (8 + hc * 6), -26 + hc * 4);
          ctx.quadraticCurveTo(hs * (32 + hc * 10), -52 + hc * 6, hs * (22 + hc * 14), -58 + hc * 12);
          ctx.lineTo(hs * (14 + hc * 5), -22 + hc * 4);
          ctx.closePath();
          ctx.fillStyle = a === 'dragon_frost' ? '#bae6fd' : (a === 'dragon_solar' ? '#fef08a' : '#e5dcc5');
          ctx.fill(); ctx.stroke();
        }
      }
      // Sculpted Dragon Cranium + Snout + Fangs
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-18, -26); ctx.lineTo(18, -26); ctx.lineTo(13, 4); ctx.lineTo(7, 16);
      ctx.lineTo(-7, 16); ctx.lineTo(-13, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Fangs & Nostrils
      ctx.fillStyle = '#fff9eb';
      ctx.beginPath();
      ctx.moveTo(-8, 12); ctx.lineTo(-5, 22); ctx.lineTo(-2, 12);
      ctx.moveTo(8, 12); ctx.lineTo(5, 22); ctx.lineTo(2, 12);
      ctx.fill();
      ctx.fillStyle = '#0c0a12';
      ctx.beginPath(); ctx.arc(-4, 7, 1.8, 0, Math.PI * 2); ctx.arc(4, 7, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (a === 'spider') {
      for (var s = -1; s <= 1; s += 2) {
        for (var k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(s * 10, -4 + k * 5);
          ctx.quadraticCurveTo(s * (32 + k * 5), -26 + k * 12, s * (46 - k * 3), 12 + k * 8);
          ctx.strokeStyle = 'rgb(' + dark + ')';
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }
      ctx.fillStyle = bodyGrad;
      ctx.beginPath(); ctx.ellipse(0, -14, 18, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 10, 13, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (a === 'minotaur' || a === 'abyssal' || a === 'gargoyle') {
      if (a === 'gargoyle') {
        for (var gs = -1; gs <= 1; gs += 2) {
          ctx.beginPath();
          ctx.moveTo(gs * 12, -2); ctx.lineTo(gs * 50, -34); ctx.lineTo(gs * 44, 10); ctx.lineTo(gs * 16, 12); ctx.closePath();
          ctx.fillStyle = 'rgb(' + dark + ')'; ctx.fill(); ctx.stroke();
        }
      }
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-28, 36); ctx.quadraticCurveTo(-30, -18, -16, -26);
      ctx.lineTo(16, -26); ctx.quadraticCurveTo(30, -18, 28, 36); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Curved bull/demon horns
      for (var ms = -1; ms <= 1; ms += 2) {
        ctx.beginPath();
        ctx.moveTo(ms * 12, -24);
        ctx.quadraticCurveTo(ms * 38, -22, ms * 34, -48);
        ctx.quadraticCurveTo(ms * 26, -34, ms * 14, -18);
        ctx.closePath(); ctx.fillStyle = '#e6dcc5'; ctx.fill(); ctx.stroke();
      }
    } else if (a === 'wolf' || a === 'werewolf' || a === 'boar') {
      ctx.beginPath();
      ctx.moveTo(-26, 34);
      ctx.quadraticCurveTo(-30, -14, -18, -38);
      ctx.lineTo(-6, -20); ctx.lineTo(6, -20);
      ctx.lineTo(18, -38);
      ctx.quadraticCurveTo(30, -14, 26, 34);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Snout ridge
      ctx.fillStyle = 'rgb(' + dark + ')';
      ctx.beginPath(); ctx.ellipse(0, 4, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
      if (a === 'boar') {
        ctx.fillStyle = '#efe2be';
        ctx.beginPath(); ctx.moveTo(-12, 8); ctx.quadraticCurveTo(-26, 4, -22, -10); ctx.lineTo(-8, 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(12, 8); ctx.quadraticCurveTo(26, 4, 22, -10); ctx.lineTo(8, 2); ctx.fill();
      }
    } else if (a === 'treant') {
      ctx.beginPath();
      ctx.moveTo(-22, 34); ctx.lineTo(-16, -20); ctx.lineTo(-36, -42); ctx.lineTo(-14, -30);
      ctx.lineTo(-4, -50); ctx.lineTo(6, -30); ctx.lineTo(34, -44); ctx.lineTo(16, -20); ctx.lineTo(22, 34);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(72,158,64,0.85)';
      ctx.beginPath(); ctx.arc(-26, -36, 13, 0, Math.PI * 2); ctx.arc(26, -38, 13, 0, Math.PI * 2); ctx.arc(0, -44, 15, 0, Math.PI * 2); ctx.fill();
    } else if (a === 'skeleton') {
      ctx.beginPath(); ctx.arc(0, -16, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.lineTo(22, 34); ctx.lineTo(-22, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#121318';
      ctx.fillRect(-10, -2, 20, 6);
    } else {
      // Bipedal / heavy brute (golem, orc, goblin)
      ctx.beginPath();
      ctx.moveTo(-30, 34); ctx.quadraticCurveTo(-34, -14, -18, -28);
      ctx.arc(0, -22, 16, Math.PI, 0);
      ctx.quadraticCurveTo(34, -14, 30, 34);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (a === 'goblin') {
        ctx.beginPath(); ctx.moveTo(-14, -22); ctx.lineTo(-36, -30); ctx.lineTo(-14, -14); ctx.fill();
        ctx.beginPath(); ctx.moveTo(14, -22); ctx.lineTo(36, -30); ctx.lineTo(14, -14); ctx.fill();
      }
    }

    // Glowing eyes
    var eyeColor = isBoss ? '#ff3c2e' : (a === 'dragon_frost' || a === 'dragon_undead' || a === 'skeleton' ? '#6be8ff' : (a === 'dragon_venom' || a === 'treant' || a === 'spider' ? '#92ff48' : (a === 'dragon_shadow' ? '#d946ef' : '#ffd24a')));
    ctx.fillStyle = eyeColor;
    ctx.shadowColor = eyeColor;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    if (a === 'spider') {
      ctx.arc(-6, 6, 3, 0, Math.PI * 2); ctx.arc(6, 6, 3, 0, Math.PI * 2);
      ctx.arc(-11, 1, 2, 0, Math.PI * 2); ctx.arc(11, 1, 2, 0, Math.PI * 2);
    } else {
      ctx.ellipse(-7, -15, 4.2, 2.5, 0.28, 0, Math.PI * 2);
      ctx.ellipse(7, -15, 4.2, 2.5, -0.28, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.shadowBlur = 0;

    if (isBoss) {
      ctx.fillStyle = '#f6c95b';
      ctx.beginPath();
      ctx.moveTo(-14, -36); ctx.lineTo(-18, -50); ctx.lineTo(-6, -42); ctx.lineTo(0, -54); ctx.lineTo(6, -42); ctx.lineTo(18, -50); ctx.lineTo(14, -36);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Frame border
    ctx.strokeStyle = isBoss ? '#e59f3c' : '#63563c';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);

    var url = c.toDataURL('image/png');
    portraitCache.set(key, url);
    return url;
  }

  global.PainterlyArt = {
    makePainterlyGradient: makePainterlyGradient,
    makeTerrainTextures: makeTerrainTextures,
    makePlazaTexture: makePlazaTexture,
    makeBarkTexture: makeBarkTexture,
    makeFoliageTexture: makeFoliageTexture,
    makeLeafBranchAlphaTexture: makeLeafBranchAlphaTexture,
    makeDirtRoadTextures: makeDirtRoadTextures,
    makeWaterNormalMap: makeWaterNormalMap,
    makeStoneWallTextures: makeStoneWallTextures,
    makeRockTextures: makeRockTextures,
    makeMossyRockTextures: makeMossyRockTextures,
    makeSlateRoofTextures: makeSlateRoofTextures,
    applyTextureAnisotropy: applyTextureAnisotropy,
    makeTimberTextures: makeTimberTextures,
    makeCreatureTexture: makeCreatureTexture,
    makeCottageTextures: makeCottageTextures,
    makeGearTextures: makeGearTextures,
    makeGrassTuftTexture: makeGrassTuftTexture,
    buildSkyDome: buildSkyDome,
    makeGlowSpriteTexture: makeGlowSpriteTexture,
    makePortalVortexTexture: makePortalVortexTexture,
    makeMonsterPortraitDataUrl: makeMonsterPortraitDataUrl
  };
})(window);
