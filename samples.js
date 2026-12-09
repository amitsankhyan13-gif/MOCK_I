/* Two model calls. 'a' = service-center staff (agent), 'c' = customer.
 * tags = evaluation-sheet parameters that this line satisfies. */
(function (MC) {
  'use strict';
  MC.SAMPLES = {
    en: {
      lang: 'en', dir: 'in', caseId: 'I1',
      title: 'Sample call (English) - Inbound: mobile charging slowly',
      about: 'A model inbound call that scores full marks on every parameter of the evaluation sheet.',
      lines: [
        { w: 'a', t: 'Hello, mobile service center. How may I help you? Before we proceed, please be informed that this call is recorded for quality and training purposes.', tags: ['Greeting', 'Understand requirement', 'Privacy statement'] },
        { w: 'c', t: 'Hello, my mobile is charging very slowly since yesterday.' },
        { w: 'a', t: 'I understand, sir. So you are facing a slow charging issue with your mobile since yesterday. May I know which charger you are using? Is it the original one that came with the phone?', tags: ['Paraphrasing', 'Probing', 'May I know', 'Respect'] },
        { w: 'c', t: 'Yes, the same charger. What should I do?' },
        { w: 'a', t: 'Thank you for confirming. Please try a different power socket and check that the charging port is free from dust. Also, restart the phone once and update the software from settings. Does the phone get hot while charging?', tags: ['Troubleshooting steps', 'Probing', 'Pleasantries'] },
        { w: 'c', t: 'No, it does not get hot. Okay, and if it still does not work, can I come to your service center?' },
        { w: 'a', t: 'Certainly. Our service center is open from 10 AM to 6 PM, Monday to Saturday. It is located near the main market, opposite the bus stand. Please bring your invoice and the original charger and cable, and kindly take a backup of your data before visiting. I can also send these details to you on SMS.', tags: ['Working hours', 'Address', 'Invoice', 'Accessories', 'Backup', 'SMS offer'] },
        { w: 'c', t: 'Okay, that is clear.' },
        { w: 'a', t: 'All right. Do you have any other questions I can help you with today?', tags: ['Understand other requirement', 'Verbal nod'] },
        { w: 'c', t: "No, that's all. Thank you for your help." },
        { w: 'a', t: 'You are welcome, sir. Thanks for your call, have a nice day!', tags: ['You are welcome', 'Closing script (English)'] },
        { w: 'c', t: 'Okay, bye.' }
      ]
    },
    hi: {
      lang: 'hi', dir: 'out', caseId: 'O1',
      title: 'नमूना कॉल (हिन्दी) - आउटबाउंड: मोबाइल रिपेयर होकर तैयार',
      about: 'एक आदर्श आउटबाउंड कॉल जिसमें मूल्यांकन शीट के हर पैरामीटर का पालन किया गया है।',
      lines: [
        { w: 'c', t: 'हेलो?' },
        { w: 'a', t: 'Hello, मैं अमित मोबाइल सर्विस सेंटर से बोल रहा हूँ। क्या मेरी बात श्री राहुल वर्मा जी से हो रही है? क्या अभी बात करने के लिए सही समय है?', tags: ['Greeting (English)', 'Self-introduction', 'Customer identification', 'Right time to talk'] },
        { w: 'c', t: 'जी, मैं राहुल बोल रहा हूँ। हाँ, बताइए।' },
        { w: 'a', t: 'धन्यवाद राहुल जी। आगे बढ़ने से पहले कृपया ध्यान दें कि यह कॉल क्वालिटी और ट्रेनिंग के उद्देश्य से रिकॉर्ड की जा रही है। मैंने आपको यह बताने के लिए कॉल किया है कि आपका मोबाइल रिपेयर होकर तैयार है।', tags: ['Privacy statement', 'Calling purpose', 'Handling result'] },
        { w: 'c', t: 'अच्छा, यह तो अच्छी खबर है। इसमें मुझे कितना पेमेंट करना होगा?' },
        { w: 'a', t: 'जी, आपकी रिपेयर वारंटी के अंतर्गत है, इसलिए इसका कोई शुल्क नहीं लगेगा।', tags: ['Handling expense', 'Verbal nod'] },
        { w: 'c', t: 'ठीक है। लेने आते समय मुझे क्या लाना होगा?' },
        { w: 'a', t: 'कृपया अपने साथ जॉब शीट या हैंडओवर स्लिप लाइए। हमारा सर्विस सेंटर सुबह 10 बजे से शाम 6 बजे तक खुला रहता है। आप चाहें तो मैं यह जानकारी आपको एसएमएस पर भी भेज सकता हूँ। क्या मैं जान सकता हूँ कि आप कब तक आ सकेंगे?', tags: ['Job sheet', 'Working time', 'SMS offer', 'May I know', 'Pleasantries'] },
        { w: 'c', t: 'मैं कल शाम तक आ जाऊँगा। ठीक है, समझ गया।' },
        { w: 'a', t: 'जी, बिल्कुल। क्या आपको और कोई मदद चाहिए?', tags: ['Other requirement'] },
        { w: 'c', t: 'नहीं, बस इतना ही। धन्यवाद।' },
        { w: 'a', t: 'आपका स्वागत है। Thanks for giving your valuable time, have a nice day!', tags: ['You are welcome', 'Closing script (English)'] },
        { w: 'c', t: 'नमस्ते।' }
      ]
    }
  };
})(window.MC = window.MC || {});
