import { defaults } from "../types/topology.types";
import type { TopologyModel, TopologyNode } from "../types/topology.types";
export interface TopologyIssue {
  message: string;
  nodeId?: string;
  edgeId?: string;
}
const allowed: Record<string, string[]> = {
  client: ["server", "loadBalancer", "dns", "cdn", "apiGateway"],
  dns: ["cdn", "apiGateway", "loadBalancer", "server"],
  cdn: ["apiGateway", "loadBalancer", "server"],
  apiGateway: ["loadBalancer", "server", "cache", "messageQueue"],
  loadBalancer: ["server"],
  server: ["database", "cache", "messageQueue"],
  cache: ["database", "server"],
  messageQueue: ["server", "database"],
  database: [],
  autoScaler: ["server"],
};
function configError(node: TopologyNode): string | undefined {
  const config = { ...defaults[node.type], ...node.config };
  for (const [key, value] of Object.entries(config)) {
    if (typeof value === "number") {
      if (!Number.isFinite(value) || value < 0 || value > 1e7)
        return `${key} must be between 0 and 10,000,000.`;
      if (!["latency", "ttl", "cacheHitRate"].includes(key) && value <= 0)
        return `${key} must be positive.`;
      if (
        [
          "capacity",
          "queueSize",
          "maxConnections",
          "minInstances",
          "maxInstances",
          "concurrentUsers",
        ].includes(key) &&
        !Number.isInteger(value)
      )
        return `${key} must be an integer.`;
    } else if (typeof defaults[node.type][key] === "number")
      return `${key} must be numeric.`;
  }
  if (Number(config.cacheHitRate) > 100 || Number(config.targetCPU) > 100)
    return "Percentage must be at most 100.";
  if (
    Number(config.minInstances) > Number(config.maxInstances) ||
    Number(config.maxInstances) > 100
  )
    return "Use 1–100 instances, with minimum at most maximum.";
  if (
    node.type === "loadBalancer" &&
    ![
      "roundRobin",
      "leastConnections",
      "weightedRoundRobin",
      "random",
    ].includes(String(config.algorithm))
  )
    return "Choose a supported load balancing algorithm.";
  if (
    node.type === "apiGateway" &&
    !["tokenBucket", "slidingWindow"].includes(String(config.algorithm))
  )
    return "Choose Token Bucket or Sliding Window.";
  if (
    node.type === "cache" &&
    !["LRU", "LFU", "FIFO"].includes(String(config.evictionPolicy))
  )
    return "Choose LRU, LFU or FIFO.";
}
export function validateTopology(model: TopologyModel): TopologyIssue | null {
  if (!model.nodes.length)
    return { message: "Add a Client and a Server to begin." };
  if (model.nodes.length > 150 || model.links.length > 300)
    return { message: "Use up to 150 components and 300 connections." };
  const nodes = new Map<string, TopologyNode>();
  for (const node of model.nodes) {
    if (!node.id || nodes.has(node.id))
      return { message: "Component IDs must be unique and nonempty." };
    if (!Object.hasOwn(defaults, node.type))
      return { message: "Unknown component type.", nodeId: node.id };
    nodes.set(node.id, node);
    const error = configError(node);
    if (error) return { message: `${node.name}: ${error}`, nodeId: node.id };
  }
  const outgoing = new Map<string, string[]>();
  const ids = new Set<string>();
  const pairs = new Set<string>();
  const controlled = new Set<string>();
  for (const link of model.links) {
    const source = nodes.get(link.sourceId),
      target = nodes.get(link.targetId);
    if (!source || !target)
      return {
        message: "A connection references a missing component.",
        edgeId: link.id,
      };
    if (
      ids.has(link.id) ||
      pairs.has(JSON.stringify([link.sourceId, link.targetId]))
    )
      return { message: "Remove the duplicate connection.", edgeId: link.id };
    ids.add(link.id);
    pairs.add(JSON.stringify([link.sourceId, link.targetId]));
    if (!allowed[source.type].includes(target.type))
      return {
        message: `${source.name} cannot forward to ${target.name}. See the connection rules in Documentation.`,
        nodeId: source.id,
      };
    if (
      !Number.isFinite(link.latency) ||
      link.latency < 0 ||
      link.latency > 60000
    )
      return { message: "Link latency must be between 0 and 60,000 ms." };
    if (source.type === "autoScaler") {
      if (controlled.has(target.id))
        return {
          message: "A server can have one autoscaler.",
          nodeId: target.id,
        };
      controlled.add(target.id);
    }
    if (link.enabled)
      outgoing.set(source.id, [...(outgoing.get(source.id) ?? []), target.id]);
  }
  for (const node of nodes.values()) {
    const count = outgoing.get(node.id)?.length ?? 0;
    if (!["database", "server"].includes(node.type) && !count)
      return {
        message: `Connect ${node.name} to a destination.`,
        nodeId: node.id,
      };
    if (
      !["loadBalancer", "autoScaler", "server"].includes(node.type) &&
      count > 1
    )
      return {
        message: `${node.name} needs a single destination.`,
        nodeId: node.id,
      };
  }
  const visiting = new Set<string>(),
    visited = new Set<string>();
  function cycle(id: string): boolean {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const link of model.links.filter((link) => link.sourceId === id))
      if (cycle(link.targetId)) return true;
    visiting.delete(id);
    visited.add(id);
    return false;
  }
  for (const id of nodes.keys())
    if (cycle(id))
      return { message: "Remove the circular request route.", nodeId: id };
  if (!model.nodes.some((node) => node.type === "client"))
    return { message: "Add a Client to generate requests." };
  return null;
}
