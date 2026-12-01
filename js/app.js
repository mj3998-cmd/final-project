/* ==========================================================================
   BEYOND THE ALARM — Main Application Orchestrator (3D + Alarm + UI)
   ========================================================================== */

(() => {
  let state = BTA.Storage.load();
  let alarmRinging = false;
  let snoozeCount = 0;
  let snoozeRemainingSec = 0;
  let snoozeTimerId = null;
  let lastTriggeredMinuteKey = null;

  function saveAndSync() {
    BTA.Storage.save(state);
    BTA.Room.applyRoomState(state);
    BTA.Room.updateClockDisplays(new Date(), state, alarmRinging);
    const p = BTA.Storage.PERSONALITIES[state.alarm.personality] || BTA.Storage.PERSONALITIES.gentle_wake;
    BTA.Blanket.setThreshold(p.pullThreshold);
  }

  window.BTA = window.BTA || {};
  window.BTA.sync3DFromState = saveAndSync;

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
    BTA.Room.updateClockDisplays(now, state, alarmRinging);

    if (!state.alarm.enabled || BTA.Sunrise.isPreviewRunning() || alarmRinging || snoozeRemainingSec > 0) {
      return;
    }

    const nextAlarm = getNextAlarmDate(now);
    if (!nextAlarm) return;

    const diffMs = nextAlarm.getTime() - now.getTime();
    const diffMin = diffMs / 60000;

    if (diffMin > 0 && diffMin <= 15) {
      const progress = (15 - diffMin) / 15;
      BTA.Sunrise.applyProgress(progress, state.alarm.personality);
    }

    const minuteKey = `${BTA.Storage.getTodayKey(now)}_${now.getHours()}_${now.getMinutes()}`;
    if (diffMs <= 0 && diffMs > -59000 && lastTriggeredMinuteKey !== minuteKey) {
      lastTriggeredMinuteKey = minuteKey;
      triggerAlarm();
    }
  }

  function triggerAlarm() {
    BTA.Sunrise.stopPreview(false);
    hideSunrisePreviewBar();

    alarmRinging = true;
    state.room.nightMode = false;
    BTA.Room.applyRoomState(state);
    BTA.Sunrise.applyProgress(1, state.alarm.personality);

    const p = BTA.Storage.PERSONALITIES[state.alarm.personality] || BTA.Storage.PERSONALITIES.gentle_wake;
    BTA.Blanket.setThreshold(p.pullThreshold);
    BTA.Blanket.setRinging(true);

    const overlay = document.getElementById('wakeup-overlay');
    const pTag = document.getElementById('wakeup-personality-tag');
    const headline = document.getElementById('wakeup-headline');
    const subtext = document.getElementById('wakeup-subtext');
    const snoozePill = document.getElementById('snooze-countdown-pill');

    if (pTag) pTag.textContent = p.name;
    if (headline) headline.textContent = p.headline;
    if (subtext) {
      subtext.textContent =
        snoozeCount > 0
          ? BTA.Storage.SNOOZE_MESSAGES[Math.min(snoozeCount - 1, 3)]
          : p.subtext;
    }
    if (snoozePill) snoozePill.classList.add('is-hidden');
    if (overlay) overlay.classList.remove('is-hidden');

    BTA.Audio.startAlarm(state.alarm.sound, state.alarm.personality);
  }

  function snoozeAlarm() {
    if (!alarmRinging) return;
    BTA.Audio.stopAlarm();
    alarmRinging = false;
    snoozeCount += 1;

    BTA.Blanket.setRinging(false);
    BTA.Blanket.setSnoozeLevel(snoozeCount);

    if (snoozeCount >= 2) {
      state.room.curtainsOpen = true;
      BTA.Room.applyRoomState(state);
      BTA.Sunrise.applyProgress(1, state.alarm.personality);
    }

    const badge = document.getElementById('snooze-count-badge');
    const subtext = document.getElementById('wakeup-subtext');
    const headline = document.getElementById('wakeup-headline');
    const snoozePill = document.getElementById('snooze-countdown-pill');

    if (badge) badge.textContent = String(snoozeCount);
    if (headline) headline.textContent = 'SNOOZED';
    if (subtext) {
      subtext.textContent = BTA.Storage.SNOOZE_MESSAGES[Math.min(snoozeCount - 1, 3)];
    }
    if (snoozePill) snoozePill.classList.remove('is-hidden');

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
    snoozeCount = 0;

    BTA.Audio.stopAlarm();
    BTA.Audio.playSuccessMorning();

    const overlay = document.getElementById('wakeup-overlay');
    if (overlay) overlay.classList.add('is-hidden');

    const badge = document.getElementById('snooze-count-badge');
    if (badge) badge.textContent = '0';

    state.room.nightMode = false;
    saveAndSync();
    BTA.Sunrise.clearOverrides(false, state.room.weather);

    const unlockedCard = unlockDailyMorningCard();
    const quote = getDailyMorningMessage();
    showMorningMessageCard(quote, unlockedCard);
  }

  function getDailyMorningMessage() {
    const todayKey = BTA.Storage.getTodayKey();
    if (state.dailyMessage && state.dailyMessage.date === todayKey && state.dailyMessage.text) {
      return state.dailyMessage.text;
    }
    const msgs = BTA.Storage.DAILY_MESSAGES;
    const pick = msgs[Math.floor(Math.random() * msgs.length)];
    state.dailyMessage = { date: todayKey, text: pick };
    BTA.Storage.save(state);
    return pick;
  }

  function unlockDailyMorningCard() {
    const todayKey = BTA.Storage.getTodayKey();
    if (state.collection.lastRewardDate === todayKey) {
      return null;
    }

    const unlocked = state.collection.unlocked || {};
    const lockedCards = BTA.Storage.MORNING_CARDS.filter((c) => !unlocked[c.id]);
    if (lockedCards.length === 0) {
      state.collection.lastRewardDate = todayKey;
      BTA.Storage.save(state);
      return null;
    }

    const matched =
      lockedCards.find((c) => c.matchWeather === state.room.weather) ||
      lockedCards.find((c) => c.matchPersonality === state.alarm.personality) ||
      lockedCards[0];

    state.collection.unlocked[matched.id] = {
      date: todayKey,
      unlockedAt: new Date().toISOString(),
    };
    state.collection.lastRewardDate = todayKey;
    BTA.Storage.save(state);
    BTA.Panels.markJustUnlocked(matched.id);
    return matched;
  }

  function showMorningMessageCard(quote, unlockedCard) {
    const cardEl = document.getElementById('morning-message-card');
    const quoteEl = document.getElementById('morning-quote');
    const unlockedChip = document.getElementById('morning-unlocked-chip');
    const unlockedName = document.getElementById('unlocked-card-name');

    if (quoteEl) quoteEl.textContent = `“${quote}”`;
    if (unlockedChip && unlockedName) {
      if (unlockedCard) {
        unlockedName.textContent = unlockedCard.title;
        unlockedChip.classList.remove('is-hidden');
      } else {
        unlockedChip.classList.add('is-hidden');
      }
    }
    if (cardEl) cardEl.classList.remove('is-hidden');
  }

  function startSunrisePreview() {
    const bar = document.getElementById('sunrise-preview-bar');
    const scrubber = document.getElementById('sunrise-scrubber');
    const stageLabel = document.getElementById('preview-stage-label');
    const playPauseBtn = document.getElementById('btn-preview-playpause');

    if (bar) bar.classList.remove('is-hidden');

    BTA.Sunrise.startPreview(state.alarm.personality, {
      onChange: (pct, label, playing) => {
        if (scrubber) scrubber.value = String(Math.round(pct));
        if (stageLabel && label) stageLabel.textContent = label;
        if (playPauseBtn) playPauseBtn.textContent = playing ? 'Pause' : 'Play';
      },
      onComplete: () => {
        if (playPauseBtn) playPauseBtn.textContent = 'Replay';
      },
    });
  }

  function hideSunrisePreviewBar() {
    const bar = document.getElementById('sunrise-preview-bar');
    if (bar) bar.classList.add('is-hidden');
  }

  // Handle clicks dispatched from 3D Raycasting
  window.BTA.on3DObjectClick = (type) => {
    BTA.Audio.unlock();
    if (type === 'clock') {
      BTA.Audio.playClickChime(659.25);
      BTA.Panels.openPanel('alarm');
    } else if (type === 'clock-button') {
      if (alarmRinging) {
        snoozeAlarm();
      } else {
        state.alarm.enabled = !state.alarm.enabled;
        BTA.Audio.playClickChime(state.alarm.enabled ? 783.99 : 440);
        saveAndSync();
        BTA.Panels.renderAll();
      }
    } else if (type === 'lamp') {
      state.room.lampOn = !state.room.lampOn;
      BTA.Audio.playClickChime(state.room.lampOn ? 740 : 493.88);
      saveAndSync();
    } else if (type === 'curtains') {
      state.room.curtainsOpen = !state.room.curtainsOpen;
      BTA.Audio.playClickChime(state.room.curtainsOpen ? 783.99 : 523.25);
      saveAndSync();
    } else if (type === 'pillow-left' || type === 'pillow-right') {
      BTA.Audio.playClickChime(880);
      BTA.Room.showPillowWhisper();
    } else if (type === 'blanket' && !alarmRinging) {
      // Gentle tuck-in reset if blanket was previously pulled down
      BTA.Audio.playClickChime(523.25);
      BTA.Blanket.reset();
    }
  };

  function bindUIControls() {
    document.querySelectorAll('[data-weather-pick]').forEach((chip) => {
      chip.addEventListener('click', () => {
        BTA.Audio.unlock();
        state.room.weather = chip.dataset.weatherPick;
        BTA.Audio.playClickChime(659.25);
        saveAndSync();
      });
    });

    const hudAlarmPill = document.getElementById('hud-alarm-pill');
    if (hudAlarmPill) {
      hudAlarmPill.addEventListener('click', () => BTA.Panels.openPanel('alarm'));
    }

    const nightToggleBtn = document.getElementById('btn-toggle-night');
    if (nightToggleBtn) {
      nightToggleBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        BTA.Sunrise.stopPreview(false);
        hideSunrisePreviewBar();
        state.room.nightMode = !state.room.nightMode;
        BTA.Audio.playClickChime(state.room.nightMode ? 440 : 659.25);
        saveAndSync();
      });
    }

    const previewSunriseBtn = document.getElementById('btn-preview-sunrise');
    if (previewSunriseBtn) {
      previewSunriseBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        startSunrisePreview();
      });
    }

    const testAlarmBtn = document.getElementById('btn-test-alarm');
    if (testAlarmBtn) {
      testAlarmBtn.addEventListener('click', () => {
        BTA.Audio.unlock();
        BTA.Blanket.reset();
        snoozeCount = 0;
        triggerAlarm();
      });
    }

    const scrubber = document.getElementById('sunrise-scrubber');
    if (scrubber) {
      scrubber.addEventListener('input', () => {
        BTA.Sunrise.setPreviewProgress(parseInt(scrubber.value, 10), state.alarm.personality);
      });
    }
    const playPauseBtn = document.getElementById('btn-preview-playpause');
    if (playPauseBtn) {
      playPauseBtn.addEventListener('click', () => {
        if (playPauseBtn.textContent === 'Replay') {
          startSunrisePreview();
        } else {
          BTA.Sunrise.togglePreviewPlay();
        }
      });
    }
    const exitPreviewBtn = document.getElementById('btn-preview-exit');
    if (exitPreviewBtn) {
      exitPreviewBtn.addEventListener('click', () => {
        BTA.Sunrise.stopPreview(true);
        hideSunrisePreviewBar();
        saveAndSync();
      });
    }

    const snoozeBtn = document.getElementById('btn-snooze');
    if (snoozeBtn) snoozeBtn.addEventListener('click', snoozeAlarm);

    const accWakeBtn = document.getElementById('btn-accessible-wake');
    if (accWakeBtn) {
      accWakeBtn.addEventListener('click', () => {
        BTA.Blanket.animateDismiss();
      });
    }

    const dismissDuringSnoozeBtn = document.getElementById('btn-dismiss-during-snooze');
    if (dismissDuringSnoozeBtn) {
      dismissDuringSnoozeBtn.addEventListener('click', () => {
        BTA.Blanket.animateDismiss();
      });
    }

    const closeMsgBtn = document.getElementById('btn-close-morning-msg');
    if (closeMsgBtn) {
      closeMsgBtn.addEventListener('click', () => {
        document.getElementById('morning-message-card').classList.add('is-hidden');
        BTA.Blanket.reset();
      });
    }
    const openJournalBtn = document.getElementById('btn-open-journal-from-morning');
    if (openJournalBtn) {
      openJournalBtn.addEventListener('click', () => {
        document.getElementById('morning-message-card').classList.add('is-hidden');
        BTA.Blanket.reset();
        BTA.Panels.openPanel('journal');
      });
    }
    const openCollectionBtn = document.getElementById('btn-view-collection-from-morning');
    if (openCollectionBtn) {
      openCollectionBtn.addEventListener('click', () => {
        document.getElementById('morning-message-card').classList.add('is-hidden');
        BTA.Blanket.reset();
        BTA.Panels.openPanel('collection');
      });
    }

    document.addEventListener('pointerdown', () => BTA.Audio.unlock(), { once: true });
  }

  function init() {
    BTA.Audio.setVolume(state.settings.volume);
    BTA.Room.initAmbientDecor();
    BTA.Blanket.init({
      onDismiss: dismissAlarm,
    });

    BTA.Panels.init({
      getState: () => state,
      saveAndSync,
      actions: {
        startSunrisePreview,
        resetAllData: () => {
          state = BTA.Storage.reset();
          BTA.Audio.stopAlarm();
          BTA.Audio.stopAmbient();
          BTA.Blanket.reset();
          saveAndSync();
          BTA.Panels.renderAll();
        },
      },
    });

    bindUIControls();
    saveAndSync();
    tick();
    window.setInterval(tick, 1000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
