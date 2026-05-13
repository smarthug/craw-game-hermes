import RAPIER from '@dimforge/rapier3d-compat';
import { FLOOR_Y } from './constants';

export class PhysicsWorld {
  public readonly world: RAPIER.World;

  private constructor(world: RAPIER.World) {
    this.world = world;
    this.createMachineColliders();
  }

  static async create(): Promise<PhysicsWorld> {
    await RAPIER.init();
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    return new PhysicsWorld(world);
  }

  step(delta: number): void {
    this.world.timestep = Math.min(delta, 1 / 30);
    this.world.step();
  }

  private createMachineColliders(): void {
    this.createFixedCuboid('floor', 1.7, 0.06, 1.55, 0, FLOOR_Y - 0.06, 0);
    this.createFixedCuboid('left-wall', 0.06, 0.55, 1.45, -1.55, 0.55, 0);
    this.createFixedCuboid('right-wall', 0.06, 0.55, 1.45, 1.55, 0.55, 0);
    this.createFixedCuboid('back-wall', 1.55, 0.55, 0.06, 0, 0.55, -1.35);
    this.createFixedCuboid('front-lip', 1.55, 0.25, 0.06, 0, 0.25, 1.15);
  }

  private createFixedCuboid(
    name: string,
    halfX: number,
    halfY: number,
    halfZ: number,
    x: number,
    y: number,
    z: number,
  ): void {
    const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z);
    const body = this.world.createRigidBody(bodyDesc);
    const colliderDesc = RAPIER.ColliderDesc.cuboid(halfX, halfY, halfZ)
      .setFriction(0.9)
      .setRestitution(0.15);
    const collider = this.world.createCollider(colliderDesc, body);
    collider.setActiveEvents(0);
    void name;
  }
}
