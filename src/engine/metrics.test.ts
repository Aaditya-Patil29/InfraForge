import {
    MetricsCollector,
    Request,
    Response,
    Server,
} from "./index";

const collector = new MetricsCollector();

const server = new Server({
    id: "server-1",
    name: "Test Server",
    type: "server",
    cpuCores: 4,
    memory: 8,
    capacity: 1000,
    latency: 50,
});

server.start();

collector.registerComponent(server);

for (let index = 0; index < 100; index++) {
    const request = new Request(
        `request-${index}`,
        "client-1",
        "server-1",
        index * 10
    );

    collector.recordRequest();

    if (index < 90) {
        collector.recordResponse(
            Response.success(
                request,
                request.createdAt + 70
            )
        );
    } else {
        collector.recordResponse(
            Response.failure(
                request,
                request.createdAt + 10,
                503,
                "Server overloaded"
            )
        );
    }
}

const snapshot =
    collector.getSnapshot(1000);

console.log("\nMETRICS SIMULATION RESULTS");

console.log(
    "\nThroughput:",
    snapshot.throughput
);

console.log(
    "\nLatency:",
    snapshot.latency
);

console.log(
    "\nErrors:",
    snapshot.errors
);

console.log(
    "\nAvailability:",
    snapshot.availability
);

console.log(
    "\nResources:",
    snapshot.resources
);

if (
    snapshot.throughput.totalRequests !== 100 ||
    snapshot.throughput.successfulRequests !== 90 ||
    snapshot.throughput.failedRequests !== 10 ||
    snapshot.throughput.pendingRequests !== 0 ||
    snapshot.throughput.requestsPerSecond !== 100 ||
    snapshot.latency.average !== 70 ||
    snapshot.latency.p95 !== 70 ||
    snapshot.latency.p99 !== 70 ||
    snapshot.errors.totalErrors !== 10 ||
    snapshot.errors.errorRate !== 10 ||
    snapshot.errors.errorsByCode[503] !== 10 ||
    snapshot.availability.availability !== 90 ||
    snapshot.resources.length !== 1
) {
    throw new Error(
        "Metrics simulation test failed"
    );
}

collector.reset();

const resetSnapshot =
    collector.getSnapshot(0);

if (
    resetSnapshot.throughput.totalRequests !== 0 ||
    resetSnapshot.errors.totalErrors !== 0 ||
    resetSnapshot.latency.average !== 0
) {
    throw new Error(
        "Metrics reset test failed"
    );
}

collector.dispose();

console.log("\nMETRICS TEST PASSED");