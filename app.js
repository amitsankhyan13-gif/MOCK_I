/* UI controller */
(function (MC) {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SHOW = 7;
  const ST = MC.store.settings();
  let sess = null, rec = null, listening = false, custSpeaking = false, interruptedFlag = false;
  let timerId = null, autoTries = 0, onHold = false, sampleIdx = 'en', samplePlaying = false;

  /* ---------------- scenario rotation ---------------- */
  const pool = (dir, lv) => (dir === 'in' ? MC.INBOUND : MC.OUTBOUND).filter(c => c.lv.indexOf(lv) >= 0);
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  function slotKey(lv, dir) { return 'L' + lv + dir; }
  function getSlots(lv, dir, force) {
    const all = MC.store.slots(); const k = slotKey(lv, dir);
    const ids = pool(dir, lv).map(c => c.id);
    let s = all[k];
    const valid = s && s.slots && s.slots.length === SHOW && s.slots.every(i => ids.indexOf(i) >= 0) && s.queue.every(i => ids.indexOf(i) >= 0);
    if (force || !valid) {
      const o = shuf(ids); s = { slots: o.slice(0, SHOW), queue: o.slice(SHOW) };
      all[k] = s; MC.store.saveSlots(all);
    }
    return s;
  }
  function rotateAll(lv, mode) {          // mode: 'shuffle' | 'next'
    ['in', 'out'].forEach(dir => {
      if (mode === 'shuffle') { getSlots(lv, dir, true); return; }
      const all = MC.store.slots(); const s = getSlots(lv, dir);
      const nxt = s.queue.splice(0, SHOW); const old = s.slots.slice();
      while (nxt.length < SHOW) nxt.push(old.shift());
      s.queue = s.queue.concat(old.filter(i => nxt.indexOf(i) < 0)); s.slots = nxt;
      all[slotKey(lv, dir)] = s; MC.store.saveSlots(all);
    });
  }
  function replaceDone(lv, dir, id) {      // circulate: finished scenario goes to the back of the queue
    const all = MC.store.slots(); const s = getSlots(lv, dir); const i = s.slots.indexOf(id);
    if (i < 0 || !s.queue.length) return;
    const nx = s.queue.shift(); s.slots[i] = nx; s.queue.push(id);
    all[slotKey(lv, dir)] = s; MC.store.saveSlots(all);
  }
  const caseById = id => MC.INBOUND.concat(MC.OUTBOUND).find(c => c.id === id);

  /* ---------------- settings & header ---------------- */
  function saveST() { MC.store.saveSettings(ST); }
  function initSettings() {
    $('inName').value = ST.name || ''; $('inCenter').value = ST.center || '';
    $('selLang').value = ST.lang; $('chkHints').checked = ST.hints !== false;
    $('inName').oninput = e => { ST.name = e.target.value; saveST(); };
    $('inCenter').oninput = e => { ST.center = e.target.value; saveST(); };
    $('selLang').onchange = e => { ST.lang = e.target.value; saveST(); renderChips(); };
    $('chkHints').onchange = e => { ST.hints = e.target.checked; saveST(); renderChecklist(); };
  }

  function renderLevelTabs() {
    $('levelTabs').innerHTML = [1, 2, 3].map(l =>
      '<button class="tab' + (ST.level === l ? ' on' : '') + '" role="tab" data-l="' + l + '">' + MC.LEVELS[l].en + (ST.lang === 'hi' ? ' · ' + MC.LEVELS[l].hi : '') + '</button>').join('');
    $('levelTabs').querySelectorAll('button').forEach(b => b.onclick = () => { ST.level = +b.dataset.l; saveST(); renderLevelTabs(); renderChips(); });
  }
  function bestFor(caseId, lv) {
    const h = MC.store.history().filter(a => a.caseId === caseId && a.level === lv);
    return h.length ? Math.max.apply(null, h.map(a => a.total)) : null;
  }
  function renderChips() {
    const lv = ST.level, f = ST.filter || 'all', lang = ST.lang;
    document.querySelectorAll('#dirFilter button').forEach(b => b.classList.toggle('on', b.dataset.f === f));
    const dirs = f === 'all' ? ['in', 'out'] : [f];
    let html = '';
    dirs.forEach(dir => {
      getSlots(lv, dir).slots.forEach(id => {
        const c = caseById(id); const best = bestFor(id, lv);
        html += '<button class="chip' + (best != null ? ' done' : '') + '" data-id="' + id + '" data-dir="' + dir + '">' +
          '<span class="ic">' + (dir === 'in' ? '📥' : '📤') + '</span><span>' +
          '<span class="lb">' + (dir === 'in' ? 'Inbound' : 'Outbound') + ' · ' + esc(MC.CATS[c.cat][lang]) + '</span>' +
          '<span class="tt">' + esc(c.t[lang === 'hi' ? 1 : 0]) + '</span>' +
          (best != null ? '<span class="best">Best ' + best + '%</span>' : '') + '</span></button>';
      });
    });
    $('chips').innerHTML = html;
    $('chips').querySelectorAll('.chip').forEach(b => b.onclick = () => startCall(b.dataset.id, b.dataset.dir, ST.level));
    const total = pool('in', lv).length, totalO = pool('out', lv).length;
    $('pickerHint').textContent = SHOW + ' scenarios per call type are shown from a pool of ' + total + ' inbound and ' + totalO + ' outbound at this level. Finished scenarios rotate out automatically; use Shuffle or Next set for a fresh mix.';
  }

  /* ---------------- mic check ---------------- */
  function initMicCheck() {
    const v = MC.Speech.voiceInfo();
    $('stAsr').textContent = MC.Speech.asrOK ? 'Available ✓' : 'Not supported - use typing or Chrome/Edge';
    $('stTts').textContent = MC.Speech.ttsOK ? 'Available ✓' : 'Not supported';
    $('stHi').textContent = v.hi ? 'Yes ✓' : 'Not found (text will still show)';
    $('stEn').textContent = v.en ? 'Yes ✓' : 'Not found';
    $('btnTestSpeaker').onclick = () => MC.Speech.speak(ST.lang === 'hi' ? 'नमस्ते, यह एक टेस्ट है। क्या आप मुझे सुन सकते हैं?' : 'Hello, this is a test. Can you hear me?', { lang: ST.lang, gender: 'f' });
    $('btnTestMic').onclick = () => {
      $('micOut').textContent = 'Listening… speak now.';
      MC.Speech.listen(ST.lang, {
        onInterim: t => $('micOut').textContent = '… ' + t,
        onFinal: t => $('micOut').textContent = '✓ Heard: “' + t + '”',
        onError: e => $('micOut').textContent = e === 'not-allowed' ? 'Microphone blocked. Allow it in the browser address bar.' : e === 'unsupported' ? 'Voice input is not supported in this browser. Please type your replies.' : 'Mic problem: ' + e,
        onEnd: got => { if (!got && $('micOut').textContent.indexOf('Listening') === 0) $('micOut').textContent = 'Nothing heard. Check your microphone and try again.'; }
      });
    };
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => { const x = MC.Speech.voiceInfo(); $('stHi').textContent = x.hi ? 'Yes ✓' : 'Not found (text will still show)'; $('stEn').textContent = x.en ? 'Yes ✓' : 'Not found'; };
  }

  /* ---------------- sample calls ---------------- */
  function renderSample() {
    const s = MC.SAMPLES[sampleIdx];
    document.querySelectorAll('#samples .tab').forEach(b => b.classList.toggle('on', b.dataset.sample === sampleIdx));
    $('sampleBox').innerHTML = '<p><b>' + esc(s.title) + '</b><br><span class="muted small">' + esc(s.about) + '</span></p>' +
      s.lines.map((l, i) => '<div class="tl ' + l.w + '" id="sl' + i + '"><div class="who">' + (l.w === 'a' ? 'Staff (you)' : 'Customer') + '</div>' + esc(l.t) +
        (l.tags ? '<div class="tags">' + l.tags.map(t => '<span class="tag">✓ ' + esc(t) + '</span>').join('') + '</div>' : '') + '</div>').join('');
  }
  async function playSample() {
    if (samplePlaying) return; const s = MC.SAMPLES[sampleIdx]; samplePlaying = true;
    $('btnPlay').disabled = true; $('btnStopSample').disabled = false;
    for (let i = 0; i < s.lines.length && samplePlaying; i++) {
      const el = $('sl' + i); el.classList.add('playing'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      await MC.Speech.speak(s.lines[i].t, { lang: s.lang, gender: s.lines[i].w === 'a' ? 'm' : 'f', rate: 0.95 });
      if (!MC.Speech.ttsOK) await sleep(1200);
      el.classList.remove('playing'); await sleep(250);
    }
    stopSample();
  }
  function stopSample() {
    samplePlaying = false; MC.Speech.cancel();
    document.querySelectorAll('.tl.playing').forEach(e => e.classList.remove('playing'));
    $('btnPlay').disabled = false; $('btnStopSample').disabled = true;
  }
  function initSamples() {
    renderSample();
    document.querySelectorAll('#samples .tab').forEach(b => b.onclick = () => { stopSample(); sampleIdx = b.dataset.sample; renderSample(); });
    $('btnPlay').onclick = playSample; $('btnStopSample').onclick = stopSample;
    $('btnTryThis').onclick = () => { const s = MC.SAMPLES[sampleIdx]; ST.lang = s.lang; $('selLang').value = s.lang; saveST(); startCall(s.caseId, s.dir, 1); };
  }

  /* ---------------- live call ---------------- */
  function bubble(who, text) {
    const d = document.createElement('div'); d.className = 'msg ' + who;
    d.innerHTML = who === 'sys' ? esc(text) : '<small>' + (who === 'cust' ? 'Customer' : 'You') + '</small>' + esc(text);
    $('chat').appendChild(d); $('chat').scrollTop = $('chat').scrollHeight;
  }
  function fmt(s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

  function startCall(caseId, dir, lv) {
    stopSample(); stopListen(); MC.Speech.cancel();
    const c = caseById(caseId); const sc = MC.build(c, dir, lv);
    sess = new MC.Session(sc, ST.lang); onHold = false; interruptedFlag = false; autoTries = 0;
    $('result').classList.add('hidden'); $('call').classList.remove('hidden');
    $('chat').innerHTML = ''; $('liveText').textContent = ''; $('inText').value = '';
    $('btnHold').textContent = '⏸ Put on hold';
    const lang = ST.lang;
    $('callBadges').innerHTML = '<span class="badge">' + (dir === 'in' ? '📥 Inbound' : '📤 Outbound') + '</span><span class="badge">' + esc(MC.CATS[sc.cat][lang]) + '</span><span class="badge">' + esc(MC.LEVELS[lv][lang]) + '</span>' +
      (sc.twist ? '<span class="badge warn">Twist</span>' : '');
    $('callTitle').textContent = sc.title[lang];
    $('callBrief').innerHTML = esc(MC.BRIEF[dir][lang]) + (dir === 'out' ? ' <b>' + esc(sc.cust[lang]) + '</b>.' : '') + (sc.twist ? '<br>' + esc(sc.twist[lang]) : '') +
      (lv === 3 ? '<br>' + (lang === 'hi' ? 'एक्सपर्ट: ग्राहक नाराज़ हो सकता है और कठिन प्रश्न पूछेगा।' : 'Expert: expect an upset customer and tough questions.') : '');
    $('callTimer').textContent = '00:00'; clearInterval(timerId);
    const t0 = Date.now(); timerId = setInterval(() => { if (sess && !sess.ended) $('callTimer').textContent = fmt(Math.floor((Date.now() - t0) / 1000)); }, 500);
    renderChecklist();
    bubble('sys', dir === 'in' ? (lang === 'hi' ? '📞 फोन बज रहा है… कॉल उठाइए और बोलना शुरू कीजिए।' : '📞 The phone is ringing… pick up and start speaking.')
      : (lang === 'hi' ? '📞 कस्टमर को डायल किया जा रहा है…' : '📞 Dialling the customer…'));
    $('call').scrollIntoView({ behavior: 'smooth', block: 'start' });
    const first = sess.start();
    if (first.length) deliver(first); else maybeListen();
  }

  const CHK = {
    in: [['greet', 'Greeting + "mobile service center"'], ['helpq', '"How may I help you?"'], ['privRec', 'Privacy (call is recorded)'], ['paraphrase', 'Paraphrase the issue'], ['probe', 'Probing question'], ['other', 'Any other help?'], ['closeDay', 'Closing "have a nice day"']],
    out: [['greet', 'Greeting'], ['selfIntro', 'Introduce yourself'], ['id', 'Confirm customer identity'], ['convenient', 'Right time to talk?'], ['privRec', 'Privacy (call is recorded)'], ['purpose', 'Purpose of call'], ['other', 'Any other help?'], ['closeDay', 'Closing "have a nice day"']]
  };
  function renderChecklist() {
    const box = $('checklist');
    if (!sess || ST.hints === false || sess.sc.level === 3) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    const any = k => sess.turns.some(a => a[k]);
    box.innerHTML = '<h3>✔ Live checklist</h3><ul>' + CHK[sess.sc.dir].map(c => '<li class="' + (any(c[0]) ? 'ok' : '') + '"><span class="t">' + (any(c[0]) ? '✓' : '○') + '</span>' + esc(c[1]) + '</li>').join('') + '</ul>' +
      '<p class="muted small">Hidden at Expert level. Use the standard phrases from the sheet.</p>';
  }

  async function deliver(lines) {
    custSpeaking = true; stopListen();
    for (let i = 0; i < lines.length; i++) {
      if (!sess) return;
      await sleep(i ? 350 : 500);
      if (interruptedFlag && i > 0) break;
      bubble('cust', lines[i].text);
      if (MC.Speech.ttsOK) await MC.Speech.speak(lines[i].text, { lang: ST.lang, gender: sess.sc.cust.g, rate: sess.sc.cat === 'irate' ? 1.08 : 1 });
      else await sleep(Math.min(3500, 600 + lines[i].text.length * 45));
    }
    custSpeaking = false;
    if (sess && sess.ended) { await sleep(900); finish(); return; }
    maybeListen();
  }

  function maybeListen() {
    if (!sess || sess.ended || onHold) return;
    if ($('chkAuto').checked && MC.Speech.asrOK && autoTries < 2) startListen(true);
  }
  function startListen(auto) {
    if (!sess || listening || sess.ended) return;
    if (custSpeaking) { interruptedFlag = true; MC.Speech.cancel(); }
    listening = true; $('btnMic').classList.add('rec'); $('btnMic').textContent = '⏹ Listening… tap to stop';
    rec = MC.Speech.listen(ST.lang, {
      onInterim: t => $('liveText').textContent = '🎤 ' + t,
      onFinal: (t, dur) => { autoTries = 0; $('liveText').textContent = ''; sendStaff(t, { voice: true, dur: dur }); },
      onError: e => {
        $('liveText').textContent = e === 'not-allowed' ? '⚠ Microphone blocked - allow it or type your reply.' : e === 'unsupported' ? '⚠ Voice not supported here - please type.' : (e === 'no-speech' || e === 'aborted') ? '' : '⚠ Mic issue (' + e + ') - you can type.';
        if (e === 'not-allowed' || e === 'unsupported') $('chkAuto').checked = false;
      },
      onEnd: got => { listening = false; if (!got && !custSpeaking) interruptedFlag = false; $('btnMic').classList.remove('rec'); $('btnMic').textContent = '🎤 Tap to speak'; if (!got && auto) { autoTries++; if (autoTries < 2 && sess && !sess.ended && !custSpeaking) maybeListen(); else if (autoTries >= 2) $('liveText').textContent = 'Tap the mic to speak, or type below.'; } }
    });
    if (!rec) { listening = false; $('btnMic').classList.remove('rec'); $('btnMic').textContent = '🎤 Tap to speak'; }
  }
  function stopListen() { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } listening = false; $('btnMic').classList.remove('rec'); $('btnMic').textContent = '🎤 Tap to speak'; }

  async function sendStaff(text, meta) {
    text = (text || '').trim(); if (!text || !sess || sess.ended) return;
    if (onHold) { toggleHold(); }
    meta = meta || {};
    if (custSpeaking || MC.Speech.isSpeaking() || interruptedFlag) { meta.interrupted = true; MC.Speech.cancel(); bubble('sys', ST.lang === 'hi' ? '(आपने ग्राहक को बीच में टोका)' : '(you interrupted the customer)'); }
    interruptedFlag = false; stopListen();
    bubble('staff', text); $('inText').value = ''; $('liveText').textContent = '';
    const r = sess.say(text, meta); renderChecklist();
    await deliver(r.lines);
    if (r.end && sess && !sess.ended) { sess.ended = true; await sleep(700); finish(); }
  }

  function toggleHold() {
    if (!sess || sess.ended) return;
    if (!onHold) {
      onHold = true; sess.startHold(); stopListen(); MC.Speech.cancel();
      $('btnHold').textContent = '▶ Resume call'; bubble('sys', '⏸ Customer is on hold… (more than 2 minutes loses marks)');
    } else {
      onHold = false; const l = sess.endHold(); $('btnHold').textContent = '⏸ Put on hold';
      bubble('sys', '▶ Call resumed. Thank the customer for waiting and apologise.'); deliver(l);
    }
  }

  /* ---------------- result ---------------- */
  function finish() {
    if (!sess) return; clearInterval(timerId); stopListen(); MC.Speech.cancel(); custSpeaking = false;
    sess.end(); const S = sess; const ev = MC.evaluate(S); const lang = S.lang;
    $('call').classList.add('hidden');
    if (S.turns.length >= 2) {
      MC.store.addAttempt({
        ts: Date.now(), caseId: S.sc.caseId, level: S.sc.level, dir: S.sc.dir, lang: lang, name: ST.name || '', center: ST.center || '',
        title: S.sc.title, cat: S.sc.cat, total: ev.total, grade: ev.grade,
        cats: ev.cats.map(c => ({ id: c.id, got: c.got, max: c.max, na: !c.applicable })),
        log: S.log.slice(0, 80)
      });
      replaceDone(S.sc.level, S.sc.dir, S.sc.caseId);
    }
    renderResult(S, ev); renderChips(); renderProgress();
    $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const clsFor = r => r >= 0.85 ? 'ok' : r >= 0.5 ? 'mid' : 'no';
  function renderResult(S, ev) {
    const lang = S.lang; const col = ev.total >= 85 ? 'var(--good)' : ev.total >= 50 ? 'var(--warn)' : 'var(--bad)';
    let h = '<div class="score-head"><div class="ring" style="--p:' + ev.total + ';--c:' + col + '"><span>' + ev.total + '</span></div><div><h2>' + esc(ev.grade) + '</h2>' +
      '<div class="muted">' + esc(S.sc.title[lang]) + '<br>' + (S.sc.dir === 'in' ? 'Inbound' : 'Outbound') + ' · ' + esc(MC.LEVELS[S.sc.level].en) + ' · ' + S.turns.length + ' staff turns' +
      (ST.name ? '<br>' + esc(ST.name) + (ST.center ? ' · ' + esc(ST.center) : '') : '') + '</div></div></div>';
    if (ev.short) h += '<p class="no">Very short call - speak at least 3 turns for a meaningful score.</p>';
    h += '<div class="catbars">' + ev.cats.map(c => c.applicable ? '<div class="catbar"><div class="top"><span>' + esc(c.label[lang]) + '</span><b>' + c.got + ' / ' + c.max + '</b></div><div class="bar"><i style="width:' + (c.got / c.max * 100) + '%"></i></div></div>'
      : '<div class="catbar"><div class="top"><span>' + esc(c.label[lang]) + '</span><b class="muted">N/A</b></div></div>').join('') + '</div>';
    ev.cats.forEach(c => {
      h += '<div class="cat-h"><span>' + esc(c.label[lang]) + '</span><span>' + (c.applicable ? c.got + ' / ' + c.max : 'N/A') + '</span></div>';
      if (c.egoWipe) h += '<p class="no small">⚠ Irritating language was used or the customer showed dissatisfaction with your attitude - the sheet deducts the full 30 marks.</p>';
      if (!c.items.length) { h += '<p class="muted small">Not applicable in this scenario (no repair / follow-up content).</p>'; return; }
      h += '<table class="sc"><thead><tr><th>Parameter</th><th class="n">Marks</th></tr></thead><tbody>' + c.items.map(i => {
        if (i.s === null) return '<tr><td>' + esc(i.label[lang]) + (i.note ? '<span class="std">' + esc(i.note[lang]) + '</span>' : '') + '</td><td class="n muted">N/A</td></tr>';
        const r = i.s; const adv = i.w === 0;
        return '<tr><td>' + esc(i.label[lang]) + (adv ? ' <span class="muted small">(tracked, no deduction)</span>' : '') +
          (r < 1 && i.std ? '<span class="std">💡 ' + esc(i.std[lang]) + '</span>' : '') + (r < 1 && i.note ? '<span class="std">' + esc(i.note[lang]) + '</span>' : '') +
          '</td><td class="n ' + clsFor(r) + '">' + (adv ? (r ? '✓' : '✗') : i.marks + ' / ' + i.max) + '</td></tr>';
      }).join('') + '</tbody></table>';
    });
    h += '<details><summary><b>Call transcript</b></summary><div class="transcript">' + S.log.map(m => '<div class="tl ' + (m.who === 'staff' ? 'a' : 'c') + '"><div class="who">' + (m.who === 'staff' ? 'You' : 'Customer') + '</div>' + esc(m.text) + '</div>').join('') + '</div></details>';
    h += '<div class="btns" style="margin-top:14px"><button class="btn primary" id="btnRetry">↻ Retry this scenario</button><button class="btn" id="btnNextSc">Next scenario →</button><button class="btn" id="btnBack">Back to list</button></div>';
    $('result').innerHTML = h; $('result').classList.remove('hidden');
    $('btnRetry').onclick = () => startCall(S.sc.caseId, S.sc.dir, S.sc.level);
    $('btnNextSc').onclick = () => { const s = getSlots(S.sc.level, S.sc.dir).slots; startCall(s[Math.floor(Math.random() * s.length)], S.sc.dir, S.sc.level); };
    $('btnBack').onclick = () => { $('result').classList.add('hidden'); $('picker').scrollIntoView({ behavior: 'smooth' }); };
  }

  /* ---------------- progress ---------------- */
  function renderProgress() {
    const h = MC.store.history();
    if (!h.length) { $('stats').innerHTML = '<p class="muted">No attempts yet. Finish a mock call and your scores will be saved here.</p>'; $('historyList').innerHTML = ''; return; }
    const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length * 10) / 10 : 0;
    const cat = id => { const v = h.map(a => a.cats.find(c => c.id === id)).filter(c => c && !c.na && c.max); return v.length ? Math.round(avg(v.map(c => c.got / c.max * 100))) : '-'; };
    const lvc = l => h.filter(a => a.level === l).length;
    $('stats').innerHTML = '<div class="stats">' +
      [['Calls', h.length], ['Average', avg(h.map(a => a.total)) + '%'], ['Best', Math.max.apply(null, h.map(a => a.total)) + '%'],
       ['Process', cat('process') + '%'], ['Etiquette', cat('etiquette') + '%'], ['Polite', cat('polite') + '%'], ['Problem solving', cat('problem') + '%'], ['Attitude', cat('attitude') + '%'],
       ['Beginner / Inter. / Expert', lvc(1) + ' / ' + lvc(2) + ' / ' + lvc(3)]].map(x => '<div class="stat"><span class="muted small">' + x[0] + '</span><b>' + x[1] + '</b></div>').join('') + '</div>';
    $('historyList').innerHTML = h.slice(0, 15).map(a => '<div class="hist"><span>' + new Date(a.ts).toLocaleString() + ' · ' + (a.dir === 'in' ? '📥' : '📤') + ' ' + esc((a.title && (a.title[a.lang] || a.title.en)) || a.caseId) + '</span><span><b>' + a.total + '%</b> · ' + esc(MC.LEVELS[a.level].en) + ' · ' + (a.lang === 'hi' ? 'हिन्दी' : 'English') + '</span></div>').join('');
  }
  function initProgress() {
    $('btnExport').onclick = () => {
      const blob = new Blob([JSON.stringify(MC.store.history(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mock-call-progress.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('fileImport').onchange = e => {
      const f = e.target.files[0]; if (!f) return; const r = new FileReader();
      r.onload = () => { try { if (MC.store.importHistory(JSON.parse(r.result))) { renderProgress(); renderChips(); } else alert('Invalid file'); } catch (x) { alert('Invalid file'); } };
      r.readAsText(f); e.target.value = '';
    };
    $('btnClear').onclick = () => { if (confirm('Delete all saved attempts from this browser?')) { MC.store.clearHistory(); renderProgress(); renderChips(); } };
  }

  /* ---------------- boot ---------------- */
  function boot() {
    initSettings(); renderLevelTabs(); renderChips(); initMicCheck(); initSamples(); initProgress(); renderProgress();
    document.querySelectorAll('#dirFilter button').forEach(b => b.onclick = () => { ST.filter = b.dataset.f; saveST(); renderChips(); });
    $('btnShuffle').onclick = () => { rotateAll(ST.level, 'shuffle'); renderChips(); };
    $('btnRotate').onclick = () => { rotateAll(ST.level, 'next'); renderChips(); };
    $('btnMic').onclick = () => { if (listening) stopListen(); else { autoTries = 0; startListen(false); } };
    $('btnSend').onclick = () => sendStaff($('inText').value);
    $('inText').onkeydown = e => { if (e.key === 'Enter') sendStaff($('inText').value); };
    $('btnHold').onclick = toggleHold;
    $('btnEnd').onclick = () => { if (sess && !sess.ended) finish(); };
    MC._debug = { get sess() { return sess; }, startCall: startCall, sendStaff: sendStaff, finish: finish };
  }
  document.addEventListener('DOMContentLoaded', boot);
})(window.MC = window.MC || {});
