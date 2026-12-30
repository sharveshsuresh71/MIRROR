import type { BodyType, SceneObject } from '../twin/types';

/**
 * Collider geometry for a primitive. Shared by the live Rapier view and the
 * headless solver so both build identical physics for the same twin.
 */
export type ColliderSpec =
  | { kind: 'ball'; radius: number }
  | { kind: 'cuboid'; hx: number; hy: number; hz: number };

export function colliderSpec(o: SceneObject): ColliderSpec {
  if (o.kind === 'sphere') return { kind: 'ball', radius: 0.5 * o.scale.x };
  // Planes are thin slabs in local y; the mesh is mapped onto x and z to match.
  if (o.kind === 'plane') return { kind: 'cuboid', hx: 5 * o.scale.x, hy: 0.05, hz: 5 * o.scale.z };
  // Cylinders use a box collider; this is an approximation (see README).
  return { kind: 'cuboid', hx: 0.5 * o.scale.x, hy: 0.5 * o.scale.y, hz: 0.5 * o.scale.z };
}

export function bodyType(o: SceneObject): BodyType {
  return o.physics.body;
}

/** Limits applied to per-object material values after scenario multipliers. */
export const clampFriction = (v: number) => Math.min(2, Math.max(0, v));
export const clampRestitution = (v: number) => Math.min(1, Math.max(0, v));
