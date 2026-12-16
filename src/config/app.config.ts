export const APP_CONFIG = {
  name: "InfraForge",
  version: "0.1.0",
  tagline: "Build. Break. Learn.",

  description:
    "A free, interactive engineering playground for System Design and DevOps.",

  features: {
    systemLab: true,
    deployFlow: true,
    challengeLab: true,
  },

  storage: {
    databaseName: "infraforge",
    databaseVersion: 1,
  },

  simulation: {
    defaultSpeed: 1,
    minSpeed: 0.25,
    maxSpeed: 10,
    defaultTrafficRate: 100,
    metricsIntervalMs: 1000,
  },
} as const;