import { Service } from "./Service";
import type { TopologyNode } from "../types/topology.types";
export class Cache extends Service {
  constructor(node: Omit<TopologyNode, "type">) {
    super({ ...node, type: "cache" });
  }
}
