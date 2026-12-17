import type {
    ErrorMetrics,
} from "../types/metrics.types";

export class ErrorTracker {
    private totalErrors = 0;

    private errorsByCode = new Map<
        number,
        number
    >();

    public record(statusCode: number): void {
        this.totalErrors++;

        const count =
            this.errorsByCode.get(statusCode) ?? 0;

        this.errorsByCode.set(
            statusCode,
            count + 1
        );
    }

    public getMetrics(
        totalResponses: number
    ): ErrorMetrics {
        return {
            totalErrors: this.totalErrors,

            errorRate:
                totalResponses > 0
                    ? (
                        this.totalErrors /
                        totalResponses
                    ) * 100
                    : 0,

            errorsByCode: Object.fromEntries(
                this.errorsByCode
            ),
        };
    }

    public reset(): void {
        this.totalErrors = 0;

        this.errorsByCode.clear();
    }
}