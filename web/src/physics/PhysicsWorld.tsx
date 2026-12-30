import { Physics, RigidBody, CuboidCollider, BallCollider, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { FIXED_DT, planFrame, useSim } from './clock';
import { useStudio } from '../twin/store';
import { SceneMesh } from '../twin/SceneMesh';
import { bodyType, colliderSpec } from '../sim/shapes';
import { SAMPLE_EVERY, useLog } from '../sim/log';
import type { Sample } from '../sim/types';

type BodyRefs = Record<string, RapierRigidBody | null>;

/** Maps the twin's body type to the name @react-three/rapier expects. */
const rapierType = (o: { physics: { body: string } }): 'dynamic' | 'fixed' | 'kinematicPosition' => {
  const t = bodyType(o as Parameters<typeof bodyType>[0]);
  return t === 'kinematic' ? 'kinematicPosition' : t;
};

function recordSample(bodies: BodyRefs, t: number) {
  const objects: Sample['objects'] = {};
  for (const [id, body] of Object.entries(bodies)) {
    if (!body) continue;
    const p = body.translation();
    const v = body.linvel();
    objects[id] = { x: p.x, y: p.y, z: p.z, speed: Math.hypot(v.x, v.y, v.z) };
  }
  useLog.getState().record({ t, objects });
}

/**
 * The clock drives Rapier. Rapier's own loop is paused, and this component steps the
 * world exactly once per fixed step the clock plans. So Pause halts bodies, Step runs
 * one step, Speed changes how many steps run per second, and `t` is exact.
 */
function SimDriver({ bodies }: { bodies: { current: BodyRefs } }) {
  const { step } = useRapier();
  const acc = useRef(0);

  useFrame((_, delta) => {
    const sim = useSim.getState();
    const plan = planFrame({
      status: sim.status,
      speed: sim.speed,
      stepRequest: sim.stepRequest,
      acc: acc.current,
      delta,
    });
    acc.current = plan.acc;
    if (sim.stepRequest > 0) useSim.setState({ stepRequest: 0 });

    for (let i = 0; i < plan.steps; i++) {
      if (useSim.getState().status === 'completed') break;
      step(FIXED_DT);
      useSim.getState().advance(FIXED_DT);
      const { frame, elapsed } = useSim.getState();
      if (frame % SAMPLE_EVERY === 0) recordSample(bodies.current, elapsed);
    }
  });

  return null;
}

export function PhysicsWorld() {
  const objects = useStudio((s) => s.twin.objects);
  const bodies = useRef<BodyRefs>({});

  return (
    <Physics paused gravity={[0, -9.81, 0]} timeStep={FIXED_DT} interpolate={false}>
      <SimDriver bodies={bodies} />
      {objects.filter((o) => o.visible).map((o) => {
        const spec = colliderSpec(o);
        const shape =
          spec.kind === 'ball' ? (
            <BallCollider args={[spec.radius]} />
          ) : (
            <CuboidCollider args={[spec.hx, spec.hy, spec.hz]} />
          );
        return (
          <RigidBody
            key={o.id}
            name={o.id}
            ref={(r) => {
              bodies.current[o.id] = r;
            }}
            type={rapierType(o)}
            position={[o.position.x, o.position.y, o.position.z]}
            rotation={[o.rotation.x, o.rotation.y, o.rotation.z]}
            colliders={false}
            mass={o.physics.mass}
            friction={o.physics.friction}
            restitution={o.physics.restitution}
            onCollisionEnter={(e) => {
              // Each contact fires on both bodies; log it once, from the smaller id.
              const other = e.other.rigidBodyObject?.name;
              if (!other || o.id > other) return;
              useLog.getState().collide({ t: useSim.getState().elapsed, a: o.id, b: other });
            }}
          >
            {shape}
            <SceneMesh object={o} placed />
          </RigidBody>
        );
      })}
    </Physics>
  );
}
