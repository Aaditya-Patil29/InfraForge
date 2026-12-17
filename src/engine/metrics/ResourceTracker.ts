import type {
    ResourceMetrics,
} from "../types/metrics.types";

import type {
    BaseComponent,
} from "../infrastructure/BaseComponent";

export class ResourceTracker {
    private components = new Map<
        string,
        BaseComponent
    >();

    public register(
        component: BaseComponent
    ): void {
        this.components.set(
            component.id,
            component
        );
    }

    public unregister(
        componentId: string
    ): void {
        this.components.delete(componentId);
    }

    public getMetrics(): ResourceMetrics[] {
        return [...this.components.values()].map(
            (component) => ({
                componentId: component.id,

                componentName: component.name,

                metrics: component.getMetrics(),
            })
        );
    }

    public reset(): void {
        for (
            const component of
            this.components.values()
        ) {
            component.resetMetrics();
        }
    }

    public clear(): void {
        this.components.clear();
    }
}