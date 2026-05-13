# Codex Prompt: Three.js + Rapier Claw Game MVP

You are implementing a browser-based 3D claw machine game MVP.

Important:

- Use vanilla Three.js, not React.
- Use `@dimforge/rapier3d-compat` directly, not `@react-three/rapier`.
- Use TypeScript.
- Use Vite.
- Implement a playable MVP, not just a visual demo.
- Make sure `npm run build` passes.

Reference repository for product behavior and inspiration:

https://github.com/best-journey/claw-game

The reference repository uses React, react-three-fiber, and react-three-rapier. Do not copy its architecture. Only use it as inspiration for:

- claw movement boundaries
- pick animation sequence
- prize spawning
- nearest-prize grab logic
- general claw game behavior

Build this project from scratch or modify the current project if already scaffolded.

---

## Product Goal

Create a 3D claw machine game where the player can move a claw over prizes, press Pick, grab a nearby prize, move it to a drop zone, release it, and see success/failure feedback.

---

## Tech Stack

Required:

- Vite
- TypeScript
- Three.js
- `@dimforge/rapier3d-compat`

Do not use:

- React
- `@react-three/fiber`
- `@react-three/rapier`
- Chakra UI
- Solana/web3 code
- backend/server code

---

## Install dependencies

If needed, install:

```bash
npm install three @dimforge/rapier3d-compat
npm install -D @types/three
```

---

## Expected file structure

Please create or refactor into this structure:

```txt
src/
  main.ts
  styles.css
  game/
    Game.ts
    constants.ts
    types.ts
    InputController.ts
    PhysicsWorld.ts
    ClawMachine.ts
    PrizeManager.ts
    UIController.ts
    math.ts
```

---

## Implementation Requirements

### 1. Scene

Implement a Three.js scene with:

- Perspective camera
- WebGLRenderer
- Ambient light
- Directional light
- Optional helper light
- A simple floor
- A simple claw machine frame made with primitive geometries
- A claw made with primitive geometries
- Multiple prize objects

The MVP must work without external GLB assets.

Use primitives first:

- boxes for machine frame
- cylinders/boxes for claw structure
- spheres or boxes for prizes

---

### 2. Rapier Physics

Use `@dimforge/rapier3d-compat`.

Initialize Rapier like this:

```ts
import RAPIER from '@dimforge/rapier3d-compat';

await RAPIER.init();
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
```

Create:

- fixed floor collider
- fixed wall colliders for the machine
- dynamic rigid bodies for prizes

Sync Rapier body transforms to Three.js meshes every frame.

Prize interface should be similar to:

```ts
export interface Prize {
  id: string;
  mesh: THREE.Object3D;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  grabbed: boolean;
  delivered: boolean;
}
```

---

### 3. Game State Machine

Implement this state type:

```ts
export type GameState =
  | 'ready'
  | 'moving'
  | 'dropping'
  | 'closing'
  | 'lifting'
  | 'movingToDropZone'
  | 'opening'
  | 'result';
```

State flow:

```txt
ready -> moving -> dropping -> closing -> lifting -> movingToDropZone -> opening -> result -> moving
```

Only allow player movement during `moving`.

---

### 4. Input

Implement keyboard controls:

- A or ArrowLeft: move claw left
- D or ArrowRight: move claw right
- W or ArrowUp: move claw forward
- S or ArrowDown: move claw backward
- Space: start pick sequence

Also implement UI buttons:

- Pick
- Reset

Optional:

- On-screen directional buttons for mobile

---

### 5. Claw Movement

The claw moves on the X/Z plane.

Use constants:

```ts
export const CLAW_LIMITS = {
  minX: -1.2,
  maxX: 1.2,
  minZ: -1.0,
  maxZ: 0.8,
};

export const CLAW_MOVE_SPEED = 1.5;
```

Clamp movement to these limits.

---

### 6. Claw Visual

Create a `ClawMachine` class that owns:

- root group
- machine frame group
- claw root group
- claw cable
- claw head
- three claw fingers

It should expose:

```ts
update(delta: number): void;
move(inputX: number, inputZ: number, delta: number): void;
setDropProgress(progress: number): void;
setCloseProgress(progress: number): void;
moveToDropZone(progress: number): void;
getGrabPoint(target?: THREE.Vector3): THREE.Vector3;
reset(): void;
```

Animation can be simple:

- dropping: lower claw head on Y
- closing: rotate fingers inward
- lifting: raise claw head
- movingToDropZone: lerp claw X/Z to drop zone
- opening: rotate fingers outward

---

### 7. Prize Manager

Create a `PrizeManager` class that:

- spawns 30 prizes
- creates Rapier dynamic bodies and colliders
- syncs meshes with physics bodies
- finds nearest prize to claw grab point
- grabs prize
- releases prize
- checks delivery success

Methods should include:

```ts
spawnPrizes(): void;
update(delta: number): void;
findNearestPrize(point: THREE.Vector3, radius: number): Prize | null;
grabNearestPrize(point: THREE.Vector3): Prize | null;
attachHeldPrizeTo(point: THREE.Vector3): void;
releaseHeldPrize(): void;
checkDelivery(): boolean;
reset(): void;
```

MVP grab logic:

- calculate distance from grab point to each prize
- pick nearest prize within `GRAB_RADIUS`
- apply probability based on distance
- if successful, set it as held prize
- while held, force body translation to claw grab point
- set linear and angular velocity to zero

Use constants:

```ts
export const GRAB_RADIUS = 0.45;
export const BASE_GRAB_CHANCE = 0.85;

export const DROP_ZONE = {
  x: -1.1,
  y: 0.3,
  z: 1.0,
  radius: 0.35,
};
```

---

### 8. UI

Create a `UIController` class or simple DOM module that displays:

- Title: Claw Game
- Score
- Attempts
- Current state
- Last result
- Pick button
- Reset button
- Keyboard hints

The UI should update whenever state, score, attempts, or result changes.

---

### 9. Game Class

Create a central `Game` class that:

- initializes Three.js
- initializes Rapier
- creates PhysicsWorld
- creates ClawMachine
- creates PrizeManager
- creates InputController
- creates UIController
- owns the animation loop
- owns the state machine
- handles pick sequence
- handles reset
- handles resize

The game loop should:

1. calculate delta
2. process input
3. update state machine
4. step physics
5. sync prizes
6. render scene

---

### 10. Animation Timing

Use constants:

```ts
export const ANIMATION_DURATIONS = {
  dropping: 1.2,
  closing: 0.5,
  lifting: 1.2,
  movingToDropZone: 1.4,
  opening: 0.5,
  result: 1.0,
};
```

Each animation state should progress from 0 to 1 using elapsed time.

---

### 11. Reset

Reset should:

- clear score and attempts
- remove existing prizes
- recreate prize bodies and meshes
- reset claw position
- set state to moving
- clear last result

---

### 12. Build Quality

Use TypeScript strictly.

Avoid `any` unless absolutely necessary.

Make sure:

- `npm run build` passes
- no TypeScript errors
- no missing imports
- no broken runtime initialization

---

### 13. Styling

Create `src/styles.css`.

Make the game fullscreen:

- canvas full viewport
- HUD overlay top-left
- controls bottom area or right side
- buttons should be usable on desktop and mobile

---

### 14. Completion Criteria

The task is complete only when:

- the app runs with `npm run dev`
- `npm run build` passes
- the scene renders
- prizes fall and collide with floor/walls
- claw moves with keyboard
- Pick button and Space trigger the pick sequence
- claw drops, closes, lifts, moves to drop zone, opens
- a nearby prize can be grabbed
- held prize follows claw
- prize is released at drop zone
- success/failure updates UI
- Reset works

---

## Development Process

Please implement incrementally:

1. Create project structure.
2. Implement constants/types/math helpers.
3. Implement PhysicsWorld.
4. Implement InputController.
5. Implement ClawMachine visual and movement.
6. Implement PrizeManager physics objects.
7. Implement UIController.
8. Implement Game state machine.
9. Wire main.ts.
10. Run build and fix all errors.
11. If possible, run a quick browser smoke test or at least verify no obvious runtime errors.

---

## Output

When done, report:

- files created/modified
- how to run
- build result
- known limitations
- next recommended improvements

Do not stop after scaffolding. Build the playable MVP.

Keep the MVP simple. Use primitive geometries first. Do not spend time on GLB assets, visual polish, or advanced physics grip. Prioritize a playable loop and passing build.
