# Execution Spec: Floor physics naturalness

## Metadata
- Source: deep-interview
- Profile: standard
- Context type: brownfield
- Final ambiguity: 7%
- Threshold: 20%
- Context snapshot: `.omx/context/floor-physics-naturalness-20260512T211644Z.md`
- Transcript: `.omx/interviews/floor-physics-naturalness-20260512T211644Z.md`

## Intent
Make the claw machine floor/tray look physically credible and make existing physics boundaries visible to the player.

## Desired Outcome
The scene should no longer feel like prizes are colliding with invisible or fake floor boundaries. The visible floor/tray should correspond to the current Rapier floor and wall/lip colliders.

## Code Evidence
- A fixed Rapier floor body already exists and is aligned with the visible floor top surface at `y=0`.
- Current unnaturalness is likely because side/back/front colliders are invisible or not represented as an obvious tray, and the grid helper can make the floor feel like a debug plane.

## In Scope
- Update floor/tray visuals to match existing collider dimensions more naturally.
- Add visible low side/back/front lip or basin pieces where fixed colliders exist.
- Remove or reduce the grid/helper if it makes the floor look fake.
- Preserve current gameplay, controls, scoring, claw behavior, and existing physics unless a tiny alignment correction is necessary.
- Run `npm run build`.

## Out of Scope / Non-goals
- Core gameplay redesign.
- Advanced art assets or GLB models.
- New dependencies.
- Full physics debug overlay.
- Large refactor of physics architecture.

## Decision Boundaries
OMX may choose simple primitive geometry/materials/colors for a natural tray, including visible walls/lip that correspond to current fixed colliders, as long as TypeScript/build pass and gameplay is preserved.

## Testable Acceptance Criteria
- `npm run build` passes.
- Visible floor remains aligned to the Rapier floor top around `y=0`.
- Existing side/back/front lip colliders are visually represented by tray/basin geometry.
- Grid/helper no longer makes the floor appear like an unnatural debug surface.
- Claw movement, Pick/Reset, prize physics, and OrbitControls remain intact.

## Pressure-pass Findings
Prefer visually obvious physics boundaries — floor basin plus side/back/front lip matching colliders — over keeping the original flat/minimal floor look.
