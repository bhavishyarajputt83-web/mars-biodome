# Mars Biodome 3D · मंगल बायोडोम

**क्या पेड़ अकेले गुंबद की ऑक्सीजन सँभाल सकते हैं?**  
Switch off one oxygen generator, keep the rest of the life support running, and watch the two atmospheres diverge. Explore the habitat in Hindi or English. The scene combines two AI-generated concept illustrations with a separate interactive Three.js model.

![A sealed greenhouse on Mars](public/media/dome.svg)

## जल्दी शुरू करें

हिंदी में ऐप खोलकर **ऑक्सीजन मशीन बंद करें** दबाएँ। 30 सोल की तुलना **परिणाम** में देखें। मशीन के अलावा बाकी प्रणालियों की सेटिंग एक जैसी रहती है। **3D मॉडल** में उँगली से घुमाएँ या तीर वाली कुंजियाँ दबाएँ। छत छिपाने से दबाव नहीं बदलता। **गुंबद खोलें** दबाने पर दबाव का प्रयोग समाप्त होता है।

## Run and share

Use Node.js 24 and npm. Run these commands in the folder containing this README and the 3D app's package.json. In the combined repository that folder is `biodome-3d/`.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run portable
npm run preview
```

Open `dist/Mars-Biodome.html` directly in a modern browser to use the single-file edition offline. A normal hosted build uses `dist/index.html`. No accounts, tokens, API calls or runtime AI services are required. Local storage is optional. Share copies the scenario settings and starts from the beginning. A hosted link is portable across devices. A file URL only identifies a location on your own device. Use the HTML file itself for offline sharing.

## Try these experiments

1. Compare auto support and generator shutdown. The time controls replay the precomputed trajectory. Results and CSV cover the chosen window. Change the duration between 7, 30 and 90 sols. Restarting a scenario resets the experiment.
2. Select seedlings, mature forest, crops and algae, dust storm or active soil. Try zero crew and change the growing medium. The two sides can diverge in energy availability because only one uses the generator.
3. In 3D, drag, pinch or use the arrow keys, toggle orbit, hide the roof and download the visible scene as GLB. A WebGL 2 browser is required for 3D. The two illustrated views still work without WebGL. The GLB export uses EXT_mesh_gpu_instancing. The scene is schematic and its scale is independent of the gas model.
4. Blackout disconnects all power, including the battery. Opening the dome instead terminates the model at a simplified Mars pressure. Restoring the machine during playback changes the remainder of B. At the end, reset or rerun.
5. Use Results to download both trajectories as CSV, or print to PDF. The chart has a daily data table. The first warning follows a deterministic priority order. A positive oxygen balance can coexist with excessive CO₂ or other failures.

## Example output

With the included assumptions, 250 m², 95% maturity, four people and 30 sols, final oxygen partial pressure is about 20.95 kPa under automatic control and 18.55 kPa with the generator off. Both scenarios have an excessive CO₂ alert. The generator consumes external CO₂, so it cannot scrub cabin gas. These numbers describe the software and do not predict human survival.

## How the experiment works

- `src/model.ts` contains assumptions, input bounds, a pure state transition, paired simulations, summary logic and CSV generation. One sol is 24 h 39 min 35 s. A step is one twenty-fourth of a sol, starting at local noon.
- Chamber volume is 1,450 m³. The ideal gas equation converts molar inventories at the current temperature to pressure. Initial dry gas is 20.9% O₂, 800 ppm CO₂ and the remainder inert. Losses include leakage and overpressure venting above 102 kPa. A 1,500 mol inert reserve can restore pressure toward 99 kPa. O₂ backup stock is 2 kg, metered below 18 kPa in both arms when control power exists.
- Gross O₂ starts from an illustrative 0.00285 kg per mature m² per hour at reference light, scaled by canopy stage, light, water, nutrients, root medium, temperature, available CO₂ and crop mix. One mole of CO₂ fixed yields approximately one mole of O₂ in this model. The oxygen atoms come from water. External CO₂ dosing is capped. Crew demand uses 0.84 kg O₂ per Earth day. Respiration represents separate plant, crew and decomposer loads with simplified 1:1 reverse gas exchange.
- Gas balance in kg equals photosynthesis plus generator output and reserve delivery minus all respiration and gas losses. A forecast is labeled falling when chamber oxygen drops by more than 0.05 kg over the window. Alerts and controller set points are illustrative, never safety limits.
- Generation uses an assumed 28 kWh/kg with throttling. Runtime is equivalent full-load hours. A 32 kW peak solar system and adjustable steady supply serve controls, heat, pumps, LEDs and the generator in that order. Battery storage is capped at 160 kWh. Dust affects both power and canopy light. Water recycling is immediate with a configurable loss. Photosynthetic water use is tracked separately.
- No seasonal orbit, crop harvest, detailed carbon cycle, disease, long-term tree growth, atmospheric chemistry, fire risk, radiation dose, water extraction economics or structural loads are simulated. No tree count guarantees self-sufficiency. Plant maturity is a user-selected snapshot.
- `src/main.tsx` provides the bilingual controls, views and graph. `src/world.ts` builds the original 3D geometry, lighting, terrain, trees and life support hardware. `public/media/` holds the AI concept art as self-contained SVGs embedding WebP data. `src/science.tsx` has the evidence notes. All UI fonts and graphics ship locally.

## Evidence

- [Mars conditions, JPL](https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/) and [light for Mars agriculture](https://ntrs.nasa.gov/citations/20040087941)
- [NASA MOXIE measurements](https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/) and [MIT on solid oxide electrolysis](https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/)
- [Phoenix soluble chemistry](https://pubmed.ncbi.nlm.nih.gov/19574385/), [Curiosity nitrogen](https://www.jpl.nasa.gov/news/curiosity-rover-finds-biologically-useful-nitrogen-on-mars/) and [Mars ice](https://science.nasa.gov/photojournal/a-water-ice-map-for-mars/)
- [Regolith simulant experiments](https://doi.org/10.1515/opag-2019-0051), [NASA closed chamber trials](https://ntrs.nasa.gov/citations/20060023362), [Biosphere 2](https://scixplorer.org/abs/1994EOSTr..75...33S/abstract), [MELiSSA](https://www.esa.int/ga/articles/closed-loop-compartments) and [LIQUID 3](https://www.undp.org/serbia/news/first-algae-air-purifier-serbia)

## Checks and deployment

Unit tests use the built-in Node test runner. After the portable build, set the CHROME_PATH environment variable to a Chromium executable and run `npm run test:ui`. The smoke test checks 360 px and desktop views, languages, charts, 3D export, CSV and emergency controls.

The repository-root workflow `.github/workflows/biodome-3d.yml` detects both the standalone project and the nested 3D folder. It builds on main and provides an offline HTML artifact. Pages deployment is opt-in. Enable Pages with GitHub Actions and set the repository variable PUBLISH_BIODOME_3D to true only if this project should occupy the repository's Pages site. Verify the intended audience and plan availability first. Leave unset to keep the workflow build-only.
