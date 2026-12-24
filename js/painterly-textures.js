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
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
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

    // High-frequency pixel-level soil/grass micro-grain for crisp close-up realism
    var img = ctx.getImageData(0, 0, size, size);
    var bImg = bctx.getImageData(0, 0, size, size);
    var d = img.data, bd = bImg.data;
    for (var p = 0; p < d.length; p += 4) {
      var n = (rand() - 0.5) * 26;
      d[p] = Math.max(0, Math.min(255, d[p] * 0.88 + n));
      d[p + 1] = Math.max(0, Math.min(255, d[p + 1] * 0.88 + n));
      d[p + 2] = Math.max(0, Math.min(255, d[p + 2] * 0.86 + n));
      var bn = Math.max(0, Math.min(255, bd[p] + n * 1.4));
      bd[p] = bd[p + 1] = bd[p + 2] = bn;
    }
    ctx.putImageData(img, 0, 0);
    bctx.putImageData(bImg, 0, 0);

    var out = {
      map: finalizeTex(c, 36, 36, true),
      bumpMap: finalizeTex(bc, 36, 36, false)
    };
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
    grad.addColorStop(0, '#7a6f5d');
    grad.addColorStop(0.78, '#665d4c');
    grad.addColorStop(0.94, '#4d663c');
    grad.addColorStop(1, 'rgba(77,102,60,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#555555';
    bctx.fillRect(0, 0, size, size);

    // Concentric rings of hand-painted organic cobblestones
    var rings = 9;
    for (var r = 1; r <= rings; r++) {
      var rad = (r / (rings + 0.5)) * 238;
      var stones = Math.max(8, Math.round(r * 7.5));
      for (var s = 0; s < stones; s++) {
        var ang = (s / stones) * Math.PI * 2 + (r % 2) * 0.15 + (rand() - 0.5) * 0.05;
        var sx = 256 + Math.cos(ang) * rad;
        var sy = 256 + Math.sin(ang) * rad;
        var sw = 13 + rand() * 7;
        var sh = 9 + rand() * 5;
        var tone = 0.85 + rand() * 0.3;
        var stoneCol = { r: 194 * tone, g: 181 * tone, b: 156 * tone };
        if (r === rings) stoneCol = mixRgb(stoneCol, { r: 120, g: 138, b: 96 }, 0.35);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + Math.PI * 0.5);
        ctx.fillStyle = rgbStr(stoneCol, 0.94);
        ctx.beginPath();
        ctx.ellipse(0, 0, sw, sh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(54,44,32,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Highlight brushstroke
        ctx.fillStyle = rgbStr(shiftRgb(stoneCol, 1.18, 12), 0.45);
        ctx.beginPath();
        ctx.ellipse(-sw * 0.2, -sh * 0.2, sw * 0.5, sh * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        bctx.save();
        bctx.translate(sx, sy);
        bctx.rotate(ang + Math.PI * 0.5);
        bctx.fillStyle = '#d4d4d4';
        bctx.beginPath();
        bctx.ellipse(0, 0, sw * 0.9, sh * 0.9, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();
      }
    }

    var out = {
      map: finalizeTex(c, 0, 0, true),
      bumpMap: finalizeTex(bc, 0, 0, false)
    };
    texCache.set(key, out);
    return out;
  }

  /* Organic painted bark texture */
  function makeBarkTexture(hexColor) {
    var key = 'bark_' + hexColor;
    if (texCache.has(key)) return texCache.get(key);
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var bc = makeCanvas(size, size);
    var bctx = bc.getContext('2d');
    var base = hexToRgb(hexColor);
    var rand = seededRand(303 + base.r + base.g);

    ctx.fillStyle = rgbStr(base);
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (var i = 0; i < 190; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var len = 24 + rand() * 56;
      var thick = 3 + rand() * 7;
      var ang = Math.PI * 0.5 + (rand() - 0.5) * 0.22;
      var dark = rand() > 0.45;
      var col = dark ? shiftRgb(base, 0.62) : shiftRgb(base, 1.24, 8);
      drawWrappedStroke(ctx, size, size, x, y, len, thick, ang, rgbStr(col, 0.52));
      drawWrappedStroke(bctx, size, size, x, y, len, thick, ang, dark ? 'rgba(40,40,40,0.5)' : 'rgba(215,215,215,0.45)');
    }
    // Subtle moss / knot flecks
    for (var k = 0; k < 24; k++) {
      var kx = rand() * size, ky = rand() * size;
      ctx.fillStyle = 'rgba(72, 118, 58, 0.28)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, 6 + rand() * 10, 4 + rand() * 6, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    var out = {
      map: finalizeTex(c, 1, 2, true),
      bumpMap: finalizeTex(bc, 1, 2, false)
    };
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

    var out = {
      map: finalizeTex(c, 1, 1, true),
      bumpMap: finalizeTex(bc, 1, 1, false)
    };
    texCache.set(key, out);
    return out;
  }

  /* Cottage plaster & roof shingle textures */
  function makeCottageTextures() {
    var key = 'cottage_tex';
    if (texCache.has(key)) return texCache.get(key);
    var rand = seededRand(404);

    // Warm painterly stucco plaster
    var wc = makeCanvas(256, 256), wctx = wc.getContext('2d');
    wctx.fillStyle = '#efe3c8';
    wctx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 260; i++) {
      var col = rand() > 0.5 ? 'rgba(255,248,232,0.35)' : 'rgba(205,186,154,0.3)';
      drawWrappedStroke(wctx, 256, 256, rand() * 256, rand() * 256, 18 + rand() * 28, 6 + rand() * 10, rand() * Math.PI, col);
    }

    // Scalloped terracotta / cedar roof shingles
    var rc = makeCanvas(256, 256), rctx = rc.getContext('2d');
    var rbc = makeCanvas(256, 256), rbctx = rbc.getContext('2d');
    rctx.fillStyle = '#8b372c';
    rctx.fillRect(0, 0, 256, 256);
    rbctx.fillStyle = '#707070';
    rbctx.fillRect(0, 0, 256, 256);
    var rows = 10, cols = 9;
    var sw = 256 / cols, sh = 256 / rows;
    for (var r = 0; r < rows; r++) {
      for (var c2 = -1; c2 <= cols; c2++) {
        var sx = c2 * sw + (r % 2) * sw * 0.5;
        var sy = r * sh;
        var tone = 0.8 + rand() * 0.36;
        var sCol = { r: 184 * tone, g: 76 * tone, b: 56 * tone };
        if (rand() < 0.14) sCol = mixRgb(sCol, { r: 85, g: 120, b: 64 }, 0.45); // moss shingle
        rctx.fillStyle = rgbStr(sCol);
        rctx.beginPath();
        rctx.roundRect ? rctx.roundRect(sx + 1, sy + 1, sw - 2, sh + 3, [2, 2, 10, 10]) : rctx.rect(sx + 1, sy + 1, sw - 2, sh + 2);
        rctx.fill();
        rctx.strokeStyle = 'rgba(42,18,14,0.5)';
        rctx.lineWidth = 1.6;
        rctx.stroke();

        rbctx.fillStyle = '#c8c8c8';
        rbctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 2);
      }
    }

    var out = {
      wallMap: finalizeTex(wc, 1, 1, true),
      roofMap: finalizeTex(rc, 2, 2, true),
      roofBump: finalizeTex(rbc, 2, 2, false)
    };
    texCache.set(key, out);
    return out;
  }

  /* Hand-painted brushed steel & heraldic shield canvas maps */
  function makeGearTextures() {
    var key = 'gear_tex';
    if (texCache.has(key)) return texCache.get(key);

    // Sword steel brushed Damascus swirls
    var sc = makeCanvas(128, 256), sctx = sc.getContext('2d');
    var sg = sctx.createLinearGradient(0, 0, 128, 0);
    sg.addColorStop(0, '#c7d4e6');
    sg.addColorStop(0.45, '#f2f7ff');
    sg.addColorStop(0.5, '#8fa3bd');
    sg.addColorStop(0.55, '#eef5ff');
    sg.addColorStop(1, '#bccade');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 256);
    for (var i = 0; i < 60; i++) {
      sctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(95,115,145,0.18)';
      sctx.lineWidth = 2;
      sctx.beginPath();
      var y = (i / 60) * 256;
      sctx.moveTo(0, y);
      sctx.bezierCurveTo(42, y - 12, 86, y + 12, 128, y);
      sctx.stroke();
    }

    // Wood-grain heraldic shield face
    var shc = makeCanvas(256, 256), shctx = shc.getContext('2d');
    shctx.fillStyle = '#9c6635';
    shctx.fillRect(0, 0, 256, 256);
    var rand = seededRand(818);
    for (var j = 0; j < 140; j++) {
      drawWrappedStroke(shctx, 256, 256, rand() * 256, rand() * 256, 40 + rand() * 60, 4 + rand() * 6, Math.PI * 0.5, rand() > 0.5 ? 'rgba(72,42,18,0.35)' : 'rgba(186,132,76,0.28)');
    }
    // Painted heraldic chevron & gold rings
    shctx.strokeStyle = 'rgba(245, 200, 76, 0.55)';
    shctx.lineWidth = 10;
    shctx.beginPath();
    shctx.arc(128, 128, 76, 0, Math.PI * 2);
    shctx.stroke();

    var out = {
      bladeMap: finalizeTex(sc, 1, 1, true),
      shieldMap: finalizeTex(shc, 1, 1, true)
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

  /* Painterly Sky Dome with horizon-to-zenith gradient, soft clouds & celestial orb */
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
    var dome = new THREE.Mesh(
      new THREE.SphereGeometry(230, 28, 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    skyGroup.add(dome);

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
    var orbMat = new THREE.SpriteMaterial({ map: finalizeTex(orbC, 0, 0, true), transparent: true, fog: false, depthWrite: false });
    var sunSprite = new THREE.Sprite(orbMat);
    sunSprite.position.set(110, 92, -135);
    sunSprite.scale.set(42, 42, 1);
    skyGroup.add(sunSprite);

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

  global.PainterlyArt = {
    makePainterlyGradient: makePainterlyGradient,
    makeTerrainTextures: makeTerrainTextures,
    makePlazaTexture: makePlazaTexture,
    makeBarkTexture: makeBarkTexture,
    makeFoliageTexture: makeFoliageTexture,
    makeCreatureTexture: makeCreatureTexture,
    makeCottageTextures: makeCottageTextures,
    makeGearTextures: makeGearTextures,
    makeGrassTuftTexture: makeGrassTuftTexture,
    buildSkyDome: buildSkyDome,
    makeGlowSpriteTexture: makeGlowSpriteTexture,
    makePortalVortexTexture: makePortalVortexTexture
  };
})(window);
