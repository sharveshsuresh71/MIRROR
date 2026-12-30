import { useEffect, useState } from 'react';
import { SECTIONS, type Section } from './nav';
import { Viewport } from '../twin/Viewport';
import { Inspector } from '../twin/Inspector';
import { SimControls } from '../physics/SimControls';
import { Lab } from '../physics/Lab';
import { useStudio } from '../twin/store';
import { useSim } from '../physics/clock';
import { HomePage } from './HomePage';
import { ComingSoon } from './ComingSoon';

export function App() {
  const [section, setSection] = useState<Section>('twin');
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const undo = useStudio((s) => s.undo);
  const redo = useStudio((s) => s.redo);
  const save = useStudio((s) => s.save);
  const removeSelected = useStudio((s) => s.removeSelected);
  const saveStatus = useStudio((s) => s.saveStatus);
  const twinName = useStudio((s) => s.twin.name);
  const version = useStudio((s) => s.twin.version);
  const objectCount = useStudio((s) => s.twin.objects.length);
  const simStatus = useSim((s) => s.status);
  const simActive = simStatus !== 'idle';

  // Edits are locked while the simulation runs, so shortcuts that edit are ignored too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const editable = useSim.getState().status === 'idle';
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
      else if (!editable) return;
      else if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); redo(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') removeSelected();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, save, removeSelected]);

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Main">
        <div className="brand">
          <span className="logo" aria-hidden>◆</span>
          <span>MIRROR</span>
        </div>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            className={`nav-item ${section === s.id ? 'active' : ''}`}
            onClick={() => setSection(s.id)}
            aria-current={section === s.id ? 'page' : undefined}
          >
            {s.label}
            {!s.implemented && <span className="badge">soon</span>}
          </button>
        ))}
      </nav>

      <main className="main">
        <header className="topbar">
          <div className="project">
            <strong>{twinName}</strong>
            <span className={`save ${saveStatus}`}>
              {saveStatus === 'saved' ? `Saved · v${version}` : 'Unsaved changes'}
            </span>
          </div>
          <div className="top-actions">
            <button onClick={undo} disabled={simActive} title="Undo (Ctrl+Z)">Undo</button>
            <button onClick={redo} disabled={simActive} title="Redo (Ctrl+Shift+Z)">Redo</button>
            <button onClick={() => save()} title="Save (Ctrl+S)">Save</button>
            <button onClick={() => setInspectorOpen((o) => !o)}>{inspectorOpen ? 'Hide inspector' : 'Show inspector'}</button>
          </div>
        </header>

        <div className="content">
          {section === 'home' && <HomePage onOpenStudio={() => setSection('twin')} />}
          {(section === 'twin' || section === 'physics') && (
            <div className={`studio ${inspectorOpen ? '' : 'no-inspector'}`}>
              <div className={`stage ${section === 'physics' ? 'has-lab' : ''}`}>
                <Viewport />
                <SimControls />
                {section === 'physics' && <Lab />}
              </div>
              {inspectorOpen && <Inspector />}
            </div>
          )}
          {!['home', 'twin', 'physics'].includes(section) && (
            <ComingSoon label={SECTIONS.find((s) => s.id === section)?.label ?? ''} />
          )}
        </div>
        <footer className="statusbar">
          <span>Simulation: {simStatus}</span>
          <span>Objects: {objectCount}</span>
        </footer>
      </main>
    </div>
  );
}
