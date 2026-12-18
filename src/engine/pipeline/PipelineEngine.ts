import type {
  PipelineDefinition,
  PipelineSnapshot,
} from "../types/pipeline.types";
import { validatePipeline } from "./DependencyResolver";
import { RandomGenerator } from "../core/RandomGenerator";
import { canary } from "./strategies/canary";
import { rolling } from "./strategies/rolling";
import { blueGreen } from "./strategies/blueGreen";
import { rollback } from "./strategies/rollback";
export class PipelineEngine {
  private definition: PipelineDefinition;
  private random: RandomGenerator;
  private started = new Map<string, number>();
  private approved = new Set<string>();
  private lastTraffic = -1;
  private state: PipelineSnapshot;
  constructor(definition: PipelineDefinition) {
    const error = validatePipeline(definition);
    if (error) throw new Error(error);
    this.definition = structuredClone(definition);
    this.random = new RandomGenerator(definition.seed);
    this.state = {
      status: "running",
      time: 0,
      stages: Object.fromEntries(
        definition.stages.map((s) => [s.id, "pending"]),
      ),
      traffic: 0,
      revision: "stable",
      logs: [],
    };
  }
  private log(message: string) {
    this.state.logs.push({ time: this.state.time, message });
    this.state.logs = this.state.logs.slice(-200);
  }
  tick(delta: number): PipelineSnapshot {
    if (this.state.status !== "running") return this.snapshot();
    this.state.time += delta;
    for (const stage of this.definition.stages) {
      let status = this.state.stages[stage.id];
      if (status === "pending") {
        if (
          stage.dependencies.some((dep) =>
            ["failed", "skipped"].includes(this.state.stages[dep]),
          )
        ) {
          this.state.stages[stage.id] = "skipped";
          continue;
        }
        if (
          !stage.dependencies.every(
            (dep) => this.state.stages[dep] === "succeeded",
          )
        )
          continue;
        if (stage.kind === "approval" && !this.approved.has(stage.id)) {
          this.state.stages[stage.id] = "waiting";
          this.log(`${stage.name} awaits approval`);
          continue;
        }
        status = "running";
        this.state.stages[stage.id] = status;
        this.started.set(stage.id, this.state.time);
        this.log(`${stage.name} started`);
      }
      if (status !== "running") continue;
      const elapsed = this.state.time - this.started.get(stage.id)!;
      if (stage.kind === "deploy") {
        const steps = { canary, rolling, blueGreen }[this.definition.strategy];
        const index = Math.min(3, Math.floor((elapsed / stage.duration) * 4));
        this.state.traffic = steps[index];
        this.state.revision = this.state.traffic > 0 ? "candidate" : "stable";
        if (this.lastTraffic !== this.state.traffic) {
          this.log(
            `Candidate traffic: ${this.state.traffic}% (${this.definition.strategy})`,
          );
          this.lastTraffic = this.state.traffic;
        }
      }
      if (elapsed < stage.duration) continue;
      const failed = this.random.next() * 100 < stage.failureRate;
      this.state.stages[stage.id] = failed ? "failed" : "succeeded";
      this.log(`${stage.name} ${failed ? "failed" : "succeeded"}`);
      if (failed && stage.kind === "deploy" && this.definition.autoRollback)
        rollback(this.state);
    }
    const statuses = Object.values(this.state.stages);
    if (statuses.every((s) => ["succeeded", "failed", "skipped"].includes(s)))
      this.state.status = statuses.includes("failed") ? "failed" : "completed";
    return this.snapshot();
  }
  approve(id: string) {
    if (this.state.stages[id] !== "waiting") return;
    this.approved.add(id);
    this.state.stages[id] = "pending";
    this.log("Approval granted");
  }
  pause() {
    if (this.state.status === "running") this.state.status = "paused";
  }
  resume() {
    if (this.state.status === "paused") this.state.status = "running";
  }
  stop() {
    this.state.status = "stopped";
    for (const [id, status] of Object.entries(this.state.stages))
      if (["pending", "running", "waiting"].includes(status))
        this.state.stages[id] = "skipped";
    if (this.definition.autoRollback) rollback(this.state);
  }
  snapshot(): PipelineSnapshot {
    return structuredClone(this.state);
  }
}
