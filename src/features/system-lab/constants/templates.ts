import type { InfrastructureNode } from "../types/infrastructure.types";
import { defaults } from "../../../engine/types/topology.types";
export function makeNode(
  id: string,
  type: InfrastructureNode["data"]["componentType"],
  x: number,
  y: number,
  config: InfrastructureNode["data"]["config"] = {},
): InfrastructureNode {
  return {
    id,
    type: "infrastructure",
    position: { x, y },
    data: {
      label: id,
      componentType: type,
      status: "idle",
      config: { ...defaults[type], ...config },
    },
  };
}
function links(pairs: string[][]) {
  return pairs.map(([source, target], i) => ({
    id: `link-${i}`,
    source,
    target,
  }));
}
export const templates = [
  {
    name: "Client → Server",
    nodes: [
      makeNode("Client", "client", 0, 100),
      makeNode("Server", "server", 320, 100),
    ],
    edges: links([["Client", "Server"]]),
  },
  {
    name: "Balanced web service",
    nodes: [
      makeNode("Client", "client", 0, 140),
      makeNode("Balancer", "loadBalancer", 280, 140),
      makeNode("API A", "server", 570, 0),
      makeNode("API B", "server", 570, 300),
    ],
    edges: links([
      ["Client", "Balancer"],
      ["Balancer", "API A"],
      ["Balancer", "API B"],
    ]),
  },
  {
    name: "Cached application",
    nodes: [
      makeNode("Client", "client", 0, 100),
      makeNode("Gateway", "apiGateway", 270, 100),
      makeNode("API", "server", 540, 100),
      makeNode("Cache", "cache", 810, 100, { memory: 1 }),
      makeNode("Database", "database", 1080, 100),
    ],
    edges: links([
      ["Client", "Gateway"],
      ["Gateway", "API"],
      ["API", "Cache"],
      ["Cache", "Database"],
    ]),
  },
  {
    name: "Queue and workers",
    nodes: [
      makeNode("Client", "client", 0, 100),
      makeNode("Gateway", "apiGateway", 280, 100),
      makeNode("Queue", "messageQueue", 560, 100),
      makeNode("Worker", "server", 840, 100),
      makeNode("Database", "database", 1120, 100),
    ],
    edges: links([
      ["Client", "Gateway"],
      ["Gateway", "Queue"],
      ["Queue", "Worker"],
      ["Worker", "Database"],
    ]),
  },
  {
    name: "Edge and autoscaling",
    nodes: [
      makeNode("Client", "client", 0, 140, { requestsPerSecond: 500 }),
      makeNode("DNS", "dns", 250, 140),
      makeNode("CDN", "cdn", 500, 140, { cacheHitRate: 20 }),
      makeNode("API", "server", 750, 140, { capacity: 100 }),
      makeNode("Autoscaler", "autoScaler", 750, -150),
    ],
    edges: links([
      ["Client", "DNS"],
      ["DNS", "CDN"],
      ["CDN", "API"],
      ["Autoscaler", "API"],
    ]),
  },
];
