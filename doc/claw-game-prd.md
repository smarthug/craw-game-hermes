# Three.js + Rapier Claw Game PRD

## 1. 제품 개요

### 제품명

Claw Game MVP

### 목표

Three.js와 `@dimforge/rapier3d-compat`를 사용해서 브라우저에서 동작하는 3D 클로 머신 게임 MVP를 구현한다.

사용자는 조이스틱 또는 키보드로 claw를 좌우/앞뒤로 움직이고, Pick 버튼을 눌러 claw를 내린 뒤 상품을 집어 배출구로 옮긴다.

### 참고 소스

Reference repository:

https://github.com/best-journey/claw-game

참고 repo는 React, `@react-three/fiber`, `@react-three/rapier` 기반이지만, 이번 프로젝트는 React 없이 vanilla Three.js + Dimforge Rapier 직접 사용 방식으로 구현한다.

참고 repo에서 가져올 아이디어:

- claw movement boundaries
- pick animation sequence
- prize/ball spawning
- nearest-prize grab logic
- general claw game behavior

그대로 가져오지 말아야 할 것:

- React architecture
- `@react-three/fiber`
- `@react-three/rapier`
- Chakra UI
- Solana wallet/web3 code

---

## 2. 기술 스택

### 필수

- Vite
- TypeScript
- Three.js
- `@dimforge/rapier3d-compat`
- GLTFLoader optional support

### 선택

- CSS 기반 HUD
- Pointer/touch input
- Keyboard input
- OrbitControls는 개발 편의용으로만 사용 가능

---

## 3. 대상 플랫폼

### 1차 대상

- Desktop browser
- Chrome
- Safari
- Edge

### 2차 대상

- Mobile browser
- iOS Safari
- Android Chrome

---

## 4. 핵심 사용자 경험

1. 사용자가 게임 화면에 진입한다.
2. 3D claw machine이 보인다.
3. 여러 개의 prize가 머신 내부에 쌓여 있다.
4. 사용자는 claw를 X/Z 평면에서 움직일 수 있다.
5. Pick 버튼을 누르면 claw가 아래로 내려간다.
6. claw가 닫힌다.
7. claw 근처에 prize가 있으면 일정 확률 또는 조건에 따라 잡힌다.
8. claw가 위로 올라간다.
9. claw가 배출구 위치로 이동한다.
10. claw가 열리고 prize를 떨어뜨린다.
11. prize가 배출구에 도달하면 성공 처리한다.
12. 성공/실패 결과와 점수를 UI에 표시한다.

---

## 5. MVP 범위

### 반드시 구현

- Three.js scene 초기화
- camera, renderer, lights 설정
- Rapier physics world 초기화
- fixed floor collider
- claw machine static collider/walls
- prize dynamic rigid bodies
- claw movement
- keyboard input
- onscreen controls or buttons
- Pick button
- claw state machine
- dropping animation
- closing animation
- lifting animation
- moving to drop zone animation
- opening animation
- prize grab 판정
- grabbed prize follow 로직
- prize release 로직
- score/result UI
- reset/restart 기능

### MVP에서 제외

- 결제
- wallet
- NFT
- server backend
- leaderboard
- multiplayer
- 실제 claw finger physics 기반 완전 물리 grip
- 계정 시스템
- 저장 기능

---

## 6. 게임 상태 머신

다음 상태를 구현한다.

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

상태 흐름:

```txt
ready -> moving -> dropping -> closing -> lifting -> movingToDropZone -> opening -> result -> moving
```

### 상태 설명

#### ready

게임이 로드되고 사용자의 입력을 기다리는 상태.

#### moving

사용자가 claw를 X/Z 방향으로 이동할 수 있는 상태.

#### dropping

Pick 버튼을 누른 후 claw가 아래로 내려가는 상태.

#### closing

claw arms가 닫히는 상태. 이 시점에 prize grab 판정을 수행한다.

#### lifting

claw가 위로 올라가는 상태. 잡힌 prize가 있으면 claw 아래에 따라붙는다.

#### movingToDropZone

claw가 배출구 위치로 이동하는 상태.

#### opening

claw arms가 열리고 잡힌 prize를 release한다.

#### result

성공/실패 여부를 UI에 표시한다. 이후 다시 moving 상태로 돌아간다.

---

## 7. 조작 방식

### Keyboard

- ArrowLeft 또는 A: claw left
- ArrowRight 또는 D: claw right
- ArrowUp 또는 W: claw forward
- ArrowDown 또는 S: claw backward
- Space: pick

### UI Controls

- Pick button
- Reset button
- Optional: mobile directional pad

---

## 8. 물리 구현 요구사항

### Rapier World

- Gravity: `{ x: 0, y: -9.81, z: 0 }`
- Fixed timestep 또는 delta 기반 world step을 안정적으로 관리한다.
- Three.js mesh와 Rapier rigid body transform을 매 프레임 sync한다.

### Prize

각 prize는 다음을 가진다.

```ts
interface Prize {
  id: string;
  mesh: THREE.Object3D;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  grabbed: boolean;
  delivered: boolean;
}
```

MVP에서는 prize를 sphere 또는 box로 구현해도 된다.

초기 구현은 GLB 모델이 없어도 Three.js primitive geometry로 동작해야 한다.

예:

- sphere prize
- capsule prize
- box prize

이후 GLB asset을 연결할 수 있게 구조화한다.

### Floor

- Fixed rigid body
- Cuboid collider

### Machine Walls

- Fixed colliders
- prize가 머신 밖으로 튀어나가지 않도록 좌우/뒤/앞 벽 collider를 둔다.
- 배출구 쪽은 별도 drop zone collider 또는 trigger 영역을 둔다.

---

## 9. Claw 구현 요구사항

### Claw Position

claw는 X/Z 평면에서 이동한다.

예상 이동 제한값:

```ts
const CLAW_LIMITS = {
  minX: -1.2,
  maxX: 1.2,
  minZ: -1.0,
  maxZ: 0.8,
};
```

### Claw Movement

- moving 상태에서만 이동 가능
- velocity 기반 이동
- frame delta를 고려해서 부드럽게 이동
- 제한 범위 밖으로 나가지 않음

### Claw Animation

MVP에서는 실제 bone animation이 아니라 group transform으로 구현한다.

- clawRoot: X/Z 이동 담당
- clawCable: scale.y 또는 position.y로 줄 길이 표현
- clawHead: Y 이동 담당
- clawFingerLeft, clawFingerRight, clawFingerBack: rotation으로 열림/닫힘 표현

---

## 10. Prize Grab 판정

MVP에서는 실제 claw collider로 잡는 것이 아니라 게임적 판정으로 구현한다.

### 판정 방식

closing 상태가 시작되거나 완료되는 시점에 다음 로직을 실행한다.

1. claw grab point 위치를 구한다.
2. 모든 prize와 grab point 사이의 거리를 계산한다.
3. 가장 가까운 prize를 찾는다.
4. 거리가 grab radius 안이면 잡기 성공 후보로 본다.
5. 성공 확률을 적용한다.
6. 성공하면 해당 prize를 heldPrize로 설정한다.

예시:

```ts
const GRAB_RADIUS = 0.45;
const BASE_GRAB_CHANCE = 0.85;
```

거리 기반 확률:

```ts
const chance = BASE_GRAB_CHANCE * (1 - distance / GRAB_RADIUS);
```

### 잡힌 prize 처리

잡힌 prize는 lifting, movingToDropZone 상태 동안 claw 아래에 따라붙는다.

구현 방식:

- rigid body translation을 claw grab point로 강제 이동
- linear velocity 0
- angular velocity 0
- gravity 영향 최소화 또는 setTranslation 방식으로 override

release 시:

- heldPrize = null
- gravity/velocity 정상화
- 아래 방향 velocity를 약간 부여 가능

---

## 11. Drop Zone / 성공 조건

### Drop Zone

배출구 위치를 다음처럼 정의한다.

```ts
const DROP_ZONE = {
  x: -1.1,
  y: 0.3,
  z: 1.0,
  radius: 0.35,
};
```

### 성공 판정

release 이후 prize가 drop zone 근처에 도달하면 성공 처리한다.

MVP에서는 위치 기반 판정으로 단순하게 구현한다. 이후 sensor collider로 개선 가능하게 구조화한다.

---

## 12. UI 요구사항

화면에 다음 정보를 표시한다.

- Title: Claw Game
- Current state
- Score
- Attempts
- Last result: Success / Fail
- Pick button
- Reset button
- Keyboard hint

예시:

```txt
Claw Game
Score: 0
Attempts: 0
State: moving
[Pick]
[Reset]
Move: WASD / Arrow Keys
Pick: Space
```

---

## 13. Asset 요구사항

### MVP

GLB asset 없이도 동작해야 한다.

기본 primitive:

- machine frame: boxes
- claw: cylinders/boxes
- prizes: spheres
- floor: box

### Optional GLB

참고 repo의 public assets를 참고할 수 있다.

단, 라이선스가 불명확하면 프로젝트에 직접 포함하지 말고, placeholder primitive로 먼저 구현한다.

추후 `/public/models` 아래에 다음 파일을 둘 수 있게 구조화한다.

```txt
public/
  models/
    clawMachine.glb
    claw.glb
    prize.glb
```

---

## 14. 코드 구조 요구사항

권장 파일 구조:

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

### 각 파일 책임

#### `main.ts`

- app bootstrap
- `Game` 생성
- animation loop 시작

#### `Game.ts`

- scene, camera, renderer, physics, managers 연결
- main update loop
- state machine 관리

#### `constants.ts`

- movement speed
- gravity
- claw limits
- animation durations
- grab radius
- drop zone values

#### `types.ts`

- GameState
- Prize
- InputState
- GameResult

#### `InputController.ts`

- keyboard input
- pointer/touch input if implemented
- current input state 제공

#### `PhysicsWorld.ts`

- Rapier init
- world 생성
- collider/body helper
- step 함수

#### `ClawMachine.ts`

- claw visual mesh 생성
- claw transform 관리
- claw animation methods
- getGrabPoint 함수

#### `PrizeManager.ts`

- prize 생성
- prize physics sync
- nearest prize search
- grab/release handling
- delivery check

#### `UIController.ts`

- HUD DOM 생성
- button event handling
- score/state/result update

#### `math.ts`

- clamp
- lerp
- distance
- vector helper

---

## 15. 품질 요구사항

### TypeScript

- `any` 사용 최소화
- strict mode에서 빌드 가능해야 함
- public method와 주요 interface 타입 명시

### 성능

- 60fps 목표
- prize 30개까지 안정적으로 동작
- 불필요한 object allocation 최소화

### 유지보수성

- state machine이 명확해야 함
- physics sync 코드가 분리되어야 함
- constants는 하드코딩하지 말고 `constants.ts`에 둔다.

---

## 16. 완료 조건

아래 조건을 모두 만족하면 MVP 완료로 본다.

- `npm install` 성공
- `npm run dev`로 게임 실행 가능
- `npm run build` 성공
- 화면에 3D claw machine이 표시됨
- prize들이 물리적으로 바닥에 쌓임
- keyboard로 claw 이동 가능
- Pick 버튼 또는 Space로 pick sequence 실행 가능
- claw가 내려가고, 닫히고, 올라가고, 배출구로 이동하고, 열림
- 가까운 prize를 잡을 수 있음
- 잡힌 prize가 claw를 따라 이동함
- 배출구에서 release됨
- 성공/실패 결과가 UI에 표시됨
- Reset으로 게임 초기화 가능

---

## 17. 구현 우선순위

### Phase 1: Project setup

- Vite TypeScript 프로젝트 생성
- Three.js scene 표시
- render loop 구현

### Phase 2: Physics

- Rapier init
- floor collider
- prize rigid bodies
- mesh-body sync

### Phase 3: Claw

- claw visual 생성
- movement input
- movement bounds

### Phase 4: State machine

- pick sequence
- animation timing
- state transition

### Phase 5: Grab/release

- nearest prize 판정
- held prize follow
- release
- drop zone success check

### Phase 6: UI polish

- score
- attempts
- result
- reset
- instructions

---

## 18. 비목표

이번 MVP에서는 다음을 하지 않는다.

- React 도입
- Web3 도입
- server backend 도입
- 계정/로그인 도입
- 실제 claw finger collider 기반 완전 물리 grip
- 복잡한 GLB animation system
- 모바일 최적화 완성
- 결제/코인 시스템
