
import type {
    SimulationEvent,
} from "../types/event.types";

export class EventQueue {
    private heap: SimulationEvent[] = [];

    public get size(): number {
        return this.heap.length;
    }

    public isEmpty(): boolean {
        return this.heap.length === 0;
    }

    public peek(): SimulationEvent | undefined {
        return this.heap[0];
    }

    public enqueue(event: SimulationEvent): void {
        this.heap.push(event);

        this.bubbleUp(this.heap.length - 1);
    }

    public dequeue(): SimulationEvent | undefined {
        if (this.isEmpty()) {
            return undefined;
        }

        const first = this.heap[0];

        const last = this.heap.pop();

        if (this.heap.length > 0 && last) {
            this.heap[0] = last;

            this.bubbleDown(0);
        }

        return first;
    }

    public clear(): void {
        this.heap = [];
    }

    private compare(
        first: SimulationEvent,
        second: SimulationEvent
    ): number {
        if (first.timestamp !== second.timestamp) {
            return first.timestamp - second.timestamp;
        }

        return first.sequence - second.sequence;
    }

    private swap(first: number, second: number): void {
        const temporary = this.heap[first];

        this.heap[first] = this.heap[second];

        this.heap[second] = temporary;
    }

    private bubbleUp(index: number): void {
        while (index > 0) {
            const parent = Math.floor((index - 1) / 2);

            if (
                this.compare(
                    this.heap[index],
                    this.heap[parent]
                ) >= 0
            ) {
                break;
            }

            this.swap(index, parent);

            index = parent;
        }
    }

    private bubbleDown(index: number): void {
        const length = this.heap.length;

        while (true) {
            const left = index * 2 + 1;
            const right = index * 2 + 2;

            let smallest = index;

            if (
                left < length &&
                this.compare(
                    this.heap[left],
                    this.heap[smallest]
                ) < 0
            ) {
                smallest = left;
            }

            if (
                right < length &&
                this.compare(
                    this.heap[right],
                    this.heap[smallest]
                ) < 0
            ) {
                smallest = right;
            }

            if (smallest === index) {
                break;
            }

            this.swap(index, smallest);

            index = smallest;
        }
    }
}
