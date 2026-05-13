import * as THREE from 'three';
import {
  CLAW_DROP_DISTANCE,
  CLAW_LIMITS,
  CLAW_MOVE_SPEED,
  DROP_ZONE,
  MACHINE_DEPTH,
  MACHINE_HEIGHT,
  MACHINE_WIDTH,
} from './constants';
import { clamp, easeInOutCubic } from './math';

export class ClawMachine {
  public readonly root = new THREE.Group();
  public readonly frameGroup = new THREE.Group();
  public readonly clawRoot = new THREE.Group();

  private readonly cable: THREE.Mesh;
  private readonly clawHead: THREE.Group;
  private readonly fingerPivots: THREE.Group[] = [];
  private readonly grabLocalPoint = new THREE.Vector3(0, -0.42, 0);
  private readonly moveStart = new THREE.Vector3();
  private dropProgress = 0;
  private closeProgress = 0;

  constructor() {
    this.root.name = 'ClawMachine';
    this.frameGroup.name = 'MachineFrame';
    this.clawRoot.name = 'ClawRoot';

    this.root.add(this.frameGroup);
    this.root.add(this.clawRoot);
    this.createFrame();

    this.clawRoot.position.set(0, MACHINE_HEIGHT - 0.3, -0.15);
    this.cable = this.createMesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1, 12),
      new THREE.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.45 }),
      'ClawCable',
    );
    this.clawRoot.add(this.cable);

    this.clawHead = new THREE.Group();
    this.clawHead.name = 'ClawHead';
    this.clawRoot.add(this.clawHead);
    this.createClawHead();
    this.update(0);
  }

  update(_delta: number): void {
    const easedDrop = easeInOutCubic(this.dropProgress);
    const headY = -easedDrop * CLAW_DROP_DISTANCE;
    this.clawHead.position.set(0, headY, 0);

    const cableTopY = 0.22;
    const cableLength = Math.max(0.12, cableTopY - headY);
    this.cable.position.set(0, cableTopY - cableLength / 2, 0);
    this.cable.scale.set(1, cableLength, 1);

    const openAngle = 0.62;
    const closedAngle = 0.12;
    const angle = openAngle + (closedAngle - openAngle) * easeInOutCubic(this.closeProgress);
    this.fingerPivots.forEach((pivot) => {
      pivot.rotation.z = angle;
    });
  }

  move(inputX: number, inputZ: number, delta: number): void {
    const nextX = this.clawRoot.position.x + inputX * CLAW_MOVE_SPEED * delta;
    const nextZ = this.clawRoot.position.z + inputZ * CLAW_MOVE_SPEED * delta;
    this.clawRoot.position.x = clamp(nextX, CLAW_LIMITS.minX, CLAW_LIMITS.maxX);
    this.clawRoot.position.z = clamp(nextZ, CLAW_LIMITS.minZ, CLAW_LIMITS.maxZ);
  }

  setDropProgress(progress: number): void {
    this.dropProgress = clamp(progress, 0, 1);
    this.update(0);
  }

  setCloseProgress(progress: number): void {
    this.closeProgress = clamp(progress, 0, 1);
    this.update(0);
  }

  captureMoveToDropZoneStart(): void {
    this.moveStart.copy(this.clawRoot.position);
  }

  moveToDropZone(progress: number): void {
    const eased = easeInOutCubic(progress);
    this.clawRoot.position.x = THREE.MathUtils.lerp(this.moveStart.x, DROP_ZONE.x, eased);
    this.clawRoot.position.z = THREE.MathUtils.lerp(this.moveStart.z, DROP_ZONE.z, eased);
  }

  getGrabPoint(target = new THREE.Vector3()): THREE.Vector3 {
    this.root.updateMatrixWorld(true);
    target.copy(this.grabLocalPoint);
    this.clawHead.localToWorld(target);
    return target;
  }

  reset(): void {
    this.clawRoot.position.set(0, MACHINE_HEIGHT - 0.3, -0.15);
    this.moveStart.copy(this.clawRoot.position);
    this.dropProgress = 0;
    this.closeProgress = 0;
    this.update(0);
  }

  private createFrame(): void {
    const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.55 });
    const glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x8fd3ff,
      transparent: true,
      opacity: 0.18,
      roughness: 0.1,
      metalness: 0.05,
    });
    const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x2d3436, roughness: 0.65 });

    const postHalfHeight = MACHINE_HEIGHT / 2;
    const x = MACHINE_WIDTH / 2;
    const z = MACHINE_DEPTH / 2;
    const postGeometry = new THREE.BoxGeometry(0.09, MACHINE_HEIGHT, 0.09);
    for (const px of [-x, x]) {
      for (const pz of [-z, z]) {
        const post = this.createMesh(postGeometry, frameMaterial, 'FramePost');
        post.position.set(px, postHalfHeight, pz);
        this.frameGroup.add(post);
      }
    }

    this.addFrameBar(0, MACHINE_HEIGHT, -z, MACHINE_WIDTH + 0.18, 0.1, 0.1, frameMaterial, 'BackTopRail');
    this.addFrameBar(0, MACHINE_HEIGHT, z, MACHINE_WIDTH + 0.18, 0.1, 0.1, frameMaterial, 'FrontTopRail');
    this.addFrameBar(-x, MACHINE_HEIGHT, 0, 0.1, 0.1, MACHINE_DEPTH + 0.18, frameMaterial, 'LeftTopRail');
    this.addFrameBar(x, MACHINE_HEIGHT, 0, 0.1, 0.1, MACHINE_DEPTH + 0.18, frameMaterial, 'RightTopRail');
    this.addFrameBar(0, 0.08, 0, MACHINE_WIDTH + 0.24, 0.16, MACHINE_DEPTH + 0.24, darkMaterial, 'CabinetBase');

    const backGlass = this.createMesh(new THREE.BoxGeometry(MACHINE_WIDTH, 1.15, 0.025), glassMaterial, 'BackPanel');
    backGlass.position.set(0, 0.88, -z - 0.01);
    this.frameGroup.add(backGlass);

    const sideGlassGeometry = new THREE.BoxGeometry(0.025, 1.15, MACHINE_DEPTH);
    const leftGlass = this.createMesh(sideGlassGeometry, glassMaterial, 'LeftPanel');
    leftGlass.position.set(-x - 0.01, 0.88, 0);
    this.frameGroup.add(leftGlass);

    const rightGlass = this.createMesh(sideGlassGeometry, glassMaterial, 'RightPanel');
    rightGlass.position.set(x + 0.01, 0.88, 0);
    this.frameGroup.add(rightGlass);

    const chute = this.createMesh(
      new THREE.CylinderGeometry(DROP_ZONE.radius, DROP_ZONE.radius, 0.05, 32),
      new THREE.MeshStandardMaterial({ color: 0xf1c40f, roughness: 0.35 }),
      'DropZoneMarker',
    );
    chute.position.set(DROP_ZONE.x, 0.035, DROP_ZONE.z);
    this.frameGroup.add(chute);
  }

  private addFrameBar(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    material: THREE.Material,
    name: string,
  ): void {
    const bar = this.createMesh(new THREE.BoxGeometry(width, height, depth), material, name);
    bar.position.set(x, y, z);
    this.frameGroup.add(bar);
  }

  private createClawHead(): void {
    const metalMaterial = new THREE.MeshStandardMaterial({ color: 0xbdc3c7, metalness: 0.35, roughness: 0.32 });
    const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x34495e, metalness: 0.2, roughness: 0.4 });

    const head = this.createMesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 20), metalMaterial, 'Head');
    head.position.set(0, 0, 0);
    this.clawHead.add(head);

    const hub = this.createMesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), darkMaterial, 'HeadHub');
    hub.position.set(0, -0.1, 0);
    this.clawHead.add(hub);

    for (let index = 0; index < 3; index += 1) {
      const angle = (index / 3) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.name = `FingerPivot-${index}`;
      pivot.position.set(Math.cos(angle) * 0.16, -0.11, Math.sin(angle) * 0.16);
      pivot.rotation.y = -angle;

      const upper = this.createMesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), metalMaterial, `Finger-${index}`);
      upper.position.set(0.08, -0.18, 0);
      upper.rotation.z = -0.18;
      pivot.add(upper);

      const tip = this.createMesh(new THREE.BoxGeometry(0.06, 0.16, 0.05), metalMaterial, `FingerTip-${index}`);
      tip.position.set(0.14, -0.36, 0);
      tip.rotation.z = 0.48;
      pivot.add(tip);

      this.fingerPivots.push(pivot);
      this.clawHead.add(pivot);
    }
  }

  private createMesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}
