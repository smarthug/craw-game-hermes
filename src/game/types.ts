import type { Collider, RigidBody } from '@dimforge/rapier3d-compat';
import type * as THREE from 'three';

export type GameState =
  | 'ready'
  | 'moving'
  | 'dropping'
  | 'closing'
  | 'lifting'
  | 'movingToDropZone'
  | 'opening'
  | 'result';

export interface Prize {
  id: string;
  mesh: THREE.Object3D;
  body: RigidBody;
  collider: Collider;
  grabbed: boolean;
  delivered: boolean;
}

export interface InputVector {
  x: number;
  z: number;
}

export interface GameStats {
  state: GameState;
  score: number;
  attempts: number;
  lastResult: string;
}
