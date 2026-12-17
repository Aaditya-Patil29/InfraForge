import { SimulationController } from "../../../engine";

import { buildTopology } from "./buildTopology";

import type {
    InfrastructureNode,
} from "../types/infrastructure.types";

import type { Edge } from "@xyflow/react";

const nodes: InfrastructureNode[] = [
    {
        id: "client-1",
        type: "infrastructure",

        position: {
            x: 100,
            y: 100,
        },

        data: {
            label: "Client",
            componentType: "client",
            status: "idle",

            config: {
                requestsPerSecond: 100,
                concurrentUsers: 50,
            },
        },
    },

    {
        id: "server-1",
        type: "infrastructure",

        position: {
            x: 400,
            y: 100,
        },

        data: {
            label: "Server",
            componentType: "server",
            status: "idle",

            config: {
                cpuCores: 4,
                memory: 8,
                capacity: 1000,
                latency: 50,
            },
        },
    },
];

const edges: Edge[] = [
    {
        id: "client-server",
        source: "client-1",
        target: "server-1",
        type: "smoothstep",
    },
];

const topology = buildTopology(nodes, edges);

const controller = new SimulationController(
    topology,
    {
        duration: 1070,
        tickInterval: 100,
        speed: 5,
    }
);

await new Promise<void>((resolve, reject) => {
    controller.subscribe((snapshot) => {
        if (snapshot.state.status === "error") {
            reject(
                new Error(
                    snapshot.state.error ??
                    "Simulation failed"
                )
            );

            return;
        }

        if (snapshot.state.status !== "completed") {
            return;
        }

        const { metrics, state } = snapshot;

        console.log(
            "\nCONTROLLER SIMULATION RESULTS"
        );

        console.table({
            totalRequests:
                metrics.throughput.totalRequests,

            successfulRequests:
                metrics.throughput.successfulRequests,

            failedRequests:
                metrics.throughput.failedRequests,

            pendingRequests:
                metrics.throughput.pendingRequests,

            averageLatency:
                metrics.latency.average,

            availability:
                metrics.availability.availability,

            errorRate:
                metrics.errors.errorRate,

            processedEvents:
                state.processedEvents,

            pendingEvents:
                state.pendingEvents,
        });

        console.log("\nCOMPONENT METRICS");

        console.log(metrics.resources);

        console.log("\nRECENT LOGS");

        console.table(snapshot.logs.slice(-5));

        if (
            metrics.throughput.totalRequests !== 100 ||
            metrics.throughput.successfulRequests !== 100 ||
            metrics.throughput.failedRequests !== 0 ||
            metrics.throughput.pendingRequests !== 0 ||
            metrics.latency.average !== 70 ||
            metrics.availability.availability !== 100 ||
            metrics.errors.errorRate !== 0 ||
            state.processedEvents !== 400 ||
            state.pendingEvents !== 0
        ) {
            reject(
                new Error(
                    "Controller simulation test failed"
                )
            );

            return;
        }

        resolve();
    });

    controller.start();
}).finally(() => {
    controller.dispose();
});

console.log("\nCONTROLLER TEST PASSED");