// CSV export comparing two runs (conventionally A = generator auto,
// B = generator off). Pure string builder, no I/O.

import type { RunResult, StepResult } from './types';

const COLUMNS = [
  'sol',
  'hour_of_sol',
  'pressure_kpa_A',
  'pressure_kpa_B',
  'o2_partial_kpa_A',
  'o2_partial_kpa_B',
  'co2_ppm_A',
  'co2_ppm_B',
  'bio_balance_kg_per_sol_A',
  'bio_balance_kg_per_sol_B',
  'battery_kwh_A',
  'battery_kwh_B',
  'water_kg_A',
  'water_kg_B',
] as const;

function fmt(value: number | undefined, digits: number): string {
  if (value === undefined || !Number.isFinite(value)) return '';
  return value.toFixed(digits);
}

function row(a: StepResult | undefined, b: StepResult | undefined): string {
  const ref = a ?? b;
  return [
    fmt(ref?.state.sol, 4),
    fmt(ref?.state.hourOfSol, 2),
    fmt(a?.pressureKpa, 3),
    fmt(b?.pressureKpa, 3),
    fmt(a?.o2PartialKpa, 3),
    fmt(b?.o2PartialKpa, 3),
    fmt(a?.co2Ppm, 1),
    fmt(b?.co2Ppm, 1),
    fmt(a?.biologicalBalanceKgPerSol, 4),
    fmt(b?.biologicalBalanceKgPerSol, 4),
    fmt(a?.state.batteryKwh, 2),
    fmt(b?.state.batteryKwh, 2),
    fmt(a?.state.waterKg, 2),
    fmt(b?.state.waterKg, 2),
  ].join(',');
}

/**
 * Build a CSV with one row per hourly step (initial point included).
 * Comment lines (starting with #) document units and which run is which;
 * the header row names every column with its unit.
 */
export function buildCsv(runA: RunResult, runB: RunResult): string {
  const lines: string[] = [
    '# Mars Biodome simulation export',
    '# Run A: generator mode ' + runA.options.generatorMode + '; Run B: generator mode ' + runB.options.generatorMode,
    '# Units: sol = elapsed sols; hour_of_sol = hour within sol (0-24.65); pressure_kpa / o2_partial_kpa = kilopascals; co2_ppm = parts per million; bio_balance_kg_per_sol = kg O2 per sol (gross photosynthesis - plant respiration - soil decomposer respiration, excluding crew/generator/leaks); battery_kwh = kilowatt-hours stored; water_kg = kg liquid water reserve',
    COLUMNS.join(','),
  ];
  const length = Math.max(runA.series.length, runB.series.length);
  for (let i = 0; i < length; i += 1) {
    lines.push(row(runA.series[i], runB.series[i]));
  }
  return lines.join('\n') + '\n';
}
