import { memo } from "react";

import {
    Handle,
    Position,
} from "@xyflow/react";

import type { NodeProps } from "@xyflow/react";

import { componentRegistry } from "../constants/componentRegistry";

import type {
    InfrastructureNode as InfrastructureNodeType,
    InfrastructureStatus,
} from "../types/infrastructure.types";

const statusColors: Record<
    InfrastructureStatus,
    string
> = {
    idle: "text-muted-foreground",
    running: "text-success",
    warning: "text-warning",
    failed: "text-destructive",
};

function InfrastructureNode({
    data,
    selected,
}: NodeProps<InfrastructureNodeType>) {
    const component =
        componentRegistry[data.componentType];

    const Icon = component.icon;

    return (
        <div
            className={`
        relative min-w-[180px] rounded-xl
        border bg-card px-5 py-4
        text-card-foreground shadow-sm
        transition-colors
        ${selected
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-border"
                }
      `}
        >
            <Handle
                type="target"
                position={Position.Left}
                className="!h-3 !w-3 !border-background !bg-primary"
            />

            <div className="flex flex-col items-center gap-2">
                <div className="rounded-lg bg-primary/10 p-2.5">
                    <Icon className="h-6 w-6 text-primary" />
                </div>

                <span className="text-sm font-semibold">
                    {data.label}
                </span>

                <div
                    className={`
            flex items-center gap-1.5
            text-xs capitalize
            ${statusColors[data.status]}
          `}
                >
                    <span className="h-2 w-2 rounded-full bg-current" />

                    {data.status}
                </div>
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