
export type SimulationStatus =
    | "idle"
    | "running"
    | "paused"
    | "stopped"
    | "completed"
    | "error";

export interface SimulationConfig {
    duration: number;
    tickInterval: number;
    speed: number;
    maxEventsPerTick: number;
}

export interface SimulationState {
    status: SimulationStatus;
    currentTime: number;
    processedEvents: number;
    pendingEvents: number;
    error: string | null;
}

export type SimulationListener = (
    state: SimulationState
) => void;

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
    duration: 60_000,
    tickInterval: 100,
    speed: 1,
    maxEventsPerTick: 10_000,
};
