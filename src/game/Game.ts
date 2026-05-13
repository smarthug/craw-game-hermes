import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ANIMATION_DURATIONS } from './constants';
import { ClawMachine } from './ClawMachine';
import { InputController } from './InputController';
import { PhysicsWorld } from './PhysicsWorld';
import { PrizeManager } from './PrizeManager';
import { UIController } from './UIController';
import { clamp01 } from './math';
import type { GameState, GameStats } from './types';

export class Game {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
  private readonly renderer = new THREE.WebGLRenderer({ antialias: true });
  private readonly controls = new OrbitControls(this.camera, this.renderer.domElement);
  private readonly clawMachine = new ClawMachine();
  private readonly input = new InputController();
  private readonly prizeManager: PrizeManager;
  private readonly ui: UIController;
  private readonly scratchGrabPoint = new THREE.Vector3();

  private state: GameState = 'ready';
  private score = 0;
  private attempts = 0;
  private lastResult = '';
  private animationElapsed = 0;
  private lastFrameTime = performance.now();
  private animationFrameId = 0;
  private hasPrizeThisAttempt = false;
  private releasedDuringOpening = false;

  private constructor(
    private readonly parent: HTMLElement,
    private readonly physics: PhysicsWorld,
  ) {
    this.prizeManager = new PrizeManager(this.scene, this.physics.world);
    this.ui = new UIController(
      this.parent,
      () => this.startPickSequence(),
      () => this.reset(),
    );

    this.configureRenderer();
    this.configureScene();
    this.prizeManager.spawnPrizes();
    this.transitionTo('moving');
    window.addEventListener('resize', this.handleResize);
  }

  static async create(parent: HTMLElement): Promise<Game> {
    const physics = await PhysicsWorld.create();
    const game = new Game(parent, physics);
    game.start();
    return game;
  }

  private start(): void {
    this.lastFrameTime = performance.now();
    this.animationFrameId = window.requestAnimationFrame(this.loop);
  }

  private readonly loop = (time: number): void => {
    const delta = Math.min((time - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = time;

    this.processInput(delta);
    this.updateState(delta);
    this.physics.step(delta);
    this.prizeManager.update(delta);
    this.clawMachine.update(delta);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    this.animationFrameId = window.requestAnimationFrame(this.loop);
  };

  private processInput(delta: number): void {
    if (this.input.consumePickRequest()) {
      this.startPickSequence();
    }

    if (this.state !== 'moving') {
      return;
    }

    const movement = this.input.getMovementVector();
    this.clawMachine.move(movement.x, movement.z, delta);
  }

  private startPickSequence(): void {
    if (this.state !== 'moving') {
      return;
    }

    this.attempts += 1;
    this.hasPrizeThisAttempt = false;
    this.releasedDuringOpening = false;
    this.lastResult = 'Picking...';
    this.transitionTo('dropping');
  }

  private updateState(delta: number): void {
    if (this.state === 'moving') {
      return;
    }

    this.animationElapsed += delta;

    switch (this.state) {
      case 'ready':
        this.transitionTo('moving');
        break;
      case 'dropping':
        this.updateDropping();
        break;
      case 'closing':
        this.updateClosing();
        break;
      case 'lifting':
        this.updateLifting();
        break;
      case 'movingToDropZone':
        this.updateMovingToDropZone();
        break;
      case 'opening':
        this.updateOpening();
        break;
      case 'result':
        this.updateResult();
        break;
    }
  }

  private updateDropping(): void {
    const progress = this.progressFor('dropping');
    this.clawMachine.setDropProgress(progress);
    if (progress >= 1) {
      this.transitionTo('closing');
    }
  }

  private updateClosing(): void {
    const progress = this.progressFor('closing');
    this.clawMachine.setCloseProgress(progress);
    if (progress >= 1) {
      const grabbed = this.prizeManager.grabNearestPrize(this.clawMachine.getGrabPoint(this.scratchGrabPoint));
      this.hasPrizeThisAttempt = grabbed !== null;
      this.lastResult = grabbed ? 'Grabbed! Carrying to drop zone...' : 'Missed. No prize was close enough.';
      this.transitionTo('lifting');
    }
  }

  private updateLifting(): void {
    const progress = this.progressFor('lifting');
    this.clawMachine.setDropProgress(1 - progress);
    this.attachHeldPrizeToClaw();
    if (progress >= 1) {
      this.transitionTo('movingToDropZone');
    }
  }

  private updateMovingToDropZone(): void {
    const progress = this.progressFor('movingToDropZone');
    this.clawMachine.moveToDropZone(progress);
    this.attachHeldPrizeToClaw();
    if (progress >= 1) {
      this.transitionTo('opening');
    }
  }

  private updateOpening(): void {
    const progress = this.progressFor('opening');
    this.clawMachine.setCloseProgress(1 - progress);

    if (!this.releasedDuringOpening && progress >= 0.25) {
      this.prizeManager.releaseHeldPrize();
      this.releasedDuringOpening = true;
    }

    if (!this.releasedDuringOpening) {
      this.attachHeldPrizeToClaw();
    }

    if (progress >= 1) {
      const delivered = this.prizeManager.checkDelivery();
      if (delivered) {
        this.score += 1;
        this.lastResult = 'Success! Prize delivered.';
      } else if (this.hasPrizeThisAttempt) {
        this.lastResult = 'Dropped outside the prize chute. Try again.';
      } else {
        this.lastResult = 'No prize captured. Try again.';
      }
      this.transitionTo('result');
    }
  }

  private updateResult(): void {
    const progress = this.progressFor('result');
    if (progress >= 1) {
      this.transitionTo('moving');
    }
  }

  private attachHeldPrizeToClaw(): void {
    this.prizeManager.attachHeldPrizeTo(this.clawMachine.getGrabPoint(this.scratchGrabPoint));
  }

  private progressFor(state: keyof typeof ANIMATION_DURATIONS): number {
    return clamp01(this.animationElapsed / ANIMATION_DURATIONS[state]);
  }

  private transitionTo(nextState: GameState): void {
    this.state = nextState;
    this.animationElapsed = 0;

    if (nextState === 'movingToDropZone') {
      this.clawMachine.captureMoveToDropZoneStart();
    }

    if (nextState === 'opening') {
      this.releasedDuringOpening = false;
    }

    if (nextState === 'moving') {
      this.clawMachine.setDropProgress(0);
      this.clawMachine.setCloseProgress(0);
    }

    this.updateUI();
  }

  private reset(): void {
    this.score = 0;
    this.attempts = 0;
    this.lastResult = '';
    this.hasPrizeThisAttempt = false;
    this.releasedDuringOpening = false;
    this.clawMachine.reset();
    this.prizeManager.reset();
    this.transitionTo('moving');
  }

  private updateUI(): void {
    const stats: GameStats = {
      state: this.state,
      score: this.score,
      attempts: this.attempts,
      lastResult: this.lastResult,
    };
    this.ui.update(stats);
  }

  private configureRenderer(): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.parent.appendChild(this.renderer.domElement);
  }

  private configureScene(): void {
    this.scene.background = new THREE.Color(0x101827);
    this.camera.position.set(3.2, 2.7, 3.6);
    this.camera.lookAt(0, 0.85, 0);
    this.configureOrbitControls();

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const directional = new THREE.DirectionalLight(0xffffff, 1.2);
    directional.position.set(2.5, 4.5, 3.5);
    directional.castShadow = true;
    directional.shadow.mapSize.set(1024, 1024);
    this.scene.add(directional);

    const helperLight = new THREE.PointLight(0x7dd3fc, 0.8, 7);
    helperLight.position.set(-2.2, 2.2, 2.2);
    this.scene.add(helperLight);

    this.createVisibleTray();

    this.scene.add(this.clawMachine.root);
  }

  private createVisibleTray(): void {
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x263447,
      roughness: 0.78,
      metalness: 0.05,
    });
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0x5b6f86,
      roughness: 0.5,
      metalness: 0.08,
      transparent: true,
      opacity: 0.72,
    });
    const lipMaterial = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.68,
      metalness: 0.08,
    });

    this.addTrayMesh('PhysicsFloorVisual', 3.4, 0.12, 3.1, 0, -0.06, 0, floorMaterial);
    this.addTrayMesh('LeftColliderWallVisual', 0.12, 1.1, 2.9, -1.55, 0.55, 0, wallMaterial);
    this.addTrayMesh('RightColliderWallVisual', 0.12, 1.1, 2.9, 1.55, 0.55, 0, wallMaterial);
    this.addTrayMesh('BackColliderWallVisual', 3.1, 1.1, 0.12, 0, 0.55, -1.35, wallMaterial);
    this.addTrayMesh('FrontLipColliderVisual', 3.1, 0.5, 0.12, 0, 0.25, 1.15, lipMaterial);
  }

  private addTrayMesh(
    name: string,
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
  ): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private configureOrbitControls(): void {
    this.controls.target.set(0, 0.85, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 6.5;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.update();
  }

  private readonly handleResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  dispose(): void {
    window.cancelAnimationFrame(this.animationFrameId);
    window.removeEventListener('resize', this.handleResize);
    this.input.dispose();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
