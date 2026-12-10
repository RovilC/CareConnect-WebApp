// localStorage that never throws (private browsing, storage full).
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
    available: !!areas.local,

    get(key, kind = 'local') {
      const s = areas[kind];
      if (s) {
        try { return s.getItem(key); } catch (e) {  }
      }
      return key in memory[kind] ? memory[kind][key] : null;
    },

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
        try { s.removeItem(key); } catch (e) {  }
      }
    }
  };
})();
