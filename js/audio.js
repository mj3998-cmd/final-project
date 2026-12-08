/* ==========================================================================
   SHIN NOHARA'S ALARM — Audio Engine (4 MP3 Tracks, Louder Ticking & SFX)
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Audio = (() => {
  let ctx = null;
  let masterGain = null;
  let volume = 0.80;

  let alarmAudioEl = null;
  let previewStopTimer = null;
  let alarmRinging = false;
  let isPreviewPlaying = false;

  let envNodes = [];
  let envChirpTimer = null;
  let envEnabled = false;
  let envType = 'sunny';

  let tickMuted = false;
  let tickPhase = false;

  // Cooldown timestamps so rapid/overlapping character SFX stay clean and balanced
  const lastPlayedAt = {};
  function allowSFX(key, minGapMs = 150) {
    const now = Date.now();
    if (lastPlayedAt[key] && now - lastPlayedAt[key] < minGapMs) return false;
    lastPlayedAt[key] = now;
    return true;
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureAudioElement() {
    if (!alarmAudioEl && typeof Audio !== 'undefined') {
      alarmAudioEl = new Audio();
      alarmAudioEl.preload = 'auto';
    }
    if (alarmAudioEl) {
      alarmAudioEl.volume = volume;
    }
    return alarmAudioEl;
  }

  function getSoundFile(soundId) {
    const found = BTA.Storage.ALARM_SOUNDS.find((s) => s.id === soundId);
    return found ? found.file : BTA.Storage.ALARM_SOUNDS[0].file;
  }

  function unlock() {
    ensureContext();
    ensureAudioElement();
  }

  function setVolume(pct) {
    volume = Math.max(0, Math.min(1, pct / 100));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.04);
    }
    if (alarmAudioEl) {
      alarmAudioEl.volume = volume;
    }
  }

  function setTickMuted(muted) {
    tickMuted = Boolean(muted);
  }

  // Crisp, noticeably louder dual-layer mechanical clock tick synced 1:1 with seconds
  function playMechanicalTick() {
    if (tickMuted || alarmRinging) return;
    const ac = ctx;
    if (!ac || ac.state !== 'running' || !masterGain) return;

    tickPhase = !tickPhase;
    const t0 = ac.currentTime;

    // 1. Tactile escapement impulse burst
    const dur = 0.022;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.24));
    }

    const src = ac.createBufferSource();
    src.buffer = buf;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = tickPhase ? 2450 : 1920;
    filter.Q.value = 2.6;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.24, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t0);

    // 2. Crisp plastic/quartz body click for warm audibility without clipping
    const osc = ac.createOscillator();
    const oGain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(tickPhase ? 1280 : 1020, t0);
    osc.frequency.exponentialRampToValueAtTime(340, t0 + 0.018);
    oGain.gain.setValueAtTime(0.14, t0);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.020);
    osc.connect(oGain);
    oGain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.024);
  }

  function scheduleTone(freq, startOffset, duration, type = 'sine', peakGain = 0.14) {
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime + startOffset;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  function playClickChime(freq = 640) {
    scheduleTone(freq, 0, 0.14, 'sine', 0.07);
  }

  function playDrawerSlide() {
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime;
    const dur = 0.16;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI) * 0.4;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    const gain = ac.createGain();
    gain.gain.value = 0.16;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t0);
  }

  function playDoorCreak(open = true) {
    if (!allowSFX('door', 180)) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime;
    // Latch click
    scheduleTone(open ? 320 : 210, 0, 0.05, 'triangle', 0.16);
    // Gentle wooden hinge creak sweep
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(open ? 190 : 290, t0 + 0.03);
    osc.frequency.exponentialRampToValueAtTime(open ? 285 : 145, t0 + 0.28);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    filter.Q.value = 2.5;
    gain.gain.setValueAtTime(0.001, t0 + 0.03);
    gain.gain.linearRampToValueAtTime(0.11, t0 + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.30);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(t0 + 0.03);
    osc.stop(t0 + 0.32);
  }

  function playFootstep(heavy = false) {
    if (!allowSFX(heavy ? 'step_heavy' : 'step_light', 160)) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 145 : 230, t0);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 52 : 88, t0 + 0.07);
    gain.gain.setValueAtTime(heavy ? 0.14 : 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.09);
  }

  function playPuppyBark() {
    if (!allowSFX('bark', 240)) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    [0, 0.17].forEach((offset) => {
      const t0 = ac.currentTime + offset;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(510, t0);
      osc.frequency.exponentialRampToValueAtTime(830, t0 + 0.045);
      osc.frequency.exponentialRampToValueAtTime(360, t0 + 0.12);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.20, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    });
  }

  function playShiroStep() {
    if (!allowSFX('shiro_step', 220)) return;
    scheduleTone(390, 0, 0.04, 'sine', 0.04);
  }

  function playMomEntrance() {
    if (!allowSFX('mom_enter', 500)) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t0);
    osc.frequency.exponentialRampToValueAtTime(75, t0 + 0.42);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(0.20, t0 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.48);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.50);
  }

  function playMomShout() {
    if (!allowSFX('mom_shout', 1300)) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    // Playful comic scolding brassy stab ("HEY!!")
    [[340, 0.0, 0.14], [480, 0.12, 0.22], [410, 0.28, 0.18]].forEach(([f, off, dur]) => {
      scheduleTone(f, off, dur, 'sawtooth', 0.10);
    });
  }

  function playFireBreath() {
    if (!allowSFX('fire', 260)) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime;
    const dur = 0.22;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, t0);
    filter.frequency.exponentialRampToValueAtTime(1180, t0 + dur);
    filter.Q.value = 1.4;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t0);
  }

  function playClap() {
    if (!allowSFX('clap', 220)) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime;
    const dur = 0.08;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.22));
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 1.1;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.22, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t0);
  }

  function playToySpill() {
    if (!allowSFX('spill', 400)) return;
    scheduleTone(160, 0, 0.14, 'triangle', 0.22);
    [0.08, 0.16, 0.24, 0.34].forEach((off, idx) => {
      scheduleTone(320 + idx * 110, off, 0.09, 'sine', 0.13);
    });
  }

  function playToyBounce() {
    if (!allowSFX('bounce', 85)) return;
    scheduleTone(280 + Math.random() * 190, 0, 0.06, 'triangle', 0.11);
  }

  function playToyPickup() {
    if (!allowSFX('pickup', 120)) return;
    scheduleTone(540, 0, 0.08, 'sine', 0.12);
    scheduleTone(720, 0.05, 0.09, 'sine', 0.10);
  }

  function playToyDropInBox() {
    if (!allowSFX('dropbox', 120)) return;
    scheduleTone(660, 0, 0.10, 'triangle', 0.14);
    scheduleTone(880, 0.06, 0.14, 'sine', 0.13);
  }

  function playWakeCelebration() {
    const notes = [
      [523.25, 0.00, 0.18],
      [659.25, 0.11, 0.18],
      [783.99, 0.22, 0.20],
      [1046.5, 0.34, 0.55],
      [1318.5, 0.44, 0.60],
    ];
    notes.forEach(([f, off, dur]) => scheduleTone(f, off, dur, 'triangle', 0.16));
  }

  function stopTrackPlayback() {
    if (previewStopTimer) {
      clearTimeout(previewStopTimer);
      previewStopTimer = null;
    }
    isPreviewPlaying = false;
    if (alarmAudioEl) {
      try {
        alarmAudioEl.pause();
        alarmAudioEl.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }

  function stopPreview() {
    if (!alarmRinging) {
      stopTrackPlayback();
    }
  }

  function previewAlarmSound(soundId) {
    if (alarmRinging) return;
    stopTrackPlayback();
    const el = ensureAudioElement();
    if (!el) return;

    isPreviewPlaying = true;
    el.loop = false;
    el.src = getSoundFile(soundId);
    el.volume = volume;
    el.currentTime = 0;
    el.play().catch(() => {});

    previewStopTimer = window.setTimeout(() => {
      if (isPreviewPlaying && !alarmRinging) {
        stopTrackPlayback();
      }
    }, 12000);
  }

  function startAlarm(soundId) {
    stopTrackPlayback();
    pauseEnvironmentNodes();
    alarmRinging = true;

    const el = ensureAudioElement();
    if (!el) return;
    el.loop = true;
    el.src = getSoundFile(soundId);
    el.volume = Math.max(0.35, volume);
    el.currentTime = 0;
    el.play().catch(() => {});
  }

  function stopAlarm() {
    alarmRinging = false;
    stopTrackPlayback();
    if (envEnabled) {
      startEnvironmentNodes(envType);
    }
  }

  function pauseEnvironmentNodes() {
    if (envChirpTimer) {
      clearInterval(envChirpTimer);
      envChirpTimer = null;
    }
    envNodes.forEach((n) => {
      try { n.stop(); } catch {}
      try { n.disconnect(); } catch {}
    });
    envNodes = [];
  }

  function startEnvironmentNodes(type) {
    pauseEnvironmentNodes();
    if (!envEnabled || alarmRinging) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;

    if (type === 'sunny') {
      const chirp = () => {
        if (!envEnabled || alarmRinging) return;
        const base = 1350 + Math.random() * 450;
        scheduleTone(base, 0, 0.12, 'sine', 0.035);
        scheduleTone(base * 1.18, 0.14, 0.14, 'sine', 0.03);
      };
      chirp();
      envChirpTimer = window.setInterval(chirp, 3800);
      return;
    }

    const bufferSize = ac.sampleRate * 3;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'whitenoise') {
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 2.1 + white * 0.06;
      } else if (type === 'rainy') {
        last = (last + 0.08 * white) / 1.08;
        data[i] = last * 1.3 + white * 0.24;
      } else if (type === 'snowy') {
        last = (last + 0.015 * white) / 1.015;
        data[i] = last * 1.4;
      } else {
        const sway = 0.55 + 0.45 * Math.sin((i / ac.sampleRate) * 0.7);
        last = (last + 0.025 * white) / 1.025;
        data[i] = last * 1.7 * sway;
      }
    }

    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = type === 'rainy' ? 1500 : type === 'whitenoise' ? 950 : type === 'snowy' ? 420 : 680;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(type === 'rainy' ? 0.11 : 0.08, ac.currentTime + 0.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start();
    envNodes.push(src, filter, gain);
  }

  function setEnvironmentSound(enabled, type) {
    envEnabled = Boolean(enabled);
    envType = type || 'sunny';
    if (!envEnabled) {
      pauseEnvironmentNodes();
    } else if (!alarmRinging) {
      startEnvironmentNodes(envType);
    }
  }

  return {
    unlock,
    setVolume,
    setTickMuted,
    playMechanicalTick,
    playClickChime,
    playDrawerSlide,
    playDoorCreak,
    playFootstep,
    playPuppyBark,
    playShiroStep,
    playMomEntrance,
    playMomShout,
    playFireBreath,
    playClap,
    playToySpill,
    playToyBounce,
    playToyPickup,
    playToyDropInBox,
    playWakeCelebration,
    previewAlarmSound,
    stopPreview,
    startAlarm,
    stopAlarm,
    setEnvironmentSound,
  };
})();
