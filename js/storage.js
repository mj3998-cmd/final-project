/* ==========================================================================
   SHIN NOHARA'S ALARM — LocalStorage State, 4 MP3 Tracks, Journal & Defaults
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Storage = (() => {
  const STORAGE_KEY = 'shinNoharaAlarm_v1';

  const ALARM_SOUNDS = [
    { id: 'ora_ninkimono', label: 'Ora wa Ninkimono', file: 'assets/audio/ora-wa-ninkimono.mp3' },
    { id: 'kimi_100', label: 'Kimi ni 100%', file: 'assets/audio/kimi-ni-100-percent.mp3' },
    { id: 'dame_dame', label: 'Dame Dame no Uta', file: 'assets/audio/dame-dame-no-uta.mp3' },
    { id: 'doubutsuen', label: 'Doubutsuen wa Taihen da', file: 'assets/audio/doubutsuen-wa-taihen-da.mp3' },
  ];

  const SNOOZE_MESSAGES = [
    'Just five more minutes?',
    'Again?',
    'Your bed is getting too comfortable.',
    'Mom is right outside the door!',
  ];

  const PILLOW_MESSAGES = [
    'The pillows feel soft and warm.',
    'One slow breath before getting up.',
    'Double-click Shiro under the bed to call him out!',
  ];

  const WALLPAPER_SWATCHES = [
    { id: '#a9d69a', label: 'Light Green (Default)' },
    { id: '#eae3d5', label: 'Warm Ivory' },
    { id: '#c5d8e6', label: 'Soft Sky' },
    { id: '#e8cfc6', label: 'Dusty Peach' },
    { id: '#cfc8dc', label: 'Muted Lavender' },
  ];

  const BLANKET_SWATCHES = [
    { id: 'original', label: 'Original Pattern', swatch: 'linear-gradient(135deg, #1e54ba 50%, #9be0eb 50%)' },
    { id: '#1e54ba', label: 'Royal Blue', swatch: '#1e54ba' },
    { id: '#ebe4d6', label: 'Warm Cream', swatch: '#ebe4d6' },
    { id: '#7c9c7d', label: 'Sage Green', swatch: '#7c9c7d' },
    { id: '#c77c72', label: 'Terracotta Rose', swatch: '#c77c72' },
    { id: '#454a54', label: 'Charcoal Slate', swatch: '#454a54' },
  ];

  const CURTAIN_SWATCHES = [
    { id: '#b9423e', label: 'Red (Default)' },
    { id: '#ebe5da', label: 'Warm Ivory' },
    { id: '#d89b3c', label: 'Mustard Gold' },
    { id: '#5b7896', label: 'Slate Blue' },
    { id: '#6f8f72', label: 'Sage Green' },
  ];

  function createDefaultJournal() {
    return [
      {
        id: 'note-welcome',
        title: "Shin's Morning Reminder",
        body: 'Feed Shiro, hide green peppers, and remember to put toys back in the toy box before Mom checks!',
        isReminder: true,
        done: false,
        updatedAt: 'Today',
      },
    ];
  }

  function createDefaultState(randomBed = null) {
    const bedPick = randomBed || (Math.random() < 0.5 ? 'triangles' : 'cow');
    return {
      introSeen: false,
      alarm: {
        hour: 7,
        minute: 30,
        ampm: 'AM',
        enabled: false,
        days: [1, 2, 3, 4, 5],
        sound: 'ora_ninkimono',
      },
      room: {
        curtainsOpen: true,
        lampOn: false,
        weather: 'sunny',
        nightMode: false,
        envSoundEnabled: false,
        envSoundMode: 'weather',
      },
      customization: {
        bedDesign: bedPick,
        wallpaperColor: '#a9d69a',
        blanketColor: 'original',
        curtainColor: '#b9423e',
      },
      settings: {
        volume: 80,
        tickMuted: false,
      },
      journal: createDefaultJournal(),
    };
  }

  function deepMerge(base, patch) {
    const out = Array.isArray(base) ? [...base] : { ...base };
    if (!patch || typeof patch !== 'object') return out;
    for (const key of Object.keys(patch)) {
      const pv = patch[key];
      if (pv && typeof pv === 'object' && !Array.isArray(pv) && base[key] && typeof base[key] === 'object') {
        out[key] = deepMerge(base[key], pv);
      } else {
        out[key] = pv;
      }
    }
    return out;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultState();
        save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const merged = deepMerge(createDefaultState(parsed?.customization?.bedDesign || 'triangles'), parsed);
      if (!Array.isArray(merged.journal)) merged.journal = createDefaultJournal();
      return merged;
    } catch {
      return createDefaultState('triangles');
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  function resetCustomization(state) {
    state.customization = {
      bedDesign: state.customization?.bedDesign || 'triangles',
      wallpaperColor: '#a9d69a',
      blanketColor: 'original',
      curtainColor: '#b9423e',
    };
    save(state);
    return state;
  }

  function getTodayKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return {
    ALARM_SOUNDS,
    SNOOZE_MESSAGES,
    PILLOW_MESSAGES,
    WALLPAPER_SWATCHES,
    BLANKET_SWATCHES,
    CURTAIN_SWATCHES,
    load,
    save,
    resetCustomization,
    getTodayKey,
  };
})();
