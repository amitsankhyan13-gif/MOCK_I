/* Browser speech: text-to-speech (customer voice) and speech recognition (staff voice).
 * Works best in Chrome / Edge. Typing is always available as a fallback. */
(function (MC) {
  'use strict';
  const synth = window.speechSynthesis || null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let voices = [];
  function loadVoices() { if (synth) voices = synth.getVoices() || []; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

  const FEM = /female|zira|heera|veena|swara|neerja|samantha|priya|google (हिन्दी|hindi)|aria|jenny|sonia/i;
  const MAL = /male|ravi|hemant|prabhat|madhur|david|mark|guy|ryan|james/i;

  function findVoice(lang, gender) {
    const pre = lang === 'hi' ? ['hi-IN', 'hi'] : ['en-IN', 'en-GB', 'en-US', 'en'];
    for (let p = 0; p < pre.length; p++) {
      const list = voices.filter(v => v.lang && v.lang.replace('_', '-').toLowerCase().indexOf(pre[p].toLowerCase()) === 0);
      if (list.length) {
        const g = list.find(v => gender === 'f' ? (FEM.test(v.name) && !/\bmale\b/i.test(v.name)) : MAL.test(v.name));
        return g || list[0];
      }
    }
    return null;
  }

  let current = null;
  const Speech = {
    ttsOK: !!synth,
    asrOK: !!SR,
    voiceInfo: function () {
      loadVoices();
      return { hi: !!findVoice('hi', 'f'), en: !!findVoice('en', 'f'), count: voices.length };
    },
    /** Speak text. opts: {lang:'en'|'hi', gender:'m'|'f', rate, pitch}. Returns a Promise resolved at the end. */
    speak: function (text, opts) {
      opts = opts || {};
      return new Promise(function (resolve) {
        if (!synth) { resolve(); return; }
        try {
          const u = new SpeechSynthesisUtterance(text);
          const lang = opts.lang || 'en';
          const v = findVoice(lang, opts.gender || 'f');
          if (v) u.voice = v;
          u.lang = v ? v.lang : (lang === 'hi' ? 'hi-IN' : 'en-IN');
          u.rate = opts.rate || 1;
          u.pitch = opts.pitch || (opts.gender === 'm' ? 0.85 : 1.1);
          let finished = false;
          const fin = function () { if (!finished) { finished = true; if (current === u) current = null; resolve(); } };
          u.onend = fin; u.onerror = fin;
          current = u;
          synth.speak(u);
          // safety net: some browsers never fire onend
          setTimeout(fin, Math.max(3000, text.length * 120));
        } catch (e) { resolve(); }
      });
    },
    cancel: function () { if (synth) { try { synth.cancel(); } catch (e) {} } current = null; },
    isSpeaking: function () { return !!synth && synth.speaking; },

    /** Listen once. handlers: onInterim(text), onFinal(text, seconds), onEnd(), onError(code). */
    listen: function (lang, h) {
      if (!SR) { h.onError && h.onError('unsupported'); return null; }
      const r = new SR();
      r.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      let t0 = 0, got = false;
      r.onspeechstart = function () { if (!t0) t0 = Date.now(); };
      r.onresult = function (e) {
        if (!t0) t0 = Date.now();
        let interim = '', fin = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const tr = e.results[i][0].transcript;
          if (e.results[i].isFinal) fin += tr; else interim += tr;
        }
        if (interim && h.onInterim) h.onInterim(interim);
        if (fin) { got = true; h.onFinal && h.onFinal(fin.trim(), (Date.now() - t0) / 1000); }
      };
      r.onerror = function (e) { h.onError && h.onError(e.error); };
      r.onend = function () { h.onEnd && h.onEnd(got); };
      try { r.start(); } catch (e) { h.onError && h.onError('start-failed'); return null; }
      return r;
    }
  };
  MC.Speech = Speech;
})(window.MC = window.MC || {});
