import { useMemo, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import ProjectControls from "../../../components/common/ProjectControls";
import { useSystemLabStore } from "../stores/systemLab.store";
import { useSimulationStore } from "../stores/simulation.store";
import { templates } from "../constants/templates";
import type { ProjectDocument } from "../../../storage/storage.types";
export default function ProjectBar() {
  const [expanded, setExpanded] = useState(() => window.innerWidth >= 900);
  const nodes = useSystemLabStore((s) => s.nodes),
    edges = useSystemLabStore((s) => s.edges);
  const status = useSimulationStore((s) => s.snapshot?.state.status),
    starting = useSimulationStore((s) => s.starting);
  const seed = useSimulationStore((s) => s.seed);
  const [template, setTemplate] = useState("");
  const document = useMemo<ProjectDocument>(
    () => ({
      version: 1,
      kind: "system",
      name: "Architecture",
      data: {
        nodes: nodes.map((n) => ({
          ...n,
          data: { ...n.data, status: "idle" },
        })),
        edges,
      },
    }),
    [nodes, edges],
  );
  const active = starting || status === "running" || status === "paused";
  const flow = useReactFlow();
  function load(data: { nodes: typeof nodes; edges: typeof edges }) {
    useSimulationStore.getState().reset();
    useSystemLabStore.setState({
      nodes: data.nodes,
      edges: data.edges,
      selectedNodeId: null,
    });
    requestAnimationFrame(() => {
      void flow.fitView({ padding: 0.2 });
    });
  }
  return (
    <details
      open={expanded}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
      className="shrink-0 border-b border-border bg-card"
    >
      <summary className="cursor-pointer px-3 py-1 text-xs">
        Projects, templates and seed
      </summary>
      <div className="flex max-h-36 flex-wrap items-center gap-2 overflow-y-auto px-3 py-2">
        <ProjectControls
          document={document}
          disabled={active}
          onLoad={(project) => {
            if (project.kind === "system") load(project.data);
          }}
        />
        <select
          aria-label="Architecture template"
          className="field max-w-44 text-xs"
          value={template}
          disabled={active}
          onChange={(e) => {
            setTemplate(e.target.value);
            const chosen = templates[Number(e.target.value)];
            if (chosen) load(structuredClone(chosen));
          }}
        >
          <option value="">Load template</option>
          {templates.map((t, i) => (
            <option key={t.name} value={i}>
              {t.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1 text-xs">
          Seed
          <input
            className="field w-20"
            type="number"
            value={seed}
            disabled={active}
            onChange={(e) =>
              useSimulationStore.getState().setSeed(e.target.valueAsNumber)
            }
          />
        </label>
      </div>
    </details>
  );
}
