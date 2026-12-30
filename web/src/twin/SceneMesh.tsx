import { useStudio } from './store';
import type { SceneObject } from './types';

/**
 * Renders one primitive.
 * - Editor view (placed=false): the object's position and rotation are applied here.
 * - Simulation (placed=true): the enclosing RigidBody owns position and rotation.
 */
export function SceneMesh({ object, placed = false }: { object: SceneObject; placed?: boolean }) {
  const selected = useStudio((s) => s.selectedId === object.id);
  const select = useStudio((s) => s.select);
  const isPlane = object.kind === 'plane';

  const geom =
    object.kind === 'sphere' ? (
      <sphereGeometry args={[0.5, 32, 16]} />
    ) : object.kind === 'cylinder' ? (
      <cylinderGeometry args={[0.5, 0.5, 1, 32]} />
    ) : isPlane ? (
      <planeGeometry args={[10, 10]} />
    ) : (
      <boxGeometry args={[1, 1, 1]} />
    );

  // A plane lies in x/z. Its local y maps to world -z, so scale.z is applied to local y.
  const meshScale: [number, number, number] = isPlane
    ? [object.scale.x, object.scale.z, 1]
    : [object.scale.x, object.scale.y, object.scale.z];

  const mesh = (
    <mesh
      rotation={isPlane ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}
      scale={meshScale}
      onPointerDown={(e) => {
        e.stopPropagation();
        select(object.id);
      }}
      castShadow
      receiveShadow
    >
      {geom}
      <meshStandardMaterial
        color={object.color}
        emissive={selected ? '#2a3aff' : '#000000'}
        emissiveIntensity={selected ? 0.35 : 0}
      />
    </mesh>
  );

  if (placed) return mesh;

  const { x, y, z } = object.position;
  const r = object.rotation;
  return <group position={[x, y, z]} rotation={[r.x, r.y, r.z]}>{mesh}</group>;
}
