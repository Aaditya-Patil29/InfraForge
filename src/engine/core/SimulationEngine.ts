
import { SimulationClock } from "./SimulationClock";
import { EventQueue } from "./EventQueue";
import { EventScheduler } from "./EventScheduler";

import type {
    EventHandler,
    SimulationEvent,
    SimulationEventType,
} from "../types/event.types";

import {
    DEFAULT_SIMULATION_CONFIG,
} from "../types/simulation.types";

import type {
    SimulationConfig,
    SimulationState,
    SimulationStatus,
    SimulationListener,
} from "../types/simulation.types";

export class SimulationEngine {
    public readonly clock = new SimulationClock();

    private readonly queue = new EventQueue();

    public readonly scheduler = new EventScheduler(
        this.queue,
        this.clock
    );

    private config: SimulationConfig;

    private status: SimulationStatus = "idle";

    private processedEvents = 0;

    private targetTime = 0;

    private error: string | null = null;

    private timer: ReturnType<typeof setInterval> | null =
        null;

    private handlers = new Map<
        SimulationEventType,
        Set<EventHandler>
    >();

    private listeners = new Set<SimulationListener>();

    constructor(config: Partial<SimulationConfig> = {}) {
        this.config = {
            ...DEFAULT_SIMULATION_CONFIG,
            ...config,
        };

        this.validateConfig();
    }

    private validateConfig(): void {
        const values = [
            this.config.duration,
            this.config.tickInterval,
            this.config.speed,
            this.config.maxEventsPerTick,
        ];

        if (
            values.some(
                (value) =>
                    !Number.isFinite(value) || value <= 0
            ) ||
            !Number.isInteger(this.config.maxEventsPerTick)
        ) {
            throw new Error(
                "Invalid simulation configuration."
            );
        }
    }

    public getState(): SimulationState {
        return {
            status: this.status,
            currentTime: this.clock.now(),
            processedEvents: this.processedEvents,
            pendingEvents: this.scheduler.pendingEvents,
            error: this.error,
        };
    }

    public subscribe(
        listener: SimulationListener
    ): () => void {
        this.listeners.add(listener);

        listener(this.getState());

        return () => {
            this.listeners.delete(listener);
        };
    }

    public on(
        type: SimulationEventType,
        handler: EventHandler
    ): () => void {
        if (!this.handlers.has(type)) {
            this.handlers.set(type, new Set());
        }

        this.handlers.get(type)?.add(handler);

        return () => {
            this.handlers.get(type)?.delete(handler);
        };
    }

    private notify(): void {
        const state = this.getState();

        for (const listener of this.listeners) {
            listener(state);
        }
    }

    private dispatch(event: SimulationEvent): void {
        const handlers = this.handlers.get(event.type);

        if (!handlers) {
            return;
        }

        for (const handler of handlers) {
            handler(event);
        }
    }

    public start(): void {
        if (this.status !== "idle") {
            return;
        }

        this.status = "running";

        this.startTimer();

        this.notify();
    }

    public pause(): void {
        if (this.status !== "running") {
            return;
        }

        this.clearTimer();

        this.status = "paused";

        this.notify();
    }

    public resume(): void {
        if (this.status !== "paused") {
            return;
        }

        this.status = "running";

        this.startTimer();

        this.notify();
    }

    public stop(): void {
        this.clearTimer();

        this.status = "stopped";

        this.notify();
    }

    public reset(): void {
        this.clearTimer();

        this.clock.reset();

        this.scheduler.reset();

        this.processedEvents = 0;

        this.targetTime = 0;

        this.error = null;

        this.status = "idle";

        this.notify();
    }

    public setSpeed(speed: number): void {
        if (!Number.isFinite(speed) || speed <= 0) {
            throw new Error(
                "Simulation speed must be positive."
            );
        }

        this.config.speed = speed;
    }

    private startTimer(): void {
        this.clearTimer();

        this.timer = setInterval(() => {
            this.tick();
        }, this.config.tickInterval);
    }

    private clearTimer(): void {
        if (this.timer !== null) {
            clearInterval(this.timer);

            this.timer = null;
        }
    }

    private tick(): void {
        if (this.status !== "running") {
            return;
        }

        try {
            this.targetTime = Math.min(
                this.targetTime +
                this.config.tickInterval *
                this.config.speed,
                this.config.duration
            );

            let processedThisTick = 0;

            while (
                this.status === "running" &&
                processedThisTick <
                this.config.maxEventsPerTick
            ) {
                const nextEvent = this.scheduler.peek();

                if (
                    !nextEvent ||
                    nextEvent.timestamp > this.targetTime
                ) {
                    break;
                }

                const event = this.scheduler.next();

                if (!event) {
                    break;
                }

                this.clock.advanceTo(event.timestamp);

                this.processedEvents++;

                processedThisTick++;

                this.dispatch(event);
            }

            if (this.status !== "running") {
                return;
            }

            const pending = this.scheduler.peek();

            const hasDueEvents =
                pending !== undefined &&
                pending.timestamp <= this.targetTime;

            if (!hasDueEvents) {
                this.clock.advanceTo(this.targetTime);
            }

            if (
                this.clock.now() >= this.config.duration &&
                !hasDueEvents
            ) {
                this.clearTimer();

                this.status = "completed";
            }

            this.notify();
        } catch (error) {
            this.clearTimer();

            this.status = "error";

            this.error =
                error instanceof Error
                    ? error.message
                    : String(error);

            this.notify();
        }
    }

    public dispose(): void {
        this.clearTimer();

        this.scheduler.reset();

        this.handlers.clear();

        this.listeners.clear();

        this.status = "stopped";
    }
}
