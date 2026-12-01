/* ==========================================================================
   BEYOND THE ALARM — 3D Blanket State & Dismissal Controller
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Blanket = (() => {
  let ringingActive = false;
  let snoozeLevel = 0;
  let dismissed = false;
  let onDismissCallback = null;

  function init({ onDismiss } = {}) {
    onDismissCallback = onDismiss || null;
  }

  function sync3D(pull = 0) {
    if (BTA.Room3D) {
      BTA.Room3D.setBlanketState({
        pull,
        snoozeLevel,
        ringing: ringingActive,
      });
    }
  }

  function setThreshold() {
    // Threshold maintained for compatibility with Wake-up Personalities
  }

  function setRinging(active) {
    ringingActive = active;
    if (active) {
      dismissed = false;
    }
    sync3D(0);
  }

  function setSnoozeLevel(count) {
    snoozeLevel = Math.min(4, Math.max(0, count));
    sync3D(0);
  }

  function reset() {
    dismissed = false;
    snoozeLevel = 0;
    ringingActive = false;
    sync3D(0);
  }

  function animateDismiss() {
    if (dismissed) return;
    dismissed = true;
    ringingActive = false;
    snoozeLevel = 0;
    sync3D(1.0);
    if (onDismissCallback) {
      onDismissCallback();
    }
  }

  return {
    init,
    setThreshold,
    setRinging,
    setSnoozeLevel,
    reset,
    animateDismiss,
  };
})();
