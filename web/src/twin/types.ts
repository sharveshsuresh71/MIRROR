export type PrimitiveKind = 'cube' | 'sphere' | 'cylinder' | 'plane';
export type BodyType = 'dynamic' | 'fixed' | 'kinematic';

export interface Vec3 { x: number; y: number; z: number }

export interface SceneObject {
  id: string;
  name: string;
  kind: PrimitiveKind;
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  color: string;
  visible: boolean;
  physics: {
    body: BodyType;
    mass: number;
    friction: number;
    restitution: number;
  };
}

export interface Twin {
  id: string;
  name: string;
  objects: SceneObject[];
  version: number;
  createdAt: string;
  updatedAt: string;
}
