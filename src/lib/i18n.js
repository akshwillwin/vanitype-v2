export const LANGS = [
  { id: 'hi', label: 'हिंदी', name: 'Hindi', sr: 'hi-IN' },
  { id: 'kn', label: 'ಕನ್ನಡ', name: 'Kannada', sr: 'kn-IN' },
  { id: 'ta', label: 'தமிழ்', name: 'Tamil', sr: 'ta-IN' },
  { id: 'bn', label: 'বাংলা', name: 'Bengali', sr: 'bn-IN' },
  { id: 'en', label: 'English', name: 'English only', sr: 'en-IN' },
];
// Reading languages beyond the hint languages: own-language passages read
// live and answered aloud.
export const READ_LANGS = [
  { id: 'mr', label: 'मराठी', name: 'Marathi', sr: 'mr-IN' },
  { id: 'te', label: 'తెలుగు', name: 'Telugu', sr: 'te-IN' },
  { id: 'gu', label: 'ગુજરાતી', name: 'Gujarati', sr: 'gu-IN' },
];
const ALL_LANGS = [...LANGS, ...READ_LANGS];
export const SR_LANG = Object.fromEntries(ALL_LANGS.map((l) => [l.id, l.sr]));
export const langName = (id) => ALL_LANGS.find((l) => l.id === id)?.name || id;

// Learner-facing labels shown in the student's own language.
export const T = {
  en: { rSkip: 'You skipped this word', rMis: 'Let’s practise this one', rStall: 'Take your time', rStruggle: 'Tricky word: here’s help', meaning: 'Meaning', sounds: 'Sounds like', replay: 'Replay', slow: 'Slow', skip: 'Skip word', say: 'Now you say it', again: 'Almost! Listen once more, then say it again.', great: 'Great!', quiz: 'Voice comprehension check', speak: 'Say your answer', orTap: 'or tap an option', heard: 'Heard', correct: 'Correct!', wrong: 'Not quite.', listening: 'Listening…', retell: 'Tell me in one sentence what this passage was about.' },
  hi: { rSkip: 'यह शब्द छूट गया', rMis: 'चलिए, इसका अभ्यास करें', rStall: 'आराम से, कोई जल्दी नहीं', rStruggle: 'मुश्किल शब्द: यह रही मदद', meaning: 'अर्थ', sounds: 'ऐसे बोलें', replay: 'फिर सुनें', slow: 'धीरे', skip: 'छोड़ें', say: 'अब आप बोलिए', again: 'लगभग सही! एक बार और सुनिए, फिर बोलिए।', great: 'बहुत बढ़िया!', quiz: 'बोलकर समझ की जाँच', speak: 'अपना उत्तर बोलिए', orTap: 'या किसी विकल्प पर टैप करें', heard: 'सुना गया', correct: 'सही उत्तर!', wrong: 'यह सही नहीं है।', listening: 'सुन रहे हैं…', retell: 'एक वाक्य में बताइए कि यह गद्यांश किस बारे में था।' },
  kn: { rSkip: 'ಈ ಪದ ಬಿಟ್ಟುಹೋಯಿತು', rMis: 'ಇದನ್ನು ಅಭ್ಯಾಸ ಮಾಡೋಣ', rStall: 'ನಿಧಾನವಾಗಿ, ಆತುರವಿಲ್ಲ', rStruggle: 'ಕಠಿಣ ಪದ: ಇಲ್ಲಿದೆ ಸಹಾಯ', meaning: 'ಅರ್ಥ', sounds: 'ಹೀಗೆ ಉಚ್ಚರಿಸಿ', replay: 'ಮತ್ತೆ ಕೇಳಿ', slow: 'ನಿಧಾನ', skip: 'ಬಿಟ್ಟುಬಿಡಿ', say: 'ಈಗ ನೀವು ಹೇಳಿ', again: 'ಬಹುತೇಕ ಸರಿ! ಇನ್ನೊಮ್ಮೆ ಕೇಳಿ, ಮತ್ತೆ ಹೇಳಿ.', great: 'ಅದ್ಭುತ!', quiz: 'ಮಾತಿನ ಮೂಲಕ ಗ್ರಹಿಕೆ ಪರೀಕ್ಷೆ', speak: 'ನಿಮ್ಮ ಉತ್ತರ ಹೇಳಿ', orTap: 'ಅಥವಾ ಒಂದು ಆಯ್ಕೆಯನ್ನು ಒತ್ತಿ', heard: 'ಕೇಳಿದ್ದು', correct: 'ಸರಿಯಾದ ಉತ್ತರ!', wrong: 'ಇದು ಸರಿಯಲ್ಲ.', listening: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ…', retell: 'ಈ ಪಠ್ಯ ಯಾವುದರ ಬಗ್ಗೆ ಎಂದು ಒಂದು ವಾಕ್ಯದಲ್ಲಿ ಹೇಳಿ.' },
  ta: { rSkip: 'இந்தச் சொல் விடுபட்டது', rMis: 'இதைப் பயிற்சி செய்வோம்', rStall: 'நிதானமாக, அவசரமில்லை', rStruggle: 'கடினமான சொல்: இதோ உதவி', meaning: 'பொருள்', sounds: 'இப்படிச் சொல்லுங்கள்', replay: 'மீண்டும் கேள்', slow: 'மெதுவாக', skip: 'தவிர்', say: 'இப்போது நீங்கள் சொல்லுங்கள்', again: 'கிட்டத்தட்ட சரி! மீண்டும் கேட்டு, மறுபடி சொல்லுங்கள்.', great: 'அருமை!', quiz: 'பேசிப் புரிதல் சோதனை', speak: 'உங்கள் பதிலைச் சொல்லுங்கள்', orTap: 'அல்லது ஒரு விடையைத் தொடுங்கள்', heard: 'கேட்டது', correct: 'சரியான பதில்!', wrong: 'இது சரியில்லை.', listening: 'கேட்கிறது…', retell: 'இந்தப் பத்தி எதைப் பற்றியது என்று ஒரு வாக்கியத்தில் சொல்லுங்கள்.' },
  bn: { rSkip: 'এই শব্দটি বাদ পড়ে গেছে', rMis: 'চলুন, এটা অনুশীলন করি', rStall: 'ধীরে সুস্থে, তাড়া নেই', rStruggle: 'কঠিন শব্দ: এই নিন সাহায্য', meaning: 'অর্থ', sounds: 'এভাবে বলুন', replay: 'আবার শুনুন', slow: 'ধীরে', skip: 'বাদ দিন', say: 'এবার আপনি বলুন', again: 'প্রায় ঠিক! আরেকবার শুনে আবার বলুন।', great: 'দারুণ!', quiz: 'বলে বোঝার পরীক্ষা', speak: 'আপনার উত্তর বলুন', orTap: 'অথবা একটি বিকল্পে ট্যাপ করুন', heard: 'শোনা গেছে', correct: 'সঠিক উত্তর!', wrong: 'এটা ঠিক নয়।', listening: 'শুনছে…', retell: 'এক বাক্যে বলুন অনুচ্ছেদটি কী নিয়ে ছিল।' },
};
Object.assign(T.en, { fill: 'Fill the gap:' });
Object.assign(T.hi, { fill: 'खाली जगह भरिए:' });
Object.assign(T.kn, { fill: 'ಖಾಲಿ ಜಾಗ ತುಂಬಿರಿ:' });
Object.assign(T.ta, { fill: 'கோடிட்ட இடத்தை நிரப்புக:' });
Object.assign(T.bn, { fill: 'শূন্যস্থান পূরণ করো:' });
T.mr = { quiz: 'बोलून समज तपासणी', speak: 'तुमचे उत्तर बोला', orTap: 'किंवा एखाद्या पर्यायावर टॅप करा', correct: 'बरोबर उत्तर!', wrong: 'हे बरोबर नाही.', listening: 'ऐकत आहे…', fill: 'रिकामी जागा भरा:' };
T.te = { quiz: 'మాట్లాడి అర్థం తనిఖీ', speak: 'మీ సమాధానం చెప్పండి', orTap: 'లేదా ఒక ఎంపికను నొక్కండి', correct: 'సరైన సమాధానం!', wrong: 'ఇది సరైనది కాదు.', listening: 'వింటోంది…', fill: 'ఖాళీని పూరించండి:' };
T.gu = { quiz: 'બોલીને સમજની તપાસ', speak: 'તમારો જવાબ બોલો', orTap: 'અથવા કોઈ વિકલ્પ પર ટૅપ કરો', correct: 'સાચો જવાબ!', wrong: 'આ સાચું નથી.', listening: 'સાંભળી રહ્યું છે…', fill: 'ખાલી જગ્યા પૂરો:' };
export const t = (lang, key) => T[lang]?.[key] || T.en[key];
