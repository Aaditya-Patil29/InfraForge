
export type SimulationEventType =
    | "REQUEST_CREATED"
    | "REQUEST_RECEIVED"
    | "REQUEST_PROCESSING"
    | "REQUEST_COMPLETED"
    | "REQUEST_FAILED"
    | "COMPONENT_FAILURE"
    | "COMPONENT_RECOVERY"
    | "METRICS_UPDATE"
    | "CUSTOM";

export interface SimulationEvent<T = unknown> {
    id: string;
    type: SimulationEventType;
    timestamp: number;
    sequence: number;
    sourceId?: string;
    targetId?: string;
    payload?: T;
}

export type EventHandler = (
    event: SimulationEvent
) => void;

export type EventInput<T = unknown> = Omit<
    SimulationEvent<T>,
    "id" | "sequence"
>;
