import { create } from 'zustand';
import type { PrimitiveKind, SceneObject, Twin, Vec3 } from './types';

const HISTORY_LIMIT = 100;
const STORAGE_KEY = 'mirror.twins.v1';
const SNAPSHOT_KEY = 'mirror.snapshots.v1';

export interface Snapshot {
  id: string;
  twinId: string;
  name: string;
  createdAt: string;
  objects: SceneObject[];
}

interface StudioState {
  twin: Twin;
  selectedId: string | null;
  past: SceneObject[][];
  future: SceneObject[][];
  saveStatus: 'saved' | 'unsaved';
  snapshots: Snapshot[];
  addPrimitive: (kind: PrimitiveKind) => void;
  select: (id: string | null) => void;
  patchObject: (id: string, patch: Partial<SceneObject>, record?: boolean) => void;
  setPosition: (id: string, p: Vec3) => void;
  removeSelected: () => void;
  undo: () => void;
  redo: () => void;
  save: () => void;
  /** Loads a saved twin by id, or the most recently updated one when no id is given. */
  loadSaved: (id?: string) => boolean;
  listSaved: () => Twin[];
  /** Replaces the working twin. Starts a fresh undo history. */
  newTwin: (name: string, objects: SceneObject[]) => void;
  takeSnapshot: (name: string) => void;
  restoreSnapshot: (id: string) => void;
  deleteSnapshot: (id: string) => void;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readTwins(): Record<string, Twin> {
  return readJson<Record<string, Twin>>(STORAGE_KEY, {});
}

const emptyTwin = (name = 'Untitled twin'): Twin => {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), name, objects: [], version: 1, createdAt: now, updatedAt: now };
};

const keepSelection = (objects: SceneObject[], id: string | null) =>
  id && objects.some((o) => o.id === id) ? id : null;

const commit = (s: StudioState, objects: SceneObject[]) => ({
  past: [...s.past, s.twin.objects].slice(-HISTORY_LIMIT),
  future: [],
  twin: { ...s.twin, objects, updatedAt: new Date().toISOString() },
  saveStatus: 'unsaved' as const,
});

export const useStudio = create<StudioState>((set, get) => ({
  twin: emptyTwin(),
  selectedId: null,
  past: [],
  future: [],
  saveStatus: 'saved',
  snapshots: readJson<Snapshot[]>(SNAPSHOT_KEY, []),

  addPrimitive: (kind) =>
    set((s) => {
      const obj: SceneObject = {
        id: crypto.randomUUID(),
        name: `${kind}_${s.twin.objects.length + 1}`,
        kind,
        position: { x: 0, y: kind === 'plane' ? 0 : 2, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        color: '#7c8cff',
        visible: true,
        physics: { body: kind === 'plane' ? 'fixed' : 'dynamic', mass: 1, friction: 0.5, restitution: 0.3 },
      };
      return { ...commit(s, [...s.twin.objects, obj]), selectedId: obj.id };
    }),

  select: (id) => set({ selectedId: id }),

  patchObject: (id, patch, record = true) =>
    set((s) => {
      const objects = s.twin.objects.map((o) => (o.id === id ? { ...o, ...patch } : o));
      return record ? commit(s, objects) : { twin: { ...s.twin, objects }, saveStatus: 'unsaved' };
    }),

  setPosition: (id, p) => get().patchObject(id, { position: p }),

  removeSelected: () =>
    set((s) => {
      if (!s.selectedId) return {};
      const objects = s.twin.objects.filter((o) => o.id !== s.selectedId);
      return { ...commit(s, objects), selectedId: null };
    }),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return {};
      const prev = s.past[s.past.length - 1];
      return {
        past: s.past.slice(0, -1),
        future: [s.twin.objects, ...s.future],
        twin: { ...s.twin, objects: prev },
        selectedId: keepSelection(prev, s.selectedId),
        saveStatus: 'unsaved',
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return {};
      const [next, ...rest] = s.future;
      return {
        past: [...s.past, s.twin.objects],
        future: rest,
        twin: { ...s.twin, objects: next },
        selectedId: keepSelection(next, s.selectedId),
        saveStatus: 'unsaved',
      };
    }),

  save: () => {
    const { twin } = get();
    const bumped = { ...twin, version: twin.version + 1 };
    try {
      const all = readTwins();
      all[bumped.id] = bumped;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      set({ twin: bumped, saveStatus: 'saved' });
    } catch (err) {
      console.error('Save failed', err);
      set({ saveStatus: 'unsaved' });
      throw err;
    }
  },

  loadSaved: (id) => {
    const all = readTwins();
    const list = Object.values(all).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const twin = id ? all[id] : list[0];
    if (!twin) return false;
    set({ twin, past: [], future: [], selectedId: null, saveStatus: 'saved' });
    return true;
  },

  listSaved: () =>
    Object.values(readTwins()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),

  newTwin: (name, objects) =>
    set({
      twin: { ...emptyTwin(name), objects },
      past: [],
      future: [],
      selectedId: null,
      saveStatus: 'unsaved',
    }),

  takeSnapshot: (name) => {
    const s = get();
    const snap: Snapshot = {
      id: crypto.randomUUID(),
      twinId: s.twin.id,
      name: name.trim() || `Snapshot ${s.snapshots.filter((x) => x.twinId === s.twin.id).length + 1}`,
      createdAt: new Date().toISOString(),
      objects: clone(s.twin.objects),
    };
    const snapshots = [snap, ...s.snapshots];
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots));
    } catch (err) {
      console.error('Snapshot save failed', err);
    }
    set({ snapshots });
  },

  restoreSnapshot: (id) =>
    set((s) => {
      const snap = s.snapshots.find((x) => x.id === id);
      if (!snap) return {};
      return { ...commit(s, clone(snap.objects)), selectedId: null };
    }),

  deleteSnapshot: (id) => {
    const snapshots = get().snapshots.filter((x) => x.id !== id);
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots));
    } catch (err) {
      console.error('Snapshot delete failed', err);
    }
    set({ snapshots });
  },
}));
