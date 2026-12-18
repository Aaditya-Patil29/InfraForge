import { Service } from "./Service";
import type { TopologyNode } from "../types/topology.types";
export class DNS extends Service {
  constructor(node: Omit<TopologyNode, "type">) {
    super({ ...node, type: "dns" });
  }
}
