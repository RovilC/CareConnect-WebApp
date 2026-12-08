/* =========================================================
   storage.js: safe wrapper around localStorage/sessionStorage
   ---------------------------------------------------------
   Some browsers block storage (private mode, cookies turned
   off, very old phones). Touching localStorage then throws an
   error and, without this file, the whole app goes blank.
   SafeStorage never throws: if the browser refuses, values
   are kept in memory for this visit only, and the app shows
   a banner saying changes won't be kept.
   ========================================================= */

const SafeStorage = (() => {
  const memory = { local: {}, session: {} };

  function area(kind) {
    try {
      const s = kind === 'session' ? window.sessionStorage : window.localStorage;
      const probe = '__cc_probe';
      s.setItem(probe, '1');
      s.removeItem(probe);
      return s;
    } catch (e) {
      return null;
    }
  }
  const areas = { local: area('local'), session: area('session') };

  return {
    /** false when the browser blocks storage (data then only lasts until the tab closes). */
    available: !!areas.local,

    get(key, kind = 'local') {
      const s = areas[kind];
      if (s) {
        try { return s.getItem(key); } catch (e) { /* fall through to memory */ }
      }
      return key in memory[kind] ? memory[kind][key] : null;
    },

    /** Returns true if the value was saved by the browser, false if it was only kept in memory. */
    set(key, value, kind = 'local') {
      memory[kind][key] = String(value);
      const s = areas[kind];
      if (!s) return false;
      try {
        s.setItem(key, String(value));
        return true;
      } catch (e) {
        console.warn('Could not save', key, e);
        return false;
      }
    },

    remove(key, kind = 'local') {
      delete memory[kind][key];
      const s = areas[kind];
      if (s) {
        try { s.removeItem(key); } catch (e) { /* ignore */ }
      }
    }
  };
})();
