import type { PipelineDefinition } from "../../../engine/types/pipeline.types";
export function exportWorkflow(definition: PipelineDefinition): string {
  const lines = [
    "# Review commands, secrets and environments before using this workflow.",
    "# Simulation durations, random failures and traffic strategies are not executed by this workflow.",
    "name: InfraForge pipeline",
    "on: [workflow_dispatch]",
    "jobs:",
  ];
  const ids = new Map(
    definition.stages.map((stage, i) => [stage.id, `stage_${i + 1}`]),
  );
  for (const stage of definition.stages) {
    lines.push(
      `  ${ids.get(stage.id)}:`,
      `    name: ${JSON.stringify(stage.name)}`,
      "    runs-on: ubuntu-latest",
    );
    if (stage.dependencies.length)
      lines.push(
        `    needs: [${stage.dependencies.map((dep) => ids.get(dep)).join(", ")}]`,
      );
    if (stage.kind === "approval")
      lines.push(
        "    environment: production # Configure required reviewers in repository settings",
      );
    lines.push("    steps:", "      - uses: actions/checkout@v4");
    if (["build", "test", "security"].includes(stage.kind))
      lines.push(
        "      - uses: actions/setup-node@v4",
        "        with:",
        "          node-version: '22'",
        "      - run: npm ci",
      );
    const command =
      stage.kind === "build"
        ? "npm run build"
        : stage.kind === "test"
          ? "npm test"
          : stage.kind === "security"
            ? "npm audit --audit-level=high"
            : stage.kind === "deploy"
              ? 'echo "Configure your deployment command" && exit 1'
              : 'echo "Stage complete"';
    lines.push(`      - run: ${JSON.stringify(command)}`);
  }
  return lines.join("\n") + "\n";
}
