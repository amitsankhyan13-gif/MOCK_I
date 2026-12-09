/* Scoring - mirrors the "Telephonic service evaluation list" (incoming / outgoing):
 *   1 Telephonic process 15 | 2 Communication etiquette 20 (10 + 10 polite language)
 *   3 Problem solving 35    | 4 Service attitude 30            = 100
 * Items that cannot occur in a given mock call are marked N/A and the category
 * is scaled to its full maximum from the items that did apply. */
(function (MC) {
  'use strict';
  const B = (en, hi) => ({ en: en, hi: hi });
  const item = (id, label, w, s, std, note) => ({ id: id, label: label, w: w, s: s, std: std || null, note: note || null });

  function evaluate(S) {
    const sc = S.sc, T = S.turns, n = T.length, inb = sc.dir === 'in';
    const any = k => T.some(a => a[k]);
    const cnt = k => T.filter(a => a[k]).length;
    const idx = k => T.findIndex(a => a[k]);
    const first = T[0] || {};
    const last2 = T.slice(-2);
    const short = sc.variant !== 'normal';
    const allText = T.map(a => a.text).join(' . ');
    const cats = [];

    /* ---------- 1. Telephonic process (15) ---------- */
    const priv = (() => {
      const i = T.findIndex(a => a.privRec);
      if (i < 0) return 0;
      const full = T[i].privQT ? 1 : 0.5;
      return i > 2 ? full * 0.5 : full;
    })();
    const closeS = (() => {
      const th = last2.some(a => a.closeThanks), dy = last2.some(a => a.closeDay);
      return (th ? 0.5 : 0) + (dy ? 0.5 : 0);
    })();
    const otherIdx = idx('other');
    const closeIdx = (() => { for (let i = n - 1; i >= 0; i--) if (T[i].closeThanks || T[i].closeDay) return i; return -1; })();
    let A;
    if (inb) {
      A = [
        item('sr', B('Special request / IVR', 'स्पेशल रिक्वेस्ट / IVR'), 3, null, null, B('Not simulated in a mock call', 'मॉक कॉल में लागू नहीं')),
        item('greet', B('Greeting & opening script', 'अभिवादन और ओपनिंग स्क्रिप्ट'), 2, ((first.greet ? 0.5 : 0) + (first.center ? 0.5 : 0)),
          B('"Hello, mobile service center."', '"Hello, मोबाइल सर्विस सेंटर।"')),
        item('help', B('Understand the requirement ("How may I help you?")', 'ज़रूरत समझना ("How may I help you?")'), 0, any('helpq') ? 1 : 0,
          B('"How may I help you?"', '"मैं आपकी क्या मदद कर सकता/सकती हूँ?"')),
        item('privacy', B('Privacy statement', 'प्राइवेसी स्टेटमेंट'), 3, priv,
          B('"Before we proceed, please be informed that this call is recorded for quality and training purposes."', '"आगे बढ़ने से पहले कृपया ध्यान दें कि यह कॉल क्वालिटी और ट्रेनिंग के लिए रिकॉर्ड की जा रही है।"')),
        item('para', B('Paraphrasing the requirement', 'आवश्यकता को दोहराना'), 3, any('paraphrase') ? 1 : 0,
          B('"So you are facing ... with your mobile since ..., is that right?"', '"तो आपके मोबाइल में ... की समस्या है, क्या यह सही है?"')),
        item('other', B('Understand other requirement', 'अन्य आवश्यकता पूछना'), 2, otherIdx < 0 ? 0 : (closeIdx >= 0 && otherIdx > closeIdx ? 0.5 : 1),
          B('"Do you need any other help?" (before wishing a good day)', '"क्या आपको और कोई मदद चाहिए?" (शुभ दिन कहने से पहले)')),
        item('close', B('Closing script', 'क्लोज़िंग स्क्रिप्ट'), 2, closeS,
          B('"Thanks for your call, have a nice day!"', '"Thanks for your call, have a nice day!"'))
      ];
    } else {
      A = [
        item('greet', B('Greeting, self-introduction & center', 'अभिवादन, अपना परिचय और सेंटर'), 3,
          (((first.greet ? 1 : 0) + (first.selfIntro ? 1 : 0) + (first.center ? 1 : 0)) / 3),
          B('"Hello, I am ___ from ___ mobile service center."', '"Hello, मैं ___ मोबाइल सर्विस सेंटर से बोल रहा/रही हूँ।"')),
        item('ident', B('Customer identification & right time to talk', 'ग्राहक की पहचान और बात करने का सही समय'), 2,
          ((any('id') ? 0.5 : 0) + (any('convenient') || any('asktime') ? 0.5 : 0)),
          B('"May I speak to Mr./Ms. ___? Is this the right time to talk?"', '"क्या मैं श्री/सुश्री ___ से बात कर सकता/सकती हूँ? क्या यह बात करने का सही समय है?"')),
        item('consent', B('Consent - asked for another time if not convenient', 'सहमति - असुविधा होने पर दूसरा समय पूछा'), 2, short ? (any('asktime') ? 1 : 0) : null,
          B('"May I know a convenient time to call you back?"', '"क्या मैं जान सकता/सकती हूँ कि कॉल करने का सुविधाजनक समय क्या होगा?"'),
          short ? null : B('Customer was available', 'ग्राहक उपलब्ध था')),
        item('privacy', B('Privacy statement', 'प्राइवेसी स्टेटमेंट'), 5, short && !any('privRec') ? null : priv,
          B('"Before we proceed, please be informed that this call is recorded for quality and training purposes."', '"आगे बढ़ने से पहले कृपया ध्यान दें कि यह कॉल क्वालिटी और ट्रेनिंग के लिए रिकॉर्ड की जा रही है।"'),
          short && !any('privRec') ? B('Call ended before this step', 'इस चरण से पहले कॉल समाप्त') : null),
        item('purpose', B('Tell the calling purpose', 'कॉल करने का कारण बताना'), 2, short ? null : (any('purpose') ? 1 : 0),
          B('"This time I called to inform / ask you ..."', '"मैंने आपको ... के बारे में बताने/पूछने के लिए कॉल किया है।"'),
          short ? B('Customer was not available', 'ग्राहक उपलब्ध नहीं था') : null),
        item('close', B('Closing script', 'क्लोज़िंग स्क्रिप्ट'), 3, closeS,
          B('"Thanks for giving your valuable time, have a nice day!"', '"Thanks for giving your valuable time, have a nice day!"'))
      ];
    }
    cats.push({ id: 'process', label: B('Telephonic process', 'टेलीफोनिक प्रोसेस'), pct: 15, items: A });

    /* ---------- 2a. Communication etiquette (10) ---------- */
    const engOpen = first.greetEng ? 1 : 0;
    const engClose = last2.some(a => a.closeEng) ? 1 : 0;
    const wpmTurns = T.filter(a => a.wpm > 0);
    const badWpm = wpmTurns.filter(a => a.wpm > 185 || a.wpm < 55).length;
    const speedS = !wpmTurns.length ? null : (badWpm === 0 ? 1 : badWpm / wpmTurns.length <= 0.34 ? 0.5 : 0);
    const holdS = (() => {
      if (!S.holds.length) return null;
      const bad = S.holds.filter(h => h.dur > 120 || !h.apologized).length;
      return bad === 0 ? 1 : bad < S.holds.length ? 0.5 : 0;
    })();
    const intS = S.interruptions === 0 ? 1 : S.interruptions === 1 ? 0.5 : 0;
    const tr = idx('transfer');
    const transS = tr < 0 ? null : ((T[tr].transferPerm || T.some(a => a.transferPerm) ? 0.5 : 0) + ((T[tr].transferWait || any('transferWait')) && (T[tr].transferName || any('transferName')) ? 0.5 : 0));
    cats.push({ id: 'etiquette', label: B('Communication etiquette', 'कम्युनिकेशन एटीकेट'), pct: 10, items: [
      item('english', B('English opening & closing', 'अंग्रेज़ी में शुरुआत और समापन'), 2, (engOpen + engClose) / 2,
        B('Open with "Hello" and close with "Thank you, have a nice day" in English.', 'शुरुआत "Hello" से और समापन "Thank you, have a nice day" से अंग्रेज़ी में करें।')),
      item('speed', B('Rate of speech (not too fast / too slow)', 'बोलने की गति (न बहुत तेज़, न बहुत धीमी)'), 2, speedS,
        B('Speak clearly at a steady pace, about 100-160 words per minute. Do not raise your pitch suddenly.', 'साफ़ और स्थिर गति से बोलें, लगभग 100-160 शब्द प्रति मिनट। अचानक आवाज़ ऊँची न करें।'),
        speedS === null ? B('Measured only when you speak with the microphone', 'सिर्फ माइक से बोलने पर मापा जाता है') : null),
      item('hold', B('Hold process (apologise / under 2 minutes)', 'होल्ड प्रोसेस (माफ़ी / 2 मिनट से कम)'), 2, holdS,
        B('"Thank you for waiting, sorry to keep you on hold."', '"इंतज़ार करने के लिए धन्यवाद, आपको होल्ड पर रखने के लिए क्षमा चाहता/चाहती हूँ।"'),
        holdS === null ? B('Hold was not used', 'होल्ड का उपयोग नहीं हुआ') : null),
      item('interrupt', B(inb ? 'Interruption & apology' : 'Patience level (do not interrupt)', inb ? 'बीच में टोकना और माफ़ी' : 'धैर्य (ग्राहक को न टोकें)'), 2, intS,
        B('Let the customer finish. If you interrupt, stop, say sorry and let them speak first.', 'ग्राहक को बात पूरी करने दें। अगर टोक दें तो रुकें, माफ़ी माँगें और उन्हें पहले बोलने दें।')),
      item('transfer', B('Call transfer (ask permission, name, request to wait)', 'कॉल ट्रांसफर (अनुमति, नाम, प्रतीक्षा)'), 2, transS,
        B('"With your permission I will transfer you to Mr. ___. Please stay on the line."', '"आपकी अनुमति से मैं आपको श्री ___ से कनेक्ट करता/करती हूँ। कृपया लाइन पर बने रहें।"'),
        transS === null ? B('No transfer happened', 'कोई ट्रांसफर नहीं हुआ') : null)
    ] });

    /* ---------- 2b. Polite language (10) : 1 mark each ---------- */
    const pl = cnt('polite');
    const needApology = sc.needApology || S.interruptions > 0;
    const praiseOK = S.marks.praiseIdx != null && T[S.marks.praiseIdx] ? !!T[S.marks.praiseIdx].thanks : false;
    const welcomeOK = S.marks.replyIdx != null && T[S.marks.replyIdx] ? !!T[S.marks.replyIdx].welcome : false;
    cats.push({ id: 'polite', label: B('Polite language', 'विनम्र भाषा'), pct: 10, items: [
      item('respect', B('Respect: "Aap" / "You", never "tu/tum"', 'सम्मान: "आप", कभी "तू/तुम" नहीं'), 1, any('tu') ? 0 : 1, B('Always say "aap" / "you".', 'हमेशा "आप" कहें।')),
      item('ack', B('Verbal nods ("All right", "That is okay")', 'वर्बल नॉड ("ठीक है", "जी")'), 1, any('ack') ? 1 : 0, B('"All right." / "I understand." / "जी, ठीक है।"', '"जी, ठीक है।" / "समझ गया।"')),
      item('mayi', B('"May I know..." polite questions', '"क्या मैं जान सकता/सकती हूँ..." विनम्र प्रश्न'), 1, any('mayiknow') ? 1 : 0, B('"May I know your mobile model?"', '"क्या मैं आपके मोबाइल का मॉडल जान सकता/सकती हूँ?"')),
      item('pleasant', B('Pleasantries: please / thank you / for sure', 'शिष्टाचार: please / thank you / ज़रूर'), 1, pl >= 2 ? 1 : pl === 1 ? 0.5 : 0, B('Use "please", "thank you", "for sure", "it is our pleasure".', '"कृपया", "धन्यवाद", "ज़रूर", "यह हमारी खुशी है" का प्रयोग करें।')),
      item('apology', B('Apology for inconvenience / complaint', 'असुविधा / शिकायत पर माफ़ी'), 1, needApology ? (any('apology') ? 1 : 0) : null,
        B('"Sorry for the inconvenience caused to you."', '"आपको हुई असुविधा के लिए हमें खेद है।"'), needApology ? null : B('No complaint in this call', 'इस कॉल में कोई शिकायत नहीं')),
      item('praise', B('Thanks for praise / suggestion', 'तारीफ़ / सुझाव पर धन्यवाद'), 1, sc.hasPraise ? (praiseOK ? 1 : 0) : null,
        B('"Thank you for your appreciation / suggestion."', '"आपकी सराहना / सुझाव के लिए धन्यवाद।"'), sc.hasPraise ? null : B('Customer gave no praise', 'ग्राहक ने तारीफ़ नहीं की')),
      item('welcome', B('"You are welcome" when customer says thanks', 'ग्राहक के धन्यवाद पर "आपका स्वागत है"'), 1, S.thanksSaid ? (welcomeOK ? 1 : 0) : null,
        B('"You are welcome."', '"आपका स्वागत है।"'), S.thanksSaid ? null : B('Customer did not thank you', 'ग्राहक ने धन्यवाद नहीं कहा')),
      item('pause', B('No pause words (ah, hmm, umm)', 'पॉज़ शब्द नहीं (आह, हम्म, उम्म)'), 1, any('pause') ? 0 : 1, B('Pause silently instead of saying "umm".', '"उम्म" की जगह चुप रहकर सोचें।')),
      item('order', B('No order language ("What?", "What is your model?")', 'आदेश की भाषा नहीं ("क्या?", "मॉडल बताओ")'), 1, any('order') ? 0 : 1, B('Say "Pardon?" / "May I know your model?"', '"क्षमा कीजिए?" / "क्या मैं मॉडल जान सकता हूँ?" कहें।')),
      item('command', B('No command language ("must", "only then")', 'कमांड की भाषा नहीं ("must", "तभी")'), 1, any('command') ? 0 : 1, B('Say "Request you to..." instead of "You must...".', '"आपसे निवेदन है..." कहें, "आपको करना ही होगा" नहीं।'))
    ] });

    /* ---------- 3. Problem solving (35) ---------- */
    const si = idx('steps'), vi = idx('visit');
    const beatKeys = Object.keys(S.beatOK);
    const concern = beatKeys.filter(k => S.beatOK[k]).length / (sc.beats.length + 1);
    const smsBeats = short ? [] : sc.beats.filter(b => b.need.indexOf('sms') >= 0);
    const smsDone = smsBeats.length ? smsBeats.filter(b => S.beatOK[b.key]).length / smsBeats.length : null;
    const probeN = T.reduce((s, a) => s + a.probes, 0);
    const PS = {
      process: () => item('process', B('Followed the process: troubleshoot before sending to the center', 'प्रोसेस का पालन: सेंटर भेजने से पहले ट्रबलशूट'), 15,
        si < 0 ? 0 : (vi < 0 || si <= vi ? 1 : 0.5), B('Give detailed troubleshooting steps first, then invite the customer to the center only if needed.', 'पहले विस्तार से ट्रबलशूटिंग स्टेप बताइए, ज़रूरत हो तभी सेंटर बुलाइए।')),
      probing: () => item('probing', B('Probing - relevant questions asked', 'प्रोबिंग - प्रासंगिक प्रश्न पूछे'), 10,
        probeN >= 2 ? 1 : probeN === 1 ? 0.5 : 0, B('Ask: model, since when, what happened, what the customer already tried.', 'पूछिए: मॉडल, कब से, क्या हुआ, ग्राहक ने क्या आज़माया।')),
      concern: () => item('concern', B("Confirmed & answered each customer concern", 'ग्राहक की हर चिंता की पुष्टि और जवाब'), 15, concern,
        B('Answer exactly what the customer asked, before moving on.', 'ग्राहक ने जो पूछा, उसका सीधा जवाब पहले दीजिए।')),
      hours: () => item('hours', B('Told working hours', 'कार्य समय बताया'), 3, any('hours') ? 1 : 0, B('"Our center is open from 10 AM to 6 PM."', '"हमारा सेंटर सुबह 10 से शाम 6 बजे तक खुला रहता है।"')),
      address: () => item('address', B('Told service center address / location', 'सर्विस सेंटर का पता बताया'), 3, any('address') ? 1 : 0, B('"We are located near the main market, opposite ..."', '"हम मुख्य बाज़ार के पास, ... के सामने स्थित हैं।"')),
      invoice: () => item('invoice', B('Reminded to bring the invoice', 'इनवॉइस लाने की याद दिलाई'), 3, any('invoice') ? 1 : 0, B('"Please bring your purchase invoice."', '"कृपया अपना खरीद का इनवॉइस साथ लाइए।"')),
      accessories: () => item('accessories', B('Reminded to bring accessories', 'एक्सेसरीज़ लाने की याद दिलाई'), 3, any('accessories') ? 1 : 0, B('"Please bring the original charger and cable."', '"कृपया ओरिजिनल चार्जर और केबल साथ लाइए।"')),
      backup: () => item('backup', B('Advised data backup in advance', 'पहले से डेटा बैकअप की सलाह'), 3, any('backup') ? 1 : 0, B('"Kindly take a backup of your data before visiting."', '"कृपया आने से पहले अपने डेटा का बैकअप ले लीजिए।"')),
      sms: () => item('sms', B('Offered details by call / SMS when customer is in a hurry', 'जल्दी में होने पर कॉल/एसएमएस से डिटेल देने का प्रस्ताव'), 5, smsDone,
        B('"I will send these details to you on SMS right now."', '"मैं ये जानकारी अभी आपको एसएमएस पर भेज देता/देती हूँ।"'), smsDone === null ? B('Customer was not in a hurry', 'ग्राहक जल्दी में नहीं था') : null),
      avail: () => item('avail', B('Advised to confirm availability before visiting', 'आने से पहले उपलब्धता कन्फर्म करने की सलाह'), 5, any('avail') ? 1 : 0, B('"If you need it later, please call in advance to confirm availability to avoid an unnecessary trip."', '"अगर आपको बाद में चाहिए तो अनावश्यक चक्कर से बचने के लिए कृपया पहले कॉल करके उपलब्धता कन्फर्म कर लें।"')),
      followup: () => item('followup', B('Ownership: timeline + noted/follow-up so customer need not chase', 'ज़िम्मेदारी: समय-सीमा + नोट/फॉलो-अप, ग्राहक को बार-बार फोन न करना पड़े'), 10,
        ((any('eta') ? 0.5 : 0) + (any('revert') || any('status') ? 0.5 : 0)), B('"I have noted this and we will call you back by tomorrow evening."', '"मैंने इसे नोट कर लिया है और हम कल शाम तक आपको कॉल करेंगे।"')),
      status: () => item('status', B('Gave the repair / part status', 'रिपेयर / पार्ट का स्टेटस बताया'), 10, any('status') ? 1 : 0, B('"Your mobile is under repair and testing is in progress."', '"आपका मोबाइल रिपेयर में है और टेस्टिंग चल रही है।"')),
      result: () => item('result', B('Told the handling result', 'हैंडलिंग रिज़ल्ट बताया'), 10, any('status') ? 1 : 0, B('"Your mobile has been repaired and is ready for collection."', '"आपका मोबाइल रिपेयर होकर कलेक्शन के लिए तैयार है।"')),
      expense: () => item('expense', B('Told the handling expense status', 'हैंडलिंग खर्च की स्थिति बताई'), 5, any('charges') ? 1 : 0, B('"This repair is under warranty, so there is no charge."', '"यह रिपेयर वारंटी में है, इसलिए कोई चार्ज नहीं है।"')),
      jobsheet: () => item('jobsheet', B('Reminded to bring the handover job sheet / token', 'हैंडओवर जॉब शीट / टोकन लाने की याद दिलाई'), 3, any('jobsheet') ? 1 : 0, B('"Please bring your job sheet or handover slip."', '"कृपया अपनी जॉब शीट या हैंडओवर स्लिप साथ लाइए।"')),
      charges: () => item('charges', B('Explained charges / warranty clearly', 'चार्ज / वारंटी साफ़ समझाई'), 10, any('charges') ? 1 : 0, B('"This is chargeable / covered under warranty because ..."', '"यह चार्जेबल है / वारंटी में है क्योंकि ..."')),
      eta: () => item('eta', B('Gave a clear time frame', 'स्पष्ट समय-सीमा बताई'), 5, any('eta') ? 1 : 0, B('"It will take 2 to 3 working days."', '"इसमें 2 से 3 कार्य दिवस लगेंगे।"')),
      knowledge: () => item('knowledge', B('Correct product knowledge / policy (no wrong promise)', 'सही प्रोडक्ट नॉलेज / पॉलिसी (गलत वादा नहीं)'), 10, sc.bad && sc.bad.test(allText) ? 0 : 1, B('Never promise what the policy does not allow. If unsure, note it and revert.', 'जो पॉलिसी में नहीं है वह वादा न करें। अनिश्चित हों तो नोट करके बाद में बताएँ।'))
    };
    const psItems = sc.ps.filter(k => PS[k]).map(k => PS[k]());
    cats.push({ id: 'problem', label: B('Problem solving & professionalism', 'प्रॉब्लम सॉल्विंग और प्रोफेशनलिज़्म'), pct: 35, items: psItems, na: !psItems.length });

    /* ---------- 4. Service attitude (30) ---------- */
    const passive = n >= 4 && (T.reduce((s, a) => s + a.words, 0) / n) < 3;
    const hasUnknown = !short && sc.beats.some(b => b.key === 'unknown');
    const ego = any('ego') || S.irritated;
    const att = [
      item('neg', B('No negative language ("this is our policy", "no idea")', 'नकारात्मक भाषा नहीं ("यह हमारी पॉलिसी है", "पता नहीं")'), 5, any('negLang') ? 0 : 1, B('Say "Let me check what best I can do for you."', '"मैं देखता/देखती हूँ कि आपके लिए क्या सबसे अच्छा कर सकता/सकती हूँ।"')),
      item('beh', B('No negative behaviour (cold / indifferent / passive)', 'नकारात्मक व्यवहार नहीं (ठंडा / उदासीन / निष्क्रिय)'), 5, (any('negBeh') || passive) ? 0 : 1, B('Take the initiative and guide the customer with complete answers.', 'पहल कीजिए और पूरे जवाब देकर ग्राहक का मार्गदर्शन कीजिए।')),
      item('active', B("Active rate: record & revert if you can't answer", 'एक्टिव रेट: जवाब न पता हो तो नोट करके बाद में बताएँ'), 5, hasUnknown ? (S.beatOK.unknown ? 1 : 0) : null,
        B('"Let me note this down, check with my team and call you back."', '"मैं इसे नोट कर लेता/लेती हूँ, टीम से चेक करके आपको वापस कॉल करूँगा/करूँगी।"'), hasUnknown ? null : B('No tough question in this call', 'इस कॉल में कोई कठिन प्रश्न नहीं')),
      item('ego', B("No taboo language that hurts the customer's ego", 'ग्राहक के अहं को चोट पहुँचाने वाली भाषा नहीं'), 5, ego ? 0 : 1, B('Never say "go and complain" / "talk to my boss". Stay calm and offer help.', '"जाकर शिकायत कर दो" / "मेरे बॉस से बात करो" कभी न कहें। शांत रहकर मदद की पेशकश करें।'),
        ego ? B('Sheet rule: irritating language = full 30 marks deducted', 'शीट नियम: चिढ़ाने वाली भाषा = पूरे 30 अंक कटेंगे') : null),
      item('crit', B('Does not criticise the customer ("you made a mistake")', 'ग्राहक की आलोचना नहीं ("आपने गलती की")'), 5, any('crit') ? 0 : 1, B('Say "Let me help you with this" instead of blaming.', 'दोष देने की जगह "मैं इसमें आपकी मदद करता/करती हूँ" कहें।')),
      item('rhet', B('No rhetorical language ("I have just said it")', 'रेटोरिकल भाषा नहीं ("मैंने अभी बताया")'), 5, any('rhet') ? 0 : 1, B('Politely repeat: "Sure, let me explain once again."', 'विनम्रता से दोहराइए: "ज़रूर, मैं एक बार फिर समझाता/समझाती हूँ।"'))
    ];
    cats.push({ id: 'attitude', label: B('Service attitude', 'सर्विस एटीट्यूड'), pct: 30, items: att, egoWipe: ego });

    /* ---------- totals ---------- */
    let got = 0, maxApplicable = 0;
    cats.forEach(function (c) {
      const app = c.items.filter(i => i.s !== null && i.w > 0);
      const wsum = app.reduce((s, i) => s + i.w, 0);
      c.applicable = wsum > 0;
      c.max = c.pct;
      let g = wsum > 0 ? c.pct * app.reduce((s, i) => s + i.w * i.s, 0) / wsum : 0;
      if (c.egoWipe) g = 0;
      c.got = Math.round(g * 10) / 10;
      app.forEach(i => { i.marks = c.egoWipe ? 0 : Math.round(c.pct * i.w * i.s / wsum * 10) / 10; i.max = Math.round(c.pct * i.w / wsum * 10) / 10; });
      c.items.forEach(i => { if (i.marks === undefined) { i.marks = null; i.max = i.w > 0 ? 0 : null; } });
      if (c.applicable) { got += c.got; maxApplicable += c.pct; }
    });
    const total = maxApplicable ? Math.round(got / maxApplicable * 1000) / 10 : 0;
    const grade = total >= 85 ? 'Excellent' : total >= 70 ? 'Good' : total >= 50 ? 'Needs improvement' : 'Needs retraining';
    return { total: total, grade: grade, cats: cats, turns: n, short: n < 3 };
  }

  MC.evaluate = evaluate;
})(window.MC = window.MC || {});
