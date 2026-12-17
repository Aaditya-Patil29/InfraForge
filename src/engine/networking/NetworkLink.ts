import type {
    NetworkLinkConfig,
} from "../types/network.types";

export class NetworkLink {
    private config: NetworkLinkConfig;

    constructor(config: NetworkLinkConfig) {
        if (
            !Number.isFinite(config.latency) ||
            config.latency < 0
        ) {
            throw new Error("Invalid network latency");
        }

        this.config = { ...config };
    }

    public get id(): string {
        return this.config.id;
    }

    public get sourceId(): string {
        return this.config.sourceId;
    }

    public get targetId(): string {
        return this.config.targetId;
    }

    public get latency(): number {
        return this.config.latency;
    }

    public get enabled(): boolean {
        return this.config.enabled;
    }

    public enable(): void {
        this.config.enabled = true;
    }

    public disable(): void {
        this.config.enabled = false;
    }

    public getConfig(): NetworkLinkConfig {
        return { ...this.config };
    }
}