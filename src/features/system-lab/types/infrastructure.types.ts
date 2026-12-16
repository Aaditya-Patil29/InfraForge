import type { Node } from "@xyflow/react";

export type InfrastructureType =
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

export type InfrastructureStatus =
    | "idle"
    | "running"
    | "warning"
    | "failed";

export type InfrastructureConfig = {
    requestsPerSecond?: number;
    concurrentUsers?: number;

    cpuCores?: number;
    memory?: number;
    capacity?: number;
    latency?: number;

    maxConnections?: number;
    storage?: number;

    algorithm?: string;

    ttl?: number;
    evictionPolicy?: string;

    rateLimit?: number;
    timeout?: number;

    queueSize?: number;
    processingRate?: number;

    cacheHitRate?: number;

    minInstances?: number;
    maxInstances?: number;
    targetCPU?: number;
};

export type InfrastructureNodeData = {
    label: string;
    componentType: InfrastructureType;
    status: InfrastructureStatus;
    config: InfrastructureConfig;
};

export type InfrastructureNode = Node<
    InfrastructureNodeData,
    "infrastructure"
>;