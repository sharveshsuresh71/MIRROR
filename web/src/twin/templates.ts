import type { BodyType, PrimitiveKind, SceneObject, Vec3 } from './types';

interface ObjectOptions {
  body?: BodyType;
  scale?: Vec3;
  rotation?: Vec3;
  color?: string;
  mass?: number;
  friction?: number;
  restitution?: number;
}

const ZERO: Vec3 = { x: 0, y: 0, z: 0 };
const ONE: Vec3 = { x: 1, y: 1, z: 1 };

export function makeObject(kind: PrimitiveKind, name: string, position: Vec3, opts: ObjectOptions = {}): SceneObject {
  return {
    id: crypto.randomUUID(),
    name,
    kind,
    position: { ...position },
    rotation: { ...(opts.rotation ?? ZERO) },
    scale: { ...(opts.scale ?? ONE) },
    color: opts.color ?? '#7c8cff',
    visible: true,
    physics: {
      body: opts.body ?? (kind === 'plane' ? 'fixed' : 'dynamic'),
      mass: opts.mass ?? 1,
      friction: opts.friction ?? 0.5,
      restitution: opts.restitution ?? 0.3,
    },
  };
}

export interface Template {
  id: string;
  name: string;
  description: string;
  build: () => SceneObject[];
}

/** Starting scenes. Each call returns fresh objects with new ids. */
export const TEMPLATES: Template[] = [
  {
    id: 'empty',
    name: 'Empty',
    description: 'A blank scene.',
    build: () => [],
  },
  {
    id: 'ramp-ball',
    name: 'Ramp and ball',
    description: 'A ball rolls down a tilted fixed ramp onto a floor.',
    build: () => [
      makeObject('plane', 'floor', { x: 0, y: 0, z: 0 }, { body: 'fixed', color: '#262e45' }),
      makeObject('cube', 'ramp', { x: 0, y: 1.2, z: 0 }, {
        body: 'fixed',
        scale: { x: 6, y: 0.3, z: 3 },
        rotation: { x: 0, y: 0, z: -0.3 },
        color: '#5b7cff',
        friction: 0.2,
      }),
      makeObject('sphere', 'ball', { x: -2.5, y: 3, z: 0 }, { color: '#ff5d7a', restitution: 0.2 }),
    ],
  },
  {
    id: 'box-stack',
    name: 'Box stack',
    description: 'Five cubes stacked on a floor.',
    build: () => [
      makeObject('plane', 'floor', { x: 0, y: 0, z: 0 }, { body: 'fixed', color: '#262e45' }),
      ...[0, 1, 2, 3, 4].map((i) =>
        makeObject('cube', `box_${i + 1}`, { x: 0, y: 0.5 + i * 1.0 + 0.01 * i, z: 0 }, { friction: 0.6, restitution: 0.05 }),
      ),
    ],
  },
  {
    id: 'bounce',
    name: 'Bounce test',
    description: 'A bouncy ball dropped onto a floor.',
    build: () => [
      makeObject('plane', 'floor', { x: 0, y: 0, z: 0 }, { body: 'fixed', color: '#262e45', restitution: 0.8 }),
      makeObject('sphere', 'ball', { x: 0, y: 4, z: 0 }, { color: '#7dffb3', restitution: 0.9 }),
    ],
  },
];
