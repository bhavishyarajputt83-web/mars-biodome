type Props = { t: (h: string, e: string) => string };
export function Notes({ t }: Props) {
  return (
    <div className="notesBody">
      <h3>{t("मॉडल कैसे चलता है", "How the model works")}</h3>
      <p>
        {t(
          "हर सोल में 24 बराबर चरण हैं। एक सोल लगभग 24 घंटे 39 मिनट का है। गुंबद का आयतन 1,450 m³ है। शुरुआत 100 kPa, 20.9% O₂ और 800 ppm CO₂ से होती है। गैस का दबाव PV = nRT से निकलता है।",
          "24 equal steps per sol, about 24 h 39 min. The 1,450 m³ dome starts at 100 kPa with 20.9% O₂ and 800 ppm CO₂. Gas pressure follows PV = nRT.",
        )}
      </p>
      <p>
        {t(
          "O₂ बदलाव = प्रकाश संश्लेषण + मशीन + सुरक्षित भंडार − पौधों, मिट्टी और लोगों का श्वसन − रिसाव और निकास। बिना प्रकाश उत्पादन शून्य है। एक मोल CO₂ के बदले लगभग एक मोल O₂ मानते हैं। निकली ऑक्सीजन पानी से आती है। पुरानी पत्तियों के विघटन में भी ऑक्सीजन लगती है।",
          "O₂ change = photosynthesis + generator + reserve − plant, soil and crew respiration − gas losses. Production stops without light. Approximate one mole of oxygen per mole of CO₂ fixed. Released oxygen comes from water. Decomposition may consume much of a mature forest’s output.",
        )}
      </p>
      <p>
        {t(
          "हर व्यक्ति के लिए 0.84 kg O₂ प्रति पृथ्वी दिन का अनुमान है। मशीन 20.9 kPa तक भरती है। दोनों प्रयोगों में 18 kPa से नीचे 2 kg का अलग भंडार खुल सकता है। 23 kPa से ऊपर चेतावनी है। ये उदाहरण हैं, सुरक्षा सीमाएँ नहीं।",
          "Reference demand is 0.84 kg O₂ per Earth day per person. Auto targets 20.9 kPa. Both arms can draw from an independent 2 kg reserve below 18 kPa. Above 23 kPa triggers an alert. These are model assumptions, not safety limits.",
        )}{" "}
        <a href="https://ntrs.nasa.gov/api/citations/20210013975/downloads/Life%20Support%20Presentation%20to%20Space%20Portal%2004_21_2021%20V2.pdf">
          NASA ↗
        </a>
      </p>
      <p>
        {t(
          "32 kW की चरम सौर ऊर्जा और बैकअप पहले नियंत्रण, फिर ताप, पंप, लाइट और अंत में मशीन चलाते हैं। बैटरी 160 kWh की है। बाहरी CO₂ की सीमित आपूर्ति है। फसल की उपज, विकिरण की मात्रा और इंसानी सुरक्षा की भविष्यवाणी नहीं होती।",
          "A 32 kW peak array plus backup supplies controls, heating, pumps, lights, then electrolysis. Battery capacity is 160 kWh. Metered external CO₂ is available. Crop yields, radiation dose and human safety are outside this model.",
        )}
      </p>
    </div>
  );
}
export function Science({ t }: Props) {
  const evidence = [
    [
      0,
      "Phoenix · 2008",
      t(
        "एक स्थान पर 0.4–0.6% परक्लोरेट के साथ मैग्नीशियम, पोटैशियम और कैल्शियम मिले। कच्ची धूल में जड़ों को नुकसान हो सकता है।",
        "At one site, Phoenix found 0.4–0.6% perchlorate alongside magnesium, potassium and calcium. Raw material can stress roots.",
      ),
      "https://pubmed.ncbi.nlm.nih.gov/19574385/",
    ],
    [
      0,
      "Curiosity",
      t(
        "नाइट्रेट के प्रमाण मिले। इसका अर्थ यह नहीं कि पूरी सतह उपजाऊ है। पौधों को पोषण और जड़ों के लिए हवा चाहिए।",
        "Evidence of nitrates does not establish soil fertility. Crops still require available nutrients and aerated roots.",
      ),
      "https://www.jpl.nasa.gov/news/curiosity-rover-finds-biologically-useful-nitrogen-on-mars/",
    ],
    [
      0,
      "MOXIE",
      t(
        "300 W के उपकरण ने अधिकतम 12 g O₂ प्रति घंटा, कम से कम 98% शुद्धता और कुल 122 g उत्पादन दिखाया। इस मॉडल की बड़ी मशीन काल्पनिक है।",
        "The 300 W prototype reached 12 g O₂ per hour at ≥98% purity and produced 122 g in total. The scaled unit here is hypothetical.",
      ),
      "https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/",
    ],
    [
      0,
      "Mars Odyssey",
      t(
        "सतह के नीचे बर्फ के संकेत हैं। उसे निकालने, पिघलाने और साफ़ करने की व्यवस्था अलग चाहिए।",
        "Buried ice is mapped in some regions. Extraction, melting and purification would be separate systems.",
      ),
      "https://science.nasa.gov/photojournal/a-water-ice-map-for-mars/",
    ],
    [
      1,
      "Wageningen · 2019",
      t(
        "मंगल जैसी कृत्रिम मिट्टी में जैविक पदार्थ मिलाकर मूली, टमाटर और मटर जैसी फसलें उगाई गईं।",
        "Radish, tomato and pea were among the crops tested with amended simulated regolith on Earth.",
      ),
      "https://doi.org/10.1515/opag-2019-0051",
    ],
    [
      1,
      "Biosphere 2",
      t(
        "लगभग 16 महीनों में O₂ 21% से 14% हो गई। मिट्टी के सूक्ष्मजीवों का श्वसन अहम था।",
        "O₂ fell from about 21% to 14% over 16 months. Soil microbial respiration was an important sink.",
      ),
      "https://scixplorer.org/abs/1994EOSTr..75...33S/abstract",
    ],
    [
      1,
      "NASA · LMLSTP",
      t(
        "एक बंद कक्ष में गेहूँ ने एक व्यक्ति की ज़रूरत के बराबर ऑक्सीजन बनाई।",
        "Wheat supplied oxygen for one test subject in a controlled chamber trial.",
      ),
      "https://ntrs.nasa.gov/citations/20060023362",
    ],
    [
      1,
      "LIQUID 3",
      t(
        "बेलग्रेड में जल और सूक्ष्म शैवाल वाला फोटोबायोरिएक्टर CO₂ ग्रहण करता है।",
        "A photobioreactor in Belgrade uses microalgae in water to fix CO₂.",
      ),
      "https://www.undp.org/serbia/news/first-algae-air-purifier-serbia",
    ],
    [
      2,
      "ESA · MELiSSA",
      t(
        "जल, पोषक तत्व, पौधे और गैसों को जोड़कर पुनर्चक्रण की परिकल्पना है। मंगल पर आत्मनिर्भर जंगल का प्रमाण अभी नहीं है।",
        "Linked recycling compartments connect water, nutrients, plants and gases. No self-sufficient forest has been demonstrated on Mars.",
      ),
      "https://www.esa.int/ga/articles/closed-loop-compartments",
    ],
  ] as const;
  return (
    <div className="science">
      <div className="layout">
        <article className="panel sheet">
          <h2>{t("पृथ्वी और मंगल", "Earth and Mars")}</h2>
          <table>
            <thead>
              <tr>
                <th>{t("माप", "Measure")}</th>
                <th>{t("पृथ्वी", "Earth")}</th>
                <th>{t("मंगल", "Mars")}</th>
              </tr>
            </thead>
            <tbody>
              {[
                [t("दिन", "Day"), "24 h", "24 h 39 m"],
                [t("गुरुत्व", "Gravity"), "1 g", "0.38 g"],
                ["CO₂", "≈0.04%", "≈95%"],
                [t("वायुदाब", "Pressure"), "100%", "<1%"],
                [t("औसत ताप", "Mean temp."), "≈15°C", "≈−60°C"],
                [t("कक्षा में धूप", "Orbital light"), "100%", "≈43%"],
              ].map(([n, a, b]) => (
                <tr key={n}>
                  <td>{n}</td>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <a href="https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/">
              NASA JPL ↗
            </a>{" "}
            &nbsp;{" "}
            <a href="https://ntrs.nasa.gov/citations/19680005114">
              NASA · Solar ↗
            </a>
          </p>
        </article>
        <article className="panel sheet">
          <h2>{t("प्रस्तावित तकनीक", "Proposed systems")}</h2>
          <h3 className="orange">2CO₂ → 2CO + O₂</h3>
          <p>
            {t(
              "बाहरी हवा को छानकर दबाते हैं। लगभग 800°C पर बिजली से CO₂ टूटती है। विषैली CO को गुंबद से अलग रखते हैं।",
              "Filter and compress outside air. At roughly 800°C, electricity splits CO₂. Toxic CO is isolated outside the dome.",
            )}
          </p>
          <a href="https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/">
            MIT ↗
          </a>
          <p>
            {t(
              "काँच, धूल और मौसम पत्तियों तक आने वाली रोशनी बदलते हैं। UV और विकिरण से सुरक्षा अलग चाहिए। कच्ची धूल, संशोधित मिट्टी और मिट्टी रहित पोषक घोल की तुलना मॉडल में करें। गुंबद स्थानीय आवास है। इससे पूरे मंगल का वातावरण नहीं बदलता।",
              "Glass, dust and season change leaf light. Shielding against UV and ionizing radiation is separate. Compare raw dust, amended soil and soilless hydroponics. A local habitat does not terraform Mars.",
            )}
          </p>
        </article>
      </div>
      <div className="cards">
        {evidence.map(([j, n, d, url]) => (
          <article className="panel" key={n}>
            <small className="green">
              {
                [
                  t("मंगल पर माप", "Mars observation"),
                  t("पृथ्वी पर प्रयोग", "Earth experiment"),
                  t("प्रस्तावित प्रणाली", "Proposed design"),
                ][j]
              }
            </small>
            <h2>{n}</h2>
            <p>{d}</p>
            <a href={url} target="_blank" rel="noreferrer">
              {t("स्रोत देखें", "Read source")} ↗
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
