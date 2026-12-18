import type { TopologyModel } from "../engine/types/topology.types";
import type { ControllerSnapshot } from "../engine/types/controller.types";
export type SimulationCommand =
  | {
      type: "start";
      model: TopologyModel;
      duration: number;
      speed: number;
      seed: number;
    }
  | { type: "pause" | "resume" | "stop" }
  | { type: "speed"; speed: number }
  | { type: "failure"; id: string; failed: boolean };
export type SimulationMessage =
  | { type: "snapshot"; snapshot: ControllerSnapshot }
  | { type: "error"; message: string };
