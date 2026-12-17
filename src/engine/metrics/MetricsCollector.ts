import { LatencyTracker } from "./LatencyTracker";
import { ThroughputTracker } from "./ThroughputTracker";
import { ErrorTracker } from "./ErrorTracker";
import { AvailabilityTracker } from "./AvailabilityTracker";
import { ResourceTracker } from "./ResourceTracker";

import type {
    SimulationResponse,
} from "../types/network.types";

import type {
    MetricsSnapshot,
} from "../types/metrics.types";

import type {
    BaseComponent,
} from "../infrastructure/BaseComponent";

export class MetricsCollector {
    private readonly latency =
        new LatencyTracker();

    private readonly throughput =
        new ThroughputTracker();

    private readonly errors =
        new ErrorTracker();

    private readonly availability =
        new AvailabilityTracker();

    private readonly resources =
        new ResourceTracker();

    public registerComponent(
        component: BaseComponent
    ): void {
        this.resources.register(component);
    }

    public unregisterComponent(
        componentId: string
    ): void {
        this.resources.unregister(componentId);
    }

    public recordRequest(): void {
        this.throughput.recordRequest();
    }

    public recordResponse(
        response: SimulationResponse
    ): void {
        this.throughput.recordResponse(
            response.success,
            response.completedAt
        );

        this.availability.record(
            response.success
        );

        if (response.success) {
            this.latency.record(
                response.latency
            );
        } else {
            this.errors.record(
                response.statusCode
            );
        }
    }

    public getSnapshot(
        timestamp: number
    ): MetricsSnapshot {
        const throughput =
            this.throughput.getMetrics(timestamp);

        const totalResponses =
            throughput.successfulRequests +
            throughput.failedRequests;

        return {
            timestamp,

            latency: this.latency.getMetrics(),

            throughput,

            errors: this.errors.getMetrics(
                totalResponses
            ),

            availability:
                this.availability.getMetrics(),

            resources:
                this.resources.getMetrics(),
        };
    }

    public reset(): void {
        this.latency.reset();

        this.throughput.reset();

        this.errors.reset();

        this.availability.reset();

        this.resources.reset();
    }

    public dispose(): void {
        this.reset();

        this.resources.clear();
    }
}