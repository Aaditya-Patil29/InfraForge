import type {
    SimulationRequest,
    SimulationResponse,
} from "../types/network.types";

export class Response {
    public static success(
        request: SimulationRequest,
        completedAt: number
    ): SimulationResponse {
        return {
            requestId: request.id,
            success: true,
            statusCode: 200,
            latency: completedAt - request.createdAt,
            completedAt,
        };
    }

    public static failure(
        request: SimulationRequest,
        completedAt: number,
        statusCode = 503,
        error = "Service unavailable"
    ): SimulationResponse {
        return {
            requestId: request.id,
            success: false,
            statusCode,
            latency: completedAt - request.createdAt,
            completedAt,
            error,
        };
    }
}