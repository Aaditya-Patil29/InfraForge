import type { InfrastructureNode } from "../types/infrastructure.types";

type GraphNode = {
    id: string;
    data: Pick<InfrastructureNode["data"], "componentType" | "label">;
};

type GraphEdge = {
    id: string;
    source: string;
    target: string;
};

export interface TopologyIssue {
    code:
    | "EMPTY_CANVAS"
    | "INVALID_NODE_ID"
    | "DUPLICATE_NODE_ID"
    | "UNSUPPORTED_COMPONENT"
    | "INVALID_EDGE_ID"
    | "DUPLICATE_EDGE_ID"
    | "DANGLING_EDGE"
    | "SELF_LOOP"
    | "INVALID_DIRECTION"
    | "DUPLICATE_CONNECTION"
    | "MULTIPLE_TARGETS"
    | "MISSING_CLIENT"
    | "MISSING_SERVER"
    | "DISCONNECTED_CLIENT";
    message: string;
    nodeId?: string;
    edgeId?: string;
}

function nameOf(node: GraphNode): string {
    return node.data.label.trim() || node.id;
}

/**
 * Phase 4.4 supports one direct Server connection per Client.
 * Multiple Clients can share a Server. An unused Server is allowed.
 */
export function validateTopology(
    nodes: readonly GraphNode[],
    edges: readonly GraphEdge[]
): TopologyIssue | null {
    if (nodes.length === 0) {
        return {
            code: "EMPTY_CANVAS",
            message: "Add a Client and a Server, then connect the Client to the Server.",
        };
    }

    const byId = new Map<string, GraphNode>();
    const clients: GraphNode[] = [];
    let hasServer = false;

    for (const node of nodes) {
        if (!node.id.trim()) {
            return {
                code: "INVALID_NODE_ID",
                message: "A component has a blank ID. Recreate that component.",
            };
        }

        if (byId.has(node.id)) {
            return {
                code: "DUPLICATE_NODE_ID",
                message: `Two components use ID "${node.id}". Give them unique IDs.`,
            };
        }

        byId.set(node.id, node);

        switch (node.data.componentType) {
            case "client":
                clients.push(node);
                break;
            case "server":
                hasServer = true;
                break;
            default:
                return {
                    code: "UNSUPPORTED_COMPONENT",
                    nodeId: node.id,
                    message: `"${nameOf(node)}" cannot run yet. This simulation supports only Clients and Servers.`,
                };
        }
    }

    const edgeIds = new Set<string>();
    const targetByClient = new Map<string, string>();

    for (const edge of edges) {
        if (!edge.id.trim()) {
            return {
                code: "INVALID_EDGE_ID",
                message: "A connection has a blank ID. Recreate the connection.",
            };
        }

        if (edgeIds.has(edge.id)) {
            return {
                code: "DUPLICATE_EDGE_ID",
                edgeId: edge.id,
                message: `Two connections use ID "${edge.id}". Give them unique IDs.`,
            };
        }

        edgeIds.add(edge.id);

        const source = byId.get(edge.source);
        const target = byId.get(edge.target);

        if (!source || !target) {
            return {
                code: "DANGLING_EDGE",
                edgeId: edge.id,
                message: `Connection "${edge.id}" points to a missing component. Recreate the connection.`,
            };
        }

        if (source.id === target.id) {
            return {
                code: "SELF_LOOP",
                nodeId: source.id,
                edgeId: edge.id,
                message: `Remove the connection from "${nameOf(source)}" to itself.`,
            };
        }

        if (
            source.data.componentType !== "client" ||
            target.data.componentType !== "server"
        ) {
            return {
                code: "INVALID_DIRECTION",
                nodeId: source.id,
                edgeId: edge.id,
                message: `Replace "${nameOf(source)}" → "${nameOf(target)}" with a connection from a Client to a Server.`,
            };
        }

        const previous = targetByClient.get(source.id);

        if (previous === target.id) {
            return {
                code: "DUPLICATE_CONNECTION",
                nodeId: source.id,
                edgeId: edge.id,
                message: `Remove the duplicate connection from "${nameOf(source)}" to "${nameOf(target)}".`,
            };
        }

        if (previous !== undefined) {
            return {
                code: "MULTIPLE_TARGETS",
                nodeId: source.id,
                edgeId: edge.id,
                message: `"${nameOf(source)}" leads to multiple Servers. Keep one outgoing connection.`,
            };
        }

        targetByClient.set(source.id, target.id);
    }

    if (clients.length === 0) {
        return {
            code: "MISSING_CLIENT",
            message: "Add a Client to generate traffic and connect it to a Server.",
        };
    }

    if (!hasServer) {
        return {
            code: "MISSING_SERVER",
            message: "Add a Server to receive traffic from the Client.",
        };
    }

    for (const client of clients) {
        if (!targetByClient.has(client.id)) {
            return {
                code: "DISCONNECTED_CLIENT",
                nodeId: client.id,
                message: `Connect "${nameOf(client)}" directly to one Server.`,
            };
        }
    }

    return null;
}