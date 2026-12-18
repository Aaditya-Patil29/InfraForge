import type { Edge } from "@xyflow/react";
import type { InfrastructureNode } from "../types/infrastructure.types";
import { NetworkTopology, NetworkLink } from "../../../engine";
import { Service } from "../../../engine/infrastructure/Service";
import { validateTopology } from "../../../engine/utils/validateTopology";
import type { TopologyModel } from "../../../engine/types/topology.types";
export function toModel(
  nodes: InfrastructureNode[],
  edges: Edge[],
): TopologyModel {
  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      name: node.data.label,
      type: node.data.componentType,
      config: node.data.config,
    })),
    links: edges.map((edge) => ({
      id: edge.id,
      sourceId: edge.source,
      targetId: edge.target,
      latency: Number(edge.data?.latency ?? 10),
      enabled: edge.data?.enabled !== false,
    })),
  };
}
export function buildTopology(
  nodes: InfrastructureNode[],
  edges: Edge[],
): NetworkTopology {
  const model = toModel(nodes, edges);
  const error = validateTopology(model);
  if (error) throw new Error(error.message);
  const topology = new NetworkTopology();
  for (const node of model.nodes) topology.addComponent(new Service(node));
  for (const link of model.links) topology.addLink(new NetworkLink(link));
  return topology;
}
