import { describe, it, expect } from "vitest";
import { GridEnvironment } from "../grid-environment";
import { Action } from "../types";

describe("GridEnvironment", () => {
  it("initializes with correct size", () => {
    const env = new GridEnvironment(6);
    expect(env.size).toBe(6);
    expect(env.totalStates).toBe(36);
  });

  describe("stateIndex / positionFromIndex", () => {
    it("converts position to index correctly", () => {
      const env = new GridEnvironment(6);
      expect(env.stateIndex({ x: 0, y: 0 })).toBe(0);
      expect(env.stateIndex({ x: 5, y: 5 })).toBe(35);
      expect(env.stateIndex({ x: 3, y: 2 })).toBe(15); // 2*6 + 3
    });

    it("converts index to position correctly", () => {
      const env = new GridEnvironment(6);
      expect(env.positionFromIndex(0)).toEqual({ x: 0, y: 0 });
      expect(env.positionFromIndex(35)).toEqual({ x: 5, y: 5 });
      expect(env.positionFromIndex(15)).toEqual({ x: 3, y: 2 });
    });

    it("stateIndex and positionFromIndex are inverses", () => {
      const env = new GridEnvironment(6);
      for (let i = 0; i < 36; i++) {
        const pos = env.positionFromIndex(i);
        expect(env.stateIndex(pos)).toBe(i);
      }
    });
  });

  describe("isInBounds", () => {
    const env = new GridEnvironment(6);

    it("returns true for valid positions", () => {
      expect(env.isInBounds({ x: 0, y: 0 })).toBe(true);
      expect(env.isInBounds({ x: 5, y: 5 })).toBe(true);
      expect(env.isInBounds({ x: 3, y: 3 })).toBe(true);
    });

    it("returns false for negative coordinates", () => {
      expect(env.isInBounds({ x: -1, y: 0 })).toBe(false);
      expect(env.isInBounds({ x: 0, y: -1 })).toBe(false);
    });

    it("returns false for coordinates >= size", () => {
      expect(env.isInBounds({ x: 6, y: 0 })).toBe(false);
      expect(env.isInBounds({ x: 0, y: 6 })).toBe(false);
    });
  });

  describe("obstacles", () => {
    it("toggleObstacle adds and removes obstacles", () => {
      const env = new GridEnvironment(6);
      const pos = { x: 3, y: 3 };

      expect(env.isObstacle(pos)).toBe(false);

      // Add obstacle
      const added = env.toggleObstacle(pos);
      expect(added).toBe(true);
      expect(env.isObstacle(pos)).toBe(true);

      // Remove obstacle
      const removed = env.toggleObstacle(pos);
      expect(removed).toBe(false);
      expect(env.isObstacle(pos)).toBe(false);
    });

    it("cannot place obstacle on start position", () => {
      const env = new GridEnvironment(6);
      const result = env.toggleObstacle({ x: 0, y: 0 });
      expect(result).toBe(false);
      expect(env.isObstacle({ x: 0, y: 0 })).toBe(false);
    });

    it("cannot place obstacle on goal position", () => {
      const env = new GridEnvironment(6);
      const result = env.toggleObstacle({ x: 5, y: 5 });
      expect(result).toBe(false);
      expect(env.isObstacle({ x: 5, y: 5 })).toBe(false);
    });

    it("clearObstacles removes all obstacles", () => {
      const env = new GridEnvironment(6);
      env.toggleObstacle({ x: 1, y: 1 });
      env.toggleObstacle({ x: 2, y: 2 });
      expect(env.getObstacles().size).toBe(2);

      env.clearObstacles();
      expect(env.getObstacles().size).toBe(0);
    });
  });

  describe("applyAction", () => {
    const env = new GridEnvironment(6);

    it("moves up correctly", () => {
      expect(env.applyAction({ x: 2, y: 2 }, Action.UP)).toEqual({
        x: 2,
        y: 1,
      });
    });

    it("moves right correctly", () => {
      expect(env.applyAction({ x: 2, y: 2 }, Action.RIGHT)).toEqual({
        x: 3,
        y: 2,
      });
    });

    it("moves down correctly", () => {
      expect(env.applyAction({ x: 2, y: 2 }, Action.DOWN)).toEqual({
        x: 2,
        y: 3,
      });
    });

    it("moves left correctly", () => {
      expect(env.applyAction({ x: 2, y: 2 }, Action.LEFT)).toEqual({
        x: 1,
        y: 2,
      });
    });

    it("returns null when moving out of bounds", () => {
      expect(env.applyAction({ x: 0, y: 0 }, Action.UP)).toBeNull();
      expect(env.applyAction({ x: 0, y: 0 }, Action.LEFT)).toBeNull();
      expect(env.applyAction({ x: 5, y: 5 }, Action.DOWN)).toBeNull();
      expect(env.applyAction({ x: 5, y: 5 }, Action.RIGHT)).toBeNull();
    });

    it("returns null when moving into an obstacle", () => {
      const envWithObstacle = new GridEnvironment(6);
      envWithObstacle.toggleObstacle({ x: 2, y: 1 });
      expect(
        envWithObstacle.applyAction({ x: 2, y: 2 }, Action.UP),
      ).toBeNull();
    });
  });

  describe("getValidActions", () => {
    it("returns all 4 actions for center cell", () => {
      const env = new GridEnvironment(6);
      const actions = env.getValidActions({ x: 3, y: 3 });
      expect(actions).toEqual([
        Action.UP,
        Action.RIGHT,
        Action.DOWN,
        Action.LEFT,
      ]);
    });

    it("excludes out-of-bounds directions for corner cell", () => {
      const env = new GridEnvironment(6);
      const actions = env.getValidActions({ x: 0, y: 0 });
      expect(actions).toEqual([Action.RIGHT, Action.DOWN]);
    });

    it("excludes obstacle directions", () => {
      const env = new GridEnvironment(6);
      env.toggleObstacle({ x: 3, y: 2 });
      const actions = env.getValidActions({ x: 3, y: 3 });
      expect(actions).not.toContain(Action.UP);
      expect(actions).toContain(Action.RIGHT);
      expect(actions).toContain(Action.DOWN);
      expect(actions).toContain(Action.LEFT);
    });
  });

  describe("goal and start", () => {
    const env = new GridEnvironment(6);

    it("identifies goal position", () => {
      expect(env.isGoal({ x: 5, y: 5 })).toBe(true);
      expect(env.isGoal({ x: 0, y: 0 })).toBe(false);
    });

    it("identifies start position", () => {
      expect(env.isStart({ x: 0, y: 0 })).toBe(true);
      expect(env.isStart({ x: 5, y: 5 })).toBe(false);
    });

    it("goalPosition returns correct value", () => {
      expect(env.goalPosition).toEqual({ x: 5, y: 5 });
    });

    it("startPosition returns correct value", () => {
      expect(env.startPosition).toEqual({ x: 0, y: 0 });
    });
  });
});
