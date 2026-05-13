# Execution Spec: Three.js + Rapier Claw Game MVP

## Metadata
- Source: deep-interview
- Profile: standard
- Context type: greenfield
- Final ambiguity: 8%
- Threshold: 20%
- Context snapshot: `.omx/context/threejs-rapier-claw-game-mvp-20260512T204859Z.md`
- Transcript: `.omx/interviews/threejs-rapier-claw-game-mvp-20260512T204859Z.md`

## Intent
Build a simple, playable browser-based 3D claw machine MVP using vanilla Three.js and Rapier, proving the full gameplay loop rather than producing a polished visual demo.

## Desired Outcome
A Vite + TypeScript app where players move a claw over physics prizes, trigger a pick sequence, potentially grab a nearby prize, carry it to a drop zone, release it, and receive success/failure UI feedback.

## In Scope
- Greenfield Vite/TypeScript project scaffold if missing.
- Vanilla Three.js scene, renderer, camera, lights, floor, primitive machine frame, primitive claw, primitive prizes.
- Direct `@dimforge/rapier3d-compat` physics initialization and world stepping.
- Fixed floor/wall colliders and dynamic prize rigid bodies/colliders.
- State machine: `ready`, `moving`, `dropping`, `closing`, `lifting`, `movingToDropZone`, `opening`, `result`.
- Keyboard controls and Pick/Reset UI buttons.
- Clamped X/Z claw movement.
- Distance/probability-based nearest prize grab logic.
- Held prize follows claw grab point; release at drop zone; score/attempts/result UI updates.
- Reset clears score/attempts/result and respawns prizes.
- `npm run build` must pass.

## Out of Scope / Non-goals
- React, `@react-three/fiber`, `@react-three/rapier`, Chakra UI.
- Solana/web3 or backend/server code.
- External GLB/model assets.
- Visual polish beyond a usable fullscreen HUD and primitive scene.
- Advanced physically accurate claw grip or complex mobile controls.
- Close architectural copying from the reference repository.

## Decision Boundaries
OMX may decide all small implementation details required to ship a simple playable MVP, including primitive shapes/colors, exact HUD layout, physics tuning, random spawn distribution, animation easing, and modest code organization refinements, as long as the stated stack, file structure, behavior, and build criteria are preserved.

## Constraints
- Use Vite, TypeScript, Three.js, and `@dimforge/rapier3d-compat` directly.
- Use strict TypeScript and avoid `any` unless unavoidable.
- Prefer reliable gameplay and passing build over visual realism, mobile polish, advanced physics, or exact reference fidelity.

## Testable Acceptance Criteria
- `npm run build` passes.
- App can be launched with `npm run dev`.
- Scene renders with floor, frame, claw, and multiple prizes.
- Prizes fall/collide with floor/walls.
- Claw moves via keyboard within limits.
- Pick button and Space trigger pick sequence.
- Claw drops, closes, lifts, moves to drop zone, opens, and returns to moving/result flow.
- A nearby prize can be grabbed probabilistically and follows the claw while held.
- Prize releases at drop zone; score/attempts/result update.
- Reset works.

## Pressure-pass Findings
When gameplay/build reliability conflicts with polish or reference fidelity, choose the reliable playable MVP.
