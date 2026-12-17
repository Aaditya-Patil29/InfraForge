export type ComponentType =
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

export type ComponentStatus =
    | "idle"
    | "running"
    | "warning"
    | "failed";

export interface ComponentConfig {
    id: string;
    name: string;
    type: ComponentType;
}

export interface ClientConfig extends ComponentConfig {
    type: "client";
    requestsPerSecond: number;
    concurrentUsers: number;
}

export interface ServerConfig extends ComponentConfig {
    type: "server";
    cpuCores: number;
    memory: number;
    capacity: number;
    latency: number;
}

export interface ComponentMetrics {
    receivedRequests: number;
    successfulRequests: number;
    failedRequests: number;
    activeRequests: number;
    utilization: number;
}