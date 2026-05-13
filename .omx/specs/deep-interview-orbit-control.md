# Execution Spec: Add OrbitControls

## Metadata
- Source: deep-interview
- Profile: standard
- Context type: brownfield
- Final ambiguity: 7%
- Threshold: 20%
- Context snapshot: `.omx/context/orbit-control-20260512T210908Z.md`
- Transcript: `.omx/interviews/orbit-control-20260512T210908Z.md`

## Intent
Add simple camera orbit/zoom interaction to make the 3D claw machine easier to inspect while preserving the playable MVP controls.

## Desired Outcome
The player/developer can rotate and zoom the camera around the claw machine using mouse/touch controls. Existing keyboard claw movement, Space/Pick, Reset, state machine, and gameplay remain working.

## In Scope
- Add Three.js `OrbitControls` from the installed `three` package examples.
- Configure always-on constrained controls:
  - damping enabled
  - no panning
  - limited min/max zoom distance
  - limited vertical angle to avoid awkward underside views
  - target centered on the claw machine
- Update controls in the animation loop.
- Dispose controls during game disposal.
- Run `npm run build`.

## Out of Scope / Non-goals
- New package dependency.
- UI redesign.
- Camera mode toggles.
- Complex interaction mode switching.
- Changes to keyboard/gameplay input behavior.

## Decision Boundaries
OMX may choose sensible OrbitControls values for target, damping, zoom, and angle limits as long as build passes and gameplay controls remain intact.

## Constraints
- Keep the change small and localized, preferably `src/game/Game.ts` only.
- Preserve TypeScript strictness and existing playable MVP behavior.

## Testable Acceptance Criteria
- `npm run build` passes.
- `src/game/Game.ts` imports and configures `OrbitControls`.
- Animation loop calls `controls.update()`.
- Keyboard claw controls still run through `InputController` without being replaced.
- Pick/Reset/gameplay code paths are not removed.

## Pressure-pass Findings
If camera dragging creates minor interaction tradeoffs, prefer simple camera inspection convenience while preserving keyboard/Pick gameplay; do not add extra toggles or mode switching for this pass.
