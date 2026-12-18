import { BaseComponent } from "./BaseComponent";
import { defaults } from "../types/topology.types";
import type { TopologyNode } from "../types/topology.types";
export class Service extends BaseComponent {
  readonly definition: TopologyNode;
  constructor(node: TopologyNode) {
    super(node);
    this.definition = {
      ...node,
      config: { ...defaults[node.type], ...node.config },
    };
  }
}
