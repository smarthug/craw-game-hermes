# Context Snapshot: Three.js Rapier Claw Game MVP

- Task statement: Implement a browser-based 3D claw machine game MVP in this repository using vanilla Three.js, TypeScript, Vite, and `@dimforge/rapier3d-compat`.
- Desired outcome: A playable MVP where the player moves a claw, starts a pick sequence, grabs a nearby physics prize, moves it to a drop zone, releases it, and gets success/failure feedback.
- Stated solution: Create/refactor into `src/main.ts`, `src/styles.css`, and `src/game/*` modules; implement scene, Rapier physics, state machine, input, claw visuals, prize manager, UI, reset, and build validation.
- Probable intent hypothesis: The user wants a functional local prototype, not a polished asset-heavy demo, and wants architecture to avoid React/R3F while borrowing behavior ideas from the reference repository.
- Known facts/evidence: Current repository appears effectively greenfield: no `package.json`, no `src/`, no Vite scaffold found at initial inspection; top-level contains `.omx/` and `doc/` only. The provided request includes detailed acceptance criteria and explicit tech constraints.
- Constraints: Use Vite, TypeScript, Three.js, `@dimforge/rapier3d-compat`; do not use React, R3F, react-three-rapier, Chakra UI, Solana/web3, backend/server code; `npm run build` must pass.
- Unknowns/open questions: Whether the explicit spec should be treated as final with agent-owned choices for all simple implementation details; whether any existing docs in `doc/` should constrain the MVP.
- Decision-boundary unknowns: How much visual/UX deviation is acceptable; whether dependency installation/scaffolding is fully authorized if the repo is empty.
- Likely codebase touchpoints: `package.json`, `index.html`, `tsconfig*.json`, `vite.config.ts`, `src/main.ts`, `src/styles.css`, `src/game/*.ts`.
- Prompt-safe initial-context summary status: not_needed.
