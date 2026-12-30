import { useStudio } from '../twin/store';
import { TEMPLATES } from '../twin/templates';

export function HomePage({ onOpenStudio }: { onOpenStudio: () => void }) {
  const twin = useStudio((s) => s.twin);
  const saveStatus = useStudio((s) => s.saveStatus);
  const loadSaved = useStudio((s) => s.loadSaved);
  const listSaved = useStudio((s) => s.listSaved);
  const newTwin = useStudio((s) => s.newTwin);
  // Re-read the saved list whenever the working twin changes.
  const saved = listSaved();

  const confirmDiscard = () =>
    saveStatus !== 'unsaved' || window.confirm('Discard unsaved changes to the current twin?');

  return (
    <section className="home">
      <h1>Build a second reality.</h1>
      <p className="muted">Create digital twins, simulate them, and compare what changes.</p>
      <div className="cards">
        <article className="card">
          <h2>Current twin</h2>
          <p>{twin.name}</p>
          <p className="muted">{twin.objects.length} objects · version {twin.version}</p>
          <button className="primary" onClick={onOpenStudio}>Open Twin Studio</button>
        </article>

        <article className="card">
          <h2>Start from a template</h2>
          <ul className="list">
            {TEMPLATES.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => {
                    if (!confirmDiscard()) return;
                    newTwin(t.name, t.build());
                    onOpenStudio();
                  }}
                >
                  {t.name}
                </button>
                <div className="muted small">{t.description}</div>
              </li>
            ))}
          </ul>
        </article>

        <article className="card">
          <h2>Saved on this device</h2>
          {saved.length === 0 && <p className="muted">Nothing saved yet. Press Save in the top bar.</p>}
          <ul className="list">
            {saved.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => {
                    if (!confirmDiscard()) return;
                    if (loadSaved(t.id)) onOpenStudio();
                  }}
                >
                  Open “{t.name}”
                </button>
                <div className="muted small">{t.objects.length} objects · v{t.version} · {new Date(t.updatedAt).toLocaleString()}</div>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
