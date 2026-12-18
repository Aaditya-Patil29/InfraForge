import type { ControllerSnapshot } from "../../../engine";
import type { TopologyModel } from "../../../engine/types/topology.types";
export const challenges = [
  {
    id: "balance",
    name: "Share the load",
    description:
      "Serve 300 requests/s using a load balancer and at least two servers. Keep each server at 200 requests/s or less, and reach 99% availability.",
    template: 1,
    rate: 300,
  },
  {
    id: "cache",
    name: "Protect the database",
    description:
      "Serve 100 requests/s with a cache in front of a database. Achieve at least 60% cache hits and 99% availability over a 30-second run.",
    template: 2,
    rate: 100,
  },
  {
    id: "limit",
    name: "Control the burst",
    description:
      "Send 300 requests/s through a gateway limited to 100 requests/s. Use sliding-window limiting and reject at least 40% with HTTP 429.",
    template: 2,
    rate: 300,
  },
];
export function gradeChallenge(
  id: string,
  model: TopologyModel,
  snapshot: ControllerSnapshot,
  duration: number,
) {
  const task = challenges.find((c) => c.id === id);
  if (!task) return ["Unknown challenge"];
  const errors: string[] = [];
  const nodes = model.nodes;
  const resources = snapshot.metrics.resources;
  if (snapshot.state.status !== "completed")
    errors.push("Complete the run first.");
  if (duration !== 30000) errors.push("Use a 30-second duration.");
  const clients = nodes.filter((n) => n.type === "client");
  if (
    clients.length !== 1 ||
    Number(clients[0].config.requestsPerSecond) !== task.rate
  )
    errors.push(`Use one client at ${task.rate} requests/s.`);
  if (snapshot.metrics.throughput.totalRequests < task.rate * 25)
    errors.push("Generate at least 25 seconds of traffic.");
  if (id === "balance") {
    const servers = nodes.filter((n) => n.type === "server");
    if (
      servers.length < 2 ||
      servers.some((n) => Number(n.config.capacity) > 200) ||
      nodes.some((n) => n.type === "autoScaler")
    )
      errors.push(
        "Use at least two servers, each at most 200 requests/s, without autoscaling.",
      );
    if (
      !nodes.some(
        (n) =>
          n.type === "loadBalancer" &&
          Object.keys(
            resources.find((r) => r.componentId === n.id)?.metrics
              .distribution ?? {},
          ).length >= 2,
      )
    )
      errors.push("Route traffic through a load balancer to two backends.");
  }
  if (id === "cache") {
    const cache = nodes.find((n) => n.type === "cache"),
      counts = resources.find((r) => r.componentId === cache?.id)?.metrics
        .distribution;
    if (
      !cache ||
      !nodes.some(
        (n) =>
          n.type === "database" &&
          (resources.find((r) => r.componentId === n.id)?.metrics
            .receivedRequests ?? 0) > 0,
      ) ||
      !counts ||
      !((counts.hits ?? 0) + (counts.misses ?? 0) > 0) ||
      (counts.hits ?? 0) / ((counts.hits ?? 0) + (counts.misses ?? 0)) < 0.6
    )
      errors.push(
        "Achieve a cache hit rate of at least 60%, with a database present.",
      );
  }
  if (id === "limit") {
    if (
      !nodes.some(
        (n) =>
          n.type === "apiGateway" &&
          n.config.algorithm === "slidingWindow" &&
          Number(n.config.rateLimit) === 100 &&
          (resources.find((r) => r.componentId === n.id)?.metrics
            .receivedRequests ?? 0) >=
            task.rate * 25,
      )
    )
      errors.push("Use a sliding-window gateway limited to 100 requests/s.");
    if (
      (snapshot.metrics.errors.errorsByCode[429] ?? 0) /
        snapshot.metrics.throughput.totalRequests <
      0.4
    )
      errors.push("Reject at least 40% of requests with HTTP 429.");
  } else if (snapshot.metrics.availability.availability < 99)
    errors.push("Reach at least 99% availability.");
  return errors;
}
