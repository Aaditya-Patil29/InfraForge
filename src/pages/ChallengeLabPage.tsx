import { useNavigate } from "react-router-dom";
import { challenges } from "../features/challenge-lab/scenarios/challenges";
import { useChallengeStore } from "../features/challenge-lab/stores/challenge.store";
import { templates } from "../features/system-lab/constants/templates";
import { useSystemLabStore } from "../features/system-lab/stores/systemLab.store";
import { useSimulationStore } from "../features/system-lab/stores/simulation.store";
export default function ChallengeLabPage() {
  const navigate = useNavigate();
  return (
    <div className="page">
      <h1 className="text-3xl font-bold">ChallengeLab</h1>
      <p className="my-4 text-muted-foreground">
        Solve a measurable architecture problem. Each challenge loads a starting
        design; change its configuration, run it, and evaluate the result in
        SystemLab.
      </p>
      <div className="grid gap-5 md:grid-cols-3">
        {challenges.map((task) => (
          <article
            key={task.id}
            className="rounded-xl border border-border bg-card p-6"
          >
            <h2 className="text-xl font-semibold">{task.name}</h2>
            <p className="my-4 text-sm leading-relaxed">{task.description}</p>
            <button
              className="tool"
              onClick={() => {
                const template = structuredClone(templates[task.template]);
                template.nodes[0].data.config.requestsPerSecond = task.rate;
                template.nodes[0].data.config.concurrentUsers = 500;
                if (task.id === "balance") {
                  template.nodes = template.nodes.filter(
                    (n) => n.id !== "API B",
                  );
                  template.edges = template.edges.filter(
                    (e) => e.target !== "API B",
                  );
                  template.nodes
                    .filter((n) => n.data.componentType === "server")
                    .forEach((n) => {
                      n.data.config.capacity = 200;
                    });
                }
                if (task.id === "cache") {
                  const cache = template.nodes.find(
                    (n) => n.data.componentType === "cache",
                  );
                  if (cache) cache.data.config.memory = 0.1;
                }
                useSimulationStore.getState().reset();
                useSimulationStore.getState().setDuration(30000);
                useSystemLabStore.setState({
                  nodes: template.nodes,
                  edges: template.edges,
                  selectedNodeId: null,
                });
                useChallengeStore.getState().select(task.id);
                navigate("/system-lab");
              }}
            >
              Start challenge
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
