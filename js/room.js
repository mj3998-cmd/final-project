/* ==========================================================================
   SHIN NOHARA'S ALARM — Room Sync, 12-Hour Clock, 4-State Alarm & Celebration
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Room = (() => {
  let toastTimer = null;
  let celebTimer = null;

  function applyRoomState(state, now = new Date()) {
    const { room, customization } = state;

    const nightBtn = document.getElementById('btn-toggle-night');
    if (nightBtn) {
      nightBtn.classList.toggle('is-active', room.nightMode);
      nightBtn.textContent = room.nightMode ? 'Day' : 'Night';
    }

    const tickBtn = document.getElementById('btn-toggle-tick');
    if (tickBtn) {
      tickBtn.textContent = state.settings.tickMuted ? 'Tick: Off' : 'Tick: On';
    }

    BTA.Sunrise.setContext({
      nightMode: room.nightMode,
      weather: room.weather,
      curtainsOpen: room.curtainsOpen,
      lampOn: room.lampOn,
    });
    BTA.Sunrise.applyNaturalTime(now, room.nightMode, room.weather);

    if (BTA.Room3D && customization) {
      BTA.Room3D.applyCustomization(customization);
    }
  }

  function format12HourTime(alarm) {
    const mStr = String(alarm.minute).padStart(2, '0');
    return `${alarm.hour}:${mStr} ${alarm.ampm}`;
  }

  function updateClockDisplays(now, state, alarmStatus = 'inactive') {
    const { alarm } = state;

    const hudTime = document.getElementById('hud-time');
    const hudPeriod = document.getElementById('hud-period');
    const hudDate = document.getElementById('hud-date');

    const h = now.getHours();
    const h12 = h % 12 || 12;
    const m = String(now.getMinutes()).padStart(2, '0');
    const period = h >= 12 ? 'PM' : 'AM';

    if (hudTime) hudTime.textContent = `${h12}:${m}`;
    if (hudPeriod) hudPeriod.textContent = period;

    if (hudDate) {
      hudDate.textContent = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }

    const stateLabels = {
      inactive: 'Inactive',
      scheduled: 'Scheduled',
      ringing: 'Ringing',
      dismissed: 'Dismissed',
    };
    const stateLabel = stateLabels[alarmStatus] || 'Inactive';
    const schedText = format12HourTime(alarm);

    const hudStateEl = document.getElementById('hud-alarm-state');
    const hudAlarmText = document.getElementById('hud-alarm-text');
    const drawerChip = document.getElementById('alarm-status-chip');
    const schedReadout = document.getElementById('scheduled-readout');

    if (hudStateEl) {
      hudStateEl.textContent = stateLabel;
      hudStateEl.className = `alarm-state-dot is-${alarmStatus}`;
    }
    if (hudAlarmText) hudAlarmText.textContent = schedText;

    if (drawerChip) {
      drawerChip.textContent = stateLabel;
      drawerChip.className = `alarm-status-chip is-${alarmStatus}`;
    }
    if (schedReadout) {
      if (alarmStatus === 'ringing') schedReadout.textContent = `Ringing now (${schedText})`;
      else if (alarmStatus === 'dismissed') schedReadout.textContent = `Dismissed (${schedText})`;
      else if (alarm.enabled) schedReadout.textContent = `Scheduled for ${schedText}`;
      else schedReadout.textContent = 'Next alarm: Off';
    }

    if (BTA.Room3D) {
      BTA.Room3D.updateClockHands(now);
    }
  }

  function showToast(message, durationMs = 3400) {
    const el = document.getElementById('room-toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.classList.remove('is-visible');
    }, durationMs);
  }

  function showWakeCelebration() {
    const banner = document.getElementById('celebration-banner');
    if (banner) {
      banner.classList.remove('is-hidden');
      if (celebTimer) clearTimeout(celebTimer);
      celebTimer = window.setTimeout(() => {
        banner.classList.add('is-hidden');
      }, 3800);
    }
    if (BTA.Room3D) {
      BTA.Room3D.triggerWakeCelebration();
    }
  }

  return {
    applyRoomState,
    updateClockDisplays,
    showToast,
    showWakeCelebration,
  };
})();
