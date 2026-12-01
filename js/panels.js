/* ==========================================================================
   BEYOND THE ALARM — Drawers: Alarm, Collection, Journal, Bedtime, Settings
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Panels = (() => {
  let activePanelId = null;
  let selectedMood = 'happy';
  let justUnlockedCardId = null;
  let sleepTimerSeconds = 0;
  let sleepTimerInterval = null;
  let getStateFn = null;
  let saveAndSyncFn = null;
  let actionsFn = {};

  function init({ getState, saveAndSync, actions }) {
    getStateFn = getState;
    saveAndSyncFn = saveAndSync;
    actionsFn = actions || {};

    bindDrawerNavigation();
    bindAlarmForm();
    bindJournalForm();
    bindBedtimePanel();
    bindSettingsPanel();

    renderAll();
  }

  function openPanel(name) {
    const id = name && name !== 'home' ? `panel-${name}` : null;
    const backdrop = document.getElementById('drawer-backdrop');

    document.querySelectorAll('.editorial-drawer').forEach((el) => {
      el.classList.add('is-hidden');
    });

    document.querySelectorAll('.nav-pill').forEach((pill) => {
      pill.classList.toggle('is-active', pill.dataset.nav === (name || 'home'));
    });

    if (!id) {
      activePanelId = null;
      if (backdrop) backdrop.classList.add('is-hidden');
      return;
    }

    const panel = document.getElementById(id);
    if (!panel) return;
    activePanelId = id;
    renderAll();
    panel.classList.remove('is-hidden');
    if (backdrop) backdrop.classList.remove('is-hidden');
  }

  function closeDrawer() {
    openPanel('home');
  }

  function bindDrawerNavigation() {
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        BTA.Audio.unlock();
        BTA.Audio.playClickChime(659.25);
        openPanel(btn.dataset.nav);
      });
    });

    const brandBtn = document.getElementById('btn-home-brand');
    if (brandBtn) brandBtn.addEventListener('click', () => openPanel('home'));

    const backdrop = document.getElementById('drawer-backdrop');
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
      btn.addEventListener('click', closeDrawer);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activePanelId) {
        closeDrawer();
      }
    });
  }

  function bindAlarmForm() {
    const hourInput = document.getElementById('alarm-hour');
    const minInput = document.getElementById('alarm-minute');
    const enabledCheck = document.getElementById('alarm-enabled');
    const labelInput = document.getElementById('alarm-label');

    document.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = getStateFn();
        const step = btn.dataset.step;
        if (step === 'hour-up') s.alarm.hour = s.alarm.hour >= 12 ? 1 : s.alarm.hour + 1;
        if (step === 'hour-down') s.alarm.hour = s.alarm.hour <= 1 ? 12 : s.alarm.hour - 1;
        if (step === 'min-up') s.alarm.minute = (s.alarm.minute + 1) % 60;
        if (step === 'min-down') s.alarm.minute = (s.alarm.minute + 59) % 60;
        BTA.Audio.playClickChime(587.33);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    if (hourInput) {
      hourInput.addEventListener('change', () => {
        const s = getStateFn();
        const val = parseInt(hourInput.value, 10);
        s.alarm.hour = Number.isNaN(val) ? 7 : Math.max(1, Math.min(12, val));
        saveAndSyncFn();
        renderAlarmPanel();
      });
    }

    if (minInput) {
      minInput.addEventListener('change', () => {
        const s = getStateFn();
        const val = parseInt(minInput.value, 10);
        s.alarm.minute = Number.isNaN(val) ? 0 : Math.max(0, Math.min(59, val));
        saveAndSyncFn();
        renderAlarmPanel();
      });
    }

    document.querySelectorAll('.ampm-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = getStateFn();
        s.alarm.ampm = btn.dataset.ampm;
        BTA.Audio.playClickChime(659.25);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    if (enabledCheck) {
      enabledCheck.addEventListener('change', () => {
        const s = getStateFn();
        s.alarm.enabled = enabledCheck.checked;
        BTA.Audio.playClickChime(enabledCheck.checked ? 783.99 : 440);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    }

    if (labelInput) {
      labelInput.addEventListener('input', () => {
        const s = getStateFn();
        s.alarm.label = labelInput.value;
        saveAndSyncFn();
      });
    }

    document.querySelectorAll('#alarm-days .day-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const s = getStateFn();
        const day = parseInt(chip.dataset.day, 10);
        const idx = s.alarm.days.indexOf(day);
        if (idx >= 0) s.alarm.days.splice(idx, 1);
        else s.alarm.days.push(day);
        s.alarm.days.sort((a, b) => a - b);
        BTA.Audio.playClickChime(587.33);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    document.querySelectorAll('#alarm-sounds .choice-card').forEach((card) => {
      card.addEventListener('click', () => {
        const s = getStateFn();
        s.alarm.sound = card.dataset.sound;
        BTA.Audio.unlock();
        BTA.Audio.playAlarmPattern(s.alarm.sound, s.alarm.personality);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    document.querySelectorAll('#alarm-personalities .personality-card').forEach((card) => {
      card.addEventListener('click', () => {
        const s = getStateFn();
        s.alarm.personality = card.dataset.personality;
        BTA.Audio.playClickChime(698.46);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    const saveNightBtn = document.getElementById('btn-save-enter-night');
    if (saveNightBtn) {
      saveNightBtn.addEventListener('click', () => {
        const s = getStateFn();
        s.alarm.enabled = true;
        s.room.nightMode = true;
        BTA.Audio.playClickChime(523.25);
        saveAndSyncFn();
        closeDrawer();
      });
    }

    const previewBtn = document.getElementById('btn-drawer-preview-sunrise');
    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        closeDrawer();
        if (actionsFn.startSunrisePreview) actionsFn.startSunrisePreview();
      });
    }
  }

  function renderAlarmPanel() {
    const s = getStateFn();
    const { alarm } = s;

    const hourInput = document.getElementById('alarm-hour');
    const minInput = document.getElementById('alarm-minute');
    const enabledCheck = document.getElementById('alarm-enabled');
    const labelInput = document.getElementById('alarm-label');

    if (hourInput) hourInput.value = alarm.hour;
    if (minInput) minInput.value = String(alarm.minute).padStart(2, '0');
    if (enabledCheck) enabledCheck.checked = alarm.enabled;
    if (labelInput && document.activeElement !== labelInput) {
      labelInput.value = alarm.label || '';
    }

    document.querySelectorAll('.ampm-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.ampm === alarm.ampm);
    });
    document.querySelectorAll('#alarm-days .day-chip').forEach((chip) => {
      const day = parseInt(chip.dataset.day, 10);
      chip.classList.toggle('is-active', alarm.days.includes(day));
    });
    document.querySelectorAll('#alarm-sounds .choice-card').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.sound === alarm.sound);
    });
    document.querySelectorAll('#alarm-personalities .personality-card').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.personality === alarm.personality);
    });
  }

  function renderCollectionPanel() {
    const s = getStateFn();
    const grid = document.getElementById('collection-grid');
    const stats = document.getElementById('collection-stats');
    const navCount = document.getElementById('nav-collection-count');
    const cards = BTA.Storage.MORNING_CARDS;
    const unlockedMap = s.collection.unlocked || {};
    const unlockedCount = Object.keys(unlockedMap).filter((id) => cards.some((c) => c.id === id)).length;

    if (navCount) navCount.textContent = String(unlockedCount);
    if (stats) {
      stats.innerHTML = `<span>Collected Morning Cards</span><span>${unlockedCount} / ${cards.length}</span>`;
    }
    if (!grid) return;

    grid.innerHTML = cards
      .map((card) => {
        const entry = unlockedMap[card.id];
        const isUnlocked = Boolean(entry);
        const justClass = justUnlockedCardId === card.id ? 'is-just-unlocked' : '';
        if (isUnlocked) {
          return `
            <article class="morning-card-tile is-unlocked ${justClass}" style="background: ${card.gradient}">
              <div>
                <div class="card-art-orb">${card.icon}</div>
                <h3 class="card-tile-title">${card.title}</h3>
                <p class="card-tile-desc">${card.desc}</p>
              </div>
              <div class="card-stamp">Unlocked · ${entry.date}</div>
            </article>
          `;
        }
        return `
          <article class="morning-card-tile is-locked">
            <div>
              <div class="card-art-orb">?</div>
              <h3 class="card-tile-title">${card.title}</h3>
              <p class="card-tile-desc">Pull away your morning blanket to unlock this card.</p>
            </div>
            <div class="card-stamp">Locked</div>
          </article>
        `;
      })
      .join('');
  }

  function markJustUnlocked(cardId) {
    justUnlockedCardId = cardId;
    renderCollectionPanel();
  }

  function bindJournalForm() {
    document.querySelectorAll('#journal-moods .mood-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedMood = chip.dataset.mood;
        document.querySelectorAll('#journal-moods .mood-chip').forEach((c) => {
          c.classList.toggle('is-active', c === chip);
        });
        BTA.Audio.playClickChime(659.25);
      });
    });

    const form = document.getElementById('journal-form');
    const noteEl = document.getElementById('journal-note');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const s = getStateFn();
        const now = new Date();
        const noteText = noteEl ? noteEl.value.trim() : '';
        s.journal.unshift({
          id: `j_${Date.now()}`,
          date: BTA.Storage.getTodayKey(now),
          timeLabel: now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
          mood: selectedMood,
          note: noteText || 'Quiet morning check-in.',
        });
        if (noteEl) noteEl.value = '';
        BTA.Audio.playSuccessMorning();
        saveAndSyncFn();
        renderJournalPanel();
      });
    }
  }

  function renderJournalPanel() {
    const s = getStateFn();
    const strip = document.getElementById('journal-calendar-strip');
    const list = document.getElementById('journal-entries');
    const monthLabel = document.getElementById('journal-month-label');
    const now = new Date();

    if (monthLabel) {
      monthLabel.textContent = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    const entryDates = new Set(s.journal.map((item) => item.date));
    const todayKey = BTA.Storage.getTodayKey(now);

    if (strip) {
      const daysHtml = [];
      for (let offset = 13; offset >= 0; offset--) {
        const d = new Date(now);
        d.setDate(now.getDate() - offset);
        const key = BTA.Storage.getTodayKey(d);
        const has = entryDates.has(key) ? 'has-entry' : '';
        const isToday = key === todayKey ? 'is-today' : '';
        daysHtml.push(`<div class="cal-day-pill ${has} ${isToday}" title="${key}">${d.getDate()}</div>`);
      }
      strip.innerHTML = daysHtml.join('');
    }

    if (!list) return;
    if (s.journal.length === 0) {
      list.innerHTML = `<p class="empty-state-note">No morning entries yet. Select a mood above to capture how today begins.</p>`;
      return;
    }

    const moodLabels = {
      happy: '☀ Happy',
      sleepy: '☁ Sleepy',
      exhausted: '☾ Exhausted',
      excited: '✦ Excited',
      neutral: '○ Neutral',
    };

    list.innerHTML = s.journal
      .map((entry) => {
        const safeNote = escapeHtml(entry.note);
        return `
          <article class="journal-entry-card">
            <div class="journal-entry-top">
              <span class="journal-entry-mood">${moodLabels[entry.mood] || entry.mood}</span>
              <span>${entry.date} · ${entry.timeLabel}</span>
            </div>
            <p class="journal-entry-note">${safeNote}</p>
          </article>
        `;
      })
      .join('');
  }

  function bindBedtimePanel() {
    document.querySelectorAll('#bedtime-sounds .choice-card').forEach((card) => {
      card.addEventListener('click', () => {
        const type = card.dataset.ambient;
        BTA.Audio.unlock();
        BTA.Audio.startAmbient(type);
        renderBedtimePanel();
      });
    });

    document.querySelectorAll('#sleep-timer-chips .day-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const mins = parseInt(chip.dataset.minutes, 10);
        startSleepTimer(mins);
        renderBedtimePanel();
      });
    });

    const startBtn = document.getElementById('btn-start-bedtime');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        const s = getStateFn();
        BTA.Audio.unlock();
        s.room.nightMode = true;
        s.room.lampOn = false;
        s.room.curtainsOpen = false;
        if (BTA.Audio.getActiveAmbient() === 'off') {
          BTA.Audio.startAmbient('rain');
        }
        if (sleepTimerSeconds <= 0) {
          startSleepTimer(30);
        }
        saveAndSyncFn();
        renderBedtimePanel();
        closeDrawer();
      });
    }

    const stopBtn = document.getElementById('btn-stop-bedtime');
    if (stopBtn) {
      stopBtn.addEventListener('click', () => {
        const s = getStateFn();
        s.room.nightMode = false;
        s.room.curtainsOpen = true;
        BTA.Audio.stopAmbient();
        startSleepTimer(0);
        saveAndSyncFn();
        renderBedtimePanel();
      });
    }
  }

  function startSleepTimer(minutes) {
    if (sleepTimerInterval) {
      clearInterval(sleepTimerInterval);
      sleepTimerInterval = null;
    }
    sleepTimerSeconds = minutes > 0 ? minutes * 60 : 0;
    updateSleepTimerLabel();
    if (sleepTimerSeconds <= 0) return;

    sleepTimerInterval = window.setInterval(() => {
      sleepTimerSeconds -= 1;
      updateSleepTimerLabel();
      if (sleepTimerSeconds <= 0) {
        clearInterval(sleepTimerInterval);
        sleepTimerInterval = null;
        BTA.Audio.stopAmbient();
        renderBedtimePanel();
      }
    }, 1000);
  }

  function updateSleepTimerLabel() {
    const status = document.getElementById('sleep-timer-status');
    if (!status) return;
    if (sleepTimerSeconds <= 0) {
      status.textContent = 'No timer running';
      return;
    }
    const mm = String(Math.floor(sleepTimerSeconds / 60)).padStart(2, '0');
    const ss = String(sleepTimerSeconds % 60).padStart(2, '0');
    status.textContent = `Fading into quiet in ${mm}:${ss}`;
  }

  function renderBedtimePanel() {
    const s = getStateFn();
    const { alarm } = s;
    const tEl = document.getElementById('bedtime-alarm-time');
    const mEl = document.getElementById('bedtime-alarm-meta');
    const p = BTA.Storage.PERSONALITIES[alarm.personality];
    if (tEl) tEl.textContent = `${alarm.hour}:${String(alarm.minute).padStart(2, '0')} ${alarm.ampm}`;
    if (mEl) mEl.textContent = `${p ? p.name : 'Gentle Wake Up'} · ${alarm.enabled ? 'Active' : 'Off'}`;

    const activeAmb = BTA.Audio.getActiveAmbient();
    document.querySelectorAll('#bedtime-sounds .choice-card').forEach((c) => {
      c.classList.toggle('is-active', c.dataset.ambient === activeAmb);
    });
    updateSleepTimerLabel();
  }

  function bindSettingsPanel() {
    const check24 = document.getElementById('setting-24h');
    const volRange = document.getElementById('setting-volume');
    const volPct = document.getElementById('volume-pct');

    if (check24) {
      check24.addEventListener('change', () => {
        const s = getStateFn();
        s.settings.use24h = check24.checked;
        saveAndSyncFn();
      });
    }

    if (volRange) {
      volRange.addEventListener('input', () => {
        const s = getStateFn();
        const v = parseInt(volRange.value, 10);
        s.settings.volume = v;
        if (volPct) volPct.textContent = `${v}%`;
        BTA.Audio.setVolume(v);
        saveAndSyncFn();
      });
    }

    const testAudioBtn = document.getElementById('btn-test-sound-audio');
    if (testAudioBtn) {
      testAudioBtn.addEventListener('click', () => {
        const s = getStateFn();
        BTA.Audio.unlock();
        BTA.Audio.playAlarmPattern(s.alarm.sound, s.alarm.personality);
      });
    }

    const resetBtn = document.getElementById('btn-reset-data');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (actionsFn.resetAllData) actionsFn.resetAllData();
      });
    }
  }

  function renderSettingsPanel() {
    const s = getStateFn();
    const check24 = document.getElementById('setting-24h');
    const volRange = document.getElementById('setting-volume');
    const volPct = document.getElementById('volume-pct');

    if (check24) check24.checked = s.settings.use24h;
    if (volRange) volRange.value = s.settings.volume;
    if (volPct) volPct.textContent = `${s.settings.volume}%`;
  }

  function renderAll() {
    renderAlarmPanel();
    renderCollectionPanel();
    renderJournalPanel();
    renderBedtimePanel();
    renderSettingsPanel();
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return {
    init,
    openPanel,
    closeDrawer,
    renderAll,
    markJustUnlocked,
  };
})();

