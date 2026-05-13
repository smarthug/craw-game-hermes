import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { BASE_GRAB_CHANCE, DROP_ZONE, GRAB_RADIUS, PRIZE_COUNT } from './constants';
import { distanceXZ, randomBetween } from './math';
import type { Prize } from './types';

const PRIZE_COLORS = [0xff6b6b, 0x48dbfb, 0x1dd1a1, 0xfeca57, 0x5f27cd, 0xff9ff3];

export class PrizeManager {
  private readonly prizes: Prize[] = [];
  private heldPrize: Prize | null = null;
  private lastReleasedPrize: Prize | null = null;
  private readonly heldTarget = new THREE.Vector3();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly world: RAPIER.World,
  ) {}

  spawnPrizes(): void {
    for (let index = 0; index < PRIZE_COUNT; index += 1) {
      const radius = randomBetween(0.08, 0.13);
      const isSphere = Math.random() > 0.35;
      const color = PRIZE_COLORS[index % PRIZE_COLORS.length];
      const material = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05 });
      const mesh = isSphere
        ? new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), material)
        : new THREE.Mesh(new THREE.BoxGeometry(radius * 1.7, radius * 1.7, radius * 1.7), material);

      mesh.name = `Prize-${index}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const x = randomBetween(-1.05, 1.05);
      const y = randomBetween(0.55, 1.85);
      const z = randomBetween(-0.95, 0.55);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setLinvel(randomBetween(-0.1, 0.1), 0, randomBetween(-0.1, 0.1))
        .setAngularDamping(0.6)
        .setLinearDamping(0.05);
      const body = this.world.createRigidBody(bodyDesc);
      const colliderDesc = isSphere
        ? RAPIER.ColliderDesc.ball(radius)
        : RAPIER.ColliderDesc.cuboid(radius * 0.85, radius * 0.85, radius * 0.85);
      colliderDesc.setDensity(0.55).setFriction(0.85).setRestitution(0.2);
      const collider = this.world.createCollider(colliderDesc, body);

      this.prizes.push({
        id: `prize-${index}`,
        mesh,
        body,
        collider,
        grabbed: false,
        delivered: false,
      });
    }
  }

  update(_delta: number): void {
    if (this.heldPrize) {
      this.forceHeldPrizeToTarget();
    }

    for (const prize of this.prizes) {
      const translation = prize.body.translation();
      const rotation = prize.body.rotation();
      prize.mesh.position.set(translation.x, translation.y, translation.z);
      prize.mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      prize.mesh.visible = !prize.delivered;
    }
  }

  findNearestPrize(point: THREE.Vector3, radius: number): Prize | null {
    let nearest: Prize | null = null;
    let nearestDistance = radius;

    for (const prize of this.prizes) {
      if (prize.grabbed || prize.delivered) {
        continue;
      }

      const translation = prize.body.translation();
      const prizePoint = new THREE.Vector3(translation.x, translation.y, translation.z);
      const distance = point.distanceTo(prizePoint);
      if (distance <= nearestDistance) {
        nearest = prize;
        nearestDistance = distance;
      }
    }

    return nearest;
  }

  grabNearestPrize(point: THREE.Vector3): Prize | null {
    const nearest = this.findNearestPrize(point, GRAB_RADIUS);
    if (!nearest) {
      this.heldPrize = null;
      return null;
    }

    const translation = nearest.body.translation();
    const prizePoint = new THREE.Vector3(translation.x, translation.y, translation.z);
    const distance = point.distanceTo(prizePoint);
    const distanceFactor = Math.max(0.15, 1 - (distance / GRAB_RADIUS) * 0.55);
    const chance = BASE_GRAB_CHANCE * distanceFactor;

    if (Math.random() > chance) {
      this.heldPrize = null;
      return null;
    }

    nearest.grabbed = true;
    nearest.body.setGravityScale(0, true);
    nearest.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    nearest.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.heldPrize = nearest;
    this.lastReleasedPrize = null;
    this.attachHeldPrizeTo(point);
    return nearest;
  }

  attachHeldPrizeTo(point: THREE.Vector3): void {
    this.heldTarget.copy(point);
    this.forceHeldPrizeToTarget();
  }

  releaseHeldPrize(): void {
    if (!this.heldPrize) {
      this.lastReleasedPrize = null;
      return;
    }

    this.heldPrize.grabbed = false;
    this.heldPrize.body.setGravityScale(1, true);
    this.heldPrize.body.setLinvel({ x: 0, y: -0.35, z: 0 }, true);
    this.heldPrize.body.setAngvel({ x: randomBetween(-0.2, 0.2), y: randomBetween(-0.2, 0.2), z: randomBetween(-0.2, 0.2) }, true);
    this.lastReleasedPrize = this.heldPrize;
    this.heldPrize = null;
  }

  checkDelivery(): boolean {
    if (!this.lastReleasedPrize || this.lastReleasedPrize.delivered) {
      return false;
    }

    const translation = this.lastReleasedPrize.body.translation();
    const prizePoint = new THREE.Vector3(translation.x, translation.y, translation.z);
    const dropPoint = new THREE.Vector3(DROP_ZONE.x, DROP_ZONE.y, DROP_ZONE.z);
    const delivered = distanceXZ(prizePoint, dropPoint) <= DROP_ZONE.radius;

    if (delivered) {
      this.lastReleasedPrize.delivered = true;
      this.lastReleasedPrize.mesh.visible = false;
    }

    return delivered;
  }

  reset(): void {
    this.heldPrize = null;
    this.lastReleasedPrize = null;
    for (const prize of this.prizes) {
      this.scene.remove(prize.mesh);
      this.world.removeRigidBody(prize.body);
    }
    this.prizes.length = 0;
    this.spawnPrizes();
  }

  private forceHeldPrizeToTarget(): void {
    if (!this.heldPrize) {
      return;
    }

    this.heldPrize.body.setTranslation(
      { x: this.heldTarget.x, y: this.heldTarget.y, z: this.heldTarget.z },
      true,
    );
    this.heldPrize.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.heldPrize.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
}
