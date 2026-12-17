import { SimulationEngine } from "../core/SimulationEngine";
import { Client } from "../infrastructure/Client";

export class TrafficGenerator {
    private readonly engine: SimulationEngine;

    constructor(engine: SimulationEngine) {
        this.engine = engine;
    }

    public generate(
        client: Client,
        targetId: string,
        duration: number
    ): number {
        if (
            !Number.isFinite(duration) ||
            duration <= 0
        ) {
            throw new Error(
                "Invalid traffic duration"
            );
        }

        const rate =
            client.getRequestsPerSecond();

        const totalRequests = Math.floor(
            rate * duration / 1000
        );

        if (totalRequests > 100_000) {
            throw new Error(
                "Traffic exceeds V1 simulation limit"
            );
        }

        const interval = 1000 / rate;

        const startTime = this.engine.clock.now();

        for (
            let index = 0;
            index < totalRequests;
            index++
        ) {
            const timestamp =
                startTime + index * interval;

            this.engine.scheduler.schedule({
                type: "REQUEST_CREATED",

                timestamp,

                sourceId: client.id,

                targetId,
            });
        }

        return totalRequests;
    }
}