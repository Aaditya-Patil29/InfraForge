import { describe, expect, it } from "vitest";

import type { InfrastructureType } from "../types/infrastructure.types";
import { validateTopology } from "./validateTopology";

function node(id: string, componentType: InfrastructureType, label = id) {
    return { id, data: { componentType, label } };
}

function edge(source: string, target: string, id = `${source}-${target}`) {
    return { id, source, target };
}

const client = node("c1", "client", "Web");
const other = node("c2", "client", "Mobile");
const server = node("s1", "server", "API");
const spare = node("s2", "server", "API 2");
const pair = [client, server];
const link = edge("c1", "s1");

describe("validateTopology", () => {
    it("accepts the starter diagram", () => {
        expect(validateTopology(pair, [link])).toBeNull();
    });

    it("allows two clients to share a server", () => {
        const nodes = [server, other, client];
        expect(validateTopology(nodes, [link, edge("c2", "s1")])).toBeNull();
    });

    it("allows an unused server", () => {
        expect(validateTopology([...pair, spare], [link])).toBeNull();
    });

    it("accepts separate client/server pairs", () => {
        expect(validateTopology(
            [...pair, other, spare],
            [link, edge("c2", "s2")]
        )).toBeNull();
    });

    it("handles a blank canvas", () => {
        expect(validateTopology([], [])?.code).toBe("EMPTY_CANVAS");
    });

    it("checks for a traffic source", () => {
        expect(validateTopology([server], [])?.code).toBe("MISSING_CLIENT");
    });

    it("checks for a destination", () => {
        expect(validateTopology([client], [])?.code).toBe("MISSING_SERVER");
    });

    it("identifies the disconnected client when another route works", () => {
        expect(validateTopology([...pair, other], [link])).toMatchObject({
            code: "DISCONNECTED_CLIENT",
            nodeId: "c2",
            message: expect.stringContaining("Mobile"),
        });
    });

    it("rejects reversed links", () => {
        expect(validateTopology(pair, [edge("s1", "c1")])).toMatchObject({
            code: "INVALID_DIRECTION",
            nodeId: "s1",
        });
    });

    it("rejects a client-to-client route", () => {
        expect(validateTopology(
            [...pair, other], [edge("c1", "c2")]
        )?.code).toBe("INVALID_DIRECTION");
    });

    it("rejects a server-to-server route", () => {
        expect(validateTopology(
            [...pair, spare], [link, edge("s1", "s2")]
        )?.code).toBe("INVALID_DIRECTION");
    });

    it("rejects repeated endpoints with different edge IDs", () => {
        expect(validateTopology(
            pair, [link, edge("c1", "s1", "copy")]
        )?.code).toBe("DUPLICATE_CONNECTION");
    });

    it("rejects branching from one client", () => {
        expect(validateTopology(
            [...pair, spare], [link, edge("c1", "s2")]
        )?.code).toBe("MULTIPLE_TARGETS");
    });

    it("detects a missing source or target", () => {
        for (const bad of [edge("missing", "s1"), edge("c1", "missing")]) {
            expect(validateTopology(pair, [bad])).toMatchObject({
                code: "DANGLING_EDGE",
                edgeId: bad.id,
            });
        }
    });

    it("detects a self-loop", () => {
        expect(validateTopology(pair, [edge("c1", "c1")])?.code)
            .toBe("SELF_LOOP");
    });

    it("catches components the engine cannot simulate yet", () => {
        const db = node("db", "database", "Orders");

        expect(validateTopology([...pair, db], [link])).toMatchObject({
            code: "UNSUPPORTED_COMPONENT",
            nodeId: "db",
        });
    });

    it("rejects blank and duplicate node IDs", () => {
        expect(validateTopology([node("  ", "client")], [])?.code)
            .toBe("INVALID_NODE_ID");

        expect(validateTopology([...pair, client], [])?.code)
            .toBe("DUPLICATE_NODE_ID");
    });

    it("rejects blank and duplicate connection IDs", () => {
        expect(validateTopology(pair, [edge("c1", "s1", " ")])?.code)
            .toBe("INVALID_EDGE_ID");

        expect(validateTopology(pair, [link, link])?.code)
            .toBe("DUPLICATE_EDGE_ID");
    });
});