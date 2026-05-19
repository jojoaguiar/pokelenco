// js/settings.js

const settings = {
  _KEY: 'pdx_settings_v1',
  _defaults: {
    darkMode:           true,
    fontSize:           'normal',
    translateAbilities: true,
    showTypeChart:      false,
    historyMax:         8,
  },
  _data: null,

  init() {
    try {
      const raw = localStorage.getItem(this._KEY);
      this._data = raw
        ? { ...this._defaults, ...JSON.parse(raw) }
        : { ...this._defaults };
    } catch {
      this._data = { ...this._defaults };
    }
    this._applyAll();
  },

  get(key) {
    return this._data?.[key] ?? this._defaults[key];
  },

  set(key, value) {
    this._data[key] = value;
    try { localStorage.setItem(this._KEY, JSON.stringify(this._data)); } catch {}
    this._applyKey(key, value);
  },

  reset() {
    this._data = { ...this._defaults };
    try { localStorage.removeItem(this._KEY); } catch {}
    this._applyAll();
  },

  _applyAll() {
    for (const [key, value] of Object.entries(this._data)) {
      this._applyKey(key, value);
    }
  },

  _applyKey(key, value) {
    if (key === 'darkMode') {
      document.documentElement.setAttribute('data-theme', value ? 'dark' : 'light');
    }
    if (key === 'fontSize') {
      document.documentElement.setAttribute('data-font', value);
    }
  },
};
