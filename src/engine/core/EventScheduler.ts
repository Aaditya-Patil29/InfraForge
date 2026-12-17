
import { EventQueue } from "./EventQueue";
import { SimulationClock } from "./SimulationClock";

import type {
    EventInput,
    SimulationEvent,
} from "../types/event.types";

export class EventScheduler {
    private sequence = 0;

    private readonly queue: EventQueue;
    private readonly clock: SimulationClock;

    constructor(
        queue: EventQueue,
        clock: SimulationClock
    ) {
        this.queue = queue;
        this.clock = clock;
    }

    public schedule<T>(
        input: EventInput<T>
    ): SimulationEvent<T> {
        if (
            !Number.isFinite(input.timestamp) ||
            input.timestamp < this.clock.now()
        ) {
            throw new Error(
                "Cannot schedule an event in the past."
            );
        }

        const sequence = ++this.sequence;

        const event: SimulationEvent<T> = {
            ...input,
            id: `event-${sequence}`,
            sequence,
        };

        this.queue.enqueue(event);

        return event;
    }

    public scheduleAfter<T>(
        delay: number,
        input: Omit<EventInput<T>, "timestamp">
    ): SimulationEvent<T> {
        if (!Number.isFinite(delay) || delay < 0) {
            throw new Error(
                "Event delay must be finite and non-negative."
            );
        }

        return this.schedule({
            ...input,
            timestamp: this.clock.now() + delay,
        });
    }

    public peek(): SimulationEvent | undefined {
        return this.queue.peek();
    }

    public next(): SimulationEvent | undefined {
        return this.queue.dequeue();
    }

    public get pendingEvents(): number {
        return this.queue.size;
    }

    public reset(): void {
        this.sequence = 0;

        this.queue.clear();
    }
}
