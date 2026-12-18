import { SimulationEngine } from "./SimulationEngine";
import { RandomGenerator } from "./RandomGenerator";
import { NetworkTopology } from "../networking/NetworkTopology";
import { NetworkLink } from "../networking/NetworkLink";
import { BaseComponent } from "../infrastructure/BaseComponent";
import { Service } from "../infrastructure/Service";
import { Client } from "../infrastructure/Client";
import { Server } from "../infrastructure/Server";
import { MetricsCollector } from "../metrics/MetricsCollector";
import { CacheStore } from "../algorithms/caching/CacheStore";
import { TokenBucket } from "../algorithms/rate-limiting/tokenBucket";
import { SlidingWindow } from "../algorithms/rate-limiting/slidingWindow";
import { roundRobin } from "../algorithms/load-balancing/roundRobin";
import { leastConnections } from "../algorithms/load-balancing/leastConnections";
import { weightedRoundRobin } from "../algorithms/load-balancing/weightedRoundRobin";
import { random } from "../algorithms/load-balancing/random";
import { defaults } from "../types/topology.types";
import { validateTopology } from "../utils/validateTopology";
import type { TopologyNode, TopologyModel } from "../types/topology.types";
import type { SimulationConfig } from "../types/simulation.types";
import type {
  ControllerListener,
  ControllerSnapshot,
  SimulationLog,
  SimulationLogLevel,
} from "../types/controller.types";

class Runtime extends BaseComponent {
  readonly definition: TopologyNode;
  readonly cache: CacheStore;
  readonly limiter: TokenBucket | SlidingWindow;
  instances = 1;
  cursor = 0;
  scores = new Map<string, number>();
  reserved = 0;
  nextAvailable = 0;
  dnsExpiry = 0;
  accepted: number[] = [];
  first = 0;
  demand = 0;
  counts: Record<string, number> = Object.create(null) as Record<
    string,
    number
  >;
  stats = this.metrics;
  constructor(node: TopologyNode) {
    super(node);
    this.definition = {
      ...node,
      config: { ...defaults[node.type], ...node.config },
    };
    this.cache = new CacheStore(
      Math.min(100000, Math.round(this.number("memory") * 100)),
      this.number("ttl") * 1000,
      String(this.definition.config.evictionPolicy),
    );
    this.limiter =
      this.definition.config.algorithm === "slidingWindow"
        ? new SlidingWindow(this.number("rateLimit"))
        : new TokenBucket(this.number("rateLimit"));
  }
  number(key: string): number {
    return Number(this.definition.config[key] ?? 0);
  }
  admit(now: number): boolean {
    this.demand++;
    while (
      this.first < this.accepted.length &&
      this.accepted[this.first] <= now - 1000
    )
      this.first++;
    if (this.first > 2048) {
      this.accepted = this.accepted.slice(this.first);
      this.first = 0;
    }
    const limit = this.number("capacity") * this.instances;
    const count = this.accepted.length - this.first;
    this.stats.utilization = Math.min(100, (count / limit) * 100);
    if (count >= limit) {
      this.status = "warning";
      return false;
    }
    this.status = "running";
    this.accepted.push(now);
    this.stats.utilization = Math.min(100, ((count + 1) / limit) * 100);
    return true;
  }
  refresh(now: number) {
    const type = this.type;
    if (type === "server" || type === "loadBalancer") {
      while (
        this.first < this.accepted.length &&
        this.accepted[this.first] <= now - 1000
      )
        this.first++;
      this.stats.utilization = Math.min(
        100,
        ((this.accepted.length - this.first) /
          (this.number("capacity") * this.instances)) *
          100,
      );
      if (this.status === "warning" && this.stats.utilization < 100)
        this.status = "running";
    } else if (
      type === "database" ||
      type === "messageQueue" ||
      type === "client"
    ) {
      const limit = this.number(
        type === "database"
          ? "maxConnections"
          : type === "messageQueue"
            ? "queueSize"
            : "concurrentUsers",
      );
      this.stats.utilization = Math.min(
        100,
        (this.stats.activeRequests / limit) * 100,
      );
    }
  }
  override getMetrics() {
    return {
      ...this.stats,
      instances: this.instances,
      distribution: { ...this.counts },
    };
  }
}
interface Job {
  id: string;
  key: string;
  start: number;
  done: boolean;
  visits: Runtime[];
  active: Set<Runtime>;
  reservations: Set<Runtime>;
  client: Runtime;
}
type Reply = (code: number) => void;

export class SimulationController {
  private readonly engine: SimulationEngine;
  private readonly metrics = new MetricsCollector();
  private readonly nodes = new Map<string, Runtime>();
  private readonly links: NetworkLink[];
  private readonly outgoing = new Map<string, NetworkLink[]>();
  private readonly duration: number;
  private rng: RandomGenerator;
  private readonly seed: number;
  private readonly initialLinkStates: boolean[];
  private readonly listeners = new Set<ControllerListener>();
  private readonly jobs = new Set<Job>();
  private readonly budgets = new Map<string, number>();
  private logs: SimulationLog[] = [];
  private counter = 0;
  private logCounter = 0;
  private disposed = false;
  private terminal = false;
  constructor(
    topology: NetworkTopology,
    config: Partial<SimulationConfig> & { seed?: number } = {},
  ) {
    this.duration = config.duration ?? 30000;
    this.engine = new SimulationEngine({ ...config, maxEventsPerTick: 5000 });
    this.seed = config.seed ?? 42;
    this.rng = new RandomGenerator(this.seed);
    this.links = topology.getLinks();
    this.initialLinkStates = this.links.map((link) => link.enabled);
    for (const component of topology.getComponents()) {
      let definition: TopologyNode;
      if (component instanceof Service) definition = component.definition;
      else if (component instanceof Client)
        definition = {
          id: component.id,
          name: component.name,
          type: "client",
          config: {
            requestsPerSecond: component.getRequestsPerSecond(),
            concurrentUsers: component.getConcurrentUsers(),
          },
        };
      else if (component instanceof Server)
        definition = {
          id: component.id,
          name: component.name,
          type: "server",
          config: {
            capacity: component.getCapacity(),
            latency: component.getLatency(),
          },
        };
      else throw new Error("Unsupported engine component.");
      const runtime = new Runtime(definition);
      this.nodes.set(runtime.id, runtime);
      this.metrics.registerComponent(runtime);
    }
    const model: TopologyModel = {
      nodes: [...this.nodes.values()].map((node) => node.definition),
      links: this.links.map((link) => link.getConfig()),
    };
    const error = validateTopology(model);
    if (error) throw new Error(error.message);
    for (const link of this.links)
      this.outgoing.set(link.sourceId, [
        ...(this.outgoing.get(link.sourceId) ?? []),
        link,
      ]);
    this.engine.on("CUSTOM", (event) => {
      if (typeof event.payload === "function") event.payload();
    });
    this.engine.subscribe((state) => {
      if (
        ["completed", "stopped", "error"].includes(state.status) &&
        !this.terminal
      ) {
        this.terminal = true;
        for (const job of [...this.jobs])
          this.finish(job, state.status === "completed" ? 504 : 499);
        this.engine.scheduler.reset();
        this.log("info", `Simulation ${state.status}`);
        for (const node of this.nodes.values())
          if (node.getStatus() !== "failed") node.stop();
      }
      this.notify();
    });
  }
  private log(level: SimulationLogLevel, message: string) {
    this.logs.push({
      id: ++this.logCounter,
      timestamp: this.engine.clock.now(),
      level,
      message,
    });
    if (this.logs.length > 300) this.logs.shift();
  }
  private later(delay: number, action: () => void) {
    this.engine.scheduler.scheduleAfter(Math.max(0, delay), {
      type: "CUSTOM",
      payload: action,
    });
  }
  private neighbors(node: Runtime) {
    return (this.outgoing.get(node.id) ?? []).filter((link) => link.enabled);
  }
  private finish(job: Job, code: number) {
    if (job.done) return;
    job.done = true;
    this.jobs.delete(job);
    for (const node of job.active) {
      node.stats.activeRequests = Math.max(0, node.stats.activeRequests - 1);
      node.stats.failedRequests++;
    }
    job.active.clear();
    for (const node of job.reservations)
      node.reserved = Math.max(0, node.reserved - 1);
    job.reservations.clear();
    this.metrics.recordResponse({
      requestId: job.id,
      success: code === 200,
      statusCode: code,
      completedAt: this.engine.clock.now(),
      latency: this.engine.clock.now() - job.start,
    });
    this.log(
      code === 200 ? "success" : "error",
      `[${code}] ${job.id} · ${job.visits.map((node) => node.name).join(" → ")} · ${(this.engine.clock.now() - job.start).toFixed(1)} ms`,
    );
  }
  private travel(job: Job, link: NetworkLink | undefined, reply: Reply) {
    if (!link) {
      reply(503);
      return;
    }
    this.later(link.latency, () => {
      if (job.done) return;
      if (!link.enabled) {
        reply(503);
        return;
      }
      this.visit(job, this.nodes.get(link.targetId)!, (code) => {
        this.later(link.latency, () => {
          if (!job.done) reply(link.enabled ? code : 503);
        });
      });
    });
  }
  private visit(job: Job, node: Runtime, reply: Reply) {
    if (job.done) return;
    job.visits.push(node);
    node.stats.receivedRequests++;
    node.stats.activeRequests++;
    job.active.add(node);
    let finished = false;
    const done: Reply = (code) => {
      if (finished || job.done) return;
      finished = true;
      job.active.delete(node);
      node.stats.activeRequests--;
      if (!node.isAvailable()) code = 503;
      if (code === 200) node.stats.successfulRequests++;
      else node.stats.failedRequests++;
      reply(code);
    };
    if (!node.isAvailable()) {
      done(503);
      return;
    }
    const now = this.engine.clock.now();
    const type = node.type;
    if ((type === "server" || type === "loadBalancer") && !node.admit(now)) {
      done(503);
      return;
    }
    if (
      type === "database" &&
      node.stats.activeRequests > node.number("maxConnections")
    ) {
      done(503);
      return;
    }
    if (type === "apiGateway") {
      if (!node.limiter.take(now)) {
        done(429);
        return;
      }
      this.later(node.number("timeout"), () => {
        if (!finished && !job.done) this.finish(job, 504);
      });
    }
    let latency = node.number("latency");
    if (type === "dns") {
      if (now < node.dnsExpiry) latency = 0;
      else node.dnsExpiry = now + node.number("ttl") * 1000;
    }
    if (type === "messageQueue") {
      if (node.stats.activeRequests > node.number("queueSize")) {
        done(503);
        return;
      }
      latency =
        Math.max(now, node.nextAvailable) +
        1000 / node.number("processingRate") -
        now;
      node.nextAvailable = now + latency;
      node.stats.utilization =
        (node.stats.activeRequests / node.number("queueSize")) * 100;
    }
    if (type === "database")
      node.stats.utilization =
        (node.stats.activeRequests / node.number("maxConnections")) * 100;
    if (type === "cache" || type === "cdn") {
      const hit =
        type === "cache"
          ? node.cache.get(job.key, now)
          : this.rng.next() * 100 < node.number("cacheHitRate");
      const key = hit ? "hits" : "misses";
      node.counts[key] = (node.counts[key] ?? 0) + 1;
      if (hit) {
        this.later(latency, () => done(200));
        return;
      }
    }
    this.later(latency, () => {
      if (job.done || finished) return;
      if (!node.isAvailable()) {
        done(503);
        return;
      }
      let links = this.neighbors(node);
      if (type === "loadBalancer") {
        const pool = links
          .map((link) => {
            const server = this.nodes.get(link.targetId)!;
            return {
              id: server.id,
              link,
              server,
              active: server.reserved,
              weight: server.number("capacity") * server.instances,
            };
          })
          .filter((item) => item.server.isAvailable());
        if (!pool.length) {
          done(503);
          return;
        }
        const algorithm = node.definition.config.algorithm;
        const selected =
          algorithm === "leastConnections"
            ? leastConnections(pool, node.cursor)
            : algorithm === "weightedRoundRobin"
              ? weightedRoundRobin(pool, node.scores)
              : algorithm === "random"
                ? random(pool, this.rng.next())
                : roundRobin(pool, node.cursor);
        node.cursor++;
        node.counts[selected.id] = (node.counts[selected.id] ?? 0) + 1;
        selected.server.reserved++;
        job.reservations.add(selected.server);
        this.travel(job, selected.link, (code) => {
          selected.server.reserved = Math.max(0, selected.server.reserved - 1);
          job.reservations.delete(selected.server);
          done(code);
        });
        return;
      }
      if (!links.length) {
        done(type === "server" || type === "database" ? 200 : 503);
        return;
      }
      // Server dependencies execute sequentially and all must succeed.
      const next = (code: number) => {
        if (code !== 200 || !links.length) {
          if (code === 200 && type === "cache")
            node.cache.put(job.key, this.engine.clock.now());
          done(code);
          return;
        }
        const link = links[0];
        links = links.slice(1);
        this.travel(job, link, next);
      };
      next(200);
    });
  }
  private budget(id: string): number {
    const cached = this.budgets.get(id);
    if (cached !== undefined) return cached;
    const node = this.nodes.get(id)!;
    const routes = this.neighbors(node).map(
      (link) => 2 * link.latency + this.budget(link.targetId),
    );
    const latency =
      node.type === "messageQueue"
        ? 1000 / node.number("processingRate")
        : node.number("latency");
    const result =
      latency +
      (node.type === "server"
        ? routes.reduce((sum, value) => sum + value, 0)
        : Math.max(0, ...routes));
    this.budgets.set(id, result);
    return result;
  }
  private scale() {
    for (const scaler of this.nodes.values()) {
      if (scaler.type !== "autoScaler" || !scaler.isAvailable()) continue;
      for (const link of this.neighbors(scaler)) {
        const server = this.nodes.get(link.targetId)!;
        if (!server.isAvailable()) continue;
        const demand =
          (server.demand / (server.number("capacity") * server.instances)) *
          100;
        const previous = server.instances;
        if (demand > scaler.number("targetCPU"))
          server.instances = Math.min(
            scaler.number("maxInstances"),
            previous + 1,
          );
        else if (demand < scaler.number("targetCPU") * 0.4)
          server.instances = Math.max(
            scaler.number("minInstances"),
            previous - 1,
          );
        if (server.instances !== previous)
          this.log(
            "warning",
            `${scaler.name}: ${server.name} scaled to ${server.instances} instances`,
          );
      }
    }
    for (const node of this.nodes.values()) node.demand = 0;
    if (this.engine.clock.now() + 1000 < this.duration)
      this.later(1000, () => this.scale());
  }
  start(): void {
    if (this.disposed || this.engine.getState().status !== "idle") return;
    const plans = [...this.nodes.values()]
      .filter((node) => node.type === "client")
      .map((client) => {
        const length = this.duration - this.budget(client.id);
        const count = Math.floor(
          (client.number("requestsPerSecond") * length) / 1000,
        );
        if (count <= 0)
          throw new Error(
            "Increase duration or request rate to generate at least one request.",
          );
        return { client, count };
      });
    if (plans.reduce((sum, plan) => sum + plan.count, 0) > 100000)
      throw new Error(
        "Reduce duration or traffic to at most 100,000 requests per run.",
      );
    for (const node of this.nodes.values()) node.start();
    for (const scaler of this.nodes.values())
      if (scaler.type === "autoScaler")
        for (const link of this.neighbors(scaler))
          this.nodes.get(link.targetId)!.instances =
            scaler.number("minInstances");
    for (const { client, count } of plans)
      for (let i = 0; i < count; i++)
        this.later((i * 1000) / client.number("requestsPerSecond"), () => {
          const job: Job = {
            id: `${client.id}-${++this.counter}`,
            key: String(Math.floor(this.rng.next() * 100)),
            start: this.engine.clock.now(),
            done: false,
            visits: [client],
            active: new Set(),
            reservations: new Set(),
            client,
          };
          this.jobs.add(job);
          this.metrics.recordRequest();
          client.stats.receivedRequests++;
          if (
            !client.isAvailable() ||
            client.stats.activeRequests >= client.number("concurrentUsers")
          ) {
            client.stats.failedRequests++;
            this.finish(job, client.isAvailable() ? 429 : 503);
            return;
          }
          client.stats.activeRequests++;
          job.active.add(client);
          this.travel(job, this.neighbors(client)[0], (code) => {
            if (job.done) return;
            client.stats.activeRequests--;
            job.active.delete(client);
            if (code === 200) client.stats.successfulRequests++;
            else client.stats.failedRequests++;
            this.finish(job, code);
          });
        });
    if ([...this.nodes.values()].some((node) => node.type === "autoScaler"))
      this.later(1000, () => this.scale());
    this.log("info", "Simulation started");
    this.engine.start();
  }
  injectFailure(id: string, failed: boolean): void {
    if (!["running", "paused"].includes(this.engine.getState().status)) return;
    const node = this.nodes.get(id);
    if (node) {
      if (failed) {
        node.fail();
        for (const job of [...this.jobs])
          if (job.active.has(node)) this.finish(job, 503);
      } else node.recover();
    } else {
      const link = this.links.find((link) => link.id === id);
      if (!link) return;
      if (failed) link.disable();
      else link.enable();
    }
    this.log("warning", `${id} ${failed ? "failed" : "recovered"}`);
    this.notify();
  }
  getSnapshot(): ControllerSnapshot {
    for (const node of this.nodes.values())
      node.refresh(this.engine.clock.now());
    return {
      state: this.engine.getState(),
      metrics: this.metrics.getSnapshot(this.engine.clock.now()),
      logs: [...this.logs],
      linkStatuses: Object.fromEntries(
        this.links.map((link) => [link.id, link.enabled]),
      ),
      componentStatuses: Object.fromEntries(
        [...this.nodes.values()].map((node) => [node.id, node.getStatus()]),
      ),
    };
  }
  subscribe(listener: ControllerListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }
  private notify() {
    if (!this.disposed)
      for (const listener of this.listeners) listener(this.getSnapshot());
  }
  pause() {
    this.engine.pause();
  }
  resume() {
    this.engine.resume();
  }
  stop() {
    this.engine.stop();
  }
  setSpeed(speed: number) {
    this.engine.setSpeed(speed);
  }
  reset() {
    if (this.disposed) return;
    this.jobs.clear();
    this.budgets.clear();
    this.logs = [];
    this.counter = 0;
    this.logCounter = 0;
    this.terminal = false;
    this.metrics.dispose();
    for (const [id, old] of this.nodes) {
      const node = new Runtime(old.definition);
      this.nodes.set(id, node);
      this.metrics.registerComponent(node);
    }
    this.links.forEach((link, index) => {
      if (this.initialLinkStates[index]) link.enable();
      else link.disable();
    });
    this.rng = new RandomGenerator(this.seed);
    this.engine.reset();
  }
  dispose() {
    this.disposed = true;
    this.engine.dispose();
    this.listeners.clear();
    this.jobs.clear();
    this.metrics.dispose();
  }
}
