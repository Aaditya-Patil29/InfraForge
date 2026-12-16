# Simulation Engine

The simulation engine resides in `src/engine/` and is completely decoupled from React and browser UI frameworks.

## Modules

- `core/` — Discrete-event simulation engine, clock, event queue, scheduler, and deterministic PRNG.
- `infrastructure/` — Infrastructure component models (Client, Server, LoadBalancer, Database, Cache, etc.).
- `networking/` — Network links, topology, request/response models, and traffic generation.
- `algorithms/` — Load balancing, caching, and rate-limiting algorithms.
- `pipeline/` — CI/CD pipeline execution, dependency resolution, and deployment strategies.
- `failures/` — Failure injection models for servers, networks, and databases.
- `metrics/` — Latency, throughput, error, resource, and availability trackers.
