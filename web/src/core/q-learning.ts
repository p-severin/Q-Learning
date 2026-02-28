import { GridEnvironment } from "./grid-environment";
import {
  Action,
  ACTION_COUNT,
  type Position,
  type QConfig,
  type StepResult,
} from "./types";

export class QLearningAgent {
  private Q: Float64Array;
  private rewardMatrix: Float64Array;
  private config: QConfig;
  private environment: GridEnvironment;
  private _position: Position;
  private _episodeCount: number;
  private _stepCount: number;
  private rng: () => number;

  constructor(
    config: QConfig,
    environment: GridEnvironment,
    rng?: () => number,
  ) {
    this.config = config;
    this.environment = environment;
    this.rng = rng ?? Math.random;

    const totalStates = environment.totalStates;

    this.Q = new Float64Array(totalStates * ACTION_COUNT);
    this.rewardMatrix = new Float64Array(totalStates);
    this.rewardMatrix[totalStates - 1] = config.reward;

    this._position = { ...environment.startPosition };
    this._episodeCount = 0;
    this._stepCount = 0;
  }

  get position(): Position {
    return { ...this._position };
  }

  get episodeCount(): number {
    return this._episodeCount;
  }

  get stepCount(): number {
    return this._stepCount;
  }

  reset(): void {
    this.Q.fill(0);
    this.rewardMatrix.fill(0);
    this.rewardMatrix[this.environment.totalStates - 1] = this.config.reward;
    this._position = { ...this.environment.startPosition };
    this._episodeCount = 0;
    this._stepCount = 0;
  }

  step(): StepResult {
    const previousPosition = { ...this._position };

    // Check if we've reached the goal — reset to start
    if (this.environment.isGoal(this._position)) {
      this._position = { ...this.environment.startPosition };
      this._episodeCount++;
      return {
        previousPosition,
        newPosition: { ...this._position },
        action: Action.UP,
        qValueUpdated: 0,
        exploiting: false,
        episodeComplete: true,
      };
    }

    const stateIdx = this.environment.stateIndex(this._position);
    const exploiting = !this.isStateUnexplored(stateIdx);

    let action: Action;
    let newPos: Position | null = null;

    if (exploiting) {
      // Exploitation: pick the best known action, with collision checking
      action = this.getBestValidAction(this._position, stateIdx);
      newPos = this.environment.applyAction(this._position, action);
    } else {
      // Exploration: random valid action
      const validActions = this.environment.getValidActions(this._position);
      if (validActions.length === 0) {
        // Stuck — no valid moves, stay in place
        return {
          previousPosition,
          newPosition: { ...this._position },
          action: Action.UP,
          qValueUpdated: 0,
          exploiting: false,
          episodeComplete: false,
        };
      }
      action =
        validActions[Math.floor(this.rng() * validActions.length)] as Action;
      newPos = this.environment.applyAction(this._position, action);
    }

    // If the move is blocked (shouldn't happen with valid action selection, but guard)
    if (newPos === null) {
      return {
        previousPosition,
        newPosition: { ...this._position },
        action,
        qValueUpdated: 0,
        exploiting,
        episodeComplete: false,
      };
    }

    // Q-value update: Q[s, a] = reward[s'] + gain * max(Q[s', :])
    const newStateIdx = this.environment.stateIndex(newPos);
    const maxNextQ = this.maxQValue(newStateIdx);
    const updatedQ =
      this.rewardMatrix[newStateIdx] + this.config.gain * maxNextQ;
    this.Q[stateIdx * ACTION_COUNT + action] = updatedQ;

    this._position = newPos;
    this._stepCount++;

    return {
      previousPosition,
      newPosition: { ...this._position },
      action,
      qValueUpdated: updatedQ,
      exploiting,
      episodeComplete: false,
    };
  }

  private isStateUnexplored(stateIdx: number): boolean {
    const base = stateIdx * ACTION_COUNT;
    return (
      this.Q[base] === 0 &&
      this.Q[base + 1] === 0 &&
      this.Q[base + 2] === 0 &&
      this.Q[base + 3] === 0
    );
  }

  private maxQValue(stateIdx: number): number {
    const base = stateIdx * ACTION_COUNT;
    return Math.max(
      this.Q[base],
      this.Q[base + 1],
      this.Q[base + 2],
      this.Q[base + 3],
    );
  }

  private getBestValidAction(pos: Position, stateIdx: number): Action {
    const base = stateIdx * ACTION_COUNT;
    const validActions = this.environment.getValidActions(pos);

    if (validActions.length === 0) {
      return Action.UP; // fallback, shouldn't happen
    }

    let bestAction = validActions[0]!;
    let bestValue = this.Q[base + bestAction];

    for (let i = 1; i < validActions.length; i++) {
      const a = validActions[i]!;
      const val = this.Q[base + a];
      if (val > bestValue) {
        bestValue = val;
        bestAction = a;
      }
    }

    return bestAction;
  }

  getQValuesAt(pos: Position): number[] {
    const base = this.environment.stateIndex(pos) * ACTION_COUNT;
    return [this.Q[base], this.Q[base + 1], this.Q[base + 2], this.Q[base + 3]];
  }

  getQMatrix(): Float64Array {
    return new Float64Array(this.Q);
  }

  /**
   * Returns the percentage of states that have at least one non-zero Q-value.
   */
  getConvergencePercent(): number {
    let explored = 0;
    for (let s = 0; s < this.environment.totalStates; s++) {
      if (!this.isStateUnexplored(s)) {
        explored++;
      }
    }
    return (explored / this.environment.totalStates) * 100;
  }
}
