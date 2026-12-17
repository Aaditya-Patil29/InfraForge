import { create } from "zustand";

import {
    SimulationController,
} from "../../../engine";

import type {
    ControllerSnapshot,
} from "../../../engine";

import { buildTopology } from "../utils/buildTopology";

import { useSystemLabStore } from "./systemLab.store";

interface SimulationStore {
    snapshot: ControllerSnapshot | null;

    speed: number;

    duration: number;

    error: string | null;

    start: () => void;

    pause: () => void;

    resume: () => void;

    stop: () => void;

    reset: () => void;

    setSpeed: (speed: number) => void;

    setDuration: (duration: number) => void;
}

let controller: SimulationController | null = null;

let unsubscribe: (() => void) | null = null;

function disposeController(): void {
    unsubscribe?.();

    unsubscribe = null;

    controller?.dispose();

    controller = null;
}

export const useSimulationStore =
    create<SimulationStore>((set, get) => ({
        snapshot: null,

        speed: 1,

        duration: 30_000,

        error: null,

        start: () => {
            const status =
                get().snapshot?.state.status;

            if (
                status === "running" ||
                status === "paused"
            ) {
                return;
            }

            disposeController();

            set({
                snapshot: null,
                error: null,
            });

            try {
                const { nodes, edges } =
                    useSystemLabStore.getState();

                const topology = buildTopology(
                    nodes,
                    edges
                );

                controller =
                    new SimulationController(
                        topology,
                        {
                            duration: get().duration,

                            tickInterval: 100,

                            speed: get().speed,
                        }
                    );

                unsubscribe =
                    controller.subscribe(
                        (snapshot) => {
                            set({
                                snapshot,

                                error:
                                    snapshot.state.error,
                            });
                        }
                    );

                controller.start();
            } catch (error) {
                disposeController();

                set({
                    snapshot: null,

                    error:
                        error instanceof Error
                            ? error.message
                            : String(error),
                });
            }
        },

        pause: () => {
            controller?.pause();
        },

        resume: () => {
            controller?.resume();
        },

        stop: () => {
            controller?.stop();
        },

        reset: () => {
            disposeController();

            set({
                snapshot: null,

                error: null,
            });
        },

        setSpeed: (speed) => {
            if (
                !Number.isFinite(speed) ||
                speed <= 0
            ) {
                return;
            }

            controller?.setSpeed(speed);

            set({ speed });
        },

        setDuration: (duration) => {
            const status =
                get().snapshot?.state.status;

            if (
                status === "running" ||
                status === "paused"
            ) {
                return;
            }

            if (
                !Number.isFinite(duration) ||
                duration <= 0
            ) {
                return;
            }

            set({ duration });
        },
    }));