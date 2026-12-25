// Structured evidence content for Mars Biodome.
//
// Every claim carries an honesty tag:
//   measured-mars    — measured on Mars by a spacecraft or rover
//   earth-experiment — demonstrated in an Earth laboratory or facility
//   assumption       — a modelling assumption, not a measured fact
//   proposed         — a concept proposed in the literature, not demonstrated
//
// Source URLs are restricted to the project-approved list (enforced by tests).

export type ClaimTag =
  | 'measured-mars'
  | 'earth-experiment'
  | 'assumption'
  | 'proposed';

export interface EvidenceItem {
  id: string;
  tag: ClaimTag;
  titleHi: string;
  titleEn: string;
  bodyHi: string;
  bodyEn: string;
  sourceLabel: string;
  sourceUrl: string;
}

export const EVIDENCE: EvidenceItem[] = [
  {
    id: 'mars-atmosphere-co2',
    tag: 'measured-mars',
    titleHi: 'मंगल की हवा लगभग पूरी CO₂ है',
    titleEn: 'Mars air is almost pure CO₂',
    bodyHi:
      'मंगल के वायुमंडल का लगभग 95% हिस्सा कार्बन डाइऑक्साइड है और ऑक्सीजन केवल नाममात्र की है। पौधों के लिए यह खाना तो है, पर साँस लेने लायक हवा बिल्कुल नहीं — गुंबद के अंदर की हवा अलग से बनानी और सँभालनी पड़ती है।',
    bodyEn:
      'About 95% of the Martian atmosphere is carbon dioxide, with only a trace of oxygen. That is food for plants, but nothing a human can breathe — the air inside a dome must be made and maintained separately.',
    sourceLabel: 'NASA JPL — Mars at a Glance (InSight press kit)',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    id: 'mars-pressure',
    tag: 'measured-mars',
    titleHi: 'सतह का दबाव पृथ्वी के 1% से भी कम',
    titleEn: 'Surface pressure under 1% of Earth’s',
    bodyHi:
      'मंगल की सतह पर हवा का दबाव पृथ्वी के समुद्र-तल दबाव के एक प्रतिशत से भी कम है। इतने कम दबाव में तरल पानी उबलकर उड़ जाता है और बिना दबाव वाले आवास के पौधे व दल दोनों नहीं बच सकते। गुंबद का पहला काम ऑक्सीजन नहीं, दबाव बनाए रखना है।',
    bodyEn:
      'Surface pressure on Mars is less than one percent of Earth sea-level pressure. At that pressure liquid water boils away, and neither plants nor crew survive without a pressurised habitat. A dome’s first job is not oxygen — it is holding pressure.',
    sourceLabel: 'NASA JPL — Mars at a Glance (InSight press kit)',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    id: 'mars-cold',
    tag: 'measured-mars',
    titleHi: 'कड़ाके की ठंड',
    titleEn: 'Bitter cold',
    bodyHi:
      'मंगल का औसत तापमान लगभग −60 °C के आसपास रहता है और रातें इससे भी कहीं ठंडी होती हैं। गुंबद को गरम रखना लगातार बिजली माँगता है, और यही बिजली पौधों की LED रोशनी व ऑक्सीजन मशीन से मुकाबला करती है।',
    bodyEn:
      'Average temperatures on Mars sit near −60 °C, with far colder nights. Keeping a dome warm takes continuous power, and that power competes with LED lighting and the oxygen generator.',
    sourceLabel: 'NASA JPL — Mars at a Glance (InSight press kit)',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    id: 'mars-gravity',
    tag: 'measured-mars',
    titleHi: 'गुरुत्व पृथ्वी का लगभग 0.38 गुना',
    titleEn: 'Gravity about 0.38 of Earth’s',
    bodyHi:
      'मंगल का गुरुत्व पृथ्वी के गुरुत्व का लगभग 38% है। पौधों की जड़ों, पानी के बहाव और दल के शरीर पर लंबे समय में इसका क्या असर होगा, यह अभी अनिश्चित है — इस सिमुलेशन में गुरुत्व का असर शामिल नहीं है।',
    bodyEn:
      'Mars gravity is about 38% of Earth’s. Its long-term effects on plant roots, water flow and the crew’s bodies remain uncertain — this simulation does not model gravity effects.',
    sourceLabel: 'NASA JPL — Mars at a Glance (InSight press kit)',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    id: 'mars-water-ice',
    tag: 'measured-mars',
    titleHi: 'पानी की बर्फ़ मौजूद है, पर खोदनी पड़ेगी',
    titleEn: 'Water ice exists, but must be mined',
    bodyHi:
      'कक्षीय यंत्रों ने मंगल की सतह के नीचे और ध्रुवों पर पानी की बर्फ़ के बड़े भंडार खोजे हैं। पर यह बर्फ़ खुद चलकर गुंबद तक नहीं आएगी: खोदना, पिघलाना और साफ़ करना — हर कदम में ऊर्जा और मशीनें लगती हैं, और किसी चुनी जगह पर मात्रा कितनी है, यह वहाँ जाकर ही पक्का होगा।',
    bodyEn:
      'Orbiters have mapped large deposits of water ice below the surface and at the poles. But that ice will not walk to the dome: digging, melting and purifying all take energy and machinery, and how much is reachable at a chosen site is only certain once you are there.',
    sourceLabel: 'NASA — A Water-Ice Map for Mars',
    sourceUrl: 'https://science.nasa.gov/photojournal/a-water-ice-map-for-mars/',
  },
  {
    id: 'mars-radiation',
    tag: 'measured-mars',
    titleHi: 'विकिरण और पराबैंगनी किरणें',
    titleEn: 'Radiation and ultraviolet light',
    bodyHi:
      'पतले वायुमंडल और कमज़ोर चुंबकीय क्षेत्र के कारण मंगल की सतह पर विकिरण और पराबैंगनी किरणें पृथ्वी से कहीं अधिक पहुँचती हैं। पारदर्शी गुंबद धूप तो आने देता है, पर यही पारदर्शिता दल और पौधों के लिए ख़तरा भी बन सकती है। यह असर सिमुलेशन में शामिल नहीं है।',
    bodyEn:
      'With a thin atmosphere and weak magnetic field, far more radiation and ultraviolet light reach the Martian surface than Earth’s. A transparent dome admits sunlight, but that same transparency can endanger crew and plants. This effect is not in the simulation.',
    sourceLabel: 'NASA NTRS — Mars surface environment studies',
    sourceUrl: 'https://ntrs.nasa.gov/citations/20060023362',
  },
  {
    id: 'mars-solar',
    tag: 'measured-mars',
    titleHi: 'धूप पृथ्वी की तुलना में लगभग 43%',
    titleEn: 'Sunlight about 43% of Earth’s',
    bodyHi:
      'मंगल सूर्य से दूर है, इसलिए वहाँ की धूप पृथ्वी की कक्षा की धूप की लगभग 43% रह जाती है। पौधों का प्रकाश-संश्लेषण और सौर पैनलों की बिजली, दोनों इसी कमज़ोर धूप पर निर्भर हैं — और धूल-तूफ़ान में यह और घट जाती है।',
    bodyEn:
      'Mars is farther from the Sun, so sunlight there is about 43% of what Earth’s orbit receives. Both photosynthesis and solar-panel power depend on that weaker light — and dust storms cut it further.',
    sourceLabel: 'NASA JPL — Mars at a Glance (InSight press kit)',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    id: 'moxie',
    tag: 'measured-mars',
    titleHi: 'MOXIE ने मंगल पर ऑक्सीजन बनाकर दिखाया',
    titleEn: 'MOXIE made oxygen on Mars',
    bodyHi:
      'Perseverance रोवर पर लगे MOXIE यंत्र ने मंगल की CO₂-भरी हवा से बार-बार ऑक्सीजन बनाकर दिखाया — यह ऐतिहासिक प्रदर्शन था। पर MOXIE एक छोटा प्रयोग था, प्रति घंटा कुछ ही ग्राम बनाता था। इस सिमुलेशन की बड़ी मशीन एक काल्पनिक विस्तार है; इतनी बड़ी मशीन मंगल पर कभी नहीं चली।',
    bodyEn:
      'The MOXIE instrument aboard Perseverance repeatedly produced oxygen from Mars’s CO₂-rich air — a historic demonstration. But MOXIE was a small experiment making grams per hour. The large generator in this simulation is a hypothetical scale-up; nothing that size has run on Mars.',
    sourceLabel: 'MIT EAPS — With Perseverance and a little MOXIE',
    sourceUrl:
      'https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/',
  },
  {
    id: 'perchlorate',
    tag: 'measured-mars',
    titleHi: 'मिट्टी में परक्लोरेट: 0.4–0.6%',
    titleEn: 'Perchlorate in the soil: 0.4–0.6%',
    bodyHi:
      'Phoenix लैंडर ने मंगल की मिट्टी में लगभग 0.4–0.6% परक्लोरेट लवण मापे। ये मनुष्यों के लिए ज़हरीले हैं और पौधों को भी नुकसान पहुँचा सकते हैं। इसलिए कच्ची मिट्टी में सीधे फसल उगाना जोखिम भरा है; मिट्टी धोना या अलग माध्यम चाहिए, जिसमें पानी और ऊर्जा लगती है।',
    bodyEn:
      'The Phoenix lander measured roughly 0.4–0.6% perchlorate salts in Martian soil. These are toxic to humans and can harm plants. Growing crops directly in raw soil is therefore risky; washing the soil or using another medium costs water and energy.',
    sourceLabel: 'PubMed — Phoenix perchlorate measurement (Hecht et al.)',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/19574385/',
  },
  {
    id: 'regolith-nutrients',
    tag: 'measured-mars',
    titleHi: 'मिट्टी में कुछ पोषक तत्व हैं, पर जड़ों को हवा भी चाहिए',
    titleEn: 'Some nutrients in regolith, but roots need air too',
    bodyHi:
      'मंगल की मिट्टी में पोटैशियम, कैल्शियम, मैग्नीशियम और नाइट्रेट जैसे पौधों के काम के तत्व मिले हैं। फिर भी केवल तत्व होना काफ़ी नहीं: जड़ों को हवा (ऑक्सीजन) भी चाहिए, और घनी, बिना संरचना वाली मिट्टी में जड़ें घुट सकती हैं। तत्वों की उपलब्ध मात्रा जगह-जगह बदलती है, यह अनिश्चितता बनी हुई है।',
    bodyEn:
      'Martian soil contains plant-useful elements such as potassium, calcium, magnesium and nitrates. But elements alone are not enough: roots also need air (oxygen), and dense, structureless soil can suffocate them. How much is actually available varies by site, and that uncertainty remains.',
    sourceLabel: 'Open Agriculture — crops in simulated Martian regolith',
    sourceUrl: 'https://doi.org/10.1515/opag-2019-0051',
  },
  {
    id: 'simulated-regolith-crops',
    tag: 'earth-experiment',
    titleHi: 'नकली मंगल-मिट्टी में मूली, टमाटर, मटर उगे',
    titleEn: 'Radish, tomato and pea grew in simulated regolith',
    bodyHi:
      'पृथ्वी की प्रयोगशाला में मंगल जैसी बनाई गई मिट्टी में मूली, टमाटर और मटर जैसी फसलें उगाई गईं, कुछ में अच्छी पैदावार भी मिली। ध्यान रहे: यह नकली मिट्टी थी, असली मंगल-मिट्टी नहीं, और प्रयोगशाला की रोशनी, पानी व हवा पूरी तरह नियंत्रित थे।',
    bodyEn:
      'In Earth laboratories, crops such as radish, tomato and pea have grown in simulated Martian soil, sometimes with good yields. Note the limits: the soil was a simulant, not real Mars soil, and light, water and air were fully controlled.',
    sourceLabel: 'Open Agriculture — crops in simulated Martian regolith',
    sourceUrl: 'https://doi.org/10.1515/opag-2019-0051',
  },
  {
    id: 'wheat-oxygen-trials',
    tag: 'earth-experiment',
    titleHi: 'गेहूँ से ऑक्सीजन: पुराने बंद-कक्ष प्रयोग',
    titleEn: 'Oxygen from wheat: early sealed-chamber trials',
    bodyHi:
      'दशकों पहले के प्रयोगों में बंद कक्षों में गेहूँ उगाकर मापा गया कि फसल कितनी ऑक्सीजन देती है और कितनी CO₂ लेती है। इनसे प्रति क्षेत्र उत्पादन के अनुमान मिले, पर वे छोटे, नियंत्रित कक्ष थे — मंगल के गुंबद का सीधा प्रमाण नहीं।',
    bodyEn:
      'Decades-old experiments grew wheat in sealed chambers and measured its oxygen output and CO₂ uptake. They gave per-area production estimates, but in small controlled chambers — not direct proof for a Mars dome.',
    sourceLabel: 'NASA NTRS — wheat photosynthesis / oxygen studies',
    sourceUrl: 'https://ntrs.nasa.gov/citations/19680005114',
  },
  {
    id: 'biosphere2',
    tag: 'earth-experiment',
    titleHi: 'Biosphere 2: ऑक्सीजन 21% से 14% तक गिरी',
    titleEn: 'Biosphere 2: oxygen fell from 21% to 14%',
    bodyHi:
      '1991 में आठ लोग एक विशाल बंद काँच-घर में रहे, जिसमें जंगल और खेत थे। लगभग 16 महीनों में ऑक्सीजन 21% से घटकर लगभग 14% रह गई — मुख्य कारण मिट्टी के सूक्ष्मजीवों की साँस थी, जिसका हिसाब पहले से नहीं लगाया गया था। अंत में बाहर से ऑक्सीजन देनी पड़ी। यही इस सिमुलेशन की सबसे बड़ी चेतावनी है।',
    bodyEn:
      'In 1991 eight people lived inside a vast sealed glasshouse with a forest and farmland. Over about 16 months oxygen fell from 21% to roughly 14% — mainly because soil microbes were breathing faster than anyone had budgeted. Oxygen had to be pumped in. It is the biggest warning behind this simulation.',
    sourceLabel: 'EOS / SciX — Biosphere 2 atmosphere report (1994)',
    sourceUrl: 'https://scixplorer.org/abs/1994EOSTr..75...33S/abstract',
  },
  {
    id: 'melissa',
    tag: 'earth-experiment',
    titleHi: 'MELiSSA: बंद चक्र बनाने की यूरोपीय कोशिश',
    titleEn: 'MELiSSA: Europe’s closed-loop effort',
    bodyHi:
      'यूरोपीय अंतरिक्ष एजेंसी का MELiSSA कार्यक्रम शैवाल, जीवाणु और पौधों के अलग-अलग कक्ष जोड़कर हवा, पानी और कचरे का चक्र बंद करने की कोशिश कर रहा है। यह पृथ्वी पर चल रहा शोध है; कोई पूरा तंत्र अंतरिक्ष में मनुष्यों को अभी तक नहीं सँभाल रहा।',
    bodyEn:
      'ESA’s MELiSSA programme links compartments of algae, bacteria and plants to close the loop on air, water and waste. It is ongoing Earth-based research; no complete system yet supports a crew in space.',
    sourceLabel: 'ESA — Closed-loop compartments (MELiSSA)',
    sourceUrl: 'https://www.esa.int/ga/articles/closed-loop-compartments',
  },
  {
    id: 'algae-photobioreactors',
    tag: 'earth-experiment',
    titleHi: 'शैवाल टैंक हवा साफ़ कर सकते हैं',
    titleEn: 'Algae tanks can clean air',
    bodyHi:
      'शैवाल के बंद टैंक (फोटोबायोरिएक्टर) तेज़ी से CO₂ लेकर ऑक्सीजन छोड़ते हैं; शहरों में इन्हें हवा साफ़ करने के लिए भी आज़माया गया है। पर इन्हें लगातार रोशनी, पंप और पोषक तत्व चाहिए — यानी बिजली बंद हो तो शैवाल भी रुक जाते हैं।',
    bodyEn:
      'Sealed algae tanks (photobioreactors) take up CO₂ and release oxygen quickly; they have even been trialled as city air purifiers. But they need constant light, pumping and nutrients — cut the power and the algae stop too.',
    sourceLabel: 'UNDP Serbia — first algae air purifier',
    sourceUrl:
      'https://www.undp.org/serbia/news/first-algae-air-purifier-serbia',
  },
  {
    id: 'curiosity-nitrogen',
    tag: 'measured-mars',
    titleHi: 'Curiosity को उपयोगी नाइट्रोजन मिला',
    titleEn: 'Curiosity found usable nitrogen',
    bodyHi:
      'Curiosity रोवर ने मंगल की मिट्टी में नाइट्रेट के रूप में नाइट्रोजन पाया, जो पौधों के लिए ज़रूरी तत्व है। यह अच्छी खबर है, पर मात्रा और हर जगह उपलब्धता अभी पक्की नहीं है — खेती के लिए नाइट्रोजन फिर भी सँभालकर इस्तेमाल करना होगा।',
    bodyEn:
      'The Curiosity rover found nitrogen in the form of nitrates in Martian soil, an element plants require. Good news, but quantities and availability everywhere are not yet certain — nitrogen would still need careful husbandry.',
    sourceLabel: 'NASA JPL — Curiosity finds biologically useful nitrogen',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/curiosity-rover-finds-biologically-useful-nitrogen-on-mars/',
  },
  {
    id: 'habitat-vs-terraforming',
    tag: 'proposed',
    titleHi: 'छोटा आवास बनाम पूरे ग्रह को बदलना',
    titleEn: 'A small habitat vs terraforming a planet',
    bodyHi:
      'पूरे मंगल को पृथ्वी जैसा बनाना (टेराफॉर्मिंग) सदियों-हज़ारों साल का काल्पनिक विचार है। यह सिमुलेशन उससे बिल्कुल अलग, छोटा सवाल पूछता है: एक बंद गुंबद के अंदर पौधे हवा का संतुलन रख सकते हैं या नहीं। दोनों को मिलाना ग़लतफ़हमी पैदा करता है।',
    bodyEn:
      'Making all of Mars Earth-like (terraforming) is a speculative idea on timescales of centuries to millennia. This simulation asks a much smaller question: can plants balance the air inside one sealed dome? Confusing the two misleads.',
    sourceLabel: 'NASA NTRS — Mars habitat / terraforming studies',
    sourceUrl: 'https://ntrs.nasa.gov/citations/20040087941',
  },
  {
    id: 'none-proves-forest',
    tag: 'assumption',
    titleHi: 'फिर भी आत्मनिर्भर जंगल साबित नहीं होता',
    titleEn: 'None of this proves a self-sufficient forest',
    bodyHi:
      'ऊपर के सभी सबूत अलग-अलग टुकड़े हैं: कहीं मिट्टी, कहीं शैवाल, कहीं छोटी मशीन। किसी ने भी मंगल पर, या पृथ्वी पर भी, ऐसा जंगल नहीं चलाया जो बिना मशीन-सहारे के दल की ऑक्सीजन लंबे समय तक सँभाले। इसलिए इस सिमुलेशन का हर नतीजा मान्यताओं पर टिका है, प्रमाण पर नहीं।',
    bodyEn:
      'All the evidence above is separate pieces: soil here, algae there, a small machine elsewhere. Nobody has run a forest — on Mars or even on Earth — that carries a crew’s oxygen long-term without machine support. Every result in this simulation therefore rests on assumptions, not proof.',
    sourceLabel: 'ESA — Closed-loop compartments (MELiSSA)',
    sourceUrl: 'https://www.esa.int/ga/articles/closed-loop-compartments',
  },
  {
    id: 'mature-forest-net-zero',
    tag: 'assumption',
    titleHi: 'परिपक्व जंगल की शुद्ध ऑक्सीजन लगभग शून्य',
    titleEn: 'A mature forest’s net oxygen is near zero',
    bodyHi:
      'बढ़ता हुआ जंगल ऑक्सीजन जमा करता है, पर जमा हुआ परिपक्व जंगल लगभग उतनी ही ऑक्सीजन खर्च भी करता है — साँस और सड़न में — जितनी बनाता है। शुद्ध कमाई तभी बचती है जब लकड़ी जैसी स्थायी वृद्धि होती रहे। मॉडल में परिपक्वता बढ़ने पर शुद्ध उत्पादन इसी कारण घटता है; असली दर मंगल पर अज्ञात है।',
    bodyEn:
      'A growing forest banks oxygen, but an established mature forest consumes about as much — in respiration and decay — as it produces. Net gain survives only while permanent growth, such as wood, continues. That is why net production falls with maturity in the model; the true Mars rate is unknown.',
    sourceLabel: 'EOS / SciX — Biosphere 2 atmosphere report (1994)',
    sourceUrl: 'https://scixplorer.org/abs/1994EOSTr..75...33S/abstract',
  },
  {
    id: 'co2-starvation',
    tag: 'assumption',
    titleHi: 'बंद गुंबद में CO₂ की भूख',
    titleEn: 'CO₂ starvation in a sealed dome',
    bodyHi:
      'बंद गुंबद में पौधे हवा की CO₂ खींचते रहते हैं। दल की साँस कुछ CO₂ लौटाती है, पर तेज़ वृद्धि के समय CO₂ इतनी घट सकती है कि प्रकाश-संश्लेषण ही धीमा पड़ जाए। बाहर से CO₂ देना इसका इलाज है — पर वह भी मशीन-सहारा है, शुद्ध आत्मनिर्भरता नहीं।',
    bodyEn:
      'In a sealed dome plants keep drawing down the CO₂. Crew breathing returns some, but during fast growth CO₂ can fall enough to slow photosynthesis itself. Dosing CO₂ from outside fixes it — but that is machine support, not pure self-sufficiency.',
    sourceLabel: 'ESA — Closed-loop compartments (MELiSSA)',
    sourceUrl: 'https://www.esa.int/ga/articles/closed-loop-compartments',
  },
];

export interface EarthMarsRow {
  labelHi: string;
  labelEn: string;
  earthHi: string;
  earthEn: string;
  marsHi: string;
  marsEn: string;
  tag: ClaimTag;
  sourceUrl: string;
}

export const EARTH_MARS_ROWS: EarthMarsRow[] = [
  {
    labelHi: 'हवा की बनावट',
    labelEn: 'Atmosphere',
    earthHi: 'लगभग 78% नाइट्रोजन, 21% ऑक्सीजन',
    earthEn: 'About 78% nitrogen, 21% oxygen',
    marsHi: 'लगभग 95% CO₂, ऑक्सीजन नाममात्र',
    marsEn: 'About 95% CO₂, trace oxygen',
    tag: 'measured-mars',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    labelHi: 'सतह का दबाव',
    labelEn: 'Surface pressure',
    earthHi: 'समुद्र-तल पर लगभग 101 kPa',
    earthEn: 'About 101 kPa at sea level',
    marsHi: '1 kPa से भी कम — पृथ्वी का 1% से कम',
    marsEn: 'Under 1 kPa — less than 1% of Earth’s',
    tag: 'measured-mars',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    labelHi: 'गुरुत्व',
    labelEn: 'Gravity',
    earthHi: '1 g (9.8 m/s²)',
    earthEn: '1 g (9.8 m/s²)',
    marsHi: 'लगभग 0.38 g',
    marsEn: 'About 0.38 g',
    tag: 'measured-mars',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    labelHi: 'तापमान',
    labelEn: 'Temperature',
    earthHi: 'औसत लगभग 15 °C',
    earthEn: 'Average about 15 °C',
    marsHi: 'औसत लगभग −60 °C, रातें और ठंडी',
    marsEn: 'Average about −60 °C, colder nights',
    tag: 'measured-mars',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    labelHi: 'धूप की ताक़त',
    labelEn: 'Sunlight strength',
    earthHi: 'कक्षा में लगभग 1361 W/m²',
    earthEn: 'About 1361 W/m² in orbit',
    marsHi: 'पृथ्वी की लगभग 43%',
    marsEn: 'About 43% of Earth’s',
    tag: 'measured-mars',
    sourceUrl:
      'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/',
  },
  {
    labelHi: 'पानी',
    labelEn: 'Water',
    earthHi: 'तरल पानी हर जगह उपलब्ध',
    earthEn: 'Liquid water widely available',
    marsHi: 'मुख्यतः बर्फ़; तरल पानी सतह पर टिकता नहीं',
    marsEn: 'Mostly ice; liquid water does not persist on the surface',
    tag: 'measured-mars',
    sourceUrl: 'https://science.nasa.gov/photojournal/a-water-ice-map-for-mars/',
  },
  {
    labelHi: 'विकिरण',
    labelEn: 'Radiation',
    earthHi: 'वायुमंडल और चुंबकीय क्षेत्र सुरक्षा देते हैं',
    earthEn: 'Atmosphere and magnetic field provide shielding',
    marsHi: 'सुरक्षा कमज़ोर; सतह पर विकिरण कहीं अधिक',
    marsEn: 'Weak shielding; far more radiation at the surface',
    tag: 'measured-mars',
    sourceUrl: 'https://ntrs.nasa.gov/citations/20060023362',
  },
  {
    labelHi: 'मिट्टी',
    labelEn: 'Soil',
    earthHi: 'जैव-पदार्थ से भरपूर, पौधों के अनुकूल',
    earthEn: 'Rich in organic matter, plant-friendly',
    marsHi: 'रेगोलिथ: कुछ पोषक तत्व, पर परक्लोरेट ज़हरीले लवण भी',
    marsEn: 'Regolith: some nutrients, but toxic perchlorate salts too',
    tag: 'measured-mars',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/19574385/',
  },
];
