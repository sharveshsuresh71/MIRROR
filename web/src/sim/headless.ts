import RAPIER from '@dimforge/rapier3d-compat';
import { Euler, Quaternion } from 'three';
import type { SceneObject } from '../twin/types';
import { FIXED_DT } from '../physics/clock';
import { bodyType, clampFriction, clampRestitution, colliderSpec } from './shapes';
import type { CollisionEvent, Sample } from './types';

/**
 * Headless solver used for scenario comparison and tests. It runs the same Rapier
 * engine and the same shapes as the live view, but without React or WebGL, so it
 * can run many scenarios back to back and be tested under Node.
 */

export interface Scenario {
  id: string;
  name: string;
  gravityY: number;
  frictionScale: number;
  restitutionScale: number;
}

export const SCENARIOS: Scenario[] = [
  { id: 'baseline', name: 'Earth (baseline)', gravityY: -9.81, frictionScale: 1, restitutionScale: 1 },
  { id: 'moon', name: 'Moon gravity', gravityY: -1.62, frictionScale: 1, restitutionScale: 1 },
  { id: 'icy', name: 'Icy floor', gravityY: -9.81, frictionScale: 0.1, restitutionScale: 1 },
  { id: 'bouncy', name: 'Bouncy surfaces', gravityY: -9.81, frictionScale: 1, restitutionScale: 2 },
];

export interface RunOptions {
  durationS: number;
  /** Record a sample every N solver steps. Defaults to 6 (10 Hz). */
  sampleEvery?: number;
}

export interface RunResult {
  scenario: Scenario;
  durationS: number;
  steps: number;
  samples: Sample[];
  collisions: CollisionEvent[];
  finals: Record<string, { x: number; y: number; z: number; maxSpeed: number }>;
}

let ready: Promise<void> | null = null;

/** Loads the Rapier WASM module. Must resolve before `runScenario` is called. */
export function initHeadless(): Promise<void> {
  ready ??= RAPIER.init();
  return ready;
}

export function runScenario(objects: SceneObject[], scenario: Scenario, opts: RunOptions): RunResult {
  if (!ready) throw new Error('initHeadless() must be awaited before running a scenario');
  const sampleEvery = opts.sampleEvery ?? 6;
  const steps = Math.round(opts.durationS / FIXED_DT);

  const world = new RAPIER.World({ x: 0, y: scenario.gravityY, z: 0 });
  const events = new RAPIER.EventQueue(true);
  const idByHandle = new Map<number, string>();
  const bodies: { id: string; body: RAPIER.RigidBody }[] = [];
  const maxSpeed = new Map<string, number>();

  for (const o of objects.filter((v) => v.visible)) {
    const type = bodyType(o);
    const desc =
      type === 'kinematic'
        ? RAPIER.RigidBodyDesc.kinematicPositionBased()
        : type === 'fixed'
          ? RAPIER.RigidBodyDesc.fixed()
          : RAPIER.RigidBodyDesc.dynamic();
    const q = new Quaternion().setFromEuler(new Euler(o.rotation.x, o.rotation.y, o.rotation.z));
    desc.setTranslation(o.position.x, o.position.y, o.position.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    const body = world.createRigidBody(desc);

    const spec = colliderSpec(o);
    const cd = (spec.kind === 'ball' ? RAPIER.ColliderDesc.ball(spec.radius) : RAPIER.ColliderDesc.cuboid(spec.hx, spec.hy, spec.hz))
      .setMass(o.physics.mass)
      .setFriction(clampFriction(o.physics.friction * scenario.frictionScale))
      .setRestitution(clampRestitution(o.physics.restitution * scenario.restitutionScale))
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    const collider = world.createCollider(cd, body);
    idByHandle.set(collider.handle, o.id);
    bodies.push({ id: o.id, body });
    maxSpeed.set(o.id, 0);
  }

  const snapshot = (t: number): Sample => {
    const out: Sample['objects'] = {};
    for (const { id, body } of bodies) {
      const p = body.translation();
      const v = body.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      maxSpeed.set(id, Math.max(maxSpeed.get(id) ?? 0, speed));
      out[id] = { x: p.x, y: p.y, z: p.z, speed };
    }
    return { t, objects: out };
  };

  const samples: Sample[] = [snapshot(0)];
  const collisions: CollisionEvent[] = [];

  for (let i = 1; i <= steps; i++) {
    world.step(events);
    const t = i * FIXED_DT;
    events.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const a = idByHandle.get(h1);
      const b = idByHandle.get(h2);
      if (a && b) collisions.push({ t, a, b });
    });
    if (i % sampleEvery === 0) samples.push(snapshot(t));
  }

  const last = samples[samples.length - 1];
  const finals: RunResult['finals'] = {};
  for (const { id, body } of bodies) {
    const p = last.objects[id];
    finals[id] = { x: p.x, y: p.y, z: p.z, maxSpeed: maxSpeed.get(id) ?? 0 };
  }

  events.free();
  world.free();
  return { scenario, durationS: opts.durationS, steps, samples, collisions, finals };
}
