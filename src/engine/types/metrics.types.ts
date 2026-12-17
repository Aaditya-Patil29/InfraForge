import type {
    ComponentMetrics,
} from "./component.types";

export interface LatencyMetrics {
    average: number;
    min: number;
    max: number;
    p50: number;
    p95: number;
    p99: number;
}

export interface ThroughputMetrics {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    pendingRequests: number;
    requestsPerSecond: number;
}

export interface ErrorMetrics {
    totalErrors: number;
    errorRate: number;
    errorsByCode: Record<number, number>;
}

export interface AvailabilityMetrics {
    availability: number;
    successfulRequests: number;
    totalResponses: number;
}

export interface ResourceMetrics {
    componentId: string;
    componentName: string;
    metrics: ComponentMetrics;
}

export interface MetricsSnapshot {
    timestamp: number;
    latency: LatencyMetrics;
    throughput: ThroughputMetrics;
    errors: ErrorMetrics;
    availability: AvailabilityMetrics;
    resources: ResourceMetrics[];
}