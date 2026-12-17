import { BaseComponent } from "./BaseComponent";
import { Request } from "../networking/Request";

import type {
    ServerConfig,
} from "../types/component.types";

export class Server extends BaseComponent {
    private readonly config: ServerConfig;

    private acceptedTimestamps: number[] = [];

    private activeRequestIds = new Set<string>();

    constructor(config: ServerConfig) {
        super(config);

        if (
            !Number.isInteger(config.capacity) ||
            config.capacity <= 0 ||
            !Number.isFinite(config.latency) ||
            config.latency < 0
        ) {
            throw new Error(
                "Invalid server configuration"
            );
        }

        this.config = { ...config };
    }

    public getCapacity(): number {
        return this.config.capacity;
    }

    public getLatency(): number {
        return this.config.latency;
    }

    private refreshUtilization(
        timestamp: number
    ): void {
        this.acceptedTimestamps =
            this.acceptedTimestamps.filter(
                (time) => time > timestamp - 1000
            );

        this.metrics.utilization = Math.min(
            100,
            (
                this.acceptedTimestamps.length /
                this.config.capacity
            ) * 100
        );
    }

    public acceptRequest(
        request: Request,
        timestamp: number
    ): boolean {
        this.metrics.receivedRequests++;

        this.refreshUtilization(timestamp);

        if (
            !this.isAvailable() ||
            this.acceptedTimestamps.length >=
            this.config.capacity
        ) {
            this.metrics.failedRequests++;

            if (this.isAvailable()) {
                this.status = "warning";
            }

            request.fail();

            return false;
        }

        this.acceptedTimestamps.push(timestamp);

        this.activeRequestIds.add(request.id);

        this.metrics.activeRequests =
            this.activeRequestIds.size;

        request.visit(this.id);

        request.process();

        this.refreshUtilization(timestamp);

        this.status = "running";

        return true;
    }

    public completeRequest(
        request: Request,
        timestamp: number
    ): void {
        if (
            !this.activeRequestIds.delete(request.id)
        ) {
            return;
        }

        this.metrics.activeRequests =
            this.activeRequestIds.size;

        if (!this.isAvailable()) {
            this.metrics.failedRequests++;

            request.fail();
        } else {
            this.metrics.successfulRequests++;

            request.complete();
        }

        this.refreshUtilization(timestamp);
    }

    public override resetMetrics(): void {
        super.resetMetrics();

        this.acceptedTimestamps = [];

        this.activeRequestIds.clear();
    }
}