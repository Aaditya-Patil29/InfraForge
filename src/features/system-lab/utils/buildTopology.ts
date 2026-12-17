import type { Edge } from "@xyflow/react";

import {
    NetworkTopology,
    NetworkLink,
    Client,
    Server,
} from "../../../engine";

import type {
    InfrastructureNode,
} from "../types/infrastructure.types";

export function buildTopology(
    nodes: InfrastructureNode[],
    edges: Edge[]
): NetworkTopology {
    const topology = new NetworkTopology();

    if (nodes.length === 0) {
        throw new Error(
            "Add infrastructure components first"
        );
    }

    for (const node of nodes) {
        const { data } = node;

        const config = data.config;

        switch (data.componentType) {
            case "client": {
                topology.addComponent(
                    new Client({
                        id: node.id,

                        name: data.label,

                        type: "client",

                        requestsPerSecond:
                            config.requestsPerSecond ?? 100,

                        concurrentUsers:
                            config.concurrentUsers ?? 50,
                    })
                );

                break;
            }

            case "server": {
                topology.addComponent(
                    new Server({
                        id: node.id,

                        name: data.label,

                        type: "server",

                        cpuCores:
                            config.cpuCores ?? 4,

                        memory:
                            config.memory ?? 8,

                        capacity:
                            config.capacity ?? 1000,

                        latency:
                            config.latency ?? 50,
                    })
                );

                break;
            }

            default: {
                throw new Error(
                    `${data.label} is not supported ` +
                    "by Simulation Engine V1 yet"
                );
            }
        }
    }

    for (const edge of edges) {
        const source =
            topology.getComponent(edge.source);

        const target =
            topology.getComponent(edge.target);

        if (
            !(source instanceof Client) ||
            !(target instanceof Server)
        ) {
            throw new Error(
                "V1 supports Client → Server connections only"
            );
        }

        topology.addLink(
            new NetworkLink({
                id: edge.id,

                sourceId: edge.source,

                targetId: edge.target,

                latency: 10,

                enabled: true,
            })
        );
    }

    return topology;
}