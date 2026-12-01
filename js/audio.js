/* ==========================================================================
   BEYOND THE ALARM — Web Audio API Synthesis & Bedtime Soundscapes
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Audio = (() => {
  let ctx = null;
  let masterGain = null;
  let volume = 0.7;
  let alarmLoopTimer = null;
  let ambientNode = null;
  let ambientGain = null;
  let activeAmbientType = 'off';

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

  function unlock() {
    ensureContext();
  }

  function setVolume(pct) {
    volume = Math.max(0, Math.min(1, pct / 100));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.04);
    }
  }

  function playTone(freq, startOffset, duration, type = 'sine', peakGain = 0.16) {
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const t0 = ac.currentTime + startOffset;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  function playClickChime(freq = 587.33) {
    playTone(freq, 0, 0.18, 'sine', 0.07);
  }

  function playSuccessMorning() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, idx * 0.11, 0.55, 'triangle', 0.13);
    });
  }

  function playAlarmPattern(soundType = 'chimes', personalityId = 'gentle_wake') {
    const p = BTA.Storage.PERSONALITIES[personalityId] || BTA.Storage.PERSONALITIES.gentle_wake;
    const rate = 1 / p.tempoMultiplier;
    const gainScale = personalityId === 'no_excuses' ? 1.25 : personalityId === 'slow_morning' ? 0.78 : 1.0;

    if (soundType === 'chimes') {
      const notes = [523.25, 659.25, 783.99, 987.77, 783.99];
      notes.forEach((f, i) => playTone(f, i * 0.28 * rate, 0.75 * rate, 'sine', 0.13 * gainScale));
    } else if (soundType === 'harp') {
      const notes = [392.0, 493.88, 587.33, 783.99, 659.25, 587.33];
      notes.forEach((f, i) => playTone(f, i * 0.2 * rate, 0.65 * rate, 'triangle', 0.14 * gainScale));
    } else if (soundType === 'birdsong') {
      const chirps = [
        [1046.5, 0],
        [1318.5, 0.14],
        [1174.7, 0.35],
        [1567.98, 0.52],
      ];
      chirps.forEach(([f, offset]) => playTone(f, offset * rate, 0.22 * rate, 'sine', 0.11 * gainScale));
    } else {
      // crisp bell pulse
      [880, 880, 1046.5].forEach((f, i) => playTone(f, i * 0.26 * rate, 0.28 * rate, 'triangle', 0.16 * gainScale));
    }
  }

  function startAlarm(soundType, personalityId) {
    stopAlarm();
    ensureContext();
    playAlarmPattern(soundType, personalityId);
    const p = BTA.Storage.PERSONALITIES[personalityId] || BTA.Storage.PERSONALITIES.gentle_wake;
    const intervalMs = Math.round(2400 / p.tempoMultiplier);
    alarmLoopTimer = window.setInterval(() => {
      playAlarmPattern(soundType, personalityId);
    }, intervalMs);
  }

  function stopAlarm() {
    if (alarmLoopTimer) {
      clearInterval(alarmLoopTimer);
      alarmLoopTimer = null;
    }
  }

  function startAmbient(type) {
    stopAmbient();
    activeAmbientType = type;
    if (!type || type === 'off') return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;

    const bufferSize = ac.sampleRate * 3;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      } else if (type === 'rain') {
        lastOut = (lastOut + 0.08 * white) / 1.08;
        data[i] = lastOut * 1.4 + white * 0.28;
      } else {
        // night breeze
        const mod = 0.55 + 0.45 * Math.sin((i / ac.sampleRate) * 0.6);
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 2.2 * mod;
      }
    }

    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = type === 'rain' ? 1600 : type === 'brown' ? 420 : 750;

    ambientGain = ac.createGain();
    ambientGain.gain.setValueAtTime(0.001, ac.currentTime);
    ambientGain.gain.exponentialRampToValueAtTime(0.18, ac.currentTime + 1.2);

    source.connect(filter);
    filter.connect(ambientGain);
    ambientGain.connect(masterGain);
    source.start();
    ambientNode = source;
  }

  function stopAmbient() {
    activeAmbientType = 'off';
    if (ambientNode) {
      try {
        ambientNode.stop();
        ambientNode.disconnect();
      } catch {
        // Ignore already stopped
      }
      ambientNode = null;
    }
    if (ambientGain) {
      ambientGain.disconnect();
      ambientGain = null;
    }
  }

  function getActiveAmbient() {
    return activeAmbientType;
  }

  return {
    unlock,
    setVolume,
    playClickChime,
    playSuccessMorning,
    playAlarmPattern,
    startAlarm,
    stopAlarm,
    startAmbient,
    stopAmbient,
    getActiveAmbient,
  };
})();

