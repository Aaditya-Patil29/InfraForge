import { SimulationController } from "../engine/core/SimulationController";
import { NetworkTopology } from "../engine/networking/NetworkTopology";
import { NetworkLink } from "../engine/networking/NetworkLink";
import { Service } from "../engine/infrastructure/Service";
import type { SimulationCommand, SimulationMessage } from "./worker.types";
let controller: SimulationController | null = null;
const send = (message: SimulationMessage) => self.postMessage(message);
self.onmessage = (event: MessageEvent<SimulationCommand>) => {
  const command = event.data;
  try {
    if (command.type === "start") {
      controller?.dispose();
      const topology = new NetworkTopology();
      for (const node of command.model.nodes)
        topology.addComponent(new Service(node));
      for (const link of command.model.links)
        topology.addLink(new NetworkLink(link));
      controller = new SimulationController(topology, {
        duration: command.duration,
        speed: command.speed,
        seed: command.seed,
      });
      controller.start();
      controller.subscribe((snapshot) => send({ type: "snapshot", snapshot }));
    } else if (command.type === "speed") controller?.setSpeed(command.speed);
    else if (command.type === "failure")
      controller?.injectFailure(command.id, command.failed);
    else controller?.[command.type]();
  } catch (error) {
    controller?.dispose();
    controller = null;
    send({
      type: "error",
      message: String(error instanceof Error ? error.message : error),
    });
  }
};
