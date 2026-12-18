import { useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  Position,
} from "@xyflow/react";
import type { Node, Edge, OnNodesChange, Connection } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { toast } from "sonner";
import ProjectControls from "../components/common/ProjectControls";
import { loadDraft, download } from "../storage/project.repository";
import type {
  PipelineDocument,
  ProjectDocument,
} from "../storage/storage.types";
import { initialPipeline } from "../features/deploy-flow/constants/presets";
import { exportWorkflow } from "../features/deploy-flow/utils/exportWorkflow";
import { validatePipeline } from "../engine/pipeline/DependencyResolver";
import type {
  PipelineSnapshot,
  StageKind,
} from "../engine/types/pipeline.types";
const colors = {
  pending: "var(--border)",
  running: "#3b82f6",
  waiting: "#eab308",
  succeeded: "#22c55e",
  failed: "#ef4444",
  skipped: "#777",
};
export default function DeployFlowPage() {
  const [dimensions, setDimensions] = useState<
    Record<string, { width: number; height: number }>
  >({});
  const [definition, setDefinition] = useState<PipelineDocument>(() => {
    const draft = loadDraft("pipeline");
    return draft?.kind === "pipeline"
      ? draft.data
      : structuredClone(initialPipeline);
  });
  const [snapshot, setSnapshot] = useState<PipelineSnapshot | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [kind, setKind] = useState<StageKind>("build");
  const [starting, setStarting] = useState(false);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const active =
    starting || snapshot?.status === "running" || snapshot?.status === "paused";
  const document = useMemo<ProjectDocument>(
    () => ({
      version: 1,
      kind: "pipeline",
      name: "Delivery pipeline",
      data: definition,
    }),
    [definition],
  );
  const nodes: Node[] = definition.stages.map((stage) => ({
    id: stage.id,
    position: stage.position,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    measured: dimensions[stage.id],
    data: {
      label: `${stage.name} · ${snapshot?.stages[stage.id] ?? stage.kind}`,
    },
    style: {
      background: "var(--card)",
      color: "var(--foreground)",
      border: `2px solid ${colors[snapshot?.stages[stage.id] ?? "pending"]}`,
      borderRadius: 10,
      width: 190,
    },
    selected: stage.id === selected,
  }));
  const edges: Edge[] = definition.stages.flatMap((stage) =>
    stage.dependencies.map((dep) => ({
      id: `${dep}-${stage.id}`,
      source: dep,
      target: stage.id,
      type: "smoothstep",
      markerEnd: { type: MarkerType.ArrowClosed },
      animated: snapshot?.stages[stage.id] === "running",
    })),
  );
  const stage = definition.stages.find((s) => s.id === selected);
  const update = (patch: Partial<PipelineDocument["stages"][number]>) =>
    setDefinition((d) => ({
      ...d,
      stages: d.stages.map((s) => (s.id === selected ? { ...s, ...patch } : s)),
    }));
  const onNodesChange: OnNodesChange = (changes) => {
    const next = changes.applyTo(nodes);
    setDimensions((previous) => {
      let updated = false;
      const result = { ...previous };
      for (const node of next) {
        const size = node.measured;
        if (
          size?.width &&
          size?.height &&
          (size.width !== previous[node.id]?.width ||
            size.height !== previous[node.id]?.height)
        ) {
          result[node.id] = { width: size.width, height: size.height };
          updated = true;
        }
      }
      return updated ? result : previous;
    });
    if (active) return;
    setDefinition((d) => ({
      ...d,
      stages: d.stages.map((s) => ({
        ...s,
        position: next.find((n) => n.id === s.id)?.position ?? s.position,
      })),
    }));
  };
  function connect(connection: Connection) {
    if (active || connection.source === connection.target) return;
    setDefinition((d) => ({
      ...d,
      stages: d.stages.map((s) =>
        s.id === connection.target
          ? {
              ...s,
              dependencies: [
                ...new Set([...s.dependencies, connection.source]),
              ],
            }
          : s,
      ),
    }));
  }
  function reset() {
    worker.current?.terminate();
    worker.current = null;
    setStarting(false);
    setSnapshot(null);
  }
  function start() {
    const error = validatePipeline(definition);
    if (error) {
      toast.error(error);
      return;
    }
    reset();
    setStarting(true);
    const next = new Worker(
      new URL("../workers/pipeline.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.current = next;
    next.onmessage = (e) => {
      if (next !== worker.current) return;
      setStarting(false);
      if (e.data.error) {
        toast.error(e.data.error);
        reset();
      } else setSnapshot(e.data.snapshot);
    };
    next.onerror = () => {
      toast.error("Pipeline worker failed");
      reset();
    };
    next.postMessage({ type: "start", definition });
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border bg-card px-4 py-3">
        <h1 className="mr-auto text-xl font-semibold">DeployFlow</h1>
        <span className="text-xs text-muted-foreground">
          Simulated CI/CD · {snapshot?.status ?? "idle"}
        </span>
        <button
          className="tool"
          disabled={starting}
          onClick={() =>
            active
              ? worker.current?.postMessage({
                  type: snapshot?.status === "paused" ? "resume" : "pause",
                })
              : start()
          }
        >
          {snapshot?.status === "running"
            ? "Pause"
            : snapshot?.status === "paused"
              ? "Resume"
              : "Run pipeline"}
        </button>
        <button
          className="tool"
          disabled={!active}
          onClick={() => worker.current?.postMessage({ type: "stop" })}
        >
          Stop
        </button>
        <button className="tool" onClick={reset}>
          Reset
        </button>
      </header>
      <div className="flex shrink-0 flex-wrap gap-3 border-b border-border p-3">
        <ProjectControls
          document={document}
          disabled={active}
          onLoad={(p) => {
            if (p.kind === "pipeline") {
              reset();
              setDefinition(p.data);
              setSelected(null);
            }
          }}
        />
        <button
          className="tool"
          onClick={() => {
            const error = validatePipeline(definition);
            if (error) toast.error(error);
            else
              download(exportWorkflow(definition), "workflow.yml", "text/yaml");
          }}
        >
          Export workflow YAML
        </button>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-3 py-2 text-xs">
        <select
          className="field"
          aria-label="Deployment strategy"
          disabled={active}
          value={definition.strategy}
          onChange={(e) =>
            setDefinition((d) => ({
              ...d,
              strategy: e.target.value as PipelineDocument["strategy"],
            }))
          }
        >
          <option value="canary">Canary</option>
          <option value="blueGreen">Blue-green</option>
          <option value="rolling">Rolling</option>
        </select>
        <label>
          <input
            type="checkbox"
            checked={definition.autoRollback}
            disabled={active}
            onChange={(e) =>
              setDefinition((d) => ({ ...d, autoRollback: e.target.checked }))
            }
          />{" "}
          Automatic rollback
        </label>
        <label>
          Seed{" "}
          <input
            className="field w-20"
            type="number"
            disabled={active}
            value={definition.seed}
            onChange={(e) => {
              if (Number.isInteger(e.target.valueAsNumber))
                setDefinition((d) => ({ ...d, seed: e.target.valueAsNumber }));
            }}
          />
        </label>
        <select
          className="field"
          aria-label="New stage type"
          value={kind}
          onChange={(e) => setKind(e.target.value as StageKind)}
        >
          {["source", "build", "test", "security", "approval", "deploy"].map(
            (k) => (
              <option key={k}>{k}</option>
            ),
          )}
        </select>
        <button
          className="tool"
          disabled={active}
          onClick={() => {
            const id = crypto.randomUUID();
            setDefinition((d) => ({
              ...d,
              stages: [
                ...d.stages,
                {
                  id,
                  name: `${kind} ${d.stages.length + 1}`,
                  kind,
                  duration: 1500,
                  failureRate: 0,
                  dependencies: [],
                  position: { x: 100, y: 300 },
                },
              ],
            }));
            setSelected(id);
          }}
        >
          Add stage
        </button>
        <span>
          Candidate traffic {snapshot?.traffic ?? 0}% ·{" "}
          {((snapshot?.time ?? 0) / 1000).toFixed(1)}s
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        <section className="relative min-h-64 min-w-0 flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onConnect={connect}
            onNodeClick={(_, n) => setSelected(n.id)}
            nodesDraggable={!active}
            nodesConnectable={!active}
            deleteKeyCode={null}
            fitView
          >
            <Background />
            <Controls />
          </ReactFlow>
        </section>
        <aside className="w-full shrink-0 space-y-3 overflow-y-auto border-l border-border bg-card p-4 md:w-72">
          <h2 className="font-semibold">Stage settings</h2>
          {stage ? (
            <>
              <fieldset
                disabled={active}
                className="space-y-3 disabled:opacity-60"
              >
                <label className="block text-xs">
                  Name
                  <input
                    className="field mt-1 w-full"
                    value={stage.name}
                    maxLength={100}
                    onChange={(e) => update({ name: e.target.value })}
                  />
                </label>
                <label className="block text-xs">
                  Duration (ms)
                  <input
                    className="field mt-1 w-full"
                    type="number"
                    min={100}
                    max={120000}
                    value={stage.duration}
                    onChange={(e) =>
                      update({ duration: e.target.valueAsNumber || 100 })
                    }
                  />
                </label>
                <label className="block text-xs">
                  Failure chance (%)
                  <input
                    className="field mt-1 w-full"
                    type="number"
                    min={0}
                    max={100}
                    value={stage.failureRate}
                    onChange={(e) =>
                      update({ failureRate: e.target.valueAsNumber || 0 })
                    }
                  />
                </label>
                <p className="text-xs">Dependencies</p>
                {definition.stages
                  .filter((s) => s.id !== stage.id)
                  .map((s) => (
                    <label key={s.id} className="block text-xs">
                      <input
                        type="checkbox"
                        checked={stage.dependencies.includes(s.id)}
                        onChange={(e) =>
                          update({
                            dependencies: e.target.checked
                              ? [...stage.dependencies, s.id]
                              : stage.dependencies.filter((id) => id !== s.id),
                          })
                        }
                      />{" "}
                      {s.name}
                    </label>
                  ))}
                <button
                  className="tool text-red-500"
                  onClick={() => {
                    setDefinition((d) => ({
                      ...d,
                      stages: d.stages
                        .filter((s) => s.id !== selected)
                        .map((s) => ({
                          ...s,
                          dependencies: s.dependencies.filter(
                            (id) => id !== selected,
                          ),
                        })),
                    }));
                    setSelected(null);
                  }}
                >
                  Delete stage
                </button>
              </fieldset>
              {snapshot?.stages[stage.id] === "waiting" && (
                <button
                  className="tool"
                  onClick={() =>
                    worker.current?.postMessage({
                      type: "approve",
                      id: stage.id,
                    })
                  }
                >
                  Approve stage
                </button>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Select a stage to edit dependencies, duration and failure chance.
            </p>
          )}
          {Object.entries(snapshot?.stages ?? {})
            .filter(([, s]) => s === "waiting")
            .map(([id]) => (
              <button
                key={id}
                className="tool"
                onClick={() =>
                  worker.current?.postMessage({ type: "approve", id })
                }
              >
                Approve {definition.stages.find((s) => s.id === id)?.name}
              </button>
            ))}
        </aside>
      </div>
      <section
        className="h-36 shrink-0 overflow-auto border-t border-border bg-card px-4 py-2 font-mono text-xs"
        aria-label="Pipeline logs"
      >
        {snapshot?.logs.length ? (
          snapshot.logs.map((log, i) => (
            <p key={i}>
              {(log.time / 1000).toFixed(1)}s · {log.message}
            </p>
          ))
        ) : (
          <p className="text-muted-foreground">
            Run the pipeline to inspect dependency scheduling and deployment
            steps.
          </p>
        )}
      </section>
    </div>
  );
}
