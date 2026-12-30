import { useState } from 'react';
import { useStudio } from './store';
import { useSim } from '../physics/clock';
import type { BodyType } from './types';

const num = (v: string, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const RAD = Math.PI / 180;
const round1 = (v: number) => Math.round(v * 10) / 10;

export function Inspector() {
  const selectedId = useStudio((s) => s.selectedId);
  const obj = useStudio((s) => s.twin.objects.find((o) => o.id === selectedId));
  const patch = useStudio((s) => s.patchObject);
  const addPrimitive = useStudio((s) => s.addPrimitive);
  const removeSelected = useStudio((s) => s.removeSelected);
  const twinId = useStudio((s) => s.twin.id);
  const snapshots = useStudio((s) => s.snapshots.filter((x) => x.twinId === twinId));
  const takeSnapshot = useStudio((s) => s.takeSnapshot);
  const restoreSnapshot = useStudio((s) => s.restoreSnapshot);
  const deleteSnapshot = useStudio((s) => s.deleteSnapshot);
  const simActive = useSim((s) => s.status !== 'idle');
  const [snapName, setSnapName] = useState('');

  return (
    <aside className="inspector" aria-label="Object inspector">
      <h2>Add primitive</h2>
      <div className="row wrap">
        {(['cube', 'sphere', 'cylinder', 'plane'] as const).map((k) => (
          <button key={k} onClick={() => addPrimitive(k)} disabled={simActive}>{k}</button>
        ))}
      </div>
      {simActive && <p className="notice">The simulation is running. Reset it to edit the twin.</p>}

      <h2>Object</h2>
      {!obj && <p className="muted">Select an object in the viewport.</p>}
      {obj && (
        <fieldset className="edit" disabled={simActive}>
          <label>Name
            <input value={obj.name} onChange={(e) => patch(obj.id, { name: e.target.value })} />
          </label>
          <label>Visible
            <input type="checkbox" checked={obj.visible} onChange={(e) => patch(obj.id, { visible: e.target.checked })} />
          </label>
          <fieldset>
            <legend>Position (m)</legend>
            {(['x', 'y', 'z'] as const).map((ax) => (
              <label key={ax} className="axis">{ax.toUpperCase()}
                <input type="number" step={0.1} value={obj.position[ax]}
                  onChange={(e) => patch(obj.id, { position: { ...obj.position, [ax]: num(e.target.value, obj.position[ax]) } })} />
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Rotation (degrees)</legend>
            {(['x', 'y', 'z'] as const).map((ax) => (
              <label key={ax} className="axis">{ax.toUpperCase()}
                <input type="number" step={1} value={round1(obj.rotation[ax] / RAD)}
                  onChange={(e) => patch(obj.id, { rotation: { ...obj.rotation, [ax]: num(e.target.value, obj.rotation[ax] / RAD) * RAD } })} />
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Scale</legend>
            {(['x', 'y', 'z'] as const).map((ax) => (
              <label key={ax} className="axis">{ax.toUpperCase()}
                <input type="number" min={0.1} step={0.1} value={obj.scale[ax]}
                  onChange={(e) => patch(obj.id, { scale: { ...obj.scale, [ax]: Math.max(0.1, num(e.target.value, obj.scale[ax])) } })} />
              </label>
            ))}
          </fieldset>
          <label>Color
            <input type="color" value={obj.color} onChange={(e) => patch(obj.id, { color: e.target.value })} />
          </label>

          <h2>Physics</h2>
          <label>Body
            <select value={obj.physics.body} onChange={(e) => patch(obj.id, { physics: { ...obj.physics, body: e.target.value as BodyType } })}>
              <option value="dynamic">Dynamic</option>
              <option value="fixed">Fixed</option>
              <option value="kinematic">Kinematic</option>
            </select>
          </label>
          <label>Mass (kg)
            <input type="number" min={0.01} step={0.1} value={obj.physics.mass}
              onChange={(e) => patch(obj.id, { physics: { ...obj.physics, mass: Math.max(0.01, num(e.target.value, obj.physics.mass)) } })} />
          </label>
          <label>Friction
            <input type="number" min={0} max={2} step={0.05} value={obj.physics.friction}
              onChange={(e) => patch(obj.id, { physics: { ...obj.physics, friction: Math.min(2, Math.max(0, num(e.target.value, obj.physics.friction))) } })} />
          </label>
          <label>Restitution
            <input type="number" min={0} max={1} step={0.05} value={obj.physics.restitution}
              onChange={(e) => patch(obj.id, { physics: { ...obj.physics, restitution: Math.min(1, Math.max(0, num(e.target.value, obj.physics.restitution))) } })} />
          </label>
          <button className="danger" onClick={() => removeSelected()}>Delete object</button>
        </fieldset>
      )}

      <h2>Versions</h2>
      <div className="row">
        <input aria-label="Snapshot name" placeholder="Snapshot name" value={snapName}
          onChange={(e) => setSnapName(e.target.value)} />
        <button onClick={() => { takeSnapshot(snapName); setSnapName(''); }} disabled={simActive}>Save</button>
      </div>
      <ul className="list">
        {snapshots.map((s) => (
          <li key={s.id}>
            <div>{s.name} <span className="muted small">{new Date(s.createdAt).toLocaleString()}</span></div>
            <div className="row">
              <button onClick={() => restoreSnapshot(s.id)} disabled={simActive}>Restore</button>
              <button onClick={() => deleteSnapshot(s.id)}>Delete</button>
            </div>
          </li>
        ))}
        {snapshots.length === 0 && <li className="muted">No snapshots yet for this twin.</li>}
      </ul>
    </aside>
  );
}
