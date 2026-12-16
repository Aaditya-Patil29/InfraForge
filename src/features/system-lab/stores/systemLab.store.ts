
import { create } from "zustand";

import { addEdge } from "@xyflow/react";

import type {
    Edge,
    Connection,
    OnNodesChange,
    OnEdgesChange,
    XYPosition,
} from "@xyflow/react";

import type {
    InfrastructureNode,
    InfrastructureType,
    InfrastructureConfig,
    InfrastructureNodeData,
} from "../types/infrastructure.types";

import { componentRegistry } from "../constants/componentRegistry";

// Default infrastructure configurations

export const defaultConfigs: Record<
    InfrastructureType,
    InfrastructureConfig
> = {
    client: {
        requestsPerSecond: 100,
        concurrentUsers: 50,
    },

    server: {
        cpuCores: 4,
        memory: 8,
        capacity: 1000,
        latency: 50,
    },

    database: {
        maxConnections: 100,
        storage: 100,
        latency: 20,
    },

    loadBalancer: {
        algorithm: "roundRobin",
        capacity: 10000,
        latency: 5,
    },

    cache: {
        memory: 2,
        ttl: 300,
        evictionPolicy: "LRU",
        latency: 2,
    },

    apiGateway: {
        rateLimit: 1000,
        timeout: 5000,
        latency: 10,
    },

    messageQueue: {
        queueSize: 10000,
        processingRate: 500,
    },

    cdn: {
        cacheHitRate: 90,
        latency: 10,
    },

    dns: {
        ttl: 300,
        latency: 5,
    },

    autoScaler: {
        minInstances: 1,
        maxInstances: 10,
        targetCPU: 70,
    },
};

// Default edge styling

const edgeStyle = {
    stroke: "var(--primary)",
    strokeWidth: 2,
};

// Initial infrastructure nodes

const initialNodes: InfrastructureNode[] = [
    {
        id: "client-1",
        type: "infrastructure",
        position: { x: 100, y: 100 },

        data: {
            label: "Client",
            componentType: "client",
            status: "idle",
            config: { ...defaultConfigs.client },
        },
    },

    {
        id: "server-1",
        type: "infrastructure",
        position: { x: 400, y: 100 },

        data: {
            label: "Server",
            componentType: "server",
            status: "idle",
            config: { ...defaultConfigs.server },
        },
    },
];

// Initial connections

const initialEdges: Edge[] = [
    {
        id: "client-server",
        source: "client-1",
        target: "server-1",
        type: "smoothstep",
        style: edgeStyle,
    },
];

// SystemLab state interface

interface SystemLabState {
    nodes: InfrastructureNode[];

    edges: Edge[];

    selectedNodeId: string | null;

    onNodesChange: OnNodesChange<InfrastructureNode>;

    onEdgesChange: OnEdgesChange<Edge>;

    onConnect: (connection: Connection) => void;

    addNode: (
        type: InfrastructureType,
        position: XYPosition
    ) => void;

    selectNode: (id: string | null) => void;

    updateNodeData: (
        id: string,
        data: Partial<InfrastructureNodeData>
    ) => void;

    updateNodeConfig: (
        id: string,
        config: Partial<InfrastructureConfig>
    ) => void;

    deleteNode: (id: string) => void;
}

// Zustand store

export const useSystemLabStore = create<SystemLabState>(
    (set) => ({
        nodes: initialNodes,

        edges: initialEdges,

        selectedNodeId: null,

        // Handle React Flow v13 node changes

        onNodesChange: (changes) =>
            set((state) => {
                const nodes: InfrastructureNode[] =
                    changes.applyTo(state.nodes);

                const nodeIds = new Set(
                    nodes.map((node) => node.id)
                );

                const selectedNodeId = nodes.some(
                    (node) =>
                        node.id === state.selectedNodeId &&
                        node.selected
                )
                    ? state.selectedNodeId
                    : nodes.find((node) => node.selected)?.id ??
                    null;

                return {
                    nodes,

                    selectedNodeId,

                    edges: state.edges.filter(
                        (edge) =>
                            nodeIds.has(edge.source) &&
                            nodeIds.has(edge.target)
                    ),
                };
            }),

        // Handle React Flow v13 edge changes

        onEdgesChange: (changes) =>
            set((state) => ({
                edges: changes.applyTo(state.edges),
            })),

        // Create a connection

        onConnect: (connection) =>
            set((state) => ({
                edges: addEdge(
                    {
                        ...connection,
                        type: "smoothstep",
                        style: edgeStyle,
                    },
                    state.edges
                ),
            })),

        // Add infrastructure component

        addNode: (type, position) =>
            set((state) => {
                const newNode: InfrastructureNode = {
                    id: crypto.randomUUID(),

                    type: "infrastructure",

                    position,

                    selected: true,

                    data: {
                        label: componentRegistry[type].label,

                        componentType: type,

                        status: "idle",

                        config: {
                            ...defaultConfigs[type],
                        },
                    },
                };

                return {
                    nodes: [
                        ...state.nodes.map((node) => ({
                            ...node,
                            selected: false,
                        })),

                        newNode,
                    ],

                    selectedNodeId: newNode.id,
                };
            }),

        // Select or deselect a node

        selectNode: (id) =>
            set((state) => ({
                selectedNodeId: id,

                nodes: state.nodes.map((node) => ({
                    ...node,

                    selected: node.id === id,
                })),
            })),

        // Update node information

        updateNodeData: (id, data) =>
            set((state) => ({
                nodes: state.nodes.map((node) =>
                    node.id === id
                        ? {
                            ...node,

                            data: {
                                ...node.data,
                                ...data,
                            },
                        }
                        : node
                ),
            })),

        // Update infrastructure configuration

        updateNodeConfig: (id, config) =>
            set((state) => ({
                nodes: state.nodes.map((node) =>
                    node.id === id
                        ? {
                            ...node,

                            data: {
                                ...node.data,

                                config: {
                                    ...node.data.config,
                                    ...config,
                                },
                            },
                        }
                        : node
                ),
            })),

        // Delete node and connected edges

        deleteNode: (id) =>
            set((state) => ({
                nodes: state.nodes.filter(
                    (node) => node.id !== id
                ),

                edges: state.edges.filter(
                    (edge) =>
                        edge.source !== id &&
                        edge.target !== id
                ),

                selectedNodeId:
                    state.selectedNodeId === id
                        ? null
                        : state.selectedNodeId,
            })),
    })
);
