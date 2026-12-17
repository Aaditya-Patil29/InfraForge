import type {
    SimulationRequest,
    RequestStatus,
} from "../types/network.types";

export class Request implements SimulationRequest {
    public readonly id: string;

    public readonly sourceId: string;

    public readonly targetId: string;

    public readonly createdAt: number;

    public status: RequestStatus = "pending";

    public path: string[];

    constructor(
        id: string,
        sourceId: string,
        targetId: string,
        createdAt: number
    ) {
        this.id = id;
        this.sourceId = sourceId;
        this.targetId = targetId;
        this.createdAt = createdAt;

        this.path = [sourceId];
    }

    public visit(componentId: string): void {
        this.path.push(componentId);
    }

    public process(): void {
        this.status = "processing";
    }

    public complete(): void {
        this.status = "completed";
    }

    public fail(): void {
        this.status = "failed";
    }
}