import { describe, it, expect, beforeAll } from 'vitest';
import { initHeadless, runScenario, SCENARIOS } from './headless';
import { makeObject, TEMPLATES } from '../twin/templates';
import { samplesToCsv } from './metrics';

const BASELINE = SCENARIOS[0];
const MOON = SCENARIOS[1];
const ICY = SCENARIOS[2];
const floor = () => makeObject('plane', 'floor', { x: 0, y: 0, z: 0 }, { body: 'fixed' });

beforeAll(async () => {
  await initHeadless();
});

describe('headless Rapier solver', () => {
  it('a dropped ball comes to rest on the floor and records the contact', () => {
    const f = floor();
    const b = makeObject('sphere', 'ball', { x: 0, y: 3, z: 0 });
    const r = runScenario([f, b], BASELINE, { durationS: 3 });
    const rest = r.finals[b.id];
    // Floor top is at 0.05; ball radius is 0.5, so resting centre is near 0.55.
    expect(rest.y).toBeGreaterThan(0.45);
    expect(rest.y).toBeLessThan(0.65);
    expect(r.collisions.some((c) => [c.a, c.b].sort().join() === [b.id, f.id].sort().join())).toBe(true);
  });

  it('lower gravity makes the same ball fall more slowly', () => {
    const f = floor();
    const b = makeObject('sphere', 'ball', { x: 0, y: 3, z: 0 });
    const earth = runScenario([f, b], BASELINE, { durationS: 0.5 });
    const moon = runScenario([f, b], MOON, { durationS: 0.5 });
    expect(moon.finals[b.id].y).toBeGreaterThan(earth.finals[b.id].y);
  });

  it('a kinematic body does not respond to gravity', () => {
    const k = makeObject('cube', 'mover', { x: 0, y: 3, z: 0 }, { body: 'kinematic' });
    const r = runScenario([k], BASELINE, { durationS: 1 });
    expect(r.finals[k.id].y).toBeCloseTo(3, 5);
  });

  it('samples at the requested interval and starts at t = 0', () => {
    const b = makeObject('sphere', 'ball', { x: 0, y: 3, z: 0 });
    const r = runScenario([floor(), b], BASELINE, { durationS: 1, sampleEvery: 6 });
    expect(r.steps).toBe(60);
    expect(r.samples).toHaveLength(60 / 6 + 1);
    expect(r.samples[0].t).toBe(0);
    expect(r.samples[0].objects[b.id].y).toBeCloseTo(3, 5);
  });

  it('icy floor lets a box slide down a slope that holds it with grip', () => {
    // Slope at 0.25 rad (about 14 degrees). tan(14 degrees) is about 0.26, so friction
    // 0.6 holds the box and friction 0.06 (icy scenario) lets it slide toward +x.
    const slope = makeObject('cube', 'slope', { x: 0, y: 0.5, z: 0 }, {
      body: 'fixed', scale: { x: 8, y: 0.2, z: 3 }, rotation: { x: 0, y: 0, z: -0.25 }, friction: 0.6,
    });
    const gripBox = makeObject('cube', 'box', { x: -1, y: 1.4, z: 0 }, { friction: 0.6 });
    const iceBox = makeObject('cube', 'box', { x: -1, y: 1.4, z: 0 }, { friction: 0.6 });
    const grip = runScenario([slope, gripBox], BASELINE, { durationS: 2 }).finals[gripBox.id];
    const ice = runScenario([slope, iceBox], ICY, { durationS: 2 }).finals[iceBox.id];
    expect(grip.x).toBeLessThan(-0.5);
    expect(ice.x).toBeGreaterThan(grip.x + 0.5);
  });

  it('every template runs without NaN values', () => {
    for (const t of TEMPLATES) {
      const r = runScenario(t.build(), BASELINE, { durationS: 1 });
      for (const f of Object.values(r.finals)) {
        expect(Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.z)).toBe(true);
      }
    }
  });
});

describe('metrics CSV', () => {
  it('writes a header and one row per object per sample, quoting names with commas', () => {
    const csv = samplesToCsv(
      [{ t: 0, objects: { a: { x: 1, y: 2, z: 3, speed: 0 } } }, { t: 0.1, objects: { a: { x: 1, y: 1.9, z: 3, speed: 1 } } }],
      { a: 'box, big' },
    );
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('time_s,object_id,object,x_m,y_m,z_m,speed_mps');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe('0.0000,a,"box, big",1.0000,2.0000,3.0000,0.0000');
  });
});
