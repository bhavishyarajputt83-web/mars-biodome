import React, { useState, useRef, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowUpRight,
  Orbit,
  Box,
  ChartNoAxesCombined,
  ChevronDown,
  Download,
  Droplets,
  Earth,
  FlaskConical,
  Focus,
  Gauge,
  House,
  Layers,
  Leaf,
  Maximize,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  Power,
  Printer,
  RotateCcw,
  Save,
  Share2,
  SkipForward,
  SlidersHorizontal,
  Sprout,
  Sun,
  Thermometer,
  Trees,
  Unplug,
  Wind,
  X,
  Zap,
} from "lucide-react";
import {
  type Config,
  type Mode,
  type State,
  keys,
  base,
  validate,
  limits,
  presets,
  summary,
  run,
  csv,
  BAT,
} from "./model.ts";
import { buildWorld, type View } from "./world.ts";
import { Science, Notes } from "./science.tsx";
import "@fontsource-variable/manrope";
import "@fontsource-variable/noto-sans-devanagari";
import "./style.css";
type T = (h: string, e: string) => string;
function read(k: string) {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch {
    return null;
  }
}
function save(k: string, x: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(x));
    return true;
  } catch {
    return false;
  }
}
function settings() {
  try {
    return validate(
      JSON.parse(decodeURIComponent(location.hash.split("?c=")[1])),
    );
  } catch {
    return { ...base };
  }
}
function download(b: Blob, n: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const fmt = (n: number, r = 2) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: r,
    maximumFractionDigits: r,
  });
const ids = ["lab", "tour", "science", "report"];
function section() {
  return Math.max(0, ids.indexOf(location.hash.slice(1).split("?")[0]));
}
const time = (i: number) => String((i + 12) % 24).padStart(2, "0") + ":00";
function Space({
  view,
  t,
  notify,
}: {
  view: View;
  t: T;
  notify: (s: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    inst = useRef<ReturnType<typeof buildWorld> | null>(null);
  const [err, setErr] = useState(false),
    [spin, spinOn] = useState(false);
  useEffect(() => {
    try {
      inst.current = buildWorld(ref.current!);
      return () => inst.current?.dispose();
    } catch {
      setErr(true);
    }
  }, []);
  useEffect(() => {
    inst.current?.update(view);
  }, [view]);
  if (err)
    return (
      <div className="error">
        {t(
          "3D देखने के लिए WebGL 2 वाला ब्राउज़र खोलें।",
          "Enable WebGL 2 to explore the 3D model.",
        )}
      </div>
    );
  return (
    <>
      <canvas
        ref={ref}
        tabIndex={0}
        onKeyDown={(e) => {
          const v = (
            {
              ArrowLeft: -1,
              ArrowRight: 1,
              ArrowDown: 2,
              ArrowUp: -2,
            } as Record<string, number>
          )[e.key];
          if (v) {
            e.preventDefault();
            inst.current?.rotate(v);
          }
        }}
        aria-label={t("मंगल का 3D गुंबद", "3D Martian dome")}
      />
      <div className="cam row">
        {[
          [
            Orbit,
            () => {
              inst.current?.spin(!spin);
              spinOn(!spin);
            },
            spin ? t("घुमाना रोकें", "Stop orbit") : t("मॉडल घुमाएँ", "Orbit model"),
          ],
          [Plus, () => inst.current?.zoom(0.8), t("पास", "Zoom in")],
          [Minus, () => inst.current?.zoom(1.25), t("दूर", "Zoom out")],
          [Focus, () => inst.current?.home(), t("मूल दृश्य", "Fit model")],
          [
            Download,
            async () => {
              try {
                download(await inst.current!.export(), "Mars-Biodome.glb");
              } catch {
                notify(t("मॉडल निर्यात नहीं हुआ", "Model export failed"));
              }
            },
            t("3D मॉडल डाउनलोड करें • GLB", "Download 3D model • GLB"),
          ],
        ].map(([I, f, l]: any) => (
          <button key={l} title={l} aria-label={l} onClick={f}>
            <I size={17} />
          </button>
        ))}
      </div>
    </>
  );
}
const words: Record<string, [string, string]> = {
  water: ["पानी की कमी", "Water shortfall"],
  power: ["बिजली की कमी", "Power shortage"],
  temp: ["अनुपयुक्त तापमान", "Temperature stress"],
  pressure: ["दबाव कम", "Low pressure"],
  oxygen: ["ऑक्सीजन कम", "Low oxygen"],
  co2: ["CO₂ अधिक", "High CO₂"],
  feed: ["CO₂ की कमी", "Low CO₂"],
  soil: ["जड़ों में तनाव", "Root stress"],
  light: ["कम रोशनी", "Low light"],
  excess: ["ऑक्सीजन अधिक", "Excess oxygen"],
  fall: ["ऑक्सीजन घट रही है", "Oxygen falling"],
  ok: ["ऑक्सीजन की आपूर्ति पर्याप्त", "Oxygen demand met"],
  failed: ["सहायक सिस्टम विफल", "Other support failed"],
  breach: ["गुंबद खुला", "Dome open"],
  none: ["कोई चेतावनी नहीं", "No alerts"],
};
const tags = (q: string, t: T) => t(...(words[q] || words.none));
const charts = ["pO2", "ppm", "water", "battery", "pressure"] as const;
function Graph({
  a,
  b,
  t,
  compare,
  restore,
}: {
  a: State[];
  b: State[];
  t: T;
  compare: boolean;
  restore: number;
}) {
  const [k, set] = useState(0),
    [hover, h] = useState<number | null>(null);
  const metric = charts[k],
    unit = ["kPa", "ppm", "L", "kWh", "kPa"][k],
    val = (s: State) => s[metric];
  const all = a.concat(b).map(val),
    min = Math.min(...all),
    max = Math.max(...all),
    d = Math.max(0.05, max - min),
    lo = Math.max(0, min - d * 0.12),
    hi = max + d * 0.12;
  const length = Math.max(1, a.length - 1);
  const point = (s: State) => [
    (s.i * 730) / length,
    157 - (150 * (val(s) - lo)) / (hi - lo),
  ];
  const path = (l: State[]) =>
    l.map((s, i) => (i ? "L" : "M") + point(s).join(",")).join("");
  const j = Math.min(length, hover ?? length, a.length - 1);
  const x = point(a[j])[0];
  return (
    <div className="graph panel">
      <div className="between">
        <h2>
          <Activity />
          {t("सिमुलेशन का अनुमान", "Simulation forecast")}
        </h2>
        <select
          aria-label={t("ग्राफ़", "Chart")}
          value={k}
          onChange={(e) => set(+e.target.value)}
        >
          {[
            "O₂ · kPa",
            "CO₂ · ppm",
            t("पानी", "Water") + " · L",
            t("बैटरी", "Battery") + " · kWh",
            t("दबाव", "Pressure") + " · kPa",
          ].map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <div className="row legend">
        <span className="a">
          A · {t("ऑटो", "Auto")} &nbsp; <b>{fmt(val(a[j]), k === 1 ? 0 : 2)}</b>
        </span>
        {compare && (
          <span className="b">
            B · {t("परीक्षण", "Test")} &nbsp;{" "}
            <b>{b[j] ? fmt(val(b[j]), k === 1 ? 0 : 2) : "—"}</b>
          </span>
        )}
        <small>
          Sol {fmt(j / 24, 1)} · {unit}
        </small>
      </div>
      <div className="plot">
        <div className="scale">
          {[1, 0.75, 0.5, 0.25, 0].map((r) => (
            <small key={r}>
              {fmt(lo + (hi - lo) * r, k === 1 || d > 50 ? 0 : 2)}
            </small>
          ))}
        </div>
        <svg
          role="img"
          aria-label={t("समय के साथ बदलाव", "Changes over time")}
          viewBox="0 0 730 164"
          preserveAspectRatio="none"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            h(
              Math.max(
                0,
                Math.round(((e.clientX - r.left) * length) / r.width),
              ),
            );
          }}
          onPointerLeave={() => h(null)}
        >
          <defs>
            <linearGradient id="fade" x2="0" y2="1">
              <stop stopColor="#76ebb6" stopOpacity=".22" />
              <stop offset="1" stopColor="#76ebb6" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[7, 44.5, 82, 119.5, 157].map((y) => (
            <path
              d={"M0 " + y + "H730"}
              key={y}
              stroke="#303a40"
              strokeDasharray="4 5"
            />
          ))}
          <path d={path(a) + "L730,164H0Z"} fill="url(#fade)" />
          <path
            d={path(a)}
            fill="none"
            stroke="#76ebb6"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          {compare && (
            <>
              <path
                d={path(b)}
                fill="none"
                stroke="#ffa474"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
              <path d="M1 1V164" stroke="#ffa474" strokeWidth="3" />
            </>
          )}
          {restore < length && (
            <path
              d={"M" + (730 * restore) / length + " 0 V164"}
              stroke="white"
              strokeDasharray="4 4"
            />
          )}
          <path d={"M" + x + " 0 V164"} stroke="#b0c1cd" opacity=".65" />
        </svg>
        <div className="between ticks">
          {[0, 0.25, 0.5, 0.75, 1].map((r) => (
            <small key={r}>
              {r === 0 && compare
                ? t("बंद", "Off")
                : "Sol " + Number(((r * (a.length - 1)) / 24).toFixed(1))}
            </small>
          ))}
        </div>
      </div>
      <details>
        <summary>{t("दैनिक आँकड़े देखें", "Accessible daily table")}</summary>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Sol</th>
                <th>A ({unit})</th>
                {compare && <th>B ({unit})</th>}
              </tr>
            </thead>
            <tbody>
              {a
                .filter((s) => s.i % 24 === 0)
                .map((s) => (
                  <tr key={s.i}>
                    <td>{s.i / 24}</td>
                    <td>{fmt(val(s))}</td>
                    {compare && <td>{b[s.i] ? fmt(val(b[s.i])) : "—"}</td>}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
function App() {
  const [en, language] = useState(() => read("lang") === "en"),
    t: T = (h, e) => (en ? e : h);
  const [page, go] = useState(section),
    [cfg, config] = useState(settings),
    [drawer, show] = useState(false);
  const [view, look] = useState(0),
    [cut, slice] = useState(false),
    [overlay, labels] = useState(true),
    [pin, pick] = useState(-1);
  const [sols, duration] = useState(30),
    [mode, change] = useState<Mode>("auto"),
    [restore, resetAuto] = useState(Infinity);
  const [i, seek] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(3);
  const [msg, note] = useState(""),
    [link, share] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [saved, setSaved] = useState(() => read("setup"));
  const compare = mode !== "auto";
  const a = useMemo(() => run(cfg, sols, "auto"), [cfg, sols]);
  const b = useMemo(
    () => (compare ? run(cfg, sols, mode, restore) : a),
    [cfg, sols, mode, restore, a],
  );
  const z = b.at(-1)!,
    za = a.at(-1)!,
    s = b[Math.min(i, z.i)],
    sa = useMemo(() => summary(a), [a]),
    sb = useMemo(() => summary(b), [b]);
  const enabled = !compare || s.i >= restore;
  const active = presets.findIndex((p) =>
    keys.every((k) => cfg[k] === { ...base, ...p[2] }[k]),
  );
  const [full, expand] = useState(false);
  const startTest = (m: Mode) => {
    resetAuto(Infinity);
    change(m);
    seek(m === "breach" ? 1 : 0);
    play(m !== "auto" && m !== "breach");
  };
  const setCfg = (c: Config) => {
    config(c);
    startTest(page === 3 ? "off" : "auto");
  };
  function nav(n: number) {
    history.pushState({}, "", "#" + ids[n]);
    go(n);
    window.scrollTo(0, 0);
    if (n === 1) {
      look(1);
      pick(-1);
    } else if (n === 0 && page === 1) {
      look(0);
      pick(-1);
    }
    if (n === 3 && !compare) startTest("off");
    else if (n !== 0) play(false);
  }
  useEffect(() => {
    const sync = () => {
      const n = section();
      go(n);
      if (location.hash.includes("?c=")) setCfg(settings());
      if (n === 3) startTest("off");
      if (n === 1) look(1);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    save("lang", en ? "en" : "hi");
    document.documentElement.lang = en ? "en" : "hi";
  }, [en]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => seek((k) => Math.min(k + speed, z.i)), 140);
    return () => clearInterval(timer);
  }, [playing, speed, z.i]);
  useEffect(() => {
    if (i >= z.i) play(false);
  }, [i, z.i]);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => note(""), 3600);
    return () => clearTimeout(id);
  }, [msg]);
  useEffect(() => {
    if (drawer || link) dialog.current?.showModal();
    else dialog.current?.close();
  }, [drawer, link]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const previous = b[Math.max(0, s.i - 24)],
    period = (s.i - previous.i) / 24;
  const gross = s.ended
    ? 0
    : period
      ? (s.production - previous.production) / period
      : b[Math.min(24, z.i)].production;
  const use = s.ended
    ? 0
    : period
      ? (s.crew + s.resp - previous.crew - previous.resp) / period
      : b[Math.min(24, z.i)].crew + b[Math.min(24, z.i)].resp;
  const viewState: View = {
    maturity: cfg.maturity,
    area: cfg.area,
    sun: s.sun,
    dust: cfg.dust,
    open: s.ended,
    auto: enabled,
    water: s.water / Math.max(cfg.ice, 1),
    cut,
    pump: s.pump,
    led: cfg.led,
  };
  const panels: [string, string, string, number, number][] = [
    [
      t("सौर ऊर्जा", "Solar array"),
      fmt(s.solar, 1) + " kW",
      t(
        "धूल से पैनलों और पत्तियों तक कम धूप पहुँचती है।",
        "Dust reduces both panel output and leaf light.",
      ),
      14,
      77,
    ],
    [
      t("वन क्षेत्र", "Canopy"),
      cfg.area + " m² · " + cfg.maturity + "%",
      t(
        "पत्तियाँ रोशनी में O₂ बनाती हैं। जड़ें और पत्तियाँ दिन-रात साँस लेती हैं।",
        "Leaves release oxygen in light. Roots and leaves respire day and night.",
      ),
      42,
      45,
    ],
    [
      t("ऑक्सीजन स्टेशन", "Oxygen plant"),
      (enabled ? t("ऑटो", "Auto") : t("बंद", "Off")) +
        " · " +
        fmt(s.generated) +
        " kg",
      t(
        "बाहरी CO₂ से ऑक्सीजन बनती है। विषैली CO बाहर अलग रहती है।",
        "External CO₂ is split. Toxic CO stays isolated outside.",
      ),
      85,
      66,
    ],
    [
      t("क्यारियाँ", "Grow beds"),
      fmt(s.water, 0) + " L",
      t(
        "बर्फ से मिले पानी को संघनन से फिर इस्तेमाल करते हैं।",
        "Condensation recovers part of the irrigation supply.",
      ),
      19,
      74,
    ],
    [
      t("शैवाल", "Algae"),
      cfg.algae + "%",
      t(
        "यहाँ शैवाल और फसलों का हिस्सा एक संयुक्त मान है।",
        "Algae and crops share one illustrative productivity factor.",
      ),
      81,
      47,
    ],
  ];
  const sceneBox = (
    <div className={"scene " + (full ? "full" : "")}>
      {view === 2 ? (
        <Space view={viewState} t={t} notify={note} />
      ) : (
        <>
          <img
            className="art"
            src={view ? "./media/inside.svg" : "./media/dome.svg"}
            alt={t(
              "मंगल पर सीलबंद जंगल की AI कल्पना",
              "AI concept of a sealed Martian forest",
            )}
            style={{ filter: "brightness(" + (0.55 + 0.45 * s.sun) + ")" }}
          />
          <div className="dust" style={{ opacity: cfg.dust * 0.007 }} />
          {overlay &&
            panels.map(
              ([name, , , x, y], j) =>
                (view === 0 ? j < 3 : j >= 3) && (
                  <button
                    className={"pin " + (pin === j ? "chosen" : "")}
                    key={j}
                    style={{ left: x + "%", top: y + "%" }}
                    aria-label={name}
                    title={name}
                    onClick={() => pick(pin === j ? -1 : j)}
                  >
                    <Plus size={15} />
                  </button>
                ),
            )}
          {pin !== -1 && overlay && (
            <div className="tip">
              <button onClick={() => pick(-1)} aria-label={t("बंद", "Close")}>
                <X size={16} />
              </button>
              <b>{panels[pin][0]}</b>
              <div>{panels[pin][1]}</div>
              {panels[pin][2]}
            </div>
          )}
        </>
      )}
      <div className="topHud between">
        <span className="badge">
          <i />
          {view === 2 ? "3D MODEL" : t("AI दृश्य", "AI CONCEPT")} · HAB 01
        </span>
        <div className="row">
          <button
            aria-pressed={view === 2 ? cut : overlay}
            title={
              view === 2
                ? t("छत दिखाएँ या छिपाएँ", "Toggle roof")
                : t("जानकारी बिंदु", "Hotspots")
            }
            aria-label={view === 2 ? "Cutaway" : "Hotspots"}
            onClick={() => (view === 2 ? slice(!cut) : labels(!overlay))}
          >
            <Layers />
          </button>
          <button
            aria-label={t("पूरा दृश्य", "Full view")}
            onClick={() => expand(!full)}
          >
            {full ? <X /> : <Maximize />}
          </button>
        </div>
      </div>
      {view === 2 && (
        <div className="orbitHint">
          {t("खींचकर घुमाएँ · पिंच करके ज़ूम करें", "Drag to orbit · pinch to zoom")}
        </div>
      )}
      <div className="baseHud">
        <div className="switch row">
          {[
            t("बाहर", "Exterior"),
            t("अंदर", "Interior"),
            t("3D मॉडल", "3D model"),
          ].map((v, j) => (
            <button
              key={j}
              className={view === j ? "selected" : ""}
              onClick={() => {
                look(j);
                pick(-1);
              }}
            >
              {j === 2 ? <Box /> : j === 1 ? <Sprout /> : <House />}
              {v}
            </button>
          ))}
        </div>
      </div>
      {s.ended && (
        <div className="end">
          {t("दबाव खत्म • प्रयोग रुका", "Pressure lost • model stopped")}
        </div>
      )}
    </div>
  );
  const playback = (
    <div className="player row">
      <button
        className="play"
        disabled={s.ended}
        onClick={() => {
          if (i >= z.i) seek(0);
          play(!playing);
        }}
        aria-label={playing ? "Pause" : "Play"}
      >
        {playing ? <Pause /> : <Play />}
      </button>
      <button
        aria-label="Step"
        disabled={s.i >= z.i}
        onClick={() => {
          play(false);
          seek(i + 1);
        }}
      >
        <SkipForward />
      </button>
      <button aria-label="Reset" onClick={() => startTest("auto")}>
        <RotateCcw />
      </button>
      <input
        type="range"
        aria-label="Sol"
        min={0}
        max={z.i}
        value={s.i}
        onChange={(e) => {
          play(false);
          seek(+e.target.value);
        }}
        style={{
          background:
            "linear-gradient(90deg,var(--mint) " +
            (100 * s.i) / z.i +
            "%, #364046 0)",
        }}
      />
      <span>
        {fmt(s.i / 24, 1)} / {sols} <small>sol</small>
      </span>
      <select
        aria-label="Speed"
        value={speed}
        onChange={(e) => rate(+e.target.value)}
      >
        {[1, 3, 12, 24].map((v) => (
          <option value={v} key={v}>
            {v}×
          </option>
        ))}
      </select>
    </div>
  );
  const langPreset = (n: number) => t(presets[n][0], presets[n][1]);
  const buttonLabel =
    mode === "auto"
      ? t("ऑक्सीजन मशीन बंद करें", "Switch off oxygen generator")
      : mode === "off" && !enabled && s.i < z.i
        ? t("मशीन फिर चालू करें", "Restore generator")
        : t("शुरुआत पर लौटें", "Reset experiment");
  const stats = (
    <aside className="panel status">
      <div className="between">
        <h2>
          <Activity />
          {t("गुंबद की स्थिति", "Habitat status")}
        </h2>
        <span className={"statmode " + (!enabled ? "warning" : "")}>
          <i />
          {enabled ? t("ऑटो", "Auto") : t("बंद", "Off")}
        </span>
      </div>
      <div className="o2">
        <div>
          <small>{t("हवा में ऑक्सीजन", "Oxygen fraction")}</small>
          <div className="reading">
            {fmt((s.pO2 / s.pressure) * 100, 2)}
            <span>%</span>
          </div>
          <small>O₂ &nbsp; {fmt(s.pO2)} kPa</small>
        </div>
        <div
          className="ring"
          style={{
            background:
              "conic-gradient(var(--mint) " +
              Math.min(100, (s.pO2 / 25) * 100) +
              "%,#303e3d 0)",
          }}
        >
          <div>O₂</div>
        </div>
      </div>
      <div className="values">
        {[
          [Wind, "CO₂", fmt(s.ppm, 0), "ppm"],
          [Gauge, t("दबाव", "Pressure"), fmt(s.pressure, 1), "kPa"],
          [Thermometer, t("तापमान", "Temp"), fmt(s.temp, 1), "°C"],
          [Droplets, t("पानी", "Water"), fmt(s.water, 0), "L"],
          [Zap, t("बैटरी", "Battery"), fmt((s.battery / BAT) * 100, 0), "%"],
          [Sun, t("सौर ऊर्जा", "Solar"), fmt(s.solar, 1), "kW"],
        ].map(([Icon, text, v, u]: any) => (
          <div key={text}>
            <Icon />
            <div>
              <small>{text}</small>
              <b>
                {v} <em>{u}</em>
              </b>
            </div>
          </div>
        ))}
      </div>
      <div className="actions">
        <button
          className="main"
          onClick={() => {
            if (mode === "auto") startTest("off");
            else if (mode === "off" && !enabled) {
              if (s.i >= z.i) {
                startTest("auto");
              } else {
                resetAuto(s.i);
                play(true);
              }
            } else startTest("auto");
          }}
        >
          <Power />
          {buttonLabel}
        </button>
        <div className="foot">
          {s.stress
            ? tags(s.stress, t)
            : compare
              ? t(
                  "B · अन्य सिस्टम अलग से नियंत्रित हैं",
                  "B · Other systems controlled separately",
                )
              : t("बाकी सिस्टम चलते रहेंगे", "Other systems stay on")}
        </div>
      </div>
    </aside>
  );
  const chart = <Graph a={a} b={b} compare={compare} t={t} restore={restore} />;
  const result = (
    <div className="panel result">
      <div className="between">
        <h2>
          <ChartNoAxesCombined />
          {t("प्रयोग का नतीजा", "Run result")}
        </h2>
        <small>{mode === "breach" ? "—" : sols + " sol"}</small>
      </div>
      <h3 className={sb.status === "ok" ? "green" : "orange"}>
        {tags(sb.status, t)}
      </h3>
      <p>
        {z.ended
          ? t(
              "गुंबद खुलने से वायुदाब गिरा। मॉडल यहीं रुकता है।",
              "Opening the dome releases pressure. The model stops here.",
            )
          : t("कुल प्रकाश संश्लेषण से ", "Photosynthesis supplied ") +
            fmt(z.production, 1) +
            t(" kg O₂ बनी। जीवों ने ", " kg O₂. Respiration consumed ") +
            fmt(z.crew + z.resp, 1) +
            t(" kg ली। मशीन ने ", " kg. The generator added ") +
            fmt(z.generated, 1) +
            t(" kg जोड़ी।", " kg.")}
      </p>
      <div className="between">
        <small>{t("पहली चेतावनी", "First alert")}</small>
        <b>
          {tags(sb.first?.stress || "", t)}{" "}
          {sb.first ? " · Sol " + fmt(sb.first.i / 24, 1) : ""}
        </b>
      </div>
      {z.ppm > 5000 && !z.ended && (
        <p className="warnText">
          {t("अंतिम CO₂ स्तर ", "Final CO₂ at ") +
            fmt(z.ppm, 0) +
            t(
              " ppm है। ऑक्सीजन की मशीन अंदर की CO₂ नहीं हटाती।",
              " ppm. The generator does not remove cabin CO₂.",
            )}
        </p>
      )}
      <p>
        {t("गुंबद में O₂ का कुल बदलाव", "Net chamber O₂ change")}{" "}
        <strong>
          {z.ended ? "—" : (sb.diff > 0 ? "+" : "") + fmt(sb.diff) + " kg"}
        </strong>
      </p>
      {page !== 3 && (
        <button className="outline" onClick={() => nav(3)}>
          {compare
            ? t("पूरी रिपोर्ट", "Full report")
            : t("दोनों नतीजे देखें", "Compare both runs")}
          <ArrowUpRight />
        </button>
      )}
    </div>
  );
  const names = [
    t("प्रयोग", "Experiment"),
    t("गुंबद के अंदर", "Inside the dome"),
    t("वैज्ञानिक प्रमाण", "Evidence"),
    t("परिणाम", "Results"),
  ];
  const dataRows = [
    [t("न्यूनतम O₂ दबाव", "Minimum O₂ pressure"), "kPa", sa.min, sb.min],
    [t("अंतिम O₂ दबाव", "Final O₂ pressure"), "kPa", za.pO2, z.pO2],
    ["CO₂", "ppm", za.ppm, z.ppm],
    [
      t("अधिकतम एक सोल की कमी", "Largest rolling sol deficit"),
      "kg",
      sa.worst,
      sb.worst,
    ],
    [t("बिजली की खपत", "Energy used"), "kWh", za.energy, z.energy],
    [t("मशीन चलने के घंटे", "Full-load runtime"), "h", za.uptime, z.uptime],
    [t("मशीन से बनी O₂", "Generated O₂"), "kg", za.generated, z.generated],
    [t("पानी बाकी", "Water left"), "L", za.water, z.water],
    [t("बाहरी CO₂", "External CO₂"), "kg", za.feed, z.feed],
    [t("बची सुरक्षित O₂", "Stored O₂ remaining"), "kg", za.reserve, z.reserve],
    [t("रिसाव और निकास", "O₂ lost"), "kg", za.loss, z.loss],
  ];
  const media = [
    t("कच्ची मंगल धूल", "Raw regolith"),
    t("संशोधित मिट्टी", "Treated soil"),
    t("हाइड्रोपोनिक्स", "Hydroponics"),
  ];
  const arm =
    mode === "blackout"
      ? t("सारी बिजली बंद", "Blackout")
      : mode === "breach"
        ? t("गुंबद खुला", "Breach")
        : restore < Infinity
          ? t("मशीन फिर चालू • सोल ", "Restored at sol ") + fmt(restore / 24, 1)
          : t("मशीन बंद", "Generator off");
  const shareLink = async () => {
    const url =
      location.href.split("#")[0] +
      "#lab?c=" +
      encodeURIComponent(JSON.stringify(cfg));
    try {
      if (location.protocol === "file:") throw Error();
      await navigator.clipboard.writeText(url);
      note(t("सेटिंग का लिंक कॉपी हुआ", "Settings link copied"));
    } catch {
      share(url);
    }
  };
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => nav(0)}>
            <svg width="43" height="40" viewBox="0 0 48 42">
              <circle cx="24" cy="21" r="16" fill="#fa8450" />
              <path
                d="M11 12Q25 22 38 13M9 18Q18 25 36 20M14 30L36 23"
                fill="none"
                stroke="#c85530"
                strokeWidth="2.3"
              />
              <ellipse
                cx="24"
                cy="21"
                rx="24"
                ry="5"
                transform="rotate(-29 24 21)"
                fill="none"
                stroke="#101417"
                strokeWidth="4"
              />
              <ellipse
                cx="24"
                cy="21"
                rx="24"
                ry="5"
                transform="rotate(-29 24 21)"
                fill="none"
                stroke="#ffc6a3"
                strokeWidth="1.6"
              />
            </svg>
            <div>
              MARS <span>BIODOME</span>
            </div>
          </button>
          <nav>
            {names.map((label, j) => (
              <button
                key={j}
                aria-current={page === j ? "page" : undefined}
                onClick={() => nav(j)}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="row tools">
            <button
              className="lang"
              onClick={() => {
                note("");
                language(!en);
              }}
            >
              <Earth />
              {en ? "हिन्दी" : "EN"}
            </button>
            <button
              title={t("सेटिंग साझा करें", "Share setup")}
              aria-label="Share"
              onClick={shareLink}
            >
              <Share2 />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="heading between">
          <div>
            <div className="kicker">
              <span className="dot" />
              MARS RESEARCH LAB &nbsp; / &nbsp; {["01", "02", "03", "04"][page]}
            </div>
            <h1>
              {
                [
                  t("मंगल बायोडोम", "Mars Biodome"),
                  names[1],
                  names[2],
                  t("प्रयोग की रिपोर्ट", "Experiment report"),
                ][page]
              }
            </h1>
            <p>
              {
                [
                  t(
                    "क्या पेड़ अकेले गुंबद की ऑक्सीजन सँभाल सकते हैं?",
                    "Can a forest sustain oxygen levels after the generator shuts down?",
                  ),
                  t(
                    "छत हटाकर देखें कि पानी, हवा और ऊर्जा कहाँ जाते हैं।",
                    "Lift the roof in 3D to see how the systems fit together.",
                  ),
                  t(
                    "मंगल पर मापे गए तथ्य और पृथ्वी पर हुए प्रयोग",
                    "Mars observations and experiments on Earth",
                  ),
                  t(
                    "एक जैसे शुरुआती हालात में दो प्रयोग",
                    "Two runs with identical starting conditions",
                  ),
                ][page]
              }
            </p>
          </div>
          {page !== 2 && (
            <div className="row controls">
              <label className="preset row">
                <Trees />
                <select
                  aria-label="Scenario"
                  value={active}
                  onChange={(e) =>
                    setCfg({ ...base, ...presets[+e.target.value][2] })
                  }
                >
                  {active === -1 && (
                    <option value={-1} disabled>
                      {t("अपना प्रयोग", "Custom")}
                    </option>
                  )}
                  {presets.map((p, n) => (
                    <option value={n} key={n}>
                      {langPreset(n)}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </label>
              <button className="outline" onClick={() => show(true)}>
                <SlidersHorizontal />
                {t("सेटिंग", "Settings")}
              </button>
            </div>
          )}
        </div>
        {page === 0 && (
          <>
            <div className="layout">
              <div className="panel visor">
                <div className="between sceneTitle">
                  <h2>
                    <span className="live" />
                    {t("सिमुलेशन", "Simulation")}
                  </h2>
                  <div className="row clock">
                    SOL {String(Math.floor(s.i / 24)).padStart(3, "0")}
                    <span />
                    {s.sun > 0.01 ? <Sun /> : <Moon />}
                    {time(s.i)} LMST
                  </div>
                </div>
                {sceneBox}
                {playback}
              </div>
              {stats}
            </div>
            <div className="metrics">
              {[
                [Leaf, t("पौधों से O₂", "Plant O₂"), gross, "#78e3a7"],
                [Wind, t("कुल श्वसन", "Respiration"), use, "#ffab78"],
                [
                  Zap,
                  t("मशीन से O₂", "Generator O₂"),
                  period
                    ? (s.generated - previous.generated) / period
                    : b[Math.min(24, z.i)].generated,
                  "#7ccaff",
                ],
              ].map(([Icon, name, v, col]: any, j) => (
                <div className="panel meter" key={j}>
                  <div
                    className="bubble"
                    style={{ color: col, background: col + "13" }}
                  >
                    <Icon />
                  </div>
                  <div>
                    <small>{name}</small>
                    <div>
                      <b>{fmt(v)}</b> <em>kg/sol</em>
                    </div>
                  </div>
                  <svg viewBox="0 0 110 40" aria-hidden="true">
                    <polyline
                      points={b
                        .slice(1, 49)
                        .map((e, k) =>
                          [
                            k * 2.32,
                            38 - Math.min(36, [e.gross, e.need, e.gen][j] * 42),
                          ].join(","),
                        )
                        .join(" ")}
                      stroke={col}
                      strokeWidth="1.9"
                      fill="none"
                    />
                  </svg>
                </div>
              ))}
            </div>
            {compare && (
              <div className="compareline">
                <b>
                  A · {t("ऑटो", "Auto")} &nbsp; {fmt(za.pO2)} kPa
                </b>
                <b>
                  B · {arm} &nbsp; {fmt(z.pO2)} kPa
                </b>
                <span>
                  {z.ended
                    ? t("प्रयोग रुका", "Experiment stopped")
                    : t("सोल ", "Sol ") + sols + " · O₂"}
                </span>
              </div>
            )}
            <div className="between caption">
              <small>
                {t(
                  "दरें पिछले सोल की हैं। पहले सोल में उपलब्ध समय का औसत है। शुरुआत में पहले सोल का अनुमान है।",
                  "Rates use the trailing sol, elapsed time if shorter, or the first sol forecast at start.",
                )}
              </small>
              <small>{t("रेखाएँ · पहले दो सोल", "Traces · first two sols")}</small>
            </div>
            <div className="panel testbar between">
              <div>
                <h2>
                  <FlaskConical />
                  {t("प्रयोग के विकल्प", "Experiment controls")}
                </h2>
                <small>
                  {compare
                    ? "B · " + arm
                    : t("सोल मंगल पर एक दिन है।", "A sol is one Martian day.")}
                </small>
              </div>
              <div className="row">
                <select
                  aria-label="Duration"
                  value={sols}
                  onChange={(e) => {
                    duration(+e.target.value);
                    seek(0);
                    resetAuto(Infinity);
                  }}
                >
                  {[7, 30, 90].map((n) => (
                    <option key={n} value={n}>
                      {n} sol
                    </option>
                  ))}
                </select>
                <button className="outline" onClick={() => startTest("off")}>
                  {t("A/B तुलना", "Compare A/B")}
                </button>
                <button
                  className="outline"
                  onClick={() => startTest("blackout")}
                >
                  <Unplug />
                  {t("बिजली बंद", "Blackout")}
                </button>
                <button className="outline" onClick={() => startTest("breach")}>
                  {t("गुंबद खोलें", "Open dome")}
                </button>
              </div>
            </div>
            <div className="layout">
              {chart}
              {result}
            </div>
            <details className="panel notes">
              <summary>{t("गणना और मान्यताएँ", "Model and assumptions")}</summary>
              <Notes t={t} />
            </details>
          </>
        )}
        {page === 1 && (
          <>
            <div className="panel tour">{sceneBox}</div>
            <div className="flow">
              {[
                [
                  t("बर्फ", "Ice"),
                  t("जल भंडार", "Water tank"),
                  t("सिंचाई और संघनन", "Irrigation & condensation"),
                ],
                [
                  t("बाहरी CO₂", "Outside CO₂"),
                  t("पत्तियाँ और शैवाल", "Leaves & algae"),
                  t("ऑक्सीजन और जैव पदार्थ", "O₂ and biomass"),
                ],
                [
                  t("सूरज", "Sunlight"),
                  t("सौर पैनल", "Solar panels"),
                  t("पंप और हीटर", "Pumps & heaters"),
                ],
              ].map((v, j) => (
                <div key={j} className="panel">
                  {v.join("  →  ")}
                </div>
              ))}
            </div>
            <div className="cards">
              {panels.map(([n, v, d], j) => (
                <article className="panel" key={j}>
                  <small>0{j + 1}</small>
                  <h2>{n}</h2>
                  <b className="green">{v}</b>
                  <p>{d}</p>
                </article>
              ))}
              <article className="panel">
                <h2>{t("कैसे शुरू होगा?", "How would it start?")}</h2>
                <p>
                  {t(
                    "मिट्टी की जाँच → बर्फ पिघलाना → रोपाई → पेड़ों का विकास → मशीन बंद करके परीक्षण → बैकअप। विकास में वर्षों का समय लग सकता है।",
                    "Test soil → melt ice → plant → develop canopy → test shutdown → keep backup. Growth can take years.",
                  )}
                </p>
              </article>
            </div>
          </>
        )}
        {page === 2 && <Science t={t} />}
        {page === 3 && (
          <>
            <div className="between reportbar">
              <div>
                <b className="green">A · {t("ऑटो", "Auto")}</b> &nbsp; / &nbsp;{" "}
                <b className="orange">B · {arm}</b>
              </div>
              <div className="row">
                <button
                  className="outline"
                  onClick={() =>
                    download(
                      new Blob([csv(a, b)], { type: "text/csv" }),
                      "Mars-Biodome.csv",
                    )
                  }
                >
                  <Download />
                  CSV
                </button>
                <button className="outline" onClick={() => window.print()}>
                  <Printer />
                  PDF
                </button>
              </div>
            </div>
            <div className="layout">
              {chart}
              {result}
            </div>
            <section className="panel sheet">
              <h2>{t("अंतिम आँकड़े", "Final readings")}</h2>
              <p>
                {z.ended
                  ? t(
                      "B का प्रयोग पहले ही चरण में रुक गया। समय बराबर नहीं है।",
                      "B ended after a single step. The durations differ.",
                    )
                  : t("A और B की बिजली खपत का अंतर", "Energy difference A − B") +
                    " · " +
                    fmt(za.energy - z.energy, 1) +
                    " kWh"}
              </p>
              <table>
                <thead>
                  <tr>
                    <th>{t("माप", "Metric")}</th>
                    <th>A</th>
                    <th>B</th>
                  </tr>
                </thead>
                <tbody>
                  {dataRows.map(([n, u, v, w]) => (
                    <tr key={n}>
                      <td>
                        {n} ({u})
                      </td>
                      <td>{fmt(+v)}</td>
                      <td>{fmt(+w)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td>{t("पहली चेतावनी", "First alert")}</td>
                    <td>{tags(sa.first?.stress || "", t)}</td>
                    <td>{tags(sb.first?.stress || "", t)}</td>
                  </tr>
                </tbody>
              </table>
            </section>
            <section className="panel sheet">
              <h2>{t("प्रयोग की सेटिंग", "Run settings")}</h2>
              <div className="params">
                {keys.map((k) => (
                  <span key={k}>
                    {limits[k][en ? 5 : 4]} ·{" "}
                    {k === "medium"
                      ? media[cfg[k]]
                      : cfg[k] + " " + limits[k][3]}
                  </span>
                ))}
              </div>
              <Notes t={t} />
            </section>
            <Science t={t} />
          </>
        )}
        <footer>
          <span>MARS BIODOME &nbsp; / &nbsp; 01</span>
          <small>
            {t(
              "शैक्षिक मॉडल • नतीजे काल्पनिक मान्यताओं पर आधारित हैं।",
              "Educational simulation • Results depend on illustrative assumptions.",
            )}
          </small>
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => {
          show(false);
          share("");
        }}
      >
        <div className="between">
          <h2>
            {link
              ? t("सेटिंग लिंक", "Settings link")
              : t("प्रयोग की सेटिंग", "Experiment settings")}
          </h2>
          <button
            aria-label="Close"
            onClick={() => {
              show(false);
              share("");
            }}
          >
            <X />
          </button>
        </div>
        {link ? (
          <>
            <p>
              {t(
                "ऑफ़लाइन फ़ाइल का लिंक केवल इसी डिवाइस पर काम करता है।",
                "A local file link works only on this device.",
              )}
            </p>
            <textarea
              readOnly
              onFocus={(e) => e.target.select()}
              value={link}
            />
          </>
        ) : (
          <>
            <p>
              {t(
                "हर बदलाव से प्रयोग नए सिरे से शुरू होगा। सभी मान अनुमान हैं।",
                "Changes restart the simulation. These values are assumptions.",
              )}
            </p>
            {keys.map((k) => {
              const [min, max, by, u, h, e] = limits[k];
              return (
                <label key={k}>
                  <span className="between">
                    {t(h, e)}
                    <b>{k === "medium" ? "" : cfg[k] + " " + u}</b>
                  </span>
                  {k === "medium" ? (
                    <select
                      value={cfg[k]}
                      onChange={(e) =>
                        setCfg({ ...cfg, medium: +e.target.value })
                      }
                    >
                      {media.map((m, j) => (
                        <option key={j} value={j}>
                          {m}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      aria-label={t(h, e)}
                      type="range"
                      min={min}
                      max={max}
                      step={by}
                      value={cfg[k]}
                      onChange={(e) => setCfg({ ...cfg, [k]: +e.target.value })}
                    />
                  )}
                </label>
              );
            })}
            <div className="row sticky">
              <button className="outline" onClick={() => setCfg(base)}>
                <RotateCcw />
                {t("रीसेट", "Reset")}
              </button>
              <button
                className="outline"
                disabled={!saved}
                onClick={() => setCfg(validate(saved))}
              >
                {t("लोड", "Load")}
              </button>
              <button
                className="main"
                onClick={() => {
                  if (save("setup", cfg)) {
                    setSaved(cfg);
                    note(t("सेटिंग सेव हुई", "Settings saved"));
                  } else note(t("स्टोरेज उपलब्ध नहीं", "Storage unavailable"));
                  show(false);
                }}
              >
                <Save />
                {t("सेव करें", "Save")}
              </button>
            </div>
          </>
        )}
      </dialog>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
