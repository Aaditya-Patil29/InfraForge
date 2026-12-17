import { useEffect } from "react";

import SystemCanvas from "../canvas/SystemCanvas";

import ComponentPanel from "../panels/ComponentPanel";

import PropertiesPanel from "../panels/PropertiesPanel";

import SimulationConsole from "../panels/SimulationConsole";

import SimulationMetrics from "../panels/SimulationMetrics";

import WorkspaceToolbar from "./WorkspaceToolbar";

import {
    useSimulationStore,
} from "../stores/simulation.store";

export default function SystemLabWorkspace() {
    const reset = useSimulationStore(
        (state) => state.reset
    );

    const status = useSimulationStore(
        (state) =>
            state.snapshot?.state.status ?? "idle"
    );

    const active =
        status === "running" ||
        status === "paused";

    useEffect(() => {
        return () => {
            reset();
        };
    }, [reset]);

    return (
        <div className="flex h-[calc(100vh-64px)] flex-col overflow-hidden bg-background text-foreground">

            {/* Workspace Header */}

            <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">

                <h1 className="text-lg font-semibold">
                    SystemLab
                </h1>

                <WorkspaceToolbar />
            </header>

            {/* Live Simulation Metrics */}

            <SimulationMetrics />

            {/* Main Workspace */}

            <div
                className="relative flex min-h-0 flex-1 overflow-hidden"
                inert={active}
            >

                {/* Left Component Panel */}

                <aside className="w-64 shrink-0 overflow-y-auto border-r border-border bg-card">

                    <ComponentPanel />
                </aside>

                {/* Infrastructure Canvas */}

                <section className="relative min-h-0 min-w-0 flex-1">

                    <SystemCanvas />
                </section>

                {/* Right Properties Panel */}

                <aside className="w-72 shrink-0 overflow-hidden border-l border-border bg-card">

                    <PropertiesPanel />
                </aside>
            </div>

            {active && (
                <div className="shrink-0 border-t border-border bg-muted/50 px-4 py-1.5 text-xs text-muted-foreground">
                    Workspace editing is locked during simulation.
                    Stop or reset to make changes.
                </div>
            )}

            {/* Bottom Simulation Console */}

            <section className="h-44 shrink-0 overflow-hidden border-t border-border bg-card">

                <SimulationConsole />
            </section>
        </div>
    );
}