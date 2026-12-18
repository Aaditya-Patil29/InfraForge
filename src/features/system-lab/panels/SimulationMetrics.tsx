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

import { useSimulationStore } from "../stores/simulation.store";

export default function SimulationMetrics() {
    const metrics = useSimulationStore(
        (state) => state.snapshot?.metrics
    );

    const hasResponses =
        (metrics?.availability.totalResponses ?? 0) > 0;

    const hasSuccess =
        (metrics?.throughput.successfulRequests ?? 0) > 0;

    const cards = [
        {
            label: "Total Requests",

            value:
                metrics?.throughput.totalRequests.toLocaleString() ??
                "0",

            icon: ArrowUpRight,

            color: "text-blue-500",
            background: "bg-blue-500/10",
        },

        {
            label: "Successful",

            value:
                metrics?.throughput.successfulRequests.toLocaleString() ??
                "0",

            icon: CheckCircle2,

            color: "text-green-500",
            background: "bg-green-500/10",
        },

        {
            label: "Failed",

            value:
                metrics?.throughput.failedRequests.toLocaleString() ??
                "0",

            icon: AlertTriangle,

            color: "text-red-500",
            background: "bg-red-500/10",
        },

        {
            label: "Pending",

            value:
                metrics?.throughput.pendingRequests.toLocaleString() ??
                "0",

            icon: Clock,

            color: "text-yellow-500",
            background: "bg-yellow-500/10",
        },

        {
            label: "Throughput",

            value:
                `${metrics?.throughput.requestsPerSecond ?? 0}/s`,

            icon: Zap,

            color: "text-purple-500",
            background: "bg-purple-500/10",
        },

        {
            label: "Avg. Latency",

            value: hasSuccess
                ? `${metrics?.latency.average.toFixed(1)} ms`
                : "\u2014",

            icon: Timer,

            color: "text-cyan-500",
            background: "bg-cyan-500/10",
        },

        {
            label: "Availability",

            value: hasResponses
                ? `${metrics?.availability.availability.toFixed(1)}%`
                : "\u2014",

            icon: ShieldCheck,

            color: "text-green-500",
            background: "bg-green-500/10",
        },

        {
            label: "Error Rate",

            value: hasResponses
                ? `${metrics?.errors.errorRate.toFixed(1)}%`
                : "\u2014",

            icon: Activity,

            color: "text-red-500",
            background: "bg-red-500/10",
        },
    ];

    return (
        <section
            aria-label="Live simulation metrics"
            tabIndex={0}
            className="min-w-0 shrink-0 overflow-x-auto border-b border-border bg-card focus-visible:outline-2 focus-visible:outline-primary"
        >

            {/* Single-row responsive metrics */}

            <div className="grid min-w-[960px] grid-cols-8 divide-x divide-border">

                {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            key={card.label}
                            className="min-w-0 px-3 py-2 transition-colors hover:bg-muted/30"
                        >

                            {/* Metric label */}

                            <div className="flex min-w-0 items-center gap-1.5">

                                <div
                                    className={`flex size-5 shrink-0 items-center justify-center rounded ${card.background}`}
                                >
                                    <Icon
                                        aria-hidden="true"
                                        className={`size-3 ${card.color}`}
                                    />
                                </div>

                                <span
                                    title={card.label}
                                    className="truncate text-[11px] font-medium text-muted-foreground"
                                >
                                    {card.label}
                                </span>

                            </div>

                            {/* Metric value */}

                            <p
                                title={card.value}
                                className="mt-1 truncate font-mono text-base font-semibold tracking-tight tabular-nums xl:text-lg"
                            >
                                {card.value}
                            </p>

                        </div>
                    );
                })}

            </div>

        </section>
    );
}