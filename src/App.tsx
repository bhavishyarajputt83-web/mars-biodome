import { useEffect, useMemo, useRef, useState } from 'react';
import DomeScene, { type SceneComponentId } from './components/DomeScene';
import Chart from './components/Chart';
import type { Lang } from './i18n/strings';
import { t } from './i18n/strings';
import { EVIDENCE, EARTH_MARS_ROWS } from './data/evidence';
import type { RunResult, ScenarioInputs, StepResult } from './model/types';
import { SOL_HOURS } from './model/types';
import {
  defaultInputs, presets, examplePositive, exampleDeficit,
  runSimulation, initialState, step,
} from './model/sim';
import { buildCsv } from './model/exportCsv';
import { encodeScenario, decodeScenario, BOUNDS } from './model/share';

type Section = 'experiment' | 'inside' | 'evidence' | 'results';
type Mode = 'comparison' | 'all-power-off' | 'open-dome';

const PRESET_KEYS = ['seedlings', 'established-forest', 'crops-algae', 'dust-storm', 'high-soil-respiration'] as const;

function fmt(v: number, d = 1): string {
  return v.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: 0 });
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('mb-lang') === 'en' ? 'en' : 'hi'));
  const [section, setSection] = useState<Section>('experiment');
  const [inputs, setInputs] = useState<ScenarioInputs>(() => {
    const hash = window.location.hash;
    const m = hash.match(/s=([A-Za-z0-9_-]+)/);
    if (m?.[1]) { const d = decodeScenario(m[1]); if (d) return d; }
    return defaultInputs();
  });
  const [windowSols, setWindowSols] = useState<7 | 30 | 90>(30);
  const [mode, setMode] = useState<Mode>('comparison');
  const [runA, setRunA] = useState<RunResult | null>(null);
  const [runB, setRunB] = useState<RunResult | null>(null);
  const [playhead, setPlayhead] = useState(0); // index into series
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4); // steps per tick
  const [showLabels, setShowLabels] = useState(true);
  const [animate, setAnimate] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [selected, setSelected] = useState<SceneComponentId | null>('forest');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [savedName, setSavedName] = useState('');
  const timer = useRef<number | null>(null);

  const T = (k: string, vars?: Record<string, string | number>) => t(lang, k as never, vars);

  useEffect(() => {
    localStorage.setItem('mb-lang', lang);
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '');
      if (['experiment', 'inside', 'evidence', 'results'].includes(h)) setSection(h as Section);
    };
    window.addEventListener('hashchange', onHash); onHash();
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const runComparison = (inp: ScenarioInputs, sols: number, m: Mode) => {
    const a = runSimulation(inp, { sols, generatorMode: 'auto' });
    const b = m === 'comparison'
      ? runSimulation(inp, { sols, generatorMode: 'off' })
      : m === 'all-power-off'
        ? runSimulation(inp, { sols, generatorMode: 'off', allPowerOff: true })
        : runSimulation(inp, { sols, generatorMode: 'off', openDomeAtSol: 1 });
    setRunA(a); setRunB(b); setPlayhead(0); setPlaying(true);
  };

  // initial grown-forest snapshot + auto comparison so first screen is live
  useEffect(() => { runComparison(inputs, windowSols, mode); /* eslint-disable-next-line */ }, []);

  useEffect(() => {
    if (!playing || !runB) return;
    timer.current = window.setInterval(() => {
      setPlayhead((p) => {
        const max = runB.series.length - 1;
        if (p >= max) { setPlaying(false); return max; }
        return Math.min(max, p + speed);
      });
    }, 120);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [playing, runB, speed]);

  const cur: StepResult | null = runB ? runB.series[Math.min(playhead, runB.series.length - 1)] ?? null : null;
  const curA: StepResult | null = runA ? runA.series[Math.min(playhead, runA.series.length - 1)] ?? null : null;

  const applyPreset = (key: string) => {
    const p = presets[key];
    if (!p) return;
    const next = { ...defaultInputs(), ...p };
    setInputs(next); setMode('comparison'); runComparison(next, windowSols, 'comparison');
  };

  const update = (patch: Partial<ScenarioInputs>) => setInputs((i) => ({ ...i, ...patch }));

  const saveScenario = () => {
    const name = savedName.trim() || `scenario-${Date.now()}`;
    const all = JSON.parse(localStorage.getItem('mb-scenarios') ?? '{}') as Record<string, ScenarioInputs>;
    all[name] = inputs;
    localStorage.setItem('mb-scenarios', JSON.stringify(all));
    setNotice(T('msg.saved')); setSavedName('');
  };
  const loadScenario = (name: string) => {
    const all = JSON.parse(localStorage.getItem('mb-scenarios') ?? '{}') as Record<string, ScenarioInputs>;
    const s = all[name]; if (s) { setInputs(s); runComparison(s, windowSols, mode); }
  };
  const savedNames = Object.keys(JSON.parse(localStorage.getItem('mb-scenarios') ?? '{}') as object);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#experiment&s=${encodeScenario(inputs)}`;
    try { await navigator.clipboard.writeText(url); setNotice(T('msg.copied')); }
    catch { window.prompt(T('controls.shareLink'), url); }
  };

  const exportCsv = () => {
    if (!runA || !runB) return;
    const blob = new Blob([buildCsv(runA, runB)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mars-biodome-runs.csv'; a.click();
    URL.revokeObjectURL(a.href);
  };

  const chartData = (pick: (s: StepResult) => number) => ({
    a: runA ? runA.series.filter((_, i) => i % 6 === 0).map((s) => ({ x: s.state.sol, y: pick(s) })) : [],
    b: runB ? runB.series.filter((_, i) => i % 6 === 0).map((s) => ({ x: s.state.sol, y: pick(s) })) : [],
  });
  const o2Chart = useMemo(() => chartData((s) => s.o2PartialKpa), [runA, runB]);
  const co2Chart = useMemo(() => chartData((s) => s.co2Ppm), [runA, runB]);
  const bioChart = useMemo(() => chartData((s) => s.biologicalBalanceKgPerSol), [runA, runB]);

  const sceneLabels = {
    forest: T('scene.forest'), crops: T('scene.crops'), algae: T('scene.algae'),
    ice: T('scene.ice'), airlock: T('scene.airlock'), solar: T('scene.solar'),
    'oxygen-unit': T('scene.oxygenUnit'), pipes: T('scene.pipes'), dome: T('scene.dome'),
  } as Record<SceneComponentId, string>;

  const componentValue = (id: SceneComponentId): string => {
    if (!cur) return '—';
    switch (id) {
      case 'forest': return `${fmt(cur.grossO2KgPerSol)} ${T('stats.kgPerSol')} O₂`;
      case 'crops': return `${fmt(inputs.plantedAreaM2, 0)} m²`;
      case 'algae': return `${fmt(inputs.algaeFraction * 100, 0)}%`;
      case 'ice': return `${fmt(cur.state.iceKg, 0)} kg`;
      case 'solar': return `${fmt(cur.solarKw)} kW`;
      case 'oxygen-unit': return cur.generatorOn ? `${fmt(cur.generatorO2KgPerSol)} ${T('stats.kgPerSol')}` : T('controls.generatorOff');
      case 'pipes': return cur.pumpsOn ? T('controls.generatorOn') : T('controls.generatorOff');
      case 'dome': return `${fmt(cur.pressureKpa)} ${T('stats.kPa')}`;
      case 'airlock': return `${inputs.crewCount} ${T('input.crew')}`;
    }
  };

  const slider = (key: keyof ScenarioInputs, labelKey: string, stepv: number, unit: string) => {
    const b = BOUNDS[key] as { min: number; max: number } | undefined;
    const val = inputs[key] as number;
    return (
      <label className="mb-field" key={key}>
        <span>{T(labelKey)} <strong>{fmt(val, stepv < 1 ? 2 : 0)} {unit}</strong></span>
        <input type="range" min={b?.min ?? 0} max={b?.max ?? 100} step={stepv} value={val}
          aria-label={T(labelKey)}
          onChange={(e) => update({ [key]: Number(e.target.value) } as Partial<ScenarioInputs>)} />
        <small>{T(`${labelKey}.help`)}</small>
      </label>
    );
  };

  const verdictKey = runB ? `verdict.${({ balanced: 'balanced', 'oxygen-falling': 'oxygenFalling', 'excess-oxygen': 'excess', 'other-support-failed': 'otherFailed', 'pressure-lost': 'pressureLost' } as Record<string, string>)[runB.verdict]}` : '';

  return (
    <div className="mb-app">
      <header className="mb-header">
        <div>
          <h1>{T('app.title')}</h1>
          <p className="mb-subtitle">{T('app.subtitle')}</p>
        </div>
        <button className="mb-lang" onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')} aria-label="Language / भाषा">
          {lang === 'hi' ? 'English' : 'हिन्दी'}
        </button>
      </header>
      <p className="mb-disclaimer" role="note">⚠ {T('app.disclaimer')}</p>

      <nav className="mb-nav" aria-label="Sections">
        {(['experiment', 'inside', 'evidence', 'results'] as Section[]).map((s) => (
          <a key={s} href={`#${s}`} className={section === s ? 'active' : ''}
            onClick={() => setSection(s)}>{T(`nav.${s}`)}</a>
        ))}
      </nav>

      {(section === 'experiment' || section === 'inside') && (
        <main>
          <div className="mb-hero">
            <section className="mb-scene-panel" aria-label={T('nav.experiment')}>
              <DomeScene
                daylight={cur?.daylight ?? 0.7} dust={inputs.dustOpacity}
                maturity={inputs.canopyMaturity}
                generatorOn={cur?.generatorOn ?? false} pumpsOn={cur?.pumpsOn ?? true}
                ledOn={inputs.ledPowerKw > 0 && (cur?.daylight ?? 1) < 0.4}
                crewCount={inputs.crewCount} showLabels={showLabels} animate={animate}
                openDome={mode === 'open-dome' && (cur?.state.sol ?? 0) >= 1}
                allPowerOff={mode === 'all-power-off'}
                labels={sceneLabels} selected={selected} onSelect={setSelected}
                title={T('app.title')} description={T('a11y.sceneDescription')}
              />
              <div className="mb-scene-toggles">
                <label><input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> {T('controls.showLabels')}</label>
                <label><input type="checkbox" checked={animate} onChange={(e) => setAnimate(e.target.checked)} /> {T('controls.animate')}</label>
              </div>
              {selected && (
                <div className="mb-component-info" aria-live="polite">
                  <strong>{sceneLabels[selected]}</strong> — {T(`role.${selected === 'oxygen-unit' ? 'oxygenUnit' : selected}`)}
                  <span className="mb-comp-value">{componentValue(selected)}</span>
                </div>
              )}
            </section>

            <aside className="mb-stats" aria-label={T('controls.heading')}>
              <div className="mb-verdict" data-verdict={runB?.verdict}>
                {runB ? T(verdictKey) : '—'}
              </div>
              <dl>
                <div><dt>{T('stats.sol')}</dt><dd>{cur ? fmt(cur.state.sol) : '—'}</dd></div>
                <div><dt>{T('stats.localTime')}</dt><dd>{cur ? `${String(Math.floor(cur.state.hourOfSol)).padStart(2, '0')}:${String(Math.floor((cur.state.hourOfSol % 1) * 60)).padStart(2, '0')}` : '—'}</dd></div>
                <div><dt>{T('stats.o2Produced')}</dt><dd>{cur ? `${fmt(cur.grossO2KgPerSol)} ${T('stats.kgPerSol')}` : '—'}</dd></div>
                <div><dt>{T('stats.o2Consumed')}</dt><dd>{cur ? `${fmt(cur.respirationO2KgPerSol + cur.crewO2KgPerSol)} ${T('stats.kgPerSol')}` : '—'}</dd></div>
                <div><dt>{T('stats.biologicalBalance')}</dt><dd>{cur ? `${fmt(cur.biologicalBalanceKgPerSol)} ${T('stats.kgPerSol')}` : '—'}</dd></div>
                <div><dt>{T('stats.co2')}</dt><dd>{cur ? `${fmt(cur.co2Ppm, 0)} ${T('stats.ppm')}` : '—'}</dd></div>
                <div><dt>{T('stats.pressure')}</dt><dd>{cur ? `${fmt(cur.pressureKpa)} ${T('stats.kPa')}` : '—'}</dd></div>
                <div><dt>{T('stats.o2Partial')}</dt><dd>{cur ? `${fmt(cur.o2PartialKpa, 2)} ${T('stats.kPa')}` : '—'}</dd></div>
                <div><dt>{T('stats.waterReserve')}</dt><dd>{cur ? `${fmt(cur.state.waterKg + cur.state.iceKg, 0)} kg` : '—'}</dd></div>
                <div><dt>{T('stats.battery')}</dt><dd>{cur ? `${fmt(cur.state.batteryKwh, 0)} / ${fmt(inputs.batteryKwhCapacity, 0)} kWh` : '—'}</dd></div>
                <div><dt>{T('scene.oxygenUnit')}</dt><dd>{cur?.generatorOn ? T('controls.generatorOn') : T('controls.generatorOff')}</dd></div>
              </dl>
              <p className="mb-runab">{T('results.runA')}: {curA ? `${fmt(curA.o2PartialKpa, 2)} kPa` : '—'} · {T('results.runB')}: {cur ? `${fmt(cur.o2PartialKpa, 2)} kPa` : '—'}</p>
            </aside>
          </div>

          <section className="mb-controls" aria-label={T('controls.heading')}>
            <button className="mb-main-action" onClick={() => { setMode('comparison'); runComparison(inputs, windowSols, 'comparison'); }}>
              {T('controls.runComparison')}
            </button>
            <div className="mb-btnrow">
              <button onClick={() => setPlaying(!playing)}>{playing ? T('controls.pause') : T('controls.resume')}</button>
              <button onClick={() => { setPlaying(false); setPlayhead((p) => Math.min((runB?.series.length ?? 1) - 1, p + 1)); }}>{T('controls.step')}</button>
              <button onClick={() => { setPlayhead(0); setPlaying(false); }}>{T('controls.reset')}</button>
              <button onClick={() => runComparison(inputs, windowSols, mode)}>{T('controls.rerun')}</button>
              <button onClick={() => { setMode('comparison'); const a = runSimulation(inputs, { sols: windowSols, generatorMode: 'restore' }); setRunB(a); setPlayhead(0); setPlaying(true); }}>{T('controls.restoreGenerator')}</button>
              <label>{T('controls.speed')}
                <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                  <option value={1}>1×</option><option value={4}>4×</option><option value={12}>12×</option><option value={48}>48×</option>
                </select>
              </label>
              <label>{T('controls.window')}
                <select value={windowSols} onChange={(e) => { const w = Number(e.target.value) as 7 | 30 | 90; setWindowSols(w); runComparison(inputs, w, mode); }}>
                  <option value={7}>7 {T('stats.sol')}</option>
                  <option value={30}>30 {T('stats.sol')}</option>
                  <option value={90}>90 {T('stats.sol')}</option>
                </select>
              </label>
            </div>
            <div className="mb-btnrow">
              <span>{T('controls.presets')}:</span>
              {PRESET_KEYS.map((k) => (
                <button key={k} onClick={() => applyPreset(k)}>{T(`preset.${({seedlings:'seedlings','established-forest':'established','crops-algae':'cropsAlgae','dust-storm':'dustStorm','high-soil-respiration':'highSoil'} as Record<string,string>)[k]}`)}</button>
              ))}
            </div>
            <div className="mb-btnrow mb-danger">
              <button onClick={() => { setMode('all-power-off'); runComparison(inputs, windowSols, 'all-power-off'); }}>{T('controls.allPowerOff')}</button>
              <button onClick={() => { setMode('open-dome'); runComparison(inputs, windowSols, 'open-dome'); }}>{T('controls.openDome')}</button>
            </div>
            <div className="mb-quick">
              {slider('plantedAreaM2', 'input.plantedArea', 10, 'm²')}
              {slider('canopyMaturity', 'input.maturity', 0.01, '')}
              {slider('crewCount', 'input.crew', 1, '')}
              {slider('dustOpacity', 'input.dust', 0.01, '')}
            </div>
            <button className="mb-advanced-toggle" aria-expanded={advancedOpen} onClick={() => setAdvancedOpen(!advancedOpen)}>
              {T('controls.advancedSettings')} {advancedOpen ? '▲' : '▼'}
            </button>
            {advancedOpen && (
              <div className="mb-advanced">
                {slider('lightTransmission', 'input.transmission', 0.01, '')}
                {slider('ledPowerKw', 'input.led', 0.5, 'kW')}
                {slider('waterRecovery', 'input.waterRecovery', 0.01, '')}
                {slider('temperatureC', 'input.temperature', 0.5, '°C')}
                {slider('co2DosingKgPerSol', 'input.co2Dosing', 0.1, 'kg/sol')}
                {slider('nutrientSupply', 'input.nutrients', 0.01, '')}
                {slider('leakRatePerSol', 'input.leak', 0.001, '/sol')}
                {slider('generatorCapacityKgPerSol', 'input.generatorCapacity', 0.5, 'kg/sol')}
                {slider('soilRespirationFactor', 'input.soilRespiration', 0.05, '×')}
                {slider('algaeFraction', 'input.algaeFraction', 0.01, '')}
                {slider('backupPowerKw', 'input.backupPower', 0.5, 'kW')}
                {slider('solarArrayKwPeak', 'input.solarPeak', 1, 'kW')}
                {slider('batteryKwhCapacity', 'input.batteryCapacity', 10, 'kWh')}
                {slider('iceReserveKg', 'input.iceReserve', 1000, 'kg')}
                {slider('storedO2Kg', 'input.storedO2', 10, 'kg')}
                {slider('domeVolumeM3', 'input.domeVolume', 100, 'm³')}
                {slider('initialPressureKpa', 'input.initialPressure', 1, 'kPa')}
                {slider('initialO2Fraction', 'input.initialO2', 0.01, '')}
                {slider('initialCO2Ppm', 'input.initialCO2', 50, 'ppm')}
                <label className="mb-field">
                  <span>{T('input.medium')}</span>
                  <select value={inputs.medium} onChange={(e) => update({ medium: e.target.value as ScenarioInputs['medium'] })}>
                    <option value="regolith-treated">{T('input.medium.regolithTreated')}</option>
                    <option value="regolith-raw">{T('input.medium.regolithRaw')}</option>
                    <option value="hydroponics">{T('input.medium.hydroponics')}</option>
                  </select>
                  <small>{T('input.medium.help')}</small>
                </label>
              </div>
            )}
            <div className="mb-btnrow">
              <input value={savedName} onChange={(e) => setSavedName(e.target.value)} placeholder={T('controls.saveScenario')} aria-label={T('controls.saveScenario')} />
              <button onClick={saveScenario}>{T('controls.saveScenario')}</button>
              {savedNames.length > 0 && (
                <select defaultValue="" onChange={(e) => e.target.value && loadScenario(e.target.value)} aria-label={T('controls.loadScenario')}>
                  <option value="">{T('controls.loadScenario')}</option>
                  {savedNames.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              )}
              <button onClick={share}>{T('controls.shareLink')}</button>
              <button onClick={exportCsv}>{T('controls.exportCsv')}</button>
              <button onClick={() => window.print()}>{T('controls.printReport')}</button>
            </div>
            {notice && <p className="mb-notice" role="status">{notice}</p>}
          </section>

          <section className="mb-charts">
            <Chart title={T('results.axisO2')} xLabel={T('stats.sol')} yLabel="kPa"
              shutdownX={0} shutdownLabel={T('results.shutdownMarker')}
              tableCaption={T('a11y.chartDescription')}
              series={[
                { id: 'a', label: T('results.runA'), color: '#35c4dc', points: o2Chart.a },
                { id: 'b', label: T('results.runB'), color: '#7ed957', dashed: true, points: o2Chart.b },
              ]} />
            <Chart title={T('stats.co2')} xLabel={T('stats.sol')} yLabel="ppm"
              tableCaption={T('a11y.chartDescription')}
              series={[
                { id: 'a', label: T('results.runA'), color: '#35c4dc', points: co2Chart.a },
                { id: 'b', label: T('results.runB'), color: '#f5a623', dashed: true, points: co2Chart.b },
              ]} />
            <Chart title={T('stats.biologicalBalance')} xLabel={T('stats.sol')} yLabel={T('stats.kgPerSol')}
              tableCaption={T('a11y.chartDescription')}
              series={[
                { id: 'a', label: T('results.runA'), color: '#35c4dc', points: bioChart.a },
                { id: 'b', label: T('results.runB'), color: '#7ed957', dashed: true, points: bioChart.b },
              ]} />
          </section>

          {section === 'inside' && <InsideDome T={T} inputs={inputs} cur={cur} />}
        </main>
      )}

      {section === 'evidence' && (
        <main className="mb-evidence">
          <h2>{T('evidence.heading')}</h2>
          <table className="mb-table">
            <caption>{T('evidence.earthVsMars')}</caption>
            <thead><tr><th></th><th>{T('evidence.tableEarth')}</th><th>{T('evidence.tableMars')}</th><th>{T('evidence.source')}</th></tr></thead>
            <tbody>
              {EARTH_MARS_ROWS.map((r, i) => (
                <tr key={i}>
                  <th>{lang === 'hi' ? r.labelHi : r.labelEn}</th>
                  <td>{lang === 'hi' ? r.earthHi : r.earthEn}</td>
                  <td>{lang === 'hi' ? r.marsHi : r.marsEn}</td>
                  <td><a href={r.sourceUrl} target="_blank" rel="noreferrer">{T(`tag.${({ 'measured-mars':'measuredMars','earth-experiment':'earthExperiment',assumption:'assumption',proposed:'proposed'} as Record<string,string>)[r.tag]}`)}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mb-evidence-grid">
            {EVIDENCE.map((e) => (
              <article key={e.id} className="mb-evidence-card">
                <span className={`mb-tag mb-tag-${e.tag}`}>{T(`tag.${({ 'measured-mars':'measuredMars','earth-experiment':'earthExperiment',assumption:'assumption',proposed:'proposed'} as Record<string,string>)[e.tag]}`)}</span>
                <h3>{lang === 'hi' ? e.titleHi : e.titleEn}</h3>
                <p>{lang === 'hi' ? e.bodyHi : e.bodyEn}</p>
                <a href={e.sourceUrl} target="_blank" rel="noreferrer">{e.sourceLabel}</a>
              </article>
            ))}
          </div>
        </main>
      )}

      {section === 'results' && runA && runB && (
        <main className="mb-results">
          <h2>{T('results.heading')}</h2>
          <p className="mb-verdict" data-verdict={runB.verdict}>{T(verdictKey)}</p>
          <dl className="mb-results-grid">
            <div><dt>{T('results.firstLimiting')}</dt><dd>{T(`limiting.${runB.firstLimiting}`)}</dd></div>
            <div><dt>{T('results.minO2Partial')}</dt><dd>{fmt(runB.minO2PartialKpa, 2)} kPa</dd></div>
            <div><dt>{T('results.finalGas')}</dt><dd>
              A: {fmt(runA.series[runA.series.length - 1]?.o2PartialKpa ?? 0, 2)} kPa O₂, {fmt(runA.series[runA.series.length - 1]?.co2Ppm ?? 0, 0)} ppm CO₂<br />
              B: {fmt(runB.series[runB.series.length - 1]?.o2PartialKpa ?? 0, 2)} kPa O₂, {fmt(runB.series[runB.series.length - 1]?.co2Ppm ?? 0, 0)} ppm CO₂
            </dd></div>
            <div><dt>{T('results.energyDifference')}</dt><dd>{fmt(runA.totalEnergyUsedKwh - runB.totalEnergyUsedKwh, 0)} kWh</dd></div>
            <div><dt>{T('results.worstDeficit')}</dt><dd>{fmt(runB.worstRollingSolDeficitKg, 2)} kg O₂</dd></div>
            <div><dt>{T('results.generatorRuntimeTotal')}</dt><dd>A: {fmt(runA.totalGeneratorRuntimeHours, 0)} h · B: {fmt(runB.totalGeneratorRuntimeHours, 0)} h</dd></div>
          </dl>
          <p className="mb-explanation">
            {T('results.explanation', {
              sols: windowSols,
              aO2: fmt(runA.series[runA.series.length - 1]?.o2PartialKpa ?? 0, 2),
              bO2: fmt(runB.series[runB.series.length - 1]?.o2PartialKpa ?? 0, 2),
              deficit: fmt(runB.worstRollingSolDeficitKg, 2),
              energy: fmt(runA.totalEnergyUsedKwh - runB.totalEnergyUsedKwh, 0),
            })}
          </p>
          <ModelPanel T={T} lang={lang} onExample={(kind) => {
            const inp = kind === 'positive' ? examplePositive() : exampleDeficit();
            setInputs(inp); setSection('experiment'); runComparison(inp, windowSols, 'comparison');
          }} />
          <div className="mb-btnrow">
            <button onClick={exportCsv}>{T('controls.exportCsv')}</button>
            <button onClick={() => window.print()}>{T('controls.printReport')}</button>
          </div>
          <section className="mb-print-report">
            <h3>{T('results.heading')}</h3>
            <p>{T('app.disclaimer')}</p>
            <pre>{JSON.stringify(inputs, null, 2)}</pre>
            <p>{T(verdictKey)} · {T('results.minO2Partial')}: {fmt(runB.minO2PartialKpa, 2)} kPa</p>
            <ul>{EVIDENCE.slice(0, 6).map((e) => <li key={e.id}><a href={e.sourceUrl}>{e.sourceLabel}</a></li>)}</ul>
          </section>
        </main>
      )}

      <footer className="mb-footer">{T('footer.text')} · Sol = {SOL_HOURS} h</footer>
    </div>
  );
}

function InsideDome({ T, inputs, cur }: { T: (k: string, v?: Record<string, string | number>) => string; inputs: ScenarioInputs; cur: StepResult | null }) {
  const stages = ['regolithPrep', 'meltIce', 'planting', 'canopy', 'testing', 'backup'];
  return (
    <section className="mb-inside">
      <h2>{T('nav.inside')}</h2>
      <p>{T('timeline.intro')}</p>
      <ol className="mb-timeline">
        {stages.map((s, i) => (
          <li key={s} className={i === 4 ? 'current' : ''}>
            <strong>{T(`stage.${s}`)}</strong>
            <p>{T(`stage.${s}.desc`)}</p>
          </li>
        ))}
      </ol>
      <p>{T('input.maturity.help')}</p>
      {cur && <p>{T('model.biologicalVsWholeBody')}</p>}
      <ModelPanel T={T} lang="hi" onExample={() => undefined} compact />
    </section>
  );
}

function ModelPanel({ T, onExample, compact }: { T: (k: string, v?: Record<string, string | number>) => string; lang: Lang; onExample: (k: 'positive' | 'deficit') => void; compact?: boolean }) {
  // Show one live step from initial state to ground the equations panel in actual numbers.
  const demo = useMemo(() => {
    const inp = defaultInputs();
    return step(initialState(inp), inp, { generatorMode: 'off' });
  }, []);
  return (
    <section className="mb-model">
      <h3>{T('model.heading')}</h3>
      <ul>
        <li><code>PV = nRT</code> — {T('model.eq.gasLaw')}</li>
        <li><code>6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂</code> — {T('model.eq.photosynthesis')}</li>
        <li>{T('model.biologicalVsWholeBody')}</li>
        <li>{T('model.eq.balance')}</li>
        <li><code>2CO₂ → 2CO + O₂</code> — {T('model.factsBody')}</li>
        <li>{T('model.eq.energy')}</li>
        <li>{T('explain.co2Starved')}</li>
        <li>{T('model.assumptionsBody')}</li>
      </ul>
      <p>{T('model.omissions')}</p>
      <p>{T('model.intro')}</p>
      {!compact && (
        <div className="mb-btnrow">
          <button onClick={() => onExample('positive')}>{T('model.positiveExample')}</button>
          <button onClick={() => onExample('deficit')}>{T('model.deficitExample')}</button>
        </div>
      )}
    </section>
  );
}
