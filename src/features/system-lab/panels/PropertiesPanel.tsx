import {
    Settings2,
    MousePointer2,
    Trash2,
    RotateCcw,
} from "lucide-react";

import {
    useSystemLabStore,
    defaultConfigs,
} from "../stores/systemLab.store";

import { componentRegistry } from "../constants/componentRegistry";

import type {
    InfrastructureConfig,
    InfrastructureType,
} from "../types/infrastructure.types";

type ConfigKey = keyof InfrastructureConfig;

interface ConfigField {
    key: ConfigKey;
    label: string;
    min?: number;
    max?: number;

    options?: {
        label: string;
        value: string;
    }[];
}

const configFields: Record<
    InfrastructureType,
    ConfigField[]
> = {
    client: [
        {
            key: "requestsPerSecond",
            label: "Requests per second",
            min: 1,
        },
        {
            key: "concurrentUsers",
            label: "Concurrent users",
            min: 1,
        },
    ],

    server: [
        {
            key: "cpuCores",
            label: "CPU cores",
            min: 1,
        },
        {
            key: "memory",
            label: "Memory (GB)",
            min: 1,
        },
        {
            key: "capacity",
            label: "Capacity (req/s)",
            min: 1,
        },
        {
            key: "latency",
            label: "Latency (ms)",
            min: 0,
        },
    ],

    database: [
        {
            key: "maxConnections",
            label: "Maximum connections",
            min: 1,
        },
        {
            key: "storage",
            label: "Storage (GB)",
            min: 1,
        },
        {
            key: "latency",
            label: "Query latency (ms)",
            min: 0,
        },
    ],

    loadBalancer: [
        {
            key: "algorithm",
            label: "Load balancing algorithm",
            options: [
                {
                    label: "Round Robin",
                    value: "roundRobin",
                },
                {
                    label: "Least Connections",
                    value: "leastConnections",
                },
                {
                    label: "Weighted Round Robin",
                    value: "weightedRoundRobin",
                },
                {
                    label: "Random",
                    value: "random",
                },
            ],
        },
        {
            key: "capacity",
            label: "Capacity (req/s)",
            min: 1,
        },
        {
            key: "latency",
            label: "Latency (ms)",
            min: 0,
        },
    ],

    cache: [
        {
            key: "memory",
            label: "Memory (GB)",
            min: 1,
        },
        {
            key: "ttl",
            label: "TTL (seconds)",
            min: 1,
        },
        {
            key: "evictionPolicy",
            label: "Eviction policy",
            options: [
                { label: "LRU", value: "LRU" },
                { label: "LFU", value: "LFU" },
                { label: "FIFO", value: "FIFO" },
            ],
        },
        {
            key: "latency",
            label: "Latency (ms)",
            min: 0,
        },
    ],

    apiGateway: [
        {
            key: "rateLimit",
            label: "Rate limit (req/s)",
            min: 1,
        },
        {
            key: "timeout",
            label: "Timeout (ms)",
            min: 1,
        },
        {
            key: "latency",
            label: "Latency (ms)",
            min: 0,
        },
    ],

    messageQueue: [
        {
            key: "queueSize",
            label: "Maximum queue size",
            min: 1,
        },
        {
            key: "processingRate",
            label: "Messages per second",
            min: 1,
        },
    ],

    cdn: [
        {
            key: "cacheHitRate",
            label: "Cache hit rate (%)",
            min: 0,
            max: 100,
        },
        {
            key: "latency",
            label: "Latency (ms)",
            min: 0,
        },
    ],

    dns: [
        {
            key: "ttl",
            label: "TTL (seconds)",
            min: 1,
        },
        {
            key: "latency",
            label: "Resolution latency (ms)",
            min: 0,
        },
    ],

    autoScaler: [
        {
            key: "minInstances",
            label: "Minimum instances",
            min: 1,
        },
        {
            key: "maxInstances",
            label: "Maximum instances",
            min: 1,
        },
        {
            key: "targetCPU",
            label: "Target CPU usage (%)",
            min: 1,
            max: 100,
        },
    ],
};

const inputClass =
    "w-full rounded-md border border-border " +
    "bg-background px-3 py-2 text-sm " +
    "text-foreground outline-none " +
    "transition-colors focus:border-primary";

export default function PropertiesPanel() {
    const selectedNode = useSystemLabStore(
        (state) =>
            state.nodes.find(
                (node) => node.id === state.selectedNodeId
            )
    );

    const updateNodeData = useSystemLabStore(
        (state) => state.updateNodeData
    );

    const updateNodeConfig = useSystemLabStore(
        (state) => state.updateNodeConfig
    );

    const deleteNode = useSystemLabStore(
        (state) => state.deleteNode
    );

    if (!selectedNode) {
        return (
            <div className="flex h-full flex-col">
                <div className="flex items-center gap-2 border-b border-border p-4">
                    <Settings2 className="size-4" />

                    <h2 className="text-sm font-semibold">
                        Properties
                    </h2>
                </div>

                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                    <MousePointer2 className="mb-4 size-8 text-muted-foreground" />

                    <h3 className="text-sm font-medium">
                        No component selected
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        Select an infrastructure component
                        to view and edit its configuration.
                    </p>
                </div>
            </div>
        );
    }

    const { id, data } = selectedNode;

    const definition =
        componentRegistry[data.componentType];

    const Icon = definition.icon;

    const fields = configFields[data.componentType];

    return (
        <div className="flex h-full min-h-0 flex-col">
            {/* Panel Header */}

            <div className="flex items-center gap-2 border-b border-border p-4">
                <Settings2 className="size-4" />

                <h2 className="text-sm font-semibold">
                    Properties
                </h2>
            </div>

            {/* Scrollable Configuration */}

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
                {/* Component Information */}

                <div className="flex items-center gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-5" />
                    </div>

                    <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold">
                            {definition.label}
                        </h3>

                        <p className="mt-1 text-xs text-muted-foreground">
                            {definition.description}
                        </p>
                    </div>
                </div>

                {/* General Settings */}

                <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        General
                    </h3>

                    <label className="block space-y-2">
                        <span className="text-xs font-medium">
                            Component name
                        </span>

                        <input
                            className={inputClass}
                            value={data.label}
                            onChange={(event) => {
                                updateNodeData(id, {
                                    label: event.target.value,
                                });
                            }}
                        />
                    </label>

                    <div className="space-y-2">
                        <span className="text-xs font-medium">
                            Component ID
                        </span>

                        <p className="break-all rounded-md border border-border bg-background p-2 font-mono text-xs text-muted-foreground">
                            {id}
                        </p>
                    </div>

                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">
                            Status
                        </span>

                        <span className="text-xs capitalize text-muted-foreground">
                            {data.status}
                        </span>
                    </div>
                </div>

                {/* Configuration Settings */}

                <div className="space-y-4 border-t border-border pt-5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Configuration
                    </h3>

                    {fields.map((field) => (
                        <label
                            key={field.key}
                            className="block space-y-2"
                        >
                            <span className="text-xs font-medium">
                                {field.label}
                            </span>

                            {field.options ? (
                                <select
                                    className={inputClass}
                                    value={String(
                                        data.config[field.key] ?? ""
                                    )}
                                    onChange={(event) => {
                                        updateNodeConfig(id, {
                                            [field.key]: event.target.value,
                                        });
                                    }}
                                >
                                    {field.options.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <input
                                    type="number"
                                    className={inputClass}
                                    min={field.min}
                                    max={field.max}
                                    step={1}
                                    value={data.config[field.key] ?? ""}
                                    onChange={(event) => {
                                        const value =
                                            event.target.valueAsNumber;

                                        if (!Number.isFinite(value)) {
                                            return;
                                        }

                                        if (
                                            field.min !== undefined &&
                                            value < field.min
                                        ) {
                                            return;
                                        }

                                        if (
                                            field.max !== undefined &&
                                            value > field.max
                                        ) {
                                            return;
                                        }

                                        if (
                                            field.key === "minInstances" &&
                                            value >
                                            (data.config.maxInstances ?? Infinity)
                                        ) {
                                            return;
                                        }

                                        if (
                                            field.key === "maxInstances" &&
                                            value <
                                            (data.config.minInstances ?? 1)
                                        ) {
                                            return;
                                        }

                                        updateNodeConfig(id, {
                                            [field.key]: value,
                                        });
                                    }}
                                />
                            )}
                        </label>
                    ))}
                </div>

                {/* Reset Configuration */}

                <button
                    type="button"
                    onClick={() => {
                        updateNodeConfig(
                            id,
                            defaultConfigs[data.componentType]
                        );
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-xs transition-colors hover:bg-muted"
                >
                    <RotateCcw className="size-3.5" />

                    Reset configuration
                </button>
            </div>

            {/* Delete Component */}

            <div className="shrink-0 border-t border-border p-4">
                <button
                    type="button"
                    onClick={() => deleteNode(id)}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
                >
                    <Trash2 className="size-4" />

                    Delete component
                </button>
            </div>
        </div>
    );
}