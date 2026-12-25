# Mars Biodome — क्या पेड़ अकेले गुंबद की ऑक्सीजन सँभाल सकते हैं?

मंगल पर एक बंद, दबाव वाले गुंबद की कल्पना कीजिए: अंदर जंगल, फसलें और शैवाल के टैंक हैं, साथ में एक बिजली से चलने वाली ऑक्सीजन मशीन। अब मशीन बंद कर दीजिए — क्या पौधे अकेले दल की ऑक्सीजन सँभाल पाएँगे, या संतुलन धीरे-धीरे बिगड़ जाएगा?

**Mars Biodome** एक द्विभाषी (हिंदी पहले, अंग्रेज़ी विकल्प) शैक्षणिक सिमुलेशन है जो ठीक यही प्रयोग चलाता है। एक ही परिदृश्य दो बार चलता है — रन A मशीन चालू रखकर, रन B मशीन बंद करके — और आप हर मान्यता (रोपा क्षेत्र, दल का आकार, धूल, मिट्टी की साँस, रिसाव…) बदलकर देख सकते हैं कि नतीजा कितना बदलता है।

> ⚠️ **ईमानदार चेतावनी:** यह एक शैक्षणिक सिमुलेशन है। यह मंगल से मापा गया डेटा नहीं है, जीवित रहने की कोई गारंटी नहीं देता, और असली आवास बनाने के लिए इंजीनियरिंग मार्गदर्शन भी नहीं है। हर संख्या आपके चुने परिदृश्य और नीचे लिखी मान्यताओं का नतीजा है। किसी ने भी — मंगल पर या पृथ्वी पर — ऐसा जंगल नहीं चलाया जो बिना मशीन-सहारे के दल की ऑक्सीजन लंबे समय तक सँभाले।

---

## English summary

**Mars Biodome** is a bilingual (Hindi-first, English switch) educational simulation. Inside a sealed, pressurised dome on Mars sit a forest, crops and algae tanks — plus one electric oxygen generator. The core experiment switches that generator off: Run A keeps it on, Run B turns it off, and the two runs are compared directly. Every assumption (planted area, crew size, dust, soil respiration, leaks…) is adjustable, so you can see how sensitive the answer is.

> ⚠️ **Honest disclaimer:** this is an educational simulation. It is **not** measured Mars data, **not** a survival guarantee, and **not** engineering guidance for building a real habitat. Nobody has run a forest — on Mars or on Earth — that carries a crew's oxygen long-term without machine support.

## चलाएँ / Getting started

आवश्यकता: Node.js 20 या नया।

```bash
npm install     # निर्भरताएँ लगाएँ / install dependencies
npm run dev     # विकास सर्वर / dev server (Vite)
npm test        # परीक्षण / run the test suite (Vitest)
npm run build   # प्रोडक्शन बिल्ड / typecheck + production build into dist/
npm run preview # बिल्ड का पूर्वावलोकन / preview the production build
npm run typecheck
```

## बनावट / Architecture

- **React + Vite + strict TypeScript.** कोई बैकएंड नहीं; सब कुछ ब्राउज़र में चलता है।
- `src/model/` — शुद्ध, निश्चित (deterministic) सिमुलेशन मॉडल। SI इकाइयाँ, कोई यादृच्छिकता नहीं: एक ही परिदृश्य हर बार एक ही नतीजा देता है। मॉडल UI से अलग है और इकाई-परीक्षणों से जाँचा जाता है।
- `src/i18n/strings.ts` — पूरा द्विभाषी शब्दकोश। हिंदी (देवनागरी) डिफ़ॉल्ट है; अंग्रेज़ी में दोनों भाषाओं की कुंजियाँ बिल्कुल समान हैं (प्रकार-जाँच और परीक्षण दोनों से सुनिश्चित)।
- `src/data/evidence.ts` — सबूत सामग्री, हर दावे पर ईमानदारी-चिह्न के साथ: `measured-mars` (मंगल पर मापा गया), `earth-experiment` (पृथ्वी का प्रयोग), `assumption` (मान्यता), `proposed` (प्रस्ताव)।
- `src/components/` — गुंबद का दृश्य, चार्ट और नियंत्रण।
- `tests/` — Vitest परीक्षण (मॉडल, i18n, सबूत डेटा)।

## मॉडल का गणित / Model math

मॉडल हर घंटे (1 सोल = 24.65 घंटे) गैस, पानी और बिजली का हिसाब आगे बढ़ाता है।

**गैस का नियम (ideal gas law):**

```
PV = nRT
```

दबाव `P`, आयतन `V`, गैस की मात्रा `n` (मोल), तापमान `T`। ऑक्सीजन का आंशिक दबाव इसी से निकलता है: `pO₂ = xO₂ · P`, जहाँ `xO₂` हवा में ऑक्सीजन का मोल-अंश है।

**प्रकाश-संश्लेषण और साँस (stoichiometry):**

```
6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂        (प्रकाश-संश्लेषण)
C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O        (साँस, उल्टी दिशा)
```

हर 6 मोल CO₂ बँधने पर 6 मोल O₂ निकलती है। पौधे दिन में बनाते हैं; पौधे, दल और मिट्टी के सूक्ष्मजीव रात-दिन खर्च करते हैं।

**दो संतुलन, अलग-अलग (biological vs whole-dome balance):**

```
जैविक संतुलन      = कुल प्रकाश-संश्लेषण − पौधों की साँस − मिट्टी की साँस
पूरे गुंबद का संतुलन = जैविक संतुलन − दल की खपत − रिसाव
                      + मशीन का उत्पादन + भंडार से छोड़ी गई ऑक्सीजन
```

पौधे अकेले संतुलन में हों तब भी दल और रिसाव पूरे गुंबद को घाटे में डाल सकते हैं — इसलिए दोनों संख्याएँ अलग दिखाई जाती हैं। परिपक्व जंगल की शुद्ध कमाई लगभग शून्य की ओर जाती है, क्योंकि साँस और सड़न उत्पादन को खा जाते हैं।

**बिजली का क्रम (energy priority):** सौर पैनल (मंगल पर धूप पृथ्वी की ~43%, धूल में और कम) और वैकल्पिक बैकअप बिजली पहले ज़रूरी भार (पंप, हीटर) को, फिर LED रोशनी को, फिर ऑक्सीजन मशीन को मिलती है। बैटरी कमी पूरी करती है; खाली होने पर भार कटता है — पंप बंद तो सिंचाई और शैवाल भी बंद।

**पानी:** बर्फ़ का सीमित भंडार, पुनःप्राप्ति (recycling) का अंश, और हर सोल होने वाला नुकसान — पानी खत्म हो तो प्रयोग ऑक्सीजन से पहले रुक जाता है।

## दायरा और सीमाएँ / Scope and limitations

मॉडल में **नहीं** है: विकिरण/पराबैंगनी का नुकसान, बीमारी व कीट, मिट्टी की पूरी रसायन-प्रक्रिया (परक्लोरेट का धीमा असर सरल रखा गया है), दल का स्वास्थ्य व मनोविज्ञान, 0.38 g गुरुत्व का असर, पैनलों पर धूल जमना। वृद्धि-दरें और साँस-गुणांक पृथ्वी के प्रयोगों से प्रेरित सरल अनुमान हैं; मंगल पर उनके असली मान अज्ञात हैं — इसीलिए हर मान बदला जा सकता है, और नतीजे को मान्यताओं के साथ ही पढ़ना चाहिए।

## स्रोत / Sources

सबूत वाले हिस्से के सभी दावे इन्हीं स्रोतों पर टिके हैं:

- NASA JPL, *Mars at a Glance* — https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/
- NASA, *Mars 2020 Perseverance science instruments* — https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/
- MIT EAPS, *With Perseverance and a little MOXIE* — https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/
- Hecht et al., Phoenix perchlorate measurement — https://pubmed.ncbi.nlm.nih.gov/19574385/
- NASA JPL, *Curiosity finds biologically useful nitrogen* — https://www.jpl.nasa.gov/news/curiosity-rover-finds-biologically-useful-nitrogen-on-mars/
- *Crops in simulated Martian regolith* (Open Agriculture) — https://doi.org/10.1515/opag-2019-0051
- NASA NTRS 20040087941 — https://ntrs.nasa.gov/citations/20040087941
- NASA NTRS 19680005114 — https://ntrs.nasa.gov/citations/19680005114
- NASA, *A Water-Ice Map for Mars* — https://science.nasa.gov/photojournal/a-water-ice-map-for-mars/
- NASA NTRS 20060023362 — https://ntrs.nasa.gov/citations/20060023362
- Biosphere 2 atmosphere report, EOS 1994 — https://scixplorer.org/abs/1994EOSTr..75...33S/abstract
- ESA, *Closed-loop compartments* (MELiSSA) — https://www.esa.int/ga/articles/closed-loop-compartments
- UNDP Serbia, *First algae air purifier* — https://www.undp.org/serbia/news/first-algae-air-purifier-serbia

## GitHub Pages पर प्रकाशन / Publishing to GitHub Pages

रिपॉज़िटरी का नाम: **`mars-biodome`**।

1. रिपॉज़िटरी को GitHub पर `mars-biodome` नाम से बनाएँ और `main` शाखा पुश करें।
2. रिपॉज़िटरी की **Settings → Pages** में जाकर स्रोत **GitHub Actions** चुनें। ⚠️ यह कदम हाथ से करना पड़ता है — वर्कफ़्लो अपने-आप Pages चालू नहीं कर सकता।
3. `.github/workflows/pages.yml` हर `main` पुश (या हाथ से चलाने) पर बिल्ड करके `dist/` को Pages पर तैनात करता है।
4. `.github/workflows/ci.yml` हर पुश और pull request पर typecheck, परीक्षण और बिल्ड चलाता है।

Vite का `base: './'` रखा गया है, ताकि साइट किसी भी उप-पथ (जैसे `username.github.io/mars-biodome/`) पर सही चले।

## योगदान / Contributing

देखें [CONTRIBUTING.md](CONTRIBUTING.md)। संक्षेप में: तथ्यात्मक दावों के साथ स्रोत ज़रूरी है, और हिंदी की समीक्षा का विशेष स्वागत है।

## लाइसेंस / License

[MIT](LICENSE) © 2026 Bhavishya Rajput
