import { COLORS } from "../rendering/colors";

export interface ControlCallbacks {
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
  onSpeedChange: (ms: number) => void;
  onGridSizeChange: (size: number) => void;
  onRewardChange: (reward: number) => void;
  onGainChange: (gain: number) => void;
  onToggleQValues: (show: boolean) => void;
}

export class Controls {
  private container: HTMLElement;
  private callbacks: ControlCallbacks;
  private speedLabel: HTMLSpanElement | null = null;

  constructor(container: HTMLElement, callbacks: ControlCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
  }

  render(): HTMLElement {
    const panel = document.createElement("div");
    panel.style.cssText = `
      display: flex; flex-wrap: wrap; gap: 12px; align-items: center;
      padding: 12px 16px; background: ${COLORS.CONTROLS_BG};
      border-radius: 8px; margin-bottom: 12px; font-size: 14px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;

    // Buttons
    const btnGroup = document.createElement("div");
    btnGroup.style.cssText = "display: flex; gap: 6px;";

    const startBtn = this.createButton("Start", COLORS.BUTTON, () =>
      this.callbacks.onStart(),
    );
    const stopBtn = this.createButton("Stop", COLORS.BUTTON_STOP, () =>
      this.callbacks.onStop(),
    );
    const resetBtn = this.createButton("Reset", COLORS.BUTTON_RESET, () =>
      this.callbacks.onReset(),
    );

    btnGroup.append(startBtn, stopBtn, resetBtn);
    panel.appendChild(btnGroup);

    // Speed slider
    const speedGroup = this.createSliderGroup(
      "Speed",
      1,
      500,
      50,
      (val) => {
        // Invert: slider left = slow (high ms), slider right = fast (low ms)
        const ms = 501 - val;
        if (this.speedLabel) this.speedLabel.textContent = `${ms}ms`;
        this.callbacks.onSpeedChange(ms);
      },
    );
    this.speedLabel = speedGroup.querySelector(
      "[data-label]",
    ) as HTMLSpanElement;
    if (this.speedLabel) this.speedLabel.textContent = "451ms";
    panel.appendChild(speedGroup);

    // Grid size
    const sizeGroup = this.createSelectGroup(
      "Grid",
      [3, 4, 5, 6, 7, 8, 10, 12],
      6,
      (val) => this.callbacks.onGridSizeChange(val),
    );
    panel.appendChild(sizeGroup);

    // Reward
    const rewardGroup = this.createNumberGroup("Reward", 100, 1, 1000, (val) =>
      this.callbacks.onRewardChange(val),
    );
    panel.appendChild(rewardGroup);

    // Gain (learning rate)
    const gainGroup = this.createNumberGroup(
      "Gain",
      0.5,
      0.01,
      1,
      (val) => this.callbacks.onGainChange(val),
      0.05,
    );
    panel.appendChild(gainGroup);

    // Q-value toggle
    const qToggle = this.createCheckbox("Show Q-values", false, (checked) =>
      this.callbacks.onToggleQValues(checked),
    );
    panel.appendChild(qToggle);

    this.container.appendChild(panel);
    return panel;
  }

  private createButton(
    text: string,
    color: string,
    onClick: () => void,
  ): HTMLButtonElement {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.style.cssText = `
      padding: 6px 16px; border: none; border-radius: 4px;
      background: ${color}; color: white; cursor: pointer;
      font-size: 13px; font-weight: 500;
    `;
    btn.addEventListener("click", onClick);
    return btn;
  }

  private createSliderGroup(
    label: string,
    min: number,
    max: number,
    defaultVal: number,
    onChange: (val: number) => void,
  ): HTMLElement {
    const group = document.createElement("div");
    group.style.cssText = "display: flex; align-items: center; gap: 6px;";

    const lbl = document.createElement("span");
    lbl.textContent = label;
    lbl.style.cssText = `color: ${COLORS.TEXT}; font-size: 13px;`;

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = String(min);
    slider.max = String(max);
    slider.value = String(defaultVal);
    slider.style.cssText = "width: 80px;";
    slider.addEventListener("input", () => onChange(Number(slider.value)));

    const valSpan = document.createElement("span");
    valSpan.setAttribute("data-label", "true");
    valSpan.style.cssText = `color: ${COLORS.TEXT}; font-size: 12px; min-width: 40px;`;

    group.append(lbl, slider, valSpan);
    return group;
  }

  private createSelectGroup(
    label: string,
    options: number[],
    defaultVal: number,
    onChange: (val: number) => void,
  ): HTMLElement {
    const group = document.createElement("div");
    group.style.cssText = "display: flex; align-items: center; gap: 6px;";

    const lbl = document.createElement("span");
    lbl.textContent = label;
    lbl.style.cssText = `color: ${COLORS.TEXT}; font-size: 13px;`;

    const select = document.createElement("select");
    select.style.cssText =
      "padding: 3px 6px; border: 1px solid #d1d5db; border-radius: 4px; font-size: 13px;";
    for (const opt of options) {
      const el = document.createElement("option");
      el.value = String(opt);
      el.textContent = `${opt}x${opt}`;
      if (opt === defaultVal) el.selected = true;
      select.appendChild(el);
    }
    select.addEventListener("change", () =>
      onChange(Number(select.value)),
    );

    group.append(lbl, select);
    return group;
  }

  private createNumberGroup(
    label: string,
    defaultVal: number,
    min: number,
    max: number,
    onChange: (val: number) => void,
    step?: number,
  ): HTMLElement {
    const group = document.createElement("div");
    group.style.cssText = "display: flex; align-items: center; gap: 6px;";

    const lbl = document.createElement("span");
    lbl.textContent = label;
    lbl.style.cssText = `color: ${COLORS.TEXT}; font-size: 13px;`;

    const input = document.createElement("input");
    input.type = "number";
    input.min = String(min);
    input.max = String(max);
    input.value = String(defaultVal);
    if (step !== undefined) input.step = String(step);
    input.style.cssText =
      "width: 60px; padding: 3px 6px; border: 1px solid #d1d5db; border-radius: 4px; font-size: 13px;";
    input.addEventListener("change", () => onChange(Number(input.value)));

    group.append(lbl, input);
    return group;
  }

  private createCheckbox(
    label: string,
    defaultVal: boolean,
    onChange: (checked: boolean) => void,
  ): HTMLElement {
    const group = document.createElement("label");
    group.style.cssText = `
      display: flex; align-items: center; gap: 4px; cursor: pointer;
      color: ${COLORS.TEXT}; font-size: 13px;
    `;

    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = defaultVal;
    input.addEventListener("change", () => onChange(input.checked));

    const span = document.createElement("span");
    span.textContent = label;

    group.append(input, span);
    return group;
  }
}
