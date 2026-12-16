import { useCallback, useRef } from "react";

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
    NodeTypes,
    ReactFlowInstance,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import InfrastructureNode from "../nodes/InfrastructureNode";

import { componentRegistry } from "../constants/componentRegistry";

import { useSystemLabStore } from "../stores/systemLab.store";

import type {
    InfrastructureNode as InfrastructureNodeType,
    InfrastructureType,
} from "../types/infrastructure.types";

const nodeTypes: NodeTypes = {
    infrastructure: InfrastructureNode,
};

export default function SystemCanvas() {
    const reactFlowInstance = useRef<
        ReactFlowInstance<InfrastructureNodeType, Edge> | null
    >(null);

    const nodes = useSystemLabStore(
        (state) => state.nodes
    );

    const edges = useSystemLabStore(
        (state) => state.edges
    );

    const onNodesChange = useSystemLabStore(
        (state) => state.onNodesChange
    );

    const onEdgesChange = useSystemLabStore(
        (state) => state.onEdgesChange
    );

    const onConnect = useSystemLabStore(
        (state) => state.onConnect
    );

    const addNode = useSystemLabStore(
        (state) => state.addNode
    );

    const selectNode = useSystemLabStore(
        (state) => state.selectNode
    );

    const onDragOver = useCallback(
        (event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();

            event.dataTransfer.dropEffect = "move";
        },
        []
    );

    const onDrop = useCallback(
        (event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();

            const type = event.dataTransfer.getData(
                "application/infraforge"
            );

            if (
                !type ||
                !Object.prototype.hasOwnProperty.call(
                    componentRegistry,
                    type
                ) ||
                !reactFlowInstance.current
            ) {
                return;
            }

            const componentType =
                type as InfrastructureType;

            const position =
                reactFlowInstance.current.screenToFlowPosition({
                    x: event.clientX,
                    y: event.clientY,
                });

            addNode(componentType, position);
        },
        [addNode]
    );

    return (
        <div className="absolute inset-0">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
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
                fitView
                fitViewOptions={{
                    padding: 0.15,
                    maxZoom: 1,
                }}
                minZoom={0.2}
                maxZoom={2}
                snapToGrid
                snapGrid={[20, 20]}
                style={{
                    backgroundColor: "var(--background)",
                }}
            >
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={20}
                    size={1.2}
                    color="var(--muted-foreground)"
                    style={{ opacity: 0.3 }}
                />

                <Controls />

                <MiniMap
                    pannable
                    zoomable
                    nodeColor="var(--primary)"
                    style={{
                        width: 150,
                        height: 100,
                    }}
                />
            </ReactFlow>
        </div>
    );
}