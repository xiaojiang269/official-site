/* save.js — 本地存档 */
(function () {
  const G = window.G;
  const KEY = 'los_santos_web_save_v1';

  G.Save = {
    key: KEY,
    save(data) {
      try {
        const payload = Object.assign({}, data, { ts: Date.now(), v: 1 });
        localStorage.setItem(KEY, JSON.stringify(payload));
        return true;
      } catch (e) { return false; }
    },
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        const d = JSON.parse(raw);
        if (!d || d.v !== 1) return null;
        return d;
      } catch (e) { return null; }
    },
    exists() {
      try { return !!localStorage.getItem(KEY); } catch (e) { return false; }
    },
    clear() { try { localStorage.removeItem(KEY); } catch (e) { } },
    stamp(d) {
      if (!d || !d.ts) return '—';
      const t = new Date(d.ts);
      const p = (n) => (n < 10 ? '0' + n : n);
      return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()) + ' ' + p(t.getHours()) + ':' + p(t.getMinutes());
    }
  };
})();
