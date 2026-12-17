
export class SimulationClock {
    private currentTime = 0;

    public now(): number {
        return this.currentTime;
    }

    public advance(milliseconds: number): number {
        if (
            !Number.isFinite(milliseconds) ||
            milliseconds < 0
        ) {
            throw new Error(
                "Clock advancement must be a finite positive value or zero."
            );
        }

        this.currentTime += milliseconds;

        return this.currentTime;
    }

    public advanceTo(timestamp: number): number {
        if (
            !Number.isFinite(timestamp) ||
            timestamp < this.currentTime
        ) {
            throw new Error(
                "Simulation clock cannot move backwards."
            );
        }

        this.currentTime = timestamp;

        return this.currentTime;
    }

    public reset(): void {
        this.currentTime = 0;
    }
}
