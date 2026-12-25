// Scenario sharing: base64url-encoded JSON of ScenarioInputs, plus the
// numeric bounds the UI sliders and the decoder both clamp against.

import type { Medium, ScenarioInputs } from './types';
import { defaultInputs } from './sim';

export type NumericInputKey = Exclude<keyof ScenarioInputs, 'medium'>;

export interface InputBound {
  min: number;
  max: number;
  step: number;
  label: string;
  unit: string;
}

// Intersection type: every numeric key has a bound, and indexing by any
// ScenarioInputs key (including 'medium') is allowed, yielding undefined
// for the non-numeric key.
export const BOUNDS: Record<NumericInputKey, InputBound> &
  Partial<Record<'medium', InputBound>> = {
  plantedAreaM2: { min: 10, max: 2000, step: 10, label: 'Planted area', unit: 'm2' },
  canopyMaturity: { min: 0, max: 1, step: 0.01, label: 'Canopy maturity', unit: 'fraction' },
  crewCount: { min: 0, max: 12, step: 1, label: 'Crew', unit: 'people' },
  lightTransmission: { min: 0.1, max: 0.95, step: 0.01, label: 'Glazing light transmission', unit: 'fraction' },
  dustOpacity: { min: 0, max: 1, step: 0.01, label: 'Dust opacity', unit: 'fraction' },
  ledPowerKw: { min: 0, max: 30, step: 0.5, label: 'Supplemental LED power', unit: 'kW' },
  waterRecovery: { min: 0, max: 0.99, step: 0.01, label: 'Water recovery', unit: 'fraction' },
  temperatureC: { min: 5, max: 35, step: 0.5, label: 'Cabin temperature setpoint', unit: '\u00B0C' },
  co2DosingKgPerSol: { min: 0, max: 20, step: 0.1, label: 'CO2 dosing from outside', unit: 'kg/sol' },
  nutrientSupply: { min: 0, max: 1, step: 0.01, label: 'Nutrient supply', unit: 'fraction' },
  leakRatePerSol: { min: 0, max: 0.05, step: 0.0005, label: 'Cabin leak rate', unit: 'fraction/sol' },
  generatorCapacityKgPerSol: { min: 0, max: 40, step: 0.5, label: 'Oxygen generator capacity', unit: 'kg O2/sol' },
  soilRespirationFactor: { min: 0.2, max: 3, step: 0.05, label: 'Soil respiration factor', unit: 'x' },
  algaeFraction: { min: 0, max: 1, step: 0.01, label: 'Algae share of production', unit: 'fraction' },
  backupPowerKw: { min: 0, max: 20, step: 0.5, label: 'Backup power (steady)', unit: 'kW' },
  solarArrayKwPeak: { min: 5, max: 120, step: 1, label: 'Solar array peak (Mars noon, clear)', unit: 'kW' },
  batteryKwhCapacity: { min: 20, max: 2000, step: 10, label: 'Battery capacity', unit: 'kWh' },
  iceReserveKg: { min: 0, max: 200000, step: 500, label: 'Ice-derived water reserve', unit: 'kg' },
  storedO2Kg: { min: 0, max: 5000, step: 10, label: 'Stored oxygen reserve', unit: 'kg' },
  domeVolumeM3: { min: 500, max: 20000, step: 100, label: 'Dome volume', unit: 'm3' },
  initialPressureKpa: { min: 30, max: 101, step: 1, label: 'Initial pressure', unit: 'kPa' },
  initialO2Fraction: { min: 0.1, max: 0.3, step: 0.005, label: 'Initial O2 fraction', unit: 'fraction' },
  initialCO2Ppm: { min: 400, max: 20000, step: 50, label: 'Initial CO2', unit: 'ppm' },
};

const MEDIA: Medium[] = ['regolith-treated', 'regolith-raw', 'hydroponics'];

const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

/** Return a copy of inputs with every numeric field clamped to BOUNDS. */
export function clampInputs(inputs: ScenarioInputs): ScenarioInputs {
  const out: ScenarioInputs = { ...inputs };
  (Object.keys(BOUNDS) as NumericInputKey[]).forEach((key) => {
    const b = BOUNDS[key];
    const v = out[key];
    out[key] = Number.isFinite(v) ? clamp(v, b.min, b.max) : defaultInputs()[key];
  });
  out.crewCount = Math.round(out.crewCount);
  if (!MEDIA.includes(out.medium)) out.medium = 'regolith-treated';
  return out;
}

// base64url over the UTF-8 bytes of the JSON, implemented manually so it
// behaves identically in browser and Node test environments.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function bytesToBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    if (b !== undefined) out += B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    if (c !== undefined) out += B64[c & 63];
  }
  return out;
}

function base64UrlToBytes(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null;
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of s) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

export function encodeScenario(inputs: ScenarioInputs): string {
  const json = JSON.stringify(clampInputs(inputs));
  return bytesToBase64Url(new TextEncoder().encode(json));
}

/**
 * Decode a shared scenario. Returns null for anything that is not a
 * base64url JSON object; recognised fields are validated and clamped to
 * BOUNDS, missing/invalid fields fall back to defaults.
 */
export function decodeScenario(s: string): ScenarioInputs | null {
  if (typeof s !== 'string') return null;
  let text = s.trim();
  // Tolerate being handed a query fragment like "s=<encoded>".
  const eq = text.indexOf('=');
  if (eq > 0 && eq <= 3) text = text.slice(eq + 1);
  if (!text) return null;
  const bytes = base64UrlToBytes(text);
  if (!bytes) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  const out = defaultInputs();
  (Object.keys(BOUNDS) as NumericInputKey[]).forEach((key) => {
    const v = record[key];
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[key] = clamp(v, BOUNDS[key].min, BOUNDS[key].max);
    }
  });
  out.crewCount = Math.round(out.crewCount);
  const medium = record['medium'];
  if (typeof medium === 'string' && MEDIA.includes(medium as Medium)) {
    out.medium = medium as Medium;
  }
  return out;
}
