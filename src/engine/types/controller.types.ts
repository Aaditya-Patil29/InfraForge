import type {
    SimulationState,
} from "./simulation.types";

import type {
    MetricsSnapshot,
} from "./metrics.types";

import type {
    ComponentStatus,
} from "./component.types";

export type SimulationLogLevel =
    | "info"
    | "success"
    | "warning"
    | "error";

export interface SimulationLog {
    id: number;
    timestamp: number;
    level: SimulationLogLevel;
    message: string;
}

export interface ControllerSnapshot {
    state: SimulationState;
    metrics: MetricsSnapshot;
    logs: SimulationLog[];
    componentStatuses: Record<string, ComponentStatus>;
}

export type ControllerListener = (
    snapshot: ControllerSnapshot
) => void;