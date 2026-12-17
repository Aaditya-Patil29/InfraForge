import {
    Activity,
    Zap,
    Timer,
    ShieldCheck,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    Clock,
} from "lucide-react";

import {
    useSimulationStore,
} from "../stores/simulation.store";

export default function SimulationMetrics() {
    const snapshot = useSimulationStore(
        (state) => state.snapshot
    );

    const metrics = snapshot?.metrics;

    const hasResponses =
        (metrics?.availability.totalResponses ?? 0) > 0;

    const hasSuccess =
        (metrics?.throughput.successfulRequests ?? 0) > 0;

    const cards = [
        {
            label: "Total Requests",

            value:
                metrics?.throughput.totalRequests
                    .toLocaleString() ?? "0",

            icon: ArrowUpRight,

            color: "text-blue-500",
        },

        {
            label: "Successful",

            value:
                metrics?.throughput.successfulRequests
                    .toLocaleString() ?? "0",

            icon: CheckCircle2,

            color: "text-green-500",
        },

        {
            label: "Failed",

            value:
                metrics?.throughput.failedRequests
                    .toLocaleString() ?? "0",

            icon: AlertTriangle,

            color: "text-red-500",
        },

        {
            label: "Pending",

            value:
                metrics?.throughput.pendingRequests
                    .toLocaleString() ?? "0",

            icon: Clock,

            color: "text-yellow-500",
        },

        {
            label: "Throughput",

            value:
                `${metrics?.throughput.requestsPerSecond ?? 0}/s`,

            icon: Zap,

            color: "text-purple-500",
        },

        {
            label: "Avg. Latency",

            value: hasSuccess
                ? `${metrics?.latency.average.toFixed(1)} ms`
                : "—",

            icon: Timer,

            color: "text-cyan-500",
        },

        {
            label: "Availability",

            value: hasResponses
                ? `${metrics?.availability.availability.toFixed(1)}%`
                : "—",

            icon: ShieldCheck,

            color: "text-green-500",
        },

        {
            label: "Error Rate",

            value: hasResponses
                ? `${metrics?.errors.errorRate.toFixed(1)}%`
                : "—",

            icon: Activity,

            color: "text-red-500",
        },
    ];

    return (
        <div className="grid shrink-0 grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4 xl:grid-cols-8">

            {cards.map((card) => {
                const Icon = card.icon;

                return (
                    <div
                        key={card.label}
                        className="min-w-0 bg-card px-3 py-3"
                    >
                        <div className="flex items-center gap-1.5">

                            <Icon
                                className={`size-3.5 shrink-0 ${card.color}`}
                            />

                            <span className="truncate text-xs text-muted-foreground">
                                {card.label}
                            </span>
                        </div>

                        <p className="mt-2 truncate font-mono text-lg font-semibold tabular-nums">
                            {card.value}
                        </p>
                    </div>
                );
            })}
        </div>
    );
}