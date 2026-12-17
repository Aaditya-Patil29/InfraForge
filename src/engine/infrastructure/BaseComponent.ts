import type {
    ComponentConfig,
    ComponentMetrics,
    ComponentStatus,
    ComponentType,
} from "../types/component.types";

export abstract class BaseComponent {
    public readonly id: string;

    public readonly name: string;

    public readonly type: ComponentType;

    protected status: ComponentStatus = "idle";

    protected metrics: ComponentMetrics = {
        receivedRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        activeRequests: 0,
        utilization: 0,
    };

    constructor(config: ComponentConfig) {
        this.id = config.id;
        this.name = config.name;
        this.type = config.type;
    }

    public start(): void {
        this.status = "running";
    }

    public stop(): void {
        this.status = "idle";
    }

    public fail(): void {
        this.status = "failed";
    }

    public recover(): void {
        this.status = "running";
    }

    public getStatus(): ComponentStatus {
        return this.status;
    }

    public isAvailable(): boolean {
        return (
            this.status === "running" ||
            this.status === "warning"
        );
    }

    public getMetrics(): ComponentMetrics {
        return { ...this.metrics };
    }

    public resetMetrics(): void {
        this.metrics = {
            receivedRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            activeRequests: 0,
            utilization: 0,
        };
    }
}