/* ==========================================================================
   SHIN NOHARA'S ALARM — Panels (12H Alarm, Customize, Window, Drawers, Art)
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Panels = (() => {
  let activePanel = null;
  let getStateFn = null;
  let saveAndSyncFn = null;
  let onReturnRoomFn = null;

  function init({ getState, saveAndSync, onReturnRoom } = {}) {
    getStateFn = getState;
    saveAndSyncFn = saveAndSync;
    onReturnRoomFn = onReturnRoom || null;

    bindDrawerChrome();
    bindAlarmPanel();
    bindCustomizePanel();
    bindWindowPanel();
    bindDrawerNotePanel();
    bindJournalPanel();
    renderAll();
  }

  function openPanel(name) {
    const backdrop = document.getElementById('drawer-backdrop');
    document.querySelectorAll('.editorial-drawer').forEach((el) => el.classList.add('is-hidden'));

    if (!name || name === 'home') {
      activePanel = null;
      if (backdrop) backdrop.classList.add('is-hidden');
      BTA.Audio.stopPreview();
      return;
    }

    const panel = document.getElementById(`panel-${name}`);
    if (!panel) return;
    activePanel = name;
    renderAll();
    panel.classList.remove('is-hidden');
    if (backdrop) backdrop.classList.remove('is-hidden');
  }

  function closeAllAndReturn() {
    openPanel('home');
    if (onReturnRoomFn) onReturnRoomFn();
  }

  function bindDrawerChrome() {
    const backdrop = document.getElementById('drawer-backdrop');
    if (backdrop) backdrop.addEventListener('click', closeAllAndReturn);

    document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
      btn.addEventListener('click', closeAllAndReturn);
    });

    [
      'btn-close-alarm-panel',
      'btn-return-from-alarm',
      'btn-close-window-panel',
      'btn-return-from-window',
      'btn-close-drawer-note',
      'btn-return-from-drawer',
      'btn-close-journal-panel',
      'btn-return-from-journal',
      'btn-close-lower-drawer',
      'btn-return-from-lower-drawer',
      'btn-close-wall-art',
      'btn-return-from-wall-art',
    ].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', closeAllAndReturn);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activePanel) {
        closeAllAndReturn();
      }
    });
  }

  function bindAlarmPanel() {
    const hourInput = document.getElementById('alarm-hour');
    const minInput = document.getElementById('alarm-minute');
    const enabledCheck = document.getElementById('alarm-enabled');
    const volRange = document.getElementById('setting-volume');

    document.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = getStateFn();
        const step = btn.dataset.step;
        if (step === 'hour-up') s.alarm.hour = s.alarm.hour >= 12 ? 1 : s.alarm.hour + 1;
        if (step === 'hour-down') s.alarm.hour = s.alarm.hour <= 1 ? 12 : s.alarm.hour - 1;
        if (step === 'min-up') s.alarm.minute = (s.alarm.minute + 1) % 60;
        if (step === 'min-down') s.alarm.minute = (s.alarm.minute + 59) % 60;
        BTA.Audio.playClickChime(600);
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
        BTA.Audio.playClickChime(660);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    if (enabledCheck) {
      enabledCheck.addEventListener('change', () => {
        const s = getStateFn();
        s.alarm.enabled = enabledCheck.checked;
        BTA.Audio.playClickChime(enabledCheck.checked ? 760 : 440);
        saveAndSyncFn();
        renderAlarmPanel();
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
        BTA.Audio.playClickChime(620);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    document.querySelectorAll('#alarm-sounds .choice-card').forEach((card) => {
      card.addEventListener('click', () => {
        const s = getStateFn();
        s.alarm.sound = card.dataset.sound;
        BTA.Audio.unlock();
        BTA.Audio.previewAlarmSound(s.alarm.sound);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    });

    if (volRange) {
      volRange.addEventListener('input', () => {
        const s = getStateFn();
        const v = parseInt(volRange.value, 10);
        s.settings.volume = v;
        BTA.Audio.setVolume(v);
        saveAndSyncFn();
        renderAlarmPanel();
      });
    }
  }

  function renderAlarmPanel() {
    const s = getStateFn();
    const { alarm, settings } = s;

    const hourInput = document.getElementById('alarm-hour');
    const minInput = document.getElementById('alarm-minute');
    const enabledCheck = document.getElementById('alarm-enabled');
    const volRange = document.getElementById('setting-volume');
    const volPct = document.getElementById('volume-pct');

    if (hourInput) hourInput.value = String(alarm.hour);
    if (minInput) minInput.value = String(alarm.minute).padStart(2, '0');
    if (enabledCheck) enabledCheck.checked = alarm.enabled;
    if (volRange) volRange.value = String(settings.volume);
    if (volPct) volPct.textContent = `${settings.volume}%`;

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
  }

  function bindCustomizePanel() {
    document.querySelectorAll('#custom-bed-designs [data-bed-design]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = getStateFn();
        s.customization.bedDesign = btn.dataset.bedDesign;
        BTA.Audio.playClickChime(660);
        saveAndSyncFn();
        renderCustomizePanel();
      });
    });

    const resetBtn = document.getElementById('btn-reset-custom');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const s = getStateFn();
        BTA.Storage.resetCustomization(s);
        BTA.Audio.playClickChime(540);
        saveAndSyncFn();
        renderCustomizePanel();
      });
    }
  }

  function renderSwatchGroup(containerId, swatches, activeId, onPick) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    swatches.forEach((sw) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch-btn${sw.id === activeId ? ' is-active' : ''}`;
      btn.title = sw.label;
      btn.setAttribute('aria-label', sw.label);
      btn.style.background = sw.swatch || sw.id;
      btn.addEventListener('click', () => onPick(sw.id));
      el.appendChild(btn);
    });
  }

  function renderCustomizePanel() {
    const s = getStateFn();
    const c = s.customization;

    document.querySelectorAll('#custom-bed-designs [data-bed-design]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.bedDesign === c.bedDesign);
    });

    renderSwatchGroup('swatch-wallpaper', BTA.Storage.WALLPAPER_SWATCHES, c.wallpaperColor, (id) => {
      s.customization.wallpaperColor = id;
      BTA.Audio.playClickChime(640);
      saveAndSyncFn();
      renderCustomizePanel();
    });

    renderSwatchGroup('swatch-blanket', BTA.Storage.BLANKET_SWATCHES, c.blanketColor, (id) => {
      s.customization.blanketColor = id;
      BTA.Audio.playClickChime(640);
      saveAndSyncFn();
      renderCustomizePanel();
    });

    renderSwatchGroup('swatch-curtain', BTA.Storage.CURTAIN_SWATCHES, c.curtainColor, (id) => {
      s.customization.curtainColor = id;
      BTA.Audio.playClickChime(640);
      saveAndSyncFn();
      renderCustomizePanel();
    });
  }

  function bindWindowPanel() {
    document.querySelectorAll('#window-weather-grid [data-weather-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = getStateFn();
        s.room.weather = btn.dataset.weatherPick;
        BTA.Audio.playClickChime(650);
        saveAndSyncFn();
        renderWindowPanel();
      });
    });

    const curtainToggle = document.getElementById('toggle-curtains');
    if (curtainToggle) {
      curtainToggle.addEventListener('change', () => {
        const s = getStateFn();
        s.room.curtainsOpen = curtainToggle.checked;
        BTA.Audio.playClickChime(curtainToggle.checked ? 740 : 520);
        saveAndSyncFn();
      });
    }

    const envToggle = document.getElementById('toggle-env-sound');
    if (envToggle) {
      envToggle.addEventListener('change', () => {
        const s = getStateFn();
        s.room.envSoundEnabled = envToggle.checked;
        BTA.Audio.unlock();
        saveAndSyncFn();
        renderWindowPanel();
      });
    }

    document.querySelectorAll('#env-sound-mode [data-env-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = getStateFn();
        s.room.envSoundMode = btn.dataset.envMode;
        s.room.envSoundEnabled = true;
        BTA.Audio.unlock();
        saveAndSyncFn();
        renderWindowPanel();
      });
    });
  }

  function renderWindowPanel() {
    const s = getStateFn();
    const { room } = s;

    document.querySelectorAll('#window-weather-grid [data-weather-pick]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.weatherPick === room.weather);
    });
    const curtainToggle = document.getElementById('toggle-curtains');
    if (curtainToggle) curtainToggle.checked = room.curtainsOpen;

    const envToggle = document.getElementById('toggle-env-sound');
    if (envToggle) envToggle.checked = room.envSoundEnabled;

    document.querySelectorAll('#env-sound-mode [data-env-mode]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.envMode === (room.envSoundMode || 'weather'));
    });
  }

  function bindDrawerNotePanel() {
    const toggleBtn = document.getElementById('btn-toggle-drawer-open');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        closeAllAndReturn();
      });
    }
    const openJournalBtn = document.getElementById('btn-open-journal-from-note');
    if (openJournalBtn) {
      openJournalBtn.addEventListener('click', () => {
        BTA.Audio.playClickChime(700);
        openPanel('journal');
      });
    }
  }

  function formatJournalStamp() {
    const d = new Date();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function bindJournalPanel() {
    const form = document.getElementById('journal-composer');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = document.getElementById('journal-new-title');
      const bodyInput = document.getElementById('journal-new-body');
      const remCheck = document.getElementById('journal-new-reminder');
      const title = (titleInput?.value || '').trim();
      const body = (bodyInput?.value || '').trim();
      if (!title && !body) return;

      const s = getStateFn();
      if (!Array.isArray(s.journal)) s.journal = [];
      s.journal.unshift({
        id: `note-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title: title || (remCheck?.checked ? 'Quick Reminder' : 'Bedroom Note'),
        body,
        isReminder: Boolean(remCheck?.checked),
        done: false,
        updatedAt: formatJournalStamp(),
      });
      if (titleInput) titleInput.value = '';
      if (bodyInput) bodyInput.value = '';
      if (remCheck) remCheck.checked = false;

      BTA.Audio.playClickChime(740);
      saveAndSyncFn();
      renderJournalPanel();
    });
  }

  function renderJournalPanel() {
    const listEl = document.getElementById('journal-entries-list');
    if (!listEl) return;
    const s = getStateFn();
    const entries = Array.isArray(s.journal) ? s.journal : [];
    listEl.innerHTML = '';

    entries.forEach((entry) => {
      const card = document.createElement('div');
      card.className = `journal-entry-card${entry.done ? ' is-done' : ''}`;

      const topRow = document.createElement('div');
      topRow.className = 'journal-entry-top';

      const titleEl = document.createElement('input');
      titleEl.type = 'text';
      titleEl.className = 'journal-entry-title';
      titleEl.value = entry.title || '';
      titleEl.placeholder = 'Note title…';
      titleEl.addEventListener('input', () => {
        entry.title = titleEl.value;
        entry.updatedAt = formatJournalStamp();
        BTA.Storage.save(s);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'journal-del-btn';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        s.journal = s.journal.filter((item) => item.id !== entry.id);
        BTA.Audio.playClickChime(460);
        saveAndSyncFn();
        renderJournalPanel();
      });

      topRow.appendChild(titleEl);
      topRow.appendChild(delBtn);

      const bodyEl = document.createElement('textarea');
      bodyEl.className = 'journal-entry-body';
      bodyEl.rows = 2;
      bodyEl.value = entry.body || '';
      bodyEl.placeholder = 'Write here…';
      bodyEl.addEventListener('input', () => {
        entry.body = bodyEl.value;
        entry.updatedAt = formatJournalStamp();
        BTA.Storage.save(s);
      });

      const metaRow = document.createElement('div');
      metaRow.className = 'journal-entry-meta';

      const doneLabel = document.createElement('label');
      doneLabel.className = 'journal-reminder-toggle';
      const doneCheck = document.createElement('input');
      doneCheck.type = 'checkbox';
      doneCheck.checked = Boolean(entry.done);
      doneCheck.addEventListener('change', () => {
        entry.done = doneCheck.checked;
        card.classList.toggle('is-done', entry.done);
        BTA.Audio.playClickChime(entry.done ? 780 : 580);
        BTA.Storage.save(s);
      });
      const doneSpan = document.createElement('span');
      doneSpan.textContent = entry.isReminder ? 'Reminder done' : 'Pin / Done';
      doneLabel.appendChild(doneCheck);
      doneLabel.appendChild(doneSpan);

      const dateSpan = document.createElement('span');
      dateSpan.textContent = entry.updatedAt || 'Saved';

      metaRow.appendChild(doneLabel);
      metaRow.appendChild(dateSpan);

      card.appendChild(topRow);
      card.appendChild(bodyEl);
      card.appendChild(metaRow);
      listEl.appendChild(card);
    });
  }

  function renderAll() {
    renderAlarmPanel();
    renderCustomizePanel();
    renderWindowPanel();
    renderJournalPanel();
  }

  return {
    init,
    openPanel,
    closeAllAndReturn,
    renderAll,
  };
})();
