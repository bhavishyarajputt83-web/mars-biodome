// Shared contract for Mars Biodome simulation. Pure, deterministic, SI units.
export type Medium = 'regolith-treated' | 'regolith-raw' | 'hydroponics';
export type GeneratorMode = 'auto' | 'off' | 'restore';
export type Verdict = 'balanced' | 'oxygen-falling' | 'excess-oxygen' | 'other-support-failed' | 'pressure-lost';
export type LimitingResource = 'oxygen' | 'co2' | 'water' | 'energy' | 'nutrients' | 'pressure' | 'none';

export interface ScenarioInputs {
  plantedAreaM2: number;        // 10..2000
  canopyMaturity: number;       // 0..1 (seedling..mature), independent of elapsed sols
  crewCount: number;            // 0..12
  lightTransmission: number;    // 0.1..0.95 glazing
  dustOpacity: number;          // 0..1 (0 clear, 1 severe storm)
  ledPowerKw: number;           // 0..30 supplemental LEDs
  waterRecovery: number;        // 0..0.99 fraction recycled
  temperatureC: number;         // 5..35 cabin setpoint
  co2DosingKgPerSol: number;    // 0..20 outside CO2 dosed in (metered)
  nutrientSupply: number;       // 0..1
  medium: Medium;
  leakRatePerSol: number;       // 0..0.05 fraction of cabin gas lost per sol
  generatorCapacityKgPerSol: number; // 0..40 hypothetical scaled unit
  soilRespirationFactor: number; // 0.2..3 multiplier (preset high soil respiration)
  algaeFraction: number;        // 0..1 share of production from algae system
  backupPowerKw: number;        // 0..20 steady backup (e.g. RTG/fission, hypothetical)
  solarArrayKwPeak: number;     // 5..120 at Mars noon clear
  batteryKwhCapacity: number;   // 20..2000
  iceReserveKg: number;         // 0..200000 finite ice-derived water reserve
  storedO2Kg: number;           // 0..5000 stored oxygen reserve (separate from cabin)
  domeVolumeM3: number;         // 500..20000
  initialPressureKpa: number;   // 30..101
  initialO2Fraction: number;    // 0.1..0.3
  initialCO2Ppm: number;        // 400..20000
}

export interface SimState {
  sol: number;                  // elapsed sols (float)
  hourOfSol: number;            // 0..24.65
  o2Mol: number; co2Mol: number; inertMol: number;
  storedO2Mol: number;
  waterKg: number;              // liquid reserve available
  iceKg: number;
  batteryKwh: number;
  biomassKg: number;
  generatorRuntimeHours: number;
  cumulative: {
    grossO2Kg: number; plantRespO2Kg: number; decomposerO2Kg: number;
    crewO2Kg: number; generatorO2Kg: number; leakO2Kg: number;
    co2DosedKg: number; co2FixedKg: number; energyUsedKwh: number;
    energyGeneratedKwh: number; waterLostKg: number; ventedO2Kg: number;
  };
  flags: string[];              // e.g. 'water-depleted','battery-empty','co2-starved','pressure-lost'
  ended: boolean;
}

export interface StepResult {
  state: SimState;
  // rates over this step, expressed per sol for display
  grossO2KgPerSol: number; respirationO2KgPerSol: number;
  biologicalBalanceKgPerSol: number; wholeDomeO2KgPerSol: number;
  crewO2KgPerSol: number; generatorO2KgPerSol: number;
  solarKw: number; loadKw: number; daylight: number; // 0..1
  leafLightWm2: number;
  pressureKpa: number; o2PartialKpa: number; co2Ppm: number; o2Fraction: number;
  generatorOn: boolean; pumpsOn: boolean; heaterOn: boolean;
  limiting: LimitingResource;
}

export interface RunOptions {
  sols: number;
  generatorMode: GeneratorMode;   // 'off' = switched off for whole run B
  allPowerOff?: boolean;
  openDomeAtSol?: number;         // if set, pressure lost at that sol, model ends
  stepHours?: number;             // default 1 (Earth hour); sol = 24.65 h
}

export interface RunResult {
  inputs: ScenarioInputs;
  options: RunOptions;
  series: StepResult[];           // one per step (hourly); sol 0 initial included as first point with zero rates
  final: SimState;
  verdict: Verdict;
  firstLimiting: LimitingResource;
  minO2PartialKpa: number;
  worstRollingSolDeficitKg: number; // most negative biological+crew balance over any rolling 1-sol window (kg O2), <=0
  totalGeneratorRuntimeHours: number;
  totalEnergyUsedKwh: number;
}

export const SOL_HOURS = 24.65;
export const R_GAS = 8.314462618;
export const MOLAR = { o2: 0.031998, co2: 0.043999, h2o: 0.018015 } as const; // kg/mol
