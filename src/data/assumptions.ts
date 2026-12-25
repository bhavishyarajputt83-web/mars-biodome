// Editable, illustrative model assumptions.
//
// NOTHING in this file is a measurement. These are the knobs the simulation
// turns so users can explore "what would have to be true" for a planted dome
// to hold its oxygen balance. Sourced facts live in facts.ts. There is
// deliberately no "trees per human" ratio: oxygen balance depends on area,
// maturity, light, CO2, water, nutrients, soil respiration, leaks and crew
// size together, which is exactly what the simulation integrates.

import type { Medium } from '../model/types';

export const ASSUMPTIONS = {
  // --- Photosynthesis -------------------------------------------------------
  // Gross O2 production capacity of a fully mature canopy if the reference
  // light level were sustained for a whole sol. Actual production is lower:
  // night, the light-saturation curve, dust, glazing, CO2, water, nutrients,
  // temperature and medium all scale it down step by step.
  grossCapacityKgO2PerM2PerSolAtReferenceLight: 0.06,
  referenceLightWm2: 400,
  // Michaelis–Menten half-saturation constants for the light and CO2 response.
  lightHalfSaturationWm2: 220,
  co2HalfSaturationPpm: 500,
  referenceCo2Ppm: 1500,
  co2FactorCap: 1.25,
  // Approx. top-of-atmosphere solar irradiance at Mars, used as the clear-sky
  // noon leaf-light ceiling before dust/glazing losses (see facts.ts).
  marsSolarConstantWm2: 590,
  sunriseHourOfSol: 6.2,
  sunsetHourOfSol: 18.4,
  temperatureOptimumC: 22,
  temperatureSigmaC: 13,

  // --- Respiration ----------------------------------------------------------
  // Plant respiration as a fraction of gross capacity, scaled by how much
  // biomass is actually present. Runs day and night.
  plantRespirationFractionOfCapacity: 0.11,
  // Soil/microbial decomposer respiration per planted m2 at soil factor 1 in
  // treated regolith, before medium/biomass scaling. The Biosphere 2 lesson:
  // this term can quietly dominate (see facts.ts).
  decomposerKgO2PerM2PerSol: 0.0016,
  biomassKgPerM2AtMaturity: 8,

  // --- Growing medium -------------------------------------------------------
  // Root-zone quality factor for plant production. Raw regolith is penalised
  // (perchlorates, no organics, poor structure); hydroponics is the reference.
  mediumFactors: {
    'regolith-raw': 0.45,
    'regolith-treated': 0.85,
    hydroponics: 1.0,
  } as Record<Medium, number>,
  // Decomposer activity by medium: treated soil carries the most biology,
  // hydroponics the least.
  decomposerMediumFactors: {
    'regolith-raw': 0.7,
    'regolith-treated': 1.0,
    hydroponics: 0.25,
  } as Record<Medium, number>,
  // Algae share bypasses the soil medium and is assumed slightly more
  // productive per m2, but depends on pumps/power.
  algaeCapacityFactor: 1.1,

  // --- Crew -----------------------------------------------------------------
  crewO2KgPerPersonPerEarthDay: 0.84, // reference value, see facts.ts
  crewRespiratoryQuotient: 0.82, // mol CO2 out per mol O2 in (assumption)
  crewWaterKgPerPersonPerEarthDay: 2.8,

  // --- Water ----------------------------------------------------------------
  // Transpiration circulation per kg of gross O2 produced. Most is recovered
  // by condensation (waterRecovery input); the unrecovered fraction is lost
  // from the liquid stock.
  waterUptakeKgPerKgGrossO2: 25,
  iceMeltKwhPerKg: 0.12,
  iceMeltMaxKgPerHour: 50,
  iceMeltBelowLiquidKg: 600,
  liquidWaterTargetKg: 1000,

  // --- Energy ---------------------------------------------------------------
  // Fraction of LED electrical power that arrives at the leaves as light.
  ledOpticalEfficacy: 0.35,
  // Hypothetical scaled electrolyzer (MOXIE-style) specific energy. The flown
  // prototype implied roughly 25 kWh/kg (300 W for ~12 g/h); a scaled unit is
  // *assumed* more efficient here. This is a proposal, not a measurement.
  electrolyzerSpecificEnergyKwhPerKgO2: 8,
  heaterBaseKw: 0.8,
  heaterKwPerKelvin: 0.035, // heat loss per K above the assumed ambient
  assumedMarsAmbientC: -60,
  pumpBaseKw: 0.8,
  pumpKwPer600M2: 0.7,
  monitoringKw: 0.4,
  batteryChargeEfficiency: 0.92,
  batteryMaxDischargeFractionPerHour: 0.25,
  storedO2ReleaseMaxKgPerHour: 2,

  // --- Thresholds (scenario assumptions, not medical/safety standards) ------
  minO2PartialPressureKpa: 12,
  excessO2Fraction: 0.3,
  ventPressureFactor: 1.15, // vent proportionally above 1.15x initial pressure
} as const;

export interface AssumptionInfo {
  id: string;
  label: string;
  value: number;
  unit: string;
  tag: 'assumption';
  note: string;
}

// Human-readable list for the UI's assumptions panel. Values are read from
// ASSUMPTIONS so the panel can never drift from the model.
export const ASSUMPTION_LIST: AssumptionInfo[] = [
  {
    id: 'gross-capacity',
    label: 'Gross photosynthesis capacity at maturity, reference light sustained a full sol',
    value: ASSUMPTIONS.grossCapacityKgO2PerM2PerSolAtReferenceLight,
    unit: 'kg O2/m2/sol',
    tag: 'assumption',
    note: 'Illustrative ceiling only. Night, light saturation, dust, glazing, CO2, water, nutrients, temperature and medium all reduce actual production.',
  },
  {
    id: 'plant-respiration',
    label: 'Plant respiration, fraction of gross capacity (day and night)',
    value: ASSUMPTIONS.plantRespirationFractionOfCapacity,
    unit: 'fraction',
    tag: 'assumption',
    note: 'Scaled by the biomass actually present, so seedlings respire far less than a mature forest.',
  },
  {
    id: 'decomposer-respiration',
    label: 'Soil decomposer respiration at soil factor 1 (treated regolith)',
    value: ASSUMPTIONS.decomposerKgO2PerM2PerSol,
    unit: 'kg O2/m2/sol',
    tag: 'assumption',
    note: 'The Biosphere 2 failure mode. The soil-respiration slider multiplies this term.',
  },
  {
    id: 'led-efficacy',
    label: 'LED optical efficacy (electrical power reaching leaves as light)',
    value: ASSUMPTIONS.ledOpticalEfficacy,
    unit: 'fraction',
    tag: 'assumption',
    note: 'Spread over the whole planted area, so a few kW of LED adds only a few W/m2.',
  },
  {
    id: 'electrolyzer-energy',
    label: 'Scaled electrolyzer specific energy (hypothetical)',
    value: ASSUMPTIONS.electrolyzerSpecificEnergyKwhPerKgO2,
    unit: 'kWh/kg O2',
    tag: 'assumption',
    note: 'The flown MOXIE prototype implied ~25 kWh/kg; this assumes a larger, more efficient unit. Not demonstrated at crew scale.',
  },
  {
    id: 'heater-load',
    label: 'Heater base load (plus per-kelvin heat loss)',
    value: ASSUMPTIONS.heaterBaseKw,
    unit: 'kW',
    tag: 'assumption',
    note: `Plus ${ASSUMPTIONS.heaterKwPerKelvin} kW per kelvin above an assumed ${ASSUMPTIONS.assumedMarsAmbientC} \u00B0C ambient.`,
  },
  {
    id: 'pump-load',
    label: 'Pump/irrigation base load (plus area term)',
    value: ASSUMPTIONS.pumpBaseKw,
    unit: 'kW',
    tag: 'assumption',
    note: `Plus ${ASSUMPTIONS.pumpKwPer600M2} kW per 600 m2 planted. Monitoring/base systems add ${ASSUMPTIONS.monitoringKw} kW.`,
  },
  {
    id: 'water-uptake',
    label: 'Transpiration circulation per kg gross O2',
    value: ASSUMPTIONS.waterUptakeKgPerKgGrossO2,
    unit: 'kg water/kg O2',
    tag: 'assumption',
    note: 'Most is condensed and recovered; the unrecovered fraction drains the liquid stock.',
  },
  {
    id: 'crew-rq',
    label: 'Crew respiratory quotient (CO2 out / O2 in, molar)',
    value: ASSUMPTIONS.crewRespiratoryQuotient,
    unit: 'mol/mol',
    tag: 'assumption',
    note: 'Crew oxygen use itself uses the 0.84 kg/person/Earth-day reference (see facts).',
  },
  {
    id: 'min-o2-partial',
    label: 'Low-oxygen warning threshold (scenario assumption)',
    value: ASSUMPTIONS.minO2PartialPressureKpa,
    unit: 'kPa O2 partial pressure',
    tag: 'assumption',
    note: 'A modelling threshold for the verdict, not a medical or safety standard.',
  },
  {
    id: 'excess-o2',
    label: 'Excess-oxygen threshold (scenario assumption)',
    value: ASSUMPTIONS.excessO2Fraction,
    unit: 'O2 fraction of cabin gas',
    tag: 'assumption',
    note: 'Above this fraction the model flags excess oxygen (fire-risk territory in reality).',
  },
];
