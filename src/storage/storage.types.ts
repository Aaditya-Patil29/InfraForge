import { z } from "zod";
const id = z.string().min(1).max(200);
const position = z.object({
  x: z.number().finite().min(-100000).max(100000),
  y: z.number().finite().min(-100000).max(100000),
});
export const nodeSchema = z.object({
  id,
  type: z.literal("infrastructure").default("infrastructure"),
  position,
  data: z.object({
    label: z.string().min(1).max(100),
    componentType: z.enum([
      "client",
      "server",
      "database",
      "loadBalancer",
      "cache",
      "apiGateway",
      "messageQueue",
      "cdn",
      "dns",
      "autoScaler",
    ]),
    status: z.literal("idle").default("idle"),
    config: z.record(
      z.string().max(60),
      z.union([z.number().finite().min(0).max(10000000), z.string().max(100)]),
    ),
  }),
});
const edgeSchema = z.object({
  id,
  source: id,
  target: id,
  type: z.string().optional(),
  data: z
    .object({
      latency: z.number().min(0).max(60000).optional(),
      enabled: z.boolean().optional(),
    })
    .optional(),
});
export const systemSchema = z.object({
  nodes: z.array(nodeSchema).max(150),
  edges: z.array(edgeSchema).max(300),
});
export type SystemDocument = z.infer<typeof systemSchema>;
export const pipelineSchema = z.object({
  stages: z
    .array(
      z.object({
        id,
        name: z.string().min(1).max(100),
        kind: z.enum([
          "source",
          "build",
          "test",
          "security",
          "approval",
          "deploy",
        ]),
        duration: z.number().min(100).max(120000),
        failureRate: z.number().min(0).max(100),
        dependencies: z.array(id).max(100),
        position,
      }),
    )
    .max(50),
  strategy: z.enum(["rolling", "blueGreen", "canary"]),
  seed: z.number().int(),
  autoRollback: z.boolean(),
});
export type PipelineDocument = z.infer<typeof pipelineSchema>;
export const documentSchema = z.discriminatedUnion("kind", [
  z.object({
    version: z.literal(1),
    kind: z.literal("system"),
    name: z.string().min(1).max(80),
    data: systemSchema,
  }),
  z.object({
    version: z.literal(1),
    kind: z.literal("pipeline"),
    name: z.string().min(1).max(80),
    data: pipelineSchema,
  }),
]);
export type ProjectDocument = z.infer<typeof documentSchema>;
export function parseProject(
  text: string,
  kind: ProjectDocument["kind"],
): ProjectDocument {
  if (text.length > 2000000) throw new Error("File exceeds 2 MB.");
  let input: unknown = JSON.parse(text);
  if (
    kind === "system" &&
    input &&
    typeof input === "object" &&
    "nodes" in input
  )
    input = { version: 1, kind, name: "Imported architecture", data: input };
  const value = documentSchema.parse(input);
  if (value.kind !== kind) throw new Error(`Choose a ${kind} project file.`);
  const ids =
    value.kind === "system"
      ? value.data.nodes.map((n) => n.id)
      : value.data.stages.map((s) => s.id);
  if (new Set(ids).size !== ids.length)
    throw new Error("Component IDs must be unique.");
  if (value.kind === "system") {
    const edgeIds = value.data.edges.map((e) => e.id);
    if (new Set(edgeIds).size !== edgeIds.length)
      throw new Error("Connection IDs must be unique.");
    for (const edge of value.data.edges)
      if (!ids.includes(edge.source) || !ids.includes(edge.target))
        throw new Error("Connection references a missing component.");
  }
  return value;
}
