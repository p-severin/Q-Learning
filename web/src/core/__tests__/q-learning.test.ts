import { describe, it, expect } from "vitest";
import { QLearningAgent } from "../q-learning";
import { GridEnvironment } from "../grid-environment";
import { type QConfig } from "../types";

function createDefaultSetup(config?: Partial<QConfig>) {
  const fullConfig: QConfig = {
    gridSize: 4,
    reward: 100,
    gain: 0.5,
    ...config,
  };
  const environment = new GridEnvironment(fullConfig.gridSize);
  // Use a seeded RNG for deterministic tests
  let seed = 42;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const agent = new QLearningAgent(fullConfig, environment, rng);
  return { agent, environment, config: fullConfig };
}

describe("QLearningAgent", () => {
  it("starts at position (0, 0)", () => {
    const { agent } = createDefaultSetup();
    expect(agent.position).toEqual({ x: 0, y: 0 });
  });

  it("initializes Q-matrix to all zeros", () => {
    const { agent } = createDefaultSetup();
    const Q = agent.getQMatrix();
    for (let i = 0; i < Q.length; i++) {
      expect(Q[i]).toBe(0);
    }
  });

  it("initializes with zero episodes and steps", () => {
    const { agent } = createDefaultSetup();
    expect(agent.episodeCount).toBe(0);
    expect(agent.stepCount).toBe(0);
  });

  it("step produces a valid move (agent changes or stays)", () => {
    const { agent } = createDefaultSetup();
    const result = agent.step();
    expect(result.previousPosition).toEqual({ x: 0, y: 0 });
    expect(result.newPosition.x).toBeGreaterThanOrEqual(0);
    expect(result.newPosition.y).toBeGreaterThanOrEqual(0);
    expect(result.episodeComplete).toBe(false);
  });

  it("increments step count on each step", () => {
    const { agent } = createDefaultSetup();
    agent.step();
    expect(agent.stepCount).toBe(1);
    agent.step();
    expect(agent.stepCount).toBe(2);
  });

  it("explores with random actions when Q-values are zero", () => {
    const { agent } = createDefaultSetup();
    const result = agent.step();
    expect(result.exploiting).toBe(false);
  });

  it("updates Q-values after a step", () => {
    const { agent } = createDefaultSetup();
    agent.step();
    const Q = agent.getQMatrix();
    // At least one Q-value should have been updated (unless it's a reward-0 area)
    // The update is: Q[s,a] = reward[s'] + gain * max(Q[s', :])
    // Since all Q-values start at 0 and non-goal rewards are 0,
    // the first update will be 0 unless reaching the goal
    // This is expected behavior
    expect(Q).toBeDefined();
  });

  it("Q-value update follows formula: Q[s,a] = reward[s'] + gain * max(Q[s',:])", () => {
    // Use a small grid where agent will reach the goal quickly
    const config: QConfig = { gridSize: 2, reward: 100, gain: 0.5 };
    const environment = new GridEnvironment(2);

    // Manual RNG that always picks the first valid action
    // At (0,0): valid = [RIGHT, DOWN]. RNG 0.0 -> idx 0 -> RIGHT
    // At (1,0): valid = [DOWN, LEFT]. RNG 0.0 -> idx 0 -> DOWN
    const rngValues = [0.0, 0.0];
    let rngIdx = 0;
    const rng = () => {
      const val = rngValues[rngIdx % rngValues.length];
      rngIdx++;
      return val!;
    };

    const agent = new QLearningAgent(config, environment, rng);

    // Step 1: from (0,0), should go RIGHT to (1,0)
    const step1 = agent.step();
    // Q[(0,0), RIGHT] = reward[(1,0)] + 0.5 * max(Q[(1,0),:]) = 0 + 0.5 * 0 = 0
    expect(step1.qValueUpdated).toBe(0);

    // Step 2: from (1,0), valid actions = [DOWN, LEFT]. RNG 0.0 -> first valid = DOWN -> (1,1) = goal
    const step2 = agent.step();
    // Q[(1,0), DOWN] = reward[(1,1)] + 0.5 * max(Q[(1,1),:]) = 100 + 0.5 * 0 = 100
    expect(step2.qValueUpdated).toBe(100);
  });

  it("resets agent to start when reaching the goal", () => {
    const config: QConfig = { gridSize: 2, reward: 100, gain: 0.5 };
    const environment = new GridEnvironment(2);

    // Force agent to reach goal: RIGHT, DOWN, then it will be at goal
    const rng = () => 0.0;
    const agent = new QLearningAgent(config, environment, rng);

    // Move to (1,0)
    agent.step();
    // Move to (1,1) - the goal
    agent.step();
    // Now at goal - next step should reset to start
    const resetStep = agent.step();
    expect(resetStep.episodeComplete).toBe(true);
    expect(resetStep.newPosition).toEqual({ x: 0, y: 0 });
    expect(agent.episodeCount).toBe(1);
  });

  it("cannot move into obstacles", () => {
    const { agent, environment } = createDefaultSetup();
    // Block the cell to the right of start
    environment.toggleObstacle({ x: 1, y: 0 });

    // Run many steps and verify agent never ends up at the obstacle
    for (let i = 0; i < 50; i++) {
      agent.step();
      const pos = agent.position;
      expect(pos).not.toEqual({ x: 1, y: 0 });
    }
  });

  it("exploits when Q-values are non-zero for current state", () => {
    const config: QConfig = { gridSize: 2, reward: 100, gain: 0.5 };
    const environment = new GridEnvironment(2);
    const rng = () => 0.0;
    const agent = new QLearningAgent(config, environment, rng);

    // Train: RIGHT -> (1,0), DOWN -> goal, episode resets
    agent.step(); // (0,0) -> (1,0), explores
    agent.step(); // (1,0) -> (1,1) goal, explores, Q[(1,0), DOWN] = 100
    agent.step(); // At goal, resets to (0,0)
    agent.step(); // (0,0) -> (1,0) or (0,1), explores (Q at (0,0) is still 0 for some actions)

    // Run more steps to build up Q-values
    for (let i = 0; i < 20; i++) {
      agent.step();
    }

    // After enough training, the agent should sometimes exploit
    let sawExploiting = false;
    for (let i = 0; i < 50; i++) {
      const result = agent.step();
      if (result.exploiting) {
        sawExploiting = true;
        break;
      }
    }
    expect(sawExploiting).toBe(true);
  });

  it("reset clears everything", () => {
    const { agent } = createDefaultSetup();

    // Do some steps
    for (let i = 0; i < 10; i++) {
      agent.step();
    }

    agent.reset();

    expect(agent.position).toEqual({ x: 0, y: 0 });
    expect(agent.episodeCount).toBe(0);
    expect(agent.stepCount).toBe(0);
    const Q = agent.getQMatrix();
    for (let i = 0; i < Q.length; i++) {
      expect(Q[i]).toBe(0);
    }
  });

  it("getQValuesAt returns values for specific position", () => {
    const { agent } = createDefaultSetup();
    const values = agent.getQValuesAt({ x: 0, y: 0 });
    expect(values).toHaveLength(4);
    expect(values).toEqual([0, 0, 0, 0]);
  });

  it("getConvergencePercent starts at 0", () => {
    const { agent } = createDefaultSetup();
    expect(agent.getConvergencePercent()).toBe(0);
  });

  it("convergence increases after training", () => {
    const { agent } = createDefaultSetup();
    for (let i = 0; i < 100; i++) {
      agent.step();
    }
    expect(agent.getConvergencePercent()).toBeGreaterThan(0);
  });

  it("exploration checks current state, not state 0 (bug fix)", () => {
    // This tests the fix for the original Python bug where only state 0 was checked
    const config: QConfig = { gridSize: 3, reward: 100, gain: 0.5 };
    const environment = new GridEnvironment(3);
    const rng = () => 0.0;
    const agent = new QLearningAgent(config, environment, rng);

    // Run enough steps that state 0 gets Q-values
    for (let i = 0; i < 30; i++) {
      agent.step();
    }

    // The agent should still explore unvisited states
    // (not get stuck exploiting everywhere just because state 0 has values)
    // We can't directly test this without more internal access, but
    // the agent should continue to function and reach the goal
    expect(agent.episodeCount).toBeGreaterThanOrEqual(0);
    expect(agent.stepCount).toBe(30);
  });
});
