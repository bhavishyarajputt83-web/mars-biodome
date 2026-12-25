import { useId, useMemo } from 'react';

/**
 * Accessible SVG line chart. No external libraries.
 * Styles live in chart.css (imported by the parent App, not here).
 */

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  points: { x: number; y: number }[];
}

export interface ChartProps {
  title: string;
  xLabel: string;
  yLabel: string;
  series: ChartSeries[];
  shutdownX?: number;
  shutdownLabel?: string;
  height?: number;
  tableCaption: string;
  formatY?: (v: number) => string;
}

/* ------------------------------------------------------------------ utils */

function niceStep(range: number, targetTicks: number): number {
  if (!Number.isFinite(range) || range <= 0) return 1;
  const raw = range / Math.max(1, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return step * mag;
}

/** "Nice number" ticks covering [min, max], with the snapped domain. */
function niceTicks(min: number, max: number, target = 5): { ticks: number[]; lo: number; hi: number } {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { ticks: [0, 1], lo: 0, hi: 1 };
  if (min === max) { min -= 0.5; max += 0.5; }
  const step = niceStep(max - min, target);
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  // Guard against float drift accumulating a runaway loop.
  for (let v = lo, i = 0; v <= hi + step * 1e-6 && i < 40; v += step, i++) {
    ticks.push(Number(v.toFixed(10)));
  }
  return { ticks, lo, hi: hi === lo ? lo + step : hi };
}

function fmtTick(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 10000) return `${Number((v / 1000).toFixed(1))}k`;
  if (a >= 100) return String(Math.round(v));
  if (a >= 1) return String(Number(v.toFixed(1)));
  return String(Number(v.toFixed(3)));
}

function nearestY(points: { x: number; y: number }[], x: number): number | null {
  let best: { x: number; y: number } | null = null;
  for (const p of points) {
    if (!best || Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
  }
  return best ? best.y : null;
}

/* ------------------------------------------------------------------- main */

export function Chart(props: ChartProps) {
  const { title, xLabel, yLabel, series, shutdownX, shutdownLabel, tableCaption } = props;
  const height = props.height ?? 320;
  const formatY = props.formatY ?? ((v: number) => fmtTick(v));
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const titleId = `mbchart-${rawId}-title`;

  const clean = useMemo(
    () => series.map((s) => ({
      ...s,
      points: s.points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
    })),
    [series],
  );
  const hasData = clean.some((s) => s.points.length > 0);

  const W = 720;
  const H = height;
  const m = { top: 34, right: 18, bottom: 46, left: 66 };
  const plotW = W - m.left - m.right;
  const plotH = H - m.top - m.bottom;

  const { xTicks, yTicks, xLo, xHi, yLo, yHi } = useMemo(() => {
    let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    for (const s of clean) {
      for (const p of s.points) {
        if (p.x < xMin) xMin = p.x;
        if (p.x > xMax) xMax = p.x;
        if (p.y < yMin) yMin = p.y;
        if (p.y > yMax) yMax = p.y;
      }
    }
    if (!Number.isFinite(xMin)) { xMin = 0; xMax = 1; yMin = 0; yMax = 1; }
    const xt = niceTicks(xMin, xMax, 6);
    const yt = niceTicks(yMin, yMax, 5);
    return { xTicks: xt.ticks, yTicks: yt.ticks, xLo: xt.lo, xHi: xt.hi, yLo: yt.lo, yHi: yt.hi };
  }, [clean]);

  const sx = (x: number) => m.left + ((x - xLo) / (xHi - xLo || 1)) * plotW;
  const sy = (y: number) => m.top + plotH - ((y - yLo) / (yHi - yLo || 1)) * plotH;

  /** Sampled x positions for tooltips + the data table: ~1 per sol. */
  const sampledX = useMemo(() => {
    const ref = clean.find((s) => s.points.length > 0);
    if (!ref) return [];
    const xs = ref.points.map((p) => p.x);
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    const span = hi - lo;
    if (span <= 0) return [lo];
    // One row per sol for runs up to ~45 sols, coarser beyond that.
    const step = span <= 45 ? 1 : Math.ceil(span / 45);
    const out: number[] = [];
    for (let x = Math.ceil(lo); x <= hi + 1e-9; x += step) out.push(x);
    if (out.length === 0 || (out[0] ?? Infinity) > lo + 1e-9) out.unshift(Number(lo.toFixed(2)));
    if ((out[out.length - 1] ?? -Infinity) < hi - 1e-9) out.push(Number(hi.toFixed(2)));
    return out;
  }, [clean]);

  const summary = hasData
    ? clean
        .filter((s) => s.points.length > 0)
        .map((s) => {
          const first = s.points[0];
          const last = s.points[s.points.length - 1];
          return `${s.label}: ${formatY(first?.y ?? 0)} → ${formatY(last?.y ?? 0)}`;
        })
        .join('; ')
    : '';

  return (
    <figure className="mb-chart">
      <figcaption className="mb-chart-title" id={titleId}>{title}</figcaption>

      {clean.length > 0 && (
        <ul className="mb-chart-legend" aria-label={title}>
          {clean.map((s) => (
            <li key={s.id} className="mb-chart-legend-item">
              <span
                className={`mb-chart-swatch${s.dashed ? ' is-dashed' : ''}`}
                style={{ background: s.dashed ? 'transparent' : s.color, borderColor: s.color }}
                aria-hidden="true"
              />
              <span>{s.label}</span>
            </li>
          ))}
          {shutdownX !== undefined && shutdownLabel && (
            <li className="mb-chart-legend-item">
              <span className="mb-chart-swatch is-shutdown" aria-hidden="true" />
              <span>{shutdownLabel}</span>
            </li>
          )}
        </ul>
      )}

      <svg
        className="mb-chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-labelledby={titleId}
        aria-label={summary ? `${title}. ${summary}` : title}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* gridlines + y ticks */}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={m.left} x2={m.left + plotW} y1={sy(t)} y2={sy(t)} className="mb-chart-grid" />
            <text x={m.left - 9} y={sy(t) + 4} textAnchor="end" className="mb-chart-tick">
              {formatY(t)}
            </text>
          </g>
        ))}
        {/* x ticks */}
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={m.top + plotH} y2={m.top + plotH + 5} className="mb-chart-axis" />
            <text x={sx(t)} y={m.top + plotH + 20} textAnchor="middle" className="mb-chart-tick">
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {/* axes */}
        <line x1={m.left} x2={m.left} y1={m.top} y2={m.top + plotH} className="mb-chart-axis" />
        <line x1={m.left} x2={m.left + plotW} y1={m.top + plotH} y2={m.top + plotH} className="mb-chart-axis" />
        {/* axis labels */}
        <text x={m.left + plotW / 2} y={H - 6} textAnchor="middle" className="mb-chart-axis-label">
          {xLabel}
        </text>
        <text
          x={16}
          y={m.top + plotH / 2}
          textAnchor="middle"
          className="mb-chart-axis-label"
          transform={`rotate(-90 16 ${m.top + plotH / 2})`}
        >
          {yLabel}
        </text>

        {/* shutdown marker */}
        {shutdownX !== undefined && Number.isFinite(shutdownX) && shutdownX >= xLo && shutdownX <= xHi && (
          <g>
            <line
              x1={sx(shutdownX)} x2={sx(shutdownX)} y1={m.top - 6} y2={m.top + plotH}
              className="mb-chart-shutdown"
            />
            {shutdownLabel && (
              <text
                x={Math.min(sx(shutdownX) + 6, m.left + plotW - 4)}
                y={m.top + 6}
                textAnchor={sx(shutdownX) > m.left + plotW * 0.72 ? 'end' : 'start'}
                className="mb-chart-shutdown-label"
              >
                {shutdownLabel}
              </text>
            )}
          </g>
        )}

        {/* series lines */}
        {clean.map((s) => (
          <g key={s.id}>
            {s.points.length > 1 && (
              <polyline
                points={s.points.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')}
                fill="none"
                stroke={s.color}
                strokeWidth="2.6"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={s.dashed ? '7 5' : undefined}
              />
            )}
            {/* sampled points with native tooltips */}
            {sampledX.map((x) => {
              const y = nearestY(s.points, x);
              if (y === null) return null;
              return (
                <circle key={`${s.id}-${x}`} cx={sx(x)} cy={sy(y)} r="3.4" fill={s.color} className="mb-chart-point">
                  <title>{`${s.label} — ${xLabel}: ${fmtTick(x)}, ${yLabel}: ${formatY(y)}`}</title>
                </circle>
              );
            })}
          </g>
        ))}

        {!hasData && (
          <text x={m.left + plotW / 2} y={m.top + plotH / 2} textAnchor="middle" className="mb-chart-empty">
            —
          </text>
        )}
      </svg>

      {/* toggleable data table (screen-reader + keyboard friendly) */}
      <details className="mb-chart-details">
        <summary className="mb-chart-summary">{tableCaption}</summary>
        <div className="mb-chart-table-wrap">
          <table className="mb-chart-table">
            <caption className="mb-chart-visually-hidden">{tableCaption}</caption>
            <thead>
              <tr>
                <th scope="col">{xLabel}</th>
                {clean.map((s) => <th key={s.id} scope="col">{s.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {sampledX.map((x) => (
                <tr key={x}>
                  <th scope="row">{fmtTick(x)}</th>
                  {clean.map((s) => {
                    const y = nearestY(s.points, x);
                    return <td key={s.id}>{y === null ? '—' : formatY(y)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export default Chart;
