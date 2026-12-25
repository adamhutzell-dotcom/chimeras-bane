/* ==================== AA PROCEDURAL WEBAUDIO RPG SOUND & AMBIENCE ENGINE ==================== */
/* Zero external audio downloads; crisp layered SFX, surface footsteps, and live biome soundscape. */
(function (global) {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var sfxGain = null;
  var ambGain = null;
  var noiseBuf = null;
  var muted = false;
  var unlocked = false;
  var masterVol = 0.85;

  try {
    muted = localStorage.getItem('cb_sound_muted') === '1';
    var sv = parseFloat(localStorage.getItem('cb_sound_vol'));
    if (isFinite(sv) && sv >= 0.1 && sv <= 1.0) masterVol = sv;
  } catch (_) {}

  // Ambient loop nodes
  var ambWindNode = null;
  var ambWindFilter = null;
  var ambWindGain = null;
  var ambDroneOsc = null;
  var ambDroneGain = null;
  var ambTimer = null;
  var currentBiome = { realmId: 0, isNight: false, nearTown: true };

  function ensureContext() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0.0 : masterVol;
      masterGain.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.92;
      sfxGain.connect(masterGain);

      ambGain = ctx.createGain();
      ambGain.gain.value = 0.24;
      ambGain.connect(masterGain);

      // Build a reusable 2-second white/pink noise buffer
      var sr = ctx.sampleRate || 44100;
      noiseBuf = ctx.createBuffer(1, sr * 2, sr);
      var data = noiseBuf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < data.length; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.22) * 1.4));
      }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (_) {}
    }
    if (!unlocked && ctx.state === 'running') {
      unlocked = true;
      startAmbienceNodes();
    }
    return ctx;
  }

  function unlock() {
    var c = ensureContext();
    if (c && c.state === 'suspended') {
      c.resume().then(function () {
        unlocked = true;
        startAmbienceNodes();
      }).catch(function () {});
    } else if (c && !unlocked) {
      unlocked = true;
      startAmbienceNodes();
    }
  }

  function isMuted() { return muted; }

  function getVolume() { return masterVol; }

  function setVolume(v) {
    masterVol = Math.max(0.1, Math.min(1.0, Number(v) || 0.85));
    try { localStorage.setItem('cb_sound_vol', String(masterVol)); } catch (_) {}
    if (masterGain && ctx && !muted) {
      masterGain.gain.setTargetAtTime(masterVol, ctx.currentTime, 0.04);
    }
    return masterVol;
  }

  function setMuted(val) {
    muted = !!val;
    try { localStorage.setItem('cb_sound_muted', muted ? '1' : '0'); } catch (_) {}
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0.0 : masterVol, ctx.currentTime, 0.04);
    }
    return muted;
  }

  function toggleMute() {
    unlock();
    return setMuted(!muted);
  }

  function playNoiseBurst(opts) {
    var c = ensureContext();
    if (!c || muted || !noiseBuf) return;
    var now = c.currentTime + (opts.delay || 0);
    var dur = opts.dur || 0.14;
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = opts.rate || 1.0;

    var filt = c.createBiquadFilter();
    filt.type = opts.filterType || 'bandpass';
    filt.frequency.setValueAtTime(opts.freqStart || 1200, now);
    if (opts.freqEnd) {
      filt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + dur);
    }
    filt.Q.value = opts.q || 1.2;

    var g = c.createGain();
    var vol = opts.vol || 0.18;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(filt);
    filt.connect(g);
    g.connect(sfxGain);
    var offset = Math.random() * 1.2;
    src.start(now, offset, dur + 0.02);
  }

  function playOsc(opts) {
    var c = ensureContext();
    if (!c || muted) return;
    var now = c.currentTime + (opts.delay || 0);
    var dur = opts.dur || 0.16;
    var osc = c.createOscillator();
    osc.type = opts.type || 'triangle';
    osc.frequency.setValueAtTime(Math.max(25, opts.f0 || 220), now);
    if (opts.f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, opts.f1), now + dur);
    }

    var dest = sfxGain;
    if (opts.lpf) {
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(opts.lpf, now);
      lp.connect(sfxGain);
      dest = lp;
    }

    var g = c.createGain();
    var vol = opts.vol || 0.12;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.014, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /* ==================== COMBAT SFX ==================== */
  function swordSwing(style) {
    var s = style || 0;
    var baseFreq = s === 2 ? 480 : (s === 1 ? 760 : 620);
    var endFreq = s === 2 ? 150 : 240;
    // Air whoosh
    playNoiseBurst({ filterType: 'bandpass', freqStart: baseFreq * 2.1, freqEnd: endFreq, q: 1.8, dur: s === 2 ? 0.22 : 0.15, vol: 0.24 });
    // Subtle steel shing
    playOsc({ type: 'sine', f0: 1980 + s * 220, f1: 1120, dur: 0.09, vol: 0.032 });
  }

  function swordHit(isCrit, isHeavy) {
    // Low physical impact punch
    playOsc({ type: 'sine', f0: isHeavy ? 128 : 155, f1: 42, dur: isHeavy ? 0.16 : 0.11, vol: isCrit ? 0.34 : 0.24 });
    // Flesh/armor crunch
    playNoiseBurst({ filterType: 'lowpass', freqStart: isCrit ? 3400 : 2100, freqEnd: 280, q: 0.9, dur: 0.12, vol: isCrit ? 0.28 : 0.19 });
    // Steel bite resonance
    playOsc({ type: 'triangle', f0: isCrit ? 980 : 640, f1: 240, dur: 0.08, vol: 0.09 });
    if (isCrit) {
      // Shimmering critical strike bell harmonics
      playOsc({ type: 'sine', f0: 1318, f1: 1396, dur: 0.24, vol: 0.11, delay: 0.01 });
      playOsc({ type: 'sine', f0: 1975, f1: 2093, dur: 0.28, vol: 0.075, delay: 0.025 });
    }
  }

  function shieldBlock() {
    playOsc({ type: 'square', f0: 420, f1: 265, dur: 0.16, vol: 0.11, lpf: 1800 });
    playOsc({ type: 'sine', f0: 1180, f1: 860, dur: 0.22, vol: 0.09 });
    playNoiseBurst({ filterType: 'bandpass', freqStart: 1600, freqEnd: 650, q: 3.5, dur: 0.11, vol: 0.16 });
  }

  function playerHit() {
    playOsc({ type: 'sawtooth', f0: 118, f1: 44, dur: 0.19, vol: 0.22, lpf: 360 });
    playNoiseBurst({ filterType: 'lowpass', freqStart: 750, freqEnd: 120, dur: 0.16, vol: 0.2 });
  }

  function spellCast(kind) {
    var k = String(kind || 'arcane');
    if (k === 'fire') {
      playNoiseBurst({ filterType: 'bandpass', freqStart: 320, freqEnd: 1850, q: 1.4, dur: 0.34, vol: 0.24 });
      playOsc({ type: 'sawtooth', f0: 150, f1: 420, dur: 0.28, vol: 0.09, lpf: 1200 });
    } else if (k === 'heal' || k === 'prayer') {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        playOsc({ type: 'sine', f0: f, f1: f * 1.008, dur: 0.36, vol: 0.07, delay: i * 0.045 });
      });
    } else {
      playOsc({ type: 'sine', f0: 360, f1: 980, dur: 0.26, vol: 0.10 });
      playOsc({ type: 'triangle', f0: 540, f1: 1440, dur: 0.30, vol: 0.07, delay: 0.04 });
      playNoiseBurst({ filterType: 'highpass', freqStart: 2200, freqEnd: 4600, dur: 0.22, vol: 0.08 });
    }
  }

  function monsterRoar(isBoss) {
    var f0 = isBoss ? 88 : 138;
    var f1 = isBoss ? 48 : 74;
    var dur = isBoss ? 0.58 : 0.32;
    playOsc({ type: 'sawtooth', f0: f0, f1: f1, dur: dur, vol: isBoss ? 0.18 : 0.11, lpf: isBoss ? 420 : 620 });
    playNoiseBurst({ filterType: 'bandpass', freqStart: isBoss ? 290 : 480, freqEnd: 160, q: 2.2, dur: dur, vol: isBoss ? 0.19 : 0.12 });
  }

  function monsterDeath(isBoss) {
    playOsc({ type: 'sawtooth', f0: isBoss ? 140 : 185, f1: 38, dur: isBoss ? 0.55 : 0.32, vol: 0.15, lpf: 520 });
    playNoiseBurst({ filterType: 'bandpass', freqStart: 900, freqEnd: 140, q: 1.5, dur: 0.36, vol: 0.16 });
    if (isBoss) {
      [392, 493.88, 587.33, 783.99].forEach(function (f, i) {
        playOsc({ type: 'triangle', f0: f, dur: 0.45, vol: 0.09, delay: 0.12 + i * 0.07 });
      });
    }
  }

  /* ==================== SURFACE FOOTSTEPS ==================== */
  var lastStepTime = 0;
  function footstep(surface, running) {
    var c = ensureContext();
    if (!c || muted) return;
    var nowMs = performance.now ? performance.now() : Date.now();
    var minGap = running ? 255 : 375;
    if (nowMs - lastStepTime < minGap) return;
    lastStepTime = nowMs;

    var s = surface || 'grass';
    var pitchJitter = 0.88 + Math.random() * 0.24;
    var vMult = running ? 1.15 : 0.82;
    if (s === 'stone' || s === 'cobble') {
      playNoiseBurst({ filterType: 'bandpass', freqStart: 1350 * pitchJitter, freqEnd: 520, q: 2.6, dur: 0.055, vol: 0.085 * vMult });
      playOsc({ type: 'triangle', f0: 195 * pitchJitter, f1: 88, dur: 0.045, vol: 0.055 * vMult });
    } else if (s === 'wood' || s === 'bridge') {
      playOsc({ type: 'sine', f0: 155 * pitchJitter, f1: 68, dur: 0.068, vol: 0.095 * vMult });
      playNoiseBurst({ filterType: 'bandpass', freqStart: 640 * pitchJitter, freqEnd: 260, q: 2.0, dur: 0.06, vol: 0.075 * vMult });
    } else if (s === 'water') {
      playNoiseBurst({ filterType: 'bandpass', freqStart: 920 * pitchJitter, freqEnd: 2200, q: 1.1, dur: 0.14, vol: 0.12 * vMult });
    } else if (s === 'snow' || s === 'sand') {
      playNoiseBurst({ filterType: 'highpass', freqStart: 1700 * pitchJitter, freqEnd: 800, q: 0.9, dur: 0.09, vol: 0.065 * vMult });
    } else {
      // Grass / forest floor brush
      playNoiseBurst({ filterType: 'bandpass', freqStart: 1950 * pitchJitter, freqEnd: 780, q: 1.1, dur: 0.072, vol: 0.062 * vMult });
      playOsc({ type: 'sine', f0: 95 * pitchJitter, f1: 52, dur: 0.045, vol: 0.032 * vMult });
    }
  }

  /* ==================== GATHERING, LOOT & UI RPG SFX ==================== */
  function mineHit() {
    var j = 0.94 + Math.random() * 0.14;
    playOsc({ type: 'sine', f0: 2180 * j, f1: 1620 * j, dur: 0.20, vol: 0.11 });
    playOsc({ type: 'triangle', f0: 3250 * j, f1: 2420 * j, dur: 0.14, vol: 0.06 });
    playNoiseBurst({ filterType: 'bandpass', freqStart: 2800, freqEnd: 900, q: 3.0, dur: 0.09, vol: 0.14 });
  }

  function chopHit() {
    var j = 0.92 + Math.random() * 0.16;
    playOsc({ type: 'sine', f0: 145 * j, f1: 54, dur: 0.11, vol: 0.22 });
    playNoiseBurst({ filterType: 'bandpass', freqStart: 780 * j, freqEnd: 240, q: 1.6, dur: 0.10, vol: 0.18 });
  }

  function fishCast() {
    playNoiseBurst({ filterType: 'bandpass', freqStart: 1400, freqEnd: 420, q: 1.4, dur: 0.16, vol: 0.11 });
    playOsc({ type: 'sine', f0: 540, f1: 185, dur: 0.11, vol: 0.09, delay: 0.12 });
    playNoiseBurst({ filterType: 'bandpass', freqStart: 780, freqEnd: 2100, q: 1.2, dur: 0.18, vol: 0.13, delay: 0.13 });
  }

  function fishCatch() {
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      playOsc({ type: 'triangle', f0: f, dur: 0.18, vol: 0.10, delay: i * 0.065 });
    });
  }

  function lootChime(rarity) {
    var r = String(rarity || 'common').toLowerCase();
    if (r === 'cosmic' || r === 'mythic' || r === 'legendary') {
      [587.33, 880, 1174.66, 1567.98, 2093].forEach(function (f, i) {
        playOsc({ type: 'sine', f0: f, dur: 0.36, vol: 0.095, delay: i * 0.06 });
      });
    } else if (r === 'epic' || r === 'rare') {
      [659.25, 987.77, 1318.5].forEach(function (f, i) {
        playOsc({ type: 'triangle', f0: f, dur: 0.22, vol: 0.085, delay: i * 0.055 });
      });
    } else {
      playOsc({ type: 'sine', f0: 880, f1: 1174, dur: 0.12, vol: 0.07 });
    }
  }

  function coinJingle() {
    playOsc({ type: 'sine', f0: 2489, f1: 2637, dur: 0.11, vol: 0.075 });
    playOsc({ type: 'sine', f0: 3136, f1: 3322, dur: 0.14, vol: 0.065, delay: 0.055 });
  }

  function levelUp() {
    [392, 493.88, 587.33, 783.99, 987.77].forEach(function (f, i) {
      playOsc({ type: 'triangle', f0: f, dur: 0.38, vol: 0.11, delay: i * 0.085 });
      playOsc({ type: 'sine', f0: f * 2, dur: 0.34, vol: 0.045, delay: i * 0.085 + 0.02 });
    });
  }

  function uiClick() {
    playOsc({ type: 'triangle', f0: 620, f1: 420, dur: 0.045, vol: 0.045 });
  }

  /* ==================== LIVE BIOME AMBIENT SOUNDSCAPE ==================== */
  function startAmbienceNodes() {
    if (!ctx || !noiseBuf || ambWindNode) return;
    try {
      ambWindNode = ctx.createBufferSource();
      ambWindNode.buffer = noiseBuf;
      ambWindNode.loop = true;

      ambWindFilter = ctx.createBiquadFilter();
      ambWindFilter.type = 'bandpass';
      ambWindFilter.frequency.value = 340;
      ambWindFilter.Q.value = 1.6;

      ambWindGain = ctx.createGain();
      ambWindGain.gain.value = 0.09;

      ambWindNode.connect(ambWindFilter);
      ambWindFilter.connect(ambWindGain);
      ambWindGain.connect(ambGain);
      ambWindNode.start();

      // Subtle atmospheric harmonic pad for magical / astral / night realms
      ambDroneOsc = ctx.createOscillator();
      ambDroneOsc.type = 'sine';
      ambDroneOsc.frequency.value = 110;
      ambDroneGain = ctx.createGain();
      ambDroneGain.gain.value = 0.0;
      ambDroneOsc.connect(ambDroneGain);
      ambDroneGain.connect(ambGain);
      ambDroneOsc.start();

      // Periodic organic birdsong / cricket / ember crackle accent every 3.5 - 7 seconds
      if (!ambTimer) {
        ambTimer = setInterval(function () {
          if (!ctx || muted || ctx.state !== 'running') return;
          var r = currentBiome.realmId || 0;
          var night = !!currentBiome.isNight;
          if (!night && (r === 0 || r === 1) && Math.random() < 0.62) {
            // Soft distant meadow/forest songbird chirp
            var fBase = 2400 + Math.random() * 1400;
            playOsc({ type: 'sine', f0: fBase, f1: fBase * 1.24, dur: 0.085, vol: 0.022 });
            playOsc({ type: 'sine', f0: fBase * 1.18, f1: fBase * 0.92, dur: 0.095, vol: 0.018, delay: 0.11 });
          } else if (night && r <= 5 && Math.random() < 0.65) {
            // Distant nocturnal cricket pulse
            for (var ci = 0; ci < 3; ci++) {
              playOsc({ type: 'sine', f0: 4100 + Math.random() * 180, dur: 0.035, vol: 0.014, delay: ci * 0.055 });
            }
          } else if ((r === 4 || currentBiome.nearTown) && Math.random() < 0.55) {
            // Warm hearth / volcanic ember crackle
            playNoiseBurst({ filterType: 'highpass', freqStart: 3200, freqEnd: 1800, dur: 0.04, vol: 0.03 });
          }
        }, 4200);
      }
      applyBiomeAmbience();
    } catch (_) {}
  }

  function applyBiomeAmbience() {
    if (!ctx || !ambWindFilter || !ambWindGain || !ambDroneGain) return;
    var now = ctx.currentTime;
    var r = currentBiome.realmId || 0;
    var night = !!currentBiome.isNight;
    // Wind pitch & strength by biome
    var windFreq = r === 3 ? 620 : (r === 2 ? 480 : (r === 4 ? 220 : (r >= 7 ? 380 : 320)));
    var windVol = r === 3 ? 0.18 : (r === 2 ? 0.14 : (night ? 0.11 : 0.08));
    ambWindFilter.frequency.setTargetAtTime(windFreq, now, 0.8);
    ambWindGain.gain.setTargetAtTime(windVol, now, 0.8);
    // Subtle mystical drone in dark/astral realms (6, 7, 8, 9)
    var droneVol = r >= 6 ? 0.055 : (night ? 0.02 : 0.0);
    var droneFreq = r === 9 ? 146.83 : (r === 8 ? 98.0 : 110.0);
    ambDroneOsc.frequency.setTargetAtTime(droneFreq, now, 1.0);
    ambDroneGain.gain.setTargetAtTime(droneVol, now, 1.0);
  }

  function setBiome(realmId, isNight, nearTown) {
    if (currentBiome.realmId === realmId && currentBiome.isNight === !!isNight && currentBiome.nearTown === !!nearTown) return;
    currentBiome.realmId = realmId;
    currentBiome.isNight = !!isNight;
    currentBiome.nearTown = !!nearTown;
    applyBiomeAmbience();
  }

  global.SoundEngine = {
    unlock: unlock,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute,
    getVolume: getVolume,
    setVolume: setVolume,
    swordSwing: swordSwing,
    swordHit: swordHit,
    shieldBlock: shieldBlock,
    playerHit: playerHit,
    spellCast: spellCast,
    monsterRoar: monsterRoar,
    monsterDeath: monsterDeath,
    footstep: footstep,
    mineHit: mineHit,
    chopHit: chopHit,
    fishCast: fishCast,
    fishCatch: fishCatch,
    lootChime: lootChime,
    coinJingle: coinJingle,
    levelUp: levelUp,
    uiClick: uiClick,
    setBiome: setBiome
  };
})(window);
