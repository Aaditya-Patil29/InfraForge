import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSimulationStore } from "../stores/simulation.store";
import type { ComponentHistoryPoint } from "../stores/simulation.store";
import type { InfrastructureType } from "../types/infrastructure.types";

const EMPTY_HISTORY: ComponentHistoryPoint[] = [];

interface Props {
  componentId: string;
  componentType: InfrastructureType;
}

export default function ComponentLiveMetrics({
  componentId,
  componentType,
}: Props) {
  const resource = useSimulationStore((state) =>
    state.snapshot?.metrics.resources.find(
      (item) => item.componentId === componentId,
    ),
  );
  const status = useSimulationStore(
    (state) => state.snapshot?.state.status ?? "idle",
  );
  const history = useSimulationStore(
    (state) => state.componentHistory[componentId] ?? EMPTY_HISTORY,
  );

  if (!resource) {
    return (
      <div className="rounded-md border border-border p-4 text-sm text-muted-foreground">
        No metrics available for this component. Start a supported simulation to
        collect data.
      </div>
    );
  }

  const metrics = resource.metrics;
  const distribution = Object.entries(metrics.distribution ?? {});
  const utilization = Math.max(0, Math.min(100, metrics.utilization));
  const high = utilization >= 90;
  const elevated = utilization >= 70;
  const color = high ? "#ef4444" : elevated ? "#eab308" : "#22c55e";
  const counters = [
    {
      label: "Received",
      value: metrics.receivedRequests,
      color: "text-foreground",
    },
    {
      label: "Successful",
      value: metrics.successfulRequests,
      color: "text-green-500",
    },
    { label: "Failed", value: metrics.failedRequests, color: "text-red-500" },
    { label: "Active", value: metrics.activeRequests, color: "text-blue-500" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="break-words text-sm font-semibold">
          {resource.componentName}
        </h3>
        <p className="mt-1 text-xs capitalize text-muted-foreground">
          Simulation: {status}
        </p>
      </div>
      {distribution.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Routing / cache counts</h4>
          {distribution.map(([key, value]) => (
            <div key={key} className="flex justify-between gap-2 text-xs">
              <span className="break-all">{key}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      )}
      {componentType !== "client" ? (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span>
                Capacity utilization · {metrics.instances ?? 1} instance(s)
              </span>
              <strong style={{ color }}>{utilization.toFixed(1)}%</strong>
            </div>
            <div
              role="progressbar"
              aria-label="Capacity utilization"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={utilization}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${utilization}%`, backgroundColor: color }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Simulated request capacity, not CPU usage.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {counters.map((item) => (
              <div
                key={item.label}
                className="min-w-0 rounded-md border border-border p-3"
              >
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p
                  className={`break-all text-lg font-semibold tabular-nums ${item.color}`}
                >
                  {item.value.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <h4 className="text-xs font-semibold">Utilization history</h4>
            {history.length > 0 ? (
              <div className="h-40 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={history}
                    margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid
                      stroke="var(--border)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="timestamp"
                      type="number"
                      domain={["dataMin", "dataMax"]}
                      tickFormatter={(value: number) =>
                        `${(value / 1000).toFixed(1)}s`
                      }
                      tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      width={34}
                      tickFormatter={(value: number) => `${value}%`}
                      tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    />
                    <Tooltip
                      labelFormatter={(value) =>
                        `${(Number(value) / 1000).toFixed(2)}s`
                      }
                      contentStyle={{
                        background: "var(--card)",
                        borderColor: "var(--border)",
                        color: "var(--foreground)",
                        fontSize: 11,
                      }}
                    />
                    <Area
                      type="linear"
                      dataKey="utilization"
                      name="Utilization (%)"
                      stroke={color}
                      fill={color}
                      fillOpacity={0.12}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Waiting for samples...
              </p>
            )}
          </div>
          <div
            className="rounded-md border border-border p-3 text-xs"
            style={{ color }}
          >
            {high
              ? "High capacity utilization"
              : elevated
                ? "Elevated capacity utilization"
                : "Capacity utilization below warning threshold"}
            {metrics.failedRequests > 0 && (
              <p className="mt-2 text-muted-foreground">
                {metrics.failedRequests.toLocaleString()} failed requests
                recorded in this run.
              </p>
            )}
          </div>
        </>
      ) : (
        <p className="text-xs text-muted-foreground">
          Detailed capacity monitoring is currently supported for servers.
          Client request totals are available in the global simulation metrics.
        </p>
      )}
    </div>
  );
}
