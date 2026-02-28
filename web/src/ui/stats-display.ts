import { COLORS } from "../rendering/colors";

export interface StatsData {
  episode: number;
  totalSteps: number;
  convergencePercent: number;
  exploiting: boolean;
}

export class StatsDisplay {
  private container: HTMLElement;
  private episodeEl: HTMLSpanElement;
  private stepsEl: HTMLSpanElement;
  private convergenceEl: HTMLSpanElement;
  private modeEl: HTMLSpanElement;

  constructor(container: HTMLElement) {
    this.container = container;

    const panel = document.createElement("div");
    panel.style.cssText = `
      display: flex; gap: 20px; padding: 8px 16px;
      font-size: 13px; color: ${COLORS.TEXT};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;

    this.episodeEl = this.createStat(panel, "Episodes");
    this.stepsEl = this.createStat(panel, "Steps");
    this.convergenceEl = this.createStat(panel, "Explored");
    this.modeEl = this.createStat(panel, "Mode");

    this.container.appendChild(panel);
  }

  private createStat(parent: HTMLElement, label: string): HTMLSpanElement {
    const group = document.createElement("span");
    group.innerHTML = `<strong>${label}:</strong> `;
    const val = document.createElement("span");
    val.textContent = "0";
    group.appendChild(val);
    parent.appendChild(group);
    return val;
  }

  update(data: StatsData): void {
    this.episodeEl.textContent = String(data.episode);
    this.stepsEl.textContent = String(data.totalSteps);
    this.convergenceEl.textContent = `${data.convergencePercent.toFixed(1)}%`;
    this.modeEl.textContent = data.exploiting ? "Exploiting" : "Exploring";
    this.modeEl.style.color = data.exploiting ? "#16a34a" : "#2563eb";
  }
}
