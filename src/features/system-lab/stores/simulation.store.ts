import type { TopologyModel } from "../../../engine/types/topology.types";
import { create } from "zustand";
import type { ControllerSnapshot } from "../../../engine";
import type {
  SimulationCommand,
  SimulationMessage,
} from "../../../workers/worker.types";
import { toModel } from "../utils/buildTopology";
import { validateTopology } from "../../../engine/utils/validateTopology";
import { useSystemLabStore } from "./systemLab.store";
export interface ComponentHistoryPoint {
  timestamp: number;
  utilization: number;
  receivedRequests: number;
  successfulRequests: number;
  failedRequests: number;
  activeRequests: number;
}
interface SimulationStore {
  runModel: TopologyModel | null;
  runSeed: number | null;
  snapshot: ControllerSnapshot | null;
  runId: number;
  speed: number;
  duration: number;
  runDuration: number | null;
  seed: number;
  starting: boolean;
  error: string | null;
  componentHistory: Record<string, ComponentHistoryPoint[]>;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  reset: () => void;
  setSpeed: (speed: number) => void;
  setDuration: (duration: number) => void;
  setSeed: (seed: number) => void;
  injectFailure: (id: string, failed: boolean) => void;
}
let worker: Worker | null = null;
function dispose() {
  worker?.terminate();
  worker = null;
}
function send(message: SimulationCommand) {
  worker?.postMessage(message);
}
export const useSimulationStore = create<SimulationStore>((set, get) => ({
  runModel: null,
  runSeed: null,
  snapshot: null,
  runId: 0,
  speed: 1,
  duration: 30000,
  runDuration: null,
  seed: 42,
  starting: false,
  error: null,
  componentHistory: {},
  start: () => {
    if (
      get().starting ||
      ["running", "paused"].includes(get().snapshot?.state.status ?? "idle")
    )
      return;
    const { nodes, edges, selectNode } = useSystemLabStore.getState();
    const model = toModel(nodes, edges);
    const issue = validateTopology(model);
    if (issue) {
      if (issue.nodeId) selectNode(issue.nodeId);
      set({ error: issue.message });
      return;
    }
    dispose();
    try {
      const session = new Worker(
        new URL("../../../workers/simulation.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker = session;
      set((state) => ({
        runId: state.runId + 1,
        snapshot: null,
        componentHistory: {},
        runModel: structuredClone(model),
        runSeed: state.seed,
        runDuration: state.duration,
        starting: true,
        error: null,
      }));
      session.onmessage = (event: MessageEvent<SimulationMessage>) => {
        if (worker !== session) return;
        const message = event.data;
        if (message.type === "error") {
          set({ error: message.message, starting: false });
          dispose();
          return;
        }
        const snapshot = message.snapshot;
        set((state) => {
          const history = { ...state.componentHistory };
          for (const resource of snapshot.metrics.resources) {
            const old = history[resource.componentId] ?? [];
            const last = old.at(-1);
            const timestamp = snapshot.state.currentTime;
            if (
              last &&
              timestamp - last.timestamp < 500 &&
              snapshot.state.status === "running"
            )
              continue;
            const point = { timestamp, ...resource.metrics };
            history[resource.componentId] = [
              ...(last?.timestamp === timestamp ? old.slice(0, -1) : old),
              point,
            ].slice(-600);
          }
          return {
            snapshot,
            starting: false,
            error: snapshot.state.error,
            componentHistory: history,
          };
        });
      };
      session.onerror = () => {
        if (worker === session) {
          set({
            error: "Simulation worker failed. Reset and try again.",
            starting: false,
          });
          dispose();
        }
      };
      send({
        type: "start",
        model,
        duration: get().duration,
        speed: get().speed,
        seed: get().seed,
      });
    } catch (error) {
      dispose();
      set({ starting: false, error: String(error) });
    }
  },
  pause: () => send({ type: "pause" }),
  resume: () => send({ type: "resume" }),
  stop: () => send({ type: "stop" }),
  reset: () => {
    dispose();
    set((state) => ({
      snapshot: null,
      runModel: null,
      runSeed: null,
      runId: state.runId + 1,
      componentHistory: {},
      error: null,
      runDuration: null,
      starting: false,
    }));
  },
  setSpeed: (speed) => {
    if (![1, 2, 5, 10].includes(speed)) return;
    send({ type: "speed", speed });
    set({ speed });
  },
  setDuration: (duration) => {
    if (
      get().starting ||
      ["running", "paused"].includes(get().snapshot?.state.status ?? "")
    )
      return;
    if (Number.isFinite(duration) && duration >= 1000 && duration <= 120000)
      set({ duration });
  },
  setSeed: (seed) => {
    if (
      !get().starting &&
      !["running", "paused"].includes(get().snapshot?.state.status ?? "") &&
      Number.isInteger(seed)
    )
      set({ seed });
  },
  injectFailure: (id, failed) => send({ type: "failure", id, failed }),
}));
