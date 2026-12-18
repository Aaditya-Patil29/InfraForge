import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { DragEvent } from "react";

import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
} from "@xyflow/react";

import type {
  Edge,
  EdgeTypes,
  NodeTypes,
  ReactFlowInstance,
} from "@xyflow/react";

import { Map as MapIcon, Network } from "lucide-react";

import "@xyflow/react/dist/style.css";
import "../edges/traffic.css";

import InfrastructureNode from "../nodes/InfrastructureNode";
import TrafficEdge from "../edges/TrafficEdge";

import { componentRegistry } from "../constants/componentRegistry";

import { useSystemLabStore } from "../stores/systemLab.store";
import { useSimulationStore } from "../stores/simulation.store";

import type {
  InfrastructureNode as InfrastructureNodeType,
  InfrastructureType,
} from "../types/infrastructure.types";

// Canvas configuration

const MIN_MINIMAP_WIDTH = 480;

const MIN_MINIMAP_HEIGHT = 280;

// Register infrastructure nodes

const nodeTypes: NodeTypes = {
  infrastructure: InfrastructureNode,
};

// Register animated traffic edges

const edgeTypes: EdgeTypes = {
  traffic: TrafficEdge,
};

export default function SystemCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null);

  const reactFlowInstance = useRef<ReactFlowInstance<
    InfrastructureNodeType,
    Edge
  > | null>(null);

  // Canvas display preferences

  const [minimapEnabled, setMinimapEnabled] = useState(true);

  const [minimapFits, setMinimapFits] = useState(false);

  // Infrastructure store

  const nodes = useSystemLabStore((state) => state.nodes);

  const edges = useSystemLabStore((state) => state.edges);

  const onNodesChange = useSystemLabStore((state) => state.onNodesChange);

  const onEdgesChange = useSystemLabStore((state) => state.onEdgesChange);

  const onConnect = useSystemLabStore((state) => state.onConnect);

  const addNode = useSystemLabStore((state) => state.addNode);

  const selectNode = useSystemLabStore((state) => state.selectNode);

  // Simulation status

  const status = useSimulationStore(
    (state) => state.snapshot?.state.status ?? "idle",
  );

  const starting = useSimulationStore((state) => state.starting);
  const active = starting || status === "running" || status === "paused";

  // Observe actual canvas dimensions

  useEffect(() => {
    const element = canvasRef.current;

    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];

      if (!entry) return;

      const { width, height } = entry.contentRect;

      setMinimapFits(
        width >= MIN_MINIMAP_WIDTH && height >= MIN_MINIMAP_HEIGHT,
      );
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Determine minimap visibility

  const showMinimap = minimapEnabled && minimapFits;

  // Convert infrastructure edges into traffic edges

  const displayEdges = useMemo<Edge[]>(
    () =>
      edges.map((edge) => ({
        ...edge,
        type: "traffic",
      })),
    [edges],
  );

  // Handle component drag over canvas

  const onDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();

      event.dataTransfer.dropEffect = active ? "none" : "move";
    },
    [active],
  );

  // Handle component drop

  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();

      if (active) return;

      const type = event.dataTransfer.getData("application/infraforge");

      if (
        !type ||
        !Object.prototype.hasOwnProperty.call(componentRegistry, type) ||
        !reactFlowInstance.current
      ) {
        return;
      }

      const componentType = type as InfrastructureType;

      const position = reactFlowInstance.current.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addNode(componentType, position);
    },
    [active, addNode],
  );

  return (
    <div
      ref={canvasRef}
      className="
                absolute inset-0 overflow-hidden

                [&_.react-flow__controls]:overflow-hidden
                [&_.react-flow__controls]:rounded-md
                [&_.react-flow__controls]:border
                [&_.react-flow__controls]:border-border
                [&_.react-flow__controls]:bg-card
                [&_.react-flow__controls]:shadow-sm

                [&_.react-flow__controls-button]:border-border
                [&_.react-flow__controls-button]:bg-card
                [&_.react-flow__controls-button]:text-foreground

                [&_.react-flow__controls-button:hover]:bg-muted
                [&_.react-flow__controls-button_svg]:fill-current

                [&_.react-flow__minimap]:overflow-hidden
                [&_.react-flow__minimap]:rounded-md
                [&_.react-flow__minimap]:border
                [&_.react-flow__minimap]:border-border
                [&_.react-flow__minimap]:bg-card
                [&_.react-flow__minimap]:shadow-sm
            "
    >
      {/* Infrastructure canvas */}

      <ReactFlow<InfrastructureNodeType, Edge>
        nodes={nodes}
        edges={displayEdges}

        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}

        onNodesChange={onNodesChange}

        onEdgesChange={active ? undefined : onEdgesChange}

        onConnect={active ? undefined : onConnect}

        onDragOver={onDragOver}
        onDrop={onDrop}

        onInit={(instance) => {
          reactFlowInstance.current = instance;
        }}

        onNodeClick={(_, node) => {
          selectNode(node.id);
        }}

        onPaneClick={() => {
          selectNode(null);
        }}

        nodesDraggable={!active}
        nodesConnectable={!active}
        edgesReconnectable={false}

        deleteKeyCode={active ? null : ["Backspace", "Delete"]}

        panOnDrag
        zoomOnScroll
        zoomOnPinch
        zoomOnDoubleClick

        fitView

        fitViewOptions={{
          padding: 0.2,
          maxZoom: 1.2,
        }}

        minZoom={0.2}
        maxZoom={2}

        snapToGrid
        snapGrid={[20, 20]}

        style={{
          backgroundColor: "var(--background)",
        }}
      >
        {/* Canvas background */}

        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.2}
          color="var(--muted-foreground)"
          style={{
            opacity: 0.3,
          }}
        />

        {/* Canvas navigation controls */}

        <Controls showInteractive={!active} position="bottom-left" />

        {/* Responsive minimap */}

        {showMinimap && (
          <MiniMap
            pannable
            zoomable

            nodeColor="var(--primary)"
            maskColor="var(--muted)"

            position="bottom-right"

            style={{
              width: 140,
              height: 90,
              backgroundColor: "var(--card)",
            }}
          />
        )}
      </ReactFlow>

      {/* Minimap visibility control */}

      {minimapFits && nodes.length > 0 && (
        <button
          type="button"

          title={minimapEnabled ? "Hide minimap" : "Show minimap"}

          aria-label="Toggle infrastructure minimap"

          aria-pressed={minimapEnabled}

          onClick={() => setMinimapEnabled((current) => !current)}

          className={`absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-md border border-border shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
            minimapEnabled
              ? "bg-card text-primary hover:bg-muted"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          <MapIcon className="size-4" />
        </button>
      )}

      {/* Empty infrastructure canvas */}

      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <div className="max-w-xs text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-xl border border-border bg-card shadow-sm">
              <Network className="size-7 text-muted-foreground" />
            </div>

            <h2 className="text-base font-semibold">
              Build your infrastructure
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Drag components from the component panel onto the canvas and
              connect them to create your system architecture.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
