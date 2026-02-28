import { Action, ACTION_COUNT, type Position } from "../core/types";
import { type GridEnvironment } from "../core/grid-environment";
import { COLORS } from "./colors";

export interface RenderState {
  gridSize: number;
  agentPos: Position;
  environment: GridEnvironment;
  qValues: Float64Array;
  showQValues: boolean;
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private cellSize: number;
  private gridSize: number;

  constructor(canvas: HTMLCanvasElement, gridSize: number) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Failed to get 2d context");
    this.ctx = ctx;
    this.gridSize = gridSize;
    this.cellSize = Math.floor(canvas.width / gridSize);
  }

  resize(canvas: HTMLCanvasElement, gridSize: number): void {
    this.gridSize = gridSize;
    this.cellSize = Math.floor(canvas.width / gridSize);
    this.ctx = canvas.getContext("2d")!;
  }

  render(state: RenderState): void {
    const { gridSize, agentPos, environment, qValues, showQValues } = state;
    const ctx = this.ctx;
    const cell = this.cellSize;

    // Clear
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, gridSize * cell, gridSize * cell);

    // Draw cells
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const pos: Position = { x, y };
        const stateIdx = environment.stateIndex(pos);
        const px = x * cell;
        const py = y * cell;

        // Determine cell color
        let color: string = COLORS.EMPTY;

        if (environment.hasObstacleAt(stateIdx)) {
          color = COLORS.OBSTACLE;
        } else if (environment.isGoal(pos)) {
          color = COLORS.GOAL;
        } else if (this.hasQValues(qValues, stateIdx)) {
          color = COLORS.VISITED;
        }

        ctx.fillStyle = color;
        ctx.fillRect(px, py, cell, cell);

        // Draw Q-value arrows if toggled on and cell has values
        if (
          showQValues &&
          !environment.hasObstacleAt(stateIdx) &&
          this.hasQValues(qValues, stateIdx)
        ) {
          this.drawQValueArrows(px, py, qValues, stateIdx);
        }

        // Grid lines
        ctx.strokeStyle = COLORS.GRID_LINE;
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, cell, cell);
      }
    }

    // Draw agent on top
    const apx = agentPos.x * cell;
    const apy = agentPos.y * cell;
    ctx.fillStyle = COLORS.AGENT;
    ctx.fillRect(apx + 2, apy + 2, cell - 4, cell - 4);
  }

  private hasQValues(qValues: Float64Array, stateIdx: number): boolean {
    const base = stateIdx * ACTION_COUNT;
    return (
      qValues[base] !== 0 ||
      qValues[base + 1] !== 0 ||
      qValues[base + 2] !== 0 ||
      qValues[base + 3] !== 0
    );
  }

  private drawQValueArrows(
    px: number,
    py: number,
    qValues: Float64Array,
    stateIdx: number,
  ): void {
    const ctx = this.ctx;
    const cell = this.cellSize;
    const cx = px + cell / 2;
    const cy = py + cell / 2;
    const base = stateIdx * ACTION_COUNT;

    // Find max Q-value for this state to normalize arrow sizes
    const values = [
      qValues[base + Action.UP],
      qValues[base + Action.RIGHT],
      qValues[base + Action.DOWN],
      qValues[base + Action.LEFT],
    ];
    const maxVal = Math.max(...values);
    if (maxVal === 0) return;

    const arrowLen = cell * 0.35;

    // Draw arrow for each direction with non-zero Q-value
    const directions: [Action, number, number][] = [
      [Action.UP, 0, -1],
      [Action.RIGHT, 1, 0],
      [Action.DOWN, 0, 1],
      [Action.LEFT, -1, 0],
    ];

    for (const [action, dx, dy] of directions) {
      const val = values[action];
      if (val === 0) continue;

      const intensity = val / maxVal;
      const len = arrowLen * Math.max(intensity, 0.3);

      ctx.strokeStyle =
        intensity > 0.7 ? COLORS.Q_ARROW : COLORS.Q_ARROW_LOW;
      ctx.lineWidth = intensity > 0.7 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + dx * len, cy + dy * len);
      ctx.stroke();

      // Arrowhead
      const headSize = 3;
      const tipX = cx + dx * len;
      const tipY = cy + dy * len;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      if (dx !== 0) {
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - dx * headSize, tipY - headSize);
        ctx.lineTo(tipX - dx * headSize, tipY + headSize);
      } else {
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - headSize, tipY - dy * headSize);
        ctx.lineTo(tipX + headSize, tipY - dy * headSize);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  pixelToGrid(pixelX: number, pixelY: number): Position | null {
    const x = Math.floor(pixelX / this.cellSize);
    const y = Math.floor(pixelY / this.cellSize);
    if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) {
      return null;
    }
    return { x, y };
  }
}
