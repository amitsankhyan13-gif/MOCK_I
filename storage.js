/* localStorage wrapper: settings, attempt history and scenario rotation slots.
 * Everything stays in the user's own browser. */
(function (MC) {
  'use strict';
  const K = { settings: 'mct.v1.settings', history: 'mct.v1.history', slots: 'mct.v1.slots' };
  function get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  MC.store = {
    settings: () => get(K.settings, { name: '', center: '', lang: 'en', level: 1, filter: 'all', hints: true }),
    saveSettings: s => set(K.settings, s),
    history: () => get(K.history, []),
    addAttempt: a => { const h = get(K.history, []); h.unshift(a); return set(K.history, h.slice(0, 300)); },
    clearHistory: () => set(K.history, []),
    importHistory: arr => { if (!Array.isArray(arr)) return false; return set(K.history, arr.slice(0, 300)); },
    slots: () => get(K.slots, {}),
    saveSlots: s => set(K.slots, s),
    resetAll: () => { try { Object.values(K).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
  };
})(window.MC = window.MC || {});
