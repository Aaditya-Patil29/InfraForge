import { PipelineEngine } from "../engine/pipeline/PipelineEngine";
import type { PipelineDefinition } from "../engine/types/pipeline.types";
let engine: PipelineEngine | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
function send() {
  self.postMessage({ snapshot: engine?.snapshot() });
}
self.onmessage = (
  event: MessageEvent<{
    type: string;
    definition?: PipelineDefinition;
    id?: string;
  }>,
) => {
  try {
    const command = event.data;
    if (command.type === "start" && command.definition) {
      if (timer) clearInterval(timer);
      engine = new PipelineEngine(command.definition);
      timer = setInterval(() => {
        const result = engine?.tick(100);
        send();
        if (
          result &&
          ["completed", "failed", "stopped"].includes(result.status) &&
          timer
        ) {
          clearInterval(timer);
          timer = null;
        }
      }, 100);
    } else if (command.type === "approve" && command.id)
      engine?.approve(command.id);
    else if (command.type === "pause") engine?.pause();
    else if (command.type === "resume") engine?.resume();
    else if (command.type === "stop") engine?.stop();
    send();
  } catch (error) {
    if (timer) clearInterval(timer);
    self.postMessage({
      error: String(error instanceof Error ? error.message : error),
    });
  }
};
