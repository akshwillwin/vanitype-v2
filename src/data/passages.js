// Built-in reading library. Every passage is ORIGINAL writing, mapped to an
// NCERT topic for its class. NCERT's own books stay on ncert.nic.in; students
// bring them in through "NCERT chapter" mode (PDF or paste), so nothing
// copyrighted is redistributed.
//
// quiz[].q / options[] hold the same text in several languages, so the spoken
// comprehension check can be answered in the student's own language.

const L = (en, hi, kn, ta, bn) => ({ en, hi, kn, ta, bn });

export const BANDS = [
  { id: '1-5', label: 'Class 1–5' },
  { id: '6-8', label: 'Class 6–8' },
  { id: '9-10', label: 'Class 9–10' },
  { id: 'vocab', label: 'Vocab' },
  { id: 'bharat', label: 'Own language' },
  { id: 'ncert', label: 'NCERT chapter' },
];

export const PASSAGES = [
  {
    id: 'c2-kite', lang: 'en', band: '1-5', grade: 'Class 2', subject: 'English', topic: 'Story reading', title: "Meena's Red Kite",
    text: 'Meena had a small red kite. Every evening she ran up to the terrace with her brother Arjun. The wind was gentle, so the kite flew slowly at first. Then a strong breeze came, and the kite climbed high above the coconut trees. Meena held the string tightly and laughed. A friendly parrot flew beside the kite as if it wanted to race. When the sun went down, Arjun helped her roll up the string. Meena whispered, "Goodnight, little kite. We will fly again tomorrow."',
    quiz: [
      { q: L('Who helped Meena roll up the string?', 'धागा लपेटने में मीना की मदद किसने की?', 'ದಾರ ಸುತ್ತಲು ಮೀನಾಗೆ ಯಾರು ಸಹಾಯ ಮಾಡಿದರು?', 'நூலைச் சுற்ற மீனாவுக்கு யார் உதவினார்?', 'সুতো গোটাতে মীনাকে কে সাহায্য করল?'),
        options: [L('Her mother', 'उसकी माँ', 'ಅವಳ ಅಮ್ಮ', 'அவள் அம்மா', 'তার মা'), L('Her brother Arjun', 'उसका भाई अर्जुन', 'ಅವಳ ಸಹೋದರ ಅರ್ಜುನ್', 'அவள் சகோதரன் அர்ஜுன்', 'তার ভাই অর্জুন'), L('A friendly parrot', 'एक दोस्ताना तोता', 'ಒಂದು ಸ್ನೇಹಪರ ಗಿಳಿ', 'ஒரு நட்பான கிளி', 'একটি বন্ধুসুলভ টিয়া')],
        answer: 1, why: 'The passage says Arjun helped her roll up the string.' },
      { q: L('What flew beside the kite?', 'पतंग के पास क्या उड़ रहा था?', 'ಗಾಳಿಪಟದ ಪಕ್ಕದಲ್ಲಿ ಏನು ಹಾರಿತು?', 'பட்டத்தின் அருகில் எது பறந்தது?', 'ঘুড়ির পাশে কী উড়ছিল?'),
        options: [L('A parrot', 'एक तोता', 'ಒಂದು ಗಿಳಿ', 'ஒரு கிளி', 'একটি টিয়া'), L('A crow', 'एक कौआ', 'ಒಂದು ಕಾಗೆ', 'ஒரு காகம்', 'একটি কাক'), L('An aeroplane', 'एक हवाई जहाज़', 'ಒಂದು ವಿಮಾನ', 'ஒரு விமானம்', 'একটি উড়োজাহাজ')],
        answer: 0, why: 'A friendly parrot flew beside the kite, as if racing it.' },
    ],
  },
  {
    id: 'c3-water', lang: 'en', band: '1-5', grade: 'Class 3', subject: 'EVS', topic: 'Water', title: 'Where Does Our Water Come From?',
    text: 'Water reaches our homes from many places. In villages, families often collect water from wells, ponds and hand pumps. In cities, water travels through long pipes from rivers and reservoirs. Before we drink it, water must be clean. Dirty water can carry germs that make us sick, so many homes boil water or use a filter to make it safe. Rainwater is precious too. Some schools collect rainwater from their roofs and store it in tanks. We should never waste water, because every drop we save today helps someone tomorrow.',
    quiz: [
      { q: L('Why do many homes boil or filter water?', 'कई घरों में पानी उबाला या छाना क्यों जाता है?', 'ಅನೇಕ ಮನೆಗಳಲ್ಲಿ ನೀರನ್ನು ಏಕೆ ಕುದಿಸುತ್ತಾರೆ ಅಥವಾ ಸೋಸುತ್ತಾರೆ?', 'பல வீடுகளில் தண்ணீரை ஏன் கொதிக்க வைக்கிறார்கள் அல்லது வடிகட்டுகிறார்கள்?', 'অনেক বাড়িতে জল কেন ফোটানো বা ছাঁকা হয়?'),
        options: [L('To make it taste sweet', 'मीठा बनाने के लिए', 'ಸಿಹಿ ಮಾಡಲು', 'இனிப்பாக்க', 'মিষ্টি করার জন্য'), L('To make it safe to drink', 'पीने लायक सुरक्षित बनाने के लिए', 'ಕುಡಿಯಲು ಸುರಕ್ಷಿತವಾಗಿಸಲು', 'குடிக்கப் பாதுகாப்பானதாக்க', 'পান করার জন্য নিরাপদ করতে'), L('To make it colder', 'ठंडा करने के लिए', 'ತಣ್ಣಗಾಗಿಸಲು', 'குளிர்ச்சியாக்க', 'ঠান্ডা করার জন্য')],
        answer: 1, why: 'Boiling and filtering remove germs so the water is safe.' },
      { q: L('Where do some schools store rainwater?', 'कुछ स्कूल वर्षा जल कहाँ जमा करते हैं?', 'ಕೆಲವು ಶಾಲೆಗಳು ಮಳೆನೀರನ್ನು ಎಲ್ಲಿ ಸಂಗ್ರಹಿಸುತ್ತವೆ?', 'சில பள்ளிகள் மழைநீரை எங்கே சேமிக்கின்றன?', 'কিছু স্কুল বৃষ্টির জল কোথায় জমিয়ে রাখে?'),
        options: [L('In tanks', 'टंकियों में', 'ಟ್ಯಾಂಕುಗಳಲ್ಲಿ', 'தொட்டிகளில்', 'ট্যাঙ্কে'), L('In wells', 'कुओं में', 'ಬಾವಿಗಳಲ್ಲಿ', 'கிணறுகளில்', 'কুয়োতে'), L('In bottles', 'बोतलों में', 'ಬಾಟಲಿಗಳಲ್ಲಿ', 'பாட்டில்களில்', 'বোতলে')],
        answer: 0, why: 'They collect rainwater from their roofs and store it in tanks.' },
    ],
  },
  {
    id: 'c4-hare', lang: 'en', band: '1-5', grade: 'Class 4', subject: 'English', topic: 'Panchatantra retelling', title: 'The Lion and the Clever Hare',
    text: 'Long ago, a proud lion ruled a thick forest. He hunted far more animals than he could eat. Frightened, the animals agreed to send him one animal every day. One morning, it was the turn of a tiny hare. The hare walked slowly and reached the lion very late. "Another lion stopped me on the way," he explained. Furious, the lion demanded to see this rival. The hare led him to a deep well. Looking down, the lion saw his own reflection and roared. Thinking it was his enemy, he leapt into the water. The clever hare had saved the whole forest.',
    quiz: [
      { q: L('What did the lion see in the well?', 'शेर ने कुएँ में क्या देखा?', 'ಸಿಂಹ ಬಾವಿಯಲ್ಲಿ ಏನನ್ನು ನೋಡಿತು?', 'சிங்கம் கிணற்றில் எதைப் பார்த்தது?', 'সিংহ কুয়োর মধ্যে কী দেখল?'),
        options: [L('Another real lion', 'एक दूसरा असली शेर', 'ಇನ್ನೊಂದು ನಿಜವಾದ ಸಿಂಹ', 'இன்னொரு உண்மையான சிங்கம்', 'আরেকটি আসল সিংহ'), L('His own reflection', 'अपना ही प्रतिबिंब', 'ತನ್ನದೇ ಪ್ರತಿಬಿಂಬ', 'தன் சொந்தப் பிரதிபலிப்பு', 'নিজের প্রতিবিম্ব'), L('The hare hiding', 'छिपा हुआ खरगोश', 'ಅಡಗಿದ್ದ ಮೊಲ', 'ஒளிந்திருந்த முயல்', 'লুকিয়ে থাকা খরগোশ')],
        answer: 1, why: 'The "rival" was only the lion\'s own reflection in the water.' },
      { q: L('What lesson does the story teach?', 'यह कहानी क्या सीख देती है?', 'ಈ ಕಥೆ ಯಾವ ಪಾಠ ಕಲಿಸುತ್ತದೆ?', 'இந்தக் கதை என்ன பாடம் கற்பிக்கிறது?', 'গল্পটি কী শিক্ষা দেয়?'),
        options: [L('Clever thinking can beat strength', 'समझदारी ताक़त को हरा सकती है', 'ಬುದ್ಧಿವಂತಿಕೆ ಬಲವನ್ನು ಸೋಲಿಸಬಲ್ಲದು', 'புத்திசாலித்தனம் வலிமையை வெல்லும்', 'বুদ্ধি শক্তিকে হারাতে পারে'), L('Strength always wins', 'ताक़त हमेशा जीतती है', 'ಬಲವೇ ಯಾವಾಗಲೂ ಗೆಲ್ಲುತ್ತದೆ', 'வலிமையே எப்போதும் வெல்லும்', 'শক্তিই সবসময় জেতে'), L('Never walk slowly', 'कभी धीरे मत चलो', 'ಎಂದಿಗೂ ನಿಧಾನವಾಗಿ ನಡೆಯಬೇಡ', 'ஒருபோதும் மெதுவாக நடக்காதே', 'কখনও ধীরে হেঁটো না')],
        answer: 0, why: 'A tiny hare used his wits to defeat a mighty lion.' },
    ],
  },
  {
    id: 'c5-seeds', lang: 'en', band: '1-5', grade: 'Class 5', subject: 'EVS', topic: 'Seed dispersal', title: 'Seeds on the Move',
    text: 'Plants cannot walk, yet their seeds travel to faraway places. Some seeds, like those of the cotton plant, are light and fluffy, so the wind carries them across fields. Coconuts can float, so they drift along rivers and seas until they reach a new shore. Many seeds have tiny hooks that stick to the fur of animals or to our clothes. Birds eat juicy fruits and drop the seeds in new places. This spreading of seeds is called dispersal. It helps young plants grow away from their parents, where they get enough sunlight, water and space.',
    quiz: [
      { q: L('How do coconuts reach new places?', 'नारियल नई जगहों तक कैसे पहुँचते हैं?', 'ತೆಂಗಿನಕಾಯಿಗಳು ಹೊಸ ಸ್ಥಳಗಳನ್ನು ಹೇಗೆ ತಲುಪುತ್ತವೆ?', 'தேங்காய்கள் புதிய இடங்களை எப்படி அடைகின்றன?', 'নারকেল কীভাবে নতুন জায়গায় পৌঁছায়?'),
        options: [L('They stick to animal fur', 'जानवरों के बालों से चिपककर', 'ಪ್ರಾಣಿಗಳ ತುಪ್ಪಳಕ್ಕೆ ಅಂಟಿಕೊಂಡು', 'விலங்குகளின் ரோமத்தில் ஒட்டிக்கொண்டு', 'পশুর লোমে আটকে'), L('They float on water', 'पानी पर तैरकर', 'ನೀರಿನ ಮೇಲೆ ತೇಲಿಕೊಂಡು', 'நீரில் மிதந்து', 'জলে ভেসে'), L('Birds carry them', 'पक्षी उन्हें ले जाते हैं', 'ಪಕ್ಷಿಗಳು ಹೊತ್ತೊಯ್ಯುತ್ತವೆ', 'பறவைகள் தூக்கிச் செல்கின்றன', 'পাখিরা বয়ে নিয়ে যায়')],
        answer: 1, why: 'Coconuts float and drift along rivers and seas.' },
      { q: L('What is the spreading of seeds called?', 'बीजों के फैलने को क्या कहते हैं?', 'ಬೀಜಗಳು ಹರಡುವುದನ್ನು ಏನೆಂದು ಕರೆಯುತ್ತಾರೆ?', 'விதைகள் பரவுவதை என்னவென்று அழைக்கிறோம்?', 'বীজ ছড়িয়ে পড়াকে কী বলে?'),
        options: [L('Germination', 'अंकुरण', 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ', 'முளைத்தல்', 'অঙ্কুরোদগম'), L('Pollination', 'परागण', 'ಪರಾಗಸ್ಪರ್ಶ', 'மகரந்தச் சேர்க்கை', 'পরাগমিলন'), L('Dispersal', 'प्रकीर्णन', 'ಪ್ರಸರಣ', 'பரவல்', 'বিস্তার')],
        answer: 2, why: 'The passage names it: the spreading of seeds is called dispersal.' },
    ],
  },
  {
    id: 'c6-harappa', lang: 'en', band: '6-8', grade: 'Class 6', subject: 'History', topic: 'Harappan cities', title: 'Life in the Harappan Cities',
    text: 'More than four thousand years ago, people in the Harappan cities planned their towns with great care. Streets were laid out in a grid, and many houses were built with baked bricks of the same size. Covered drains ran along the streets, which shows how much these people valued cleanliness. In Mohenjodaro, archaeologists found a large tank now called the Great Bath. Craftspeople made beads, seals and pottery, and traders carried these goods to distant lands. We still cannot read the Harappan script, so many mysteries about this ancient civilisation remain unsolved.',
    quiz: [
      { q: L('What do the covered drains tell us about Harappan people?', 'ढकी हुई नालियाँ हड़प्पा के लोगों के बारे में क्या बताती हैं?', 'ಮುಚ್ಚಿದ ಚರಂಡಿಗಳು ಹರಪ್ಪಾ ಜನರ ಬಗ್ಗೆ ಏನು ಹೇಳುತ್ತವೆ?', 'மூடிய வடிகால்கள் ஹரப்பா மக்களைப் பற்றி என்ன சொல்கின்றன?', 'ঢাকা নর্দমা হরপ্পার মানুষদের সম্পর্কে কী জানায়?'),
        options: [L('They valued cleanliness', 'वे सफ़ाई को महत्व देते थे', 'ಅವರು ಸ್ವಚ್ಛತೆಗೆ ಮಹತ್ವ ನೀಡುತ್ತಿದ್ದರು', 'அவர்கள் தூய்மையை மதித்தனர்', 'তারা পরিচ্ছন্নতাকে গুরুত্ব দিত'), L('They travelled by boat in the streets', 'वे गलियों में नाव से चलते थे', 'ಅವರು ಬೀದಿಗಳಲ್ಲಿ ದೋಣಿಯಲ್ಲಿ ಓಡಾಡುತ್ತಿದ್ದರು', 'அவர்கள் தெருக்களில் படகில் சென்றனர்', 'তারা রাস্তায় নৌকায় চলত'), L('They stored grain in drains', 'वे नालियों में अनाज रखते थे', 'ಅವರು ಚರಂಡಿಗಳಲ್ಲಿ ಧಾನ್ಯ ಸಂಗ್ರಹಿಸುತ್ತಿದ್ದರು', 'அவர்கள் வடிகால்களில் தானியம் சேமித்தனர்', 'তারা নর্দমায় শস্য রাখত')],
        answer: 0, why: 'Covered drains along every street show they cared about cleanliness.' },
      { q: L('Why do many mysteries about this civilisation remain?', 'इस सभ्यता के कई रहस्य अब तक क्यों बने हुए हैं?', 'ಈ ನಾಗರಿಕತೆಯ ಅನೇಕ ರಹಸ್ಯಗಳು ಏಕೆ ಉಳಿದಿವೆ?', 'இந்த நாகரிகத்தின் பல மர்மங்கள் ஏன் இன்னும் உள்ளன?', 'এই সভ্যতার অনেক রহস্য কেন এখনও রয়ে গেছে?'),
        options: [L('The cities are under the sea', 'शहर समुद्र के नीचे हैं', 'ನಗರಗಳು ಸಮುದ್ರದ ಕೆಳಗಿವೆ', 'நகரங்கள் கடலுக்கு அடியில் உள்ளன', 'শহরগুলো সমুদ্রের নিচে'), L('We cannot read the Harappan script', 'हम हड़प्पा लिपि नहीं पढ़ पाते', 'ಹರಪ್ಪಾ ಲಿಪಿಯನ್ನು ನಾವು ಓದಲಾರೆವು', 'ஹரப்பா எழுத்துகளை நம்மால் படிக்க முடியவில்லை', 'আমরা হরপ্পার লিপি পড়তে পারি না'), L('No objects were ever found', 'कोई वस्तु कभी नहीं मिली', 'ಯಾವ ವಸ್ತುವೂ ಸಿಕ್ಕಿಲ್ಲ', 'எந்தப் பொருளும் கிடைக்கவில்லை', 'কোনো জিনিস কখনও পাওয়া যায়নি')],
        answer: 1, why: 'The Harappan script has not been deciphered yet.' },
    ],
  },
  {
    id: 'c6-magnets', lang: 'en', band: '6-8', grade: 'Class 6', subject: 'Science', topic: 'Magnets', title: 'Magnets Around Us',
    text: 'A magnet is a material that attracts objects made of iron, nickel and cobalt. Every magnet has two poles, called the north pole and the south pole. If you bring two like poles close together, they push each other away. Unlike poles, however, pull towards each other. Long ago, sailors used a magnetic compass to find directions at sea, because a freely hanging magnet always points north and south. Today, magnets are hidden inside fans, speakers, refrigerator doors and even the motors of electric cars.',
    quiz: [
      { q: L('What happens when two like poles are brought close?', 'जब दो समान ध्रुव पास लाए जाते हैं तो क्या होता है?', 'ಎರಡು ಸಮಾನ ಧ್ರುವಗಳನ್ನು ಹತ್ತಿರ ತಂದಾಗ ಏನಾಗುತ್ತದೆ?', 'இரண்டு ஒத்த துருவங்களை அருகில் கொண்டு வந்தால் என்ன நடக்கும்?', 'দুটি সমমেরু কাছে আনলে কী হয়?'),
        options: [L('They pull together', 'वे एक-दूसरे को खींचते हैं', 'ಅವು ಪರಸ್ಪರ ಆಕರ್ಷಿಸುತ್ತವೆ', 'அவை ஒன்றையொன்று ஈர்க்கும்', 'তারা পরস্পরকে টানে'), L('They push each other away', 'वे एक-दूसरे को दूर धकेलते हैं', 'ಅವು ಪರಸ್ಪರ ದೂರ ತಳ್ಳುತ್ತವೆ', 'அவை ஒன்றையொன்று விலக்கும்', 'তারা পরস্পরকে দূরে ঠেলে দেয়'), L('Nothing happens', 'कुछ नहीं होता', 'ಏನೂ ಆಗುವುದಿಲ್ಲ', 'எதுவும் நடக்காது', 'কিছুই হয় না')],
        answer: 1, why: 'Like poles repel: they push each other away.' },
      { q: L('Why did sailors carry a magnetic compass?', 'नाविक चुंबकीय दिक्सूचक क्यों रखते थे?', 'ನಾವಿಕರು ಕಾಂತೀಯ ದಿಕ್ಸೂಚಿಯನ್ನು ಏಕೆ ಇಟ್ಟುಕೊಳ್ಳುತ್ತಿದ್ದರು?', 'மாலுமிகள் காந்தத் திசைகாட்டியை ஏன் வைத்திருந்தனர்?', 'নাবিকেরা চৌম্বক কম্পাস কেন রাখত?'),
        options: [L('To find directions', 'दिशा जानने के लिए', 'ದಿಕ್ಕು ತಿಳಿಯಲು', 'திசையை அறிய', 'দিক খুঁজে পেতে'), L('To catch fish', 'मछली पकड़ने के लिए', 'ಮೀನು ಹಿಡಿಯಲು', 'மீன் பிடிக்க', 'মাছ ধরতে'), L('To measure depth', 'गहराई नापने के लिए', 'ಆಳ ಅಳೆಯಲು', 'ஆழத்தை அளக்க', 'গভীরতা মাপতে')],
        answer: 0, why: 'A freely hanging magnet points north and south, which shows direction.' },
    ],
  },
  {
    id: 'c7-photo', lang: 'en', band: '6-8', grade: 'Class 7', subject: 'Science', topic: 'Nutrition in plants', title: 'How Plants Make Their Food',
    demoStumbles: ['photosynthesis', 'chlorophyll'],
    text: 'Green plants are the only living things that can make their own food. This process is called photosynthesis. The leaves contain a green pigment called chlorophyll, which traps energy from sunlight. Tiny pores on the leaves, known as stomata, take in carbon dioxide from the air. At the same time, the roots absorb water from the soil and send it up to the leaves. Using sunlight, the plant combines water and carbon dioxide to make glucose, a simple sugar. Oxygen is released into the air as a by-product, which is why plants matter so much to every breathing creature on Earth.',
    quiz: [
      { q: L('Where does photosynthesis mainly take place?', 'प्रकाश संश्लेषण मुख्य रूप से कहाँ होता है?', 'ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ ಮುಖ್ಯವಾಗಿ ಎಲ್ಲಿ ನಡೆಯುತ್ತದೆ?', 'ஒளிச்சேர்க்கை முக்கியமாக எங்கே நடைபெறுகிறது?', 'সালোকসংশ্লেষ প্রধানত কোথায় হয়?'),
        options: [L('In the roots', 'जड़ों में', 'ಬೇರುಗಳಲ್ಲಿ', 'வேர்களில்', 'শিকড়ে'), L('In the leaves', 'पत्तियों में', 'ಎಲೆಗಳಲ್ಲಿ', 'இலைகளில்', 'পাতায়'), L('In the flowers', 'फूलों में', 'ಹೂವುಗಳಲ್ಲಿ', 'பூக்களில்', 'ফুলে')],
        kw: [{ en: ['root'] }, { en: ['leaf', 'leaves'], hi: ['पत्ती', 'पत्ते'], kn: ['ಎಲೆ'], ta: ['இலை'], bn: ['পাতা'] }, { en: ['flower'] }],
        answer: 1, why: 'The leaves hold chlorophyll and the stomata, so most food is made there.' },
      { q: L('Which gas is released into the air as a by-product?', 'उप-उत्पाद के रूप में कौन-सी गैस हवा में छोड़ी जाती है?', 'ಉಪಉತ್ಪನ್ನವಾಗಿ ಯಾವ ಅನಿಲ ಗಾಳಿಗೆ ಬಿಡುಗಡೆಯಾಗುತ್ತದೆ?', 'துணைப் பொருளாக எந்த வாயு காற்றில் வெளியிடப்படுகிறது?', 'উপজাত হিসেবে কোন গ্যাস বাতাসে ছাড়া হয়?'),
        options: [L('Oxygen', 'ऑक्सीजन', 'ಆಮ್ಲಜನಕ', 'ஆக்ஸிஜன்', 'অক্সিজেন'), L('Carbon dioxide', 'कार्बन डाइऑक्साइड', 'ಇಂಗಾಲದ ಡೈಆಕ್ಸೈಡ್', 'கார்பன் டை ஆக்சைடு', 'কার্বন ডাই অক্সাইড'), L('Nitrogen', 'नाइट्रोजन', 'ಸಾರಜನಕ', 'நைட்ரஜன்', 'নাইট্রোজেন')],
        kw: [{ hi: ['ऑक्सीजन', 'प्राणवायु'], kn: ['ಆಕ್ಸಿಜನ್'], ta: ['ஆக்சிஜன்', 'பிராணவாயு'] }, {}, {}],
        answer: 0, why: 'Oxygen is the by-product; carbon dioxide is taken in, not released.' },
    ],
  },
  {
    id: 'c7-monsoon', lang: 'en', band: '6-8', grade: 'Class 7', subject: 'Geography', topic: 'Climate and the monsoon', title: 'Waiting for the Monsoon',
    text: 'Every year, farmers across India look up at the sky in June, waiting for the monsoon. During summer, the land heats up faster than the sea. Moist winds then blow from the Indian Ocean towards the land, bringing heavy rain. Kerala usually receives the first showers, and the rains slowly spread northwards across the country. The monsoon fills rivers, reservoirs and wells, and it decides how well crops like rice and cotton will grow. When the rains fail, there may be drought; when it pours too much, floods can destroy homes. No wonder the monsoon is often called the real finance minister of India.',
    quiz: [
      { q: L('Which state usually gets the first monsoon showers?', 'मानसून की पहली बौछारें आमतौर पर किस राज्य में पड़ती हैं?', 'ಮುಂಗಾರಿನ ಮೊದಲ ಮಳೆ ಸಾಮಾನ್ಯವಾಗಿ ಯಾವ ರಾಜ್ಯಕ್ಕೆ ಬರುತ್ತದೆ?', 'பருவமழையின் முதல் மழை பொதுவாக எந்த மாநிலத்தில் பெய்கிறது?', 'সাধারণত কোন রাজ্যে মৌসুমি বায়ুর প্রথম বৃষ্টি নামে?'),
        options: [L('Punjab', 'पंजाब', 'ಪಂಜಾಬ್', 'பஞ்சாப்', 'পাঞ্জাব'), L('Gujarat', 'गुजरात', 'ಗುಜರಾತ್', 'குஜராத்', 'গুজরাট'), L('Kerala', 'केरल', 'ಕೇರಳ', 'கேரளா', 'কেরালা')],
        answer: 2, why: 'The monsoon usually reaches Kerala first, then moves north.' },
      { q: L('What may happen when the monsoon rains fail?', 'मानसून की बारिश न होने पर क्या हो सकता है?', 'ಮುಂಗಾರು ಮಳೆ ವಿಫಲವಾದಾಗ ಏನಾಗಬಹುದು?', 'பருவமழை பொய்த்தால் என்ன நடக்கலாம்?', 'মৌসুমি বৃষ্টি না হলে কী হতে পারে?'),
        options: [L('Floods', 'बाढ़', 'ಪ್ರವಾಹ', 'வெள்ளம்', 'বন্যা'), L('Drought', 'सूखा', 'ಬರ', 'வறட்சி', 'খরা'), L('Snowfall', 'बर्फ़बारी', 'ಹಿಮಪಾತ', 'பனிப்பொழிவு', 'তুষারপাত')],
        answer: 1, why: 'Too little rain leads to drought; too much leads to floods.' },
    ],
  },
  {
    id: 'c8-microbes', lang: 'en', band: '6-8', grade: 'Class 8', subject: 'Science', topic: 'Microorganisms', title: 'Tiny Living Things',
    text: 'Some living things are so small that we cannot see them without a microscope. These are called microorganisms, or microbes. They include bacteria, fungi, algae and protozoa. Many microbes are our friends. Bacteria turn milk into curd, and yeast helps dough rise when we bake bread. Some bacteria in the soil make it fertile for crops. However, a few microbes cause diseases such as malaria, cholera and tuberculosis. Vaccines train our body to fight these harmful germs before they make us ill. Washing hands with soap is still one of the simplest ways to stop them from spreading.',
    quiz: [
      { q: L('Which microbe helps dough rise?', 'आटे को फुलाने में कौन-सा सूक्ष्मजीव मदद करता है?', 'ಹಿಟ್ಟು ಉಬ್ಬಲು ಯಾವ ಸೂಕ್ಷ್ಮಜೀವಿ ಸಹಾಯ ಮಾಡುತ್ತದೆ?', 'மாவு உப்பி வர எந்த நுண்ணுயிரி உதவுகிறது?', 'কোন অণুজীব ময়দা ফোলাতে সাহায্য করে?'),
        options: [L('Algae', 'शैवाल', 'ಪಾಚಿ', 'பாசி', 'শৈবাল'), L('Yeast', 'यीस्ट (खमीर)', 'ಯೀಸ್ಟ್', 'ஈஸ்ட்', 'ইস্ট'), L('Protozoa', 'प्रोटोज़ोआ', 'ಪ್ರೋಟೋಜೋವಾ', 'புரோட்டோசோவா', 'প্রোটোজোয়া')],
        answer: 1, why: 'Yeast, a kind of fungus, makes dough rise.' },
      { q: L('How do vaccines protect us?', 'टीके हमारी रक्षा कैसे करते हैं?', 'ಲಸಿಕೆಗಳು ನಮ್ಮನ್ನು ಹೇಗೆ ರಕ್ಷಿಸುತ್ತವೆ?', 'தடுப்பூசிகள் நம்மை எப்படிப் பாதுகாக்கின்றன?', 'টিকা আমাদের কীভাবে রক্ষা করে?'),
        options: [L('They train the body to fight germs', 'वे शरीर को कीटाणुओं से लड़ना सिखाते हैं', 'ಅವು ರೋಗಾಣುಗಳ ವಿರುದ್ಧ ಹೋರಾಡಲು ದೇಹಕ್ಕೆ ಕಲಿಸುತ್ತವೆ', 'கிருமிகளை எதிர்க்க உடலைப் பழக்குகின்றன', 'এগুলো শরীরকে জীবাণুর সঙ্গে লড়তে শেখায়'), L('They turn milk into curd', 'वे दूध को दही बनाते हैं', 'ಅವು ಹಾಲನ್ನು ಮೊಸರಾಗಿಸುತ್ತವೆ', 'பாலைத் தயிராக்குகின்றன', 'এগুলো দুধকে দই বানায়'), L('They make the soil fertile', 'वे मिट्टी को उपजाऊ बनाते हैं', 'ಅವು ಮಣ್ಣನ್ನು ಫಲವತ್ತಾಗಿಸುತ್ತವೆ', 'மண்ணை வளமாக்குகின்றன', 'এগুলো মাটিকে উর্বর করে')],
        answer: 0, why: 'Vaccines prepare the body to fight a germ before it causes illness.' },
    ],
  },
  {
    id: 'c8-constitution', lang: 'en', band: '6-8', grade: 'Class 8', subject: 'Civics', topic: 'The Indian Constitution', title: 'Why a Country Needs a Constitution',
    text: 'A constitution is a set of rules that decides how a country is governed. It explains how leaders are chosen, what powers they have and what they cannot do. India\'s Constitution was prepared by an assembly of elected representatives, and Ambedkar led its drafting committee. It guarantees fundamental rights to every citizen, such as equality before the law and freedom of speech. It also protects minorities and makes sure that no single group can rule unfairly over others. In a democracy, the Constitution reminds even the most powerful leaders that they must follow the law.',
    quiz: [
      { q: L("Who led the drafting committee of India's Constitution?", 'भारत के संविधान की प्रारूप समिति का नेतृत्व किसने किया?', 'ಭಾರತದ ಸಂವಿಧಾನದ ಕರಡು ಸಮಿತಿಯ ನೇತೃತ್ವ ವಹಿಸಿದವರು ಯಾರು?', 'இந்திய அரசியலமைப்பின் வரைவுக் குழுவை வழிநடத்தியவர் யார்?', 'ভারতের সংবিধানের খসড়া কমিটির নেতৃত্ব কে দিয়েছিলেন?'),
        options: [L('Mahatma Gandhi', 'महात्मा गांधी', 'ಮಹಾತ್ಮ ಗಾಂಧಿ', 'மகாத்மா காந்தி', 'মহাত্মা গান্ধী'), L('Ambedkar', 'आंबेडकर', 'ಅಂಬೇಡ್ಕರ್', 'அம்பேத்கர்', 'আম্বেদকর'), L('Jawaharlal Nehru', 'जवाहरलाल नेहरू', 'ಜವಾಹರಲಾಲ್ ನೆಹರು', 'ஜவஹர்லால் நேரு', 'জওহরলাল নেহরু')],
        kw: [{}, { hi: ['अंबेडकर', 'बाबासाहेब'], en: ['ambedkar', 'babasaheb'] }, {}],
        answer: 1, why: 'The passage says Ambedkar led the drafting committee.' },
      { q: L('Which of these does the passage call a fundamental right?', 'गद्यांश में किसे मौलिक अधिकार बताया गया है?', 'ಪಠ್ಯಭಾಗದಲ್ಲಿ ಯಾವುದನ್ನು ಮೂಲಭೂತ ಹಕ್ಕು ಎಂದು ಹೇಳಲಾಗಿದೆ?', 'பத்தியில் அடிப்படை உரிமையாகக் குறிப்பிடப்பட்டது எது?', 'অনুচ্ছেদে কোনটিকে মৌলিক অধিকার বলা হয়েছে?'),
        options: [L('Freedom of speech', 'बोलने की आज़ादी', 'ವಾಕ್ ಸ್ವಾತಂತ್ರ್ಯ', 'பேச்சு சுதந்திரம்', 'বাকস্বাধীনতা'), L('A free bicycle', 'मुफ़्त साइकिल', 'ಉಚಿತ ಸೈಕಲ್', 'இலவச மிதிவண்டி', 'বিনামূল্যে সাইকেল'), L('A government job', 'सरकारी नौकरी', 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗ', 'அரசு வேலை', 'সরকারি চাকরি')],
        answer: 0, why: 'Equality before the law and freedom of speech are named as fundamental rights.' },
    ],
  },
  {
    id: 'c9-cell', lang: 'en', band: '9-10', grade: 'Class 9', subject: 'Biology', topic: 'The fundamental unit of life', title: 'The Cell: Where Life Begins',
    text: 'Every living organism, from a tiny amoeba to a giant banyan tree, is made of cells. That is why the cell is called the basic unit of life. Robert Hooke first observed cells while studying a thin slice of cork. A typical cell is enclosed by a cell membrane, which controls what enters and leaves. Inside, a jelly like fluid called cytoplasm holds many tiny structures. The nucleus acts like a control room and carries genetic information. Mitochondria release energy from food, which is why they are known as the powerhouse of the cell. Plant cells also have a rigid cell wall and green chloroplasts.',
    quiz: [
      { q: L('Which part is called the powerhouse of the cell?', 'किस भाग को कोशिका का पावरहाउस कहा जाता है?', 'ಜೀವಕೋಶದ ಶಕ್ತಿಕೇಂದ್ರ ಎಂದು ಯಾವ ಭಾಗವನ್ನು ಕರೆಯುತ್ತಾರೆ?', 'செல்லின் ஆற்றல் மையம் என்று எந்தப் பகுதி அழைக்கப்படுகிறது?', 'কোন অংশকে কোষের শক্তিঘর বলা হয়?'),
        options: [L('Nucleus', 'केंद्रक', 'ಕೋಶಕೇಂದ್ರ', 'உட்கரு', 'নিউক্লিয়াস'), L('Cell wall', 'कोशिका भित्ति', 'ಕೋಶಭಿತ್ತಿ', 'செல் சுவர்', 'কোষপ্রাচীর'), L('Mitochondria', 'माइटोकॉन्ड्रिया', 'ಮೈಟೋಕಾಂಡ್ರಿಯಾ', 'மைட்டோகாண்ட்ரியா', 'মাইটোকন্ড্রিয়া')],
        answer: 2, why: 'Mitochondria release energy from food: the powerhouse of the cell.' },
      { q: L('Who first observed cells in a slice of cork?', 'कॉर्क की पतली परत में सबसे पहले कोशिकाएँ किसने देखीं?', 'ಕಾರ್ಕಿನ ತೆಳು ಹೋಳಿನಲ್ಲಿ ಮೊದಲು ಜೀವಕೋಶಗಳನ್ನು ಗಮನಿಸಿದವರು ಯಾರು?', 'கார்க் துண்டில் முதன்முதலில் செல்களைக் கண்டவர் யார்?', 'কর্কের পাতলা টুকরোয় প্রথম কোষ কে দেখেছিলেন?'),
        options: [L('Robert Hooke', 'रॉबर्ट हुक', 'ರಾಬರ್ಟ್ ಹುಕ್', 'ராபர்ட் ஹூக்', 'রবার্ট হুক'), L('Isaac Newton', 'आइज़क न्यूटन', 'ಐಸಾಕ್ ನ್ಯೂಟನ್', 'ஐசக் நியூட்டன்', 'আইজ্যাক নিউটন'), L('Charles Darwin', 'चार्ल्स डार्विन', 'ಚಾರ್ಲ್ಸ್ ಡಾರ್ವಿನ್', 'சார்லஸ் டார்வின்', 'চার্লস ডারউইন')],
        kw: [{ en: ['hooke', 'hook', 'robert'] }, {}, {}],
        answer: 0, why: 'Robert Hooke saw cells while studying a thin slice of cork.' },
    ],
  },
  {
    id: 'c9-village', lang: 'en', band: '9-10', grade: 'Class 9', subject: 'Economics', topic: 'Factors of production', title: 'What a Farmer Needs',
    text: 'In a typical Indian village, most families earn their living through farming. To grow crops, a farmer needs four things. The first is land, which is limited and cannot be increased. The second is labour, the hard work of people who plough, sow and harvest. The third is physical capital, such as tools, tractors, seeds and fertilisers. The fourth is knowledge and enterprise to bring all of these together. Small farmers often borrow money at high interest to buy seeds, which can trap them in debt. Better irrigation and fair credit can help them grow more food from the same land.',
    quiz: [
      { q: L('Why is land called a limited resource?', 'भूमि को सीमित संसाधन क्यों कहा गया है?', 'ಭೂಮಿಯನ್ನು ಸೀಮಿತ ಸಂಪನ್ಮೂಲ ಎಂದು ಏಕೆ ಕರೆಯಲಾಗಿದೆ?', 'நிலம் ஏன் வரம்புக்குட்பட்ட வளம் என்று சொல்லப்படுகிறது?', 'জমিকে সীমিত সম্পদ বলা হয় কেন?'),
        options: [L('It cannot be increased', 'इसे बढ़ाया नहीं जा सकता', 'ಅದನ್ನು ಹೆಚ್ಚಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ', 'அதை அதிகரிக்க முடியாது', 'এটি বাড়ানো যায় না'), L('It is too expensive to farm', 'उस पर खेती बहुत महँगी है', 'ಅದರಲ್ಲಿ ಕೃಷಿ ತುಂಬಾ ದುಬಾರಿ', 'அதில் விவசாயம் மிகவும் செலவானது', 'এতে চাষ খুব ব্যয়বহুল'), L('Farmers do not want it', 'किसान इसे नहीं चाहते', 'ರೈತರಿಗೆ ಅದು ಬೇಡ', 'விவசாயிகள் அதை விரும்பவில்லை', 'কৃষকেরা এটি চায় না')],
        answer: 0, why: 'The passage says land is limited and cannot be increased.' },
      { q: L('What can trap small farmers in debt?', 'छोटे किसान क़र्ज़ में क्यों फँस सकते हैं?', 'ಸಣ್ಣ ರೈತರನ್ನು ಸಾಲದಲ್ಲಿ ಸಿಲುಕಿಸುವುದು ಯಾವುದು?', 'சிறு விவசாயிகளைக் கடனில் சிக்க வைப்பது எது?', 'ছোট কৃষকদের ঋণের ফাঁদে ফেলে কী?'),
        options: [L('Using too many tractors', 'बहुत ज़्यादा ट्रैक्टर चलाना', 'ಹೆಚ್ಚು ಟ್ರ್ಯಾಕ್ಟರ್ ಬಳಸುವುದು', 'அதிக டிராக்டர்களைப் பயன்படுத்துவது', 'খুব বেশি ট্রাক্টর ব্যবহার'), L('Borrowing money at high interest', 'ऊँचे ब्याज पर पैसा उधार लेना', 'ಹೆಚ್ಚಿನ ಬಡ್ಡಿಗೆ ಸಾಲ ಪಡೆಯುವುದು', 'அதிக வட்டிக்குக் கடன் வாங்குவது', 'উঁচু সুদে টাকা ধার নেওয়া'), L('Selling crops at the market', 'बाज़ार में फ़सल बेचना', 'ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಬೆಳೆ ಮಾರುವುದು', 'சந்தையில் பயிர்களை விற்பது', 'বাজারে ফসল বিক্রি')],
        answer: 1, why: 'Loans at high interest can leave small farmers in debt.' },
    ],
  },
  {
    id: 'c10-light', lang: 'en', band: '9-10', grade: 'Class 10', subject: 'Physics', topic: 'Refraction of light', title: 'Why the Pencil Looks Bent',
    text: 'Have you noticed that a pencil placed in a glass of water looks bent? This happens because of refraction. When light travels from one medium to another, such as from air into water, its speed changes, and if it enters at an angle, it bends at the boundary. Light slows down in water and glass because they are optically denser than air. A convex lens, which is thicker at the centre, bends light rays so that they meet at a point called the focus. This simple idea is used in spectacles, cameras, microscopes and even in the human eye, which has its own natural lens.',
    quiz: [
      { q: L('Why does a pencil in water look bent?', 'पानी में रखी पेंसिल मुड़ी हुई क्यों दिखती है?', 'ನೀರಿನಲ್ಲಿರುವ ಪೆನ್ಸಿಲ್ ಬಾಗಿದಂತೆ ಏಕೆ ಕಾಣುತ್ತದೆ?', 'நீரில் உள்ள பென்சில் ஏன் வளைந்து தெரிகிறது?', 'জলে রাখা পেন্সিল বাঁকা দেখায় কেন?'),
        options: [L('Because of refraction of light', 'प्रकाश के अपवर्तन के कारण', 'ಬೆಳಕಿನ ವಕ್ರೀಭವನದಿಂದ', 'ஒளிவிலகலால்', 'আলোর প্রতিসরণের জন্য'), L('Because the pencil melts', 'क्योंकि पेंसिल पिघल जाती है', 'ಪೆನ್ಸಿಲ್ ಕರಗುವುದರಿಂದ', 'பென்சில் உருகுவதால்', 'পেন্সিল গলে যায় বলে'), L('Because water is coloured', 'क्योंकि पानी रंगीन होता है', 'ನೀರು ಬಣ್ಣದಿಂದ ಕೂಡಿರುವುದರಿಂದ', 'நீர் நிறமுள்ளதால்', 'জল রঙিন বলে')],
        answer: 0, why: 'Light bends as it passes from water into air: refraction.' },
      { q: L('Where does a convex lens bring light rays together?', 'उत्तल लेंस प्रकाश किरणों को जिस बिंदु पर मिलाता है, उसे क्या कहते हैं?', 'ಪೀನ ಮಸೂರವು ಬೆಳಕಿನ ಕಿರಣಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸುವ ಬಿಂದುವನ್ನು ಏನೆನ್ನುತ್ತಾರೆ?', 'குவி லென்ஸ் ஒளிக்கதிர்களை ஒன்றுசேர்க்கும் புள்ளியின் பெயர் என்ன?', 'উত্তল লেন্স আলোকরশ্মিকে যে বিন্দুতে মেলায় তাকে কী বলে?'),
        options: [L('The shadow', 'छाया', 'ನೆರಳು', 'நிழல்', 'ছায়া'), L('The mirror', 'दर्पण', 'ಕನ್ನಡಿ', 'கண்ணாடி', 'আয়না'), L('The focus', 'फ़ोकस (मुख्य फ़ोकस)', 'ನಾಭಿ (ಫೋಕಸ್)', 'குவியம் (ஃபோகஸ்)', 'ফোকাস (ফোকাস বিন্দু)')],
        kw: [{}, {}, { hi: ['फोकस', 'फ़ोकस'], kn: ['ಫೋಕಸ್', 'ನಾಭಿ'], ta: ['ஃபோகஸ்', 'குவியம்'], en: ['focus', 'focal'] }],
        answer: 2, why: 'Rays through a convex lens meet at the focus.' },
    ],
  },
  {
    id: 'c10-satyagraha', lang: 'en', band: '9-10', grade: 'Class 10', subject: 'History', topic: 'Nationalism in India', title: 'The Idea of Satyagraha',
    text: 'When Mahatma Gandhi returned to India from South Africa, he brought with him a powerful idea called satyagraha. The word joins truth and insistence, and it means fighting injustice without violence. Gandhi believed that if the cause was true, a satyagrahi could win by appealing to the conscience of the oppressor rather than by using force. He first tested this idea in Champaran, where indigo farmers were being exploited, and later in Kheda and Ahmedabad. These movements taught ordinary Indians that peaceful protest, practised by millions together, could shake even a mighty empire.',
    quiz: [
      { q: L('What does satyagraha mean?', 'सत्याग्रह का अर्थ क्या है?', 'ಸತ್ಯಾಗ್ರಹ ಎಂದರೇನು?', 'சத்தியாகிரகம் என்றால் என்ன?', 'সত্যাগ্রহ মানে কী?'),
        options: [L('Fighting injustice without violence', 'बिना हिंसा के अन्याय से लड़ना', 'ಹಿಂಸೆ ಇಲ್ಲದೆ ಅನ್ಯಾಯದ ವಿರುದ್ಧ ಹೋರಾಡುವುದು', 'வன்முறையின்றி அநீதியை எதிர்த்தல்', 'হিংসা ছাড়া অন্যায়ের বিরুদ্ধে লড়াই'), L('Fighting with weapons', 'हथियारों से लड़ना', 'ಆಯುಧಗಳಿಂದ ಹೋರಾಡುವುದು', 'ஆயுதங்களால் போராடுதல்', 'অস্ত্র নিয়ে লড়াই'), L('Running away from problems', 'समस्याओं से भाग जाना', 'ಸಮಸ್ಯೆಗಳಿಂದ ಓಡಿಹೋಗುವುದು', 'பிரச்சினைகளிலிருந்து ஓடிவிடுதல்', 'সমস্যা থেকে পালিয়ে যাওয়া')],
        answer: 0, why: 'Satyagraha means insisting on truth and resisting injustice non-violently.' },
      { q: L('In Champaran, which farmers were being exploited?', 'चंपारण में किन किसानों का शोषण हो रहा था?', 'ಚಂಪಾರಣದಲ್ಲಿ ಯಾವ ರೈತರು ಶೋಷಣೆಗೆ ಒಳಗಾಗಿದ್ದರು?', 'சம்பாரணில் எந்த விவசாயிகள் சுரண்டப்பட்டனர்?', 'চম্পারণে কোন কৃষকেরা শোষিত হচ্ছিলেন?'),
        options: [L('Tea farmers', 'चाय किसान', 'ಚಹಾ ಬೆಳೆಗಾರರು', 'தேயிலை விவசாயிகள்', 'চা চাষি'), L('Indigo farmers', 'नील किसान', 'ಇಂಡಿಗೋ (ನೀಲಿ) ಬೆಳೆಗಾರರು', 'அவுரி (நீலம்) விவசாயிகள்', 'নীলচাষি'), L('Rice farmers', 'धान किसान', 'ಭತ್ತ ಬೆಳೆಗಾರರು', 'நெல் விவசாயிகள்', 'ধানচাষি')],
        kw: [{}, { hi: ['नील', 'इंडिगो'], kn: ['ಇಂಡಿಗೋ', 'ನೀಲಿ'], ta: ['அவுரி', 'இண்டிகோ', 'நீலம்'], bn: ['নীল', 'ইন্ডিগো'] }, {}],
        answer: 1, why: 'Champaran was a satyagraha for indigo farmers.' },
    ],
  },
  {
    id: 'vocab-debate', lang: 'en', band: 'vocab', grade: 'Vocab', subject: 'Vocabulary', topic: 'Speaking skills', title: 'Priya Finds Her Voice',
    text: 'Priya was nervous before her first debate, but her teacher encouraged her to be confident and articulate. She studied the topic carefully and prepared a persuasive argument about protecting our rivers. On stage, she spoke with remarkable clarity and paused to stress each point. Her opponent gave a vague and ambiguous reply, while Priya supported every claim with evidence. When the judges announced the results, her perseverance had paid off. She realised that eloquence is not a gift for a lucky few. It is a skill that grows stronger every single time we practise speaking aloud.',
    quiz: [
      { q: L("What was Priya's argument about?", 'प्रिया का तर्क किस बारे में था?', 'ಪ್ರಿಯಾಳ ವಾದ ಯಾವುದರ ಬಗ್ಗೆ ಇತ್ತು?', 'பிரியாவின் வாதம் எதைப் பற்றியது?', 'প্রিয়ার যুক্তি কী নিয়ে ছিল?'),
        options: [L('Banning homework', 'होमवर्क पर रोक', 'ಮನೆಗೆಲಸ ನಿಷೇಧ', 'வீட்டுப்பாடத் தடை', 'বাড়ির কাজ নিষিদ্ধ করা'), L('Protecting our rivers', 'हमारी नदियों की रक्षा', 'ನಮ್ಮ ನದಿಗಳ ರಕ್ಷಣೆ', 'நம் நதிகளைப் பாதுகாத்தல்', 'আমাদের নদী রক্ষা'), L('Building more malls', 'और मॉल बनाना', 'ಇನ್ನಷ್ಟು ಮಾಲ್ ನಿರ್ಮಾಣ', 'மேலும் மால்கள் கட்டுதல்', 'আরও শপিং মল তৈরি')],
        answer: 1, why: 'Her persuasive argument was about protecting our rivers.' },
      { q: L('According to the passage, eloquence is…', 'गद्यांश के अनुसार वाक्पटुता क्या है?', 'ಪಠ್ಯಭಾಗದ ಪ್ರಕಾರ ವಾಕ್ಚಾತುರ್ಯ ಎಂದರೇನು?', 'பத்தியின்படி சொல்வன்மை என்பது என்ன?', 'অনুচ্ছেদ অনুযায়ী বাগ্মিতা কী?'),
        options: [L('A gift for a lucky few', 'कुछ भाग्यशाली लोगों का उपहार', 'ಕೆಲವೇ ಅದೃಷ್ಟವಂತರ ಉಡುಗೊರೆ', 'சில அதிர்ஷ்டசாலிகளின் வரம்', 'কয়েকজন ভাগ্যবানের উপহার'), L('Not useful in debates', 'वाद-विवाद में बेकार', 'ಚರ್ಚೆಯಲ್ಲಿ ಉಪಯೋಗವಿಲ್ಲ', 'விவாதத்தில் பயனற்றது', 'বিতর্কে অকেজো'), L('A skill that grows with practice', 'अभ्यास से बढ़ने वाला कौशल', 'ಅಭ್ಯಾಸದಿಂದ ಬೆಳೆಯುವ ಕೌಶಲ', 'பயிற்சியால் வளரும் திறன்', 'অনুশীলনে বাড়ে এমন দক্ষতা')],
        answer: 2, why: 'Eloquence grows stronger every time we practise speaking aloud.' },
    ],
  },

  // ── Read in your own language (mother-tongue reading fluency) ──────────────
  {
    id: 'hi-ped', lang: 'hi', band: 'bharat', grade: 'कक्षा 3', subject: 'पर्यावरण', topic: 'EVS · trees', title: 'पेड़ हमारे दोस्त',
    text: 'पेड़ हमारे सबसे अच्छे दोस्त हैं। वे हमें छाया, फल और लकड़ी देते हैं। पेड़ों की पत्तियाँ हवा को साफ़ करती हैं और हमें ताज़ी ऑक्सीजन देती हैं। पक्षी पेड़ों पर अपने घोंसले बनाते हैं। गर्मी के दिनों में गाँव के बच्चे बरगद के नीचे खेलते हैं। हमें हर साल कम से कम एक पेड़ ज़रूर लगाना चाहिए।',
    quiz: [
      { q: { hi: 'पक्षी पेड़ों पर क्या बनाते हैं?', en: 'What do birds build on trees?' },
        options: [{ hi: 'घोंसले', en: 'Nests' }, { hi: 'घर की छत', en: 'Roofs' }, { hi: 'सड़कें', en: 'Roads' }], answer: 0, why: 'पक्षी पेड़ों पर अपने घोंसले बनाते हैं। (Birds build their nests on trees.)' },
      { q: { hi: 'बच्चे किस पेड़ के नीचे खेलते हैं?', en: 'Under which tree do the children play?' },
        options: [{ hi: 'आम', en: 'Mango' }, { hi: 'बरगद', en: 'Banyan' }, { hi: 'नीम', en: 'Neem' }], answer: 1, why: 'गाँव के बच्चे बरगद के नीचे खेलते हैं। (They play under the banyan.)' },
    ],
  },
  {
    id: 'hi-chand', lang: 'hi', band: 'bharat', grade: 'कक्षा 5', subject: 'विज्ञान', topic: 'Science · the Moon', title: 'चाँद की कलाएँ',
    text: 'चाँद अपनी रोशनी से नहीं चमकता, बल्कि सूरज की रोशनी को परावर्तित करता है। जैसे-जैसे चाँद धरती के चारों ओर घूमता है, हमें उसका चमकता हिस्सा घटता-बढ़ता दिखाई देता है। इन बदलते रूपों को चाँद की कलाएँ कहते हैं। पूर्णिमा पर पूरा चाँद दिखता है और अमावस्या पर चाँद दिखाई नहीं देता।',
    quiz: [
      { q: { hi: 'चाँद किसकी रोशनी से चमकता है?', en: 'Whose light makes the Moon shine?' },
        options: [{ hi: 'अपनी रोशनी से', en: 'Its own light' }, { hi: 'सूरज की रोशनी से', en: "The Sun's light" }, { hi: 'तारों की रोशनी से', en: "The stars' light" }],
        kw: [{}, { hi: ['सूरज', 'सूर्य'], en: ['sun'] }, {}], answer: 1, why: 'चाँद सूरज की रोशनी को परावर्तित करता है। (It reflects sunlight.)' },
      { q: { hi: 'अमावस्या पर क्या होता है?', en: 'What happens on Amavasya (new moon)?' },
        options: [{ hi: 'पूरा चाँद दिखता है', en: 'The full Moon is seen' }, { hi: 'चाँद दिखाई नहीं देता', en: 'The Moon is not seen' }, { hi: 'दो चाँद दिखते हैं', en: 'Two Moons are seen' }], answer: 1, why: 'अमावस्या पर चाँद दिखाई नहीं देता। (On new moon, the Moon is not visible.)' },
    ],
  },
  {
    id: 'kn-neeru', lang: 'kn', band: 'bharat', grade: 'ತರಗತಿ 4', subject: 'ಪರಿಸರ ಅಧ್ಯಯನ', topic: 'EVS · saving water', title: 'ನೀರಿನ ಉಳಿತಾಯ',
    text: 'ನೀರು ನಮ್ಮ ಜೀವನಕ್ಕೆ ಬಹಳ ಮುಖ್ಯ. ನಾವು ಕುಡಿಯಲು, ಅಡುಗೆ ಮಾಡಲು ಮತ್ತು ಸ್ನಾನ ಮಾಡಲು ನೀರನ್ನು ಬಳಸುತ್ತೇವೆ. ಹಲ್ಲು ಉಜ್ಜುವಾಗ ನಲ್ಲಿಯನ್ನು ಮುಚ್ಚಬೇಕು. ಮಳೆನೀರನ್ನು ಸಂಗ್ರಹಿಸಿದರೆ ಬೇಸಿಗೆಯಲ್ಲಿ ನೀರಿನ ಕೊರತೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ. ಪ್ರತಿಯೊಂದು ಹನಿ ನೀರೂ ಅಮೂಲ್ಯ. ನಾವೆಲ್ಲರೂ ಸೇರಿ ನೀರನ್ನು ಉಳಿಸೋಣ.',
    quiz: [
      { q: { kn: 'ಹಲ್ಲು ಉಜ್ಜುವಾಗ ಏನು ಮಾಡಬೇಕು?', en: 'What should we do while brushing our teeth?' },
        options: [{ kn: 'ನಲ್ಲಿಯನ್ನು ಮುಚ್ಚಬೇಕು', en: 'Turn off the tap' }, { kn: 'ನಲ್ಲಿಯನ್ನು ತೆರೆದಿಡಬೇಕು', en: 'Leave the tap open' }, { kn: 'ಹಾಡು ಹಾಡಬೇಕು', en: 'Sing a song' }], answer: 0, why: 'ಹಲ್ಲು ಉಜ್ಜುವಾಗ ನಲ್ಲಿಯನ್ನು ಮುಚ್ಚಬೇಕು. (Close the tap while brushing.)' },
      { q: { kn: 'ಮಳೆನೀರನ್ನು ಸಂಗ್ರಹಿಸಿದರೆ ಏನಾಗುತ್ತದೆ?', en: 'What happens if we collect rainwater?' },
        options: [{ kn: 'ಮಳೆ ನಿಲ್ಲುತ್ತದೆ', en: 'The rain stops' }, { kn: 'ಬೇಸಿಗೆಯಲ್ಲಿ ನೀರಿನ ಕೊರತೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ', en: 'Less water shortage in summer' }, { kn: 'ನದಿಗಳು ಒಣಗುತ್ತವೆ', en: 'Rivers dry up' }], answer: 1, why: 'ಬೇಸಿಗೆಯಲ್ಲಿ ನೀರಿನ ಕೊರತೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ. (Summer water shortage reduces.)' },
    ],
  },
  {
    id: 'ta-thenee', lang: 'ta', band: 'bharat', grade: 'வகுப்பு 4', subject: 'சூழ்நிலையியல்', topic: 'EVS · honeybees', title: 'தேனீக்கள்',
    text: 'தேனீக்கள் சிறிய ஆனால் மிகவும் உழைப்பாளியான பூச்சிகள். அவை பூக்களிலிருந்து பூந்தேனைச் சேகரித்துக் கூட்டில் தேனாக மாற்றுகின்றன. ஒரு பூவிலிருந்து இன்னொரு பூவுக்குப் பறக்கும்போது அவை மகரந்தத்தையும் எடுத்துச் செல்கின்றன. இதனால் செடிகளில் காய்களும் பழங்களும் உருவாகின்றன. தேனீக்கள் இல்லையென்றால் நமக்கு உணவு கிடைப்பது கடினமாகிவிடும்.',
    quiz: [
      { q: { ta: 'தேனீக்கள் பூக்களிலிருந்து எதைச் சேகரிக்கின்றன?', en: 'What do bees collect from flowers?' },
        options: [{ ta: 'இலைகள்', en: 'Leaves' }, { ta: 'பூந்தேன்', en: 'Nectar' }, { ta: 'மண்', en: 'Soil' }], kw: [{}, { ta: ['பூந்தேன்', 'தேன்', 'பூந்தேனை'] }, {}], answer: 1, why: 'தேனீக்கள் பூந்தேனைச் சேகரிக்கின்றன. (Bees collect nectar.)' },
      { q: { ta: 'தேனீக்கள் இல்லையென்றால் என்ன ஆகும்?', en: 'What would happen without bees?' },
        options: [{ ta: 'உணவு கிடைப்பது கடினமாகும்', en: 'Food becomes hard to get' }, { ta: 'மழை அதிகமாகும்', en: 'More rain falls' }, { ta: 'பூக்கள் பெரிதாகும்', en: 'Flowers grow bigger' }], answer: 0, why: 'நமக்கு உணவு கிடைப்பது கடினமாகிவிடும். (Food would become hard to get.)' },
    ],
  },
  {
    id: 'bn-nodi', lang: 'bn', band: 'bharat', grade: 'চতুর্থ শ্রেণি', subject: 'পরিবেশ', topic: 'EVS · rivers', title: 'নদীর গল্প',
    text: 'পাহাড়ের বরফ গলে ছোট ছোট ঝরনা তৈরি হয়। অনেক ঝরনা মিলে একটি নদী জন্ম নেয়। নদী মাঠ, গ্রাম আর শহরের পাশ দিয়ে বয়ে চলে। কৃষকেরা নদীর জল দিয়ে খেতে সেচ দেন। শেষে নদী গিয়ে সমুদ্রে মেশে। আমাদের উচিত নদীকে পরিষ্কার রাখা।',
    quiz: [
      { q: { bn: 'নদী শেষে কোথায় গিয়ে মেশে?', en: 'Where does the river finally go?' },
        options: [{ bn: 'পাহাড়ে', en: 'Into the mountains' }, { bn: 'পুকুরে', en: 'Into a pond' }, { bn: 'সমুদ্রে', en: 'Into the sea' }], kw: [{}, {}, { bn: ['সমুদ্র', 'সাগর'] }], answer: 2, why: 'শেষে নদী গিয়ে সমুদ্রে মেশে। (The river meets the sea.)' },
      { q: { bn: 'কৃষকেরা নদীর জল দিয়ে কী করেন?', en: 'What do farmers do with river water?' },
        options: [{ bn: 'খেতে সেচ দেন', en: 'Water their fields' }, { bn: 'নৌকা বানান', en: 'Build boats' }, { bn: 'বরফ তৈরি করেন', en: 'Make ice' }], kw: [{ bn: ['সেচ', 'খেতে'] }, {}, {}], answer: 0, why: 'কৃষকেরা খেতে সেচ দেন। (Farmers irrigate their fields.)' },
    ],
  },
  {
    id: 'mr-paus', lang: 'mr', band: 'bharat', grade: 'इयत्ता ३', subject: 'परिसर अभ्यास', topic: 'EVS · the monsoon', title: 'पावसाळा',
    text: 'पावसाळ्यात आकाशात काळे ढग जमा होतात. विजा चमकतात आणि जोरदार पाऊस पडतो. शेतकरी आनंदाने शेतात पेरणी करतात. नद्या आणि तलाव पाण्याने भरून जातात. झाडांना नवी हिरवी पाने येतात. मुले कागदाच्या होड्या करून पाण्यात सोडतात. पाऊस आपल्याला पिण्यासाठी आणि शेतीसाठी पाणी देतो.',
    quiz: [
      { q: { mr: 'पावसाळ्यात शेतकरी काय करतात?', en: 'What do farmers do in the monsoon?' },
        options: [{ mr: 'पेरणी करतात', en: 'They sow seeds' }, { mr: 'पतंग उडवतात', en: 'They fly kites' }, { mr: 'शाळेत जातात', en: 'They go to school' }], kw: [{ mr: ['पेरणी'] }, {}, {}], answer: 0, why: 'शेतकरी आनंदाने शेतात पेरणी करतात. (Farmers happily sow their fields.)' },
      { q: { mr: 'मुले पाण्यात काय सोडतात?', en: 'What do the children float on the water?' },
        options: [{ mr: 'फुगे', en: 'Balloons' }, { mr: 'कागदाच्या होड्या', en: 'Paper boats' }, { mr: 'दगड', en: 'Stones' }], kw: [{}, { mr: ['होड्या', 'होडी'] }, {}], answer: 1, why: 'मुले कागदाच्या होड्या पाण्यात सोडतात. (Children float paper boats.)' },
    ],
  },
  {
    id: 'te-adavi', lang: 'te', band: 'bharat', grade: 'తరగతి 4', subject: 'పరిసరాల విజ్ఞానం', topic: 'EVS · forests', title: 'మన అడవులు',
    text: 'అడవిలో ఎన్నో రకాల చెట్లు ఉంటాయి. పులులు, ఏనుగులు, జింకలు అక్కడ నివసిస్తాయి. పక్షులు చెట్ల కొమ్మలపై గూళ్ళు కట్టుకుంటాయి. అడవి మనకు కలప, తేనె, ఔషధ మొక్కలను ఇస్తుంది. చెట్లు వర్షం కురవడానికి సహాయం చేస్తాయి. అందుకే మనం అడవులను కాపాడాలి.',
    quiz: [
      { q: { te: 'పక్షులు గూళ్ళు ఎక్కడ కట్టుకుంటాయి?', en: 'Where do birds build their nests?' },
        options: [{ te: 'చెట్ల కొమ్మలపై', en: 'On tree branches' }, { te: 'నీటిలో', en: 'In the water' }, { te: 'రోడ్డు మీద', en: 'On the road' }], kw: [{ te: ['కొమ్మలపై', 'కొమ్మల'] }, {}, {}], answer: 0, why: 'పక్షులు చెట్ల కొమ్మలపై గూళ్ళు కట్టుకుంటాయి. (Birds build nests on branches.)' },
      { q: { te: 'అడవి మనకు ఏమి ఇస్తుంది?', en: 'What does the forest give us?' },
        options: [{ te: 'ప్లాస్టిక్', en: 'Plastic' }, { te: 'కలప, తేనె', en: 'Wood and honey' }, { te: 'రాళ్ళు', en: 'Stones' }], kw: [{}, { te: ['కలప', 'తేనె'] }, {}], answer: 1, why: 'అడవి మనకు కలప, తేనె, ఔషధ మొక్కలను ఇస్తుంది. (Wood, honey and medicinal plants.)' },
    ],
  },
  {
    id: 'gu-surya', lang: 'gu', band: 'bharat', grade: 'ધોરણ 4', subject: 'પર્યાવરણ', topic: 'Science · the Sun', title: 'આપણો સૂર્ય',
    text: 'સૂર્ય એક મોટો તારો છે. તે આપણને પ્રકાશ અને ગરમી આપે છે. છોડ સૂર્યપ્રકાશની મદદથી પોતાનો ખોરાક બનાવે છે. સૂર્ય પૂર્વ દિશામાં ઊગે છે અને પશ્ચિમ દિશામાં આથમે છે. સૂર્ય વિના પૃથ્વી પર જીવન શક્ય નથી.',
    quiz: [
      { q: { gu: 'સૂર્ય કઈ દિશામાં ઊગે છે?', en: 'In which direction does the Sun rise?' },
        options: [{ gu: 'પશ્ચિમ', en: 'West' }, { gu: 'પૂર્વ', en: 'East' }, { gu: 'ઉત્તર', en: 'North' }], answer: 1, why: 'સૂર્ય પૂર્વ દિશામાં ઊગે છે. (The Sun rises in the east.)' },
      { q: { gu: 'છોડ સૂર્યપ્રકાશની મદદથી શું બનાવે છે?', en: 'What do plants make with the help of sunlight?' },
        options: [{ gu: 'પોતાનો ખોરાક', en: 'Their own food' }, { gu: 'પથ્થર', en: 'Stones' }, { gu: 'વાદળ', en: 'Clouds' }], kw: [{ gu: ['ખોરાક'] }, {}, {}], answer: 0, why: 'છોડ પોતાનો ખોરાક બનાવે છે. (Plants make their own food.)' },
    ],
  },
];

// Tricky words for the mother-tongue passages: syllables + a simpler meaning.
export const NATIVE_DICT = {
  'पेरणी': { syll: 'पेर·णी', m: { native: 'शेतात बी पेरणे', en: 'sowing seeds' } },
  'होड्या': { syll: 'हो·ड्या', m: { native: 'लहान नावा', en: 'boats' } },
  'ఔషధ': { syll: 'ఔ·ష·ధ', m: { native: 'మందుల', en: 'medicinal' } },
  'కాపాడాలి': { syll: 'కా·పా·డా·లి', m: { native: 'రక్షించాలి', en: 'must protect' } },
  'સૂર્યપ્રકાશની': { syll: 'સૂર્·ય·પ્ર·કા·શ·ની', m: { native: 'સૂરજના અજવાળાની', en: "sunlight's" } },
  'આથમે': { syll: 'આ·થ·મે', m: { native: 'ડૂબે', en: 'sets' } },
  'घोंसले': { syll: 'घों·स·ले', m: { native: 'पक्षियों का घर', en: 'nests' } },
  'बरगद': { syll: 'बर·गद', m: { native: 'एक बड़ा छायादार पेड़', en: 'banyan tree' } },
  'ऑक्सीजन': { syll: 'ऑक्·सी·जन', m: { native: 'साँस लेने वाली गैस', en: 'oxygen' } },
  'परावर्तित': { syll: 'प·रा·वर्·तित', m: { native: 'लौटाई गई (रोशनी)', en: 'reflected' } },
  'कलाएँ': { syll: 'क·ला·एँ', m: { native: 'चाँद के बदलते रूप', en: 'phases of the Moon' } },
  'पूर्णिमा': { syll: 'पूर्·णि·मा', m: { native: 'जिस रात पूरा चाँद दिखे', en: 'full-moon night' } },
  'अमावस्या': { syll: 'अ·मा·वस्·या', m: { native: 'जिस रात चाँद न दिखे', en: 'new-moon night' } },
  'ಸಂಗ್ರಹಿಸಿದರೆ': { syll: 'ಸಂ·ಗ್ರ·ಹಿ·ಸಿ·ದ·ರೆ', m: { native: 'ಕೂಡಿಟ್ಟರೆ', en: 'if we collect' } },
  'ಕೊರತೆ': { syll: 'ಕೊ·ರ·ತೆ', m: { native: 'ಸಾಕಷ್ಟು ಇಲ್ಲದಿರುವುದು', en: 'shortage' } },
  'ಅಮೂಲ್ಯ': { syll: 'ಅ·ಮೂ·ಲ್ಯ', m: { native: 'ಬೆಲೆ ಕಟ್ಟಲಾಗದ', en: 'precious' } },
  'உழைப்பாளியான': { syll: 'உ·ழைப்·பா·ளி·யா·ன', m: { native: 'கடுமையாக உழைக்கும்', en: 'hard-working' } },
  'பூந்தேனைச்': { syll: 'பூந்·தே·னைச்', m: { native: 'பூவில் உள்ள இனிப்புச் சாறு', en: 'nectar' } },
  'மகரந்தத்தையும்': { syll: 'ம·க·ரந்·தத்·தை·யும்', m: { native: 'பூவின் நுண்ணிய தூள்', en: 'pollen too' } },
  'ঝরনা': { syll: 'ঝর·না', m: { native: 'পাহাড় থেকে নামা জলধারা', en: 'mountain streams' } },
  'সেচ': { syll: 'সেচ', m: { native: 'খেতে জল দেওয়া', en: 'irrigation' } },
  'সমুদ্রে': { syll: 'স·মুদ্·রে', m: { native: 'সাগরে', en: 'into the sea' } },
};

export const NCERT_LINKS = [
  { label: 'NCERT e-textbooks (all classes)', href: 'https://ncert.nic.in/textbook.php' },
  { label: 'DIKSHA', href: 'https://diksha.gov.in/' },
];
