/* ==========================================================================
   SHIN NOHARA'S ALARM — Main App Coordinator
   ========================================================================== */

(() => {
  // Configurable thresholds for Shin-chan's Mom (Misae) special consequence event
  const MOM_SNOOZE_THRESHOLD = 3;
  const MOM_IGNORE_SECONDS = 35;

  let state = BTA.Storage.load();
  let alarmRinging = false;
  let alarmDismissedToday = false;
  let snoozeCount = 0;
  let snoozeRemainingSec = 0;
  let snoozeTimerId = null;
  let ignoreRingingSeconds = 0;
  let momTriggeredThisSession = false;
  let lastTriggeredMinuteKey = null;
  let currentZoomFocus = 'room';
  let upperDrawerOpen = false;
  let lowerDrawerOpen = false;
  let wallArtActive = false;

  function getAlarmStatus() {
    if (alarmRinging) return 'ringing';
    if (alarmDismissedToday) return 'dismissed';
    if (state.alarm.enabled) return 'scheduled';
    return 'inactive';
  }

  function syncEnvironmentalAudio() {
    const type = state.room.envSoundMode === 'whitenoise' ? 'whitenoise' : state.room.weather;
    BTA.Audio.setEnvironmentSound(state.room.envSoundEnabled, type);
  }

  function saveAndSync() {
    BTA.Storage.save(state);
    BTA.Audio.setVolume(state.settings.volume);
    BTA.Audio.setTickMuted(state.settings.tickMuted);
    syncEnvironmentalAudio();

    const now = new Date();
    BTA.Room.applyRoomState(state, now);
    BTA.Room.updateClockDisplays(now, state, getAlarmStatus());
  }

  window.BTA = window.BTA || {};
  window.BTA.sync3DFromState = saveAndSync;
  window.BTA.onRoom3DReady = () => {
    saveAndSync();
    if (currentZoomFocus !== 'room' && BTA.Room3D) {
      BTA.Room3D.focusPreset(currentZoomFocus);
    }
  };

  function focusRoomCamera(target) {
    currentZoomFocus = target;
    if (BTA.Room3D) BTA.Room3D.focusPreset(target);
    const backBtn = document.getElementById('btn-back-room');
    if (backBtn) backBtn.classList.toggle('is-hidden', target === 'room');
  }

  function returnToRoom() {
    if (upperDrawerOpen) {
      upperDrawerOpen = false;
      if (BTA.Room3D) BTA.Room3D.setDrawerOpen(false);
    }
    if (lowerDrawerOpen) {
      lowerDrawerOpen = false;
      if (BTA.Room3D) BTA.Room3D.setLowerDrawerOpen(false);
    }
    if (wallArtActive) {
      wallArtActive = false;
      if (BTA.Room3D) BTA.Room3D.triggerWallArtSurprise(false);
    }
    focusRoomCamera('room');
  }

  function getNextAlarmDate(now = new Date()) {
    const { alarm } = state;
    if (!alarm.enabled) return null;

    let h24 = alarm.hour % 12;
    if (alarm.ampm === 'PM') h24 += 12;

    const days = alarm.days && alarm.days.length > 0 ? alarm.days : [0, 1, 2, 3, 4, 5, 6];
    for (let offset = 0; offset <= 7; offset++) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + offset);
      candidate.setHours(h24, alarm.minute, 0, 0);
      if (days.includes(candidate.getDay()) && candidate.getTime() >= now.getTime() - 59000) {
        return candidate;
      }
    }
    return null;
  }

  function tick() {
    const now = new Date();
    BTA.Room.updateClockDisplays(now, state, getAlarmStatus());
    BTA.Audio.playMechanicalTick();

    if (!state.alarm.enabled || alarmRinging || snoozeRemainingSec > 0) {
      return;
    }

    const nextAlarm = getNextAlarmDate(now);
    if (!nextAlarm) return;

    const diffMs = nextAlarm.getTime() - now.getTime();
    const diffMin = diffMs / 60000;

    if (diffMin > 0 && diffMin <= 15) {
      const progress = (15 - diffMin) / 15;
      BTA.Sunrise.applyProgress(progress);
    }

    const minuteKey = `${BTA.Storage.getTodayKey(now)}_${now.getHours()}_${now.getMinutes()}`;
    if (diffMs <= 0 && diffMs > -59000 && lastTriggeredMinuteKey !== minuteKey) {
      lastTriggeredMinuteKey = minuteKey;
      alarmDismissedToday = false;
      snoozeCount = 0;
      momTriggeredThisSession = false;
      triggerAlarm();
    }
  }

  function triggerAlarm() {
    alarmRinging = true;
    alarmDismissedToday = false;
    ignoreRingingSeconds = 0;
    momTriggeredThisSession = true;
    state.room.nightMode = false;
    BTA.Room.applyRoomState(state, new Date());
    BTA.Sunrise.applyProgress(1);
    BTA.Blanket.setRinging(true);

    // Shin wakes up & runs while Misae enters through the door and chases him!
    BTA.Audio.playMomEntrance();
    BTA.Audio.playMomShout();
    if (BTA.Room3D) BTA.Room3D.startAlarmSequence();
    BTA.Room.showToast('Misae: “SHINNOSUKE!! WAKE UP RIGHT NOW!!”', 4200);

    if (currentZoomFocus !== 'room') {
      BTA.Panels.openPanel('home');
      returnToRoom();
    }

    const overlay = document.getElementById('wakeup-overlay');
    const subtext = document.getElementById('wakeup-subtext');
    const snoozePill = document.getElementById('snooze-countdown-pill');
    const headline = document.getElementById('wakeup-headline');

    if (headline) headline.textContent = 'WAKE UP';
    if (subtext) {
      subtext.textContent =
        snoozeCount > 0
          ? BTA.Storage.SNOOZE_MESSAGES[Math.min(snoozeCount - 1, 3)]
          : 'Drag the blanket downward to turn off the alarm.';
    }
    if (snoozePill) snoozePill.classList.add('is-hidden');
    if (overlay) overlay.classList.remove('is-hidden');

    BTA.Room.updateClockDisplays(new Date(), state, 'ringing');
    BTA.Audio.startAlarm(state.alarm.sound);
  }

  function snoozeAlarm() {
    if (!alarmRinging) return;
    BTA.Audio.stopAlarm();
    alarmRinging = false;
    ignoreRingingSeconds = 0;
    snoozeCount += 1;

    BTA.Blanket.setSnoozed(true);
    BTA.Blanket.setSnoozeLevel(snoozeCount);
    if (BTA.Room3D) BTA.Room3D.pauseForSnooze();

    const badge = document.getElementById('snooze-count-badge');
    const inlineBadge = document.getElementById('snooze-count-inline');
    const subtext = document.getElementById('wakeup-subtext');
    const headline = document.getElementById('wakeup-headline');
    const snoozePill = document.getElementById('snooze-countdown-pill');

    if (badge) badge.textContent = String(snoozeCount);
    if (inlineBadge) inlineBadge.textContent = String(snoozeCount);
    if (headline) headline.textContent = 'SNOOZED';
    if (subtext) {
      subtext.textContent = BTA.Storage.SNOOZE_MESSAGES[Math.min(snoozeCount - 1, 3)];
    }
    if (snoozePill) snoozePill.classList.remove('is-hidden');

    BTA.Room.updateClockDisplays(new Date(), state, 'scheduled');
    startSnoozeCountdown(5 * 60);
  }

  function startSnoozeCountdown(seconds) {
    if (snoozeTimerId) clearInterval(snoozeTimerId);
    snoozeRemainingSec = seconds;
    updateSnoozeTimerUI();

    snoozeTimerId = window.setInterval(() => {
      snoozeRemainingSec -= 1;
      updateSnoozeTimerUI();
      if (snoozeRemainingSec <= 0) {
        clearInterval(snoozeTimerId);
        snoozeTimerId = null;
        triggerAlarm();
      }
    }, 1000);
  }

  function updateSnoozeTimerUI() {
    const timerEl = document.getElementById('snooze-countdown-timer');
    if (!timerEl) return;
    const mm = String(Math.floor(snoozeRemainingSec / 60)).padStart(2, '0');
    const ss = String(snoozeRemainingSec % 60).padStart(2, '0');
    timerEl.textContent = `${mm}:${ss}`;
  }

  function dismissAlarm() {
    if (snoozeTimerId) {
      clearInterval(snoozeTimerId);
      snoozeTimerId = null;
    }
    snoozeRemainingSec = 0;
    alarmRinging = false;
    alarmDismissedToday = true;
    ignoreRingingSeconds = 0;
    snoozeCount = 0;
    momTriggeredThisSession = false;

    BTA.Audio.stopAlarm();
    BTA.Audio.playWakeCelebration();

    const overlay = document.getElementById('wakeup-overlay');
    if (overlay) overlay.classList.add('is-hidden');

    const badge = document.getElementById('snooze-count-badge');
    if (badge) badge.textContent = '0';

    state.room.nightMode = false;
    state.room.curtainsOpen = true;
    saveAndSync();
    BTA.Sunrise.applyProgress(1);
    BTA.Room.showWakeCelebration();
  }

  // Handle 3D object interactions
  window.BTA.on3DObjectClick = (type) => {
    BTA.Audio.unlock();

    if (type === 'clock') {
      BTA.Audio.playClickChime(680);
      focusRoomCamera('clock');
      BTA.Panels.openPanel('alarm');
    } else if (type === 'clock-button') {
      if (alarmRinging) {
        snoozeAlarm();
      } else {
        state.alarm.enabled = !state.alarm.enabled;
        if (state.alarm.enabled) {
          alarmDismissedToday = false;
          momTriggeredThisSession = false;
        }
        BTA.Audio.playClickChime(state.alarm.enabled ? 780 : 440);
        saveAndSync();
        BTA.Panels.renderAll();
      }
    } else if (type === 'lamp') {
      state.room.lampOn = !state.room.lampOn;
      BTA.Audio.playClickChime(state.room.lampOn ? 740 : 490);
      saveAndSync();
    } else if (type === 'window') {
      BTA.Audio.playClickChime(640);
      focusRoomCamera('window');
      BTA.Panels.openPanel('window');
    } else if (type === 'drawer') {
      BTA.Audio.playDrawerSlide();
      upperDrawerOpen = !upperDrawerOpen;
      if (BTA.Room3D) BTA.Room3D.setDrawerOpen(upperDrawerOpen);
      if (upperDrawerOpen) {
        focusRoomCamera('drawer');
        BTA.Room.showToast('Upper drawer opened — click Shin’s Journal or the Morning Note!', 3400);
      } else {
        BTA.Panels.openPanel('home');
        if (!lowerDrawerOpen) returnToRoom();
      }
    } else if (type === 'drawer-note') {
      BTA.Audio.playClickChime(720);
      focusRoomCamera('drawer');
      BTA.Panels.openPanel('drawer-note');
    } else if (type === 'drawer-journal') {
      BTA.Audio.playClickChime(760);
      focusRoomCamera('drawer');
      BTA.Panels.openPanel('journal');
    } else if (type === 'lower-drawer') {
      BTA.Audio.playDrawerSlide();
      lowerDrawerOpen = !lowerDrawerOpen;
      if (BTA.Room3D) BTA.Room3D.setLowerDrawerOpen(lowerDrawerOpen);
      if (lowerDrawerOpen) {
        focusRoomCamera('lowerdrawer');
        BTA.Room.showToast('Lower drawer opened — click the items inside!', 3200);
      } else {
        BTA.Panels.openPanel('home');
        if (!upperDrawerOpen) returnToRoom();
      }
    } else if (type === 'lower-drawer-item') {
      BTA.Audio.playClickChime(760);
      focusRoomCamera('lowerdrawer');
      BTA.Panels.openPanel('lower-drawer');
    } else if (type === 'wall-art') {
      BTA.Audio.playClickChime(780);
      wallArtActive = !wallArtActive;
      if (BTA.Room3D) BTA.Room3D.triggerWallArtSurprise(wallArtActive);
      if (wallArtActive) {
        focusRoomCamera('wallart');
        BTA.Panels.openPanel('wall-art');
      } else {
        BTA.Panels.closeAllAndReturn();
      }
    } else if (type === 'underbed') {
      focusRoomCamera('underbed');
      if (BTA.Room3D) BTA.Room3D.triggerShiroPeek(true);
      BTA.Audio.playPuppyBark();
      BTA.Room.showToast('Shiro came out from under the bed to say hello!', 3600);
    } else if (type === 'pillow-left' || type === 'pillow-right') {
      BTA.Audio.playClickChime(860);
      const msgs = BTA.Storage.PILLOW_MESSAGES;
      BTA.Room.showToast(msgs[Math.floor(Math.random() * msgs.length)], 2800);
    }
  };

  window.BTA.onShiroAction = (action) => {
    BTA.Audio.unlock();
    if (action === 'emerge') {
      BTA.Audio.playPuppyBark();
      BTA.Room.showToast('Shiro hopped out! Move your cursor for Shiro to follow.', 3400);
    } else if (action === 'sleep') {
      BTA.Audio.playClickChime(520);
      BTA.Room.showToast('Shiro curled back underneath the bed to sleep.', 2600);
    } else if (action === 'step') {
      BTA.Audio.playShiroStep();
    } else if (action === 'pet') {
      BTA.Audio.playPuppyBark();
      BTA.Room.showToast('Double-click Shiro to call him out or tuck him to sleep!', 2600);
    }
  };

  window.BTA.onToyBoxSpill = (count) => {
    BTA.Audio.unlock();
    BTA.Audio.playToySpill();
    BTA.Room.showToast(`Crash!! ${count} toys spilled onto the floor! Click or drag them back in!`, 4000);
  };

  window.BTA.onToyReturned = (remaining) => {
    BTA.Audio.unlock();
    BTA.Audio.playToyDropInBox();
    if (remaining > 0) {
      BTA.Room.showToast(`Nice! ${remaining} spilled ${remaining === 1 ? 'toy' : 'toys'} left to clean up.`, 2400);
    }
  };

  window.BTA.onAllToysCleaned = () => {
    BTA.Audio.unlock();
    BTA.Audio.playWakeCelebration();
    BTA.Room.showToast('All toys put back neatly! Misae calmed down.', 3600);
  };

  window.BTA.onMomStateChange = (mode) => {
    if (mode === 'mess_enter') {
      BTA.Audio.playMomEntrance();
      BTA.Audio.playMomShout();
      BTA.Room.showToast('Misae (Mom): “WHO MADE THIS TOY MESS?! CLEAN IT UP!!”', 4200);
    } else if (mode === 'mess_scold') {
      BTA.Audio.playMomShout();
    }
  };

  function showIntroModal(show) {
    const bd = document.getElementById('intro-backdrop');
    if (bd) bd.classList.toggle('is-hidden', !show);
  }

  function bindHUD() {
    const enterBtn = document.getElementById('btn-enter-bedroom');
    if (enterBtn) {
      enterBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        BTA.Audio.playClickChime(720);
        state.introSeen = true;
        saveAndSync();
        showIntroModal(false);
        // Smoothly zoom right into the Action Kamen alarm clock & open Clock Settings!
        focusRoomCamera('clock');
        BTA.Panels.openPanel('alarm');
      });
    }

    const helpBtn = document.getElementById('btn-open-intro');
    if (helpBtn) {
      helpBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        showIntroModal(true);
      });
    }

    const brandBtn = document.getElementById('btn-home-brand');
    if (brandBtn) brandBtn.addEventListener('click', () => BTA.Panels.closeAllAndReturn());

    const backRoomBtn = document.getElementById('btn-back-room');
    if (backRoomBtn) backRoomBtn.addEventListener('click', () => BTA.Panels.closeAllAndReturn());

    const hudAlarmPill = document.getElementById('hud-alarm-pill');
    if (hudAlarmPill) {
      hudAlarmPill.addEventListener('click', () => {
        BTA.Audio.unlock();
        focusRoomCamera('clock');
        BTA.Panels.openPanel('alarm');
      });
    }

    const customizeBtn = document.getElementById('btn-open-customize');
    if (customizeBtn) {
      customizeBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        BTA.Panels.openPanel('customize');
      });
    }

    const nightBtn = document.getElementById('btn-toggle-night');
    if (nightBtn) {
      nightBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        state.room.nightMode = !state.room.nightMode;
        BTA.Audio.playClickChime(state.room.nightMode ? 440 : 660);
        saveAndSync();
      });
    }

    const tickBtn = document.getElementById('btn-toggle-tick');
    if (tickBtn) {
      tickBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        state.settings.tickMuted = !state.settings.tickMuted;
        saveAndSync();
      });
    }

    const testAlarmBtn = document.getElementById('btn-test-alarm');
    if (testAlarmBtn) {
      testAlarmBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        const wasSnoozed = snoozeRemainingSec > 0;
        if (snoozeTimerId) {
          clearInterval(snoozeTimerId);
          snoozeTimerId = null;
        }
        snoozeRemainingSec = 0;
        BTA.Blanket.reset();
        if (!wasSnoozed) {
          snoozeCount = 0;
          momTriggeredThisSession = false;
        }
        triggerAlarm();
      });
    }

    const snoozeBtn = document.getElementById('btn-snooze');
    if (snoozeBtn) snoozeBtn.addEventListener('click', snoozeAlarm);

    document.addEventListener('pointerdown', () => BTA.Audio.unlock(), { once: true });
  }

  function init() {
    BTA.Blanket.init({ onDismiss: dismissAlarm });

    BTA.Panels.init({
      getState: () => state,
      saveAndSync: () => {
        if (state.alarm.enabled && !alarmRinging) {
          alarmDismissedToday = false;
          momTriggeredThisSession = false;
        }
        saveAndSync();
      },
      onReturnRoom: returnToRoom,
    });

    bindHUD();
    saveAndSync();

    // Always display the intro screen immediately on both fresh visits and page reloads
    showIntroModal(true);

    tick();
    window.setInterval(tick, 1000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
