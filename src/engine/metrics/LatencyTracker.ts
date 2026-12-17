import type {
    LatencyMetrics,
} from "../types/metrics.types";

export class LatencyTracker {
    private samples: number[] = [];

    public record(latency: number): void {
        if (
            !Number.isFinite(latency) ||
            latency < 0
        ) {
            throw new Error("Invalid latency");
        }

        this.samples.push(latency);
    }

    private percentile(
        sorted: number[],
        percentile: number
    ): number {
        if (sorted.length === 0) {
            return 0;
        }

        const index = Math.max(
            0,
            Math.ceil(
                percentile / 100 * sorted.length
            ) - 1
        );

        return sorted[index];
    }

    public getMetrics(): LatencyMetrics {
        if (this.samples.length === 0) {
            return {
                average: 0,
                min: 0,
                max: 0,
                p50: 0,
                p95: 0,
                p99: 0,
            };
        }

        const sorted = [...this.samples].sort(
            (a, b) => a - b
        );

        const total = this.samples.reduce(
            (sum, value) => sum + value,
            0
        );

        return {
            average: total / sorted.length,
            min: sorted[0],
            max: sorted[sorted.length - 1],
            p50: this.percentile(sorted, 50),
            p95: this.percentile(sorted, 95),
            p99: this.percentile(sorted, 99),
        };
    }

    public reset(): void {
        this.samples = [];
    }
}