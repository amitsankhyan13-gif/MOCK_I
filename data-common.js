/* Shared bilingual lines, level rules and the scenario builder.
 * Everything is brand-neutral: only "mobile" and "service center" are used. */
(function (MC) {
  'use strict';
  const B = (en, hi) => ({ en: en, hi: hi });

  MC.CATS = {
    handling: B('Customer handling', 'ग्राहक संभालना'),
    happy: B('Happy calling', 'हैप्पी कॉलिंग'),
    followup: B('Follow-up', 'फॉलो-अप'),
    irate: B('Irate customer', 'नाराज़ ग्राहक')
  };
  MC.LEVELS = {
    1: B('Beginner', 'शुरुआती'),
    2: B('Intermediate', 'मध्यम'),
    3: B('Expert', 'एक्सपर्ट')
  };

  MC.NAMES = [
    { en: 'Mr. Rahul Verma', hi: 'श्री राहुल वर्मा', g: 'm' },
    { en: 'Ms. Priya Sharma', hi: 'सुश्री प्रिया शर्मा', g: 'f' },
    { en: 'Mr. Amit Thakur', hi: 'श्री अमित ठाकुर', g: 'm' },
    { en: 'Mrs. Sunita Devi', hi: 'श्रीमती सुनीता देवी', g: 'f' },
    { en: 'Mr. Vikas Negi', hi: 'श्री विकास नेगी', g: 'm' },
    { en: 'Ms. Neha Kapoor', hi: 'सुश्री नेहा कपूर', g: 'f' },
    { en: 'Mr. Sandeep Kumar', hi: 'श्री संदीप कुमार', g: 'm' },
    { en: 'Mrs. Kavita Rana', hi: 'श्रीमती कविता राणा', g: 'f' }
  ];

  // Generic customer lines
  MC.G = {
    outboundPickup: B('Hello?', 'हेलो?'),
    greetPrompt: B('Hello? Is this the service center?', 'हेलो? क्या यह सर्विस सेंटर है?'),
    greetOnly: B('Hello, I wanted to ask something about my mobile.', 'हेलो, मुझे अपने मोबाइल के बारे में कुछ पूछना था।'),
    whoIs: B('Yes? Who is this?', 'हाँ? आप कौन बोल रहे हैं?'),
    speaking: B('Yes, speaking.', 'जी, बोल रहा हूँ।'),
    goahead: B('Yes, please go ahead.', 'जी, बताइए।'),
    busy: B("Actually I'm in a meeting right now. Can you call me later?", 'अभी मैं मीटिंग में हूँ। क्या आप बाद में कॉल कर सकते हैं?'),
    busyMiss: B("I said I'm busy. Please call later.", 'मैं अभी व्यस्त हूँ। कृपया बाद में कॉल कीजिए।'),
    busyTime: B('After 6 PM would be fine. Thank you.', 'शाम 6 बजे के बाद ठीक रहेगा। धन्यवाद।'),
    another: B('Hello? He is not available right now. I am a family member. What is it about?', 'हेलो? वे अभी उपलब्ध नहीं हैं। मैं उनके परिवार से बोल रहा हूँ। क्या बात है?'),
    anotherMiss: B('Please tell me, when should he expect your call?', 'कृपया बताइए, वे आपके कॉल का इंतज़ार कब करें?'),
    anotherTime: B('He will be free after 7 PM. You can call then.', 'वे शाम 7 बजे के बाद फ्री होंगे। तब कॉल कर लीजिए।'),
    back: B("Hello? Yes, I'm here.", 'हेलो? जी, मैं यहाँ हूँ।'),
    wrap: B('Okay, that is clear to me.', 'ठीक है, मुझे समझ आ गया।'),
    wrapNudge: B('Okay.', 'ठीक है।'),
    final: B("No, that's all. Thank you for your help.", 'नहीं, बस इतना ही। आपकी मदद के लिए धन्यवाद।'),
    bye: B('Okay, bye.', 'ठीक है, नमस्ते।'),
    leaving: B('Okay, I have to go now. Bye.', 'ठीक है, मुझे अब जाना है। नमस्ते।'),
    fillers: [B('Okay, I see.', 'ठीक है, समझ गया।'), B('Alright.', 'अच्छा।'), B('Okay, thank you.', 'ठीक है, धन्यवाद।'), B('Hmm, okay.', 'हम्म, ठीक है।')],
    react: {
      ego: B('That is not the way to talk to a customer! I am not happy with your attitude.', 'यह ग्राहक से बात करने का तरीका नहीं है! मैं आपके व्यवहार से खुश नहीं हूँ।'),
      crit: B("Please don't blame me. I only want some help.", 'कृपया मुझे दोष मत दीजिए। मुझे बस मदद चाहिए।'),
      neg: B("That doesn't help me. Is there anything at all you can do?", 'इससे मेरी मदद नहीं होती। क्या आप कुछ भी कर सकते हैं?'),
      cold: B('Hello? Are you there? You sound uninterested.', 'हेलो? आप सुन रहे हैं? आप रुचि नहीं ले रहे लगते।')
    },
    // customer repeats this when staff has not addressed the need
    miss: {
      steps: B('So what exactly should I try?', 'तो मैं क्या करके देखूँ?'),
      probe: B("Don't you need any details from me?", 'क्या आपको मुझसे कुछ जानकारी नहीं चाहिए?'),
      visit: B('Should I come to the center? What do I need to know?', 'तो क्या मुझे सेंटर आना होगा? मुझे क्या जानना चाहिए?'),
      hours: B('What are your center timings?', 'आपके सेंटर का समय क्या है?'),
      eta: B('But when will this happen? Please give me a time.', 'लेकिन यह कब तक होगा? कृपया समय बताइए।'),
      status: B('What is the current status?', 'अभी स्टेटस क्या है?'),
      charges: B('How much will it cost? Is it free?', 'इसमें कितना खर्च आएगा? क्या यह फ्री है?'),
      avail: B('Is it available? Should I just come directly?', 'क्या यह उपलब्ध है? क्या मैं सीधे आ जाऊँ?'),
      apology: B("Aren't you even going to say sorry? I have been so inconvenienced.", 'क्या आप सॉरी भी नहीं बोलेंगे? मुझे बहुत परेशानी हुई है।'),
      revert: B('So will someone check and let me know?', 'तो क्या कोई चेक करके मुझे बताएगा?'),
      sms: B("Please send it on SMS. I can't note it down right now.", 'कृपया एसएमएस पर भेज दीजिए, अभी नोट करना मुश्किल है।'),
      thanks: B('I just wanted to share this with you.', 'मैं बस आपसे यह साझा करना चाहता था।'),
      transfer: B('Can you connect me to someone senior?', 'क्या आप मुझे किसी सीनियर से मिला सकते हैं?'),
      jobsheet: B('What should I carry with me?', 'मुझे अपने साथ क्या लाना होगा?')
    }
  };

  // Level twists (added on top of each case)
  MC.TWIST = {
    hurry: { key: 'hurry', need: ['sms'],
      say: B("I'm in a hurry right now. Can you just send me the details?", 'मैं अभी जल्दी में हूँ। क्या आप मुझे डिटेल्स भेज सकते हैं?') },
    unknown: { key: 'unknown', need: ['revert'],
      say: B("By the way, do you know when the next software update for my model will be released?", 'वैसे, क्या आपको पता है कि मेरे मॉडल का अगला सॉफ़्टवेयर अपडेट कब आएगा?') },
    manager: { key: 'manager', need: ['transfer', 'revert'],
      say: B('I am still not satisfied. I want to talk to your senior.', 'मैं अभी भी संतुष्ट नहीं हूँ। मुझे आपके सीनियर से बात करनी है।') },
    irateOpen: B("I am really fed up with this! ", 'मैं इस सबसे बहुत परेशान हूँ! ')
  };

  // Contextual answers to staff questions, and acknowledgements of what staff said
  MC.ANS = {
    model: [B("I'm not sure of the exact model name. It is about eight months old and the name is on the box.", 'मुझे सही मॉडल नाम याद नहीं है। यह लगभग आठ महीने पुराना है और नाम बॉक्स पर लिखा है।')],
    since: [B('It started about three days ago.', 'यह लगभग तीन दिन पहले से शुरू हुआ।'), B('It has been like this for around a week now.', 'यह अब करीब एक हफ्ते से ऐसा ही है।')],
    tried: [B('Yes, I already restarted it once, but nothing changed.', 'जी, मैंने एक बार रीस्टार्ट करके देखा, पर कुछ नहीं बदला।')],
    invoice: [B('Yes, I have the bill with me.', 'जी, बिल मेरे पास है।')],
    warranty: [B('I bought it about eight months ago, so I think it is under warranty.', 'मैंने इसे लगभग आठ महीने पहले खरीदा था, तो मुझे लगता है यह वारंटी में है।')],
    number: [B('You can reach me on this same number.', 'आप मुझसे इसी नंबर पर बात कर सकते हैं।')],
    charger: [B('I am using the original charger that came in the box.', 'मैं वही ओरिजिनल चार्जर इस्तेमाल कर रहा हूँ जो बॉक्स में आया था।')],
    soft: [B("Yes, that's right.", 'हाँ, बिल्कुल सही है।'), B('Yes, exactly.', 'जी, यही बात है।')],
    dmgNo: [B('No, it was never dropped and there is no water damage.', 'नहीं, यह कभी गिरा नहीं और पानी से भी खराब नहीं हुआ।')],
    dmgDrop: [B('Yes, it fell down once by mistake.', 'हाँ, यह एक बार गलती से गिर गया था।')],
    dmgWater: [B('Yes, it fell in water yesterday. That is why I am worried.', 'हाँ, यह कल पानी में गिर गया था। इसीलिए मैं चिंतित हूँ।')],
    unknown: [B("I'm not sure about that. Could you please explain?", 'इस बारे में मुझे पक्का नहीं पता। क्या आप समझा सकते हैं?')]
  };
  MC.ACK = {
    paraphrase: [B('Yes, that is exactly my problem.', 'जी, मेरी यही समस्या है।')],
    apology: [B('Okay, thank you for saying that.', 'ठीक है, ऐसा कहने के लिए धन्यवाद।')],
    steps: [B('Okay, I will try that right now.', 'ठीक है, मैं अभी यह करके देखता हूँ।')],
    hours: [B('Okay, I have noted the timings.', 'ठीक है, मैंने समय नोट कर लिया।')],
    address: [B('Alright, I know that area.', 'ठीक है, वह इलाका मुझे पता है।')],
    bring: [B('Okay, I will bring those and take a backup first.', 'ठीक है, मैं यह सब साथ लाऊँगा और पहले बैकअप ले लूँगा।')],
    sms: [B('Yes please, send it on this number.', 'जी हाँ, इसी नंबर पर भेज दीजिए।')],
    revert: [B('Okay, I will wait for your call.', 'ठीक है, मैं आपके कॉल का इंतज़ार करूँगा।')],
    eta: [B('Okay, that timing works for me.', 'ठीक है, यह समय मेरे लिए ठीक है।')],
    charges: [B('Alright, I understand the charges now.', 'ठीक है, अब मुझे चार्ज समझ आ गया।')],
    status: [B('I see, thanks for the update.', 'अच्छा, अपडेट के लिए धन्यवाद।')],
    avail: [B('Okay, I will call before coming.', 'ठीक है, मैं आने से पहले कॉल कर लूँगा।')]
  };

  MC.BRIEF = {
    in: B('You are the service-center staff. The customer is calling you.', 'आप सर्विस सेंटर स्टाफ हैं। ग्राहक आपको कॉल कर रहा है।'),
    out: B('You are the service-center staff. You are calling the customer.', 'आप सर्विस सेंटर स्टाफ हैं। आप ग्राहक को कॉल कर रहे हैं।'),
    busy: B('Twist: the customer says they are busy. Ask for a suitable time to call back.', 'ट्विस्ट: ग्राहक कहते हैं कि वे व्यस्त हैं। कॉल के लिए उचित समय पूछिए।'),
    another: B('Twist: a family member answers. Ask if you can speak to the customer or when to call back.', 'ट्विस्ट: परिवार का कोई सदस्य फोन उठाता है। पूछिए कि ग्राहक से बात हो सकती है या कब कॉल करें।')
  };

  function pick(arr, rnd) { return arr[Math.floor((rnd || Math.random)() * arr.length)]; }

  /** Build a playable scenario from a case definition for a level (1-3). */
  MC.build = function (c, dir, level, rnd) {
    const beats = c.b.map(function (b, i) {
      return { key: 'b' + (i + 1), say: B(b[0], b[1]), need: b[2].split(',') };
    });
    const ps = c.ps.slice();
    const variant = (c.v && c.v[level]) || 'normal';
    let open = B(c.o[0], c.o[1]);
    let openNeed = [];
    if (c.cat === 'irate') openNeed = ['apology'];
    if (level === 3 && c.cat !== 'irate' && c.cat !== 'happy') {
      open = B(MC.TWIST.irateOpen.en + c.o[0], MC.TWIST.irateOpen.hi + c.o[1]);
      openNeed = ['apology'];
    }
    if (level === 2 && c.cat !== 'happy') { beats.splice(1, 0, MC.TWIST.hurry); ps.push('sms'); beats.push(MC.TWIST.unknown); }
    if (level === 3 && c.cat !== 'happy') { beats.push(MC.TWIST.unknown); beats.push(MC.TWIST.manager); }
    if (c.praise) beats.forEach(function (b) { if (b.key === 'b1') b.key = 'praise'; });
    const nm = pick(MC.NAMES, rnd);
    return {
      id: c.id + '-L' + level, caseId: c.id, dir: dir, level: level, cat: c.cat,
      title: B(c.t[0], c.t[1]), open: open, openNeed: openNeed, beats: beats,
      ps: variant === 'normal' ? ps : [], variant: variant, visit: !!c.visit, bad: c.bad || null,
      needApology: c.cat === 'irate' || level === 3 || !!c.apology,
      hasPraise: !!c.praise,
      dmg: c.id === 'I4' ? 'Drop' : c.id === 'I11' ? 'Water' : 'No',
      cust: nm,
      twist: variant === 'busy' ? MC.BRIEF.busy : variant === 'another' ? MC.BRIEF.another : null
    };
  };
})(window.MC = window.MC || {});
