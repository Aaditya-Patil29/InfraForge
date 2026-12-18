import { create } from "zustand";

import { SimulationController } from "../../../engine";
import type { ControllerSnapshot, ResourceMetrics } from "../../../engine";

import { buildTopology } from "../utils/buildTopology";
import { validateTopology } from "../utils/validateTopology";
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
    snapshot: ControllerSnapshot | null;
    runId: number;
    speed: number;
    duration: number;
    runDuration: number | null;
    error: string | null;
    componentHistory: Record<string, ComponentHistoryPoint[]>;

    start: () => void;
    pause: () => void;
    resume: () => void;
    stop: () => void;
    reset: () => void;
    setSpeed: (speed: number) => void;
    setDuration: (duration: number) => void;
}

const MAX_HISTORY_POINTS = 600;
const HISTORY_INTERVAL = 500;

let controller: SimulationController | null = null;
let unsubscribe: (() => void) | null = null;

function disposeController(): void {
    unsubscribe?.();
    unsubscribe = null;

    controller?.dispose();
    controller = null;
}

function updateHistory(
    history: Record<string, ComponentHistoryPoint[]>,
    resources: ResourceMetrics[],
    timestamp: number
): Record<string, ComponentHistoryPoint[]> {
    const nextHistory = { ...history };

    for (const resource of resources) {
        const previous = history[resource.componentId] ?? [];
        const last = previous[previous.length - 1];

        if (last && timestamp - last.timestamp < HISTORY_INTERVAL) {
            continue;
        }

        const point: ComponentHistoryPoint = {
            timestamp,
            utilization: resource.metrics.utilization,
            receivedRequests: resource.metrics.receivedRequests,
            successfulRequests: resource.metrics.successfulRequests,
            failedRequests: resource.metrics.failedRequests,
            activeRequests: resource.metrics.activeRequests,
        };

        nextHistory[resource.componentId] = [
            ...previous,
            point,
        ].slice(-MAX_HISTORY_POINTS);
    }

    return nextHistory;
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
    snapshot: null,
    runId: 0,
    speed: 1,
    duration: 30_000,
    runDuration: null,
    error: null,
    componentHistory: {},

    start: () => {
        const status = get().snapshot?.state.status;

        if (status === "running" || status === "paused") {
            return;
        }

        const { nodes, edges, selectNode } = useSystemLabStore.getState();
        const runDuration = get().duration;

        const reportStartError = (reason: string) => {
            const previous = get().snapshot
                ? " Displayed results are from the previous run."
                : "";

            set({ error: `Cannot start. ${reason}${previous}` });
        };

        const issue = validateTopology(nodes, edges);

        if (issue) {
            if (issue.nodeId !== undefined) {
                selectNode(issue.nodeId);
            }

            reportStartError(issue.message);
            return;
        }

        const nextRunId = get().runId + 1;
        disposeController();

        try {
            const topology = buildTopology(nodes, edges);

            controller = new SimulationController(topology, {
                duration: runDuration,
                tickInterval: 100,
                speed: get().speed,
            });

            // start() may reject the duration or request count.
            // subscribe() immediately supplies the current snapshot.
            controller.start();

            unsubscribe = controller.subscribe((snapshot) => {
                set((state) => ({
                    runId: nextRunId,
                    runDuration,
                    snapshot,
                    error: snapshot.state.error,
                    componentHistory: updateHistory(
                        state.runId === nextRunId ? state.componentHistory : {},
                        snapshot.metrics.resources,
                        snapshot.state.currentTime
                    ),
                }));
            });
        } catch (error) {
            disposeController();

            reportStartError(
                error instanceof Error ? error.message : String(error)
            );
        }
    },

    pause: () => {
        controller?.pause();
    },

    resume: () => {
        controller?.resume();
    },

    stop: () => {
        controller?.stop();
    },

    reset: () => {
        disposeController();

        set((state) => ({
            snapshot: null,
            runId: state.runId + 1,
            runDuration: null,
            error: null,
            componentHistory: {},
        }));
    },

    setSpeed: (speed) => {
        if (!Number.isFinite(speed) || speed <= 0) return;

        controller?.setSpeed(speed);
        set({ speed });
    },

    setDuration: (duration) => {
        const status = get().snapshot?.state.status;

        if (status === "running" || status === "paused") return;
        if (!Number.isFinite(duration) || duration <= 0) return;

        set({ duration });
    },
}));