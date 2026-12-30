import { useMemo, useState } from 'react';
import { useStudio } from '../twin/store';
import { useLog } from '../sim/log';
import { SCENARIOS, initHeadless, runScenario, type RunResult } from '../sim/headless';
import { samplesToCsv } from '../sim/metrics';

const COLORS = ['#5b7cff', '#ff5d7a', '#7dffb3', '#ffc46b'];

/** Height of one object over time, one line per scenario run. */
function HeightChart({ runs, objectId }: { runs: RunResult[]; objectId: string }) {
  const W = 520;
  const H = 150;
  const P = 26;
  const series = runs.map((r, i) => ({
    name: r.scenario.name,
    color: COLORS[i % COLORS.length],
    points: r.samples
      .map((s) => [s.t, s.objects[objectId]?.y] as const)
      .filter((p): p is readonly [number, number] => p[1] !== undefined),
  }));
  const all = series.flatMap((s) => s.points);
  if (all.length === 0) return null;

  const tMax = Math.max(...all.map((p) => p[0]), 1e-6);
  const yMin = Math.min(...all.map((p) => p[1]));
  const yMaxRaw = Math.max(...all.map((p) => p[1]));
  const yMax = yMaxRaw - yMin < 1e-3 ? yMin + 1 : yMaxRaw;
  const x = (t: number) => P + (t / tMax) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - yMin) / (yMax - yMin)) * (H - 2 * P);

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Height over time for each scenario">
        <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="#262e45" />
        <line x1={P} y1={P} x2={P} y2={H - P} stroke="#262e45" />
        <text x={P} y={P - 8} fontSize="10" fill="#8a93b0">y {yMax.toFixed(2)} m</text>
        <text x={P} y={H - 8} fontSize="10" fill="#8a93b0">y {yMin.toFixed(2)} m · 0 to {tMax.toFixed(1)} s</text>
        {series.map((s) => (
          <polyline
            key={s.name}
            fill="none"
            stroke={s.color}
            strokeWidth={2}
            points={s.points.map(([t, v]) => `${x(t)},${y(v)}`).join(' ')}
          />
        ))}
      </svg>
      <ul className="legend">
        {series.map((s) => (
          <li key={s.name}><span className="swatch" style={{ background: s.color }} />{s.name}</li>
        ))}
      </ul>
    </div>
  );
}

export function Lab() {
  const objects = useStudio((s) => s.twin.objects);
  const twinName = useStudio((s) => s.twin.name);
  const sampleCount = useLog((s) => s.samples.length);
  const collisions = useLog((s) => s.collisions);
  const clearLog = useLog((s) => s.clear);

  const [picked, setPicked] = useState<string[]>(SCENARIOS.map((s) => s.id));
  const [duration, setDuration] = useState(4);
  const [objectId, setObjectId] = useState<string | null>(null);
  const [runs, setRuns] = useState<RunResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = objects.filter((o) => o.visible);
  // Default to the first moving object, since fixed objects never change in a run.
  const selected = visible.find((o) => o.id === objectId) ?? visible.find((o) => o.physics.body !== 'fixed') ?? visible[0];
  const names = useMemo(() => Object.fromEntries(objects.map((o) => [o.id, o.name])), [objects]);
  const nameOf = (id: string) => names[id] ?? id;

  const exportCsv = () => {
    const csv = samplesToCsv(useLog.getState().samples, names);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${twinName.replace(/\W+/g, '_') || 'run'}_recording.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const togglePick = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const runComparison = async () => {
    setBusy(true);
    setError(null);
    try {
      await initHeadless();
      const chosen = SCENARIOS.filter((s) => picked.includes(s.id));
      setRuns(chosen.map((s) => runScenario(visible, s, { durationS: duration, sampleEvery: 6 })));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="lab" aria-label="Physics Lab tools">
      <div className="lab-col">
        <h2>Recording</h2>
        <p className="muted">
          {sampleCount} samples · {collisions.length} contacts · recorded from the live run at 10 Hz
        </p>
        <div className="row wrap">
          <button onClick={exportCsv} disabled={sampleCount === 0}>Export CSV</button>
          <button onClick={clearLog} disabled={sampleCount === 0 && collisions.length === 0}>Clear</button>
        </div>
        <ul className="list">
          {collisions.slice(-8).reverse().map((c, i) => (
            <li key={`${c.t}-${c.a}-${c.b}-${i}`}>
              t = {c.t.toFixed(2)} s · {nameOf(c.a)} hit {nameOf(c.b)}
            </li>
          ))}
          {collisions.length === 0 && <li className="muted">No contacts recorded yet. Press Play.</li>}
        </ul>
      </div>

      <div className="lab-col">
        <h2>Scenario comparison</h2>
        <p className="muted">
          Runs the current objects headlessly under each scenario, from the start pose. It does not affect the live view.
        </p>
        <div className="checks">
          {SCENARIOS.map((s) => (
            <label key={s.id} className="check">
              <input type="checkbox" checked={picked.includes(s.id)} onChange={() => togglePick(s.id)} />
              {s.name}
            </label>
          ))}
        </div>
        <div className="row wrap">
          <label className="inline">Seconds
            <input type="number" min={1} max={30} step={1} value={duration}
              onChange={(e) => setDuration(Math.min(30, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label className="inline">Object
            <select value={selected?.id ?? ''} onChange={(e) => setObjectId(e.target.value)}>
              {visible.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        </div>
        <div className="row">
          <button className="primary" onClick={runComparison} disabled={busy || picked.length === 0 || visible.length === 0}>
            {busy ? 'Running…' : 'Run comparison'}
          </button>
        </div>
        {error && <p className="notice error">Comparison failed: {error}</p>}

        {runs.length > 0 && selected && (
          <>
            <table className="results">
              <thead>
                <tr>
                  <th>Scenario</th><th>Final x</th><th>Final y</th><th>Max speed</th><th>Contacts</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => {
                  const f = r.finals[selected.id];
                  const contacts = r.collisions.filter((c) => c.a === selected.id || c.b === selected.id).length;
                  return (
                    <tr key={r.scenario.id}>
                      <td>{r.scenario.name}</td>
                      <td>{f ? f.x.toFixed(2) : '—'} m</td>
                      <td>{f ? f.y.toFixed(2) : '—'} m</td>
                      <td>{f ? f.maxSpeed.toFixed(2) : '—'} m/s</td>
                      <td>{contacts}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="muted small">Contacts counts only contacts involving {selected.name}.</p>
            <HeightChart runs={runs} objectId={selected.id} />
          </>
        )}
      </div>
    </section>
  );
}
