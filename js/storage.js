/* ==========================================================================
   BEYOND THE ALARM — LocalStorage Persistence & Content Catalogs
   ========================================================================== */

window.BTA = window.BTA || {};

BTA.Storage = (() => {
  const STORAGE_KEY = 'beyondTheAlarm_v1';

  const PERSONALITIES = {
    early_bird: {
      id: 'early_bird',
      name: 'EARLY BIRD',
      headline: 'RISE & SHINE!',
      subtext: 'Bright golden morning — pull the blanket away to start fresh.',
      pullThreshold: 105,
      tempoMultiplier: 1.18,
      brightnessBoost: 1.12,
    },
    slow_morning: {
      id: 'slow_morning',
      name: 'SLOW MORNING',
      headline: 'SOFTLY AWAKE',
      subtext: 'No rush at all. Slide the blanket down whenever you feel ready.',
      pullThreshold: 95,
      tempoMultiplier: 0.82,
      brightnessBoost: 0.94,
    },
    gentle_wake: {
      id: 'gentle_wake',
      name: 'GENTLE WAKE UP',
      headline: 'WAKE UP!',
      subtext: 'Warm light is filling the room. Gently pull the blanket down.',
      pullThreshold: 110,
      tempoMultiplier: 0.95,
      brightnessBoost: 1.0,
    },
    no_excuses: {
      id: 'no_excuses',
      name: 'NO EXCUSES',
      headline: 'UP & AT IT!',
      subtext: 'Full pull required — drag the blanket all the way down to silence.',
      pullThreshold: 145,
      tempoMultiplier: 1.28,
      brightnessBoost: 1.16,
    },
  };

  const MORNING_CARDS = [
    {
      id: 'little_sunshine',
      title: 'Little Sunshine',
      icon: '☀',
      desc: 'First golden beam resting quietly across the cream headboard.',
      gradient: 'linear-gradient(145deg, #FFFDF8 0%, #FCE5B8 100%)',
      matchWeather: 'sunny',
    },
    {
      id: 'pink_sunrise',
      title: 'Pink Sunrise',
      icon: '✿',
      desc: 'Soft blush and rose clouds lingering just outside your window.',
      gradient: 'linear-gradient(145deg, #FFFDF8 0%, #E8C9C5 100%)',
      matchPersonality: 'slow_morning',
    },
    {
      id: 'cloudy_morning',
      title: 'Cloudy Morning',
      icon: '☁',
      desc: 'Silver-ivory sky and unhurried quiet under striped linen.',
      gradient: 'linear-gradient(145deg, #FFFDF8 0%, #DCE2E8 100%)',
      matchWeather: 'cloudy',
    },
    {
      id: 'rainy_window',
      title: 'Rainy Window',
      icon: '☂',
      desc: 'Gentle droplets tracing down the glass while the room stays warm.',
      gradient: 'linear-gradient(145deg, #F7F3EB 0%, #C9C3D9 100%)',
      matchWeather: 'rainy',
    },
    {
      id: 'snowy_hush',
      title: 'Snowy Hush',
      icon: '❄',
      desc: 'Crisp winter hush outside, soft amber bedside glow within.',
      gradient: 'linear-gradient(145deg, #FFFDF8 0%, #D9E6F0 100%)',
      matchWeather: 'snowy',
    },
    {
      id: 'golden_morning',
      title: 'Golden Morning',
      icon: '☼',
      desc: 'Curtains open wide to honey light and floating dust motes.',
      gradient: 'linear-gradient(145deg, #F7F3EB 0%, #F3D19C 100%)',
      matchPersonality: 'early_bird',
    },
    {
      id: 'sleepy_sunday',
      title: 'Sleepy Sunday',
      icon: '☾',
      desc: 'Plaid pillows, tucked blankets, and permission to breathe slow.',
      gradient: 'linear-gradient(145deg, #F7F3EB 0%, #E8DDC8 100%)',
      matchPersonality: 'gentle_wake',
    },
    {
      id: 'bright_resolve',
      title: 'Bright Resolve',
      icon: '✦',
      desc: 'You pulled the blanket back without hesitation. Today is yours.',
      gradient: 'linear-gradient(145deg, #E8C9C5 0%, #C9C3D9 100%)',
      matchPersonality: 'no_excuses',
    },
  ];

  const DAILY_MESSAGES = [
    'A new morning, a new little beginning.',
    'Take your time. You’re not late for life.',
    'Today might surprise you.',
    'You made it out of bed. That’s enough for today.',
    'A little progress is still progress.',
    'Open the curtains and let the light decide the pace.',
    'Soft mornings still lead to bright days.',
  ];

  const PILLOW_MESSAGES = [
    'The plaid pillows say: one deep breath before checking your phone.',
    'Warm cotton, soft light — everything else can wait five seconds.',
    'Fun fact: you survived 100% of your past mornings.',
    'This pillow remembers every daydream you had yesterday.',
    'Cozy check: shoulders down, jaw unclenched.',
    'A tiny reminder: be gentle with yourself today.',
  ];

  const SNOOZE_MESSAGES = [
    'Just five more minutes?',
    'Again?',
    'Your bed is getting too comfortable.',
    'The morning is waiting!',
  ];

  const DEFAULT_STATE = {
    alarm: {
      hour: 7,
      minute: 30,
      ampm: 'AM',
      enabled: false,
      days: [1, 2, 3, 4, 5],
      sound: 'chimes',
      label: 'Morning Light',
      personality: 'gentle_wake',
    },
    room: {
      curtainsOpen: true,
      lampOn: false,
      weather: 'sunny',
      nightMode: false,
      bedAngle: 'front',
    },
    settings: {
      use24h: false,
      volume: 70,
    },
    collection: {
      unlocked: {}, // { cardId: { date: 'YYYY-MM-DD', unlockedAt: ISO } }
      lastRewardDate: null,
    },
    dailyMessage: {
      date: null,
      text: null,
    },
    journal: [], // [{ id, date, timeLabel, mood, note }]
  };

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
      if (!raw) return deepMerge(DEFAULT_STATE, {});
      const parsed = JSON.parse(raw);
      return deepMerge(DEFAULT_STATE, parsed);
    } catch {
      return deepMerge(DEFAULT_STATE, {});
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    return deepMerge(DEFAULT_STATE, {});
  }

  function getTodayKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return {
    PERSONALITIES,
    MORNING_CARDS,
    DAILY_MESSAGES,
    PILLOW_MESSAGES,
    SNOOZE_MESSAGES,
    load,
    save,
    reset,
    getTodayKey,
  };
})();

