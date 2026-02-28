import { GridEnvironment } from "../core/grid-environment";
import { QLearningAgent } from "../core/q-learning";
import { type QConfig, DEFAULT_CONFIG } from "../core/types";
import { CanvasRenderer } from "../rendering/canvas-renderer";
import { Controls } from "./controls";
import { StatsDisplay, type StatsData } from "./stats-display";

export class App {
  private agent: QLearningAgent;
  private environment: GridEnvironment;
  private renderer: CanvasRenderer;
  private stats: StatsDisplay;
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private intervalMs = 451;
  private config: QConfig;
  private showQValues = false;
  private lastExploiting = false;

  constructor(container: HTMLElement, config?: Partial<QConfig>) {
    this.container = container;
    this.config = { ...DEFAULT_CONFIG, ...config };

    // Build DOM
    container.innerHTML = "";
    container.style.cssText =
      "display: flex; flex-direction: column; align-items: center;";

    // Title
    const title = document.createElement("h2");
    title.textContent = "Q-Learning Visualization";
    title.style.cssText =
      "margin: 0 0 12px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b;";
    container.appendChild(title);

    // Controls
    const controlsContainer = document.createElement("div");
    controlsContainer.style.cssText = "width: 100%; max-width: 640px;";
    container.appendChild(controlsContainer);

    const controls = new Controls(controlsContainer, {
      onStart: () => this.start(),
      onStop: () => this.stop(),
      onReset: () => this.reset(),
      onSpeedChange: (ms) => this.setSpeed(ms),
      onGridSizeChange: (size) => this.changeGridSize(size),
      onRewardChange: (reward) => {
        this.config.reward = reward;
        this.reset();
      },
      onGainChange: (gain) => {
        this.config.gain = gain;
        this.reset();
      },
      onToggleQValues: (show) => {
        this.showQValues = show;
        this.renderFrame();
      },
    });
    controls.render();

    // Canvas
    this.canvas = document.createElement("canvas");
    const canvasSize = Math.min(480, container.clientWidth || 480);
    this.canvas.width = canvasSize;
    this.canvas.height = canvasSize;
    this.canvas.style.cssText =
      "border: 1px solid #d1d5db; border-radius: 4px; cursor: pointer;";
    container.appendChild(this.canvas);

    // Stats
    const statsContainer = document.createElement("div");
    statsContainer.style.cssText = "width: 100%; max-width: 640px;";
    container.appendChild(statsContainer);
    this.stats = new StatsDisplay(statsContainer);

    // Hint
    const hint = document.createElement("div");
    hint.textContent =
      "Click on the grid to place/remove obstacles. Press Space to start/stop, R to reset.";
    hint.style.cssText =
      "font-size: 12px; color: #9ca3af; margin-top: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;";
    container.appendChild(hint);

    // Initialize core
    this.environment = new GridEnvironment(this.config.gridSize);
    this.agent = new QLearningAgent(this.config, this.environment);
    this.renderer = new CanvasRenderer(this.canvas, this.config.gridSize);

    // Canvas click handler for obstacles
    this.canvas.addEventListener("click", (e) => this.handleCanvasClick(e));

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => this.handleKeyDown(e));

    // Initial render
    this.renderFrame();
  }

  start(): void {
    if (this.intervalId !== null) return;
    this.intervalId = setInterval(() => this.step(), this.intervalMs);
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  reset(): void {
    this.stop();
    this.environment.clearObstacles();
    this.agent = new QLearningAgent(this.config, this.environment);
    this.lastExploiting = false;
    this.renderFrame();
    this.updateStats();
  }

  private step(): void {
    const result = this.agent.step();
    this.lastExploiting = result.exploiting;
    this.renderFrame();
    this.updateStats();
  }

  private renderFrame(): void {
    this.renderer.render({
      gridSize: this.config.gridSize,
      agentPos: this.agent.position,
      environment: this.environment,
      qValues: this.agent.getQMatrix(),
      showQValues: this.showQValues,
    });
  }

  private updateStats(): void {
    const data: StatsData = {
      episode: this.agent.episodeCount,
      totalSteps: this.agent.stepCount,
      convergencePercent: this.agent.getConvergencePercent(),
      exploiting: this.lastExploiting,
    };
    this.stats.update(data);
  }

  private setSpeed(ms: number): void {
    this.intervalMs = ms;
    if (this.intervalId !== null) {
      this.stop();
      this.start();
    }
  }

  private changeGridSize(size: number): void {
    this.config.gridSize = size;
    this.environment = new GridEnvironment(size);
    this.agent = new QLearningAgent(this.config, this.environment);
    this.renderer.resize(this.canvas, size);
    this.lastExploiting = false;
    this.renderFrame();
    this.updateStats();
  }

  private handleCanvasClick(e: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const pixelX = (e.clientX - rect.left) * scaleX;
    const pixelY = (e.clientY - rect.top) * scaleY;

    const pos = this.renderer.pixelToGrid(pixelX, pixelY);
    if (pos) {
      this.environment.toggleObstacle(pos);
      this.renderFrame();
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      if (this.intervalId !== null) {
        this.stop();
      } else {
        this.start();
      }
    } else if (e.code === "KeyR") {
      this.reset();
    }
  }

  destroy(): void {
    this.stop();
    document.removeEventListener("keydown", (e) => this.handleKeyDown(e));
    this.container.innerHTML = "";
  }
}
