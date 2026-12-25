// Sourced facts, kept separate from model assumptions (see assumptions.ts).
// Every entry carries a tag so the UI can show *how* a number is known:
//   measured-mars    – measured / established for Mars itself
//   earth-experiment – measured in an Earth analogue experiment
//   assumption       – a reference value used illustratively in the model
//   proposed         – a hypothetical / proposed system, not demonstrated at scale
// Values are rounded to the precision the sources support; notes say so.

export type FactTag = 'measured-mars' | 'earth-experiment' | 'assumption' | 'proposed';

export interface Fact {
  id: string;
  label: string;
  value: number;
  unit: string;
  tag: FactTag;
  sourceUrl: string;
  note: string;
}

const JPL_MARS_AT_A_GLANCE =
  'https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/';
const MIT_MOXIE =
  'https://eaps.mit.edu/news-impact/with-perseverance-and-a-little-moxie-mit-is-going-to-mars/';
const NASA_PERSEVERANCE_INSTRUMENTS =
  'https://science.nasa.gov/mission/mars-2020-perseverance/science-instruments/';
const PUBMED_PERCHLORATE = 'https://pubmed.ncbi.nlm.nih.gov/19574385/';
const NASA_MARS_FACT_SHEET = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html';
const NASA_ECLSS_OXYGEN =
  'https://ntrs.nasa.gov/api/citations/20200001011/downloads/20200001011.pdf';
const BIOSPHERE2_OXYGEN_LOSS =
  'https://www.researchgate.net/publication/230892267_Oxygen_loss_in_biosphere_2';

export const FACTS: Fact[] = [
  {
    id: 'sol-hours',
    label: 'Length of a sol (Martian day)',
    value: 24.65,
    unit: 'Earth hours per sol',
    tag: 'measured-mars',
    sourceUrl: JPL_MARS_AT_A_GLANCE,
    note: 'A sol is about 24 h 39 min. The model uses SOL_HOURS = 24.65 exactly; all per-sol rates are converted with this factor, not 24.',
  },
  {
    id: 'mars-atmosphere-co2',
    label: 'Carbon dioxide share of the Mars atmosphere',
    value: 95,
    unit: '% CO2 by volume (approx.)',
    tag: 'measured-mars',
    sourceUrl: JPL_MARS_AT_A_GLANCE,
    note: 'The outside air is almost all CO2 — useful feedstock for plants and for a MOXIE-style generator, but it contains essentially no free oxygen to breathe.',
  },
  {
    id: 'mars-surface-pressure',
    label: 'Mars surface pressure',
    value: 0.6,
    unit: 'kPa (approx., <1% of Earth sea-level pressure)',
    tag: 'measured-mars',
    sourceUrl: JPL_MARS_AT_A_GLANCE,
    note: 'Under 1% of Earth sea-level pressure (~101 kPa). A dome must therefore hold its own pressure; opening it loses the cabin atmosphere.',
  },
  {
    id: 'mars-gravity',
    label: 'Mars surface gravity',
    value: 0.38,
    unit: 'g (fraction of Earth gravity)',
    tag: 'measured-mars',
    sourceUrl: JPL_MARS_AT_A_GLANCE,
    note: 'About 38% of Earth gravity. Shown for context; the gas-balance model does not depend on gravity.',
  },
  {
    id: 'mars-solar-irradiance',
    label: 'Sunlight at Mars orbit',
    value: 43,
    unit: '% of Earth value above the atmosphere (approx. 590 W/m2 vs 1361 W/m2)',
    tag: 'measured-mars',
    sourceUrl: NASA_MARS_FACT_SHEET,
    note: 'Above-atmosphere irradiance at mean distance. Surface light inside a dome is lower after dust and glazing losses, which the model applies separately.',
  },
  {
    id: 'moxie-power',
    label: 'MOXIE prototype power draw',
    value: 300,
    unit: 'W (approx.)',
    tag: 'measured-mars',
    sourceUrl: MIT_MOXIE,
    note: 'Historic prototype flown on Perseverance. It was a technology demonstration, not a crew-scale life-support system.',
  },
  {
    id: 'moxie-peak-rate',
    label: 'MOXIE peak oxygen production rate',
    value: 12,
    unit: 'g O2 per hour (peak)',
    tag: 'measured-mars',
    sourceUrl: NASA_PERSEVERANCE_INSTRUMENTS,
    note: 'Peak rate of the prototype — roughly enough for a small dog, far below one crew member\u2019s ~35 g/hour average need.',
  },
  {
    id: 'moxie-purity',
    label: 'MOXIE oxygen purity',
    value: 98,
    unit: '% purity (at least, approx.)',
    tag: 'measured-mars',
    sourceUrl: NASA_PERSEVERANCE_INSTRUMENTS,
    note: 'The oxygen produced was at least about 98% pure.',
  },
  {
    id: 'moxie-total-oxygen',
    label: 'MOXIE total oxygen produced',
    value: 122,
    unit: 'g O2 total over the mission',
    tag: 'measured-mars',
    sourceUrl: NASA_PERSEVERANCE_INSTRUMENTS,
    note: 'Total across all of its runs on Mars. Scaling this up to kilograms per sol is a proposal, not a demonstrated capability.',
  },
  {
    id: 'moxie-temperature',
    label: 'MOXIE solid-oxide operating temperature',
    value: 800,
    unit: '\u00B0C (approx.)',
    tag: 'measured-mars',
    sourceUrl: MIT_MOXIE,
    note: 'The solid-oxide electrolysis cell ran at about 800 \u00B0C, splitting CO2 as 2CO2 \u2192 2CO + O2. The carbon monoxide by-product must be kept out of the cabin.',
  },
  {
    id: 'crew-oxygen-reference',
    label: 'Crew oxygen use (reference value)',
    value: 0.84,
    unit: 'kg O2 per person per Earth day',
    tag: 'assumption',
    sourceUrl: NASA_ECLSS_OXYGEN,
    note: 'Illustrative life-support planning reference for an average crew member. Real use varies with body size and activity; the model treats it as a fixed assumption.',
  },
  {
    id: 'phoenix-perchlorate',
    label: 'Perchlorate in Martian soil (Phoenix landing site)',
    value: 0.5,
    unit: '% by weight (measured range 0.4\u20130.6%)',
    tag: 'measured-mars',
    sourceUrl: PUBMED_PERCHLORATE,
    note: 'Phoenix measured roughly 0.4\u20130.6% perchlorate salts in the soil — one reason raw regolith is modelled as a poor, potentially toxic growing medium until treated.',
  },
  {
    id: 'biosphere2-oxygen-decline',
    label: 'Biosphere 2 oxygen decline',
    value: 14,
    unit: '% O2 after 16 months (down from 21%)',
    tag: 'earth-experiment',
    sourceUrl: BIOSPHERE2_OXYGEN_LOSS,
    note: 'In the sealed Biosphere 2 experiment on Earth, oxygen fell from 21% to 14% in the first 16 months, driven largely by soil microbes respiring organic-rich soil — the cautionary tale behind the soil-respiration control in this model.',
  },
  {
    id: 'scaled-generator',
    label: 'Crew-scale MOXIE-style oxygen generator',
    value: 12,
    unit: 'kg O2 per sol (default scenario capacity)',
    tag: 'proposed',
    sourceUrl: MIT_MOXIE,
    note: 'Hypothetical scaled-up unit used in the simulation. No such crew-scale system has operated on Mars; its capacity and energy cost here are scenario assumptions, not measurements.',
  },
];

export const FACTS_BY_ID: Record<string, Fact> = Object.fromEntries(
  FACTS.map((f) => [f.id, f]),
);
