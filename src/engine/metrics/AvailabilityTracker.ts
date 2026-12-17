import type {
    AvailabilityMetrics,
} from "../types/metrics.types";

export class AvailabilityTracker {
    private successfulRequests = 0;

    private totalResponses = 0;

    public record(success: boolean): void {
        this.totalResponses++;

        if (success) {
            this.successfulRequests++;
        }
    }

    public getMetrics(): AvailabilityMetrics {
        return {
            availability:
                this.totalResponses > 0
                    ? (
                        this.successfulRequests /
                        this.totalResponses
                    ) * 100
                    : 0,

            successfulRequests:
                this.successfulRequests,

            totalResponses:
                this.totalResponses,
        };
    }

    public reset(): void {
        this.successfulRequests = 0;

        this.totalResponses = 0;
    }
}