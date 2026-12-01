/* ==========================================================================
   BEYOND THE ALARM — 3D Room Sync, HUD Clock, & Interactive Notifications
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Room = (() => {
  let pillowToastTimer = null;
  let lastPillowIndex = -1;
  let flashCounter = 0;

  function initAmbientDecor() {
    // Handled natively in 3D via Three.js roomScene.js
  }

  function applyRoomState(state) {
    const { room, alarm } = state;
    document.body.setAttribute('data-curtains', room.curtainsOpen ? 'open' : 'closed');
    document.body.setAttribute('data-lamp', room.lampOn ? 'on' : 'off');
    document.body.setAttribute('data-weather', room.weather);

    const nightBtn = document.getElementById('btn-toggle-night');
    const nightLabel = document.getElementById('label-night-btn');
    if (room.nightMode) {
      document.body.classList.add('state-night');
      if (nightBtn) nightBtn.classList.add('is-active');
      if (nightLabel) nightLabel.textContent = 'Daylight';
    } else {
      document.body.classList.remove('state-night');
      if (nightBtn) nightBtn.classList.remove('is-active');
      if (nightLabel) nightLabel.textContent = 'Night Mode';
    }

    BTA.Sunrise.setContext({
      nightMode: room.nightMode,
      weather: room.weather,
      curtainsOpen: room.curtainsOpen,
      lampOn: room.lampOn,
      personality: alarm.personality,
    });

    if (!BTA.Sunrise.isPreviewRunning()) {
      BTA.Sunrise.clearOverrides(room.nightMode, room.weather);
    }

    document.querySelectorAll('[data-weather-pick]').forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.weatherPick === room.weather);
    });
  }

  function updateClockDisplays(now, state, isRinging = false) {
    const { alarm, room, settings } = state;

    const hudTime = document.getElementById('hud-time');
    const hudPeriod = document.getElementById('hud-period');
    const hudDate = document.getElementById('hud-date');

    const h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const period = h >= 12 ? 'PM' : 'AM';

    if (settings.use24h) {
      if (hudTime) hudTime.textContent = `${String(h).padStart(2, '0')}:${m}`;
      if (hudPeriod) hudPeriod.textContent = '24H';
    } else {
      const h12 = h % 12 || 12;
      if (hudTime) hudTime.textContent = `${h12}:${m}`;
      if (hudPeriod) hudPeriod.textContent = period;
    }

    if (hudDate) {
      hudDate.textContent = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }

    const hudAlarmText = document.getElementById('hud-alarm-text');
    const hudAlarmDot = document.getElementById('hud-alarm-dot');
    const alarmMinStr = String(alarm.minute).padStart(2, '0');
    if (hudAlarmText) hudAlarmText.textContent = `${alarm.hour}:${alarmMinStr} ${alarm.ampm}`;
    if (hudAlarmDot) {
      hudAlarmDot.textContent = alarm.enabled ? 'ON' : 'OFF';
      hudAlarmDot.classList.toggle('is-on', alarm.enabled);
    }

    // Update 3D Blender/GLB Alarm Clock LED screen
    if (BTA.Room3D) {
      flashCounter += 1;
      const flashDim = isRinging && flashCounter % 2 === 1;
      if (room.nightMode && alarm.enabled) {
        BTA.Room3D.setClockDisplay(`${alarm.hour}:${alarmMinStr}`, alarm.ampm, true, flashDim);
      } else if (settings.use24h) {
        BTA.Room3D.setClockDisplay(`${String(h).padStart(2, '0')}:${m}`, '', alarm.enabled, flashDim);
      } else {
        const h12 = h % 12 || 12;
        BTA.Room3D.setClockDisplay(`${h12}:${m}`, period, alarm.enabled, flashDim);
      }
    }
  }

  function showPillowWhisper() {
    const whisperEl = document.getElementById('pillow-whisper');
    if (!whisperEl) return;

    const list = BTA.Storage.PILLOW_MESSAGES;
    let idx = Math.floor(Math.random() * list.length);
    if (idx === lastPillowIndex) idx = (idx + 1) % list.length;
    lastPillowIndex = idx;

    whisperEl.textContent = list[idx];
    whisperEl.classList.add('is-visible');
    if (pillowToastTimer) clearTimeout(pillowToastTimer);
    pillowToastTimer = window.setTimeout(() => {
      whisperEl.classList.remove('is-visible');
    }, 3400);
  }

  return {
    initAmbientDecor,
    applyRoomState,
    updateClockDisplays,
    showPillowWhisper,
  };
})();
