/* Dialogue engine: a small state machine that makes the simulated customer
 * react to what the staff member actually says (spoken or typed). */
(function (MC) {
  'use strict';
  const L = (o, lang) => (o && (o[lang] || o.en)) || '';
  const rndPick = a => a[Math.floor(Math.random() * a.length)];

  function Session(sc, lang) {
    this.sc = sc; this.lang = lang;
    this.turns = [];            // analysed staff utterances
    this.log = [];              // full transcript [{who,text}]
    this.stage = 'greet';
    this.bi = -1;               // -1 = waiting for reaction to the customer's opening
    this.miss = 0; this.beatOK = {}; this.holds = []; this.hold = null; this.pendingHold = null;
    this.interruptions = 0; this.reacted = {}; this.irritated = false;
    this.thanksSaid = false; this.marks = {}; this.wrapTurns = 0; this.ended = false;
    this.gt = 0; this.it = 0; this.shortMiss = 0; this.finalTurns = 0;
    this.startedAt = Date.now();
  }

  Session.prototype._c = function (o) { return { who: 'cust', text: L(o, this.lang) }; };

  /** Contextual customer reply to what the staff just said: answers questions, acknowledges information. */
  Session.prototype._ctx = function (a) {
    const used = this.usedCtx || (this.usedCtx = {});
    const take = (bank, key) => { const arr = bank[key]; const i = used[key] || 0; used[key] = i + 1; return arr[i % arr.length]; };
    const out = [];
    const A = MC.ANS, K = MC.ACK, sc = this.sc;
    if (a.qSoft) out.push(take(A, 'soft'));
    const qs = [['qName', null], ['qModel', 'model'], ['qSince', 'since'], ['qTried', 'tried'], ['qCharger', 'charger'], ['qInvoice', 'invoice'], ['qWarranty', 'warranty'], ['qNumber', 'number'], ['qDamage', 'dmg' + sc.dmg]];
    qs.forEach(q => {
      if (!a[q[0]] || out.length >= 2) return;
      if (q[0] === 'qName') out.push({ en: 'My name is ' + sc.cust.en.replace(/^(Mr|Ms|Mrs)\.\s*/, '') + '.', hi: 'मेरा नाम ' + sc.cust.hi.replace(/^(श्रीमती|सुश्री|श्री)\s*/, '') + ' है।' });
      else out.push(take(A, q[1]));
    });
    if (!out.length && a.probes > 0 && !a.qSoft) out.push(take(A, 'unknown'));
    if (out.length < 2) {
      const order = [['paraphrase', 'paraphrase'], ['apology', 'apology'], ['steps', 'steps'], ['hours', 'hours'], ['address', 'address'], ['invoice', 'bring'], ['backup', 'bring'], ['accessories', 'bring'], ['sms', 'sms'], ['revert', 'revert'], ['eta', 'eta'], ['charges', 'charges'], ['status', 'status'], ['avail', 'avail']];
      for (let i = 0; i < order.length; i++) {
        if (a[order[i][0]] && !(order[i][0] === 'paraphrase' && a.qSoft)) { out.push(take(K, order[i][1])); break; }
      }
    }
    return out.slice(0, 2);
  };

  /** Called once when the call connects; returns the customer's first lines. */
  Session.prototype.start = function () {
    const out = [];
    if (this.sc.dir === 'out') out.push(this._c(MC.G.outboundPickup));
    this.log.push.apply(this.log, out);
    return out;
  };

  Session.prototype.startHold = function () { if (!this.hold && !this.ended) this.hold = { t: Date.now() }; };
  Session.prototype.endHold = function () {
    if (!this.hold) return [];
    const dur = (Date.now() - this.hold.t) / 1000;
    this.hold = null; this.pendingHold = { dur: dur, apologized: false };
    const l = [this._c(MC.G.back)]; this.log.push.apply(this.log, l); return l;
  };

  Session.prototype.end = function () {
    if (this.hold) this.endHold();
    if (this.pendingHold) { this.holds.push(this.pendingHold); this.pendingHold = null; }
    this.ended = true;
  };

  Session.prototype.say = function (text, meta) {
    meta = meta || {};
    const G = MC.G, sc = this.sc;
    const a = MC.analyze(text);
    a.text = text; a.voice = !!meta.voice; a.dur = meta.dur || 0; a.interrupted = !!meta.interrupted;
    a.wpm = (a.voice && a.dur > 1.5 && a.words >= 6) ? Math.round(a.words / (a.dur / 60)) : 0;
    if (a.interrupted) this.interruptions++;
    this.turns.push(a);
    const ti = this.turns.length - 1;
    this.log.push({ who: 'staff', text: text });
    if (this.pendingHold) { this.pendingHold.apologized = a.waitApology; this.holds.push(this.pendingHold); this.pendingHold = null; }

    const out = [];
    const push = o => out.push(this._c(o));
    const done = (end) => { if (end) this.ended = true; this.log.push.apply(this.log, out); return { lines: out, end: !!end }; };

    // 1) reactions to bad language (only the first time of each kind)
    const rx = [['ego', a.ego, G.react.ego], ['crit', a.crit || a.rhet, G.react.crit], ['neg', a.negLang, G.react.neg], ['cold', a.negBeh, G.react.cold]];
    for (let i = 0; i < rx.length; i++) {
      if (rx[i][1] && !this.reacted[rx[i][0]]) {
        this.reacted[rx[i][0]] = 1; if (rx[i][0] === 'ego') this.irritated = true;
        push(rx[i][2]); return done(false);
      }
    }
    if (a.ego) this.irritated = true;
    if (this.turns.length >= 45) { push(G.leaving); return done(true); }

    // 2) premature full closing
    if (a.closeThanks && a.closeDay && (this.stage === 'beats' || this.stage === 'intro' || this.stage === 'greet')) {
      push(G.bye); return done(true);
    }

    const outb = sc.dir === 'out';

    // ---- greeting stages ----
    if (this.stage === 'greet') {
      if (outb) {
        if (sc.variant === 'another') { push(G.another); this.stage = 'short'; return done(false); }
        push(a.id ? G.speaking : G.whoIs); this.stage = 'intro'; return done(false);
      }
      this.gt++;
      if (!a.greet && this.gt === 1) { push(G.greetPrompt); return done(false); }
      if (a.helpq || this.gt >= 2) { push(sc.open); this.stage = 'beats'; this.bi = -1; return done(false); }
      push(G.greetOnly); return done(false);
    }

    if (this.stage === 'intro') {            // outbound: before purpose is stated
      this.it++;
      if (sc.variant === 'busy' && this.it >= 1) { push(G.busy); this.stage = 'short'; return done(false); }
      if (a.purpose || this.it >= 3) { push(sc.open); this.stage = 'beats'; this.bi = -1; return done(false); }
      push(G.goahead); return done(false);
    }

    if (this.stage === 'short') {            // busy / another person
      if (a.asktime || (sc.variant === 'another' && a.id)) {
        push(sc.variant === 'busy' ? G.busyTime : G.anotherTime); this.stage = 'shortdone'; return done(false);
      }
      if (a.closeThanks || a.closeDay) { push(G.bye); return done(true); }
      this.shortMiss++;
      if (this.shortMiss === 1) { push(sc.variant === 'busy' ? G.busyMiss : G.anotherMiss); return done(false); }
      push(G.leaving); return done(true);
    }

    if (this.stage === 'shortdone') {
      this.wrapTurns++;
      if (a.closeThanks || a.closeDay) { push(G.bye); return done(true); }
      if (this.wrapTurns >= 4) { push(G.leaving); return done(true); }
      push(G.wrapNudge); return done(false);
    }

    // ---- main beats ----
    if (this.stage === 'beats') {
      const cur = this.bi < 0 ? { key: 'open', need: sc.openNeed || [] } : sc.beats[this.bi];
      if (cur.key === 'praise' && this.marks.praiseIdx == null) this.marks.praiseIdx = ti;
      const ok = !cur.need.length || cur.need.some(k => !!a[k]);
      let advance = ok;
      if (!ok) {
        this.miss++;
        if (this.miss === 1) {
          this._ctx(a).forEach(push);
          push(G.miss[cur.need[0]] || G.miss.probe); return done(false);
        }
        advance = true;   // second miss: customer moves on
      }
      this.beatOK[cur.key] = !!ok; this.miss = 0; this.bi++;
      const cx = this._ctx(a);
      if (cx.length) cx.forEach(push); else if (ok && this.bi < sc.beats.length) push(rndPick(G.fillers));
      // do not ask for something the staff already explained earlier in the call
      const INFO = ['steps', 'visit', 'hours', 'eta', 'status', 'charges', 'avail', 'jobsheet'];
      while (sc.beats[this.bi] && sc.beats[this.bi].need.every(k => INFO.indexOf(k) >= 0) &&
             sc.beats[this.bi].need.some(k => this.turns.some(t => t[k]))) {
        this.beatOK[sc.beats[this.bi].key] = true; this.bi++;
      }
      const next = sc.beats[this.bi];
      if (next) { push(next.say); return done(false); }
      push(G.wrap); this.stage = 'wrap'; return done(false);
    }

    if (this.stage === 'wrap') {
      this.wrapTurns++;
      if (a.other) { push(G.final); this.thanksSaid = true; this.stage = 'final'; return done(false); }
      if (a.closeThanks || a.closeDay) { push(G.bye); return done(true); }
      if (this.wrapTurns >= 4) { push(G.leaving); return done(true); }
      const cw = this._ctx(a); if (cw.length) cw.forEach(push); else push(G.wrapNudge);
      return done(false);
    }

    if (this.stage === 'final') {
      this.finalTurns++;
      if (this.marks.replyIdx == null) this.marks.replyIdx = ti;
      if (a.closeThanks || a.closeDay) { push(G.bye); return done(true); }
      if (this.finalTurns >= 2) { push(G.leaving); return done(true); }
      push(G.wrapNudge); return done(false);
    }
    push(G.wrapNudge); return done(false);
  };

  MC.Session = Session;
})(window.MC = window.MC || {});
