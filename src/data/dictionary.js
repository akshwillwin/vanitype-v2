// Tricky-word dictionary for the built-in passages.
// syll : the word split into written syllables (shown big on the hint card)
// say  : how it sounds, stressed part in CAPITALS
// tip  : one-line pronunciation tip
// m    : one-line meaning in each hint language
// s    : "sounds like", the English word spelt in the learner's own script
// alt  : other ways a speech recogniser may write the same correctly-spoken word

export const DICT = {
  terrace: {
    syll: 'ter·race', say: 'TER-is', tip: 'Two beats. The ending is a soft "is", not "race".',
    m: { en: 'the flat, open roof of a house', hi: 'छत — घर की खुली समतल छत', kn: 'ತಾರಸಿ — ಮನೆಯ ಮೇಲಿನ ತೆರೆದ ಚಾವಣಿ', ta: 'மொட்டை மாடி — வீட்டின் மேல் திறந்த தளம்', bn: 'ছাদ — বাড়ির খোলা সমতল ছাদ' },
    s: { hi: 'टेरस', kn: 'ಟೆರೆಸ್', ta: 'டெரஸ்', bn: 'টেরেস' },
  },
  breeze: {
    syll: 'breeze', say: 'BREEZ', tip: 'Long "ee", then end with a buzzing "z".',
    m: { en: 'a gentle, cool wind', hi: 'हल्की ठंडी हवा', kn: 'ತಂಗಾಳಿ — ಮೃದುವಾದ ತಂಪು ಗಾಳಿ', ta: 'தென்றல் — இதமான குளிர் காற்று', bn: 'মৃদু ঠান্ডা হাওয়া' },
    s: { hi: 'ब्रीज़', kn: 'ಬ್ರೀಜ್', ta: 'ப்ரீஸ்', bn: 'ব্রিজ' },
  },
  whispered: {
    syll: 'whis·pered', say: 'WIS-perd', tip: 'The "h" is silent and "-ed" sounds like "d": WIS-perd.',
    m: { en: 'spoke very softly', hi: 'फुसफुसाना — बहुत धीमे से बोलना', kn: 'ಪಿಸುಗುಟ್ಟುವುದು — ತುಂಬಾ ಮೆಲ್ಲಗೆ ಮಾತನಾಡುವುದು', ta: 'கிசுகிசுத்தல் — மிக மெதுவாகப் பேசுதல்', bn: 'ফিসফিস করে বলা — খুব আস্তে কথা বলা' },
    s: { hi: 'विस्पर्ड', kn: 'ವಿಸ್ಪರ್ಡ್', ta: 'விஸ்பர்ட்', bn: 'উইস্পার্ড' },
  },
  reservoirs: {
    syll: 'res·er·voirs', say: 'REZ-er-vwarz', tip: 'Stress REZ. The end sounds like "vwar", not "voir".',
    m: { en: 'large lakes, natural or man-made, that store water', hi: 'जलाशय — पानी जमा करने की बड़ी झील', kn: 'ಜಲಾಶಯಗಳು — ನೀರು ಸಂಗ್ರಹಿಸುವ ದೊಡ್ಡ ಕೆರೆಗಳು', ta: 'நீர்த்தேக்கங்கள் — நீரைச் சேமிக்கும் பெரிய ஏரிகள்', bn: 'জলাধার — জল জমিয়ে রাখার বড় হ্রদ' },
    s: { hi: 'रेज़रवार्स', kn: 'ರೆಜರ್ವಾರ್ಸ್', ta: 'ரெசர்வார்ஸ்', bn: 'রেজারভার্স' },
  },
  precious: {
    syll: 'pre·cious', say: 'PRESH-us', tip: '"ci" sounds like "sh": PRESH-us.',
    m: { en: 'very valuable; not to be wasted', hi: 'अनमोल — बहुत कीमती', kn: 'ಅಮೂಲ್ಯ — ಬಹಳ ಬೆಲೆಬಾಳುವ', ta: 'விலைமதிப்பற்ற — மிகவும் மதிப்பு வாய்ந்த', bn: 'মূল্যবান — খুব দামি' },
    s: { hi: 'प्रेशस', kn: 'ಪ್ರೆಶಸ್', ta: 'ப்ரெஷஸ்', bn: 'প্রেশাস' },
  },
  frightened: {
    syll: 'fright·ened', say: 'FRY-tund', tip: 'The "gh" is silent: FRY-tund.',
    m: { en: 'afraid; scared', hi: 'डरे हुए — भयभीत', kn: 'ಹೆದರಿದ — ಭಯಗೊಂಡ', ta: 'பயந்துபோன — அச்சமடைந்த', bn: 'ভীত — ভয় পাওয়া' },
    s: { hi: 'फ्राइटन्ड', kn: 'ಫ್ರೈಟನ್ಡ್', ta: 'ஃப்ரைட்டண்ட்', bn: 'ফ্রাইটেন্ড' },
  },
  furious: {
    syll: 'fu·ri·ous', say: 'FYOOR-ee-us', tip: 'Starts like "fury": FYOOR-ee-us.',
    m: { en: 'extremely angry', hi: 'आगबबूला — बहुत ग़ुस्से में', kn: 'ಕೆಂಡಾಮಂಡಲ — ತುಂಬಾ ಕೋಪಗೊಂಡ', ta: 'கடுங்கோபம் கொண்ட — மிகுந்த கோபத்துடன்', bn: 'প্রচণ্ড ক্রুদ্ধ — ভীষণ রেগে যাওয়া' },
    s: { hi: 'फ्यूरियस', kn: 'ಫ್ಯೂರಿಯಸ್', ta: 'ஃபியூரியஸ்', bn: 'ফিউরিয়াস' },
  },
  rival: {
    syll: 'ri·val', say: 'RYE-vul', tip: 'The "i" is long, like "eye": RYE-vul.',
    m: { en: 'someone competing against you', hi: 'प्रतिद्वंद्वी — मुकाबला करने वाला', kn: 'ಪ್ರತಿಸ್ಪರ್ಧಿ — ಎದುರಾಳಿ', ta: 'போட்டியாளர் — எதிராளி', bn: 'প্রতিদ্বন্দ্বী — প্রতিপক্ষ' },
    s: { hi: 'राइवल', kn: 'ರೈವಲ್', ta: 'ரைவல்', bn: 'রাইভাল' },
  },
  reflection: {
    syll: 're·flec·tion', say: 'ri-FLEK-shun', tip: 'Stress FLEK. "-tion" sounds like "shun".',
    m: { en: 'an image seen in water or a mirror', hi: 'प्रतिबिंब — पानी या दर्पण में दिखने वाली छवि', kn: 'ಪ್ರತಿಬಿಂಬ — ನೀರು ಅಥವಾ ಕನ್ನಡಿಯಲ್ಲಿ ಕಾಣುವ ಚಿತ್ರ', ta: 'பிரதிபலிப்பு — நீரில் அல்லது கண்ணாடியில் தெரியும் உருவம்', bn: 'প্রতিবিম্ব — জলে বা আয়নায় দেখা ছবি' },
    s: { hi: 'रिफ़्लेक्शन', kn: 'ರಿಫ್ಲೆಕ್ಷನ್', ta: 'ரிஃப்ளெக்ஷன்', bn: 'রিফ্লেকশন' },
  },
  dispersal: {
    syll: 'dis·per·sal', say: 'dis-PUR-sul', tip: 'Stress the middle: dis-PUR-sul.',
    m: { en: 'the spreading of seeds to new places', hi: 'बीज प्रकीर्णन — बीजों का दूर-दूर फैलना', kn: 'ಬೀಜ ಪ್ರಸರಣ — ಬೀಜಗಳು ದೂರ ಹರಡುವುದು', ta: 'விதை பரவல் — விதைகள் பல இடங்களுக்குப் பரவுதல்', bn: 'বীজের বিস্তার — বীজ নানা জায়গায় ছড়িয়ে পড়া' },
    s: { hi: 'डिस्पर्सल', kn: 'ಡಿಸ್ಪರ್ಸಲ್', ta: 'டிஸ்பர்சல்', bn: 'ডিসপার্সাল' },
  },
  archaeologists: {
    syll: 'ar·chae·ol·o·gists', say: 'ar-kee-OL-uh-jists', tip: '"ch" sounds like "k". Stress OL.',
    m: { en: 'scientists who study the past by digging up old objects', hi: 'पुरातत्वविद — खुदाई से पुराने समय का अध्ययन करने वाले', kn: 'ಪುರಾತತ್ವಶಾಸ್ತ್ರಜ್ಞರು — ಉತ್ಖನನದಿಂದ ಹಳೆಯ ಕಾಲವನ್ನು ಅಧ್ಯಯನ ಮಾಡುವವರು', ta: 'தொல்லியல் அறிஞர்கள் — அகழ்வாய்வு மூலம் பழங்காலத்தை ஆராய்பவர்கள்', bn: 'প্রত্নতাত্ত্বিক — খননের মাধ্যমে অতীত নিয়ে গবেষণা করেন যাঁরা' },
    s: { hi: 'आर्कियोलॉजिस्ट्स', kn: 'ಆರ್ಕಿಯಾಲಜಿಸ್ಟ್ಸ್', ta: 'ஆர்க்கியாலஜிஸ்ட்ஸ்', bn: 'আর্কিওলজিস্টস' },
    alt: ['archeologists'],
  },
  civilisation: {
    syll: 'civ·i·li·sa·tion', say: 'siv-uh-ly-ZAY-shun', tip: 'Stress ZAY. The spelling "civilization" is said the same way.',
    m: { en: 'an advanced society with cities, writing and rules', hi: 'सभ्यता — नगरों, लेखन और नियमों वाला उन्नत समाज', kn: 'ನಾಗರಿಕತೆ — ನಗರ, ಬರಹ, ನಿಯಮಗಳಿರುವ ಮುಂದುವರಿದ ಸಮಾಜ', ta: 'நாகரிகம் — நகரங்கள், எழுத்து, விதிகள் கொண்ட வளர்ந்த சமூகம்', bn: 'সভ্যতা — শহর, লিপি ও নিয়মসহ উন্নত সমাজ' },
    s: { hi: 'सिविलाइज़ेशन', kn: 'ಸಿವಿಲೈಸೇಶನ್', ta: 'சிவிலைசேஷன்', bn: 'সিভিলাইজেশন' },
    alt: ['civilization'],
  },
  ancient: {
    syll: 'an·cient', say: 'AYN-shunt', tip: 'Starts with "ayn", not "an". "ci" sounds like "sh".',
    m: { en: 'very old; from long ago', hi: 'प्राचीन — बहुत पुराना', kn: 'ಪ್ರಾಚೀನ — ಬಹಳ ಹಳೆಯ', ta: 'பண்டைய — மிகப் பழைய', bn: 'প্রাচীন — বহু পুরোনো' },
    s: { hi: 'एन्शन्ट', kn: 'ಏನ್ಶಂಟ್', ta: 'ஏன்ஷன்ட்', bn: 'এনশেন্ট' },
  },
  cobalt: {
    syll: 'co·balt', say: 'KOH-bawlt', tip: 'Starts like "coat": KOH-bawlt.',
    m: { en: 'a hard, silvery metal that magnets attract', hi: 'कोबाल्ट — चुंबक से आकर्षित होने वाली धातु', kn: 'ಕೋಬಾಲ್ಟ್ — ಅಯಸ್ಕಾಂತಕ್ಕೆ ಆಕರ್ಷಿತವಾಗುವ ಲೋಹ', ta: 'கோபால்ட் — காந்தத்தால் ஈர்க்கப்படும் உலோகம்', bn: 'কোবাল্ট — চুম্বকে আকৃষ্ট হওয়া ধাতু' },
    s: { hi: 'कोबॉल्ट', kn: 'ಕೋಬಾಲ್ಟ್', ta: 'கோபால்ட்', bn: 'কোবাল্ট' },
  },
  compass: {
    syll: 'com·pass', say: 'KUM-pus', tip: 'The first part rhymes with "come": KUM-pus.',
    m: { en: 'an instrument whose needle points north', hi: 'दिक्सूचक — उत्तर दिशा बताने वाला यंत्र', kn: 'ದಿಕ್ಸೂಚಿ — ಉತ್ತರ ದಿಕ್ಕು ತೋರಿಸುವ ಸಾಧನ', ta: 'திசைகாட்டி — வடக்கைக் காட்டும் கருவி', bn: 'কম্পাস — উত্তর দিক দেখানোর যন্ত্র' },
    s: { hi: 'कम्पस', kn: 'ಕಂಪಸ್', ta: 'கம்பஸ்', bn: 'কম্পাস' },
  },
  refrigerator: {
    syll: 're·frig·er·a·tor', say: 'ri-FRIJ-uh-ray-ter', tip: 'The "g" is soft like "j". Stress FRIJ.',
    m: { en: 'a fridge that keeps food cold', hi: 'फ्रिज — खाना ठंडा रखने वाली मशीन', kn: 'ಫ್ರಿಜ್ — ಆಹಾರವನ್ನು ತಣ್ಣಗಿಡುವ ಯಂತ್ರ', ta: 'குளிர்சாதனப் பெட்டி — உணவைக் குளிர்ச்சியாக வைக்கும் கருவி', bn: 'ফ্রিজ — খাবার ঠান্ডা রাখার যন্ত্র' },
    s: { hi: 'रिफ़्रिजरेटर', kn: 'ರೆಫ್ರಿಜರೇಟರ್', ta: 'ரெஃப்ரிஜிரேட்டர்', bn: 'রেফ্রিজারেটর' },
  },
  photosynthesis: {
    syll: 'pho·to·syn·the·sis', say: 'foh-tuh-SIN-thuh-sis', tip: '"ph" sounds like "f". Stress SIN, and keep the "th" soft, as in "think".',
    m: { en: 'how green plants make food from sunlight, water and carbon dioxide', hi: 'प्रकाश संश्लेषण — पौधों का धूप से भोजन बनाना', kn: 'ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ — ಸಸ್ಯಗಳು ಬೆಳಕಿನಿಂದ ಆಹಾರ ತಯಾರಿಸುವುದು', ta: 'ஒளிச்சேர்க்கை — தாவரங்கள் சூரிய ஒளியால் உணவு தயாரித்தல்', bn: 'সালোকসংশ্লেষ — আলো দিয়ে উদ্ভিদের খাদ্য তৈরি' },
    s: { hi: 'फ़ोटोसिन्थेसिस', kn: 'ಫೋಟೋಸಿಂಥೆಸಿಸ್', ta: 'ஃபோட்டோசின்தசிஸ்', bn: 'ফটোসিন্থেসিস' },
  },
  pigment: {
    syll: 'pig·ment', say: 'PIG-munt', tip: 'Stress PIG. The ending is a light "munt".',
    m: { en: 'a natural substance that gives colour', hi: 'वर्णक — रंग देने वाला पदार्थ', kn: 'ವರ್ಣದ್ರವ್ಯ — ಬಣ್ಣ ನೀಡುವ ವಸ್ತು', ta: 'நிறமி — நிறம் தரும் பொருள்', bn: 'রঞ্জক — রং দেয় এমন পদার্থ' },
    s: { hi: 'पिगमेंट', kn: 'ಪಿಗ್ಮೆಂಟ್', ta: 'பிக்மென்ட்', bn: 'পিগমেন্ট' },
  },
  chlorophyll: {
    syll: 'chlo·ro·phyll', say: 'KLOR-uh-fil', tip: '"ch" sounds like "k" and "ph" like "f": KLOR-uh-fil.',
    m: { en: 'the green pigment in leaves that traps sunlight', hi: 'पर्णहरित — पत्तियों का हरा वर्णक', kn: 'ಪತ್ರಹರಿತ್ತು — ಎಲೆಗಳಲ್ಲಿನ ಹಸಿರು ವರ್ಣದ್ರವ್ಯ', ta: 'பச்சையம் — இலைகளில் உள்ள பச்சை நிறமி', bn: 'ক্লোরোফিল — পাতার সবুজ রঞ্জক' },
    s: { hi: 'क्लोरोफ़िल', kn: 'ಕ್ಲೋರೋಫಿಲ್', ta: 'குளோரோஃபில்', bn: 'ক্লোরোফিল' },
    alt: ['chlorophyl', 'chlorofil'],
  },
  stomata: {
    syll: 'sto·ma·ta', say: 'STOH-muh-tuh', tip: 'Stress the first part: STOH-muh-tuh.',
    m: { en: 'tiny pores on leaves that let gases in and out', hi: 'रंध्र — पत्तियों के छोटे छिद्र', kn: 'ಪತ್ರರಂಧ್ರಗಳು — ಎಲೆಗಳ ಮೇಲಿನ ಸೂಕ್ಷ್ಮ ರಂಧ್ರಗಳು', ta: 'இலைத்துளைகள் — இலைகளில் உள்ள நுண்துளைகள்', bn: 'পত্ররন্ধ্র — পাতার ক্ষুদ্র ছিদ্র' },
    s: { hi: 'स्टोमेटा', kn: 'ಸ್ಟೊಮಾಟ', ta: 'ஸ்டோமாட்டா', bn: 'স্টোমাটা' },
  },
  glucose: {
    syll: 'glu·cose', say: 'GLOO-kohs', tip: 'A long "oo", then "kohs": GLOO-kohs.',
    m: { en: 'a simple sugar that gives energy', hi: 'ग्लूकोज़ — ऊर्जा देने वाली सरल शर्करा', kn: 'ಗ್ಲೂಕೋಸ್ — ಶಕ್ತಿ ನೀಡುವ ಸರಳ ಸಕ್ಕರೆ', ta: 'குளுக்கோஸ் — ஆற்றல் தரும் எளிய சர்க்கரை', bn: 'গ্লুকোজ — শক্তি দেয় এমন সরল শর্করা' },
    s: { hi: 'ग्लूकोज़', kn: 'ಗ್ಲೂಕೋಸ್', ta: 'குளுக்கோஸ்', bn: 'গ্লুকোজ' },
  },
  monsoon: {
    syll: 'mon·soon', say: 'mon-SOON', tip: 'Stress the second part: mon-SOON.',
    m: { en: 'seasonal winds that bring heavy rain', hi: 'मानसून — भारी बारिश लाने वाली मौसमी हवाएँ', kn: 'ಮುಂಗಾರು — ಭಾರೀ ಮಳೆ ತರುವ ಋತುಮಾನದ ಗಾಳಿ', ta: 'பருவமழை — கனமழை தரும் பருவக் காற்று', bn: 'মৌসুমি বায়ু — ভারী বৃষ্টি আনা ঋতুভিত্তিক বাতাস' },
    s: { hi: 'मॉनसून', kn: 'ಮಾನ್ಸೂನ್', ta: 'மான்சூன்', bn: 'মনসুন' },
  },
  moist: {
    syll: 'moist', say: 'MOYST', tip: 'One beat. It rhymes with "joist".',
    m: { en: 'slightly wet; full of water vapour', hi: 'नम — हल्का गीला', kn: 'ತೇವವಾದ — ಸ್ವಲ್ಪ ಒದ್ದೆಯಾದ', ta: 'ஈரமான — சற்று நனைந்த', bn: 'আর্দ্র — হালকা ভেজা' },
    s: { hi: 'मॉइस्ट', kn: 'ಮಾಯ್ಸ್ಟ್', ta: 'மாய்ஸ்ட்', bn: 'ময়েস্ট' },
  },
  drought: {
    syll: 'drought', say: 'DROWT', tip: 'It rhymes with "out". The "gh" is silent.',
    m: { en: 'a long period with too little rain', hi: 'सूखा — लंबे समय तक बारिश न होना', kn: 'ಬರ — ದೀರ್ಘ ಕಾಲ ಮಳೆ ಇಲ್ಲದಿರುವುದು', ta: 'வறட்சி — நீண்ட காலம் மழை இல்லாமை', bn: 'খরা — দীর্ঘ সময় বৃষ্টি না হওয়া' },
    s: { hi: 'ड्राउट', kn: 'ಡ್ರೌಟ್', ta: 'ட்ரௌட்', bn: 'ড্রাউট' },
  },
  microorganisms: {
    syll: 'mi·cro·or·gan·isms', say: 'MY-kroh-OR-guh-niz-umz', tip: 'Say it in two parts: MY-kroh + OR-guh-niz-umz.',
    m: { en: 'living things too small to see without a microscope', hi: 'सूक्ष्मजीव — बिना सूक्ष्मदर्शी के न दिखने वाले जीव', kn: 'ಸೂಕ್ಷ್ಮಜೀವಿಗಳು — ಸೂಕ್ಷ್ಮದರ್ಶಕವಿಲ್ಲದೆ ಕಾಣದ ಜೀವಿಗಳು', ta: 'நுண்ணுயிரிகள் — நுண்ணோக்கி இல்லாமல் காண முடியாத உயிரினங்கள்', bn: 'অণুজীব — অণুবীক্ষণ যন্ত্র ছাড়া দেখা যায় না এমন জীব' },
    s: { hi: 'माइक्रोऑर्गेनिज़्म्स', kn: 'ಮೈಕ್ರೋಆರ್ಗನಿಸಮ್ಸ್', ta: 'மைக்ரோஆர்கனிசம்ஸ்', bn: 'মাইক্রোঅর্গানিজমস' },
  },
  bacteria: {
    syll: 'bac·te·ri·a', say: 'bak-TEER-ee-uh', tip: 'Stress TEER: bak-TEER-ee-uh.',
    m: { en: 'single-celled microbes; some helpful, some harmful', hi: 'जीवाणु — एककोशिकीय सूक्ष्मजीव', kn: 'ಬ್ಯಾಕ್ಟೀರಿಯಾ — ಏಕಕೋಶೀಯ ಸೂಕ್ಷ್ಮಜೀವಿಗಳು', ta: 'பாக்டீரியா — ஒரு செல் நுண்ணுயிரிகள்', bn: 'ব্যাকটেরিয়া — এককোষী অণুজীব' },
    s: { hi: 'बैक्टीरिया', kn: 'ಬ್ಯಾಕ್ಟೀರಿಯಾ', ta: 'பாக்டீரியா', bn: 'ব্যাকটেরিয়া' },
  },
  fungi: {
    syll: 'fun·gi', say: 'FUN-guy', tip: 'Usually said FUN-guy. FUN-jai is also accepted.',
    m: { en: 'microbes such as yeast and moulds', hi: 'कवक — फफूंद और यीस्ट जैसे जीव', kn: 'ಶಿಲೀಂಧ್ರಗಳು — ಯೀಸ್ಟ್, ಬೂಷ್ಟಿನಂತಹ ಜೀವಿಗಳು', ta: 'பூஞ்சைகள் — ஈஸ்ட், பூசணம் போன்ற உயிரினங்கள்', bn: 'ছত্রাক — ইস্ট ও ছাতার মতো জীব' },
    s: { hi: 'फंगाई', kn: 'ಫಂಗೈ', ta: 'ஃபங்கை', bn: 'ফাঙ্গাই' },
    alt: ['funguy', 'fungai', 'funji', 'fungus'],
  },
  protozoa: {
    syll: 'pro·to·zo·a', say: 'proh-tuh-ZOH-uh', tip: 'Stress ZOH: proh-tuh-ZOH-uh.',
    m: { en: 'single-celled, animal-like microbes such as amoeba', hi: 'प्रोटोज़ोआ — अमीबा जैसे एककोशिकीय जीव', kn: 'ಪ್ರೋಟೋಜೋವಾ — ಅಮೀಬಾದಂತಹ ಏಕಕೋಶೀಯ ಜೀವಿಗಳು', ta: 'புரோட்டோசோவா — அமீபா போன்ற ஒரு செல் உயிரினங்கள்', bn: 'প্রোটোজোয়া — অ্যামিবার মতো এককোষী জীব' },
    s: { hi: 'प्रोटोज़ोआ', kn: 'ಪ್ರೋಟೋಜೋವಾ', ta: 'ப்ரோட்டோசோவா', bn: 'প্রোটোজোয়া' },
  },
  tuberculosis: {
    syll: 'tu·ber·cu·lo·sis', say: 'tyoo-BUR-kyuh-LOH-sis', tip: 'Two stresses: tyoo-BUR-kyuh-LOH-sis. Often shortened to TB.',
    m: { en: 'a serious lung disease caused by bacteria', hi: 'तपेदिक (टीबी) — बैक्टीरिया से होने वाला फेफड़ों का रोग', kn: 'ಕ್ಷಯರೋಗ — ಬ್ಯಾಕ್ಟೀರಿಯಾದಿಂದ ಬರುವ ಶ್ವಾಸಕೋಶದ ರೋಗ', ta: 'காசநோய் — பாக்டீரியாவால் வரும் நுரையீரல் நோய்', bn: 'যক্ষ্মা — ব্যাকটেরিয়া-ঘটিত ফুসফুসের রোগ' },
    s: { hi: 'ट्यूबरक्युलोसिस', kn: 'ಟ್ಯೂಬರ್ಕ್ಯುಲೋಸಿಸ್', ta: 'ட்யூபர்குலோசிஸ்', bn: 'টিউবারকিউলোসিস' },
  },
  vaccines: {
    syll: 'vac·cines', say: 'vak-SEENZ', tip: 'Stress SEENZ. The "cc" sounds like "ks".',
    m: { en: 'medicines that train the body to fight germs', hi: 'टीके — रोगों से लड़ना सिखाने वाली दवा', kn: 'ಲಸಿಕೆಗಳು — ರೋಗಾಣುಗಳ ವಿರುದ್ಧ ದೇಹವನ್ನು ಸಿದ್ಧಪಡಿಸುವ ಔಷಧ', ta: 'தடுப்பூசிகள் — கிருமிகளை எதிர்க்க உடலைப் பழக்கும் மருந்து', bn: 'টিকা — রোগজীবাণুর সঙ্গে লড়তে শরীরকে শেখায়' },
    s: { hi: 'वैक्सीन्स', kn: 'ವ್ಯಾಕ್ಸೀನ್ಸ್', ta: 'வாக்சீன்ஸ்', bn: 'ভ্যাকসিনস' },
  },
  constitution: {
    syll: 'con·sti·tu·tion', say: 'kon-stih-TYOO-shun', tip: 'Stress TYOO. "-tion" sounds like "shun".',
    m: { en: 'the highest set of rules for governing a country', hi: 'संविधान — देश चलाने के सर्वोच्च नियम', kn: 'ಸಂವಿಧಾನ — ದೇಶದ ಆಡಳಿತದ ಸರ್ವೋಚ್ಚ ನಿಯಮಗಳು', ta: 'அரசியலமைப்பு — நாட்டை ஆளும் உயர்ந்த விதிகள்', bn: 'সংবিধান — দেশ পরিচালনার সর্বোচ্চ নিয়ম' },
    s: { hi: 'कॉन्स्टिट्यूशन', kn: 'ಕಾನ್ಸ್ಟಿಟ್ಯೂಷನ್', ta: 'கான்ஸ்டிட்யூஷன்', bn: 'কনস্টিটিউশন' },
  },
  representatives: {
    syll: 'rep·re·sen·ta·tives', say: 'rep-rih-ZEN-tuh-tivz', tip: 'Stress ZEN: rep-rih-ZEN-tuh-tivz.',
    m: { en: 'people chosen to speak and act for others', hi: 'प्रतिनिधि — दूसरों की ओर से चुने गए लोग', kn: 'ಪ್ರತಿನಿಧಿಗಳು — ಇತರರ ಪರವಾಗಿ ಆಯ್ಕೆಯಾದವರು', ta: 'பிரதிநிதிகள் — மற்றவர்கள் சார்பாகத் தேர்ந்தெடுக்கப்பட்டவர்கள்', bn: 'প্রতিনিধি — অন্যদের হয়ে নির্বাচিত মানুষ' },
    s: { hi: 'रिप्रेज़ेंटेटिव्स', kn: 'ರೆಪ್ರಸೆಂಟೇಟಿವ್ಸ್', ta: 'ரெப்ரசென்டேட்டிவ்ஸ்', bn: 'রিপ্রেজেন্টেটিভস' },
  },
  fundamental: {
    syll: 'fun·da·men·tal', say: 'fun-duh-MEN-tul', tip: 'Stress MEN.',
    m: { en: 'basic and most important', hi: 'मौलिक — मूलभूत, सबसे ज़रूरी', kn: 'ಮೂಲಭೂತ — ಅತ್ಯಂತ ಮುಖ್ಯವಾದ', ta: 'அடிப்படை — மிக முக்கியமான', bn: 'মৌলিক — সবচেয়ে গুরুত্বপূর্ণ' },
    s: { hi: 'फंडामेंटल', kn: 'ಫಂಡಮೆಂಟಲ್', ta: 'ஃபண்டமென்டல்', bn: 'ফান্ডামেন্টাল' },
  },
  democracy: {
    syll: 'de·moc·ra·cy', say: 'dih-MOK-ruh-see', tip: 'Stress MOK, not DEM.',
    m: { en: 'rule by the people through elected leaders', hi: 'लोकतंत्र — जनता का शासन', kn: 'ಪ್ರಜಾಪ್ರಭುತ್ವ — ಜನರ ಆಳ್ವಿಕೆ', ta: 'மக்களாட்சி — மக்களால் நடத்தப்படும் ஆட்சி', bn: 'গণতন্ত্র — জনগণের শাসন' },
    s: { hi: 'डिमॉक्रसी', kn: 'ಡಿಮಾಕ್ರಸಿ', ta: 'டிமாக்ரசி', bn: 'ডিমক্র্যাসি' },
  },
  minorities: {
    syll: 'mi·nor·i·ties', say: 'my-NOR-ih-teez', tip: 'Stress NOR.',
    m: { en: 'smaller groups within a larger population', hi: 'अल्पसंख्यक — संख्या में कम समूह', kn: 'ಅಲ್ಪಸಂಖ್ಯಾತರು — ಸಂಖ್ಯೆಯಲ್ಲಿ ಕಡಿಮೆ ಇರುವ ಗುಂಪುಗಳು', ta: 'சிறுபான்மையினர் — எண்ணிக்கையில் குறைவான குழுக்கள்', bn: 'সংখ্যালঘু — সংখ্যায় কম গোষ্ঠী' },
    s: { hi: 'माइनॉरिटीज़', kn: 'ಮೈನಾರಿಟೀಸ್', ta: 'மைனாரிட்டீஸ்', bn: 'মাইনরিটিজ' },
  },
  amoeba: {
    syll: 'a·moe·ba', say: 'uh-MEE-buh', tip: '"oe" sounds like "ee": uh-MEE-buh.',
    m: { en: 'a tiny single-celled organism that keeps changing shape', hi: 'अमीबा — आकार बदलने वाला एककोशिकीय जीव', kn: 'ಅಮೀಬಾ — ಆಕಾರ ಬದಲಿಸುವ ಏಕಕೋಶ ಜೀವಿ', ta: 'அமீபா — வடிவம் மாறும் ஒரு செல் உயிரி', bn: 'অ্যামিবা — আকার বদলানো এককোষী জীব' },
    s: { hi: 'अमीबा', kn: 'ಅಮೀಬಾ', ta: 'அமீபா', bn: 'অ্যামিবা' },
    alt: ['ameba'],
  },
  membrane: {
    syll: 'mem·brane', say: 'MEM-brayn', tip: 'Stress MEM and end with "brayn".',
    m: { en: 'a thin covering that controls what enters a cell', hi: 'झिल्ली — कोशिका की पतली परत', kn: 'ಪೊರೆ — ಜೀವಕೋಶದ ತೆಳು ಹೊದಿಕೆ', ta: 'சவ்வு — செல்லின் மெல்லிய உறை', bn: 'ঝিল্লি — কোষের পাতলা আবরণ' },
    s: { hi: 'मेम्ब्रेन', kn: 'ಮೆಂಬ್ರೇನ್', ta: 'மெம்ப்ரேன்', bn: 'মেমব্রেন' },
  },
  cytoplasm: {
    syll: 'cy·to·plasm', say: 'SY-tuh-plaz-um', tip: '"cy" sounds like "sigh"; "plasm" ends with a tiny "um".',
    m: { en: 'the jelly-like fluid inside a cell', hi: 'कोशिका द्रव्य — कोशिका के भीतर का जेली जैसा द्रव', kn: 'ಕೋಶದ್ರವ್ಯ — ಜೀವಕೋಶದೊಳಗಿನ ಲೋಳೆಯಂತಹ ದ್ರವ', ta: 'சைட்டோபிளாசம் — செல்லின் உள்ளே உள்ள கூழ் போன்ற திரவம்', bn: 'সাইটোপ্লাজম — কোষের ভেতরের জেলির মতো তরল' },
    s: { hi: 'साइटोप्लाज़्म', kn: 'ಸೈಟೋಪ್ಲಾಸಂ', ta: 'சைட்டோபிளாசம்', bn: 'সাইটোপ্লাজম' },
  },
  nucleus: {
    syll: 'nu·cle·us', say: 'NYOO-klee-us', tip: 'Say NYOO-klee-us, not "nu-ka-lus".',
    m: { en: 'the control centre of a cell that holds genetic information', hi: 'केंद्रक — कोशिका का नियंत्रण केंद्र', kn: 'ಕೋಶಕೇಂದ್ರ — ಜೀವಕೋಶದ ನಿಯಂತ್ರಣ ಕೇಂದ್ರ', ta: 'உட்கரு — செல்லின் கட்டுப்பாட்டு மையம்', bn: 'নিউক্লিয়াস — কোষের নিয়ন্ত্রণ কেন্দ্র' },
    s: { hi: 'न्यूक्लियस', kn: 'ನ್ಯೂಕ್ಲಿಯಸ್', ta: 'நியூக்ளியஸ்', bn: 'নিউক্লিয়াস' },
  },
  mitochondria: {
    syll: 'mi·to·chon·dri·a', say: 'my-tuh-KON-dree-uh', tip: '"ch" sounds like "k". Stress KON.',
    m: { en: 'parts of a cell that release energy from food', hi: 'माइटोकॉन्ड्रिया — भोजन से ऊर्जा निकालने वाले कोशिकांग', kn: 'ಮೈಟೋಕಾಂಡ್ರಿಯಾ — ಆಹಾರದಿಂದ ಶಕ್ತಿ ಬಿಡುಗಡೆ ಮಾಡುವ ಕೋಶಾಂಗಗಳು', ta: 'மைட்டோகாண்ட்ரியா — உணவிலிருந்து ஆற்றலை வெளியிடும் செல் உறுப்புகள்', bn: 'মাইটোকন্ড্রিয়া — খাদ্য থেকে শক্তি মুক্ত করে যে কোষাঙ্গ' },
    s: { hi: 'माइटोकॉन्ड्रिया', kn: 'ಮೈಟೋಕಾಂಡ್ರಿಯಾ', ta: 'மைட்டோகாண்ட்ரியா', bn: 'মাইটোকন্ড্রিয়া' },
  },
  fertilisers: {
    syll: 'fer·ti·lis·ers', say: 'FUR-tuh-ly-zerz', tip: 'Stress FUR. "lis" sounds like "lie".',
    m: { en: 'substances added to soil to help crops grow', hi: 'उर्वरक — फ़सल बढ़ाने के लिए मिट्टी में डाले जाने वाले पदार्थ', kn: 'ರಸಗೊಬ್ಬರಗಳು — ಬೆಳೆ ಬೆಳೆಯಲು ಮಣ್ಣಿಗೆ ಹಾಕುವ ವಸ್ತುಗಳು', ta: 'உரங்கள் — பயிர் வளர மண்ணில் இடப்படும் பொருட்கள்', bn: 'সার — ফসল বাড়াতে মাটিতে দেওয়া পদার্থ' },
    s: { hi: 'फ़र्टिलाइज़र्स', kn: 'ಫರ್ಟಿಲೈಸರ್ಸ್', ta: 'ஃபர்ட்டிலைசர்ஸ்', bn: 'ফার্টিলাইজারস' },
    alt: ['fertilizers'],
  },
  enterprise: {
    syll: 'en·ter·prise', say: 'EN-ter-pryz', tip: 'Stress EN. The end rhymes with "prize".',
    m: { en: 'the skill and courage to start and run work', hi: 'उद्यम — काम शुरू करने और चलाने की क्षमता', kn: 'ಉದ್ಯಮಶೀಲತೆ — ಕೆಲಸ ಆರಂಭಿಸಿ ನಡೆಸುವ ಸಾಮರ್ಥ್ಯ', ta: 'தொழில்முனைவு — தொழிலைத் தொடங்கி நடத்தும் திறன்', bn: 'উদ্যোগ — কাজ শুরু ও পরিচালনার দক্ষতা' },
    s: { hi: 'एंटरप्राइज़', kn: 'ಎಂಟರ್ಪ್ರೈಸ್', ta: 'என்டர்பிரைஸ்', bn: 'এন্টারপ্রাইজ' },
  },
  irrigation: {
    syll: 'ir·ri·ga·tion', say: 'ir-ih-GAY-shun', tip: 'Stress GAY.',
    m: { en: 'supplying water to crops through canals or pipes', hi: 'सिंचाई — फ़सलों को पानी देना', kn: 'ನೀರಾವರಿ — ಬೆಳೆಗಳಿಗೆ ನೀರು ಒದಗಿಸುವುದು', ta: 'நீர்ப்பாசனம் — பயிர்களுக்கு நீர் பாய்ச்சுதல்', bn: 'সেচ — ফসলে জল দেওয়া' },
    s: { hi: 'इरिगेशन', kn: 'ಇರಿಗೇಶನ್', ta: 'இரிகேஷன்', bn: 'ইরিগেশন' },
  },
  refraction: {
    syll: 're·frac·tion', say: 'ri-FRAK-shun', tip: 'Stress FRAK. "-tion" sounds like "shun".',
    m: { en: 'the bending of light as it passes from one medium to another', hi: 'अपवर्तन — एक माध्यम से दूसरे में जाते समय प्रकाश का मुड़ना', kn: 'ವಕ್ರೀಭವನ — ಒಂದು ಮಾಧ್ಯಮದಿಂದ ಇನ್ನೊಂದಕ್ಕೆ ಹೋಗುವಾಗ ಬೆಳಕು ಬಾಗುವುದು', ta: 'ஒளிவிலகல் — ஒரு ஊடகத்திலிருந்து மற்றொன்றுக்குச் செல்லும்போது ஒளி வளைதல்', bn: 'প্রতিসরণ — এক মাধ্যম থেকে অন্য মাধ্যমে যাওয়ার সময় আলোর বেঁকে যাওয়া' },
    s: { hi: 'रिफ़्रैक्शन', kn: 'ರಿಫ್ರ್ಯಾಕ್ಷನ್', ta: 'ரிஃப்ராக்ஷன்', bn: 'রিফ্র্যাকশন' },
  },
  optically: {
    syll: 'op·ti·cal·ly', say: 'OP-tik-lee', tip: 'Stress OP. The "cally" is a quick "klee".',
    m: { en: 'in terms of how light travels through a material', hi: 'प्रकाशिक रूप से — प्रकाश के व्यवहार के संदर्भ में', kn: 'ದೃಗ್ವೈಜ್ಞಾನಿಕವಾಗಿ — ಬೆಳಕಿನ ಸಂಚಾರಕ್ಕೆ ಸಂಬಂಧಿಸಿದಂತೆ', ta: 'ஒளியியல் ரீதியாக — ஒளி பயணிக்கும் விதம் தொடர்பாக', bn: 'আলোকীয়ভাবে — আলো কীভাবে চলে সে সম্পর্কিত' },
    s: { hi: 'ऑप्टिकली', kn: 'ಆಪ್ಟಿಕಲಿ', ta: 'ஆப்டிகலி', bn: 'অপটিক্যালি' },
  },
  convex: {
    syll: 'con·vex', say: 'KON-veks', tip: 'Stress KON.',
    m: { en: 'curved outwards; thicker in the middle', hi: 'उत्तल — बीच से उभरा हुआ', kn: 'ಪೀನ — ಮಧ್ಯದಲ್ಲಿ ಉಬ್ಬಿರುವ', ta: 'குவி — நடுவில் தடிமனான, வெளிப்புறம் வளைந்த', bn: 'উত্তল — মাঝখানে ফোলা' },
    s: { hi: 'कॉन्वेक्स', kn: 'ಕಾನ್ವೆಕ್ಸ್', ta: 'கான்வெக்ஸ்', bn: 'কনভেক্স' },
  },
  spectacles: {
    syll: 'spec·ta·cles', say: 'SPEK-tuh-kulz', tip: 'Stress SPEK.',
    m: { en: 'eyeglasses', hi: 'चश्मा', kn: 'ಕನ್ನಡಕ', ta: 'மூக்குக் கண்ணாடி', bn: 'চশমা' },
    s: { hi: 'स्पेक्टेकल्स', kn: 'ಸ್ಪೆಕ್ಟಕಲ್ಸ್', ta: 'ஸ்பெக்டக்கிள்ஸ்', bn: 'স্পেকট্যাকলস' },
  },
  satyagraha: {
    syll: 'sat·ya·gra·ha', say: 'SUT-yuh-gruh-huh', tip: 'From Sanskrit: satya (truth) + agraha (insistence).',
    m: { en: 'insistence on truth; non-violent resistance', hi: 'सत्याग्रह — सत्य के लिए अहिंसक आग्रह', kn: 'ಸತ್ಯಾಗ್ರಹ — ಸತ್ಯಕ್ಕಾಗಿ ಅಹಿಂಸಾತ್ಮಕ ಹೋರಾಟ', ta: 'சத்தியாகிரகம் — உண்மைக்கான அகிம்சைப் போராட்டம்', bn: 'সত্যাগ্রহ — সত্যের জন্য অহিংস আন্দোলন' },
    s: { hi: 'सत्याग्रह', kn: 'ಸತ್ಯಾಗ್ರಹ', ta: 'சத்தியாகிரகா', bn: 'সত্যাগ্রহ' },
    alt: ['satyagrah', 'satyagrahas'],
  },
  insistence: {
    syll: 'in·sis·tence', say: 'in-SIS-tuns', tip: 'Stress SIS.',
    m: { en: 'firmly demanding something', hi: 'आग्रह — किसी बात पर दृढ़ रहना', kn: 'ಒತ್ತಾಯ — ಯಾವುದನ್ನಾದರೂ ದೃಢವಾಗಿ ಕೇಳುವುದು', ta: 'வலியுறுத்தல் — ஒன்றை உறுதியாகக் கோருதல்', bn: 'দৃঢ় দাবি — কোনো কিছুতে অটল থাকা' },
    s: { hi: 'इनसिस्टेंस', kn: 'ಇನ್ಸಿಸ್ಟೆನ್ಸ್', ta: 'இன்சிஸ்டன்ஸ்', bn: 'ইনসিস্টেন্স' },
  },
  conscience: {
    syll: 'con·science', say: 'KON-shuns', tip: 'Only two beats: KON-shuns. "sci" sounds like "sh".',
    m: { en: 'your inner sense of right and wrong', hi: 'अंतरात्मा — सही-गलत का भीतरी बोध', kn: 'ಆತ್ಮಸಾಕ್ಷಿ — ಸರಿ ತಪ್ಪುಗಳ ಒಳಗಿನ ಅರಿವು', ta: 'மனசாட்சி — சரி தவறு பற்றிய உள்ளுணர்வு', bn: 'বিবেক — ঠিক-ভুলের অন্তরের বোধ' },
    s: { hi: 'कॉन्शन्स', kn: 'ಕಾನ್ಶನ್ಸ್', ta: 'கான்ஷன்ஸ்', bn: 'কনশেন্স' },
  },
  oppressor: {
    syll: 'op·press·or', say: 'uh-PRES-er', tip: 'Stress PRES.',
    m: { en: 'someone who treats people cruelly and unfairly', hi: 'अत्याचारी — ज़ुल्म करने वाला', kn: 'ದಬ್ಬಾಳಿಕೆಗಾರ — ಅನ್ಯಾಯವಾಗಿ ದಬ್ಬಾಳಿಕೆ ಮಾಡುವವನು', ta: 'அடக்குமுறையாளர் — கொடுமைப்படுத்துபவர்', bn: 'অত্যাচারী — যে অন্যায়ভাবে নিপীড়ন করে' },
    s: { hi: 'अप्रेसर', kn: 'ಅಪ್ರೆಸರ್', ta: 'அப்ரெஸ்ஸர்', bn: 'অপ্রেসর' },
  },
  indigo: {
    syll: 'in·di·go', say: 'IN-dih-goh', tip: 'Stress IN.',
    m: { en: 'a plant that gives a deep blue dye', hi: 'नील — गहरा नीला रंग देने वाला पौधा', kn: 'ಇಂಡಿಗೋ (ನೀಲಿ) — ಗಾಢ ನೀಲಿ ಬಣ್ಣ ಕೊಡುವ ಸಸ್ಯ', ta: 'அவுரி (நீலம்) — அடர் நீலச் சாயம் தரும் செடி', bn: 'নীল — গাঢ় নীল রং দেয় এমন গাছ' },
    s: { hi: 'इंडिगो', kn: 'ಇಂಡಿಗೋ', ta: 'இண்டிகோ', bn: 'ইন্ডিগো' },
  },
  articulate: {
    syll: 'ar·tic·u·late', say: 'ar-TIK-yuh-lut', tip: 'Describing a person, it ends in "lut", not "late".',
    m: { en: 'able to express ideas clearly', hi: 'स्पष्टवक्ता — विचार साफ़ ढंग से रखने वाला', kn: 'ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡುವ — ವಿಚಾರಗಳನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಬಲ್ಲ', ta: 'தெளிவாகப் பேசும் — கருத்துகளைத் தெளிவாக வெளிப்படுத்தும்', bn: 'স্পষ্টভাষী — ভাবনা পরিষ্কারভাবে বলতে পারে' },
    s: { hi: 'आर्टिक्युलट', kn: 'ಆರ್ಟಿಕ್ಯುಲಟ್', ta: 'ஆர்டிக்குலட்', bn: 'আর্টিকুলাট' },
  },
  persuasive: {
    syll: 'per·sua·sive', say: 'per-SWAY-siv', tip: '"sua" sounds like "sway": per-SWAY-siv.',
    m: { en: 'able to convince others', hi: 'प्रेरक — दूसरों को राज़ी कर लेने वाला', kn: 'ಮನವೊಲಿಸುವ — ಇತರರನ್ನು ಒಪ್ಪಿಸಬಲ್ಲ', ta: 'நம்பவைக்கும் — பிறரை ஏற்கச் செய்யும்', bn: 'যুক্তিপূর্ণ ও বিশ্বাসযোগ্য — অন্যকে রাজি করাতে পারে' },
    s: { hi: 'पर्स्वेसिव', kn: 'ಪರ್ಸ್ವೇಸಿವ್', ta: 'பர்ஸ்வேசிவ்', bn: 'পারসুয়েসিভ' },
  },
  ambiguous: {
    syll: 'am·big·u·ous', say: 'am-BIG-yoo-us', tip: 'Stress BIG: am-BIG-yoo-us.',
    m: { en: 'having more than one possible meaning; unclear', hi: 'अस्पष्ट — जिसके एक से ज़्यादा अर्थ हों', kn: 'ಅಸ್ಪಷ್ಟ — ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಅರ್ಥ ಇರುವ', ta: 'தெளிவற்ற — பல பொருள் தரும்', bn: 'দ্ব্যর্থক — একাধিক অর্থ হয় এমন' },
    s: { hi: 'ऐम्बिग्युअस', kn: 'ಆಂಬಿಗ್ಯುವಸ್', ta: 'ஆம்பிக்யுவஸ்', bn: 'অ্যাম্বিগুয়াস' },
  },
  perseverance: {
    syll: 'per·se·ver·ance', say: 'pur-suh-VEER-uns', tip: 'Stress VEER: pur-suh-VEER-uns.',
    m: { en: 'continuing to try even when it is hard', hi: 'लगन — कठिनाई में भी लगे रहना', kn: 'ಛಲ — ಕಷ್ಟವಾದರೂ ಪ್ರಯತ್ನ ಮುಂದುವರಿಸುವುದು', ta: 'விடாமுயற்சி — கடினமானாலும் தொடர்ந்து முயலுதல்', bn: 'অধ্যবসায় — কঠিন হলেও চেষ্টা চালিয়ে যাওয়া' },
    s: { hi: 'पर्सिवियरन्स', kn: 'ಪರ್ಸಿವಿಯರೆನ್ಸ್', ta: 'பெர்சிவியரன்ஸ்', bn: 'পারসিভিয়ারেন্স' },
  },
  eloquence: {
    syll: 'el·o·quence', say: 'EL-uh-kwuns', tip: 'Stress EL. "quence" sounds like "kwuns".',
    m: { en: 'the art of speaking well and movingly', hi: 'वाक्पटुता — प्रभावशाली ढंग से बोलने की कला', kn: 'ವಾಕ್ಚಾತುರ್ಯ — ಪರಿಣಾಮಕಾರಿಯಾಗಿ ಮಾತನಾಡುವ ಕಲೆ', ta: 'சொல்வன்மை — சிறப்பாகப் பேசும் கலை', bn: 'বাগ্মিতা — সুন্দর ও প্রভাবশালীভাবে বলার শিল্প' },
    s: { hi: 'एलोक्वेंस', kn: 'ಎಲೋಕ್ವೆನ್ಸ್', ta: 'எலோக்வென்ஸ்', bn: 'এলোকোয়েন্স' },
  },
};

// Proper nouns and compounds the recogniser often splits or respells.
export const GLOBAL_ALTS = {
  mohenjodaro: ['mohenjo daro', 'mohanjodaro', 'mohenjo-daro'],
  harappan: ['harrapan', 'harappa'],
  satyagrahi: ['satya grahi', 'satyagrahis'],
  ambedkar: ['ambedkars', 'ambedkar'],
  hooke: ['hook', 'hooks'],
  champaran: ['champaran'],
};
