import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSimulationStore } from "./simulation.store";

const harness = vi.hoisted(() => {
    const graph = {
        nodes: [
            { id: "c1", data: { componentType: "client", label: "Web" } },
            { id: "s1", data: { componentType: "server", label: "API" } },
        ],
        edges: [{ id: "e1", source: "c1", target: "s1" }],
        selectNode: vi.fn(),
    };

    return {
        graph,
        build: vi.fn(() => ({})),
        start: vi.fn(),
        dispose: vi.fn(),
        unsubscribe: vi.fn(),
        status: "completed",
        emit: vi.fn<(time: number) => void>(),
    };
});

vi.mock("./systemLab.store", () => ({
    useSystemLabStore: { getState: () => harness.graph },
}));

vi.mock("../utils/buildTopology", () => ({
    buildTopology: harness.build,
}));

// Exercise the real simulation store with a controllable simulation clock.
vi.mock("../../../engine", () => ({
    SimulationController: class {
        start = harness.start;
        dispose = harness.dispose;

        subscribe(listener: (snapshot: unknown) => void) {
            harness.emit.mockImplementation((currentTime) => listener({
                state: { status: harness.status, error: null, currentTime },
                metrics: {
                    resources: [{
                        componentId: "s1",
                        componentName: "API",
                        metrics: {
                            receivedRequests: 5,
                            successfulRequests: 5,
                            failedRequests: 0,
                            activeRequests: 0,
                            utilization: 10,
                        },
                    }],
                },
                logs: [],
                componentStatuses: {},
            }));

            harness.emit(500);
            return harness.unsubscribe;
        }
    },
}));

const state = useSimulationStore.getState;

beforeEach(() => {
    vi.clearAllMocks();
    harness.graph.edges = [{ id: "e1", source: "c1", target: "s1" }];
    harness.status = "completed";
});

afterEach(() => {
    state().reset();
});

describe("SystemLab simulation preflight", () => {
    it("selects the disconnected client before starting", () => {
        const runId = state().runId;
        harness.graph.edges = [];

        state().start();

        expect(state().runId).toBe(runId);
        expect(state().error).toContain("Web");
        expect(harness.graph.selectNode).toHaveBeenCalledWith("c1");
        expect(harness.build).not.toHaveBeenCalled();
        expect(harness.start).not.toHaveBeenCalled();
    });

    it("preserves prior results on rejection, then starts after a fix", () => {
        state().start();
        const previous = state();
        expect(previous.componentHistory["s1"]).toHaveLength(1);

        const valid = harness.graph.edges;
        harness.graph.edges = [];
        state().start();

        expect(state().error).toContain("previous run");
        expect(state().runId).toBe(previous.runId);
        expect(state().snapshot).toBe(previous.snapshot);
        expect(state().componentHistory).toBe(previous.componentHistory);
        expect(state().runDuration).toBe(previous.runDuration);
        expect(harness.dispose).not.toHaveBeenCalled();

        harness.graph.edges = valid;
        state().start();

        expect(state().error).toBeNull();
        expect(state().runId).toBe(previous.runId + 1);
        expect(harness.start).toHaveBeenCalledTimes(2);
        expect(harness.dispose).toHaveBeenCalledTimes(1);
        expect(harness.unsubscribe).toHaveBeenCalledTimes(1);
    });

    it("samples successive snapshots and starts fresh history on a new run", () => {
        state().start();
        const runId = state().runId;

        harness.emit(750);
        harness.emit(1000);

        expect(state().componentHistory["s1"]?.map((point) => point.timestamp))
            .toEqual([500, 1000]);

        expect(state().runId).toBe(runId);

        state().start();

        expect(state().runId).toBe(runId + 1);
        expect(state().componentHistory["s1"]?.map((point) => point.timestamp))
            .toEqual([500]);
    });

    it("keeps a completed snapshot if topology construction throws", () => {
        state().start();
        const previous = state();

        harness.build.mockImplementationOnce(() => {
            throw new Error("Invalid server configuration");
        });

        state().start();

        expect(state().error).toContain("Invalid server configuration");
        expect(state().snapshot).toBe(previous.snapshot);
        expect(state().runId).toBe(previous.runId);
        expect(harness.start).toHaveBeenCalledTimes(1);
    });

    it.each(["running", "paused"])(
        "guards a %s run against another start",
        (status) => {
            harness.status = status;
            state().start();
            const runId = state().runId;

            harness.graph.edges = [];
            state().start();

            expect(state().runId).toBe(runId);
            expect(state().error).toBeNull();
            expect(harness.start).toHaveBeenCalledTimes(1);
            expect(harness.graph.selectNode).not.toHaveBeenCalled();
        }
    );

    it("clears the error on reset", () => {
        harness.graph.edges = [];
        state().start();
        state().reset();

        expect(state().error).toBeNull();
        expect(state().snapshot).toBeNull();
        expect(state().componentHistory).toEqual({});
    });

    it("keeps previous charts if the controller rejects a request limit", () => {
        state().start();
        const previous = state();

        harness.start.mockImplementationOnce(() => {
            throw new Error("Request limit exceeded");
        });

        state().start();

        expect(state().error).toContain("Request limit exceeded");
        expect(state().snapshot).toBe(previous.snapshot);
        expect(state().componentHistory).toBe(previous.componentHistory);
        expect(state().runId).toBe(previous.runId);
        expect(harness.unsubscribe).toHaveBeenCalledTimes(1);
        expect(harness.dispose).toHaveBeenCalledTimes(2);
    });

    it("cleans up a controller that throws during startup", () => {
        harness.start.mockImplementationOnce(() => {
            throw new Error("Request limit exceeded");
        });

        state().start();

        expect(state().error).toContain("Request limit exceeded");
        expect(harness.unsubscribe).not.toHaveBeenCalled();
        expect(harness.dispose).toHaveBeenCalledTimes(1);
        expect(state().snapshot).toBeNull();
    });
});