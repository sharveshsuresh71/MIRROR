/** One recorded moment: every body's position and speed at time `t` (seconds). */
export interface Sample {
  t: number;
  objects: Record<string, { x: number; y: number; z: number; speed: number }>;
}

/** A contact that started between two bodies, identified by object id. */
export interface CollisionEvent {
  t: number;
  a: string;
  b: string;
}
