# MIRROR

Build a second reality. Test what the first cannot.

This repository is in early development. The status below is what has been
implemented and checked so far. Nothing here is claimed beyond it.

## Status

| Area | Status |
| --- | --- |
| App shell, sidebar navigation, top bar, status bar | Implemented |
| Home page: templates, saved twins (open by name), current twin | Implemented |
| Templates: empty, ramp and ball, box stack, bounce test | Implemented |
| Twin Studio: add cube/sphere/cylinder/plane | Implemented |
| Twin Studio: select, numeric position/rotation/scale inspector | Implemented (position and rotation now shown in the editor view) |
| Twin Studio: delete, rename, visibility, colour | Implemented |
| Twin Studio: transform gizmos, drag-to-move | Not implemented |
| Twin Studio: duplicate, group, hierarchy, measurements | Not implemented |
| Undo / redo (100 steps, Ctrl+Z / Ctrl+Shift+Z) | Implemented, covers object edits; cleared selection when the object is gone |
| Snapshots: save, restore (undoable), delete, per twin | Implemented, browser-local |
| Save / reload, several saved twins | Partial: browser localStorage only; no backend |
| Physics: Rapier rigid bodies, gravity | Implemented |
| Physics: play, pause, step, stop, reset, speed | Implemented. The clock drives Rapier: pause halts bodies, step runs one fixed step, speed scales steps per second |
| Physics: dynamic / fixed / kinematic, mass, friction, restitution | Implemented |
| Physics: live recording (10 Hz positions and speeds), CSV export | Implemented |
| Physics: collision events | Partial: contacts listed in the Physics Lab. No 3D highlight |
| Physics: forces, impulses, torque, joints | Not implemented |
| Scenario comparison (Earth, Moon gravity, icy floor, bouncy) | Implemented in the Physics Lab, headless, from the start pose |
| Scenario Lab / Parallel Realities section | Not implemented (comparison currently lives in the Physics Lab) |
| Capture / reconstruction | Not implemented |
| Environment Lab | Not implemented |
| AI Engineer | Not implemented |
| Analytics, History, Settings | Not implemented |
| GLB/GLTF import | Not implemented |
| Backend (FastAPI, PostgreSQL), API, migrations | Not implemented |

## Limitations

- Live physics and scenario comparison both use the Rapier engine, but the
  comparison runs headlessly from the objects' start poses, not from the live state.
- The floor is 10 × 10 m. Bodies that leave it fall without limit.
- Cylinders use a box collider. Spheres use the x scale as their radius.
- Objects have no initial velocity, so a run starts from rest unless gravity or a ramp moves it.
- Physics results come from Rapier's rigid-body solver only. They are not
  validated engineering analysis.
- Undo covers object property edits and snapshot restores. It does not cover
  simulation runs. Edits are locked while the simulation runs.
- Persistence is local to the browser. Projects are not synced anywhere.
- Live recording keeps at most 6000 samples per run.
- Verified with unit tests (solver, clock, store, CSV) and a smoke test in headless
  Chromium with software WebGL. Not checked on a real GPU or on touch devices.

## Development

```bash
cd web
npm install
npm run dev               # http://localhost:5173
npm test
npm run typecheck
npm run build
```

No environment variables are needed yet.

## Next steps (in order)

1. Transform gizmos and drag-to-move, wired to undo.
2. Object duplication and grouping.
3. Initial velocity and forces/impulses, then joints (this enables a pendulum template).
4. Import GLB/GLTF through `GLTFLoader`, keeping the original asset untouched.
5. Scenario Lab: named, editable scenarios with a side-by-side view.
6. FastAPI backend and PostgreSQL persistence to replace localStorage.
