import { useSystemLabStore } from "../stores/systemLab.store";
import { memo } from "react";

import { BaseEdge, getSmoothStepPath } from "@xyflow/react";

import type { EdgeProps } from "@xyflow/react";

import { useSimulationStore } from "../stores/simulation.store";

function TrafficEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  selected,
  data,
}: EdgeProps) {
  const control = useSystemLabStore(
    (state) =>
      state.nodes.find((node) => node.id === source)?.data.componentType ===
      "autoScaler",
  );
  const linkEnabled =
    useSimulationStore((state) => state.snapshot?.linkStatuses?.[id]) ??
    data?.enabled !== false;
  const status = useSimulationStore(
    (state) => state.snapshot?.state.status ?? "idle",
  );

  const sourceStatus = useSimulationStore(
    (state) => state.snapshot?.componentStatuses[source],
  );

  const targetStatus = useSimulationStore(
    (state) => state.snapshot?.componentStatuses[target],
  );

  const utilization = useSimulationStore(
    (state) =>
      state.snapshot?.metrics.resources.find(
        (resource) => resource.componentId === target,
      )?.metrics.utilization ?? 0,
  );

  const speed = useSimulationStore((state) => state.speed);

  const [edgePath] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 12,
  });

  const running = status === "running";

  const paused = status === "paused";

  const active =
    (running || paused) &&
    sourceStatus !== undefined &&
    targetStatus !== undefined;

  const overloaded =
    targetStatus === "warning" ||
    targetStatus === "failed" ||
    utilization >= 100 ||
    !linkEnabled ||
    sourceStatus === "failed";

  const color = !linkEnabled
    ? "#ef4444"
    : control
      ? "var(--muted-foreground)"
      : !active
        ? "var(--primary)"
        : paused
          ? "#eab308"
          : overloaded
            ? "#ef4444"
            : "#22c55e";

  const duration = Math.max(0.3, 2 / speed);

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: color,
          strokeDasharray: !linkEnabled || control ? "5 5" : undefined,
          strokeWidth: selected ? 3 : 2,
          strokeOpacity: active ? 0.7 : 1,
        }}
      />

      {active &&
        linkEnabled &&
        !control &&
        sourceStatus !== "failed" &&
        targetStatus !== "failed" && (
          <g pointerEvents="none">
            {/* Outgoing request particles */}

            {[0, 1, 2, 3].map((index) => (
              <circle
                key={`request-${index}`}
                r={3.5}
                fill={color}
                style={{
                  offsetPath: `path("${edgePath}")`,

                  animationName: "infraforge-traffic-forward",

                  animationDuration: `${duration}s`,

                  animationTimingFunction: "linear",

                  animationIterationCount: "infinite",

                  animationDelay: `${(-index * duration) / 4}s`,

                  animationPlayState: paused ? "paused" : "running",
                }}
              />
            ))}

            {/* Returning response particles */}

            {!overloaded &&
              [0, 1].map((index) => (
                <circle
                  key={`response-${index}`}
                  r={2.5}
                  fill="#60a5fa"
                  style={{
                    offsetPath: `path("${edgePath}")`,

                    animationName: "infraforge-traffic-reverse",

                    animationDuration: `${duration}s`,

                    animationTimingFunction: "linear",

                    animationIterationCount: "infinite",

                    animationDelay: `${(-index * duration) / 2}s`,

                    animationPlayState: paused ? "paused" : "running",
                  }}
                />
              ))}
          </g>
        )}
    </>
  );
}

export default memo(TrafficEdge);
