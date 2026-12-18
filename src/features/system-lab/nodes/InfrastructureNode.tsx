import { memo } from "react";

import {
    Handle,
    Position,
} from "@xyflow/react";

import type { NodeProps } from "@xyflow/react";

import { componentRegistry } from "../constants/componentRegistry";

import { useSimulationStore } from "../stores/simulation.store";

import type {
    InfrastructureNode as InfrastructureNodeType,
    InfrastructureStatus,
} from "../types/infrastructure.types";

type VisualStatus =
    | InfrastructureStatus
    | "paused";

const statusStyles: Record<
    VisualStatus,
    {
        text: string;
        border: string;
        label: string;
    }
> = {
    idle: {
        text: "text-muted-foreground",
        border: "border-border",
        label: "Idle",
    },

    running: {
        text: "text-green-500",
        border: "border-green-500/60",
        label: "Running",
    },

    warning: {
        text: "text-red-500",
        border: "border-red-500/60",
        label: "Overloaded",
    },

    failed: {
        text: "text-red-500",
        border: "border-red-500",
        label: "Failed",
    },

    paused: {
        text: "text-yellow-500",
        border: "border-yellow-500/60",
        label: "Paused",
    },
};

function InfrastructureNode({
    id,
    data,
    selected,
}: NodeProps<InfrastructureNodeType>) {
    const component =
        componentRegistry[data.componentType];

    const Icon = component.icon;

    const simulationStatus = useSimulationStore(
        (state) =>
            state.snapshot?.state.status ?? "idle"
    );

    const engineStatus = useSimulationStore(
        (state) =>
            state.snapshot?.componentStatuses[id]
    );

    const resource = useSimulationStore(
        (state) =>
            state.snapshot?.metrics.resources.find(
                (item) => item.componentId === id
            )?.metrics
    );

    const active =
        simulationStatus === "running" ||
        simulationStatus === "paused";

    const status: VisualStatus =
        simulationStatus === "paused" &&
            engineStatus !== undefined &&
            engineStatus !== "idle" &&
            engineStatus !== "failed"
            ? "paused"
            : active
                ? engineStatus ?? data.status
                : data.status;

    const style = statusStyles[status];

    const isClient =
        data.componentType === "client";

    const isServer =
        data.componentType === "server";

    const utilization = Math.min(
        100,
        Math.max(
            0,
            resource?.utilization ?? 0
        )
    );

    const utilizationColor =
        utilization >= 90
            ? "bg-red-500"
            : utilization >= 70
                ? "bg-yellow-500"
                : "bg-green-500";

    return (
        <div
            className={`
                relative min-w-[180px] rounded-xl
                border bg-card px-5 py-4
                text-card-foreground shadow-sm
                transition-colors
                ${selected
                    ? "border-primary ring-2 ring-primary/20"
                    : style.border
                }
            `}
        >
            <Handle
                type="target"
                position={Position.Left}
                className="!h-3 !w-3 !border-background !bg-primary"
            />

            <div className="flex flex-col items-center gap-2">

                {/* Component Icon */}

                <div className="rounded-lg bg-primary/10 p-2.5">

                    <Icon className="h-6 w-6 text-primary" />

                </div>

                {/* Component Name */}

                <span className="text-sm font-semibold">
                    {data.label}
                </span>

                {/* Live Component Status */}

                <div
                    className={`
                        flex items-center gap-1.5
                        text-xs
                        ${style.text}
                    `}
                >
                    <span
                        className={`
                            h-2 w-2 rounded-full bg-current
                            ${status === "running"
                                ? "animate-pulse"
                                : ""
                            }
                        `}
                    />

                    {style.label}
                </div>

                {/* Client Traffic Configuration */}

                {isClient && (
                    <div className="mt-2 w-full border-t border-border pt-3 text-center">

                        <p className="text-[10px] text-muted-foreground">
                            Configured traffic
                        </p>

                        <p className="mt-1 font-mono text-xs font-semibold">
                            {
                                data.config.requestsPerSecond
                                ?? 100
                            } req/s
                        </p>

                    </div>
                )}

                {/* Server Metrics */}

                {isServer && (
                    <div className="mt-2 w-full space-y-3 border-t border-border pt-3">

                        <div className="text-center">

                            <p className="text-[10px] text-muted-foreground">
                                Capacity
                            </p>

                            <p className="mt-1 font-mono text-xs font-semibold">
                                {
                                    data.config.capacity
                                    ?? 1000
                                } req/s
                            </p>

                        </div>

                        {resource && (
                            <>
                                {/* Capacity Utilization */}

                                <div className="space-y-1.5">

                                    <div className="flex items-center justify-between gap-2 text-[10px]">

                                        <span className="text-muted-foreground">
                                            {active
                                                ? "Utilization"
                                                : "Last utilization"}
                                        </span>

                                        <span className="font-mono">
                                            {utilization.toFixed(1)}%
                                        </span>

                                    </div>

                                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">

                                        <div
                                            className={`
                                                h-full rounded-full
                                                transition-all duration-200
                                                ${utilizationColor}
                                            `}
                                            style={{
                                                width: `${utilization}%`,
                                            }}
                                        />

                                    </div>

                                </div>

                                {/* Request Statistics */}

                                <div className="grid grid-cols-2 gap-2 text-center">

                                    <div className="rounded-md bg-green-500/10 p-2">

                                        <p className="font-mono text-xs font-semibold text-green-500">
                                            {resource.successfulRequests}
                                        </p>

                                        <p className="text-[10px] text-muted-foreground">
                                            Success
                                        </p>

                                    </div>

                                    <div className="rounded-md bg-red-500/10 p-2">

                                        <p className="font-mono text-xs font-semibold text-red-500">
                                            {resource.failedRequests}
                                        </p>

                                        <p className="text-[10px] text-muted-foreground">
                                            Failed
                                        </p>

                                    </div>

                                </div>

                                <div className="flex items-center justify-between text-[10px]">

                                    <span className="text-muted-foreground">
                                        Active requests
                                    </span>

                                    <span className="font-mono">
                                        {resource.activeRequests}
                                    </span>

                                </div>
                            </>
                        )}

                    </div>
                )}

            </div>

            <Handle
                type="source"
                position={Position.Right}
                className="!h-3 !w-3 !border-background !bg-primary"
            />

        </div>
    );
}

export default memo(InfrastructureNode);