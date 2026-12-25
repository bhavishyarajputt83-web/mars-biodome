// Mars Biodome simulation model.
//
// Pure and deterministic: no Math.random, no Date, no I/O. Same inputs always
// produce the same series. Fixed step = 1 Earth hour (RunOptions.stepHours may
// override); a sol is SOL_HOURS = 24.65 Earth hours.
//
// Conventions
// - Gas stocks are moles; pressure from PV = nRT at the cabin setpoint
//   temperature (a simplification: pressure is not re-derived from a falling
//   cabin temperature during a power-off stress test, but plant temperature
//   response is — see effectiveTemperatureC).
// - biologicalBalance = gross photosynthesis - plant respiration - soil
//   decomposer respiration. Crew, generator, leaks and venting are separate
//   terms; wholeDomeO2 includes all of them.
// - Stoichiometry: 1 mol O2 released per mol CO2 fixed, consuming 1 mol H2O;
//   respiration reverses it. Crew CO2 output uses the assumed respiratory
//   quotient. The generator splits outside CO2 (2CO2 -> 2CO + O2) and the CO
//   is isolated outside the cabin, so it never enters cabin gas.
// - Stocks are floored at zero; demand that cannot be met is capped, never
//   allowed to drive a stock negative.

import { ASSUMPTIONS as A } from '../data/assumptions';
import {
  MOLAR,
  R_GAS,
  SOL_HOURS,
  type GeneratorMode,
  type LimitingResource,
  type RunOptions,
  type RunResult,
  type ScenarioInputs,
  type SimState,
  type StepResult,
  type Verdict,
} from './types';

export interface StepOptions {
  generatorMode?: GeneratorMode;
  allPowerOff?: boolean;
  openDome?: boolean;
  stepHours?: number; // default 1 Earth hour
}

const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));
const clamp01 = (v: number): number => clamp(v, 0, 1);

// ---------------------------------------------------------------------------
// Scenario construction
// ---------------------------------------------------------------------------

/**
 * Default: a grown-forest snapshot (not seedlings). Tuned so run B (generator
 * off) is near balance but slowly falling — leak + crew slightly exceed the
 * biological surplus at the CO2 level the dosing can sustain — while run A
 * (generator auto) holds the initial O2 partial pressure.
 */
export function defaultInputs(): ScenarioInputs {
  return {
    plantedAreaM2: 600,
    canopyMaturity: 0.85,
    crewCount: 4,
    lightTransmission: 0.75,
    dustOpacity: 0.15,
    ledPowerKw: 6,
    waterRecovery: 0.92,
    temperatureC: 21,
    co2DosingKgPerSol: 2,
    nutrientSupply: 0.85,
    medium: 'regolith-treated',
    leakRatePerSol: 0.002,
    generatorCapacityKgPerSol: 12,
    soilRespirationFactor: 1,
    algaeFraction: 0.15,
    backupPowerKw: 4,
    solarArrayKwPeak: 60,
    batteryKwhCapacity: 400,
    iceReserveKg: 60000,
    storedO2Kg: 300,
    domeVolumeM3: 6000,
    initialPressureKpa: 70,
    initialO2Fraction: 0.21,
    initialCO2Ppm: 1500,
  };
}

export const presets: Record<string, Partial<ScenarioInputs>> = {
  seedlings: {
    plantedAreaM2: 600,
    canopyMaturity: 0.08,
    algaeFraction: 0.05,
    nutrientSupply: 0.7,
  },
  'established-forest': {
    plantedAreaM2: 900,
    canopyMaturity: 0.95,
    algaeFraction: 0.1,
    co2DosingKgPerSol: 4,
    initialCO2Ppm: 2500,
    nutrientSupply: 0.9,
  },
  'crops-algae': {
    plantedAreaM2: 400,
    canopyMaturity: 0.7,
    algaeFraction: 0.6,
    medium: 'hydroponics',
    nutrientSupply: 0.95,
    ledPowerKw: 10,
    co2DosingKgPerSol: 3,
  },
  'dust-storm': {
    dustOpacity: 0.92,
    ledPowerKw: 10,
  },
  'high-soil-respiration': {
    soilRespirationFactor: 3,
    medium: 'regolith-raw',
    canopyMaturity: 0.85,
  },
};

export const PRESETS = presets;

export const PRESET_LABELS: Record<string, string> = {
  seedlings: 'Seedlings',
  'established-forest': 'Established forest',
  'crops-algae': 'Crops + algae',
  'dust-storm': 'Dust storm',
  'high-soil-respiration': 'High soil respiration',
};

/** Worked example with a clearly positive biological balance. */
export function examplePositive(): ScenarioInputs {
  return {
    ...defaultInputs(),
    plantedAreaM2: 1200,
    canopyMaturity: 1,
    crewCount: 1,
    lightTransmission: 0.9,
    dustOpacity: 0,
    ledPowerKw: 15,
    waterRecovery: 0.97,
    co2DosingKgPerSol: 12,
    initialCO2Ppm: 6000,
    nutrientSupply: 1,
    medium: 'hydroponics',
    leakRatePerSol: 0.0005,
    algaeFraction: 0.5,
    backupPowerKw: 6,
    solarArrayKwPeak: 90,
    batteryKwhCapacity: 800,
  };
}

/** Worked example with a clear biological deficit: seedlings, crew, dust. */
export function exampleDeficit(): ScenarioInputs {
  return {
    ...defaultInputs(),
    plantedAreaM2: 300,
    canopyMaturity: 0.08,
    crewCount: 6,
    dustOpacity: 0.8,
    ledPowerKw: 0,
    co2DosingKgPerSol: 0.5,
    nutrientSupply: 0.5,
    medium: 'regolith-raw',
    algaeFraction: 0,
  };
}

// ---------------------------------------------------------------------------
// Gas helpers (PV = nRT at the cabin setpoint temperature)
// ---------------------------------------------------------------------------

export function totalMol(state: SimState): number {
  return state.o2Mol + state.co2Mol + state.inertMol;
}

export function pressureKpa(state: SimState, inputs: ScenarioInputs): number {
  const tKelvin = inputs.temperatureC + 273.15;
  return (totalMol(state) * R_GAS * tKelvin) / inputs.domeVolumeM3 / 1000;
}

export function o2Fraction(state: SimState): number {
  const total = totalMol(state);
  return total > 0 ? state.o2Mol / total : 0;
}

export function o2PartialKpa(state: SimState, inputs: ScenarioInputs): number {
  return pressureKpa(state, inputs) * o2Fraction(state);
}

export function co2Ppm(state: SimState): number {
  const total = totalMol(state);
  return total > 0 ? (state.co2Mol / total) * 1e6 : 0;
}

/** Daylight curve 0..1: sinusoidal between sunrise and sunset hours of sol. */
export function daylightAt(hourOfSol: number): number {
  const { sunriseHourOfSol: rise, sunsetHourOfSol: set } = A;
  if (hourOfSol <= rise || hourOfSol >= set) return 0;
  return Math.sin((Math.PI * (hourOfSol - rise)) / (set - rise));
}

/** Leaf-level light (W/m2) from sun through dust+glazing plus LED spread. */
export function leafLightWm2(
  inputs: ScenarioInputs,
  daylight: number,
  ledActualKw: number,
): number {
  const solar =
    A.marsSolarConstantWm2 * daylight * (1 - inputs.dustOpacity * 0.85) * inputs.lightTransmission;
  const led =
    (Math.max(0, ledActualKw) * 1000 * A.ledOpticalEfficacy) / Math.max(1, inputs.plantedAreaM2);
  return solar + led;
}

function lightFactor(leafLight: number): number {
  // Michaelis–Menten, normalised to 1 at the reference light level.
  const response = leafLight / (leafLight + A.lightHalfSaturationWm2);
  const reference = A.referenceLightWm2 / (A.referenceLightWm2 + A.lightHalfSaturationWm2);
  return response / reference;
}

function co2Factor(ppm: number): number {
  const response = ppm / (ppm + A.co2HalfSaturationPpm);
  const reference = A.referenceCo2Ppm / (A.referenceCo2Ppm + A.co2HalfSaturationPpm);
  return Math.min(A.co2FactorCap, response / reference);
}

function temperatureFactor(tempC: number): number {
  const z = (tempC - A.temperatureOptimumC) / A.temperatureSigmaC;
  return Math.exp(-0.5 * z * z);
}

function maturityFactor(maturity: number): number {
  return Math.pow(clamp01(maturity), 0.8);
}

/**
 * Effective plant temperature. Normally the setpoint (minus a penalty if the
 * heater is shed). With all power off there is no heating, so the cabin is
 * assumed to cool ~8 K per sol toward a -40 C floor — SimState has no
 * temperature field, so this is derived from elapsed sols and documented here.
 */
function effectiveTemperatureC(
  state: SimState,
  inputs: ScenarioInputs,
  allPowerOff: boolean,
  heaterFraction: number,
): number {
  if (allPowerOff) return Math.max(-40, inputs.temperatureC - state.sol * 8);
  return inputs.temperatureC - (1 - heaterFraction) * 12;
}

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------

export function initialState(inputs: ScenarioInputs): SimState {
  const tKelvin = inputs.temperatureC + 273.15;
  const total = (inputs.initialPressureKpa * 1000 * inputs.domeVolumeM3) / (R_GAS * tKelvin);
  const o2Mol = total * inputs.initialO2Fraction;
  const co2Mol = total * (inputs.initialCO2Ppm / 1e6);
  const inertMol = Math.max(0, total - o2Mol - co2Mol);
  // Liquid water is drawn from the ice reserve: a working stock of 1500 kg
  // when the reserve allows, otherwise half the reserve.
  const waterKg = inputs.iceReserveKg >= 1500 ? 1500 : inputs.iceReserveKg * 0.5;
  return {
    sol: 0,
    hourOfSol: 6, // start just before sunrise
    o2Mol,
    co2Mol,
    inertMol,
    storedO2Mol: inputs.storedO2Kg / MOLAR.o2,
    waterKg,
    iceKg: Math.max(0, inputs.iceReserveKg - waterKg),
    batteryKwh: inputs.batteryKwhCapacity * 0.8,
    biomassKg: inputs.plantedAreaM2 * inputs.canopyMaturity * A.biomassKgPerM2AtMaturity,
    generatorRuntimeHours: 0,
    cumulative: {
      grossO2Kg: 0,
      plantRespO2Kg: 0,
      decomposerO2Kg: 0,
      crewO2Kg: 0,
      generatorO2Kg: 0,
      leakO2Kg: 0,
      co2DosedKg: 0,
      co2FixedKg: 0,
      energyUsedKwh: 0,
      energyGeneratedKwh: 0,
      waterLostKg: 0,
      ventedO2Kg: 0,
    },
    flags: [],
    ended: false,
  };
}

function cloneState(state: SimState): SimState {
  return {
    ...state,
    cumulative: { ...state.cumulative },
    flags: [...state.flags],
  };
}

function addFlag(state: SimState, flag: string): void {
  if (!state.flags.includes(flag)) state.flags.push(flag);
}

function limitingFor(args: {
  inputs: ScenarioInputs;
  pressure: number;
  o2Partial: number;
  ppm: number;
  waterFactor: number;
  loadShed: boolean;
  pressureLost: boolean;
}): LimitingResource {
  const { inputs } = args;
  const targetO2Partial = inputs.initialPressureKpa * inputs.initialO2Fraction;
  if (args.pressureLost) return 'pressure';
  if (args.o2Partial < A.minO2PartialPressureKpa || args.o2Partial < targetO2Partial * 0.92) {
    return 'oxygen';
  }
  if (args.loadShed) return 'energy';
  if (args.waterFactor < 0.6) return 'water';
  if (args.ppm < 450) return 'co2';
  if (inputs.nutrientSupply < 0.3) return 'nutrients';
  if (args.pressure < inputs.initialPressureKpa * 0.65) return 'pressure';
  return 'none';
}

// ---------------------------------------------------------------------------
// One step (default 1 Earth hour)
// ---------------------------------------------------------------------------

export function step(
  prev: SimState,
  inputs: ScenarioInputs,
  opts: StepOptions = {},
): StepResult {
  const dt = opts.stepHours ?? 1;
  const mode: GeneratorMode = opts.generatorMode ?? 'auto';
  const allPowerOff = opts.allPowerOff ?? false;
  const state = cloneState(prev);
  const daylight = daylightAt(prev.hourOfSol);
  const perSol = (kgThisStep: number): number => (kgThisStep / dt) * SOL_HOURS;

  const finish = (partial: Partial<StepResult>): StepResult => ({
    state,
    grossO2KgPerSol: 0,
    respirationO2KgPerSol: 0,
    biologicalBalanceKgPerSol: 0,
    wholeDomeO2KgPerSol: 0,
    crewO2KgPerSol: 0,
    generatorO2KgPerSol: 0,
    solarKw: 0,
    loadKw: 0,
    daylight,
    leafLightWm2: 0,
    pressureKpa: pressureKpa(state, inputs),
    o2PartialKpa: o2PartialKpa(state, inputs),
    co2Ppm: co2Ppm(state),
    o2Fraction: o2Fraction(state),
    generatorOn: false,
    pumpsOn: false,
    heaterOn: false,
    limiting: 'none',
    ...partial,
  });

  if (prev.ended) return finish({ limiting: 'pressure' });

  // --- Open dome: cabin gas vents toward Mars ambient (~0.6 kPa) -----------
  if (opts.openDome) {
    const pressureBefore = pressureKpa(state, inputs);
    const scale = pressureBefore > 0 ? Math.min(1, 0.6 / pressureBefore) : 0;
    const ventedO2Kg = state.o2Mol * (1 - scale) * MOLAR.o2;
    state.o2Mol *= scale;
    state.co2Mol *= scale;
    state.inertMol *= scale;
    state.cumulative.ventedO2Kg += ventedO2Kg;
    addFlag(state, 'pressure-lost');
    state.ended = true;
    advanceClock(state, dt);
    return finish({
      wholeDomeO2KgPerSol: perSol(-ventedO2Kg),
      limiting: 'pressure',
    });
  }

  // --- Energy: generation, desired loads, priority allocation --------------
  // Priority: heater, pumps/irrigation (incl. ice melt), monitoring, LEDs,
  // electrolyzer last. Shortfalls shed in reverse priority.
  const solarKw = allPowerOff
    ? 0
    : inputs.solarArrayKwPeak * daylight * (1 - inputs.dustOpacity * 0.9);
  const backupKw = allPowerOff ? 0 : inputs.backupPowerKw;
  const generationKw = solarKw + backupKw;

  const heaterDesiredKw = allPowerOff
    ? 0
    : A.heaterBaseKw +
      Math.max(0, inputs.temperatureC - A.assumedMarsAmbientC) * A.heaterKwPerKelvin;
  const meltDesiredKg =
    !allPowerOff && state.waterKg < A.iceMeltBelowLiquidKg && state.iceKg > 0
      ? Math.min(state.iceKg, A.iceMeltMaxKgPerHour * dt, A.liquidWaterTargetKg - state.waterKg)
      : 0;
  const pumpDesiredKw = allPowerOff
    ? 0
    : A.pumpBaseKw +
      (inputs.plantedAreaM2 / 600) * A.pumpKwPer600M2 +
      (meltDesiredKg * A.iceMeltKwhPerKg) / dt;
  const monitoringDesiredKw = allPowerOff ? 0 : A.monitoringKw;
  const ledDesiredKw = allPowerOff ? 0 : inputs.ledPowerKw;

  // Generator desire: top O2 partial pressure back up to its initial value.
  const targetO2Partial = inputs.initialPressureKpa * inputs.initialO2Fraction;
  const tKelvin = inputs.temperatureC + 273.15;
  const deficitKgNow = Math.max(
    0,
    ((targetO2Partial - o2PartialKpa(state, inputs)) * 1000 * inputs.domeVolumeM3) /
      (R_GAS * tKelvin),
  ) * MOLAR.o2;
  const generatorCapKgThisStep = (inputs.generatorCapacityKgPerSol / SOL_HOURS) * dt;
  const generatorDesiredKg =
    mode === 'off' || allPowerOff ? 0 : Math.min(generatorCapKgThisStep, deficitKgNow);
  const electrolyzerDesiredKw =
    (generatorDesiredKg * A.electrolyzerSpecificEnergyKwhPerKgO2) / dt;

  const desired: Record<string, number> = {
    heater: heaterDesiredKw,
    pumps: pumpDesiredKw,
    monitoring: monitoringDesiredKw,
    led: ledDesiredKw,
    electrolyzer: electrolyzerDesiredKw,
  };
  const batteryDischargeCapKw = Math.min(
    state.batteryKwh / dt,
    inputs.batteryKwhCapacity * A.batteryMaxDischargeFractionPerHour,
  );
  let availableKw = generationKw + Math.max(0, batteryDischargeCapKw);
  const allocated: Record<string, number> = {};
  for (const key of ['heater', 'pumps', 'monitoring', 'led', 'electrolyzer']) {
    const want = desired[key] ?? 0;
    const got = Math.min(want, Math.max(0, availableKw));
    allocated[key] = got;
    availableKw -= got;
  }
  const fraction = (key: string): number => {
    const want = desired[key] ?? 0;
    return want > 0 ? clamp01((allocated[key] ?? 0) / want) : 1;
  };
  const heaterFraction = allPowerOff ? 0 : fraction('heater');
  const pumpsFraction = allPowerOff ? 0 : fraction('pumps');
  const loadShed =
    !allPowerOff &&
    (['heater', 'pumps', 'monitoring', 'led', 'electrolyzer'] as const).some(
      (k) => (allocated[k] ?? 0) < (desired[k] ?? 0) - 1e-9,
    );
  if (loadShed) addFlag(state, 'load-shed');

  // Ice melt (scaled by pump power actually allocated).
  const meltKg = meltDesiredKg * pumpsFraction;
  state.iceKg = Math.max(0, state.iceKg - meltKg);
  state.waterKg += meltKg;

  // --- CO2 dosing inflow (metered; needs power) -----------------------------
  const dosedKg = allPowerOff ? 0 : (inputs.co2DosingKgPerSol / SOL_HOURS) * dt;
  state.co2Mol += dosedKg / MOLAR.co2;
  state.cumulative.co2DosedKg += dosedKg;

  // --- Photosynthesis --------------------------------------------------------
  const ledActualKw = allocated['led'] ?? 0;
  const leafLight = leafLightWm2(inputs, daylight, ledActualKw);
  const effTempC = effectiveTemperatureC(prev, inputs, allPowerOff, heaterFraction);
  const tempF = temperatureFactor(effTempC);
  const waterAvailability = clamp01(state.waterKg / 250);
  const waterFactor = waterAvailability * (0.35 + 0.65 * pumpsFraction);
  const nutrientFactor = 0.3 + 0.7 * clamp01(inputs.nutrientSupply);
  const algae = clamp01(inputs.algaeFraction);
  const mediumEff =
    (1 - algae) * A.mediumFactors[inputs.medium] +
    algae * A.algaeCapacityFactor * (0.5 + 0.5 * pumpsFraction);
  const grossDemandKg =
    ((inputs.plantedAreaM2 *
      A.grossCapacityKgO2PerM2PerSolAtReferenceLight *
      maturityFactor(inputs.canopyMaturity) *
      lightFactor(leafLight) *
      co2Factor(co2Ppm(state)) *
      waterFactor *
      nutrientFactor *
      mediumEff *
      tempF) /
      SOL_HOURS) *
    dt;
  // Caps: available CO2 and stoichiometric water. Night + no LED => light 0
  // => gross exactly 0.
  const grossMol = Math.min(
    grossDemandKg / MOLAR.o2,
    state.co2Mol,
    state.waterKg / MOLAR.h2o,
  );
  const grossKg = grossMol * MOLAR.o2;
  state.co2Mol -= grossMol;
  state.o2Mol += grossMol;
  state.cumulative.grossO2Kg += grossKg;
  state.cumulative.co2FixedKg += grossMol * MOLAR.co2;
  if (co2Ppm(state) < 300) addFlag(state, 'co2-starved');

  // --- Respiration + crew (capped by available O2, crew first) --------------
  const biomassFactor = clamp(
    state.biomassKg / Math.max(1, inputs.plantedAreaM2 * A.biomassKgPerM2AtMaturity),
    0,
    1,
  );
  const respTempF = 0.6 + 0.4 * tempF;
  const plantRespDemandKg =
    ((inputs.plantedAreaM2 *
      A.grossCapacityKgO2PerM2PerSolAtReferenceLight *
      A.plantRespirationFractionOfCapacity *
      biomassFactor *
      respTempF) /
      SOL_HOURS) *
    dt;
  const decomposerDemandKg =
    ((inputs.plantedAreaM2 *
      A.decomposerKgO2PerM2PerSol *
      inputs.soilRespirationFactor *
      A.decomposerMediumFactors[inputs.medium] *
      (0.4 + 0.6 * biomassFactor) *
      respTempF) /
      SOL_HOURS) *
    dt;
  const crewDemandKg = (A.crewO2KgPerPersonPerEarthDay * inputs.crewCount * dt) / 24;

  const crewMol = Math.min(crewDemandKg / MOLAR.o2, state.o2Mol);
  state.o2Mol -= crewMol;
  state.co2Mol += crewMol * A.crewRespiratoryQuotient;
  const crewKg = crewMol * MOLAR.o2;

  const respDemandMol = (plantRespDemandKg + decomposerDemandKg) / MOLAR.o2;
  const respScale = respDemandMol > 0 ? Math.min(1, state.o2Mol / respDemandMol) : 1;
  const plantRespKg = plantRespDemandKg * respScale;
  const decomposerKg = decomposerDemandKg * respScale;
  const respMol = (plantRespKg + decomposerKg) / MOLAR.o2;
  state.o2Mol -= respMol;
  state.co2Mol += respMol; // respiration RQ assumed 1 for plants/microbes
  state.cumulative.plantRespO2Kg += plantRespKg;
  state.cumulative.decomposerO2Kg += decomposerKg;
  state.cumulative.crewO2Kg += crewKg;

  // Biomass grows with net fixed carbon (~30 g per mol as CH2O), floored at 0.
  state.biomassKg = clamp(
    state.biomassKg + (grossMol - respMol) * 0.03,
    0,
    inputs.plantedAreaM2 * 12,
  );

  // --- Leaks: fraction of each cabin gas per sol ----------------------------
  const leakFraction = clamp01((inputs.leakRatePerSol / SOL_HOURS) * dt);
  const leakO2Kg = state.o2Mol * leakFraction * MOLAR.o2;
  state.o2Mol *= 1 - leakFraction;
  state.co2Mol *= 1 - leakFraction;
  state.inertMol *= 1 - leakFraction;
  state.cumulative.leakO2Kg += leakO2Kg;

  // --- Stored O2 release (restore mode) + generator --------------------------
  // 'auto': electrolyzer only. 'restore': also release stored O2 toward the
  // target. 'off': neither (run B). CO by-product stays outside the cabin.
  let storedReleaseKg = 0;
  let generatorKg = 0;
  if (mode !== 'off' && !allPowerOff) {
    const deficitKg = Math.max(
      0,
      ((targetO2Partial - o2PartialKpa(state, inputs)) * 1000 * inputs.domeVolumeM3) /
        (R_GAS * tKelvin),
    ) * MOLAR.o2;
    if (mode === 'restore' && deficitKg > 0) {
      storedReleaseKg = Math.min(
        state.storedO2Mol * MOLAR.o2,
        deficitKg,
        A.storedO2ReleaseMaxKgPerHour * dt,
      );
      state.storedO2Mol -= storedReleaseKg / MOLAR.o2;
      state.o2Mol += storedReleaseKg / MOLAR.o2;
    }
    const remainingDeficitKg = Math.max(0, deficitKg - storedReleaseKg);
    const energyCapKg =
      ((allocated['electrolyzer'] ?? 0) * dt) / A.electrolyzerSpecificEnergyKwhPerKgO2;
    generatorKg = Math.min(generatorCapKgThisStep, remainingDeficitKg, energyCapKg);
    state.o2Mol += generatorKg / MOLAR.o2;
    state.cumulative.generatorO2Kg += generatorKg;
    if (inputs.generatorCapacityKgPerSol > 0) {
      state.generatorRuntimeHours +=
        generatorKg / (inputs.generatorCapacityKgPerSol / SOL_HOURS);
    }
  }
  const electrolyzerActualKw =
    (generatorKg * A.electrolyzerSpecificEnergyKwhPerKgO2) / dt;

  // --- Venting above 1.15x initial pressure ----------------------------------
  let ventedO2Kg = 0;
  const pressureNow = pressureKpa(state, inputs);
  const ventCapKpa = inputs.initialPressureKpa * A.ventPressureFactor;
  if (pressureNow > ventCapKpa && pressureNow > 0) {
    const scale = ventCapKpa / pressureNow;
    ventedO2Kg = state.o2Mol * (1 - scale) * MOLAR.o2;
    state.o2Mol *= scale;
    state.co2Mol *= scale;
    state.inertMol *= scale;
    state.cumulative.ventedO2Kg += ventedO2Kg;
    addFlag(state, 'vented');
  }

  // --- Water balance ----------------------------------------------------------
  // Net stoichiometric water: photosynthesis consumes, respiration returns.
  // The return is floored at zero net gain so an empty liquid reservoir
  // cannot refill itself from respiration humidity alone. Transpiration
  // circulates and the unrecovered fraction is lost; crew water use likewise
  // loses its unrecovered fraction.
  const netBioWaterKg = Math.max(0, grossMol - respMol) * MOLAR.h2o;
  const transpirationLossKg =
    grossKg * A.waterUptakeKgPerKgGrossO2 * (1 - clamp01(inputs.waterRecovery));
  const crewWaterLossKg =
    ((A.crewWaterKgPerPersonPerEarthDay * inputs.crewCount * dt) / 24) *
    (1 - clamp01(inputs.waterRecovery));
  const waterLossKg = transpirationLossKg + crewWaterLossKg;
  state.waterKg = Math.max(0, state.waterKg - netBioWaterKg - waterLossKg);
  state.cumulative.waterLostKg += waterLossKg;
  if (state.waterKg <= 0.01 && state.iceKg <= 0.01) addFlag(state, 'water-depleted');

  // --- Battery / energy accounting -------------------------------------------
  const loadKw =
    (allocated['heater'] ?? 0) +
    (allocated['pumps'] ?? 0) +
    (allocated['monitoring'] ?? 0) +
    ledActualKw +
    electrolyzerActualKw;
  const netKw = generationKw - loadKw;
  if (netKw >= 0) {
    state.batteryKwh = Math.min(
      inputs.batteryKwhCapacity,
      state.batteryKwh + netKw * dt * A.batteryChargeEfficiency,
    );
  } else {
    state.batteryKwh = Math.max(0, state.batteryKwh + netKw * dt);
  }
  state.cumulative.energyUsedKwh += loadKw * dt;
  state.cumulative.energyGeneratedKwh += generationKw * dt;
  if (state.batteryKwh <= 0.01 && loadShed) addFlag(state, 'battery-empty');
  if (effTempC < 0) addFlag(state, 'temperature-crash');
  if (o2PartialKpa(state, inputs) < A.minO2PartialPressureKpa) addFlag(state, 'oxygen-low');
  if (o2Fraction(state) > A.excessO2Fraction) addFlag(state, 'excess-oxygen');

  advanceClock(state, dt);

  const biologicalKg = grossKg - plantRespKg - decomposerKg;
  const wholeDomeKg =
    biologicalKg - crewKg + generatorKg + storedReleaseKg - leakO2Kg - ventedO2Kg;
  return finish({
    grossO2KgPerSol: perSol(grossKg),
    respirationO2KgPerSol: perSol(plantRespKg + decomposerKg),
    biologicalBalanceKgPerSol: perSol(biologicalKg),
    wholeDomeO2KgPerSol: perSol(wholeDomeKg),
    crewO2KgPerSol: perSol(crewKg),
    generatorO2KgPerSol: perSol(generatorKg),
    solarKw,
    loadKw,
    leafLightWm2: leafLight,
    generatorOn: generatorKg > 1e-9,
    pumpsOn: pumpsFraction > 0.5,
    heaterOn: heaterFraction > 0.5,
    limiting: limitingFor({
      inputs,
      pressure: pressureKpa(state, inputs),
      o2Partial: o2PartialKpa(state, inputs),
      ppm: co2Ppm(state),
      waterFactor,
      loadShed,
      pressureLost: false,
    }),
  });
}

function advanceClock(state: SimState, dt: number): void {
  state.sol += dt / SOL_HOURS;
  state.hourOfSol = (state.hourOfSol + dt) % SOL_HOURS;
}

// ---------------------------------------------------------------------------
// Whole runs, verdicts, comparison
// ---------------------------------------------------------------------------

function initialPoint(state: SimState, inputs: ScenarioInputs): StepResult {
  const waterFactor = clamp01(state.waterKg / 250);
  return {
    state,
    grossO2KgPerSol: 0,
    respirationO2KgPerSol: 0,
    biologicalBalanceKgPerSol: 0,
    wholeDomeO2KgPerSol: 0,
    crewO2KgPerSol: 0,
    generatorO2KgPerSol: 0,
    solarKw: 0,
    loadKw: 0,
    daylight: daylightAt(state.hourOfSol),
    leafLightWm2: 0,
    pressureKpa: pressureKpa(state, inputs),
    o2PartialKpa: o2PartialKpa(state, inputs),
    co2Ppm: co2Ppm(state),
    o2Fraction: o2Fraction(state),
    generatorOn: false,
    pumpsOn: false,
    heaterOn: false,
    limiting: limitingFor({
      inputs,
      pressure: pressureKpa(state, inputs),
      o2Partial: o2PartialKpa(state, inputs),
      ppm: co2Ppm(state),
      waterFactor,
      loadShed: false,
      pressureLost: false,
    }),
  };
}

/**
 * Verdict from a finished series. Order: pressure lost > other support
 * failed (sustained empty battery, depleted water, temperature crash) >
 * excess oxygen > oxygen falling (below the assumed threshold, or a clear
 * downward trend) > balanced.
 */
export function verdictFor(
  inputs: ScenarioInputs,
  series: StepResult[],
  options: RunOptions,
): Verdict {
  if (series.length === 0) return 'balanced';
  const final = series[series.length - 1] as StepResult;
  if (
    final.state.flags.includes('pressure-lost') ||
    (options.openDomeAtSol !== undefined && final.state.ended)
  ) {
    return 'pressure-lost';
  }
  // Sustained empty battery: ~a full sol of consecutive empty steps.
  const dt = options.stepHours ?? 1;
  const sustainedSteps = Math.max(1, Math.round(SOL_HOURS / dt));
  let emptyRun = 0;
  let batteryFailed = false;
  for (const point of series) {
    if (point.state.batteryKwh <= 0.01 && point.limiting === 'energy') {
      emptyRun += 1;
      if (emptyRun >= sustainedSteps) batteryFailed = true;
    } else {
      emptyRun = 0;
    }
  }
  if (
    batteryFailed ||
    final.state.flags.includes('water-depleted') ||
    final.state.flags.includes('temperature-crash') ||
    (options.allPowerOff && options.sols >= 1)
  ) {
    return 'other-support-failed';
  }
  if (final.o2Fraction > A.excessO2Fraction) return 'excess-oxygen';
  const initial = series[0] as StepResult;
  const tail = series.slice(-Math.min(series.length - 1, sustainedSteps));
  const tailMeanWholeDome =
    tail.length > 0
      ? tail.reduce((sum, p) => sum + p.wholeDomeO2KgPerSol, 0) / tail.length
      : 0;
  const dropKpa = initial.o2PartialKpa - final.o2PartialKpa;
  if (
    final.o2PartialKpa < A.minO2PartialPressureKpa ||
    (dropKpa > 0.35 && tailMeanWholeDome < -0.2)
  ) {
    return 'oxygen-falling';
  }
  void inputs;
  return 'balanced';
}

export function runSimulation(inputs: ScenarioInputs, options: RunOptions): RunResult {
  const dt = options.stepHours ?? 1;
  const totalSteps = Math.max(0, Math.round((options.sols * SOL_HOURS) / dt));
  let state = initialState(inputs);
  const series: StepResult[] = [initialPoint(state, inputs)];

  for (let i = 0; i < totalSteps; i += 1) {
    const openDome =
      options.openDomeAtSol !== undefined && state.sol >= options.openDomeAtSol;
    const result = step(state, inputs, {
      generatorMode: options.generatorMode,
      allPowerOff: options.allPowerOff ?? false,
      openDome,
      stepHours: dt,
    });
    series.push(result);
    state = result.state;
    if (state.ended) break;
  }

  const firstLimiting =
    series.find((p) => p.limiting !== 'none')?.limiting ?? ('none' as LimitingResource);
  const minO2PartialKpa = Math.min(...series.map((p) => p.o2PartialKpa));

  // Worst rolling 1-sol biological-minus-crew balance (kg O2), <= 0.
  const windowSteps = Math.max(1, Math.round(SOL_HOURS / dt));
  const netPerStepKg = series
    .slice(1)
    .map((p) => ((p.biologicalBalanceKgPerSol - p.crewO2KgPerSol) / SOL_HOURS) * dt);
  let worst = 0;
  if (netPerStepKg.length > 0) {
    let windowSum = 0;
    for (let i = 0; i < netPerStepKg.length; i += 1) {
      windowSum += netPerStepKg[i] ?? 0;
      if (i >= windowSteps) windowSum -= netPerStepKg[i - windowSteps] ?? 0;
      if (i >= windowSteps - 1) worst = Math.min(worst, windowSum);
    }
    if (netPerStepKg.length < windowSteps) {
      worst = Math.min(worst, netPerStepKg.reduce((s, v) => s + v, 0));
    }
  }

  return {
    inputs,
    options,
    series,
    final: state,
    verdict: verdictFor(inputs, series, options),
    firstLimiting,
    minO2PartialKpa,
    worstRollingSolDeficitKg: worst,
    totalGeneratorRuntimeHours: state.generatorRuntimeHours,
    totalEnergyUsedKwh: state.cumulative.energyUsedKwh,
  };
}

export interface RunComparison {
  /** B minus A for every numeric field. */
  finalO2PartialDeltaKpa: number;
  minO2PartialDeltaKpa: number;
  finalPressureDeltaKpa: number;
  energyUsedDeltaKwh: number;
  generatorRuntimeDeltaHours: number;
  generatorO2DeltaKg: number;
  worstRollingSolDeficitDeltaKg: number;
  verdictA: Verdict;
  verdictB: Verdict;
}

export function compareRuns(a: RunResult, b: RunResult): RunComparison {
  const finalA = a.series[a.series.length - 1] as StepResult;
  const finalB = b.series[b.series.length - 1] as StepResult;
  return {
    finalO2PartialDeltaKpa: finalB.o2PartialKpa - finalA.o2PartialKpa,
    minO2PartialDeltaKpa: b.minO2PartialKpa - a.minO2PartialKpa,
    finalPressureDeltaKpa: finalB.pressureKpa - finalA.pressureKpa,
    energyUsedDeltaKwh: b.totalEnergyUsedKwh - a.totalEnergyUsedKwh,
    generatorRuntimeDeltaHours: b.totalGeneratorRuntimeHours - a.totalGeneratorRuntimeHours,
    generatorO2DeltaKg: b.final.cumulative.generatorO2Kg - a.final.cumulative.generatorO2Kg,
    worstRollingSolDeficitDeltaKg: b.worstRollingSolDeficitKg - a.worstRollingSolDeficitKg,
    verdictA: a.verdict,
    verdictB: b.verdict,
  };
}
