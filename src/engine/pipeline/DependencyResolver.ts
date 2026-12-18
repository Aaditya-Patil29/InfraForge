import type { PipelineDefinition } from "../types/pipeline.types";
export function validatePipeline(
  definition: PipelineDefinition,
): string | null {
  const stages = definition.stages;
  if (stages.length > 50) return "Use at most 50 stages.";
  if (
    !["canary", "rolling", "blueGreen"].includes(definition.strategy) ||
    !Number.isInteger(definition.seed)
  )
    return "Choose a strategy and an integer seed.";
  if (!stages.length) return "Add at least one stage.";
  const byId = new Map(stages.map((s) => [s.id, s]));
  if (byId.size !== stages.length) return "Stage IDs must be unique.";
  if (stages.filter((s) => s.kind === "deploy").length > 1)
    return "Use one deployment stage per pipeline.";
  const visiting = new Set<string>(),
    visited = new Set<string>();
  function cycle(id: string): boolean {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const dep of byId.get(id)!.dependencies) if (cycle(dep)) return true;
    visiting.delete(id);
    visited.add(id);
    return false;
  }
  for (const stage of stages) {
    if (!stage.id || !stage.name.trim()) return "Name each stage.";
    if (
      !Number.isFinite(stage.duration) ||
      stage.duration < 100 ||
      stage.duration > 120000 ||
      !Number.isFinite(stage.failureRate) ||
      stage.failureRate < 0 ||
      stage.failureRate > 100
    )
      return "Use durations of 100–120,000 ms and failure rates of 0–100%.";
    if (new Set(stage.dependencies).size !== stage.dependencies.length)
      return "Remove duplicate dependencies.";
    for (const dep of stage.dependencies)
      if (!byId.has(dep)) return "A dependency points to a missing stage.";
  }
  for (const stage of stages)
    if (cycle(stage.id)) return "Remove the circular dependency.";
  return null;
}
