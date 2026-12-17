export type RequestStatus =
    | "pending"
    | "processing"
    | "completed"
    | "failed";

export interface SimulationRequest {
    id: string;
    sourceId: string;
    targetId: string;
    createdAt: number;
    status: RequestStatus;
    path: string[];
}

export interface SimulationResponse {
    requestId: string;
    success: boolean;
    statusCode: number;
    latency: number;
    completedAt: number;
    error?: string;
}

export interface NetworkLinkConfig {
    id: string;
    sourceId: string;
    targetId: string;
    latency: number;
    enabled: boolean;
}