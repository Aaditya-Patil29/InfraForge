import { SimulationEngine } from "./SimulationEngine";
import { NetworkTopology } from "../networking/NetworkTopology";
import { TrafficGenerator } from "../networking/TrafficGenerator";
import { Request } from "../networking/Request";
import { Response } from "../networking/Response";
import { Client } from "../infrastructure/Client";
import { Server } from "../infrastructure/Server";
import { MetricsCollector } from "../metrics/MetricsCollector";

import type {
    SimulationConfig,
} from "../types/simulation.types";

import type {
    ControllerListener,
    ControllerSnapshot,
    SimulationLog,
    SimulationLogLevel,
} from "../types/controller.types";

import type {
    SimulationResponse,
} from "../types/network.types";

export class SimulationController {
    private readonly engine: SimulationEngine;

    private readonly topology: NetworkTopology;

    private readonly metrics = new MetricsCollector();

    private readonly traffic: TrafficGenerator;

    private readonly duration: number;

    private readonly listeners =
        new Set<ControllerListener>();

    private readonly logs: SimulationLog[] = [];

    private readonly activeRequests =
        new Map<string, Request>();

    private logCounter = 0;

    private disposed = false;

    private readonly maxLogs = 200;

    constructor(
        topology: NetworkTopology,
        config: Partial<SimulationConfig> = {}
    ) {
        this.topology = topology;

        this.duration = config.duration ?? 60_000;

        this.engine = new SimulationEngine({
            ...config,
            duration: this.duration,
        });

        this.traffic = new TrafficGenerator(
            this.engine
        );

        for (
            const component of
            this.topology.getComponents()
        ) {
            this.metrics.registerComponent(component);
        }

        this.registerEventHandlers();

        this.engine.subscribe((state) => {
            if (state.status === "completed") {
                this.writeLog(
                    "info",
                    "Simulation completed"
                );

                this.stopComponents();
            }

            if (state.status === "error") {
                this.writeLog(
                    "error",
                    state.error ?? "Simulation failed"
                );

                this.stopComponents();
            }

            this.notify();
        });
    }

    private writeLog(
        level: SimulationLogLevel,
        message: string
    ): void {
        this.logs.push({
            id: ++this.logCounter,
            timestamp: this.engine.clock.now(),
            level,
            message,
        });

        if (this.logs.length > this.maxLogs) {
            this.logs.shift();
        }
    }

    private finishRequest(
        request: Request,
        response: SimulationResponse
    ): void {
        if (!this.activeRequests.delete(request.id)) {
            return;
        }

        this.metrics.recordResponse(response);

        if (response.success) {
            this.writeLog(
                "success",
                `[200 OK] ${request.id} completed in ` +
                `${response.latency.toFixed(2)} ms`
            );
        } else {
            this.writeLog(
                "error",
                `[${response.statusCode}] ${request.id}: ` +
                `${response.error ?? "Request failed"}`
            );
        }
    }

    private failRequest(
        request: Request,
        statusCode: number,
        message: string
    ): void {
        request.fail();

        this.finishRequest(
            request,
            Response.failure(
                request,
                this.engine.clock.now(),
                statusCode,
                message
            )
        );
    }

    private registerEventHandlers(): void {
        this.engine.on(
            "REQUEST_CREATED",
            (event) => {
                const client =
                    this.topology.getComponent(
                        event.sourceId ?? ""
                    );

                if (!(client instanceof Client)) {
                    return;
                }

                const request = client.generateRequest(
                    event.targetId ?? "",
                    event.timestamp
                );

                this.activeRequests.set(
                    request.id,
                    request
                );

                this.metrics.recordRequest();

                const link = this.topology
                    .getOutgoingLinks(client.id)
                    .find(
                        (item) =>
                            item.targetId ===
                            request.targetId
                    );

                if (!link) {
                    this.failRequest(
                        request,
                        503,
                        "No available network connection"
                    );

                    return;
                }

                this.engine.scheduler.scheduleAfter(
                    link.latency,
                    {
                        type: "REQUEST_RECEIVED",
                        sourceId: client.id,
                        targetId: request.targetId,
                        payload: request,
                    }
                );
            }
        );

        this.engine.on(
            "REQUEST_RECEIVED",
            (event) => {
                if (!(event.payload instanceof Request)) {
                    return;
                }

                const request = event.payload;

                const server =
                    this.topology.getComponent(
                        request.targetId
                    );

                if (!(server instanceof Server)) {
                    this.failRequest(
                        request,
                        503,
                        "Target server unavailable"
                    );

                    return;
                }

                const accepted = server.acceptRequest(
                    request,
                    this.engine.clock.now()
                );

                if (!accepted) {
                    this.failRequest(
                        request,
                        503,
                        "Server unavailable or overloaded"
                    );

                    return;
                }

                this.engine.scheduler.scheduleAfter(
                    server.getLatency(),
                    {
                        type: "REQUEST_PROCESSING",
                        targetId: server.id,
                        payload: request,
                    }
                );
            }
        );

        this.engine.on(
            "REQUEST_PROCESSING",
            (event) => {
                if (!(event.payload instanceof Request)) {
                    return;
                }

                const request = event.payload;

                const server =
                    this.topology.getComponent(
                        request.targetId
                    );

                if (!(server instanceof Server)) {
                    this.failRequest(
                        request,
                        503,
                        "Target server unavailable"
                    );

                    return;
                }

                server.completeRequest(
                    request,
                    this.engine.clock.now()
                );

                const link = this.topology
                    .getOutgoingLinks(request.sourceId)
                    .find(
                        (item) =>
                            item.targetId ===
                            request.targetId
                    );

                if (!link) {
                    this.failRequest(
                        request,
                        503,
                        "Return connection unavailable"
                    );

                    return;
                }

                this.engine.scheduler.scheduleAfter(
                    link.latency,
                    {
                        type: "REQUEST_COMPLETED",
                        targetId: request.sourceId,
                        payload: request,
                    }
                );
            }
        );

        this.engine.on(
            "REQUEST_COMPLETED",
            (event) => {
                if (!(event.payload instanceof Request)) {
                    return;
                }

                const request = event.payload;

                if (request.status !== "completed") {
                    this.failRequest(
                        request,
                        503,
                        "Server processing failed"
                    );

                    return;
                }

                this.finishRequest(
                    request,
                    Response.success(
                        request,
                        this.engine.clock.now()
                    )
                );
            }
        );
    }

    public getSnapshot(): ControllerSnapshot {
        const state = this.engine.getState();

        const componentStatuses = Object.fromEntries(
            this.topology.getComponents().map(
                (component) => [
                    component.id,
                    component.getStatus(),
                ]
            )
        );

        return {
            state,

            metrics: this.metrics.getSnapshot(
                state.currentTime
            ),

            logs: [...this.logs],

            componentStatuses,
        };
    }

    public subscribe(
        listener: ControllerListener
    ): () => void {
        this.listeners.add(listener);

        listener(this.getSnapshot());

        return () => {
            this.listeners.delete(listener);
        };
    }

    private notify(): void {
        if (this.disposed) {
            return;
        }

        const snapshot = this.getSnapshot();

        for (const listener of this.listeners) {
            listener(snapshot);
        }
    }

    private stopComponents(): void {
        for (
            const component of
            this.topology.getComponents()
        ) {
            component.stop();
        }
    }

    public start(): void {
        if (
            this.disposed ||
            this.engine.getState().status !== "idle"
        ) {
            return;
        }

        const clients = this.topology
            .getComponents()
            .filter(
                (component): component is Client =>
                    component instanceof Client
            );

        if (clients.length === 0) {
            throw new Error(
                "Add at least one Client component"
            );
        }

        const plans = clients.map((client) => {
            const links =
                this.topology.getOutgoingLinks(
                    client.id
                );

            const link = links[0];

            if (links.length !== 1 || !link) {
                throw new Error(
                    `${client.name} must connect to exactly one Server`
                );
            }

            const server =
                this.topology.getComponent(
                    link.targetId
                );

            if (!(server instanceof Server)) {
                throw new Error(
                    `${client.name} must connect directly to a Server`
                );
            }

            // Reserve time for in-flight requests.
            const trafficDuration =
                this.duration -
                link.latency * 2 -
                server.getLatency();

            if (trafficDuration <= 0) {
                throw new Error(
                    "Simulation duration is too short"
                );
            }

            const requestCount = Math.floor(
                client.getRequestsPerSecond() *
                trafficDuration / 1000
            );

            if (requestCount === 0) {
                throw new Error(
                    "Simulation duration is too short for the request rate"
                );
            }

            return {
                client,
                server,
                trafficDuration,
                requestCount,
            };
        });

        const totalRequests = plans.reduce(
            (sum, plan) =>
                sum + plan.requestCount,
            0
        );

        if (totalRequests > 100_000) {
            throw new Error(
                "Simulation exceeds the 100,000 request limit"
            );
        }

        for (
            const component of
            this.topology.getComponents()
        ) {
            component.start();
        }

        this.writeLog(
            "info",
            "Simulation initialized"
        );

        this.writeLog(
            "info",
            `Loaded ${this.topology.getComponents().length} components`
        );

        for (const plan of plans) {
            const generated = this.traffic.generate(
                plan.client,
                plan.server.id,
                plan.trafficDuration
            );

            this.writeLog(
                "info",
                `${plan.client.name} scheduled ${generated} requests`
            );
        }

        this.engine.start();
    }

    public pause(): void {
        if (
            this.engine.getState().status !== "running"
        ) {
            return;
        }

        this.writeLog(
            "warning",
            "Simulation paused"
        );

        this.engine.pause();
    }

    public resume(): void {
        if (
            this.engine.getState().status !== "paused"
        ) {
            return;
        }

        this.writeLog(
            "info",
            "Simulation resumed"
        );

        this.engine.resume();
    }

    public stop(): void {
        const status = this.engine.getState().status;

        if (
            status !== "running" &&
            status !== "paused"
        ) {
            return;
        }

        this.stopComponents();

        this.writeLog(
            "warning",
            "Simulation stopped by user"
        );

        this.engine.stop();
    }

    public reset(): void {
        this.stopComponents();

        this.metrics.reset();

        this.activeRequests.clear();

        this.logs.length = 0;

        this.logCounter = 0;

        this.engine.reset();
    }

    public setSpeed(speed: number): void {
        this.engine.setSpeed(speed);
    }

    public dispose(): void {
        if (this.disposed) {
            return;
        }

        this.disposed = true;

        this.stopComponents();

        this.engine.dispose();

        this.metrics.dispose();

        this.activeRequests.clear();

        this.listeners.clear();

        this.logs.length = 0;
    }
}