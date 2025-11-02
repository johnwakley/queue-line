## AWS SQS Visualizer

Interactive, client-side teaching tool that simulates core Amazon Simple Queue Service (SQS) concepts with animated visuals.

### Current Features
- Scenario picker with Standard, FIFO, Long Polling, and Dead-Letter walkthroughs.
- Live queue animation showing message state transitions, FIFO group tags, and retry badges.
- Control panel for producer rate, consumer count, processing time, and visibility timeout—scenario presets included.
- Metrics timeline charting queue depth, throughput, poll attempts, and empty responses.
- Guided narrative that adapts to the active scenario and current metrics.

### Architecture Outline
- **Frontend**: React (via Vite) single-page application.
- **State/Simulation**: Dedicated queue simulation store (Zustand) driving message lifecycle with discrete time ticks.
- **Animation**: SVG-based scene animated with Framer Motion; simulation emits events consumed by visualization layer.
- **Charts**: Lightweight charting via Recharts or Visx for metrics timelines.
- **Content**: Markdown-driven “story cards” to narrate concepts and explain parameters during guided mode.

### Development Plan
1. Scaffold Vite + React project with TypeScript and baseline UI layout.
2. Implement deterministic queue simulation engine and event stream.
3. Build animation components that react to simulation events.
4. Layer in controls, metrics, and educational narratives.

### Scenario Highlights
- **Standard Queue**: Emphasizes balancing producer throughput and consumer capacity.
- **FIFO Queue**: Enforces single in-flight message per group; tags reveal ordering constraints.
- **Long Polling**: Simulates 20s waits to showcase fewer empty receives and cheaper consumer loops.
- **Dead-Letter Handling**: Introduces “will timeout” poison messages that roll into the DLQ after repeated failures.

### Getting Started
```bash
npm install
npm run dev
```

If you are operating offline, defer `npm install` until network access is available.
