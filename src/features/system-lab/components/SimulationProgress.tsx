
import {
    Activity,
    Clock,
    Timer,
    Gauge,
} from "lucide-react";

import { useSimulationStore } from "../stores/simulation.store";

const statusColors = {
    idle: "bg-muted-foreground",
    running: "bg-primary",
    paused: "bg-yellow-500",
    stopped: "bg-muted-foreground",
    completed: "bg-green-500",
    error: "bg-red-500",
};

const statusTextColors = {
    idle: "text-muted-foreground",
    running: "text-primary",
    paused: "text-yellow-500",
    stopped: "text-muted-foreground",
    completed: "text-green-500",
    error: "text-red-500",
};

export default function SimulationProgress() {
    const snapshot = useSimulationStore(
        (state) => state.snapshot
    );

    const duration = useSimulationStore(
        (state) => state.duration
    );

    const runDuration = useSimulationStore(
        (state) => state.runDuration
    );

    const speed = useSimulationStore(
        (state) => state.speed
    );

    const error = useSimulationStore(
        (state) => state.error
    );

    const status = error
        ? "error"
        : snapshot?.state.status ?? "idle";

    const totalDuration =
        runDuration ?? duration;

    const elapsed = Math.max(
        0,
        Math.min(
            snapshot?.state.currentTime ?? 0,
            totalDuration
        )
    );

    const remaining = Math.max(
        0,
        totalDuration - elapsed
    );

    const progress =
        status === "completed"
            ? 100
            : Math.min(
                100,
                (elapsed / totalDuration) * 100
            );

    const formatTime = (milliseconds: number) =>
        `${(milliseconds / 1000).toFixed(1)}s`;

    return (
        <div className="shrink-0 border-b border-border bg-card">

            {/* Progress Information */}

            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">

                {/* Simulation Status */}

                <div className="flex items-center gap-2">

                    <Activity className="size-3.5 text-primary" />

                    <span className="text-xs font-medium">
                        Simulation Progress
                    </span>

                    <span
                        className={`flex items-center gap-1.5 text-xs capitalize ${statusTextColors[status]}`}
                    >
                        <span
                            className={`size-1.5 rounded-full ${statusColors[status]}`}
                        />

                        {status}
                    </span>

                </div>

                {/* Simulation Timing */}

                <div className="flex flex-wrap items-center gap-4 font-mono text-xs">

                    <div
                        title="Elapsed simulation time"
                        className="flex items-center gap-1.5 text-muted-foreground"
                    >
                        <Clock className="size-3.5" />

                        <span className="text-foreground">
                            {formatTime(elapsed)}
                        </span>

                        <span>/</span>

                        <span>
                            {formatTime(totalDuration)}
                        </span>
                    </div>

                    <div
                        title="Remaining simulation time"
                        className="flex items-center gap-1.5 text-muted-foreground"
                    >
                        <Timer className="size-3.5" />

                        <span>
                            {formatTime(remaining)} left
                        </span>
                    </div>

                    <div
                        title="Simulation speed"
                        className="flex items-center gap-1.5 text-muted-foreground"
                    >
                        <Gauge className="size-3.5" />

                        <span>{speed}x</span>
                    </div>

                    <span
                        className={`min-w-12 text-right font-semibold ${statusTextColors[status]}`}
                    >
                        {progress.toFixed(1)}%
                    </span>

                </div>

            </div>

            {/* Progress Track */}

            <div
                role="progressbar"
                aria-label="Simulation progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-valuetext={`${progress.toFixed(1)} percent, ${formatTime(elapsed)} elapsed`}
                className="h-1 w-full overflow-hidden bg-muted"
            >
                <div
                    style={{
                        width: `${progress}%`,
                    }}
                    className={`h-full transition-[width] duration-100 ease-linear motion-reduce:transition-none ${statusColors[status]}`}
                />
            </div>

            {/* Simulation Error */}

            {error && (
                <div
                    role="alert"
                    className="border-t border-red-500/20 bg-red-500/10 px-4 py-2 text-xs text-red-500"
                >
                    {error}
                </div>
            )}

        </div>
    );
}
