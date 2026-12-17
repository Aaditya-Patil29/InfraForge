import { BaseComponent } from "./BaseComponent";
import { Request } from "../networking/Request";

import type {
    ClientConfig,
} from "../types/component.types";

export class Client extends BaseComponent {
    private readonly config: ClientConfig;

    private requestCounter = 0;

    constructor(config: ClientConfig) {
        super(config);

        if (
            !Number.isFinite(config.requestsPerSecond) ||
            config.requestsPerSecond <= 0
        ) {
            throw new Error("Invalid request rate");
        }

        this.config = { ...config };
    }

    public getRequestsPerSecond(): number {
        return this.config.requestsPerSecond;
    }

    public getConcurrentUsers(): number {
        return this.config.concurrentUsers;
    }

    public generateRequest(
        targetId: string,
        timestamp: number
    ): Request {
        this.requestCounter++;

        return new Request(
            `${this.id}-request-${this.requestCounter}`,
            this.id,
            targetId,
            timestamp
        );
    }

    public getGeneratedRequests(): number {
        return this.requestCounter;
    }
}