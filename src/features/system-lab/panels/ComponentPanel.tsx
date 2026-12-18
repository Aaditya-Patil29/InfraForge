import { useReactFlow } from "@xyflow/react";
import { useSystemLabStore } from "../stores/systemLab.store";
import type { DragEvent } from "react";

import { GripVertical } from "lucide-react";

import { componentRegistry } from "../constants/componentRegistry";

import type { InfrastructureType } from "../types/infrastructure.types";

export default function ComponentPanel() {
  const flow = useReactFlow();
  const components = Object.entries(componentRegistry);

  const handleDragStart = (
    event: DragEvent<HTMLDivElement>,
    componentType: InfrastructureType,
  ) => {
    event.dataTransfer.setData("application/infraforge", componentType);

    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-4">
        <h2 className="text-sm font-semibold">Components</h2>

        <p className="mt-1 text-xs text-muted-foreground">
          Drag a component or press + to add it
        </p>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {components.map(([type, component]) => {
          const Icon = component.icon;

          return (
            <div
              key={type}
              draggable
              onDragStart={(event) =>
                handleDragStart(event, type as InfrastructureType)
              }
              title={component.description}
              className="
                flex cursor-grab items-center gap-3
                rounded-lg border border-border
                bg-background p-3
                transition-colors
                hover:border-primary
                hover:bg-primary/5
                active:cursor-grabbing
              "
            >
              <div className="rounded-md bg-primary/10 p-2">
                <Icon className="h-4 w-4 text-primary" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{component.label}</p>
              </div>

              <button
                type="button"
                aria-label={`Add ${component.label}`}
                className="tool"
                onClick={() =>
                  useSystemLabStore
                    .getState()
                    .addNode(
                      type as InfrastructureType,
                      flow.screenToFlowPosition({
                        x: window.innerWidth / 2,
                        y: window.innerHeight / 2,
                      }),
                    )
                }
              >
                +
              </button>
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
