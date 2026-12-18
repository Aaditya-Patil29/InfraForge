import { useState } from "react";
import { toast } from "sonner";
import { useSimulationStore } from "../stores/simulation.store";
import { useSystemLabStore } from "../stores/systemLab.store";
import { download } from "../../../storage/project.repository";
import {
  challenges,
  gradeChallenge,
} from "../../challenge-lab/scenarios/challenges";
import { useChallengeStore } from "../../challenge-lab/stores/challenge.store";
import type { ControllerSnapshot } from "../../../engine";
export default function SimulationTools() {
  const simulation = useSimulationStore();
  const nodes = useSystemLabStore((s) => s.nodes),
    edges = useSystemLabStore((s) => s.edges);
  const [target, setTarget] = useState("");
  const [baseline, setBaseline] = useState<ControllerSnapshot | null>(null);
  const challenge = useChallengeStore((s) => s.id);
  const task = challenges.find((c) => c.id === challenge);
  const active = ["running", "paused"].includes(
    simulation.snapshot?.state.status ?? "",
  );
  const metrics = simulation.snapshot?.metrics;
  const chosen = edges.find((e) => e.id === target);
  const latency =
    typeof chosen?.data?.latency === "number" ? chosen.data.latency : 10;
  const terminal =
    simulation.snapshot &&
    ["completed", "stopped"].includes(simulation.snapshot.state.status);
  function updateLink(data: Record<string, unknown>) {
    useSystemLabStore.setState((s) => ({
      edges: s.edges.map((e) =>
        e.id === target ? { ...e, data: { ...e.data, ...data } } : e,
      ),
    }));
  }
  return (
    <details className="shrink-0 border-b border-border bg-card text-xs">
      <summary className="cursor-pointer px-4 py-2 font-medium">
        Experiment tools · failures, network links, reports
        {task ? ` · Challenge: ${task.name}` : ""}
      </summary>
      <div className="max-h-48 space-y-3 overflow-y-auto px-4 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Experiment target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="field max-w-64"
          >
            <option value="">Select component or link</option>
            <optgroup label="Components">
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.data.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Links">
              {edges.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.source} → {e.target}
                </option>
              ))}
            </optgroup>
          </select>
          <button
            className="tool"
            disabled={!active || !target}
            onClick={() => simulation.injectFailure(target, true)}
          >
            Inject failure
          </button>
          <button
            className="tool"
            disabled={!active || !target}
            onClick={() => simulation.injectFailure(target, false)}
          >
            Recover
          </button>
          {chosen && (
            <>
              <label>
                Link latency (ms){" "}
                <input
                  className="field w-20"
                  type="number"
                  min="0"
                  max="10000"
                  value={latency}
                  disabled={active || simulation.starting}
                  onChange={(e) => {
                    const n = e.target.valueAsNumber;
                    if (Number.isFinite(n) && n >= 0 && n <= 10000)
                      updateLink({ latency: n });
                  }}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={chosen.data?.enabled !== false}
                  disabled={active || simulation.starting}
                  onChange={(e) => updateLink({ enabled: e.target.checked })}
                />{" "}
                Enabled
              </label>
            </>
          )}
        </div>
        <p className="text-muted-foreground">
          Fail or recover components and links during a run. Link latency
          applies in each direction. Failures remain until recovered or the next
          run.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            className="tool"
            disabled={!terminal}
            onClick={() => setBaseline(structuredClone(simulation.snapshot))}
          >
            Keep comparison baseline
          </button>
          <button
            className="tool"
            disabled={!terminal}
            onClick={() =>
              download(
                JSON.stringify(
                  {
                    version: 1,
                    model: simulation.runModel,
                    seed: simulation.runSeed,
                    duration: simulation.runDuration,
                    snapshot: simulation.snapshot,
                    componentHistory: simulation.componentHistory,
                  },
                  null,
                  2,
                ),
                "infraforge-run.json",
              )
            }
          >
            Export run report
          </button>
          {baseline && metrics && (
            <p className="self-center">
              Versus baseline: latency{" "}
              {(
                metrics.latency.average - baseline.metrics.latency.average
              ).toFixed(1)}{" "}
              ms; availability{" "}
              {(
                metrics.availability.availability -
                baseline.metrics.availability.availability
              ).toFixed(1)}{" "}
              percentage points.
            </p>
          )}
        </div>
        {metrics && terminal && (
          <p>
            {metrics.errors.totalErrors > 0
              ? `Observed ${metrics.errors.totalErrors} errors. Inspect HTTP codes in the console: 429 indicates client concurrency or gateway limiting; 503 indicates capacity, queue, connection, or injected failure; 504 indicates deadline exhaustion.`
              : "No failures observed in this run. Increase traffic or inject a failure to explore limits."}
          </p>
        )}
        {task && (
          <div className="flex flex-wrap items-center gap-2">
            <span>{task.description}</span>
            <button
              className="tool"
              disabled={!terminal}
              onClick={() => {
                if (!simulation.runModel || !simulation.snapshot) return;
                const errors = gradeChallenge(
                  task.id,
                  simulation.runModel,
                  simulation.snapshot,
                  simulation.runDuration ?? 0,
                );
                if (errors.length) toast.error(errors.join(" "));
                else
                  toast.success(
                    "Challenge passed! All measured requirements met.",
                  );
              }}
            >
              Evaluate challenge
            </button>
            <button
              className="tool"
              onClick={() => useChallengeStore.getState().select(null)}
            >
              Leave challenge
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
