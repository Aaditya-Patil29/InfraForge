import type {
    ThroughputMetrics,
} from "../types/metrics.types";

export class ThroughputTracker {
    private totalRequests = 0;

    private successfulRequests = 0;

    private failedRequests = 0;

    private completionTimestamps: number[] = [];

    public recordRequest(): void {
        this.totalRequests++;
    }

    public recordResponse(
        success: boolean,
        timestamp: number
    ): void {
        if (success) {
            this.successfulRequests++;
        } else {
            this.failedRequests++;
        }

        this.completionTimestamps.push(timestamp);
    }

    public getMetrics(
        timestamp: number
    ): ThroughputMetrics {
        const requestsPerSecond =
            this.completionTimestamps.filter(
                (time) =>
                    time > timestamp - 1000 &&
                    time <= timestamp
            ).length;

        return {
            totalRequests: this.totalRequests,

            successfulRequests:
                this.successfulRequests,

            failedRequests:
                this.failedRequests,

            pendingRequests:
                this.totalRequests -
                this.successfulRequests -
                this.failedRequests,

            requestsPerSecond,
        };
    }

    public reset(): void {
        this.totalRequests = 0;

        this.successfulRequests = 0;

        this.failedRequests = 0;

        this.completionTimestamps = [];
    }
}