import { describe, it, expect, beforeEach } from 'vitest';
import { useStudio } from './store';
import { TEMPLATES } from './templates';

const s = () => useStudio.getState();

describe('studio store', () => {
  beforeEach(() => {
    localStorage.clear();
    useStudio.setState({ past: [], future: [], selectedId: null, snapshots: [], twin: { ...s().twin, objects: [] } });
  });

  it('adds a primitive and selects it', () => {
    s().addPrimitive('cube');
    expect(s().twin.objects).toHaveLength(1);
    expect(s().selectedId).toBe(s().twin.objects[0].id);
    expect(s().twin.objects[0].kind).toBe('cube');
  });

  it('undo and redo restore object state', () => {
    s().addPrimitive('sphere');
    s().addPrimitive('cube');
    expect(s().twin.objects).toHaveLength(2);
    s().undo();
    expect(s().twin.objects).toHaveLength(1);
    s().redo();
    expect(s().twin.objects).toHaveLength(2);
  });

  it('undo clears the selection when the selected object no longer exists', () => {
    s().addPrimitive('cube');
    const id = s().selectedId;
    expect(id).not.toBeNull();
    s().undo();
    expect(s().twin.objects.some((o) => o.id === id)).toBe(false);
    expect(s().selectedId).toBeNull();
  });

  it('redo keeps the selection when the selected object exists again', () => {
    s().addPrimitive('cube');
    const cubeId = s().selectedId;
    s().addPrimitive('sphere');
    s().undo();
    expect(s().selectedId).toBeNull();
    s().select(cubeId);
    s().redo();
    expect(s().twin.objects).toHaveLength(2);
    expect(s().selectedId).toBe(cubeId);
  });

  it('removes the selected object', () => {
    s().addPrimitive('cube');
    s().removeSelected();
    expect(s().twin.objects).toHaveLength(0);
  });

  it('saves to localStorage and restores the saved twin', () => {
    s().addPrimitive('cylinder');
    s().save();
    expect(s().saveStatus).toBe('saved');
    s().patchObject(s().twin.objects[0].id, { name: 'changed' }, false);
    s().setPosition(s().twin.objects[0].id, { x: 0, y: 0, z: 0 });
    s().twin = s().twin;
    expect(s().loadSaved()).toBe(true);
    expect(s().twin.objects).toHaveLength(1);
  });

  it('does not destroy data when loading with nothing saved', () => {
    expect(s().loadSaved()).toBe(false);
  });

  it('keeps several saved twins and can open any of them by id', () => {
    s().addPrimitive('cube');
    s().save();
    const firstId = s().twin.id;
    s().newTwin('Second', []);
    s().addPrimitive('sphere');
    s().save();
    expect(s().listSaved()).toHaveLength(2);
    expect(s().loadSaved(firstId)).toBe(true);
    expect(s().twin.id).toBe(firstId);
    expect(s().twin.objects[0].kind).toBe('cube');
  });

  it('newTwin replaces the scene and starts a fresh undo history', () => {
    s().addPrimitive('cube');
    s().newTwin('From template', TEMPLATES[1].build());
    expect(s().twin.name).toBe('From template');
    expect(s().twin.objects.length).toBeGreaterThan(0);
    expect(s().past).toHaveLength(0);
  });

  it('takes, restores and deletes snapshots, and persists them', () => {
    s().addPrimitive('cube');
    s().takeSnapshot('one cube');
    s().addPrimitive('sphere');
    expect(s().twin.objects).toHaveLength(2);
    const id = s().snapshots[0].id;
    s().restoreSnapshot(id);
    expect(s().twin.objects).toHaveLength(1);
    expect(s().selectedId).toBeNull();
    expect(JSON.parse(localStorage.getItem('mirror.snapshots.v1') ?? '[]')).toHaveLength(1);
    s().deleteSnapshot(id);
    expect(s().snapshots).toHaveLength(0);
  });

  it('restoring a snapshot can be undone', () => {
    s().addPrimitive('cube');
    s().takeSnapshot('a');
    s().addPrimitive('sphere');
    s().restoreSnapshot(s().snapshots[0].id);
    expect(s().twin.objects).toHaveLength(1);
    s().undo();
    expect(s().twin.objects).toHaveLength(2);
  });
});
