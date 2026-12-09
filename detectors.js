/* Keyword / phrase detectors for English, Hindi (Devanagari) and Hinglish.
 * Used by the dialogue engine (to decide how the customer reacts) and by the
 * scoring module (to grade each parameter of the evaluation sheet).
 * NOTE: Devanagari patterns are written WITHOUT nukta and with anusvara (ं)
 * because text is normalised the same way before matching. */
(function (MC) {
  'use strict';

  function norm(t) {
    return String(t || '')
      .normalize('NFC')
      .replace(/़/g, '')        // drop nukta  (ज़ -> ज)
      .replace(/ँ/g, 'ं')  // chandrabindu -> anusvara
      .replace(/।/g, '.')       // danda -> full stop
      .toLowerCase();
  }
  const R = (en, hi, flags) =>
    new RegExp('(?:' + en + ')' + (hi ? '|(?:' + norm(hi) + ')' : ''), flags || 'iu');

  const D = {
    greet: R("\\b(hello|hi|hey|good (morning|afternoon|evening)|namaste|namaskar)\\b",
      "नमस्ते|नमस्कार|हेलो|हैलो|हेल्लो|हलो|गुड मॉर्निंग|गुड मोर्निंग|गुड आफ्टरनून|गुड ईवनिंग"),
    greetEng: R("\\b(hello|hi|good (morning|afternoon|evening))\\b",
      "हेलो|हैलो|हेल्लो|हलो|गुड मॉर्निंग|गुड मोर्निंग|गुड आफ्टरनून|गुड ईवनिंग"),
    center: R("service cent(er|re)", "सर्विस सेंटर|सर्विस सेन्टर|सेवा केंद्र"),
    selfIntro: R("\\b(i am|i'm|this is|my name is) [a-z]+", "मैं .{2,25} (बोल रहा|बोल रही|से हूं|सर्विस सेंटर)|मेरा नाम"),
    helpq: R("how (may|can) i (help|assist)|how can i be of (help|assistance)|what can i do for you|may i help you",
      "मैं आपकी (क्या |कैसे )?(मदद|सहायता)|कैसे मदद|क्या मदद|कैसे सहायता|आपकी क्या सहायता|क्या सहायता"),
    privRec: R("record", "रिकॉर्ड|रिकार्ड"),
    privQT: R("quality|training", "क्वालिटी|गुणवत्ता|ट्रेनिंग|प्रशिक्षण"),
    paraphrase: R("\\b(so you|so,? (you|your)|just to (confirm|clarify)|let me (confirm|repeat|summari[sz]e)|if i (have )?understood|if i understand|you (want|need|would like|are (facing|having|looking|saying|calling|asking)|have (a|an|some))|you mean|i understand (that )?(you|your)|understand your (concern|issue|problem|query)|your (concern|issue|problem|query) is)\\b",
      "आप (कह रहे|चाहते|चाह रहे|बता रहे|पूछ रहे)|यानी|मतलब आप|तो आपको|आपकी (समस्या|परेशानी|क्वेरी) (यह|ये) है|सही समझ|मैं समझ (गया|गई|सकता|सकती|रहा|रही)|दोहरा|आपके (मोबाइल|फोन|हैंडसेट) (में|की|का)"),
    other: R("any(thing)? (other|else|more)|other (help|query|queries|question|questions|concern|assistance)|more (help|questions|queries)|something else|is there anything",
      "और कोई (मदद|सहायता|सवाल|प्रश्न|समस्या|जानकारी|क्वेरी)|कोई और (मदद|सहायता|सवाल|प्रश्न|समस्या|जानकारी)|किसी और (मदद|सहायता|सवाल|प्रश्न|जानकारी)|और कुछ (मदद|जानना|पूछना)|कुछ और"),
    closeThanks: R("thank(s| you)", "धन्यवाद|शुक्रिया|थैंक|आभार"),
    closeDay: R("(have a|wish you a) (nice|good|great|lovely|wonderful)( day)?|good day|have a nice",
      "शुभ दिन|आपका दिन (शुभ|अच्छा)|हैव ए (नाइस|गुड)|दिन शुभ|दिन मंगलमय"),
    closeTime: R("time", "समय"),
    closeEng: R("thank(s| you)|have a (nice|good|great) day", "थैंक|हैव ए (नाइस|गुड)"),
    id: R("may i (speak|talk) (to|with)|am i (speaking|talking) (to|with)|is this (mr|ms|mrs|miss)|speaking (to|with) (mr|ms|mrs)|can i (speak|talk) (to|with)",
      "बात .{0,45}से हो रही|बात कर सकता|बात कर सकती|से बात कर रहा|से बात कर रही|क्या आप (श्री|श्रीमती|मिस्टर|मिस|सुश्री)"),
    convenient: R("(right|good|convenient|suitable) time|can we talk|are you (free|available)|do you have (a )?(minute|moment|few minutes|some time)|got a (minute|moment)|talk (now|right now)",
      "सही समय|अभी बात|समय है|फ्री हैं|थोड़ा समय|कुछ मिनट|सुविधाजनक|बात कर सकते हैं|उपयुक्त समय|अच्छा समय"),
    purpose: R("i (am )?(called|calling)|call(ing)? (you )?(to|regarding|about|for|in connection)|reason for (my |the )?call|purpose of (my |the )?call|this time (i )?called|called you (to|regarding)",
      "कॉल (किया|कर रहा|कर रही)|फोन (किया|कर रहा|कर रही)|कॉल करने का|के संबंध में|बताने के लिए|पूछने के लिए|जानने के लिए"),
    asktime: R("(what|which) (time|day)|(another|different|better|suitable|convenient) (time|day|slot)|when (can|should|would|may) i (call|reach)|when (is|would be) (a )?(good|convenient|suitable)|call (you )?(back )?(later|again|after)|when (will|would) you be free|at what time",
      "कब (कॉल|फोन|बात)|किस समय|कौन सा समय|दूसरे समय|सुविधाजनक समय|बाद में (कॉल|फोन)|कब (फ्री|खाली)|कितने बजे|समय बता"),
    polite: R("\\b(please|thank you|thanks|sure|for sure|certainly|our pleasure|my pleasure|kindly)\\b",
      "कृपया|धन्यवाद|शुक्रिया|थैंक|प्लीज|जरूर|आभार|बिल्कुल"),
    mayiknow: R("may i (know|have|ask|confirm)|could you (please )?(tell|share|confirm|let me know)|would you (please|mind|kindly)|kindly (tell|share|confirm)",
      "क्या मैं (जान|पूछ)|कृपया (बताइए|बताएं|साझा)|बता सकते हैं|बता सकती हैं|बताएंगे|बताइएगा|क्या आप बता"),
    ack: R("\\b(all right|alright|okay|ok|i see|i understand|sure|certainly|of course|got it|understood|that'?s okay|absolutely|right)\\b",
      "जी|ठीक है|समझ (गया|गई|सकता|सकती|रहा|रही)|बिल्कुल|अच्छा|ओके|जरूर"),
    tu: R("\\b(tu|tum|tera|tere|tumhara|tumhare|tumne|tujhe|tumhe|abey|oye)\\b",
      "(^|\\s)(तू|तुम|तेरा|तेरी|तेरे|तुम्हारा|तुम्हारी|तुम्हारे|तुझे|तुम्हें|तुमने|तूने|अबे|ओए)(\\s|$)"),
    pause: R("\\b(umm+|uhh*|ahh*|hmm+|errr*)\\b", "(^|\\s)(हम्म+|उम्म+|अम्म+|आह|ऊं|उं)(\\s|$)"),
    order: R("(^|[.?!]\\s*)what\\s*\\?*\\s*$|what is your (model|name|number)|what model|give me (your|the) (number|model|name)",
      "मॉडल (बताओ|बोलो)|नंबर (बताओ|बोलो)|नाम (बताओ|बोलो)|(^|\\s)(बोलो|बताओ|सुनो)(\\s|$)"),
    command: R("\\b(must|only then|only if|only when|you have to|have no choice|compulsory|no option)\\b",
      "करना ही (होगा|पड़ेगा)|होना ही|तभी (होगा|मिलेगा)|सिर्फ (तभी|तब)|केवल (तभी|तब)|मजबूरी|कोई विकल्प नहीं|अनिवार्य"),
    apology: R("\\b(sorry|apolog\\w*|regret|inconvenience|pardon)\\b", "माफ|क्षमा|खेद|असुविधा|सॉरी|परेशानी के लिए|तकलीफ"),
    waitApology: R("(sorry|apolog\\w*|thank you|thanks)[^.?!]{0,40}(wait|waiting|patience|holding|hold)|thank you for (your )?(patience|holding|waiting)|sorry to (keep|have kept)",
      "इंतजार|प्रतीक्षा|धैर्य|होल्ड पर रखने|रुकने के लिए|रुकने का"),
    welcome: R("(you('re| are) welcome|my pleasure|our pleasure|happy to help|glad to help|welcome)",
      "आपका स्वागत|स्वागत है|कोई बात नहीं|मेरी खुशी|हमारी खुशी|वेलकम|खुशी हुई"),
    thanks: R("thank", "धन्यवाद|शुक्रिया|थैंक|आभार"),
    steps: R("restart|reboot|switch (it )?off|power off|force restart|settings|update|software|storage|clear (cache|data)|safe mode|charger|different (cable|charger|adapter|socket)|battery (saver|usage|health)|airplane mode|reset|reinsert|\\bsim\\b|cache|uninstall|try (to|a|another)|check (the|if|whether)|clean",
      "रीस्टार्ट|रिस्टार्ट|बंद (करके|कर के)|स्विच ऑफ|दोबारा चालू|फिर से चालू|सेटिंग|अपडेट|स्टोरेज|कैश|चार्जर|केबल|सेफ मोड|एयरप्लेन|रीसेट|सिम|कोशिश|जांच|साफ"),
    hours: R("\\b\\d{1,2}(:\\d{2})?\\s*(am|pm|a\\.?m|p\\.?m)\\b|working hours|opening hours|timings?|open (from|between)|\\bfrom \\d{1,2}\\b.*\\b(to|till|until)\\b",
      "बजे|खुलता|खुला|कार्य ?समय|टाइमिंग|घंटे"),
    address: R("address|located|location|near|opposite|road|street|market|chowk|floor|next to|behind|landmark|visit (us|our)",
      "पता|स्थित|के पास|के सामने|रोड|बाजार|चौक|मंजिल|लोकेशन|आ सकते|पर आइए"),
    invoice: R("invoice|\\bbill\\b|purchase proof|receipt|warranty card|proof of purchase", "बिल|इनवॉइस|इन्वॉइस|रसीद|वारंटी कार्ड|खरीद का प्रमाण"),
    accessories: R("accessor|charger|\\bbox\\b|cable|sim tray|earphone|\\bcover\\b|\\bcase\\b", "एक्सेसरी|एक्सेसरीज|चार्जर|बॉक्स|केबल|कवर|सिम"),
    backup: R("back ?up|save (your )?data|copy (your )?(data|photos|contacts)|data (loss|safe)", "बैकअप|बैक अप|डेटा|फोटो.{0,20}सुरक्षित|कॉपी"),
    sms: R("\\bsms\\b|text message|whatsapp|send (you )?(the )?(details|address|steps|link|message)|message (you|the details)|e-?mail",
      "एसएमएस|\\bsms\\b|मैसेज|व्हाट्सएप|व्हाट्सऐप|भेज (दूंगा|दूंगी|देता|देती|रहा|रही|सकता|सकती)|भेजता|भेजती|ईमेल"),
    avail: R("availab|in stock|\\bstock\\b|confirm (the )?availability|call (us )?(in advance|before)|before (you )?(visit|coming)|in advance|avoid (an )?unnecessary|wasted trip",
      "उपलब्ध|स्टॉक|पहले (से )?(कॉल|फोन)|एडवांस|अनावश्यक|बेकार चक्कर|फालतू चक्कर|कन्फर्म"),
    revert: R("note (down|this)|noted|record(ed)? your|\\blog\\b|raise (a )?(request|ticket|sr)|ticket|check (and|with)|get back|call (you )?back|revert|update you|inform you|will (check|confirm|inform|let you know)|escalat|senior|supervisor|team lead|manager",
      "नोट|दर्ज|चेक करके|जांच करके|वापस (कॉल|फोन)|दोबारा कॉल|बताऊंगा|बताऊंगी|सूचित|टिकट|रिक्वेस्ट|सीनियर|सुपरवाइजर|मैनेजर|टीम"),
    eta: R("(within|by) (\\d|today|tomorrow|evening|morning|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|end of (the )?day)|\\b\\d+\\s*(-\\s*\\d+\\s*)?(days?|hours?|working days?|weeks?)\\b|tomorrow|shortly|expected|by evening|same day",
      "\\d+\\s*(-\\s*\\d+\\s*)?(दिन|घंटे|घंटों|हफ्ते|सप्ताह|कार्य ?दिवस|वर्किंग डेज)|कल तक|आज (शाम|ही)|शाम तक|(^|\\s)कल( |$)|परसों|अगले हफ्ते|जल्द|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार|दिनों"),
    status: R("status|in progress|under (repair|process)|\\bready\\b|completed|repaired|waiting for (the )?part|part (is )?(awaited|ordered|arrived|available)|testing|quality check|dispatched|collect|pick ?up",
      "स्टेटस|स्थिति|प्रक्रिया में|तैयार|रिपेयर|ठीक हो|पार्ट|पुर्ज|आ गया|मंगाया|कलेक्ट|ले सकते|आकर ले|आ चुका|पहुंच"),
    charges: R("warranty|chargeable|free of (cost|charge)|no (extra )?(charge|cost)|\\bcost\\b|estimate|price|₹|\\brs\\.?\\s?\\d|rupees|\\binr\\b|approx|amount|payable|\\bfee\\b",
      "वारंटी|चार्ज|मुफ्त|निःशुल्क|कीमत|लागत|रुपये|रुपए|₹|एस्टिमेट|राशि|भुगतान|शुल्क|खर्च"),
    jobsheet: R("job ?sheet|handover|hand over|job card|token|slip|receipt", "जॉब ?शीट|हैंडओवर|टोकन|जॉब कार्ड|स्लिप|रसीद|पावती"),
    transfer: R("transfer|connect (you|the call)|connecting you|forward(ing)? (your|the) call|put you through|pass (you|the call)",
      "ट्रांसफर|कनेक्ट कर|कॉल (को )?(आगे )?फॉरवर्ड|आगे (भेज|बढ़ा)|मिला (दूं|दूंगा|दूंगी)"),
    transferPerm: R("may i|can i|shall i|would you like me to|with your (permission|consent|approval)|is it (ok|okay|alright|fine)|do you (want|wish) me to|if you (agree|permit|don'?t mind|are ok)",
      "क्या मैं|अनुमति|आपकी (इजाजत|सहमति)|यदि आप (चाहें|कहें|चाहते)|अगर आप (चाहें|कहें|चाहते)|क्या आप चाहते|ऐतराज"),
    transferWait: R("(please|kindly) (wait|hold|stay)|one moment|a moment|just a (moment|second)", "कृपया (प्रतीक्षा|रुकिए|रुकें|लाइन पर बने|होल्ड)|एक मिनट|एक क्षण|एक पल|लाइन पर बने"),
    transferName: R("(mr|ms|mrs|miss)\\.? \\w+|(supervisor|manager|team lead|senior|executive|specialist|colleague)[^.?!]{0,25}(named|called|name)|my colleague \\w+",
      "श्री [^ ]+|श्रीमती [^ ]+|सर [^ ]+|मैडम [^ ]+|नाम"),
    qModel: R("(which|what) (model|phone|mobile|handset)|model (number|name)|name of (the )?(model|phone)",
      "कौन सा (मॉडल|फोन|मोबाइल|हैंडसेट)|मॉडल (नंबर|नाम)|मॉडल बता"),
    qSince: R("since when|how long (has|have|is|ago)|how many days|when did (it|this) (start|begin|happen)|how old",
      "कब से|कितने (दिन|समय)|कब शुरू|कितना पुराना"),
    qTried: R("(did|have) you (try|tried)|what (have|did) you (try|tried|do)|any (steps|troubleshooting)",
      "क्या आपने .{0,25}(कोशिश|देखा|किया)|कुछ (करके|आजमाया|कोशिश)"),
    qInvoice: R("(do you|have you) (have|got|kept)[^.?!]{0,25}(invoice|bill|receipt)|(invoice|bill|receipt)[^.?!]{0,25}(with you|available|handy)",
      "(बिल|इनवॉइस|रसीद).{0,25}(है|साथ|उपलब्ध)"),
    qDamage: R("(did|has|was|is there|any)[^.?!]{0,30}(drop|fall|fell|water|liquid|damage|crack|break|broken)",
      "(क्या|कहीं).{0,40}(गिरा|पानी|लिक्विड|टूटा|क्रैक)"),
    qWarranty: R("is it (under|in) warranty|when did you (buy|purchase)|purchase date|date of purchase",
      "कब खरीदा|खरीद की तारीख|वारंटी में है"),
    qName: R("(may i know |what is |tell me )?your (good )?name|name please", "आपका (शुभ )?नाम|नाम (बताइए|बताएं)"),
    qNumber: R("(contact|mobile|phone|alternate|registered) number|number please|best number", "(कॉन्टैक्ट|मोबाइल|फोन|वैकल्पिक|रजिस्टर्ड) नंबर|नंबर (बताइए|बताएं)"),
    qCharger: R("(which|what) (charger|cable|adapter)|original (charger|cable)", "कौन सा (चार्जर|केबल)|ओरिजिनल चार्जर"),
    qSoft: R("(is that|is this|am i) (right|correct)|correct\\?|right\\?|isn'?t it", "सही है|सही समझा|ठीक है न|सही न|क्या यह सही|है ना"),
    negLang: R("that'?s our policy|company'?s (policy|provision)|policy (is|says)|i (don'?t|do not) (have|know)( any)? idea|no idea|not my (job|department)|can'?t do (anything|that)|nothing (can|i can)|cheap (phone|handset|mobile)|it'?s not possible",
      "यह (हमारी|कंपनी की) पॉलिसी|पॉलिसी है|मुझे (कोई )?आइडिया नहीं|पता नहीं|मेरा काम नहीं|नहीं हो सकता|कुछ नहीं हो सकता|हम कुछ नहीं कर सकते|सस्ता (फोन|हैंडसेट|मोबाइल)|मुमकिन नहीं"),
    negBeh: R("i don'?t care|whatever|not (my )?problem|figure it out|call later|can'?t talk now|just wait",
      "मुझे (क्या|फर्क)|मेरा क्या|जो करना है|अभी टाइम नहीं|मुझे फुर्सत नहीं"),
    ego: R("(then )?you complain|go (ahead )?and complain|no use (even if|of) (complain|complaining)|talk to my boss|go and talk|ask my boss|do whatever you|complain if you",
      "शिकायत (करो|कर दो|कर लो|करना है तो)|शिकायत करने से (कुछ )?(नहीं|फायदा)|बॉस से (बात|बोल)|मेरे बॉस|जाओ|जो करना है करो|कोई फायदा नहीं"),
    crit: R("you (made|did) (a )?mistake|your (mistake|fault)|forget it|if you can'?t understand|we (already )?called you|you did not (receive|pick)|you (didn'?t|did not) (read|listen|follow)",
      "आपकी (गलती|खता)|आपने गलती|छोड़ो|समझ नहीं आता|हमने (तो )?फोन किया था|आपने (फोन )?नहीं उठाया|कितनी बार"),
    rhet: R("did i not|have i not|haven'?t i|i (just|already) (said|told|explained)|as i (said|told|mentioned)|how many times (do|should)|isn'?t it obvious|do i look",
      "मैंने (अभी )?(बताया|कहा)|कहा ना|बताया ना|क्या मैंने नहीं|अभी तो (बताया|कहा)")
  };

  // sentences to ignore when counting "probing" questions
  const STD_Q = ['helpq', 'other', 'convenient', 'id', 'transferPerm'];
  const PROBE = R("\\?|\\b(which|when|since when|how (long|often|many|much)|did you|do you|have you|are you|is it|were you|what (happened|is|are|was)|could you (please )?(tell|share)|can you (tell|share)|where)\\b",
    "क्या|कब|कौन|किस|कैसे|कितन|कहां|क्यों");

  function probeCount(raw) {
    let t = norm(raw);
    STD_Q.forEach(function (k) { t = t.replace(new RegExp(D[k].source, 'giu'), ' '); });
    t = t.replace(new RegExp(D.mayiknow.source, 'giu'), ' may_i_know ');
    // each interrogative sentence/fragment counts once
    return t.split(/[.?!]/).filter(function (s) { return PROBE.test(s) || /may_i_know/.test(s); }).length;
  }

  function analyze(raw) {
    const t = norm(raw);
    const a = {};
    Object.keys(D).forEach(function (k) { a[k] = D[k].test(t); });
    a.visit = a.hours || a.address || a.invoice || a.accessories || a.backup;
    a.probes = probeCount(raw);
    a.probe = a.probes > 0;
    a.words = t.split(/\s+/).filter(Boolean).length;
    return a;
  }

  MC.norm = norm;
  MC.D = D;
  MC.analyze = analyze;
})(window.MC = window.MC || {});
