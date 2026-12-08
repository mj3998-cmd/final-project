/* ==========================================================================
   SHIN NOHARA'S ALARM — 3D Drag-Only Blanket Controller (Works in Ring & Snooze)
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Blanket = (() => {
  let ringingActive = false;
  let snoozedActive = false;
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
        snoozed: snoozedActive,
      });
    }
  }

  function setRinging(active) {
    ringingActive = active;
    if (active) {
      dismissed = false;
      snoozedActive = false;
    }
    sync3D(0);
  }

  function setSnoozed(active) {
    snoozedActive = active;
    if (active) {
      dismissed = false;
      ringingActive = false;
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
    snoozedActive = false;
    sync3D(0);
  }

  // Triggered ONLY after downward blanket drag >= threshold during Ringing OR Snooze!
  function animateDismiss() {
    if (dismissed || (!ringingActive && !snoozedActive)) return;
    dismissed = true;
    ringingActive = false;
    snoozedActive = false;
    snoozeLevel = 0;
    sync3D(1.0);
    if (onDismissCallback) {
      onDismissCallback();
    }
  }

  return {
    init,
    setRinging,
    setSnoozed,
    setSnoozeLevel,
    reset,
    animateDismiss,
  };
})();
