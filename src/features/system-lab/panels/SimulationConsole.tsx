import {
    useEffect,
    useRef,
} from "react";

import { Terminal } from "lucide-react";

import {
    useSimulationStore,
} from "../stores/simulation.store";

import type {
    SimulationLogLevel,
} from "../../../engine";

const logColors: Record<
    SimulationLogLevel,
    string
> = {
    info: "text-blue-500",

    success: "text-green-500",

    warning: "text-yellow-500",

    error: "text-red-500",
};

export default function SimulationConsole() {
    const snapshot = useSimulationStore(
        (state) => state.snapshot
    );

    const error = useSimulationStore(
        (state) => state.error
    );

    const containerRef =
        useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;

        if (container) {
            container.scrollTop =
                container.scrollHeight;
        }
    }, [snapshot]);

    return (
        <div className="flex h-full min-h-0 flex-col">

            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2.5">

                <div className="flex items-center gap-2">

                    <Terminal className="size-4 text-muted-foreground" />

                    <h2 className="text-sm font-semibold">
                        Simulation Console
                    </h2>
                </div>

                <span className="font-mono text-xs text-muted-foreground">
                    {snapshot?.logs.length ?? 0} logs
                </span>
            </div>

            <div
                ref={containerRef}
                className="min-h-0 flex-1 space-y-1 overflow-y-auto bg-background/50 p-3 font-mono text-xs"
            >
                {error && (
                    <div className="rounded-md border border-red-500/20 bg-red-500/5 p-2 text-red-500">
                        [ERROR] {error}
                    </div>
                )}

                {!snapshot && !error && (
                    <p className="text-muted-foreground">
                        Waiting for simulation...
                    </p>
                )}

                {snapshot?.logs.map((log) => (
                    <div
                        key={log.id}
                        className="flex items-start gap-3"
                    >
                        <span className="shrink-0 text-muted-foreground">
                            [
                            {(log.timestamp / 1000)
                                .toFixed(3)}
                            s]
                        </span>

                        <span
                            className={`w-16 shrink-0 uppercase ${logColors[log.level]}`}
                        >
                            {log.level}
                        </span>

                        <span className="break-all text-foreground">
                            {log.message}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}