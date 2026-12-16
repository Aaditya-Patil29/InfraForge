import SystemCanvas from "../canvas/SystemCanvas";

import ComponentPanel from "../panels/ComponentPanel";

import PropertiesPanel from "../panels/PropertiesPanel";

export default function SystemLabWorkspace() {
    return (
        <div className="flex h-[calc(100vh-64px)] flex-col overflow-hidden bg-background text-foreground">
            {/* Workspace Header */}

            <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4">
                <h1 className="text-lg font-semibold">
                    SystemLab
                </h1>
            </header>

            {/* Main Workspace */}

            <div className="flex min-h-0 flex-1 overflow-hidden">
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

            {/* Bottom Simulation Console */}

            <section className="h-40 shrink-0 overflow-y-auto border-t border-border bg-card p-4">
                <h2 className="text-sm font-semibold">
                    Simulation Console
                </h2>

                <p className="mt-3 font-mono text-xs text-muted-foreground">
                    Waiting for simulation...
                </p>
            </section>
        </div>
    );
}