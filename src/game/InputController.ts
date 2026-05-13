import type { InputVector } from './types';

const KEY_TO_DIRECTION: Record<string, InputVector> = {
  ArrowLeft: { x: -1, z: 0 },
  KeyA: { x: -1, z: 0 },
  ArrowRight: { x: 1, z: 0 },
  KeyD: { x: 1, z: 0 },
  ArrowUp: { x: 0, z: -1 },
  KeyW: { x: 0, z: -1 },
  ArrowDown: { x: 0, z: 1 },
  KeyS: { x: 0, z: 1 },
};

export class InputController {
  private readonly pressedKeys = new Set<string>();
  private pickRequested = false;

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.clear);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.clear);
  }

  getMovementVector(): InputVector {
    const vector: InputVector = { x: 0, z: 0 };

    for (const key of this.pressedKeys) {
      const direction = KEY_TO_DIRECTION[key];
      if (direction) {
        vector.x += direction.x;
        vector.z += direction.z;
      }
    }

    const length = Math.hypot(vector.x, vector.z);
    if (length > 1) {
      vector.x /= length;
      vector.z /= length;
    }

    return vector;
  }

  requestPick(): void {
    this.pickRequested = true;
  }

  consumePickRequest(): boolean {
    const requested = this.pickRequested;
    this.pickRequested = false;
    return requested;
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Space') {
      event.preventDefault();
      this.pickRequested = true;
      return;
    }

    if (event.code in KEY_TO_DIRECTION) {
      event.preventDefault();
      this.pressedKeys.add(event.code);
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private readonly clear = (): void => {
    this.pressedKeys.clear();
    this.pickRequested = false;
  };
}
