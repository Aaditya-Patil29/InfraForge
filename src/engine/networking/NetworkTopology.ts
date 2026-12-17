import { BaseComponent } from "../infrastructure/BaseComponent";
import { NetworkLink } from "./NetworkLink";

export class NetworkTopology {
    private components = new Map<
        string,
        BaseComponent
    >();

    private links = new Map<
        string,
        NetworkLink
    >();

    public addComponent(
        component: BaseComponent
    ): void {
        if (this.components.has(component.id)) {
            throw new Error(
                `Duplicate component: ${component.id}`
            );
        }

        this.components.set(
            component.id,
            component
        );
    }

    public getComponent(
        id: string
    ): BaseComponent | undefined {
        return this.components.get(id);
    }

    public getComponents(): BaseComponent[] {
        return [...this.components.values()];
    }

    public addLink(link: NetworkLink): void {
        if (
            !this.components.has(link.sourceId) ||
            !this.components.has(link.targetId)
        ) {
            throw new Error(
                "Network link references an unknown component"
            );
        }

        if (this.links.has(link.id)) {
            throw new Error(
                `Duplicate network link: ${link.id}`
            );
        }

        this.links.set(link.id, link);
    }

    public getLinks(): NetworkLink[] {
        return [...this.links.values()];
    }

    public getOutgoingLinks(
        componentId: string
    ): NetworkLink[] {
        return this.getLinks().filter(
            (link) =>
                link.sourceId === componentId &&
                link.enabled
        );
    }

    public getIncomingLinks(
        componentId: string
    ): NetworkLink[] {
        return this.getLinks().filter(
            (link) =>
                link.targetId === componentId &&
                link.enabled
        );
    }

    public getNeighbors(
        componentId: string
    ): BaseComponent[] {
        const neighbors: BaseComponent[] = [];

        for (
            const link of
            this.getOutgoingLinks(componentId)
        ) {
            const component = this.getComponent(
                link.targetId
            );

            if (component) {
                neighbors.push(component);
            }
        }

        return neighbors;
    }

    public removeComponent(id: string): void {
        this.components.delete(id);

        for (const [linkId, link] of this.links) {
            if (
                link.sourceId === id ||
                link.targetId === id
            ) {
                this.links.delete(linkId);
            }
        }
    }

    public removeLink(id: string): void {
        this.links.delete(id);
    }

    public clear(): void {
        this.components.clear();
        this.links.clear();
    }
}