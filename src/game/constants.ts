export const CLAW_LIMITS = {
  minX: -1.2,
  maxX: 1.2,
  minZ: -1.0,
  maxZ: 0.8,
} as const;

export const CLAW_MOVE_SPEED = 1.5;

export const GRAB_RADIUS = 0.45;
export const BASE_GRAB_CHANCE = 0.85;

export const DROP_ZONE = {
  x: -1.1,
  y: 0.3,
  z: 1.0,
  radius: 0.35,
} as const;

export const ANIMATION_DURATIONS = {
  dropping: 1.2,
  closing: 0.5,
  lifting: 1.2,
  movingToDropZone: 1.4,
  opening: 0.5,
  result: 1.0,
} as const;

export const PRIZE_COUNT = 30;
export const CLAW_DROP_DISTANCE = 1.75;
export const MACHINE_WIDTH = 3.1;
export const MACHINE_DEPTH = 2.8;
export const MACHINE_HEIGHT = 2.8;
export const FLOOR_Y = 0;
