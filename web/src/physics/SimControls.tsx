import { useSim } from './clock';
import { useLog } from '../sim/log';

export function SimControls() {
  const { status, elapsed, frame, speed, start, pause, stop, reset, step, setSpeed } = useSim();
  const busy = status === 'running';
  const done = status === 'completed';

  // A run that starts from idle begins a fresh recording.
  const onPlay = () => {
    if (status === 'idle') useLog.getState().clear();
    start();
  };
  const onStep = () => {
    if (status === 'idle') useLog.getState().clear();
    step();
  };

  return (
    <div className="sim-controls" role="toolbar" aria-label="Simulation controls">
      <button className="primary" onClick={onPlay} disabled={busy || done}>Play</button>
      <button onClick={pause} disabled={!busy}>Pause</button>
      <button onClick={onStep} disabled={busy || done}>Step</button>
      <button onClick={stop} disabled={status === 'idle'}>Stop</button>
      <button onClick={reset}>Reset</button>
      <label className="speed">Speed
        <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
          {[0.25, 0.5, 1, 2, 4].map((v) => <option key={v} value={v}>{v}×</option>)}
        </select>
      </label>
      <span className={`sim-status ${status}`}>{status}</span>
      <span className="muted">t = {elapsed.toFixed(2)} s · step {frame}</span>
    </div>
  );
}
