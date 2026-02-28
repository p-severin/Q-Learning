# Q-Learning Visualization

A graphical visualization of the Q-Learning algorithm, available as both a Python desktop app (tkinter) and a web-embeddable widget (TypeScript/Canvas).

## Overview

This application demonstrates Q-Learning, a model-free reinforcement learning algorithm, by visualizing an agent finding the optimal path from the top-left corner to the bottom-right corner of a grid. Users can interact with the environment by placing obstacles that the agent must learn to avoid.

## Features

- Interactive grid environment (configurable size)
- Visual representation of the Q-Learning process
- Place/remove obstacles by clicking on squares
- Real-time visualization of the agent's path
- Start/Stop/Reset controls
- **Web version extras:** speed slider, episode/step counters, Q-value arrow overlay, keyboard shortcuts, convergence tracking

## Desktop Version (Python)

### Running

```bash
# Default settings
python QAgentVisualizer.py

# Custom parameters
python QAgentVisualizer.py --size 8 --reward 150 --gain 0.7
```

### Programmatic Usage

```python
from QAgentVisualizer import QAgentVisualizer

app = QAgentVisualizer(size=6, reward=100, gain=0.5)
app.create_window()
```

### Command-line Arguments

- `--size`: Size of the grid (default: 6)
- `--reward`: Reward value for reaching the goal (default: 100)
- `--gain`: Learning rate/gain (default: 0.5)

## Web Version (TypeScript)

### Embedding on a Website

Add two lines to your HTML:

```html
<div data-q-learning data-size="6" data-reward="100" data-gain="0.5"></div>
<script type="module" src="embed.js"></script>
```

#### Data Attributes

| Attribute | Default | Description |
|---|---|---|
| `data-size` | 6 | Grid size (e.g., 6 = 6x6 grid) |
| `data-reward` | 100 | Reward for reaching the goal |
| `data-gain` | 0.5 | Learning rate (gamma) |

### Programmatic Usage

```typescript
import { App } from "q-learning-viz";

const container = document.getElementById("my-container");
new App(container, { gridSize: 8, reward: 100, gain: 0.5 });
```

### Development

```bash
cd web
npm install
npm run dev       # Start dev server
npm run test      # Run tests
npm run build     # Build for production
npm run typecheck # Type check
```

### Keyboard Shortcuts

- **Space**: Start/Stop
- **R**: Reset

## How it Works

1. **Environment Setup**
   - The grid is initialized as an NxN matrix
   - The agent (red square) starts in the top-left corner
   - The goal (green square) is the bottom-right corner
   - Reward of 100 is given when reaching the goal
   - Learning rate (gain) is set to 0.5

2. **User Interaction**
   - Click on any square to place/remove an obstacle (black square)
   - Use Start/Stop/Reset buttons to control the learning process
   - Adjust speed, grid size, reward, and gain in the web version

3. **Visual Elements**
   - Red square: Current position of the agent
   - Blue squares: Visited positions with learned Q-values
   - Black squares: Obstacles placed by the user
   - Green square: Goal position (web version)
   - White squares: Unvisited positions

## Technical Details

The Q-Learning implementation uses:
- A Q-matrix of size (grid_size², 4) for storing action values
- Four possible actions: UP (0), RIGHT (1), DOWN (2), LEFT (3)
- Q-value update: `Q[state, action] = reward[next_state] + gain * max(Q[next_state, :])`
- Exploration (random) when Q-values are unknown, exploitation (argmax) when learned

## Screenshots

1. Initial State
![screenshot from 2018-02-11 12-57-31](https://user-images.githubusercontent.com/23728874/36073141-f3da8b18-0f2b-11e8-8260-09ecbed82b56.png)

2. Adding Obstacles
![screenshot from 2018-02-11 12-57-51](https://user-images.githubusercontent.com/23728874/36073160-27328056-0f2c-11e8-815c-b10336d3b5f0.png)

3. Learning in Progress
![screenshot from 2018-02-11 12-58-21](https://user-images.githubusercontent.com/23728874/36073163-32f70a1a-0f2c-11e8-95ef-d91929a3bd4a.png)
