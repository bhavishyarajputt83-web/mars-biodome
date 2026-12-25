import { describe, expect, it } from 'vitest';
import { ASSUMPTION_LIST, ASSUMPTIONS } from '../src/data/assumptions';
import { FACTS } from '../src/data/facts';
import { buildCsv } from '../src/model/exportCsv';
import { BOUNDS, decodeScenario, encodeScenario } from '../src/model/share';
import {
  compareRuns,
  co2Ppm,
  defaultInputs,
  exampleDeficit,
  examplePositive,
  initialState,
  o2PartialKpa,
  presets,
  pressureKpa,
  runSimulation,
  step,
  totalMol,
} from '../src/model/sim';
import { SOL_HOURS, type ScenarioInputs } from '../src/model/types';

const avgBioPerSol = (series: { biologicalBalanceKgPerSol: number }[]): number =>
  series.slice(1).reduce((s, p) => s + p.biologicalBalanceKgPerSol, 0) /
  Math.max(1, series.length - 1);

describe('facts and assumptions are separate and labelled', () => {
  it('every fact has a tag and a source URL', () => {
    expect(FACTS.length).toBeGreaterThanOrEqual(12);
    for (const fact of FACTS) {
      expect(fact.sourceUrl).toMatch(/^https?:\/\//);
      expect(['measured-mars', 'earth-experiment', 'assumption', 'proposed']).toContain(fact.tag);
      expect(fact.unit.length).toBeGreaterThan(0);
    }
    const byId = Object.fromEntries(FACTS.map((f) => [f.id, f]));
    expect(byId['moxie-peak-rate']?.value).toBe(12);
    expect(byId['moxie-total-oxygen']?.value).toBe(122);
    expect(byId['biosphere2-oxygen-decline']?.tag).toBe('earth-experiment');
    expect(byId['crew-oxygen-reference']?.value).toBe(0.84);
  });

  it('assumptions are all labelled as assumptions with units', () => {
    for (const item of ASSUMPTION_LIST) {
      expect(item.tag).toBe('assumption');
      expect(item.unit.length).toBeGreaterThan(0);
      expect(item.note.length).toBeGreaterThan(0);
    }
    expect(ASSUMPTIONS.electrolyzerSpecificEnergyKwhPerKgO2).toBeGreaterThan(0);
    expect(ASSUMPTIONS.minO2PartialPressureKpa).toBeGreaterThan(0);
    expect(ASSUMPTIONS.excessO2Fraction).toBe(0.3);
  });
});

describe('unit conversions and initial state', () => {
  it('PV=nRT round-trips pressure, O2 partial pressure and CO2 ppm', () => {
    const inputs = defaultInputs();
    const state = initialState(inputs);
    expect(pressureKpa(state, inputs)).toBeCloseTo(inputs.initialPressureKpa, 6);
    expect(o2PartialKpa(state, inputs)).toBeCloseTo(
      inputs.initialPressureKpa * inputs.initialO2Fraction,
      6,
    );
    expect(co2Ppm(state)).toBeCloseTo(inputs.initialCO2Ppm, 4);
    expect(state.batteryKwh).toBeCloseTo(inputs.batteryKwhCapacity * 0.8, 9);
    expect(state.waterKg).toBe(1500);
    expect(state.iceKg).toBe(inputs.iceReserveKg - 1500);
    expect(state.biomassKg).toBeCloseTo(
      inputs.plantedAreaM2 * inputs.canopyMaturity * 8,
      9,
    );
  });

  it('crew oxygen use is 0.84 kg/person/Earth-day expressed per sol', () => {
    const inputs = defaultInputs();
    const result = step(initialState(inputs), inputs, { generatorMode: 'off' });
    expect(result.crewO2KgPerSol).toBeCloseTo((0.84 * 4 * SOL_HOURS) / 24, 6);
  });

  it('run A and run B start from identical states and first points', () => {
    const inputs = defaultInputs();
    expect(initialState(inputs)).toEqual(initialState(inputs));
    const a = runSimulation(inputs, { sols: 5, generatorMode: 'auto' });
    const b = runSimulation(inputs, { sols: 5, generatorMode: 'off' });
    expect(a.series[0]).toEqual(b.series[0]);
    expect(a.series[0]?.grossO2KgPerSol).toBe(0);
  });
});

describe('photosynthesis limits', () => {
  it('zero light at night with LEDs off gives exactly zero gross production', () => {
    const inputs: ScenarioInputs = {
      ...defaultInputs(),
      ledPowerKw: 0,
      lightTransmission: 0.1,
      dustOpacity: 1,
    };
    const night = { ...initialState(inputs), hourOfSol: 0 };
    const result = step(night, inputs, { generatorMode: 'off' });
    expect(result.daylight).toBe(0);
    expect(result.leafLightWm2).toBe(0);
    expect(result.grossO2KgPerSol).toBe(0);
    expect(result.biologicalBalanceKgPerSol).toBeLessThan(0); // respiration continues
  });

  it('dust reduces both solar generation and gross production', () => {
    const clear = runSimulation(
      { ...defaultInputs(), dustOpacity: 0 },
      { sols: 10, generatorMode: 'off' },
    );
    const dusty = runSimulation(
      { ...defaultInputs(), dustOpacity: 0.9 },
      { sols: 10, generatorMode: 'off' },
    );
    expect(dusty.final.cumulative.energyGeneratedKwh).toBeLessThan(
      clear.final.cumulative.energyGeneratedKwh,
    );
    expect(dusty.final.cumulative.grossO2Kg).toBeLessThan(clear.final.cumulative.grossO2Kg);
  });

  it('empty water/ice reservoirs limit production and never go negative', () => {
    const inputs: ScenarioInputs = { ...defaultInputs(), iceReserveKg: 0 };
    const run = runSimulation(inputs, { sols: 5, generatorMode: 'off' });
    expect(run.final.cumulative.grossO2Kg).toBe(0);
    for (const point of run.series) {
      expect(point.state.waterKg).toBeGreaterThanOrEqual(0);
      expect(point.state.iceKg).toBeGreaterThanOrEqual(0);
    }
    expect(run.final.flags).toContain('water-depleted');
  });

  it('empty battery with no generation sheds loads and stays at zero', () => {
    const inputs: ScenarioInputs = {
      ...defaultInputs(),
      dustOpacity: 1,
      backupPowerKw: 0,
      ledPowerKw: 10,
    };
    const state = { ...initialState(inputs), batteryKwh: 0, hourOfSol: 0 };
    const result = step(state, inputs, { generatorMode: 'auto' });
    expect(result.state.batteryKwh).toBe(0);
    expect(result.loadKw).toBe(0);
    expect(result.limiting).toBe('energy');
    expect(result.state.flags).toContain('battery-empty');
  });
});

describe('gas conservation', () => {
  it('closed system: total moles and inert gas are conserved, O2+CO2 sum constant', () => {
    const inputs: ScenarioInputs = {
      ...defaultInputs(),
      crewCount: 0,
      leakRatePerSol: 0,
      co2DosingKgPerSol: 0,
      initialCO2Ppm: 8000,
    };
    const initial = initialState(inputs);
    const run = runSimulation(inputs, { sols: 10, generatorMode: 'off' });
    expect(totalMol(run.final)).toBeCloseTo(totalMol(initial), 4);
    expect(run.final.inertMol).toBeCloseTo(initial.inertMol, 9);
    expect(run.final.o2Mol + run.final.co2Mol).toBeCloseTo(
      initial.o2Mol + initial.co2Mol,
      4,
    );
    expect(run.final.cumulative.ventedO2Kg).toBe(0);
  });
});

describe('default scenario behaviour', () => {
  it('run A is stable and run B falls slowly, not instant death (30 sols)', () => {
    const inputs = defaultInputs();
    const a = runSimulation(inputs, { sols: 30, generatorMode: 'auto' });
    const b = runSimulation(inputs, { sols: 30, generatorMode: 'off' });
    const aFinal = a.series[a.series.length - 1];
    const bFinal = b.series[b.series.length - 1];
    expect(a.verdict).toBe('balanced');
    expect(aFinal?.o2PartialKpa).toBeCloseTo(14.7, 1);
    expect(b.verdict).toBe('oxygen-falling');
    expect(bFinal?.o2PartialKpa).toBeLessThan(aFinal?.o2PartialKpa ?? 0);
    expect(bFinal?.o2PartialKpa).toBeGreaterThan(12); // slow fall, still breathable
    expect(a.final.cumulative.generatorO2Kg).toBeGreaterThan(0);
    expect(b.final.cumulative.generatorO2Kg).toBe(0);
    const comparison = compareRuns(a, b);
    expect(comparison.finalO2PartialDeltaKpa).toBeLessThan(0);
    expect(comparison.energyUsedDeltaKwh).toBeLessThan(0);
    expect(comparison.generatorRuntimeDeltaHours).toBeLessThan(0);
  });

  it('generator auto never leaves less oxygen than generator off in a deficit', () => {
    const inputs = exampleDeficit();
    const a = runSimulation(inputs, { sols: 30, generatorMode: 'auto' });
    const b = runSimulation(inputs, { sols: 30, generatorMode: 'off' });
    expect(b.series[b.series.length - 1]?.o2PartialKpa).toBeLessThanOrEqual(
      a.series[a.series.length - 1]?.o2PartialKpa ?? 0,
    );
  });
});

describe('worked examples', () => {
  it('examplePositive has a positive biological balance', () => {
    const run = runSimulation(examplePositive(), { sols: 30, generatorMode: 'off' });
    expect(avgBioPerSol(run.series)).toBeGreaterThan(0);
    expect(run.final.cumulative.grossO2Kg).toBeGreaterThan(
      run.final.cumulative.plantRespO2Kg + run.final.cumulative.decomposerO2Kg,
    );
  });

  it('exampleDeficit has a negative biological balance', () => {
    const run = runSimulation(exampleDeficit(), { sols: 30, generatorMode: 'off' });
    expect(avgBioPerSol(run.series)).toBeLessThan(0);
    expect(run.verdict).toBe('oxygen-falling');
    expect(run.worstRollingSolDeficitKg).toBeLessThan(0);
  });
});

describe('robustness across presets', () => {
  it('stocks never go negative over 90 sols for any preset', () => {
    for (const preset of Object.values(presets)) {
      const inputs: ScenarioInputs = { ...defaultInputs(), ...preset };
      const run = runSimulation(inputs, { sols: 90, generatorMode: 'auto' });
      for (const point of run.series) {
        const s = point.state;
        expect(s.o2Mol).toBeGreaterThanOrEqual(0);
        expect(s.co2Mol).toBeGreaterThanOrEqual(0);
        expect(s.inertMol).toBeGreaterThanOrEqual(0);
        expect(s.storedO2Mol).toBeGreaterThanOrEqual(0);
        expect(s.waterKg).toBeGreaterThanOrEqual(0);
        expect(s.iceKg).toBeGreaterThanOrEqual(0);
        expect(s.batteryKwh).toBeGreaterThanOrEqual(0);
        expect(s.batteryKwh).toBeLessThanOrEqual(inputs.batteryKwhCapacity + 1e-9);
        expect(s.biomassKg).toBeGreaterThanOrEqual(0);
        expect(point.o2Fraction).toBeGreaterThanOrEqual(0);
        expect(point.o2Fraction).toBeLessThanOrEqual(1);
      }
    }
    expect(Object.keys(presets).sort()).toEqual([
      'crops-algae',
      'dust-storm',
      'established-forest',
      'high-soil-respiration',
      'seedlings',
    ]);
  });

  it('is deterministic: two identical runs produce identical series', () => {
    const inputs = defaultInputs();
    const one = runSimulation(inputs, { sols: 15, generatorMode: 'auto' });
    const two = runSimulation(inputs, { sols: 15, generatorMode: 'auto' });
    const numbers = (run: typeof one) =>
      run.series.map((p) => [
        p.pressureKpa,
        p.o2PartialKpa,
        p.co2Ppm,
        p.biologicalBalanceKgPerSol,
        p.state.batteryKwh,
        p.state.waterKg,
      ]);
    expect(numbers(one)).toEqual(numbers(two));
    expect(one.verdict).toBe(two.verdict);
  });

  it('open dome ends the run with pressure-lost near Mars ambient', () => {
    const run = runSimulation(defaultInputs(), {
      sols: 10,
      generatorMode: 'auto',
      openDomeAtSol: 2,
    });
    expect(run.verdict).toBe('pressure-lost');
    expect(run.final.ended).toBe(true);
    expect(run.series[run.series.length - 1]?.pressureKpa).toBeCloseTo(0.6, 2);
    expect(run.series.length).toBeLessThan(10 * SOL_HOURS);
  });

  it('all power off is an other-support failure with temperature crash', () => {
    const run = runSimulation(defaultInputs(), {
      sols: 5,
      generatorMode: 'off',
      allPowerOff: true,
    });
    expect(run.verdict).toBe('other-support-failed');
    expect(run.final.flags).toContain('temperature-crash');
    expect(run.totalEnergyUsedKwh).toBe(0);
  });
});

describe('CSV export', () => {
  it('contains unit headers and one row per series point', () => {
    const inputs = defaultInputs();
    const a = runSimulation(inputs, { sols: 3, generatorMode: 'auto' });
    const b = runSimulation(inputs, { sols: 3, generatorMode: 'off' });
    const csv = buildCsv(a, b);
    expect(csv).toContain('# Units:');
    expect(csv).toContain('pressure_kpa_A');
    expect(csv).toContain('o2_partial_kpa_B');
    expect(csv).toContain('bio_balance_kg_per_sol_A');
    const lines = csv.trimEnd().split('\n');
    const headerIndex = lines.findIndex((l) => l.startsWith('sol,hour_of_sol'));
    expect(headerIndex).toBeGreaterThan(0);
    expect(lines.length - headerIndex - 1).toBe(a.series.length);
    expect(lines[headerIndex + 1]?.split(',')).toHaveLength(14);
  });
});

describe('scenario sharing', () => {
  it('encode/decode round-trips', () => {
    const inputs: ScenarioInputs = {
      ...defaultInputs(),
      plantedAreaM2: 1234,
      crewCount: 7,
      medium: 'hydroponics',
      dustOpacity: 0.42,
    };
    const encoded = encodeScenario(inputs);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeScenario(encoded)).toEqual(inputs);
  });

  it('invalid strings return null', () => {
    expect(decodeScenario('')).toBeNull();
    expect(decodeScenario('not valid base64!!')).toBeNull();
    expect(decodeScenario('aGVsbG8')).toBeNull(); // "hello", not JSON object
  });

  it('out-of-range values are clamped to BOUNDS', () => {
    const wild = {
      ...defaultInputs(),
      plantedAreaM2: 999999,
      crewCount: 99,
      dustOpacity: -5,
      medium: 'moon-dust' as ScenarioInputs['medium'],
    };
    const decoded = decodeScenario(encodeScenario(wild));
    expect(decoded?.plantedAreaM2).toBe(BOUNDS.plantedAreaM2.max);
    expect(decoded?.crewCount).toBe(BOUNDS.crewCount.max);
    expect(decoded?.dustOpacity).toBe(BOUNDS.dustOpacity.min);
    expect(decoded?.medium).toBe('regolith-treated');
  });
});
