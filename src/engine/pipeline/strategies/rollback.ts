import type { PipelineSnapshot } from "../../types/pipeline.types";
export function rollback(snapshot: PipelineSnapshot): void {
  snapshot.traffic = 0;
  snapshot.revision = "stable";
  snapshot.logs.push({
    time: snapshot.time,
    message: "Rollback complete. Stable revision serves all traffic.",
  });
}
