export enum Action {
  UP = 0,
  RIGHT = 1,
  DOWN = 2,
  LEFT = 3,
}

export const ACTION_COUNT = 4;

export const ACTION_DELTAS: Record<Action, { dx: number; dy: number }> = {
  [Action.UP]: { dx: 0, dy: -1 },
  [Action.RIGHT]: { dx: 1, dy: 0 },
  [Action.DOWN]: { dx: 0, dy: 1 },
  [Action.LEFT]: { dx: -1, dy: 0 },
};

export interface Position {
  x: number;
  y: number;
}

export interface QConfig {
  gridSize: number;
  reward: number;
  gain: number; // learning rate (gamma)
}

export interface StepResult {
  previousPosition: Position;
  newPosition: Position;
  action: Action;
  qValueUpdated: number;
  exploiting: boolean;
  episodeComplete: boolean;
}

export const DEFAULT_CONFIG: QConfig = {
  gridSize: 6,
  reward: 100,
  gain: 0.5,
};
