import type { Lang, PinPreset, TrackKey } from '../types/civic';

export const PINS: PinPreset[] = [
  {
    pin: '825107',
    en: '825107 · Ward 04, Isri Bazar, Giridih, Jharkhand',
    hi: '825107 · वार्ड 04, इसरी बाज़ार, गिरिडीह, झारखंड',
  },
  {
    pin: 'ALL',
    en: 'All-India Priority Hotspots',
    hi: 'अखिल भारतीय प्राथमिकता हॉटस्पॉट',
  },
  {
    pin: '110001',
    en: '110001 · Connaught Place / Central Delhi',
    hi: '110001 · कनॉट प्लेस / मध्य दिल्ली',
  },
  {
    pin: '400001',
    en: '400001 · Fort / South Mumbai, Maharashtra',
    hi: '400001 · फोर्ट / दक्षिण मुंबई, महाराष्ट्र',
  },
  {
    pin: '560001',
    en: '560001 · Bengaluru Central, Karnataka',
    hi: '560001 · बेंगलुरु मध्य, कर्नाटक',
  },
  {
    pin: '700001',
    en: '700001 · BBD Bagh / Kolkata, West Bengal',
    hi: '700001 · बीबीडी बाग़ / कोलकाता, पश्चिम बंगाल',
  },
  {
    pin: 'CUSTOM',
    en: '+ Enter any 6-digit PIN code...',
    hi: '+ कोई अन्य 6-अंकीय पिन कोड दर्ज करें...',
  },
];

export interface CategoryItem {
  k: string;
  hi: string;
  t: TrackKey;
}

export const CATS: CategoryItem[] = [
  { k: 'Missed pickup', hi: 'कचरा गाड़ी नहीं आई', t: 'pickup' },
  { k: 'Overflowing bins', hi: 'कूड़ेदान ओवरफ़्लो', t: 'bins' },
  { k: 'Illegal dumping', hi: 'अवैध कचरा फेंकना', t: 'bins' },
  { k: 'Burning waste', hi: 'कचरा जलाना', t: 'bins' },
  { k: 'Clogged drain', hi: 'बंद नाली', t: 'drains' },
  { k: 'Waterlogging', hi: 'जलभराव', t: 'drains' },
  { k: 'No segregation', hi: 'कचरा अलग न करना', t: 'seg' },
];

export const CT: Record<string, TrackKey> = {};
export const CAT_HI: Record<string, string> = {};
CATS.forEach((c) => {
  CT[c.k] = c.t;
  CT[c.hi] = c.t;
  CAT_HI[c.k] = c.hi;
});

export const IMPACTS: Array<{ k: string; hi: string }> = [
  { k: 'Health/Smoke', hi: 'स्वास्थ्य / धुआँ' },
  { k: 'School Route', hi: 'स्कूल मार्ग' },
  { k: 'Drainage', hi: 'नाली / जल निकासी' },
  { k: 'Market Hygiene', hi: 'बाज़ार स्वच्छता' },
];

export const IMP_HI: Record<string, string> = {};
IMPACTS.forEach((x) => {
  IMP_HI[x.k] = x.hi;
});

export interface BilingualQuestion {
  q: Record<Lang, string>;
  o: Record<Lang, string[]>;
}

export interface SurveyQuestionWithFollowup extends BilingualQuestion {
  fu: BilingualQuestion;
}

export interface SurveyTrackConfig {
  ic: string;
  col: string;
  n: Record<Lang, string>;
  qs: SurveyQuestionWithFollowup[];
  ok: BilingualQuestion;
}

export const T: Record<TrackKey, SurveyTrackConfig> = {
  pickup: {
    ic: '🚛',
    col: '#166a4d',
    n: {
      en: 'Garbage Pickup & Truck Timing',
      hi: 'कचरा गाड़ी और पिकअप समय',
    },
    qs: [
      {
        q: {
          en: 'How often does the garbage truck come?',
          hi: 'कचरा गाड़ी कितनी बार आती है?',
        },
        o: {
          en: ['Daily', '3–4 times a week', '1–2 times a week', 'Rarely or never'],
          hi: ['रोज़ाना', 'हफ़्ते में 3–4 बार', 'हफ़्ते में 1–2 बार', 'बहुत कम या कभी नहीं'],
        },
        fu: {
          q: {
            en: 'Which days are usually missed?',
            hi: 'आमतौर पर किस दिन गाड़ी नहीं आती?',
          },
          o: {
            en: ['Weekdays', 'Weekends', 'Random days', 'Most days'],
            hi: ['कार्यदिवस (सोम–शुक्र)', 'शनिवार–रविवार', 'कोई तय दिन नहीं', 'ज़्यादातर दिन'],
          },
        },
      },
      {
        q: {
          en: 'Is pickup on time?',
          hi: 'क्या गाड़ी तय समय पर आती है?',
        },
        o: {
          en: ['Always on time', 'Often a bit late', 'Very late', 'Often missed'],
          hi: ['हमेशा समय पर', 'अक्सर थोड़ी देर से', 'बहुत देर से', 'अक्सर छूट जाती है'],
        },
        fu: {
          q: {
            en: 'How late is the truck usually?',
            hi: 'गाड़ी आमतौर पर कितनी देर से आती है?',
          },
          o: {
            en: ['1–2 hours', 'Half a day', 'Next day', 'It never comes'],
            hi: ['1–2 घंटे', 'आधा दिन', 'अगले दिन', 'आती ही नहीं'],
          },
        },
      },
      {
        q: {
          en: 'How is waste collected from you?',
          hi: 'आपके घर से कचरा कैसे उठाया जाता है?',
        },
        o: {
          en: ['Door to door', 'Whistle at the gate', 'I carry it to a point', 'No collection near me'],
          hi: [
            'घर के दरवाज़े से',
            'गेट पर सीटी/हॉर्न से',
            'खुद कूड़ा पॉइंट तक ले जाना पड़ता है',
            'आस-पास कोई कलेक्शन नहीं',
          ],
        },
        fu: {
          q: {
            en: 'How far do you walk to dump it?',
            hi: 'कचरा फेंकने के लिए कितनी दूर चलना पड़ता है?',
          },
          o: {
            en: ['Under 100 m', '100–300 m', 'Over 300 m', 'I dump it on the roadside'],
            hi: ['100 मीटर से कम', '100–300 मीटर', '300 मीटर से ज़्यादा', 'सड़क किनारे डालना पड़ता है'],
          },
        },
      },
    ],
    ok: {
      q: {
        en: 'What one change would help most?',
        hi: 'कौन-सा एक बदलाव सबसे ज़्यादा मदद करेगा?',
      },
      o: {
        en: ['Fixed timings', 'WhatsApp alerts', 'More trucks', 'Nothing, it’s fine'],
        hi: ['तय समय', 'WhatsApp अलर्ट', 'ज़्यादा गाड़ियाँ', 'कुछ नहीं, सब ठीक है'],
      },
    },
  },
  bins: {
    ic: '🗑️',
    col: '#d98c00',
    n: {
      en: 'Overflowing Bins & Illegal Dumping',
      hi: 'ओवरफ़्लो कूड़ेदान और अवैध डंपिंग',
    },
    qs: [
      {
        q: {
          en: 'How full are public bins near you?',
          hi: 'आपके आस-पास के सार्वजनिक कूड़ेदान कितने भरे रहते हैं?',
        },
        o: {
          en: ['Mostly empty', 'Half full', 'Full', 'Overflowing'],
          hi: ['ज़्यादातर खाली', 'आधे भरे', 'पूरे भरे', 'बाहर बिखरा (ओवरफ़्लो)'],
        },
        fu: {
          q: {
            en: 'How often are they emptied?',
            hi: 'इन्हें कितनी बार खाली किया जाता है?',
          },
          o: {
            en: ['Daily', 'Every 2–3 days', 'Weekly', 'Rarely'],
            hi: ['रोज़ाना', 'हर 2–3 दिन में', 'हफ़्ते में एक बार', 'बहुत कम'],
          },
        },
      },
      {
        q: {
          en: 'Do you see waste dumped on plots or roadsides?',
          hi: 'क्या खाली प्लॉट या सड़क किनारे कचरा पड़ा दिखता है?',
        },
        o: {
          en: ['Never', 'Sometimes', 'Often', 'Daily'],
          hi: ['कभी नहीं', 'कभी-कभी', 'अक्सर', 'रोज़ाना'],
        },
        fu: {
          q: {
            en: 'What is mostly dumped?',
            hi: 'वहाँ ज़्यादातर क्या फेंका जाता है?',
          },
          o: {
            en: ['Household waste', 'Construction debris', 'Garden waste', 'Commercial waste'],
            hi: ['घरेलू कचरा', 'निर्माण का मलबा', 'पेड़-पौधों का कचरा', 'दुकान/बाज़ार का कचरा'],
          },
        },
      },
      {
        q: {
          en: 'How soon is dumped waste cleared?',
          hi: 'फेंका हुआ कचरा कितनी जल्दी साफ़ होता है?',
        },
        o: {
          en: ['Within a day', 'Within a week', 'After weeks', 'Never'],
          hi: ['एक दिन के अंदर', 'एक हफ़्ते में', 'हफ़्तों बाद', 'कभी नहीं'],
        },
        fu: {
          q: {
            en: 'Where is the worst spot?',
            hi: 'सबसे ख़राब जगह कौन-सी है?',
          },
          o: {
            en: ['Near the market', 'Near a school or temple', 'Empty plot', 'Roadside corner'],
            hi: ['बाज़ार के पास', 'स्कूल या मंदिर के पास', 'खाली प्लॉट', 'सड़क का कोना'],
          },
        },
      },
    ],
    ok: {
      q: {
        en: 'What would help most?',
        hi: 'सबसे ज़्यादा क्या मददगार होगा?',
      },
      o: {
        en: ['More bins', 'Cameras and fines', 'Faster clearing', 'Awareness drive'],
        hi: ['ज़्यादा कूड़ेदान', 'कैमरे और जुर्माना', 'तेज़ी से सफ़ाई', 'जागरूकता अभियान'],
      },
    },
  },
  drains: {
    ic: '🌧️',
    col: '#b83b21',
    n: {
      en: 'Clogged Drains & Waterlogging',
      hi: 'बंद नालियाँ और जलभराव',
    },
    qs: [
      {
        q: {
          en: 'Are drains near you clogged?',
          hi: 'क्या आपके आस-पास की नालियाँ बंद हैं?',
        },
        o: {
          en: ['Clear', 'Slightly blocked', 'Often blocked', 'Always blocked'],
          hi: ['साफ़ हैं', 'थोड़ी रुकी हैं', 'अक्सर बंद रहती हैं', 'हमेशा बंद रहती हैं'],
        },
        fu: {
          q: {
            en: 'What blocks them most?',
            hi: 'नालियों में सबसे ज़्यादा क्या फँसता है?',
          },
          o: {
            en: ['Plastic', 'Food waste', 'Silt and mud', 'Construction debris'],
            hi: ['प्लास्टिक', 'खाना/गीला कचरा', 'गाद और मिट्टी', 'निर्माण का मलबा'],
          },
        },
      },
      {
        q: {
          en: 'Does water collect after rain?',
          hi: 'क्या बारिश के बाद पानी भर जाता है?',
        },
        o: {
          en: ['Never', 'Under an hour', 'Several hours', 'A day or more'],
          hi: ['कभी नहीं', 'एक घंटे से कम', 'कई घंटों तक', 'एक दिन या उससे ज़्यादा'],
        },
        fu: {
          q: {
            en: 'Where does water collect?',
            hi: 'पानी कहाँ भरता है?',
          },
          o: {
            en: ['Main road', 'Inside lanes', 'Near house gates', 'Open plots'],
            hi: ['मुख्य सड़क पर', 'गलियों के अंदर', 'घरों के गेट के पास', 'खाली प्लॉट में'],
          },
        },
      },
      {
        q: {
          en: 'When were drains last cleaned?',
          hi: 'नालियों की पिछली सफ़ाई कब हुई थी?',
        },
        o: {
          en: ['This month', 'A few months ago', 'Over a year ago', 'Don’t remember'],
          hi: ['इसी महीने', 'कुछ महीने पहले', 'एक साल से ज़्यादा पहले', 'याद नहीं'],
        },
        fu: {
          q: {
            en: 'Was it done before the monsoon?',
            hi: 'क्या मानसून से पहले सफ़ाई हुई थी?',
          },
          o: {
            en: ['Yes', 'Partly', 'No', 'Not sure'],
            hi: ['हाँ', 'आधी-अधूरी', 'नहीं', 'पता नहीं'],
          },
        },
      },
    ],
    ok: {
      q: {
        en: 'What would help most?',
        hi: 'सबसे ज़्यादा क्या मदद करेगा?',
      },
      o: {
        en: ['Pre-monsoon cleaning', 'Covered drains', 'Fines for dumping', 'Regular inspections'],
        hi: ['मानसून से पहले सफ़ाई', 'ढकी हुई नालियाँ', 'कचरा डालने पर जुर्माना', 'नियमित निरीक्षण'],
      },
    },
  },
  seg: {
    ic: '♻️',
    col: '#1e5999',
    n: {
      en: 'Waste Segregation & Recycling',
      hi: 'कचरा पृथक्करण और रीसाइक्लिंग',
    },
    qs: [
      {
        q: {
          en: 'Do you separate wet and dry waste at home?',
          hi: 'क्या आप घर पर गीला और सूखा कचरा अलग रखते हैं?',
        },
        o: {
          en: ['Yes, always', 'Sometimes', 'Rarely', 'Never'],
          hi: ['हाँ, हमेशा', 'कभी-कभी', 'बहुत कम', 'कभी नहीं'],
        },
        fu: {
          q: {
            en: 'What stops you?',
            hi: 'अलग रखने में क्या दिक्कत आती है?',
          },
          o: {
            en: ['No separate bins', 'Collector mixes it', 'Don’t know how', 'No time'],
            hi: ['अलग डस्टबिन नहीं हैं', 'सफ़ाईकर्मी मिलाकर ले जाता है', 'तरीका नहीं पता', 'समय नहीं मिलता'],
          },
        },
      },
      {
        q: {
          en: 'Does the collector take wet and dry separately?',
          hi: 'क्या कचरा लेने वाला गीला और सूखा अलग-अलग लेता है?',
        },
        o: {
          en: ['Yes, separately', 'Sometimes', 'One mixed lift', 'Don’t know'],
          hi: ['हाँ, अलग-अलग', 'कभी-कभी', 'एक साथ मिलाकर', 'पता नहीं'],
        },
        fu: {
          q: {
            en: 'What do you see happening?',
            hi: 'अक्सर क्या होता दिखता है?',
          },
          o: {
            en: ['Both go in one truck', 'Only dry is taken', 'Only wet is taken', 'Crew refuses mixed waste'],
            hi: [
              'दोनों एक ही गाड़ी में डाल देते हैं',
              'सिर्फ़ सूखा लेते हैं',
              'सिर्फ़ गीला लेते हैं',
              'मिला कचरा लेने से मना करते हैं',
            ],
          },
        },
      },
      {
        q: {
          en: 'Can you reach recycling or composting?',
          hi: 'क्या आस-पास रीसाइक्लिंग या खाद बनाने की सुविधा है?',
        },
        o: {
          en: ['Yes, both', 'Only one', 'Not nearby', 'Didn’t know it exists'],
          hi: ['हाँ, दोनों हैं', 'सिर्फ़ एक है', 'आस-पास नहीं है', 'ऐसी सुविधा की जानकारी नहीं'],
        },
        fu: {
          q: {
            en: 'What would you use?',
            hi: 'आप इनमें से किसका उपयोग करना चाहेंगे?',
          },
          o: {
            en: ['Community compost', 'Dry-waste pickup', 'Local scrap dealer', 'Home compost kit'],
            hi: ['सामुदायिक कम्पोस्ट', 'सूखे कचरे का पिकअप', 'स्थानीय कबाड़ी', 'घर की कम्पोस्ट किट'],
          },
        },
      },
    ],
    ok: {
      q: {
        en: 'What would motivate you to segregate?',
        hi: 'कचरा अलग करने के लिए आपको क्या प्रेरित करेगा?',
      },
      o: {
        en: ['Free bins', 'Reminders', 'Rewards', 'Fines for others'],
        hi: ['मुफ़्त डस्टबिन', 'रिमाइंडर', 'प्रोत्साहन/इनाम', 'नियम तोड़ने पर जुर्माना'],
      },
    },
  },
};

export const FIX: Record<TrackKey, { en: [string, string]; hi: [string, string]; s: number }> = {
  pickup: {
    en: [
      'Publish street-wise truck timings and track vehicles by GPS',
      'Residents know when to expect the truck; supervisors catch skipped routes.',
    ],
    hi: [
      'गली के अनुसार गाड़ी का समय तय करें और GPS से ट्रैकिंग हो',
      'निवासियों को सही समय पता रहेगा और छूटे हुए रूट पकड़े जा सकेंगे।',
    ],
    s: 140000,
  },
  bins: {
    en: [
      'Add larger shared bins, a second lift at hotspots and cameras at dump spots',
      'Fewer emergency clean-ups and repeat complaints from the same places.',
    ],
    hi: [
      'बड़े कूड़ेदान लगाएँ, मुख्य जगहों पर दो बार उठाव और डंप पॉइंट पर कैमरे लगाएँ',
      'आपातकालीन सफ़ाई और एक ही जगह की बार-बार शिकायतें कम होंगी।',
    ],
    s: 180000,
  },
  drains: {
    en: [
      'Clear drains on a fixed pre-monsoon schedule',
      'Prevents waterlogging and far costlier emergency repairs.',
    ],
    hi: [
      'मानसून से पहले तय समय पर नालियों की पूरी सफ़ाई कराएँ',
      'जलभराव रुकेगा और महंगी आपातकालीन मरम्मत से बचाव होगा।',
    ],
    s: 110000,
  },
  seg: {
    en: [
      'Run a wet/dry segregation drive with separate collection timings',
      'Less landfill load and more compost and recyclables recovered.',
    ],
    hi: [
      'गीले और सूखे कचरे के लिए अलग समय और जागरूकता अभियान चलाएँ',
      'डंपिंग ग्राउंड का बोझ घटेगा और ज़्यादा खाद व रीसाइक्लिंग होगी।',
    ],
    s: 150000,
  },
};

export interface SwachhPlaybook {
  id: string;
  keys: string[];
  wiki: { en: string; hi: string };
  title: { en: string; hi: string };
  points: { en: string[]; hi: string[] };
}

export const SWACHH_PLAYBOOKS: SwachhPlaybook[] = [
  {
    id: 'segregation',
    keys: ['segregat', 'wet', 'dry', 'hazard', 'sort', 'bin', 'blue', 'green', 'कचरा अलग', 'गीला', 'सूखा', 'खतरनाक', 'कूड़ेदान', 'डस्टबिन'],
    wiki: { en: 'Waste_sorting', hi: 'कचरा_पृथक्करण' },
    title: {
      en: '3-Bin Segregation Playbook',
      hi: '3-बिन कचरा पृथक्करण गाइड',
    },
    points: {
      en: [
        'Green Bin (Wet): Kitchen peels, leftover food, garden leaves — turns into compost.',
        'Blue Bin (Dry): Clean plastic, paper, cardboard, metal, glass — goes to recyclers/kabadiwala.',
        'Red/Black (Domestic Hazardous): Batteries, expired medicines, diapers, sanitary pads, broken glass — wrap safely and hand over separately.',
      ],
      hi: [
        'हरा डिब्बा (गीला कचरा): सब्ज़ी-फल के छिलके, बचा खाना, पत्तियाँ — इससे खाद बनती है।',
        'नीला डिब्बा (सूखा कचरा): साफ़ प्लास्टिक, कागज़, गत्ता, धातु, काँच — रीसाइक्लिंग / कबाड़ी को दें।',
        'लाल/काला (खतरनाक कचरा): बैटरी, एक्सपायर्ड दवा, सैनिटरी पैड, टूटा काँच — अलग लपेटकर सुरक्षित दें।',
      ],
    },
  },
  {
    id: 'composting',
    keys: ['compost', 'khad', 'matka', 'organic', 'manure', 'खाद', 'कम्पोस्ट', 'मटका', 'जैविक'],
    wiki: { en: 'Composting', hi: 'कम्पोस्ट' },
    title: {
      en: 'Zero-Cost Home Composting (Matka Method)',
      hi: 'बिना खर्च घर पर खाद बनाना (मटका विधि)',
    },
    points: {
      en: [
        '1. Take an earthen pot or bucket with 4–5 small air holes.',
        '2. Layer wet kitchen scraps with equal dry leaves, cocopeat, or shredded cardboard (stops smell).',
        '3. Add 2 tbsp sour curd/buttermilk as starter; stir every 3–4 days.',
        '4. Ready dark crumbly compost in 35–45 days.',
      ],
      hi: [
        '1. एक मिट्टी का मटका या बाल्टी लें और हवा के लिए 4–5 छोटे छेद करें।',
        '2. गीले रसोई कचरे के साथ बराबर मात्रा में सूखे पत्ते या गत्ता/बुरादा मिलाएँ (इससे बदबू नहीं आती)।',
        '3. शुरुआत के लिए 2 चम्मच खट्टा दही/छाछ डालें और हर 3–4 दिन में पलटें।',
        '4. 35–45 दिन में बेहतरीन जैविक खाद तैयार।',
      ],
    },
  },
  {
    id: 'burning',
    keys: ['burn', 'smoke', 'fire', 'leaf', 'leaves', 'plastic burn', 'जलाना', 'धुआँ', 'आग', 'पत्ते जलाना'],
    wiki: { en: 'Open_burning_of_waste', hi: 'वायु_प्रदूषण' },
    title: {
      en: 'Safe Alternatives to Open Waste Burning',
      hi: 'कचरा जलाने के सुरक्षित विकल्प',
    },
    points: {
      en: [
        'Burning plastic or leaves releases toxic dioxins and PM2.5 causing asthma.',
        'Dry Leaves: Mulch around tree bases or mix into compost bins.',
        'Plastics & Wrappers: Bundle dry and send via dry-waste truck or local scrap collector.',
        'Report repeat burning hotspots immediately on CivicPulse.',
      ],
      hi: [
        'प्लास्टिक या पत्ते जलाने से ज़हरीला धुआँ और PM2.5 फैलता है।',
        'सूखे पत्ते: पेड़ों की जड़ों के पास बिछाएँ (मल्चिंग) या खाद में डालें।',
        'प्लास्टिक/रैपर: सूखा इकट्ठा कर सूखे कचरे की गाड़ी या कबाड़ी को दें।',
        'बार-बार कचरा जलाने वाली जगह की रिपोर्ट तुरंत CivicPulse पर करें।',
      ],
    },
  },
  {
    id: 'drains',
    keys: ['drain', 'monsoon', 'flood', 'waterlog', 'gutter', 'naali', 'plastic drain', 'नाली', 'जलभराव', 'मानसून', 'बारिश', 'नाला'],
    wiki: { en: 'Storm_drain', hi: 'वर्षा_जल_संचयन' },
    title: {
      en: 'Monsoon Drain Care & Waterlogging Prevention',
      hi: 'मानसून नाली देखभाल और जलभराव रोकथाम',
    },
    points: {
      en: [
        'Never sweep street dust, food scraps, or polythene into roadside drains.',
        'Keep a mesh/grate over home outlet pipes to trap hair and plastic.',
        'Request pre-monsoon desilting 3 weeks before rains via the CivicPulse Priority Survey.',
      ],
      hi: [
        'सड़क की धूल, बचा खाना या पॉलीथिन कभी नाली में न बहाएँ।',
        'घर के नाली पाइप पर जाली लगाएँ ताकि प्लास्टिक न फँसे।',
        'बारिश से 3 सप्ताह पहले CivicPulse पर नाली सफ़ाई की प्राथमिकता दर्ज कराएँ।',
      ],
    },
  },
  {
    id: 'conservation',
    keys: ['plastic', 'ewaste', 'e-waste', 'battery', 'recycle', 'water', 'conserv', 'tree', 'clean', 'swachh', 'hygiene', 'sanit', 'litter', 'प्लास्टिक', 'रीसाइकिल', 'जल', 'पानी', 'पेड़', 'सफ़ाई', 'स्वच्छ', 'प्रदूषण', 'बचाव'],
    wiki: { en: 'Swachh_Bharat_Mission', hi: 'स्वच्छ_भारत_अभियान' },
    title: {
      en: 'Community Conservation & Swachh Action',
      hi: 'सामुदायिक संरक्षण और स्वच्छ पहल',
    },
    points: {
      en: [
        'Carry a reusable cloth bag and steel bottle to cut single-use plastic by 80%.',
        'Harvest rooftop rainwater or reuse RO reject water for mopping and plants.',
        'Organize a 30-minute Sunday street-corner cleanup and tag Community Action Taken on CivicPulse.',
      ],
      hi: [
        'सिंगल-यूज़ प्लास्टिक 80% घटाने के लिए कपड़े का झोला और स्टील बोतल साथ रखें।',
        'छत के बारिश पानी को सहेजें और RO के बचे पानी से पोंछा या पौधों में सिंचाई करें।',
        'रविवार को 30 मिनट की मोहल्ला सफ़ाई कर CivicPulse पर सामुदायिक पहल टैग करें।',
      ],
    },
  },
];

export interface I18nDict {
  cloudLive: string;
  cloudSync: string;
  cloudErr: string;
  pinHdr: string;
  pinPh: string;
  placePh: string;
  pinGo: string;
  pinErr: string;
  projBtn: string;
  projEmpty: string;
  projAddHdr: string;
  projTitlePh: string;
  projTktPh: string;
  projSave: string;
  projStages: [string, string, string];
  projTarget: string;
  projNext: string;
  catAria: string;
  phPubLoc: string;
  phSecLoc: string;
  privNote: string;
  pubFallback: string;
  phTxt: string;
  addPhoto: string;
  chgPhoto: string;
  remPhoto: string;
  stamping: string;
  wmGpsEnc: string;
  beforeLbl: string;
  afterLbl: string;
  before: string;
  after: string;
  proof: string;
  postBtn: string;
  reportHdr: string;
  issuesHdr: string;
  offLbl: string;
  fAll: string;
  noMatch: string;
  loadingCloud: string;
  emptyTitle: string;
  emptySub: string;
  topSpot: string;
  shareWa: string;
  attachAfter: string;
  chgAfter: string;
  remAfter: string;
  editBtn: string;
  editTitle: string;
  saveEdit: string;
  cancelEdit: string;
  editSecHint: string;
  delBtn: string;
  delArm: string;
  deleted: string;
  postUpdated: string;
  flagBtn: string;
  flagged: string;
  alreadyFlag: string;
  quarHdr: string;
  quarEmpty: string;
  quarRestore: string;
  quarArch: string;
  cldHdr: string;
  cldSub: string;
  cldName: string;
  cldPreset: string;
  cldSave: string;
  cldSaved: string;
  volBtn: string;
  volDone: string;
  solBtn: string;
  solHdr: string;
  solImp: string;
  solFixPh: string;
  solPrevPh: string;
  solSub: string;
  solEmpty: string;
  solBad: string;
  solLen: string;
  solSaved: string;
  encMask: string;
  authLbl: string;
  unlockBtn: string;
  lockBtn: string;
  unlockedOk: string;
  badPass: string;
  unlockedMsg: string;
  lockedMsg: string;
  decLm: string;
  decGps: string;
  openMap: string;
  noGps: string;
  slaActive: string;
  slaBreach: string;
  slaRes: string;
  slaDone: string;
  slaDisp: string;
  piLbl: string;
  justNow: string;
  mAgo: string;
  hAgo: string;
  dAgo: string;
  errTxt: string;
  posted: string;
  stUpd: string;
  photoAdded: string;
  badImg: string;
  cloudErrMsg: string;
  cryptoErr: string;
  pollHdr: string;
  pollEmpty: string;
  pollVotes: string;
  pollVoted: string;
  pollNewHdr: string;
  pollQPh: string;
  pollOptPh: string;
  pollPub: string;
  pollNeed: string;
  pollSaved: string;
  swachhHdr: string;
  swachhSub: string;
  swachhPh: string;
  swachhGo: string;
  swachhGuard: string;
  swachhShare: string;
  swachhWiki: string;
  srvHdr: string;
  srvSub: string;
  resp1: string;
  respN: string;
  allTopics: string;
  aiFu: string;
  fuPos: string;
  fuNeg: string;
  subBtn: string;
  srvSaved: string;
  sumHdr: string;
  aiBusy: string;
  noData: string;
  noDataSub: string;
  urgTitle: string;
  urgWord: string;
  urgNote: string;
  bands: [string, string, string, string];
  kpiPosts: string;
  kpiReplies: string;
  kpiBreach: string;
  resRate: string;
  photoEvidence: string;
  verifiedFixes: string;
  allocHdr: string;
  allocSub: string;
  fixesHdr: string;
  votesWord: string;
  srvWord: string;
  savesPre: string;
  savesSuf: string;
  patHdr: string;
  locsLbl: string;
  hotspot: string;
  termsLbl: string;
  srvInsLbl: string;
  decLocHdr: string;
  decMaskNote: string;
  noTerms: string;
  costHdr: string;
  soFar: string;
  inputs: string;
  at1k: string;
  hrs: string;
  costNote: string;
  extHdr: string;
  extLock: string;
  btnPdfMail: string;
  btnCsv: string;
  btnJson: string;
  cpyBtn: string;
  waBriefBtn: string;
  copied: string;
  copyFb: string;
  printErr: string;
  dispatchedToast: string;
  tab1: string;
  tab2: string;
  tab3: string;
  impactTitle: string;
  champTitle: string;
  toChamp: string;
  repW: string;
  upvW: string;
  srvW: string;
  actW: string;
  voteAria: string;
  statusAria: string;
  stn: [string, string, string];
  waPre: string;
  waVote: string;
  trkShort: Record<TrackKey, string>;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  lblCat: string;
  lblPubArea: string;
  lblSecLm: string;
  lblDesc: string;
  searchPh: string;
  sortPriority: string;
  sortVotes: string;
  sortNewest: string;
  kpiOpenWard: string;
  kpiSolvedWard: string;
  kpiActionsWard: string;
  kpiSavingsWard: string;
  switchAllIndia: string;
  focusReport: string;
  noMatchReset: string;
  copyTip: string;
  tipCopied: string;
  stepLbl: string;
  toggleThemeAria: string;
  onSla: string;
}

export const I18N: Record<Lang, I18nDict> = {
  en: {
    cloudLive: 'Cloud Live',
    cloudSync: 'Syncing...',
    cloudErr: 'Sync Retrying',
    pinHdr: 'Switch PIN Code / City Jurisdiction',
    pinPh: '6-digit PIN code (e.g. 825107)',
    placePh: 'Ward / Colony / City / State',
    pinGo: 'Switch Jurisdiction',
    pinErr: 'Enter a valid 6-digit PIN code',
    projBtn: 'Active Govt Projects',
    projEmpty: 'No active municipal projects logged for this jurisdiction yet.',
    projAddHdr: 'Add Municipal Project',
    projTitlePh: 'Project title (e.g. Drain desilting near Chowk)',
    projTktPh: 'Ticket ID (optional)',
    projSave: 'Publish Project',
    projStages: ['Inspected', 'Work In Progress', 'Completed'],
    projTarget: 'Target',
    projNext: 'Advance Stage →',
    catAria: 'Issue type',
    phPubLoc: 'e.g. Main Market Stretch / Station Road',
    phSecLoc: 'e.g. Gate 2 opposite Hanuman temple',
    privNote: 'Exact landmark & GPS coordinates are AES-GCM encrypted before saving to cloud.',
    pubFallback: 'Ward Public Area',
    phTxt: 'Describe the issue, location impact, or blockage...',
    addPhoto: "Add 'Before' photo (EXIF-stripped, <90 KB)",
    chgPhoto: "Change 'Before' photo",
    remPhoto: 'Remove photo',
    stamping: 'Stripping EXIF & stamping photo...',
    wmGpsEnc: 'Incident GPS Encrypted',
    beforeLbl: 'BEFORE PROOF',
    afterLbl: 'RESOLVED PROOF',
    before: 'Before',
    after: 'Resolved',
    proof: 'Reported vs. Resolved Split Proof',
    postBtn: 'Post issue',
    reportHdr: 'Report a ward issue',
    issuesHdr: 'Issues in your ward',
    offLbl: "Officials view (status, 'After' proof & quarantine)",
    fAll: 'All',
    noMatch: 'No issues in this status',
    loadingCloud: 'Connecting to live CivicPulse cloud feed',
    emptyTitle: 'No issues posted yet',
    emptySub: 'Be the first to report a waste problem here. Neighbours can upvote and propose solutions in real time.',
    topSpot: '#1 Top Government Priority',
    shareWa: 'WhatsApp',
    attachAfter: "Attach 'After' photo",
    chgAfter: "Update 'After' photo",
    remAfter: "Remove 'After' photo",
    editBtn: 'Edit / Add Photo',
    editTitle: 'Edit issue & photo',
    saveEdit: 'Save changes',
    cancelEdit: 'Cancel',
    editSecHint: 'Encrypted — leave blank to keep existing, or enter new landmark',
    delBtn: 'Remove',
    delArm: 'Confirm archive?',
    deleted: 'Issue archived safely',
    postUpdated: 'Issue updated in cloud',
    flagBtn: 'Flag',
    flagged: 'Flagged for review',
    alreadyFlag: 'Already flagged from this device',
    quarHdr: 'Quarantined Review Queue (≥3 Flags)',
    quarEmpty: 'No flagged issues or comments in queue.',
    quarRestore: 'Restore',
    quarArch: 'Archive',
    cldHdr: 'Cloudinary Image Offload (Optional)',
    cldSub: 'Leave blank for automatic <90 KB compressed upload.',
    cldName: 'Cloud Name',
    cldPreset: 'Unsigned Upload Preset',
    cldSave: 'Save Cloudinary',
    cldSaved: 'Cloudinary settings saved',
    volBtn: 'Community Action Taken',
    volDone: 'Community Action',
    solBtn: 'Solutions',
    solHdr: 'Constructive Solution & Prevention',
    solImp: 'Priority Impact Tag',
    solFixPh: 'Friendly Action Method (max 160 chars: immediate fix)',
    solPrevPh: 'Future Prevention Idea (max 160 chars: long-term)',
    solSub: 'Submit Proposal',
    solEmpty: 'No citizen proposals yet. Share a respectful fix!',
    solBad: 'Please keep suggestions respectful & clean.',
    solLen: 'Add both immediate fix and future prevention (min 6 chars each).',
    solSaved: 'Solution proposal posted',
    encMask: 'Pinpoint Location & Incident GPS Encrypted · Authorized Official Access Only',
    authLbl: 'Authorized Official Passcode',
    unlockBtn: 'Unlock',
    lockBtn: 'Lock',
    unlockedOk: 'Authorized Official Access Unlocked',
    badPass: 'Incorrect official passcode',
    unlockedMsg: 'Official access unlocked',
    lockedMsg: 'Official access locked',
    decLm: 'Exact Landmark',
    decGps: 'Pinpoint GPS',
    openMap: 'Open in Maps ↗',
    noGps: 'Not captured (search landmark)',
    slaActive: 'Active · Reported {t} ago',
    slaBreach: 'SLA Breached · >48h Unresolved',
    slaRes: 'Resolved in {t}',
    slaDone: 'Resolved',
    slaDisp: 'Dispatched on {d}',
    piLbl: 'PI',
    justNow: '<1m',
    mAgo: 'm',
    hAgo: 'h',
    dAgo: 'd',
    errTxt: 'Add a few more details first (min 8 characters)',
    posted: 'Issue synced to cloud',
    stUpd: 'Status updated in cloud',
    photoAdded: 'EXIF-stripped photo attached (<90 KB)',
    badImg: 'Could not load image',
    cloudErrMsg: 'Cloud sync failed — check connection',
    cryptoErr: 'Secure encryption unavailable in this browser context',
    pollHdr: 'Official municipal polls',
    pollEmpty: 'No active polls for this jurisdiction right now.',
    pollVotes: 'votes',
    pollVoted: 'Voted',
    pollNewHdr: 'Issue New Official Municipal Poll',
    pollQPh: 'Official poll question...',
    pollOptPh: 'Option',
    pollPub: 'Publish Poll',
    pollNeed: 'Enter a question and at least 2 options',
    pollSaved: 'Official poll published',
    swachhHdr: 'Swachh AI assistant',
    swachhSub: 'Free, unlimited civic & conservation intelligence (Built-in Playbooks + Wikipedia).',
    swachhPh: 'Ask about composting, segregation, drains, safe disposal...',
    swachhGo: 'Ask Swachh AI',
    swachhGuard: 'Swachh AI only answers clean, constructive questions on waste management, conservation, sanitation, and improving surroundings.',
    swachhShare: 'Share Tip on WhatsApp',
    swachhWiki: 'Wikipedia Reference',
    srvHdr: '30-second ward priority survey',
    srvSub: 'Pick a topic. Three questions plus one smart follow-up.',
    resp1: 'response',
    respN: 'responses',
    allTopics: '← All topics',
    aiFu: 'AI follow-up',
    fuPos: 'All your answers were positive, so the AI asks what would improve things further.',
    fuNeg: 'Because you chose “{o}”, the AI wants to dig deeper.',
    subBtn: 'Submit survey',
    srvSaved: 'Thank you, survey saved to cloud',
    sumHdr: 'Executive summary & 1-click export',
    aiBusy: 'AI is analysing live cloud SLA, hotspots & surveys',
    noData: 'No cloud data yet',
    noDataSub: 'Analytics appear once residents post issues or complete a survey.',
    urgTitle: 'Ward Urgency Score',
    urgWord: 'urgency',
    urgNote: 'Blends survey severity, open upvotes, SLA breaches (>48h), backlog size & resolution rate.',
    bands: ['Low', 'Moderate', 'High', 'Critical'],
    kpiPosts: 'Issues posted',
    kpiReplies: 'Survey replies',
    kpiBreach: 'SLA breached',
    resRate: 'Resolution rate',
    photoEvidence: 'EXIF-free photos',
    verifiedFixes: 'Before/After verified',
    allocHdr: 'Resource allocation engine',
    allocSub: 'Recommended weekly sanitation crew split based on Priority Index & survey severity.',
    fixesHdr: 'Priority fixes, ranked by community & SLA',
    votesWord: 'upvotes',
    srvWord: 'survey',
    savesPre: 'Est. annual saving ~',
    savesSuf: '/yr',
    patHdr: 'Root-cause & hotspot clustering',
    locsLbl: 'Public hotspot areas',
    hotspot: 'repeat hotspot',
    termsLbl: 'Recurring symptoms',
    srvInsLbl: 'Survey root-cause signals',
    decLocHdr: 'Authorized pinpoint locations',
    decMaskNote: 'Exact landmarks and GPS coordinates remain encrypted until Authorized Official Passcode is unlocked above.',
    noTerms: 'Not enough repeat words yet.',
    costHdr: 'Baseline survey cost savings (₹350/hh)',
    soFar: 'So far',
    inputs: 'cloud inputs',
    at1k: 'At 1,000 households',
    hrs: 'staff hrs',
    costNote: 'Benchmark: Manual door-to-door household survey (₹350 & 15 staff mins/household) vs CivicPulse digital capture.',
    extHdr: '1-Click Admin Data Extractor',
    extLock: 'Unlock Authorized Official Passcode above to decrypt landmarks/coordinates and export PDF, Email, CSV, or JSON.',
    btnPdfMail: 'Official Municipal PDF + Email Dispatch',
    btnCsv: 'Download Excel / CSV (.csv)',
    btnJson: 'Full JSON Backup (.json)',
    cpyBtn: 'Copy Official Ward Brief',
    waBriefBtn: 'Send brief on WhatsApp',
    copied: 'Official brief copied',
    copyFb: 'Select all and copy the brief below',
    printErr: 'Print dialog unavailable — use CSV or Copy Brief',
    dispatchedToast: 'Tickets stamped Dispatched · Opening PDF & Email',
    tab1: 'Civic Feed',
    tab2: 'Surveys & Swachh AI',
    tab3: 'Executive Summary',
    impactTitle: 'Your Civic Impact',
    champTitle: 'Ward Champion',
    toChamp: 'to Ward Champion',
    repW: 'reported',
    upvW: 'upvoted',
    srvW: 'surveyed',
    actW: 'civic actions',
    voteAria: 'Upvote, {n} votes',
    statusAria: 'Update status',
    stn: ['OPEN', 'VERIFIED', 'RESOLVED'],
    waPre: 'CivicPulse Alert — ',
    waVote: '\nSupport & propose fixes: ',
    trkShort: {
      pickup: 'Pickup Crew',
      bins: 'Bins & Dumping',
      drains: 'Drain Desilting',
      seg: 'Segregation Drive',
    },
    themeAuto: 'Auto',
    themeLight: 'Light',
    themeDark: 'Dark',
    lblCat: 'Issue Category',
    lblPubArea: 'Public Collective Area / Chowk',
    lblSecLm: 'Exact Landmark (AES-GCM Encrypted)',
    lblDesc: 'Problem Description',
    searchPh: 'Search ticket ID, area, or keyword...',
    sortPriority: 'Priority Index',
    sortVotes: 'Most Voted',
    sortNewest: 'Newest First',
    kpiOpenWard: 'Active Open Issues',
    kpiSolvedWard: 'Verified Resolutions',
    kpiActionsWard: 'Community Signals',
    kpiSavingsWard: 'Survey Savings',
    switchAllIndia: 'Explore All-India Hotspots',
    focusReport: 'Log First Ward Report',
    noMatchReset: 'Reset filters',
    copyTip: 'Copy Tip',
    tipCopied: 'Tip copied to clipboard',
    stepLbl: 'Progress',
    toggleThemeAria: 'Toggle color theme',
    onSla: 'Within 48h SLA',
  },
  hi: {
    cloudLive: 'क्लाउड लाइव',
    cloudSync: 'सिंक हो रहा है...',
    cloudErr: 'पुनः प्रयास...',
    pinHdr: 'पिन कोड / शहर बदलें',
    pinPh: '6-अंकीय पिन कोड (जैसे 825107)',
    placePh: 'वार्ड / कॉलोनी / शहर / राज्य',
    pinGo: 'क्षेत्र बदलें',
    pinErr: 'कृपया सही 6-अंकीय पिन कोड दर्ज करें',
    projBtn: 'सक्रिय सरकारी परियोजनाएँ',
    projEmpty: 'इस क्षेत्र में अभी कोई सक्रिय सरकारी परियोजना दर्ज नहीं है।',
    projAddHdr: 'नई नगर परियोजना जोड़ें',
    projTitlePh: 'परियोजना का नाम (जैसे: चौक के पास नाली सफ़ाई)',
    projTktPh: 'टिकट ID (वैकल्पिक)',
    projSave: 'परियोजना प्रकाशित करें',
    projStages: ['निरीक्षण हुआ', 'काम जारी है', 'पूर्ण हुआ'],
    projTarget: 'लक्ष्य तिथि',
    projNext: 'अगला चरण →',
    catAria: 'समस्या का प्रकार',
    phPubLoc: 'जैसे: मुख्य बाज़ार / स्टेशन रोड क्षेत्र',
    phSecLoc: 'जैसे: गेट 2, हनुमान मंदिर के सामने',
    privNote: 'सटीक लैंडमार्क और GPS निर्देशांक क्लाउड में सेव होने से पहले AES-GCM से एन्क्रिप्ट किए जाते हैं।',
    pubFallback: 'वार्ड सार्वजनिक क्षेत्र',
    phTxt: 'कचरे या सफ़ाई की समस्या का विवरण लिखें...',
    addPhoto: "'पहले' की फ़ोटो जोड़ें (EXIF-मुक्त, <90 KB)",
    chgPhoto: "'पहले' की फ़ोटो बदलें",
    remPhoto: 'फ़ोटो हटाएँ',
    stamping: 'EXIF हटाकर सुरक्षित फ़ोटो बन रही है...',
    wmGpsEnc: 'घटना GPS एन्क्रिप्टेड',
    beforeLbl: 'पहले का प्रमाण',
    afterLbl: 'समाधान प्रमाण',
    before: 'पहले',
    after: 'समाधान के बाद',
    proof: 'रिपोर्ट बनाम समाधान प्रमाण',
    postBtn: 'शिकायत पोस्ट करें',
    reportHdr: 'वार्ड की समस्या दर्ज करें',
    issuesHdr: 'आपके वार्ड की समस्याएँ',
    offLbl: 'अधिकारी मोड (स्थिति, समाधान फ़ोटो और क्वारंटाइन)',
    fAll: 'सभी',
    noMatch: 'इस स्थिति में कोई शिकायत नहीं है',
    loadingCloud: 'लाइव CivicPulse क्लाउड फ़ीड से जुड़ रहे हैं',
    emptyTitle: 'अभी कोई शिकायत पोस्ट नहीं हुई है',
    emptySub: 'यहाँ सफ़ाई समस्या की पहली रिपोर्ट करें। पड़ोसी लाइव अपवोट और समाधान सुझाव दे सकते हैं।',
    topSpot: '#1 शीर्ष सरकारी प्राथमिकता',
    shareWa: 'WhatsApp',
    attachAfter: "'समाधान' फ़ोटो जोड़ें",
    chgAfter: "'समाधान' फ़ोटो बदलें",
    remAfter: 'समाधान फ़ोटो हटाएँ',
    editBtn: 'संपादित करें / फ़ोटो जोड़ें',
    editTitle: 'शिकायत और फ़ोटो संपादित करें',
    saveEdit: 'बदलाव सेव करें',
    cancelEdit: 'रद्द करें',
    editSecHint: 'एन्क्रिप्टेड — पुराना रखने के लिए खाली छोड़ें, या नया लैंडमार्क लिखें',
    delBtn: 'हटाएँ',
    delArm: 'पक्का आर्काइव करें?',
    deleted: 'शिकायत सुरक्षित आर्काइव हुई',
    postUpdated: 'शिकायत क्लाउड में अपडेट हो गई',
    flagBtn: 'रिपोर्ट',
    flagged: 'समीक्षा के लिए फ़्लैग किया गया',
    alreadyFlag: 'इस डिवाइस से पहले ही फ़्लैग हो चुका है',
    quarHdr: 'क्वारंटाइन समीक्षा कतार (≥3 फ़्लैग)',
    quarEmpty: 'क्वारंटाइन में कोई फ़्लैग की गई सामग्री नहीं है।',
    quarRestore: 'बहाल करें',
    quarArch: 'आर्काइव',
    cldHdr: 'क्लाउडिनरी इमेज अपलोड (वैकल्पिक)',
    cldSub: 'स्वचालित <90 KB कम्प्रेशन के लिए खाली छोड़ें।',
    cldName: 'Cloud Name',
    cldPreset: 'Unsigned Upload Preset',
    cldSave: 'सेटिंग सेव करें',
    cldSaved: 'क्लाउडिनरी सेटिंग सेव हो गई',
    volBtn: 'सामुदायिक पहल की गई',
    volDone: 'सामुदायिक पहल',
    solBtn: 'समाधान',
    solHdr: 'रचनात्मक समाधान और रोकथाम सुझाव',
    solImp: 'प्रभाव टैग',
    solFixPh: 'तत्काल समाधान तरीका (अधिकतम 160 अक्षर)',
    solPrevPh: 'भविष्य में रोकथाम का विचार (अधिकतम 160 अक्षर)',
    solSub: 'सुझाव भेजें',
    solEmpty: 'अभी कोई नागरिक सुझाव नहीं है। सकारात्मक समाधान साझा करें!',
    solBad: 'कृपया सभ्य और रचनात्मक भाषा का ही उपयोग करें।',
    solLen: 'तत्काल समाधान और भविष्य की रोकथाम दोनों लिखें (कम से कम 6 अक्षर)।',
    solSaved: 'सुझाव प्रकाशित हो गया',
    encMask: 'सटीक स्थान और घटना GPS एन्क्रिप्टेड · केवल अधिकृत अधिकारी हेतु',
    authLbl: 'अधिकृत अधिकारी पासकोड',
    unlockBtn: 'अनलॉक करें',
    lockBtn: 'लॉक करें',
    unlockedOk: 'अधिकृत अधिकारी एक्सेस अनलॉक है',
    badPass: 'गलत अधिकारी पासकोड',
    unlockedMsg: 'अधिकारी एक्सेस अनलॉक हो गया',
    lockedMsg: 'अधिकारी एक्सेस लॉक हो गया',
    decLm: 'सटीक लैंडमार्क',
    decGps: 'सटीक GPS',
    openMap: 'मैप में खोलें ↗',
    noGps: 'कैप्चर नहीं हुआ (लैंडमार्क खोजें)',
    slaActive: 'सक्रिय · {t} पहले दर्ज',
    slaBreach: 'SLA उल्लंघन · >48 घंटे से लंबित',
    slaRes: '{t} में हल',
    slaDone: 'हल हो गया',
    slaDisp: '{d} को प्रेषित',
    piLbl: 'PI',
    justNow: '<1 मिनट',
    mAgo: ' मिनट',
    hAgo: ' घंटे',
    dAgo: ' दिन',
    errTxt: 'कृपया समस्या के बारे में थोड़ा और लिखें (कम से कम 8 अक्षर)',
    posted: 'शिकायत क्लाउड में सेव और एन्क्रिप्ट हो गई',
    stUpd: 'स्थिति क्लाउड में अपडेट हो गई',
    photoAdded: 'EXIF-मुक्त फ़ोटो जुड़ गई (<90 KB)',
    badImg: 'फ़ोटो लोड नहीं हो सकी',
    cloudErrMsg: 'क्लाउड सिंक विफल — इंटरनेट कनेक्शन जाँचें',
    cryptoErr: 'इस ब्राउज़र में एन्क्रिप्शन उपलब्ध नहीं है',
    pollHdr: 'आधिकारिक नगर पालिका पोल',
    pollEmpty: 'इस क्षेत्र में अभी कोई सक्रिय पोल नहीं है।',
    pollVotes: 'वोट',
    pollVoted: 'वोट दिया',
    pollNewHdr: 'नया आधिकारिक नगर पालिका पोल जारी करें',
    pollQPh: 'पोल का सवाल लिखें...',
    pollOptPh: 'विकल्प',
    pollPub: 'पोल प्रकाशित करें',
    pollNeed: 'सवाल और कम से कम 2 विकल्प लिखें',
    pollSaved: 'आधिकारिक पोल प्रकाशित हो गया',
    swachhHdr: 'स्वच्छ AI सहायक',
    swachhSub: 'मुफ़्त, असीमित स्वच्छता और संरक्षण जानकारी (बिल्ट-इन प्लेबुक + विकिपीडिया)।',
    swachhPh: 'खाद बनाना, कचरा अलग करना, नालियाँ, सुरक्षित निपटान पूछें...',
    swachhGo: 'स्वच्छ AI से पूछें',
    swachhGuard: 'स्वच्छ AI केवल स्वच्छता, कचरा प्रबंधन, जल संरक्षण और आस-पास के सुधार से जुड़े सभ्य सवालों का ही जवाब देता है।',
    swachhShare: 'WhatsApp पर टिप शेयर करें',
    swachhWiki: 'विकिपीडिया संदर्भ',
    srvHdr: '30-सेकंड वार्ड प्राथमिकता सर्वे',
    srvSub: 'कोई विषय चुनें। 3 सवाल और 1 स्मार्ट फ़ॉलो-अप।',
    resp1: 'जवाब',
    respN: 'जवाब',
    allTopics: '← सभी विषय',
    aiFu: 'AI फ़ॉलो-अप',
    fuPos: 'आपके सभी जवाब सकारात्मक हैं, इसलिए AI पूछ रहा है कि इसे और बेहतर कैसे बनाया जा सकता है।',
    fuNeg: 'क्योंकि आपने “{o}” चुना, इसलिए AI थोड़ा और विस्तार से जानना चाहता है।',
    subBtn: 'सर्वे सबमिट करें',
    srvSaved: 'धन्यवाद, सर्वे क्लाउड में सेव हो गया',
    sumHdr: 'कार्यकारी सारांश और 1-क्लिक निर्यात',
    aiBusy: 'AI लाइव क्लाउड SLA, हॉटस्पॉट और सर्वे का विश्लेषण कर रहा है',
    noData: 'अभी क्लाउड डेटा नहीं है',
    noDataSub: 'शिकायतें या सर्वे आने पर यहाँ विश्लेषण दिखेगा।',
    urgTitle: 'वार्ड तात्कालिकता स्कोर',
    urgWord: 'गंभीरता',
    urgNote: 'यह स्कोर सर्वे, अपवोट, SLA उल्लंघन (>48 घंटे), लंबित मामले और समाधान दर को मिलाकर बनता है।',
    bands: ['कम', 'मध्यम', 'अधिक', 'गंभीर'],
    kpiPosts: 'कुल शिकायतें',
    kpiReplies: 'सर्वे जवाब',
    kpiBreach: 'SLA उल्लंघन',
    resRate: 'समाधान दर',
    photoEvidence: 'EXIF-मुक्त फ़ोटो',
    verifiedFixes: 'पहले/बाद सत्यापित',
    allocHdr: 'संसाधन आवंटन इंजन',
    allocSub: 'प्राथमिकता सूचकांक और सर्वे गंभीरता के आधार पर साप्ताहिक टीम बँटवारा।',
    fixesHdr: 'प्राथमिक समाधान (अपवोट और SLA अनुसार)',
    votesWord: 'अपवोट',
    srvWord: 'सर्वे',
    savesPre: 'अनुमानित वार्षिक बचत ~',
    savesSuf: '/साल',
    patHdr: 'मूल कारण और हॉटस्पॉट विश्लेषण',
    locsLbl: 'सार्वजनिक हॉटस्पॉट क्षेत्र',
    hotspot: 'बार-बार होने वाली जगह',
    termsLbl: 'प्रमुख लक्षण / शब्द',
    srvInsLbl: 'सर्वे से मिले मुख्य कारण',
    decLocHdr: 'अधिकृत सटीक स्थान और GPS',
    decMaskNote: 'सटीक लैंडमार्क और GPS निर्देशांक तब तक एन्क्रिप्टेड रहते हैं जब तक ऊपर अधिकारी पासकोड अनलॉक न किया जाए।',
    noTerms: 'अभी पर्याप्त दोहराए जाने वाले शब्द नहीं हैं।',
    costHdr: 'बेसलाइन सर्वे लागत बचत (₹350/घर)',
    soFar: 'अब तक',
    inputs: 'क्लाउड इनपुट',
    at1k: '1,000 घरों के स्तर पर',
    hrs: 'कर्मचारी घंटे',
    costNote: 'मानक: घर-घर मैन्युअल सर्वे (₹350 व 15 मिनट/घर) बनाम CivicPulse डिजिटल रिपोर्टिंग।',
    extHdr: '1-क्लिक एडमिन डेटा एक्सट्रैक्टर',
    extLock: 'लैंडमार्क/GPS डिक्रिप्ट करने और PDF, ईमेल, CSV या JSON डाउनलोड करने के लिए ऊपर अधिकारी पासकोड अनलॉक करें।',
    btnPdfMail: 'आधिकारिक PDF + ईमेल प्रेषण',
    btnCsv: 'Excel / CSV डाउनलोड (.csv)',
    btnJson: 'पूर्ण JSON बैकअप (.json)',
    cpyBtn: 'आधिकारिक वार्ड ब्रीफ़ कॉपी करें',
    waBriefBtn: 'WhatsApp पर ब्रीफ़ भेजें',
    copied: 'आधिकारिक ब्रीफ़ कॉपी हो गया',
    copyFb: 'नीचे दिए ब्रीफ़ को चुनकर कॉपी करें',
    printErr: 'प्रिंट उपलब्ध नहीं — CSV या कॉपी ब्रीफ़ उपयोग करें',
    dispatchedToast: 'टिकट प्रेषित चिह्नित · PDF और ईमेल खुल रहा है',
    tab1: 'मोहल्ला फ़ीड',
    tab2: 'सर्वे व स्वच्छ AI',
    tab3: 'कार्यकारी सारांश',
    impactTitle: 'आपका नागरिक योगदान',
    champTitle: 'वार्ड चैंपियन',
    toChamp: 'वार्ड चैंपियन के लिए',
    repW: 'शिकायतें',
    upvW: 'समर्थन',
    srvW: 'सर्वे',
    actW: 'नागरिक योगदान',
    voteAria: 'अपवोट करें, {n} वोट',
    statusAria: 'स्थिति अपडेट करें',
    stn: ['OPEN', 'VERIFIED', 'RESOLVED'],
    waPre: 'CivicPulse सूचना — ',
    waVote: '\nसमर्थन और समाधान सुझाव दें: ',
    trkShort: {
      pickup: 'कचरा गाड़ी टीम',
      bins: 'कूड़ेदान व डंपिंग',
      drains: 'नाली सफ़ाई',
      seg: 'पृथक्करण अभियान',
    },
    themeAuto: 'ऑटो',
    themeLight: 'लाइट',
    themeDark: 'डार्क',
    lblCat: 'समस्या श्रेणी',
    lblPubArea: 'सार्वजनिक क्षेत्र / चौक',
    lblSecLm: 'सटीक लैंडमार्क (AES-GCM एन्क्रिप्टेड)',
    lblDesc: 'समस्या का विवरण',
    searchPh: 'टिकट ID, क्षेत्र या शब्द खोजें...',
    sortPriority: 'प्राथमिकता सूचकांक',
    sortVotes: 'सर्वाधिक वोट',
    sortNewest: 'नवीनतम पहले',
    kpiOpenWard: 'सक्रिय लंबित मुद्दे',
    kpiSolvedWard: 'सत्यापित समाधान',
    kpiActionsWard: 'सामुदायिक सहभागिता',
    kpiSavingsWard: 'सर्वे लागत बचत',
    switchAllIndia: 'अखिल भारतीय हॉटस्पॉट देखें',
    focusReport: 'पहली रिपोर्ट दर्ज करें',
    noMatchReset: 'फ़िल्टर रीसेट करें',
    copyTip: 'टिप कॉपी करें',
    tipCopied: 'टिप क्लिपबोर्ड पर कॉपी हो गई',
    stepLbl: 'प्रगति',
    toggleThemeAria: 'रंग थीम बदलें',
    onSla: '48 घंटे SLA के भीतर',
  },
};
