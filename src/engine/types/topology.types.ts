export type ComponentKind =
  | "client"
  | "server"
  | "database"
  | "loadBalancer"
  | "cache"
  | "apiGateway"
  | "messageQueue"
  | "cdn"
  | "dns"
  | "autoScaler";
export type Settings = Record<string, number | string>;
export interface TopologyNode {
  id: string;
  name: string;
  type: ComponentKind;
  config: Settings;
}
export interface TopologyLink {
  id: string;
  sourceId: string;
  targetId: string;
  latency: number;
  enabled: boolean;
}
export interface TopologyModel {
  nodes: TopologyNode[];
  links: TopologyLink[];
}
export const defaults: Record<ComponentKind, Settings> = {
  client: { requestsPerSecond: 100, concurrentUsers: 50 },
  server: { cpuCores: 4, memory: 8, capacity: 1000, latency: 50 },
  database: { maxConnections: 100, storage: 100, latency: 20 },
  loadBalancer: { algorithm: "roundRobin", capacity: 10000, latency: 5 },
  cache: { memory: 2, ttl: 300, evictionPolicy: "LRU", latency: 2 },
  apiGateway: {
    rateLimit: 1000,
    timeout: 5000,
    latency: 10,
    algorithm: "tokenBucket",
  },
  messageQueue: { queueSize: 10000, processingRate: 500 },
  cdn: { cacheHitRate: 90, latency: 10 },
  dns: { ttl: 300, latency: 5 },
  autoScaler: { minInstances: 1, maxInstances: 10, targetCPU: 70 },
};
