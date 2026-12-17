import {
    SimulationEngine,
    NetworkTopology,
    NetworkLink,
    TrafficGenerator,
    Client,
    Server,
    Request,
    Response,
} from "./index";

const engine = new SimulationEngine({
    duration: 2000,
    tickInterval: 100,
    speed: 5,
});

const topology = new NetworkTopology();

const client = new Client({
    id: "client-1",
    name: "Client",
    type: "client",
    requestsPerSecond: 100,
    concurrentUsers: 50,
});

const server = new Server({
    id: "server-1",
    name: "Server",
    type: "server",
    cpuCores: 4,
    memory: 8,
    capacity: 1000,
    latency: 50,
});

topology.addComponent(client);
topology.addComponent(server);

topology.addLink(
    new NetworkLink({
        id: "client-server",
        sourceId: client.id,
        targetId: server.id,
        latency: 10,
        enabled: true,
    })
);

client.start();
server.start();

let successful = 0;
let failed = 0;
let totalLatency = 0;

const traffic = new TrafficGenerator(engine);

const generated = traffic.generate(
    client,
    server.id,
    1000
);

engine.on("REQUEST_CREATED", (event) => {
    const request = client.generateRequest(
        server.id,
        event.timestamp
    );

    const link = topology
        .getOutgoingLinks(client.id)
        .find(
            (item) =>
                item.targetId === server.id
        );

    if (!link) {
        request.fail();
        failed++;
        return;
    }

    engine.scheduler.scheduleAfter(
        link.latency,
        {
            type: "REQUEST_RECEIVED",
            sourceId: client.id,
            targetId: server.id,
            payload: request,
        }
    );
});

engine.on("REQUEST_RECEIVED", (event) => {
    if (!(event.payload instanceof Request)) {
        return;
    }

    const request = event.payload;

    const accepted = server.acceptRequest(
        request,
        engine.clock.now()
    );

    if (!accepted) {
        failed++;
        return;
    }

    engine.scheduler.scheduleAfter(
        server.getLatency(),
        {
            type: "REQUEST_PROCESSING",
            targetId: server.id,
            payload: request,
        }
    );
});

engine.on("REQUEST_PROCESSING", (event) => {
    if (!(event.payload instanceof Request)) {
        return;
    }

    const request = event.payload;

    server.completeRequest(
        request,
        engine.clock.now()
    );

    // Simulate return network latency.

    engine.scheduler.scheduleAfter(10, {
        type: "REQUEST_COMPLETED",
        targetId: client.id,
        payload: request,
    });
});

engine.on("REQUEST_COMPLETED", (event) => {
    if (!(event.payload instanceof Request)) {
        return;
    }

    if (event.payload.status !== "completed") {
        failed++;
        return;
    }

    const response = Response.success(
        event.payload,
        engine.clock.now()
    );

    successful++;

    totalLatency += response.latency;
});

engine.subscribe((state) => {
    if (state.status === "error") {
        console.error(state.error);
    }

    if (state.status === "completed") {
        const averageLatency =
            successful > 0
                ? totalLatency / successful
                : 0;

        console.log("\nNETWORK SIMULATION RESULTS");

        console.table({
            generated,
            successful,
            failed,
            averageLatency,
            processedEvents: state.processedEvents,
            pendingEvents: state.pendingEvents,
        });

        console.log(
            "Server metrics:",
            server.getMetrics()
        );

        if (
            generated !== 100 ||
            successful !== 100 ||
            failed !== 0 ||
            averageLatency !== 70 ||
            state.processedEvents !== 400 ||
            state.pendingEvents !== 0
        ) {
            throw new Error(
                "Network simulation test failed"
            );
        }

        console.log("NETWORK TEST PASSED");
    }
});

engine.start();