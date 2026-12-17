
import { SimulationEngine } from "./index";

const engine = new SimulationEngine({
    duration: 3000,
    tickInterval: 100,
    speed: 2,
});

const received: string[] = [];

engine.on("CUSTOM", (event) => {
    const message = String(event.payload);

    received.push(message);

    console.log(
        `[${engine.clock.now()}ms]`,
        message
    );
});


engine.scheduler.scheduleAfter(1000, {
    type: "CUSTOM",
    payload: "Server received request",
});

engine.scheduler.scheduleAfter(500, {
    type: "CUSTOM",
    payload: "Client generated request",
});

engine.scheduler.scheduleAfter(1500, {
    type: "CUSTOM",
    payload: "Request completed",
});

engine.subscribe((state) => {
    if (state.status === "completed") {
        const expected = [
            "Client generated request",
            "Server received request",
            "Request completed",
        ];

        if (
            JSON.stringify(received) !==
            JSON.stringify(expected)
        ) {
            throw new Error("Event ordering test failed");
        }

        console.log("TEST PASSED");
        console.log(state);
    }
});

engine.start();

