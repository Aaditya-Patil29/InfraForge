import {
    Globe,
    Server,
    Database,
    Network,
    Zap,
    Waypoints,
    ListOrdered,
    Cloud,
    GlobeLock,
    Scaling,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type {
    InfrastructureType,
} from "../types/infrastructure.types";

interface ComponentDefinition {
    label: string;
    description: string;
    icon: LucideIcon;
}

export const componentRegistry: Record<
    InfrastructureType,
    ComponentDefinition
> = {
    client: {
        label: "Client",
        description: "Generates incoming requests",
        icon: Globe,
    },

    server: {
        label: "Server",
        description: "Processes application requests",
        icon: Server,
    },

    database: {
        label: "Database",
        description: "Stores and retrieves data",
        icon: Database,
    },

    loadBalancer: {
        label: "Load Balancer",
        description: "Distributes incoming traffic",
        icon: Network,
    },

    cache: {
        label: "Cache",
        description: "Provides fast data access",
        icon: Zap,
    },

    apiGateway: {
        label: "API Gateway",
        description: "Manages and routes API requests",
        icon: Waypoints,
    },

    messageQueue: {
        label: "Message Queue",
        description: "Handles asynchronous messages",
        icon: ListOrdered,
    },

    cdn: {
        label: "CDN",
        description: "Delivers cached content",
        icon: Cloud,
    },

    dns: {
        label: "DNS",
        description: "Resolves domain names",
        icon: GlobeLock,
    },

    autoScaler: {
        label: "Auto Scaler",
        description: "Manages infrastructure scaling",
        icon: Scaling,
    },
};