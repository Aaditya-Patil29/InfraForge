# Architecture

InfraForge is a browser-based engineering simulation platform organized into three core modules:

- **SystemLab** (`src/features/system-lab/`) — Distributed system design and infrastructure simulation.
- **DeployFlow** (`src/features/deploy-flow/`) — CI/CD pipeline and deployment strategy simulation.
- **ChallengeLab** (`src/features/challenge-lab/`) — Interactive real-world engineering challenges.

## Architectural Boundaries

- `src/engine/` is framework-independent and must not import React, React Flow, Zustand, Dexie, or UI libraries.
- `src/workers/` bridges the simulation engine and the UI via typed Web Worker messages.
- React Flow handles visual graph editing; simulation calculations run in `src/engine/`.
- Zustand (`src/stores/` and feature stores) manages application and editor state.
- Dexie (`src/storage/`) manages local IndexedDB persistence.
