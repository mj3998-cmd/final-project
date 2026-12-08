/* ==========================================================================
   SHIN NOHARA'S ALARM — Time-Based Lighting & Gradual Sunrise Bridge
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Sunrise = (() => {
  let currentContext = {
    nightMode: false,
    weather: 'sunny',
    curtainsOpen: true,
    lampOn: false,
  };

  function setContext(ctx) {
    currentContext = { ...currentContext, ...ctx };
  }

  function getTimePhaseFromClock(now = new Date(), nightMode = false) {
    if (nightMode) return 'night';
    const h = now.getHours();
    if (h >= 21 || h < 5) return 'night';
    if (h >= 5 && h < 7) return 'early_morning';
    if (h >= 7 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    return 'evening';
  }

  function applyProgress(progress01) {
    const t = Math.max(0, Math.min(1, progress01));
    if (t < 0.55) {
      document.body.classList.add('state-night');
    } else {
      document.body.classList.remove('state-night');
    }

    if (BTA.Room3D) {
      BTA.Room3D.applyAtmosphere({
        ...currentContext,
        sunProgress: t,
      });
    }
  }

  function applyNaturalTime(now, nightMode, weather) {
    const phase = getTimePhaseFromClock(now, nightMode);
    if (phase === 'night') {
      document.body.classList.add('state-night');
    } else {
      document.body.classList.remove('state-night');
    }

    if (BTA.Room3D) {
      BTA.Room3D.applyAtmosphere({
        ...currentContext,
        weather,
        timePhase: phase,
        sunProgress: null,
      });
    }
  }

  return {
    setContext,
    getTimePhaseFromClock,
    applyProgress,
    applyNaturalTime,
  };
})();
