import { useEffect, useId, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

/**
 * Mars Biodome — original inline-SVG cutaway scene.
 * No external images. Styles live in scene.css (imported by the parent App,
 * deliberately not imported here so this file typechecks standalone).
 */

export type SceneComponentId =
  | 'forest' | 'crops' | 'algae' | 'ice' | 'airlock'
  | 'solar' | 'oxygen-unit' | 'pipes' | 'dome';

export interface DomeSceneProps {
  daylight: number;          // 0..1
  dust: number;              // 0..1
  maturity: number;          // 0..1
  generatorOn: boolean;
  pumpsOn: boolean;
  ledOn: boolean;
  crewCount: number;
  showLabels: boolean;
  animate: boolean;
  openDome?: boolean;
  allPowerOff?: boolean;
  labels: Record<SceneComponentId, string>;
  selected: SceneComponentId | null;
  onSelect: (id: SceneComponentId) => void;
  title: string;
  description: string;
}

/* ------------------------------------------------------------------ utils */

const clamp01 = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Linear colour mix between two #rrggbb colours, t in 0..1. */
function mix(a: string, b: string, t: number): string {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + ((cb[i] ?? v) - v) * clamp01(t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Deterministic seeded PRNG (mulberry32) — stable across renders. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TreeSpec { x: number; baseY: number; h: number; w: number; tone: number; lean: number }
function makeTrees(seed: number, count: number, x0: number, x1: number, baseY: number, h0: number, h1: number): TreeSpec[] {
  const rnd = seeded(seed);
  return Array.from({ length: count }, (_, i) => ({
    x: x0 + ((x1 - x0) * (i + 0.15 + rnd() * 0.7)) / count,
    baseY: baseY + (rnd() - 0.5) * 8,
    h: h0 + rnd() * (h1 - h0),
    w: 0.75 + rnd() * 0.55,
    tone: rnd(),
    lean: (rnd() - 0.5) * 10,
  }));
}

const STARS = (() => {
  const rnd = seeded(101);
  return Array.from({ length: 90 }, () => ({ x: rnd() * 1200, y: rnd() * 320, r: 0.7 + rnd() * 1.5, o: 0.35 + rnd() * 0.65 }));
})();
const ROCKS = (() => {
  const rnd = seeded(202);
  return Array.from({ length: 46 }, () => {
    const y = 448 + rnd() * 96;
    return { x: rnd() * 1200, y, s: 2 + ((y - 448) / 96) * 9 * (0.5 + rnd()), tone: rnd() };
  });
})();
const BACK_TREES = makeTrees(303, 16, 292, 862, 498, 62, 96);
const MID_TREES = makeTrees(404, 11, 300, 742, 522, 92, 138);
const FRONT_TREES = makeTrees(505, 6, 318, 648, 548, 138, 196);
const SEEDLINGS = (() => {
  const rnd = seeded(606);
  return Array.from({ length: 26 }, (_, i) => ({ x: 306 + i * 15.5 + rnd() * 6, y: 540 + rnd() * 8, s: 0.7 + rnd() * 0.7 }));
})();
const O2_PARTICLES = (() => {
  const rnd = seeded(707);
  return Array.from({ length: 22 }, () => ({ x: 330 + rnd() * 420, y: 430 + rnd() * 70, r: 2.4 + rnd() * 3.2, delay: rnd() * 6, dur: 4.5 + rnd() * 3 }));
})();
const CO2_PARTICLES = (() => {
  const rnd = seeded(808);
  return Array.from({ length: 16 }, () => ({ x: 640 + rnd() * 240, y: 300 + rnd() * 110, r: 2.2 + rnd() * 3, delay: rnd() * 7, dur: 5.5 + rnd() * 3.5 }));
})();
const BUBBLES = (() => {
  const rnd = seeded(909);
  return Array.from({ length: 14 }, () => ({ x: 848 + rnd() * 48, y: 522 - rnd() * 30, r: 1.6 + rnd() * 2.6, delay: rnd() * 4, dur: 2.6 + rnd() * 2 }));
})();
const CROP_SPROUTS = (() => {
  const rnd = seeded(1111);
  const pts: { x: number; y: number; s: number }[] = [];
  for (let bed = 0; bed < 3; bed++) {
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        pts.push({
          x: 688 + bed * 8 + t * 128 + row * 5 + (rnd() - 0.5) * 4,
          y: 506 + bed * 15 + row * 3.4 + t * 2 + (rnd() - 0.5) * 2,
          s: 0.65 + rnd() * 0.7,
        });
      }
    }
  }
  return pts;
})();

/* ------------------------------------------------------------- sub-shapes */

const GREENS = ['#1e5c33', '#2a7a3f', '#37934c', '#4caf5e', '#66c46f'];
const GREENS_DRY = ['#4c5a44', '#5d6b50', '#6d7a5c', '#7d8a6a', '#8f9c7c'];

function Tree({ t, scale, dry, detailed }: { t: TreeSpec; scale: number; dry: boolean; detailed?: boolean }) {
  const palette = dry ? GREENS_DRY : GREENS;
  const h = t.h * scale;
  const w = t.w * scale;
  const topY = t.baseY - h;
  const crownR = h * 0.34 * w;
  const pick = (k: number) => palette[Math.min(palette.length - 1, Math.floor(((t.tone + k) % 1) * palette.length))];
  const clusters: [number, number, number][] = [
    [0, 0, 1], [-0.72, 0.28, 0.68], [0.72, 0.24, 0.7], [-0.4, -0.42, 0.66],
    [0.42, -0.46, 0.64], [0, -0.72, 0.58], [-0.95, 0.62, 0.5], [0.95, 0.6, 0.52],
  ];
  return (
    <g>
      {/* trunk + branches */}
      <path
        d={`M ${t.x - 4 * w} ${t.baseY} Q ${t.x - 2 * w + t.lean * 0.3} ${t.baseY - h * 0.45} ${t.x + t.lean} ${topY + crownR * 0.9}
            L ${t.x + t.lean + 3.4 * w} ${topY + crownR * 0.9} Q ${t.x + 3 * w} ${t.baseY - h * 0.4} ${t.x + 4.6 * w} ${t.baseY} Z`}
        fill={dry ? '#5a4a3a' : '#4a3423'}
      />
      <path
        d={`M ${t.x + t.lean * 0.6} ${t.baseY - h * 0.52} Q ${t.x - crownR * 0.7} ${t.baseY - h * 0.66} ${t.x - crownR * 1.05} ${topY + crownR * 0.75}
            M ${t.x + t.lean * 0.7} ${t.baseY - h * 0.58} Q ${t.x + crownR * 0.75} ${t.baseY - h * 0.72} ${t.x + crownR * 1.1} ${topY + crownR * 0.7}`}
        fill="none" stroke={dry ? '#5a4a3a' : '#4a3423'} strokeWidth={Math.max(1.4, 3.2 * w)} strokeLinecap="round"
      />
      {/* canopy clusters, darkest first for depth */}
      {clusters.map(([dx, dy, s], i) => (
        <circle key={i} cx={t.x + t.lean + dx * crownR} cy={topY + crownR * 0.55 + dy * crownR} r={crownR * s} fill={pick(i * 0.17)} opacity={0.92} />
      ))}
      {detailed && (
        <>
          <circle cx={t.x + t.lean - crownR * 0.35} cy={topY - crownR * 0.25} r={crownR * 0.34} fill={dry ? '#9aa987' : '#7ed492'} opacity={0.8} />
          <circle cx={t.x + t.lean + crownR * 0.4} cy={topY + crownR * 0.15} r={crownR * 0.28} fill={dry ? '#9aa987' : '#7ed492'} opacity={0.65} />
        </>
      )}
    </g>
  );
}

function CrewFigure({ x, y, s, flip }: { x: number; y: number; s: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} aria-hidden="true">
      <ellipse cx="0" cy="1" rx="10" ry="2.6" fill="#000" opacity="0.25" />
      <path d="M -4 0 L -3 -16 L 3 -16 L 5 0 L 1.6 0 L 0.4 -9 L -1.2 0 Z" fill="#232a33" />
      <path d="M -5.5 -27 Q 0 -31 5.5 -27 L 4.5 -15 L -4.5 -15 Z" fill="#e8ecf0" />
      <rect x="-7.5" y="-28" width="4" height="11" rx="1.6" fill="#b5533c" />
      <path d="M 4.5 -26 Q 10 -21 11 -15" fill="none" stroke="#e8ecf0" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M -4.5 -26 Q -9 -20 -8 -14" fill="none" stroke="#d5dbe2" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="0.5" cy="-33" r="6.4" fill="#cfe8f2" opacity="0.9" />
      <circle cx="1.6" cy="-33.4" r="4.4" fill="#2b3440" />
      <path d="M -3.6 -37.4 A 6.4 6.4 0 0 1 3.4 -38.6" fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.85" />
    </g>
  );
}

interface CompProps {
  id: SceneComponentId;
  label: string;
  selected: boolean;
  onSelect: (id: SceneComponentId) => void;
  highlight: ReactNode;
  children: ReactNode;
}
function Comp({ id, label, selected, onSelect, highlight, children }: CompProps) {
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      onSelect(id);
    }
  };
  return (
    <g
      className={`mb-scene-comp mb-scene-comp-${id}${selected ? ' is-selected' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      onClick={() => onSelect(id)}
      onKeyDown={onKey}
    >
      {children}
      <g className="mb-scene-highlight" aria-hidden="true">{highlight}</g>
    </g>
  );
}

/* ------------------------------------------------------------------- main */

export function DomeScene(props: DomeSceneProps) {
  const {
    labels, selected, onSelect, showLabels, crewCount,
    generatorOn, pumpsOn, ledOn, title, description,
  } = props;
  const daylight = clamp01(props.daylight);
  const dust = clamp01(props.dust);
  const maturity = clamp01(props.maturity);
  const openDome = props.openDome ?? false;
  const allPowerOff = props.allPowerOff ?? false;
  const crew = Math.max(0, Math.min(4, Math.floor(crewCount || 0)));

  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const uid = `mb${rawId}`;
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;

  // Respect prefers-reduced-motion for SMIL animateMotion too (CSS handles the rest).
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const animate = props.animate && !reducedMotion;

  /* derived state ------------------------------------------------------- */
  const night = 1 - daylight;
  const skyTop = mix('#131a2e', mix('#7fb2c9', '#c98d5f', dust * 0.7), daylight);
  const skyMid = mix('#2a2f4a', mix('#e8b48c', '#d99a63', dust * 0.7), daylight);
  const skyLow = mix('#4a3a44', mix('#f6d3a7', '#e0a878', dust * 0.7), daylight);
  const sunX = 190 + daylight * 820;
  const sunY = 356 - Math.sin(Math.PI * Math.max(0.04, daylight)) * 225;
  const windowGlow = allPowerOff ? 0 : night;
  const ledGlow = ledOn && !allPowerOff ? 0.35 + night * 0.65 : 0;
  const statusColor = allPowerOff ? '#e5484d' : generatorOn ? '#3ddc84' : '#f5a623';
  const dry = openDome;

  const backScale = 0.55 + maturity * 0.45;
  const midScale = 0.45 + maturity * 0.55;
  const frontScale = 0.34 + maturity * 0.66;

  // Dome geometry
  const cx = 590, baseY = 548, rx = 332, ry = 336;
  const domePath = `M ${cx - rx} ${baseY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${baseY}`;
  const meridian = (f: number) => {
    // f in -1..1 : ellipse arc from base-left-ish to base-right-ish through top
    const bx = cx + f * rx;
    const topX = cx + f * rx * 0.16;
    return `M ${bx} ${baseY} Q ${cx + f * rx * 1.02} ${baseY - ry * 0.72} ${topX} ${baseY - ry + 4} Q ${cx - f * rx * 0.35} ${baseY - ry * 0.6} ${cx - f * rx * 0.55} ${baseY - ry * 0.28}`;
  };
  const ring = (t: number) => {
    // horizontal ring at height fraction t of the dome
    const y = baseY - ry * t;
    const half = rx * Math.sqrt(Math.max(0, 1 - t * t));
    const sag = 26 * (1 - t) + 6;
    return { d: `M ${cx - half} ${y} Q ${cx} ${y + sag} ${cx + half} ${y}`, y, half };
  };

  const labelDefs: { id: SceneComponentId | 'co-vent'; text: string; ax: number; ay: number; lx: number; ly: number }[] = [
    { id: 'dome', text: labels.dome, ax: 726, ay: 262, lx: 790, ly: 148 },
    { id: 'forest', text: labels.forest, ax: 428, ay: 396, lx: 262, ly: 272 },
    { id: 'crops', text: labels.crops, ax: 752, ay: 518, lx: 806, ly: 578 },
    { id: 'algae', text: labels.algae, ax: 872, ay: 468, lx: 992, ly: 352 },
    { id: 'ice', text: labels.ice, ax: 520, ay: 642, lx: 338, ly: 660 },
    { id: 'airlock', text: labels.airlock, ax: 664, ay: 560, lx: 664, ly: 646 },
    { id: 'solar', text: labels.solar, ax: 148, ay: 508, lx: 148, ly: 604 },
    { id: 'oxygen-unit', text: labels['oxygen-unit'], ax: 1016, ay: 498, lx: 1016, ly: 606 },
    { id: 'pipes', text: labels.pipes, ax: 806, ay: 612, lx: 902, ly: 662 },
    { id: 'co-vent', text: 'CO vent', ax: 1112, ay: 424, lx: 1112, ly: 386 },
  ];

  const compProps = (id: SceneComponentId) => ({
    id, label: labels[id], selected: selected === id, onSelect,
  });

  return (
    <svg
      className={`mb-scene${animate ? '' : ' is-paused'}${openDome ? ' is-open' : ''}${allPowerOff ? ' is-power-off' : ''}`}
      viewBox="0 0 1200 700"
      width="100%"
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <title id={titleId}>{title}</title>
      <desc id={descId}>{description}</desc>

      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="55%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyLow} />
        </linearGradient>
        <linearGradient id={`${uid}-plain`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={mix('#5c3428', '#c97a52', daylight)} />
          <stop offset="100%" stopColor={mix('#3c241c', '#8a3b2a', daylight)} />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#dff4fb" stopOpacity={0.34} />
          <stop offset="45%" stopColor="#bfe6f2" stopOpacity={0.1} />
          <stop offset="100%" stopColor="#9fd3e8" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id={`${uid}-algae`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7ed492" />
          <stop offset="100%" stopColor="#1e7a3f" />
        </linearGradient>
        <linearGradient id={`${uid}-ice`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#aee9f7" />
          <stop offset="100%" stopColor="#35c4dc" />
        </linearGradient>
        <linearGradient id={`${uid}-panel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={mix('#1c2735', '#33506e', daylight)} />
          <stop offset="100%" stopColor={mix('#10161f', '#1c3249', daylight)} />
        </linearGradient>
        <linearGradient id={`${uid}-haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d99a63" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#b5533c" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={`${uid}-sunglow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fff3cf" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#ffd98a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-ledglow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffe9b0" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}-domeclip`}>
          <path d={`${domePath} L ${cx + rx} ${baseY} L ${cx - rx} ${baseY} Z`} />
        </clipPath>
        <path id={`${uid}-irrigation`} d="M 856 536 Q 820 552 770 548 Q 720 544 690 540" fill="none" />
        <path id={`${uid}-condensate`} d="M 470 556 L 470 612 Q 470 626 486 626 L 760 626 Q 800 626 806 612 L 806 560" fill="none" />
      </defs>

      {/* ---------------------------------------------------------- sky */}
      <rect x="0" y="0" width="1200" height="446" fill={`url(#${uid}-sky)`} />
      <g opacity={night * (1 - dust * 0.8)} aria-hidden="true">
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
      </g>
      {/* moon */}
      <g opacity={night} aria-hidden="true">
        <circle cx="1018" cy="104" r="24" fill="#e8e4d8" />
        <circle cx="1008" cy="96" r="5" fill="#cfc9b8" />
        <circle cx="1028" cy="114" r="3.6" fill="#cfc9b8" />
        <circle cx="1016" cy="118" r="2.6" fill="#d8d2c2" />
      </g>
      {/* sun */}
      <g opacity={Math.min(1, daylight * 1.6)} aria-hidden="true">
        <circle cx={sunX} cy={sunY} r={118 - dust * 40} fill={`url(#${uid}-sunglow)`} />
        <circle cx={sunX} cy={sunY} r={27 - dust * 6} fill={mix('#f0a35e', '#fff0c4', daylight)} />
      </g>

      {/* ------------------------------------------------- distant mesas */}
      <g aria-hidden="true">
        <path d="M -20 446 L 60 392 L 150 386 L 196 404 L 300 398 L 356 420 L 470 410 L 560 428 L 700 412 L 820 426 L 940 404 L 1040 416 L 1130 398 L 1220 420 L 1220 446 Z"
          fill={mix('#3a2a30', '#a9715a', daylight)} opacity="0.75" />
        <path d="M -20 446 L 30 416 L 128 408 L 176 424 L 268 416 L 330 434 L 520 424 L 640 438 L 800 426 L 920 438 L 1050 422 L 1140 434 L 1220 428 L 1220 446 Z"
          fill={mix('#2e2026', '#8a5540', daylight)} opacity="0.9" />
        {/* mesa strata lines */}
        <path d="M 62 400 L 148 394 M 946 412 L 1036 422 M 706 420 L 814 432" stroke={mix('#241a1e', '#7a4630', daylight)} strokeWidth="3" opacity="0.6" />
      </g>

      {/* --------------------------------------------- distant small domes */}
      <g aria-hidden="true">
        <path d="M 92 446 A 62 58 0 0 1 216 446 Z" fill={`url(#${uid}-glass)`} stroke="#cfe3ec" strokeWidth="2" opacity="0.9" />
        <path d="M 122 446 A 34 52 0 0 1 186 446 M 92 424 Q 154 438 216 424" fill="none" stroke="#cfe3ec" strokeWidth="1.4" opacity="0.55" />
        <ellipse cx="154" cy="446" rx="64" ry="6" fill="#5c463a" />
        <circle cx="132" cy="430" r="9" fill={dry ? '#5d6b50' : '#2a7a3f'} opacity="0.85" />
        <circle cx="166" cy="434" r="7" fill={dry ? '#6d7a5c' : '#37934c'} opacity="0.85" />
        <rect x="146" y="428" width="14" height="10" rx="2" fill="#39424e" />
        <rect x="149" y="431" width="8" height="5" fill="#ffd98a" opacity={windowGlow} />
        {/* tunnel to main dome */}
        <path d="M 214 446 L 262 458 L 262 472 L 214 460 Z" fill="#6b5546" />
        <path d="M 214 446 L 262 458" stroke="#cfe3ec" strokeWidth="2" opacity="0.6" />
        <path d="M 238 452 L 238 466" stroke="#4a3a30" strokeWidth="2" />
        {/* second, farther dome */}
        <path d="M 1012 440 A 44 40 0 0 1 1100 440 Z" fill={`url(#${uid}-glass)`} stroke="#cfe3ec" strokeWidth="1.6" opacity="0.75" />
        <ellipse cx="1056" cy="440" rx="46" ry="5" fill="#5c463a" />
        <circle cx="1046" cy="430" r="6" fill={dry ? '#5d6b50' : '#2a7a3f'} opacity="0.8" />
        <rect x="1062" y="428" width="10" height="8" rx="1.6" fill="#39424e" />
        <rect x="1064.5" y="430.5" width="5" height="4" fill="#ffd98a" opacity={windowGlow} />
      </g>

      {/* ----------------------------------------------------- the plain */}
      <path d="M 0 440 L 1200 440 L 1200 562 L 0 562 Z" fill={`url(#${uid}-plain)`} />
      <g aria-hidden="true">
        <path d="M 0 472 Q 320 458 640 468 T 1200 464 L 1200 562 L 0 562 Z" fill="#b5533c" opacity={0.22 + daylight * 0.2} />
        <path d="M 0 520 Q 380 502 760 514 T 1200 508 L 1200 562 L 0 562 Z" fill="#8a3b2a" opacity="0.35" />
        {/* craters */}
        <ellipse cx="120" cy="470" rx="52" ry="8" fill="#7a3524" opacity="0.55" />
        <ellipse cx="120" cy="468" rx="40" ry="5.5" fill="#5e281a" opacity="0.6" />
        <ellipse cx="1128" cy="486" rx="64" ry="9" fill="#7a3524" opacity="0.5" />
        <ellipse cx="1128" cy="484" rx="48" ry="6" fill="#5e281a" opacity="0.55" />
        <ellipse cx="330" cy="452" rx="34" ry="5" fill="#7a3524" opacity="0.45" />
        {/* rover tracks toward the airlock */}
        <path d="M 120 700 L 560 562 M 196 700 L 616 562" stroke="#6e3120" strokeWidth="5" strokeDasharray="10 8" opacity="0.5" fill="none" />
        {ROCKS.map((r, i) => (
          <path key={i} d={`M ${r.x - r.s} ${r.y} L ${r.x - r.s * 0.3} ${r.y - r.s * 0.8} L ${r.x + r.s * 0.7} ${r.y - r.s * 0.55} L ${r.x + r.s} ${r.y} Z`}
            fill={mix('#4a2c22', '#9c5a40', r.tone * daylight + 0.1)} opacity="0.9" />
        ))}
      </g>

      {/* ---------------------------------------------- underground strata */}
      <g aria-hidden="true">
        <rect x="0" y="562" width="1200" height="138" fill={mix('#241a16', '#4a2e22', daylight * 0.5)} />
        <path d="M 0 562 Q 200 552 420 562 T 840 560 T 1200 564 L 1200 592 Q 900 582 600 590 T 0 588 Z" fill="#6e3b28" />
        <path d="M 0 592 Q 260 584 520 592 T 1200 590 L 1200 626 Q 880 616 560 624 T 0 620 Z" fill="#59301f" />
        <path d="M 0 624 Q 300 616 620 624 T 1200 622 L 1200 700 L 0 700 Z" fill="#40241a" />
        <path d="M 0 592 Q 260 584 520 592 T 1200 590 M 0 624 Q 300 616 620 624 T 1200 622"
          fill="none" stroke="#2c1a12" strokeWidth="2.4" opacity="0.7" />
        {/* strata flecks */}
        {ROCKS.slice(0, 26).map((r, i) => (
          <ellipse key={i} cx={(r.x * 1.37) % 1200} cy={578 + ((i * 37) % 108)} rx={5 + r.s} ry={2.4} fill="#7a4630" opacity="0.5" />
        ))}
        <rect x="0" y="558" width="1200" height="5" fill="#2c1a12" />
      </g>

      {/* --------------------------------------------------- ice reservoir */}
      <Comp {...compProps('ice')} highlight={<ellipse cx="545" cy="646" rx="212" ry="42" />}>
        <path d="M 352 640 Q 400 606 520 604 Q 680 602 736 632 Q 752 656 706 674 Q 560 692 430 680 Q 352 670 352 640 Z"
          fill={`url(#${uid}-ice)`} opacity="0.92" />
        <path d="M 380 636 Q 470 616 600 618 Q 690 620 716 638" fill="none" stroke="#e6fbff" strokeWidth="5" opacity="0.65" strokeLinecap="round" />
        <path d="M 420 658 L 470 642 L 520 660 L 580 644 L 640 660" fill="none" stroke="#e6fbff" strokeWidth="2.4" opacity="0.55" />
        <circle cx="452" cy="648" r="4" fill="#e6fbff" opacity="0.7" />
        <circle cx="612" cy="640" r="3" fill="#e6fbff" opacity="0.7" />
        <circle cx="556" cy="664" r="3.4" fill="#e6fbff" opacity="0.6" />
        {/* melt well + pump housing */}
        <rect x="528" y="584" width="34" height="26" rx="4" fill="#39424e" stroke="#232a33" strokeWidth="2" />
        <rect x="541" y="606" width="8" height="18" fill="#5a6673" />
        <circle cx="545" cy="597" r="4" fill={allPowerOff ? '#e5484d' : pumpsOn ? '#3ddc84' : '#f5a623'} />
      </Comp>

      {/* ------------------------------------------------------ solar array */}
      <Comp {...compProps('solar')} highlight={<rect x="26" y="452" width="248" height="112" rx="14" />}>
        <g>
          {[
            { x: 44, y: 486, w: 104, h: 40 }, { x: 158, y: 486, w: 104, h: 40 },
            { x: 34, y: 526, w: 118, h: 44 }, { x: 162, y: 526, w: 118, h: 44 },
          ].map((p, i) => {
            const skew = 16;
            const pts = `${p.x + skew},${p.y} ${p.x + p.w + skew},${p.y} ${p.x + p.w},${p.y + p.h} ${p.x},${p.y + p.h}`;
            return (
              <g key={i}>
                <path d={`M ${p.x + 14} ${p.y + p.h} L ${p.x + 8} ${p.y + p.h + 14} M ${p.x + p.w - 10} ${p.y + p.h} L ${p.x + p.w - 4} ${p.y + p.h + 14}`}
                  stroke="#39424e" strokeWidth="4" />
                <polygon points={pts} fill={`url(#${uid}-panel)`} stroke="#8fa5b5" strokeWidth="2" />
                {[0.25, 0.5, 0.75].map((f) => (
                  <line key={`v${f}`} x1={p.x + skew + p.w * f} y1={p.y} x2={p.x + p.w * f} y2={p.y + p.h} stroke="#5f7d94" strokeWidth="1.2" />
                ))}
                {[0.33, 0.66].map((f) => (
                  <line key={`h${f}`} x1={p.x + skew * (1 - f)} y1={p.y + p.h * f} x2={p.x + p.w + skew * (1 - f)} y2={p.y + p.h * f} stroke="#5f7d94" strokeWidth="1.2" />
                ))}
                <polygon points={`${p.x + skew},${p.y} ${p.x + p.w * 0.45 + skew},${p.y} ${p.x + p.w * 0.3},${p.y + p.h} ${p.x},${p.y + p.h}`}
                  fill="#cfe8f2" opacity={0.1 + daylight * 0.14} />
                {/* settled dust film */}
                <polygon points={pts} fill="#c97a52" opacity={dust * 0.45} />
              </g>
            );
          })}
          <rect x="262" y="522" width="26" height="36" rx="3" fill="#39424e" stroke="#232a33" strokeWidth="2" />
          <circle cx="275" cy="533" r="3.4" fill={allPowerOff ? '#e5484d' : '#3ddc84'} />
          <path d="M 288 548 Q 330 556 380 552" fill="none" stroke="#232a33" strokeWidth="3" />
        </g>
      </Comp>

      {/* ------------------------------------------- external oxygen unit */}
      <Comp {...compProps('oxygen-unit')} highlight={<rect x="928" y="398" width="212" height="162" rx="16" />}>
        {/* feed pipe into the dome */}
        <path d="M 952 512 Q 916 518 892 506" fill="none" stroke="#8fa5b5" strokeWidth="9" strokeLinecap="round" />
        <path d="M 952 512 Q 916 518 892 506" fill="none" stroke="#35c4dc" strokeWidth="3" strokeLinecap="round" opacity={generatorOn && !allPowerOff ? 0.9 : 0.25} />
        {/* CO vent stack */}
        <rect x="1102" y="420" width="20" height="96" fill="#5a6673" stroke="#39424e" strokeWidth="2" />
        <rect x="1096" y="410" width="32" height="14" rx="3" fill="#39424e" />
        <text x="1112" y="472" textAnchor="middle" className="mb-scene-stack-text">CO</text>
        {generatorOn && !allPowerOff && (
          <g className="mb-scene-wisps" aria-hidden="true">
            <path d="M 1112 406 Q 1102 386 1114 368 Q 1124 352 1116 336" fill="none" stroke="#cfd8de" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
            <path d="M 1118 406 Q 1128 390 1120 374" fill="none" stroke="#cfd8de" strokeWidth="3.6" strokeLinecap="round" opacity="0.4" />
          </g>
        )}
        {/* main cabinet */}
        <rect x="948" y="452" width="150" height="98" rx="10" fill="#39424e" stroke="#232a33" strokeWidth="2.6" />
        <rect x="948" y="452" width="150" height="20" rx="10" fill="#46525f" />
        <rect x="962" y="484" width="52" height="52" rx="6" fill="#232a33" />
        <g transform="translate(988 510)">
          <g className={generatorOn && !allPowerOff && animate ? 'mb-scene-fan' : undefined}>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <path key={a} d="M 0 0 Q 8 -14 2 -24 Q -6 -14 0 0 Z" fill="#8fa5b5"
                transform={`rotate(${a})`} opacity="0.9" />
            ))}
          </g>
          <circle cx="0" cy="0" r="5" fill="#c7d3dc" />
        </g>
        <circle cx="988" cy="510" r="25" fill="none" stroke="#5a6673" strokeWidth="2" />
        {/* gauges + status light */}
        <circle cx="1044" cy="498" r="13" fill="#e8ecf0" stroke="#232a33" strokeWidth="2" />
        <path d={`M 1044 498 L ${1044 + (generatorOn && !allPowerOff ? 8 : -7)} ${498 - (generatorOn && !allPowerOff ? 7 : 5)}`} stroke="#e5484d" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="1076" cy="498" r="13" fill="#e8ecf0" stroke="#232a33" strokeWidth="2" />
        <path d="M 1076 498 L 1083 491" stroke="#232a33" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="1028" y="520" width="58" height="16" rx="3" fill="#232a33" />
        <rect x="1032" y="524" width={generatorOn && !allPowerOff ? 44 : 12} height="8" rx="2" fill={statusColor} />
        <circle cx="1082" cy="462" r="7" fill={statusColor} stroke="#232a33" strokeWidth="2" />
        <circle cx="1082" cy="462" r="14" fill={statusColor} opacity={allPowerOff ? 0.12 : 0.28} />
        <path d="M 962 550 L 958 564 M 1084 550 L 1088 564" stroke="#232a33" strokeWidth="6" strokeLinecap="round" />
      </Comp>

      {/* ------------------------------------------------- dome interior soil */}
      <g clipPath={`url(#${uid}-domeclip)`} aria-hidden="true">
        <ellipse cx={cx} cy={baseY + 6} rx={rx - 6} ry="34" fill={mix('#2e2118', '#5c4030', daylight)} />
        <ellipse cx={cx - 90} cy={baseY - 2} rx="230" ry="24" fill={mix('#241a12', '#4a3423', daylight)} />
        {/* interior light wash */}
        <ellipse cx={cx} cy="430" rx="320" ry="210" fill="#ffe9b0" opacity={ledGlow * 0.16} />
        <rect x={cx - rx} y={baseY - ry} width={rx * 2} height={ry} fill="#10182e" opacity={night * 0.22 + (allPowerOff ? 0.18 : 0)} />
      </g>

      {/* ---------------------------------------------------------- forest */}
      <Comp {...compProps('forest')} highlight={<ellipse cx="500" cy="420" rx="216" ry="138" />}>
        <g clipPath={`url(#${uid}-domeclip)`}>
          <g opacity={0.4 + maturity * 0.6}>
            {BACK_TREES.map((t, i) => <Tree key={`b${i}`} t={t} scale={backScale} dry={dry} />)}
          </g>
          <g opacity={0.55 + maturity * 0.45}>
            {MID_TREES.map((t, i) => <Tree key={`m${i}`} t={t} scale={midScale} dry={dry} />)}
          </g>
          {FRONT_TREES.map((t, i) => <Tree key={`f${i}`} t={t} scale={frontScale} dry={dry} detailed />)}
          {/* seedling row — prominent when maturity is low */}
          <g opacity={1 - maturity * 0.72}>
            {SEEDLINGS.map((s, i) => (
              <g key={i} transform={`translate(${s.x} ${s.y}) scale(${s.s * (1.25 - maturity * 0.45)})`}>
                <path d="M 0 0 Q -1 -8 -7 -12 Q -1 -13 0 -7 Q 1 -14 8 -13 Q 3 -7 1 0 Z" fill={dry ? '#7d8a6a' : '#4caf5e'} />
                <path d="M 0 0 L 0 -7" stroke={dry ? '#5d6b50' : '#2a7a3f'} strokeWidth="1.6" />
              </g>
            ))}
          </g>
          {/* understory ferns */}
          {[340, 452, 560, 640].map((x, i) => (
            <path key={i} d={`M ${x} 546 Q ${x - 16} 528 ${x - 26} 532 M ${x} 546 Q ${x - 6} 524 ${x - 12} 520 M ${x} 546 Q ${x + 8} 524 ${x + 16} 522 M ${x} 546 Q ${x + 18} 530 ${x + 28} 534`}
              fill="none" stroke={dry ? '#6d7a5c' : '#37934c'} strokeWidth="3" strokeLinecap="round" opacity={0.35 + maturity * 0.65} />
          ))}
        </g>
      </Comp>

      {/* ------------------------------------------------------ crop beds */}
      <Comp {...compProps('crops')} highlight={<rect x="676" y="492" width="168" height="62" rx="12" />}>
        <g>
          {[0, 1, 2].map((bed) => (
            <g key={bed}>
              <polygon
                points={`${684 + bed * 6},${500 + bed * 15} ${822 + bed * 4},${496 + bed * 15} ${836 + bed * 4},${512 + bed * 15} ${676 + bed * 6},${518 + bed * 15}`}
                fill={bed % 2 ? '#4a3423' : '#5c4030'} stroke="#33241a" strokeWidth="1.6"
              />
              {[0.22, 0.48, 0.74].map((f) => (
                <line key={f}
                  x1={684 + bed * 6 + (822 - 684) * f} y1={500 + bed * 15 - 4 * f}
                  x2={676 + bed * 6 + (836 - 676) * f} y2={518 + bed * 15 - 6 * f}
                  stroke="#33241a" strokeWidth="2" opacity="0.65" />
              ))}
            </g>
          ))}
          {CROP_SPROUTS.map((s, i) => (
            <path key={i} transform={`translate(${s.x} ${s.y}) scale(${s.s * (0.55 + maturity * 0.65)})`}
              d="M 0 0 Q -4 -7 -8 -8 Q -3 -3 -1 0 Q 0 -8 4 -11 Q 4 -4 2 0 Q 6 -6 10 -6 Q 5 -2 2 0 Z"
              fill={dry ? '#8f9c7c' : i % 3 ? '#4caf5e' : '#66c46f'} />
          ))}
        </g>
      </Comp>

      {/* ------------------------------------------------------ algae tank */}
      <Comp {...compProps('algae')} highlight={<rect x="834" y="416" width="84" height="134" rx="16" />}>
        <g>
          <ellipse cx="876" cy="548" rx="42" ry="7" fill="#000" opacity="0.25" />
          <path d="M 842 438 L 842 532 Q 842 546 858 546 L 894 546 Q 910 546 910 532 L 910 438 Z"
            fill={`url(#${uid}-algae)`} opacity="0.92" />
          <ellipse cx="876" cy="438" rx="34" ry="9" fill="#9fe3ae" />
          <ellipse cx="876" cy="438" rx="34" ry="9" fill="none" stroke="#8fa5b5" strokeWidth="3" />
          <path d="M 842 438 L 842 532 Q 842 546 858 546 L 894 546 Q 910 546 910 532 L 910 438"
            fill="none" stroke="#8fa5b5" strokeWidth="3.4" />
          <path d="M 854 448 L 854 534" stroke="#eaffef" strokeWidth="6" opacity="0.28" strokeLinecap="round" />
          {[466, 494, 522].map((y) => (
            <path key={y} d={`M 842 ${y} Q 876 ${y + 7} 910 ${y}`} fill="none" stroke="#14532a" strokeWidth="2.4" opacity="0.45" />
          ))}
          {BUBBLES.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#eaffef" opacity="0.75"
              className={animate && pumpsOn && !allPowerOff ? 'mb-scene-bubble' : undefined}
              style={{ animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s` }} />
          ))}
          <rect x="858" y="418" width="36" height="14" rx="4" fill="#39424e" stroke="#232a33" strokeWidth="2" />
          <circle cx="876" cy="425" r="3.6" fill={allPowerOff ? '#e5484d' : pumpsOn ? '#3ddc84' : '#f5a623'} />
          <path d="M 894 418 Q 902 396 886 384" fill="none" stroke="#8fa5b5" strokeWidth="5" strokeLinecap="round" />
        </g>
      </Comp>

      {/* ------------------------------------------- LED bars + crew + habitat */}
      <g aria-hidden="true">
        {[352, 590, 812].map((x, i) => {
          const y = i === 1 ? 262 : 308;
          return (
            <g key={x}>
              <path d={`M ${x} ${y - 8} L ${cx + (x - cx) * 0.25} ${baseY - ry + 16}`} stroke="#5a6673" strokeWidth="2" opacity="0.7" />
              <ellipse cx={x} cy={y + 34} rx="86" ry="46" fill={`url(#${uid}-ledglow)`} opacity={ledGlow} />
              <rect x={x - 62} y={y - 7} width="124" height="13" rx="6" fill="#39424e" stroke="#232a33" strokeWidth="2" />
              {[-44, -22, 0, 22, 44].map((dx) => (
                <circle key={dx} cx={x + dx} cy={y} r="4.4"
                  fill={ledGlow > 0 ? '#ffe9b0' : '#5a6673'} opacity={ledGlow > 0 ? 0.55 + ledGlow * 0.45 : 1} />
              ))}
              {ledGlow > 0 && (
                <polygon points={`${x - 56},${y + 8} ${x + 56},${y + 8} ${x + 92},${y + 128} ${x - 92},${y + 128}`}
                  fill="#ffe9b0" opacity={ledGlow * 0.1} />
              )}
            </g>
          );
        })}
        {/* small habitat module inside, right of the forest */}
        <g>
          <rect x="618" y="500" width="58" height="40" rx="7" fill="#d5dbe2" stroke="#8fa5b5" strokeWidth="2" />
          <path d="M 618 512 L 676 512" stroke="#8fa5b5" strokeWidth="2" />
          <rect x="628" y="518" width="14" height="11" rx="2" fill="#ffd98a" opacity={windowGlow} stroke="#8fa5b5" />
          <rect x="650" y="518" width="14" height="11" rx="2" fill="#ffd98a" opacity={windowGlow} stroke="#8fa5b5" />
          <rect x="640" y="492" width="14" height="9" rx="2" fill="#39424e" />
        </g>
        {crew >= 1 && <CrewFigure x={700} y={548} s={1} />}
        {crew >= 2 && <CrewFigure x={472} y={550} s={0.94} flip />}
        {crew >= 3 && <CrewFigure x={806} y={550} s={0.9} />}
        {crew >= 4 && <CrewFigure x={356} y={548} s={0.88} flip />}
      </g>

      {/* ------------------------------------------------------------ pipes */}
      <Comp {...compProps('pipes')} highlight={<rect x="452" y="548" width="372" height="92" rx="16" />}>
        {/* irrigation line, algae tank -> crop beds */}
        <path d="M 856 536 Q 820 552 770 548 Q 720 544 690 540" fill="none" stroke="#5a6673" strokeWidth="6" strokeLinecap="round" />
        <path d="M 856 536 Q 820 552 770 548 Q 720 544 690 540" fill="none" stroke="#35c4dc" strokeWidth="2.4" strokeLinecap="round"
          opacity={pumpsOn && !allPowerOff ? 0.95 : 0.3} />
        {[716, 756, 796, 832].map((x) => (
          <path key={x} d={`M ${x} 546 L ${x - 3} 534`} stroke="#35c4dc" strokeWidth="2.2" opacity={pumpsOn && !allPowerOff ? 0.8 : 0.25} />
        ))}
        {/* condensate loop: dome base -> underground -> ice reservoir */}
        <path d="M 470 556 L 470 612 Q 470 626 486 626 L 760 626 Q 800 626 806 612 L 806 560"
          fill="none" stroke="#5a6673" strokeWidth="8" strokeLinecap="round" />
        <path d="M 470 556 L 470 612 Q 470 626 486 626 L 760 626 Q 800 626 806 612 L 806 560"
          fill="none" stroke="#35c4dc" strokeWidth="3" strokeLinecap="round"
          strokeDasharray="7 9" opacity={pumpsOn && !allPowerOff ? 0.95 : 0.3}
          className={animate && pumpsOn && !allPowerOff ? 'mb-scene-flow' : undefined} />
        <path d="M 545 626 L 545 606" stroke="#35c4dc" strokeWidth="3.4" opacity="0.8" />
        {[470, 806].map((x) => <circle key={x} cx={x} cy="612" r="7" fill="#39424e" stroke="#8fa5b5" strokeWidth="2.4" />)}
        {/* water droplets travelling the pipes */}
        {animate && pumpsOn && !allPowerOff && (
          <g aria-hidden="true">
            {[0, 1.4, 2.8].map((begin) => (
              <circle key={`c${begin}`} r="4" fill="#7fe3f5">
                <animateMotion dur="4.2s" begin={`${begin}s`} repeatCount="indefinite">
                  <mpath href={`#${uid}-condensate`} />
                </animateMotion>
              </circle>
            ))}
            {[0, 0.9].map((begin) => (
              <circle key={`i${begin}`} r="3.4" fill="#7fe3f5">
                <animateMotion dur="2.6s" begin={`${begin}s`} repeatCount="indefinite">
                  <mpath href={`#${uid}-irrigation`} />
                </animateMotion>
              </circle>
            ))}
          </g>
        )}
      </Comp>

      {/* ---------------------------------------------- gas-flow particles */}
      <g aria-hidden="true">
        {O2_PARTICLES.map((p, i) => (
          <circle key={`o${i}`} cx={p.x} cy={p.y} r={p.r} fill="#3ddc84" opacity="0.75"
            className={animate && !openDome ? 'mb-scene-o2' : undefined}
            style={{ animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />
        ))}
        {CO2_PARTICLES.map((p, i) => (
          <circle key={`c${i}`} cx={p.x} cy={p.y} r={p.r} fill="#9db8c9" opacity="0.65"
            className={animate && !openDome ? 'mb-scene-co2' : undefined}
            style={{ animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />
        ))}
      </g>

      {/* ------------------------------------------------- dome glass + ribs */}
      <Comp {...compProps('dome')} highlight={<path d={`${domePath} L ${cx - rx} ${baseY}`} fill="none" />}>
        <path d={`${domePath} L ${cx + rx} ${baseY} L ${cx - rx} ${baseY} Z`} fill={`url(#${uid}-glass)`} className="mb-scene-glass" />
        {/* back ribs (faint) */}
        {[-0.82, -0.55, -0.28, 0, 0.28, 0.55, 0.82].map((f) => (
          <path key={`b${f}`} d={meridian(-f)} fill="none" stroke="#d9edf5" strokeWidth="2" opacity="0.28" />
        ))}
        {/* horizontal rings */}
        {[0.24, 0.46, 0.66, 0.83, 0.94].map((t) => (
          <path key={t} d={ring(t).d} fill="none" stroke="#e6f3f9" strokeWidth={t > 0.8 ? 2.4 : 3.2} opacity={0.4 + t * 0.35} />
        ))}
        {/* front meridian ribs (stronger, shaded) */}
        {[-0.97, -0.72, -0.45, -0.18, 0.1, 0.38, 0.66, 0.9].map((f) => (
          <g key={`f${f}`}>
            <path d={meridian(f)} fill="none" stroke="#5a7d8f" strokeWidth="5.4" opacity="0.5" />
            <path d={meridian(f)} fill="none" stroke="#eef7fb" strokeWidth="2.6" opacity="0.92" />
          </g>
        ))}
        {/* apex hub */}
        <ellipse cx={cx} cy={baseY - ry + 6} rx="30" ry="10" fill="#39424e" stroke="#c7d3dc" strokeWidth="2.4" />
        <circle cx={cx} cy={baseY - ry + 2} r="5" fill={allPowerOff ? '#5a6673' : '#f5a623'} opacity={allPowerOff ? 1 : 0.65 + night * 0.35} />
        {/* specular highlight arc */}
        <path d={`M ${cx - rx * 0.72} ${baseY - ry * 0.42} A ${rx * 0.9} ${ry * 0.92} 0 0 1 ${cx - rx * 0.18} ${baseY - ry * 0.94}`}
          fill="none" stroke="#ffffff" strokeWidth="13" strokeLinecap="round" opacity={0.1 + daylight * 0.22} />
        <path d={`M ${cx - rx * 0.62} ${baseY - ry * 0.36} A ${rx * 0.82} ${ry * 0.84} 0 0 1 ${cx - rx * 0.22} ${baseY - ry * 0.86}`}
          fill="none" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity={0.14 + daylight * 0.3} />

        {openDome && (
          <g aria-hidden="true">
            {/* cracked / open panel, upper right */}
            <path d="M 742 268 L 806 316 L 772 372 L 706 330 Z" fill="#dff4fb" opacity="0.5" stroke="#ffffff" strokeWidth="2.6"
              transform="rotate(16 756 320)" />
            <path d="M 706 330 L 742 268 L 760 322 L 806 316 M 742 268 L 724 318 M 760 322 L 772 372 M 724 318 L 706 330"
              fill="none" stroke="#ffffff" strokeWidth="2.2" opacity="0.9" />
            <path d="M 660 300 L 706 330 L 668 356 M 806 316 L 852 300 M 772 372 L 816 392"
              fill="none" stroke="#e6f3f9" strokeWidth="1.8" opacity="0.75" />
            {/* escaping gas wisps */}
            <g className={animate ? 'mb-scene-wisps' : undefined}>
              <path d="M 756 312 Q 800 268 786 222 Q 776 188 806 158" fill="none" stroke="#eaf6fb" strokeWidth="8" strokeLinecap="round" opacity="0.6" />
              <path d="M 776 330 Q 836 300 838 252 Q 840 214 876 190" fill="none" stroke="#eaf6fb" strokeWidth="5.4" strokeLinecap="round" opacity="0.45" />
              <path d="M 736 300 Q 756 252 736 214" fill="none" stroke="#eaf6fb" strokeWidth="4.4" strokeLinecap="round" opacity="0.4" />
            </g>
          </g>
        )}

        {/* base ring foundation */}
        <path d={`M ${cx - rx - 14} ${baseY + 2} L ${cx + rx + 14} ${baseY + 2} L ${cx + rx + 26} ${baseY + 20} L ${cx - rx - 26} ${baseY + 20} Z`}
          fill="#39424e" stroke="#232a33" strokeWidth="2.4" />
        <path d={`M ${cx - rx - 14} ${baseY + 2} L ${cx + rx + 14} ${baseY + 2}`} stroke="#c7d3dc" strokeWidth="3" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = cx - rx + 26 + i * ((rx * 2 - 52) / 12);
          return <rect key={i} x={x - 7} y={baseY + 6} width="14" height="9" rx="2" fill="#232a33" opacity="0.75" />;
        })}
        {/* foundation marker lights */}
        {[-0.8, -0.4, 0, 0.4, 0.8].map((f) => (
          <circle key={f} cx={cx + f * rx} cy={baseY + 11} r="3.2"
            fill={allPowerOff ? '#5a6673' : '#ffd98a'} opacity={allPowerOff ? 1 : 0.35 + night * 0.65} />
        ))}
      </Comp>

      {/* --------------------------------------------------------- airlock */}
      <Comp {...compProps('airlock')} highlight={<rect x="596" y="468" width="142" height="148" rx="18" />}>
        {/* connecting tunnel into the dome */}
        <path d="M 618 512 L 576 500 L 576 540 L 618 548 Z" fill="#8fa5b5" stroke="#5a6673" strokeWidth="2" />
        <path d="M 618 512 L 576 500 M 618 548 L 576 540" stroke="#c7d3dc" strokeWidth="2" />
        {/* main chamber */}
        <path d="M 612 612 L 612 510 Q 612 478 648 474 L 692 474 Q 724 478 724 510 L 724 612 Z"
          fill="#d5dbe2" stroke="#8fa5b5" strokeWidth="3" />
        <path d="M 612 510 Q 612 478 648 474 L 692 474 Q 724 478 724 510 L 724 524 L 612 524 Z" fill="#b5533c" />
        <path d="M 612 556 L 724 556" stroke="#8fa5b5" strokeWidth="2.4" />
        {/* round door */}
        <circle cx="668" cy="562" r="34" fill="#39424e" stroke="#232a33" strokeWidth="3.4" />
        <circle cx="668" cy="562" r="27" fill="#46525f" stroke="#8fa5b5" strokeWidth="2" />
        <circle cx="668" cy="548" r="9" fill="#cfe8f2" stroke="#232a33" strokeWidth="2.4" />
        <circle cx="668" cy="548" r="9" fill="#ffd98a" opacity={windowGlow * 0.75} />
        <circle cx="668" cy="574" r="8.5" fill="none" stroke="#f5a623" strokeWidth="3.4" />
        {[0, 90, 180, 270].map((a) => (
          <line key={a} x1="668" y1="574" x2={668 + 8.5 * Math.cos((a * Math.PI) / 180)} y2={574 + 8.5 * Math.sin((a * Math.PI) / 180)}
            stroke="#f5a623" strokeWidth="2.6" />
        ))}
        {/* side window + lights */}
        <rect x="622" y="532" width="16" height="13" rx="3" fill="#ffd98a" opacity={windowGlow} stroke="#8fa5b5" strokeWidth="2" />
        <rect x="698" y="532" width="16" height="13" rx="3" fill="#ffd98a" opacity={windowGlow} stroke="#8fa5b5" strokeWidth="2" />
        {[-1, 1].map((s) => (
          <g key={s}>
            <circle cx={668 + s * 44} cy="500" r="4.6" fill={allPowerOff ? '#5a6673' : '#ffd98a'} />
            <circle cx={668 + s * 44} cy="500" r="11" fill="#ffd98a" opacity={windowGlow * 0.4} />
          </g>
        ))}
        <circle cx="668" cy="488" r="4" fill={allPowerOff ? '#e5484d' : '#3ddc84'} />
        {/* steps + handrails */}
        <polygon points="632,612 704,612 716,626 620,626" fill="#8fa5b5" stroke="#5a6673" strokeWidth="2" />
        <polygon points="620,626 716,626 730,642 606,642" fill="#74879a" stroke="#5a6673" strokeWidth="2" />
        <path d="M 626 612 L 612 642 M 710 612 L 724 642" stroke="#39424e" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M 626 600 L 618 624 M 710 600 L 718 624" stroke="#39424e" strokeWidth="2.6" strokeLinecap="round" />
      </Comp>

      {/* ------------------------------------------- dust haze + dimming */}
      {dust > 0.01 && (
        <g aria-hidden="true" pointerEvents="none">
          <rect x="0" y="0" width="1200" height="700" fill={`url(#${uid}-haze)`} opacity={dust * 0.5} />
          <ellipse cx="300" cy="470" rx="420" ry="60" fill="#d99a63" opacity={dust * 0.32} />
          <ellipse cx="900" cy="520" rx="460" ry="70" fill="#c97a52" opacity={dust * 0.3} />
          <path d="M -20 400 Q 300 372 620 396 T 1220 388" fill="none" stroke="#e0a878" strokeWidth="16" opacity={dust * 0.28} strokeLinecap="round" />
          <path d="M -20 500 Q 340 472 700 496 T 1220 488" fill="none" stroke="#d99a63" strokeWidth="20" opacity={dust * 0.24} strokeLinecap="round" />
        </g>
      )}
      <rect x="0" y="0" width="1200" height="700" fill="#0b1020" opacity={night * 0.16 + dust * 0.08} pointerEvents="none" aria-hidden="true" />

      {/* ------------------------------------------- accessible flow overlay */}
      {showLabels && (
        <g className="mb-scene-labels" aria-hidden="true">
          {labelDefs.map((l) => {
            const w = Math.max(58, l.text.length * 7.4 + 22);
            return (
              <g key={l.id}>
                <path d={`M ${l.lx} ${l.ly} L ${l.ax} ${l.ay}`} className="mb-scene-leader" />
                <circle cx={l.ax} cy={l.ay} r="4.6" className="mb-scene-leader-dot" />
                <rect x={l.lx - w / 2} y={l.ly - 15} width={w} height="30" rx="15" className="mb-scene-label-pill" />
                <text x={l.lx} y={l.ly + 5} textAnchor="middle" className="mb-scene-label-text">{l.text}</text>
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

export default DomeScene;
