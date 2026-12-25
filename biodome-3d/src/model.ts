// Educational assumptions. Not a controller or a calibrated Mars crop model.
export const SOL = 24 + 39 / 60 + 35 / 3600,
  DT = SOL / 24,
  VOLUME = 1450,
  R = 8.31446,
  BAT = 160;
export type Mode = "auto" | "off" | "blackout" | "breach";
export const limits = {
  area: [0, 500, 10, "m²", "हरित क्षेत्र", "Planted area"],
  maturity: [5, 100, 5, "%", "पौधों का विकास", "Maturity"],
  crew: [0, 12, 1, "", "लोग", "Crew"],
  glass: [20, 100, 5, "%", "काँच से रोशनी", "Transmission"],
  dust: [0, 100, 5, "%", "धूल से रोशनी का नुकसान", "Dust attenuation"],
  led: [0, 24, 1, "kW", "अतिरिक्त रोशनी", "LED power"],
  recovery: [0, 100, 1, "%", "जल पुनर्चक्रण", "Water recovery"],
  temp: [0, 40, 1, "°C", "तापमान लक्ष्य", "Target temperature"],
  dose: [0, 2, 0.1, "kg/h", "CO₂ आपूर्ति सीमा", "CO₂ feed limit"],
  nutrition: [0, 100, 5, "%", "पोषक तत्व", "Nutrients"],
  soil: [0, 10, 0.5, "kg O₂/sol", "सूक्ष्मजीवों की खपत", "Decomposer demand"],
  leak: [0, 2, 0.01, "%/sol", "हवा का रिसाव", "Gas loss"],
  capacity: [0, 600, 10, "g/h", "मशीन की क्षमता", "O₂ generator"],
  backup: [0, 22, 1, "kW", "बैकअप बिजली", "Steady power"],
  ice: [0, 8000, 100, "L", "पिघली बर्फ का पानी", "Meltwater"],
  medium: [0, 2, 1, "", "जड़ का माध्यम", "Root medium"],
  algae: [0, 100, 5, "%", "शैवाल और फसलें", "Algae & crop share"],
} as const;
export type Key = keyof typeof limits;
export type Config = Record<Key, number>;
export const keys = Object.keys(limits) as Key[];
export const base: Config = {
  area: 250,
  maturity: 95,
  crew: 4,
  glass: 90,
  dust: 5,
  led: 2,
  recovery: 98,
  temp: 22,
  dose: 0.8,
  nutrition: 95,
  soil: 1,
  leak: 0.02,
  capacity: 240,
  backup: 10,
  ice: 4000,
  medium: 1,
  algae: 10,
};
export const presets: [string, string, Partial<Config>][] = [
  ["विकसित जंगल", "Mature forest", {}],
  ["नए पौधे", "Seedlings", { maturity: 15, algae: 0 }],
  [
    "फसल और शैवाल",
    "Crops & algae",
    { algae: 95, medium: 2, area: 320, led: 8, crew: 2 },
  ],
  ["धूल की आँधी", "Dust storm", { dust: 90, backup: 6 }],
  ["मिट्टी में तेज़ श्वसन", "Active soil", { soil: 8 }],
];
export function validate(obj: unknown): Config {
  const out = { ...base };
  if (obj && typeof obj === "object")
    for (const k of keys) {
      const n = (obj as Config)[k],
        [lo, hi, by] = limits[k];
      if (Number.isFinite(n))
        out[k] = +Math.min(hi, Math.max(lo, Math.round(n / by) * by)).toFixed(
          3,
        );
    }
  return out;
}
export const partial = (mol: number, t: number) =>
  (mol * R * (273.15 + t)) / VOLUME / 1000;
const mol = (kpa: number, t: number) => kpa / partial(1, t);
export function start(c: Config) {
  const n = mol(100, c.temp);
  return {
    i: 0,
    o: n * 0.209,
    co: n * 0.0008,
    inert: n * 0.7902,
    pO2: 20.9,
    ppm: 800,
    pressure: 100,
    temp: c.temp,
    water: c.ice,
    battery: BAT * 0.8,
    reserve: 2,
    makeup: 1500,
    carbon: 0,
    uptime: 0,
    energy: 0,
    generated: 0,
    production: 0,
    resp: 0,
    crew: 0,
    loss: 0,
    delivered: 0,
    gross: 0,
    need: 0,
    gen: 0,
    solar: 32 * (1 - c.dust / 100),
    sun: 1,
    light: 0,
    pump: true,
    stress: "",
    failed: false,
    ended: false,
    feed: 0,
    waterUsed: 0,
  };
}
export type State = ReturnType<typeof start>;
export function step(prev: State, c: Config, mode: Mode): State {
  if (prev.ended) return prev;
  const s = { ...prev, i: prev.i + 1 };
  if (mode === "breach")
    return {
      ...s,
      ended: true,
      failed: true,
      stress: "breach",
      pressure: 0.61,
      pO2: 0,
      o: 0,
      co: mol(0.61 * 0.95, s.temp),
      inert: mol(0.61 * 0.05, s.temp),
      ppm: 950000,
      gross: 0,
      need: 0,
      gen: 0,
      solar: 0,
      pump: false,
    };
  const on = mode !== "blackout";
  const sun = Math.max(0, Math.cos((2 * Math.PI * (prev.i + 0.5)) / 24));
  s.sun = sun;
  s.solar = on ? 32 * sun * (1 - c.dust / 100) : 0;
  let power = on ? (s.solar + c.backup) * DT + s.battery : 0;
  const take = (kwh: number) => {
    let paid = Math.min(kwh, power);
    power -= paid;
    s.energy += paid;
    return paid;
  };
  const control = take(0.6 * DT) > 0.59 * DT;
  const heat = (4 + 0.09 * c.temp) * DT;
  const fraction = take(heat) / heat;
  s.temp += ((c.temp + 55) * fraction - 55 - s.temp) * 0.09;
  s.pump = take(1.25 * DT) >= 1.24 * DT && control;
  const led = take(c.led * DT) / DT;
  const daylight = ((s.solar / 32) * c.glass) / 100;
  s.light = Math.min(1, daylight + led / 55);
  const demand = ((c.crew * 2.6) / 24 + c.area * (0.009 + 0.12 * s.light)) * DT;
  const uptake = s.pump ? Math.min(s.water, demand) : 0;
  s.waterUsed = uptake * (1 - c.recovery / 100);
  s.water -= s.waterUsed;
  const water = demand ? uptake / demand : 1;
  const thermal = Math.max(0, 1 - ((s.temp - 22) / 20) ** 2);
  const root = [0.06, 0.91, 1][c.medium];
  // Metered filtered external CO2 supply, separate from generator intake.
  const fill = control
    ? Math.min(
        (c.dose * DT) / 0.044,
        Math.max(0, 0.0009 * (s.o + s.inert + s.co) - s.co),
      )
    : 0;
  s.co += fill;
  s.feed += fill * 0.044;
  const limit = Math.min(1, s.co / mol(0.06, s.temp));
  const live = (c.area * c.maturity) / 100;
  const potential =
    ((live * 0.00285 * s.light * thermal * root * water * limit * c.nutrition) /
      100) *
    (1 + c.algae / 180) *
    DT;
  const made = Math.min(potential, s.co * 0.032, (s.water * 0.032) / 0.018);
  s.water -= (made * 0.018) / 0.032;
  s.carbon += (made * 0.012) / 0.032;
  s.o += made / 0.032;
  s.co -= made / 0.032;
  s.production += made;
  const bio =
    (((live * 0.007 + c.soil) * DT) / SOL) *
    Math.min(1.5, 2 ** ((s.temp - 22) / 12));
  const crew = (c.crew * 0.84 * DT) / 24;
  const need = Math.min(s.o * 0.032, bio + crew);
  s.resp += Math.max(0, need - crew);
  s.crew += Math.min(crew, need);
  s.o = Math.max(0, s.o - need / 0.032);
  s.co += need / 0.032;
  // Replace lost pressure with a finite inert stock. Exhaust above 102 kPa.
  const loss = Math.max(
    c.leak / 2400,
    1 - 102 / partial(s.o + s.co + s.inert, s.temp),
  );
  s.loss += s.o * loss * 0.032;
  s.o *= 1 - loss;
  s.co *= 1 - loss;
  s.inert *= 1 - loss;
  const inert = control
    ? Math.min(s.makeup, Math.max(0, mol(99, s.temp) - s.o - s.inert - s.co))
    : 0;
  s.makeup -= inert;
  s.inert += inert;
  // Storage is isolated backup, only used below 18 kPa in BOTH ordinary arms.
  const release = control
    ? Math.min(s.reserve, Math.max(0, mol(18, s.temp) - s.o) * 0.032)
    : 0;
  s.reserve -= release;
  s.delivered += release;
  s.o += release / 0.032;
  const request =
    mode === "auto" && control
      ? Math.min(
          (c.capacity / 1000) * DT,
          Math.max(0, mol(20.9, s.temp) - s.o) * 0.032,
        )
      : 0;
  const gen = take(request * 28) / 28;
  s.o += gen / 0.032;
  s.generated += gen;
  s.uptime += gen ? (gen * 1000) / c.capacity : 0;
  s.battery = on ? Math.min(BAT, power) : s.battery;
  s.pressure = partial(s.o + s.co + s.inert, s.temp);
  s.pO2 = partial(s.o, s.temp);
  s.ppm = (1e6 * s.co) / (s.o + s.co + s.inert);
  s.gross = made;
  s.gen = gen;
  s.need = need;
  s.stress =
    !s.pump || fraction < 0.99
      ? "power"
      : water < 0.99 || s.water < 0.01
        ? "water"
        : s.temp < 5 || s.temp > 36
          ? "temp"
          : s.pressure < 90
            ? "pressure"
            : s.pO2 < 18
              ? "oxygen"
              : s.ppm > 5000
                ? "co2"
                : s.pO2 > 23
                  ? "excess"
                  : c.medium === 0 || c.nutrition < 25
                    ? "soil"
                    : s.ppm < 260
                      ? "feed"
                      : s.light < 0.15 && sun > 0.5
                        ? "light"
                        : "";
  s.failed =
    prev.failed || ["power", "water", "temp", "pressure"].includes(s.stress);
  return s;
}
export function run(c: Config, sols: number, mode: Mode, restoreAt = Infinity) {
  let s = start(c);
  const list = [s];
  for (let i = 0; i < 24 * sols && !s.ended; i++) {
    s = step(s, c, i >= restoreAt ? "auto" : mode);
    list.push(s);
  }
  return list;
}
export function summary(a: State[]) {
  const z = a.at(-1)!,
    diff = (z.o - a[0].o) * 0.032;
  let worst = 0;
  for (let i = 24; i < a.length; i++)
    worst = Math.max(worst, (a[i - 24].o - a[i].o) * 0.032);
  return {
    min: Math.min(...a.map((s) => s.pO2)),
    worst,
    diff,
    first: a.find((s) => s.stress),
    status: z.failed
      ? "failed"
      : z.pO2 > 23
        ? "excess"
        : diff < -0.05
          ? "fall"
          : "ok",
  };
}
export function csv(a: State[], b: State[]) {
  const cols = [
    "i",
    "pO2",
    "ppm",
    "pressure",
    "temp",
    "water",
    "battery",
    "gross",
    "need",
    "gen",
    "reserve",
    "energy",
    "uptime",
    "feed",
    "loss",
    "stress",
  ] as const;
  return [
    "arm,step,pO2_kPa,CO2_ppm,total_kPa,temp_C,water_L,battery_kWh,photo_kgStep,respiration_kgStep,generator_kgStep,reserve_kg,used_kWh,runtime_h,externalCO2_kg,lossO2_kg,stress",
    ...[a, b].flatMap((run, n) =>
      run.map((s) => [n ? "B" : "A", ...cols.map((k) => s[k])].join(",")),
    ),
  ].join("\n");
}
