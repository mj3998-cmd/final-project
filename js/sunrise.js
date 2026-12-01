/* ==========================================================================
   BEYOND THE ALARM — Gradual Sunrise & 3D Atmosphere Bridge
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Sunrise = (() => {
  let previewTimer = null;
  let previewRunning = false;
  let previewPlaying = false;
  let previewProgress = 0;
  let onPreviewChange = null;
  let onPreviewComplete = null;
  let currentContext = {
    nightMode: false,
    weather: 'sunny',
    curtainsOpen: true,
    lampOn: false,
    personality: 'gentle_wake',
  };

  function setContext(ctx) {
    currentContext = { ...currentContext, ...ctx };
  }

  function applyProgress(progress01, personalityId = 'gentle_wake') {
    const t = Math.max(0, Math.min(1, progress01));
    const badgeEl = document.getElementById('ambient-status-badge');

    if (t < 0.6) {
      document.body.classList.add('state-night');
    } else {
      document.body.classList.remove('state-night');
    }

    if (badgeEl) {
      badgeEl.textContent = getStageDescription(t);
    }

    if (BTA.Room3D) {
      BTA.Room3D.applyAtmosphere({
        ...currentContext,
        personality: personalityId,
        sunProgress: t,
      });
    }
  }

  function clearOverrides(nightMode, weather) {
    const badgeEl = document.getElementById('ambient-status-badge');
    if (badgeEl) {
      if (nightMode) {
        badgeEl.textContent = 'Night Mode';
      } else {
        const map = {
          sunny: 'Morning Light',
          cloudy: 'Cloudy Day',
          rainy: 'Rainy Window',
          snowy: 'Snowy Quiet',
        };
        badgeEl.textContent = map[weather] || 'Morning Light';
      }
    }

    if (BTA.Room3D) {
      BTA.Room3D.applyAtmosphere({
        ...currentContext,
        nightMode,
        weather,
        sunProgress: null,
      });
    }
  }

  function getStageDescription(progress01) {
    if (progress01 < 0.25) return '15 min before · Night Navy';
    if (progress01 < 0.55) return '10 min before · Early Morning';
    if (progress01 < 0.88) return '5 min before · Pink & Lavender';
    return 'Alarm Time · Golden Morning';
  }

  function startPreview(personalityId, callbacks = {}) {
    stopPreview(false);
    previewRunning = true;
    previewPlaying = true;
    previewProgress = 0;
    onPreviewChange = callbacks.onChange || null;
    onPreviewComplete = callbacks.onComplete || null;

    applyProgress(0, personalityId);
    if (onPreviewChange) onPreviewChange(0, getStageDescription(0), true);

    previewTimer = window.setInterval(() => {
      if (!previewPlaying) return;
      previewProgress = Math.min(100, previewProgress + 0.8);
      const t = previewProgress / 100;
      applyProgress(t, personalityId);
      if (onPreviewChange) onPreviewChange(previewProgress, getStageDescription(t), previewPlaying);
      if (previewProgress >= 100) {
        previewPlaying = false;
        clearInterval(previewTimer);
        previewTimer = null;
        if (onPreviewComplete) onPreviewComplete();
      }
    }, 100);
  }

  function setPreviewProgress(pct, personalityId) {
    previewProgress = Math.max(0, Math.min(100, pct));
    const t = previewProgress / 100;
    applyProgress(t, personalityId);
    if (onPreviewChange) onPreviewChange(previewProgress, getStageDescription(t), previewPlaying);
  }

  function togglePreviewPlay() {
    if (!previewRunning) return false;
    previewPlaying = !previewPlaying;
    if (onPreviewChange) {
      onPreviewChange(previewProgress, getStageDescription(previewProgress / 100), previewPlaying);
    }
    return previewPlaying;
  }

  function stopPreview(restoreRoom = true) {
    previewRunning = false;
    previewPlaying = false;
    if (previewTimer) {
      clearInterval(previewTimer);
      previewTimer = null;
    }
    if (restoreRoom && onPreviewChange) {
      onPreviewChange(0, '', false);
    }
  }

  function isPreviewRunning() {
    return previewRunning;
  }

  return {
    setContext,
    applyProgress,
    clearOverrides,
    getStageDescription,
    startPreview,
    setPreviewProgress,
    togglePreviewPlay,
    stopPreview,
    isPreviewRunning,
  };
})();
