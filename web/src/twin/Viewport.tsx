import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, GizmoHelper, GizmoViewport } from '@react-three/drei';
import { useStudio } from './store';
import { SceneMesh } from './SceneMesh';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { useSim } from '../physics/clock';

export function Viewport() {
  const objects = useStudio((s) => s.twin.objects);
  const select = useStudio((s) => s.select);
  const simulating = useSim((s) => s.status !== 'idle');

  return (
    <div className="viewport" onPointerDown={() => select(null)}>
      <Canvas shadows camera={{ position: [6, 5, 8], fov: 50 }} dpr={[1, 2]}>
        <color attach="background" args={['#0b0d14']} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 10, 5]} intensity={1.1} castShadow />
        <Grid args={[20, 20]} cellColor="#1d2333" sectionColor="#2b3550" fadeDistance={35} infiniteGrid />
        <axesHelper args={[1.5]} />
        {simulating ? (
          <PhysicsWorld />
        ) : (
          objects.filter((o) => o.visible).map((o) => <SceneMesh key={o.id} object={o} />)
        )}
        <OrbitControls makeDefault />
        <GizmoHelper alignment="bottom-right" margin={[72, 72]}>
          <GizmoViewport />
        </GizmoHelper>
      </Canvas>
    </div>
  );
}
