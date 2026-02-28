import { App } from "./ui/app";

const container = document.getElementById("q-learning-app");
if (container) {
  new App(container);
}

export { App } from "./ui/app";
export { QLearningAgent } from "./core/q-learning";
export { GridEnvironment } from "./core/grid-environment";
export type { QConfig, StepResult, Position } from "./core/types";
export { Action } from "./core/types";
