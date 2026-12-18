import { Play, Pause, Square, RotateCcw, Timer, Gauge } from "lucide-react";

import { useSimulationStore } from "../stores/simulation.store";

const buttonClass =
  "inline-flex h-8 shrink-0 items-center justify-center " +
  "gap-1.5 rounded-md border border-border px-2.5 " +
  "text-xs font-medium transition-colors " +
  "hover:bg-muted disabled:cursor-not-allowed " +
  "disabled:opacity-40 focus-visible:outline-2 " +
  "focus-visible:outline-primary";

const selectClass =
  "h-8 cursor-pointer rounded-md border border-border " +
  "bg-background px-2 text-xs font-medium " +
  "focus-visible:outline-2 focus-visible:outline-primary " +
  "disabled:cursor-not-allowed disabled:opacity-40";

export default function WorkspaceToolbar() {
  // Simulation status

  const status = useSimulationStore(
    (state) => state.snapshot?.state.status ?? "idle",
  );

  const speed = useSimulationStore((state) => state.speed);

  const duration = useSimulationStore((state) => state.duration);

  // Simulation actions

  const start = useSimulationStore((state) => state.start);

  const pause = useSimulationStore((state) => state.pause);

  const resume = useSimulationStore((state) => state.resume);

  const stop = useSimulationStore((state) => state.stop);

  const reset = useSimulationStore((state) => state.reset);

  const setSpeed = useSimulationStore((state) => state.setSpeed);

  const setDuration = useSimulationStore((state) => state.setDuration);

  const running = status === "running";

  const paused = status === "paused";

  const starting = useSimulationStore((state) => state.starting);
  const active = starting || running || paused;

  // Determine primary button state

  const primaryLabel = running ? "Pause" : paused ? "Resume" : "Start";

  const PrimaryIcon = running ? Pause : Play;

  const handlePrimaryAction = () => {
    if (running) {
      pause();
      return;
    }

    if (paused) {
      resume();
      return;
    }

    start();
  };

  return (
    <div
      role="group"
      aria-label="Simulation controls"
      className="flex min-w-0 flex-wrap items-center gap-2"
    >
      {/* Simulation playback controls */}

      <div className="flex shrink-0 items-center gap-1.5">
        {/* Start / Pause / Resume */}

        <button
          type="button"
          title={`${primaryLabel} simulation`}
          aria-label={`${primaryLabel} simulation`}
          onClick={handlePrimaryAction}
          disabled={starting}
          className={`inline-flex h-8 min-w-20 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
            running
              ? "border border-yellow-500/30 bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 dark:text-yellow-400"
              : "bg-primary text-primary-foreground hover:opacity-90"
          }`}
        >
          <PrimaryIcon className="size-3.5 shrink-0" />

          <span>{primaryLabel}</span>
        </button>

        {/* Stop */}

        <button
          type="button"
          disabled={!active}
          onClick={stop}
          title="Stop simulation"
          aria-label="Stop simulation"
          className={buttonClass}
        >
          <Square className="size-3.5 shrink-0" />

          <span className="hidden lg:inline">Stop</span>
        </button>

        {/* Reset */}

        <button
          type="button"
          onClick={reset}
          title="Reset simulation"
          aria-label="Reset simulation"
          className={buttonClass}
        >
          <RotateCcw className="size-3.5 shrink-0" />

          <span className="hidden xl:inline">Reset</span>
        </button>
      </div>

      {/* Separator */}

      <div aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />

      {/* Simulation settings */}

      <div className="flex shrink-0 items-center gap-2">
        {/* Simulation Duration */}

        <label className="flex items-center gap-1.5">
          <Timer
            aria-hidden="true"
            className="size-3.5 shrink-0 text-muted-foreground"
          />

          <span className="hidden text-xs text-muted-foreground xl:inline">
            Duration
          </span>

          <select
            aria-label="Simulation duration"
            title="Simulation duration"
            value={duration}
            disabled={active}
            onChange={(event) => setDuration(Number(event.target.value))}
            className={selectClass}
          >
            <option value={10_000}>10s</option>

            <option value={30_000}>30s</option>

            <option value={60_000}>60s</option>
          </select>
        </label>

        {/* Simulation Speed */}

        <label className="flex items-center gap-1.5">
          <Gauge
            aria-hidden="true"
            className="size-3.5 shrink-0 text-muted-foreground"
          />

          <span className="hidden text-xs text-muted-foreground xl:inline">
            Speed
          </span>

          <select
            aria-label="Simulation speed"
            title="Simulation speed"
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
            className={selectClass}
          >
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={5}>5x</option>
            <option value={10}>10x</option>
          </select>
        </label>
      </div>
    </div>
  );
}
