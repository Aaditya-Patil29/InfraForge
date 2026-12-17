import {
    Play,
    Pause,
    Square,
    RotateCcw,
    Timer,
    Gauge,
} from "lucide-react";

import {
    useSimulationStore,
} from "../stores/simulation.store";

const buttonClass =
    "flex items-center justify-center gap-2 " +
    "rounded-md border border-border px-3 py-2 " +
    "text-xs font-medium transition-colors " +
    "hover:bg-muted disabled:cursor-not-allowed " +
    "disabled:opacity-40";

export default function WorkspaceToolbar() {
    const snapshot = useSimulationStore(
        (state) => state.snapshot
    );

    const speed = useSimulationStore(
        (state) => state.speed
    );

    const duration = useSimulationStore(
        (state) => state.duration
    );

    const start = useSimulationStore(
        (state) => state.start
    );

    const pause = useSimulationStore(
        (state) => state.pause
    );

    const resume = useSimulationStore(
        (state) => state.resume
    );

    const stop = useSimulationStore(
        (state) => state.stop
    );

    const reset = useSimulationStore(
        (state) => state.reset
    );

    const setSpeed = useSimulationStore(
        (state) => state.setSpeed
    );

    const setDuration = useSimulationStore(
        (state) => state.setDuration
    );

    const status =
        snapshot?.state.status ?? "idle";

    const running = status === "running";

    const paused = status === "paused";

    const active = running || paused;

    const elapsed =
        snapshot?.state.currentTime ?? 0;

    return (
        <div className="flex min-w-0 flex-wrap items-center gap-2">

            <button
                type="button"
                disabled={running}
                onClick={paused ? resume : start}
                className="flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
                <Play className="size-3.5" />

                {paused ? "Resume" : "Start"}
            </button>

            <button
                type="button"
                disabled={!running}
                onClick={pause}
                className={buttonClass}
            >
                <Pause className="size-3.5" />

                Pause
            </button>

            <button
                type="button"
                disabled={!active}
                onClick={stop}
                className={buttonClass}
            >
                <Square className="size-3.5" />

                Stop
            </button>

            <button
                type="button"
                onClick={reset}
                title="Reset simulation"
                aria-label="Reset simulation"
                className={buttonClass}
            >
                <RotateCcw className="size-3.5" />
            </button>

            <div className="mx-1 h-6 w-px bg-border" />

            <div className="flex items-center gap-2">
                <Gauge className="size-4 text-muted-foreground" />

                <select
                    aria-label="Simulation speed"
                    value={speed}
                    onChange={(event) =>
                        setSpeed(
                            Number(event.target.value)
                        )
                    }
                    className="rounded-md border border-border bg-background px-2 py-2 text-xs"
                >
                    <option value={1}>1x</option>

                    <option value={2}>2x</option>

                    <option value={5}>5x</option>

                    <option value={10}>10x</option>
                </select>
            </div>

            <div className="flex items-center gap-2">
                <Timer className="size-4 text-muted-foreground" />

                <select
                    aria-label="Simulation duration"
                    value={duration}
                    disabled={active}
                    onChange={(event) =>
                        setDuration(
                            Number(event.target.value)
                        )
                    }
                    className="rounded-md border border-border bg-background px-2 py-2 text-xs disabled:opacity-40"
                >
                    <option value={10_000}>
                        10s
                    </option>

                    <option value={30_000}>
                        30s
                    </option>

                    <option value={60_000}>
                        60s
                    </option>
                </select>
            </div>

            <div className="mx-1 h-6 w-px bg-border" />

            <span className="font-mono text-xs text-muted-foreground">
                {(elapsed / 1000).toFixed(1)}s
            </span>

            <div className="flex items-center gap-1.5 text-xs capitalize">

                <span
                    className={`size-2 rounded-full ${running
                            ? "animate-pulse bg-green-500"
                            : paused
                                ? "bg-yellow-500"
                                : status === "error"
                                    ? "bg-red-500"
                                    : status === "completed"
                                        ? "bg-green-500"
                                        : "bg-muted-foreground"
                        }`}
                />

                {status}
            </div>
        </div>
    );
}