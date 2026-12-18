export type StageKind =
  "source" | "build" | "test" | "security" | "approval" | "deploy";
export interface PipelineStage {
  id: string;
  name: string;
  kind: StageKind;
  duration: number;
  failureRate: number;
  dependencies: string[];
  position: { x: number; y: number };
}
export interface PipelineDefinition {
  stages: PipelineStage[];
  strategy: "rolling" | "blueGreen" | "canary";
  seed: number;
  autoRollback: boolean;
}
export type StageStatus =
  "pending" | "running" | "waiting" | "succeeded" | "failed" | "skipped";
export interface PipelineSnapshot {
  status: "idle" | "running" | "paused" | "completed" | "failed" | "stopped";
  time: number;
  stages: Record<string, StageStatus>;
  traffic: number;
  revision: "stable" | "candidate";
  logs: { time: number; message: string }[];
}
