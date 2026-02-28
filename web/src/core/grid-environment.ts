import { Action, ACTION_DELTAS, ACTION_COUNT, type Position } from "./types";

export class GridEnvironment {
  readonly size: number;
  private obstacles: Set<number>;

  constructor(size: number) {
    this.size = size;
    this.obstacles = new Set();
  }

  stateIndex(pos: Position): number {
    return pos.y * this.size + pos.x;
  }

  positionFromIndex(index: number): Position {
    return {
      x: index % this.size,
      y: Math.floor(index / this.size),
    };
  }

  get totalStates(): number {
    return this.size * this.size;
  }

  get goalPosition(): Position {
    return { x: this.size - 1, y: this.size - 1 };
  }

  get startPosition(): Position {
    return { x: 0, y: 0 };
  }

  isInBounds(pos: Position): boolean {
    return pos.x >= 0 && pos.x < this.size && pos.y >= 0 && pos.y < this.size;
  }

  isObstacle(pos: Position): boolean {
    return this.obstacles.has(this.stateIndex(pos));
  }

  isGoal(pos: Position): boolean {
    return pos.x === this.size - 1 && pos.y === this.size - 1;
  }

  isStart(pos: Position): boolean {
    return pos.x === 0 && pos.y === 0;
  }

  toggleObstacle(pos: Position): boolean {
    if (this.isStart(pos) || this.isGoal(pos)) {
      return false;
    }
    const index = this.stateIndex(pos);
    if (this.obstacles.has(index)) {
      this.obstacles.delete(index);
      return false;
    }
    this.obstacles.add(index);
    return true;
  }

  hasObstacleAt(index: number): boolean {
    return this.obstacles.has(index);
  }

  getObstacles(): Set<number> {
    return new Set(this.obstacles);
  }

  clearObstacles(): void {
    this.obstacles.clear();
  }

  /**
   * Apply an action to a position. Returns the new position,
   * or null if the move is blocked (out of bounds or obstacle).
   */
  applyAction(pos: Position, action: Action): Position | null {
    const delta = ACTION_DELTAS[action];
    const newPos: Position = { x: pos.x + delta.dx, y: pos.y + delta.dy };

    if (!this.isInBounds(newPos) || this.isObstacle(newPos)) {
      return null;
    }

    return newPos;
  }

  getValidActions(pos: Position): Action[] {
    const valid: Action[] = [];
    for (let a = 0; a < ACTION_COUNT; a++) {
      if (this.applyAction(pos, a as Action) !== null) {
        valid.push(a as Action);
      }
    }
    return valid;
  }
}
