import {
    Globe,
    Network,
    Server,
    Database,
} from "lucide-react";

const nodes = [
    {
        id: "client",
        label: "Client",
        status: "HTTP Requests",
        icon: Globe,
        x: 20,
        y: 130,
    },
    {
        id: "lb",
        label: "Load Balancer",
        status: "Healthy",
        icon: Network,
        x: 220,
        y: 130,
    },
    {
        id: "server1",
        label: "Server 01",
        status: "Running",
        icon: Server,
        x: 440,
        y: 30,
    },
    {
        id: "server2",
        label: "Server 02",
        status: "Running",
        icon: Server,
        x: 440,
        y: 230,
    },
    {
        id: "database",
        label: "Database",
        status: "Connected",
        icon: Database,
        x: 660,
        y: 130,
    },
];

const connections = [
    "M180 175 H220",
    "M380 175 H410 V75 H440",
    "M380 175 H410 V275 H440",
    "M600 75 H630 V175 H660",
    "M600 275 H630 V175 H660",
];

export default function InfrastructurePreview() {
    return (
        <section className="mx-auto max-w-7xl px-6 pb-20">
            <div className="overflow-hidden rounded-xl border border-border bg-card">

                {/* Preview header */}
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-destructive" />
                            <span className="h-2.5 w-2.5 rounded-full bg-warning" />
                            <span className="h-2.5 w-2.5 rounded-full bg-success" />
                        </div>

                        <span className="text-sm text-muted-foreground">
                            Infrastructure Preview
                        </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-success">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
                        Simulation Demo
                    </div>
                </div>

                {/* Infrastructure canvas */}
                <div className="canvas-grid overflow-x-auto bg-background p-6">
                    <svg
                        viewBox="0 0 840 350"
                        className="mx-auto w-full min-w-[650px] max-w-5xl"
                        role="img"
                        aria-label="Distributed infrastructure architecture"
                    >
                        {/* Network connections */}
                        {connections.map((path, index) => (
                            <g key={path}>
                                <path
                                    d={path}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    className="text-primary/40"
                                />

                                <circle
                                    r="4"
                                    fill="currentColor"
                                    className="text-primary motion-reduce:hidden"
                                >
                                    <animateMotion
                                        dur={`${1.5 + index * 0.3}s`}
                                        repeatCount="indefinite"
                                        path={path}
                                    />
                                </circle>
                            </g>
                        ))}

                        {/* Infrastructure nodes */}
                        {nodes.map((node) => {
                            const Icon = node.icon;

                            return (
                                <foreignObject
                                    key={node.id}
                                    x={node.x}
                                    y={node.y}
                                    width="160"
                                    height="90"
                                >
                                    <div className="flex h-full flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card">
                                        <Icon
                                            size={24}
                                            className="text-primary"
                                        />

                                        <span className="text-sm font-medium">
                                            {node.label}
                                        </span>

                                        <span className="flex items-center gap-1.5 text-xs text-success">
                                            <span className="h-1.5 w-1.5 rounded-full bg-success" />
                                            {node.status}
                                        </span>
                                    </div>
                                </foreignObject>
                            );
                        })}
                    </svg>
                </div>

                {/* Preview statistics */}
                <div className="grid grid-cols-3 divide-x divide-border border-t border-border">
                    {[
                        { label: "Infrastructure Nodes", value: "5" },
                        { label: "Active Servers", value: "2" },
                        { label: "Architecture", value: "Distributed" },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className="p-4 text-center"
                        >
                            <p className="text-xs text-muted-foreground">
                                {stat.label}
                            </p>

                            <p className="mt-1 text-sm font-semibold sm:text-lg">
                                {stat.value}
                            </p>
                        </div>
                    ))}
                </div>

            </div>
        </section>
    );
}