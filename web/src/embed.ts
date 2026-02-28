import { App } from "./ui/app";
import type { QConfig } from "./core/types";

/**
 * Embeddable Q-Learning Visualization.
 *
 * Usage:
 *   <div data-q-learning data-size="6" data-reward="100" data-gain="0.5"></div>
 *   <script src="q-learning-viz.js"></script>
 */

function init(): void {
  const containers = document.querySelectorAll<HTMLElement>("[data-q-learning]");
  containers.forEach((container) => {
    const config: Partial<QConfig> = {};

    const size = container.dataset.size;
    if (size) config.gridSize = parseInt(size, 10);

    const reward = container.dataset.reward;
    if (reward) config.reward = parseFloat(reward);

    const gain = container.dataset.gain;
    if (gain) config.gain = parseFloat(gain);

    new App(container, config);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

export { App } from "./ui/app";
export { QLearningAgent } from "./core/q-learning";
export { GridEnvironment } from "./core/grid-environment";
export type { QConfig, StepResult, Position } from "./core/types";
export { Action } from "./core/types";
