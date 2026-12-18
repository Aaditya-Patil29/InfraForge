const sections = [
  [
    "Quick start",
    "Open SystemLab, load an architecture template, select components to edit their settings, then press Run. Add components with drag-and-drop or the + buttons. Connect output handles to input handles. Pause to inspect metrics; stop or reset to edit the graph. Use the panel controls for compact screens or focus mode.",
  ],
  [
    "Model and units",
    "InfraForge is an educational discrete-event simulation entirely in browser workers. It never provisions servers or contacts a cloud account. Time and latency use milliseconds. Capacity is accepted requests per rolling second, not concurrent connections. CPU cores, RAM and database storage are descriptive inputs; they do not automatically change service capacity or latency. Server utilization estimates admitted request rate / configured capacity; it is not measured CPU usage.",
  ],
  [
    "Request lifecycle",
    "Clients generate evenly spaced requests to one destination. Each request uses a seeded key from a 100-key workload. Concurrent users caps each client's outstanding requests. A server processes its own latency, then calls each dependency sequentially. All dependencies must succeed. Requests return over the same links; link latency is charged in both directions. Requests stop being generated early enough for one estimated complete route. Queued or timed-out requests may still fail at the simulation deadline.",
  ],
  [
    "Connection rules",
    "Client → server, load balancer, DNS, CDN or gateway. DNS → CDN, gateway, balancer or server. CDN → gateway, balancer or server. Gateway → balancer, server, cache or queue. Balancer → servers. Server → databases, caches or queues. Cache → database or server. Queue → server or database. Database is terminal. Autoscaler → server is a control link. Only servers, balancers and autoscalers accept multiple outgoing links. Cycles are rejected.",
  ],
  [
    "Caches, queues and limits",
    "Cache memory represents 100 key slots per configured GB, capped at 100,000. LRU, LFU and FIFO eviction and TTL are simulated. Successful misses populate the cache; hits bypass the downstream service. CDN uses its configured probability per request. DNS caches resolution latency by TTL. A queue is a single FIFO dispatcher at its processing rate, with an outstanding-request bound; it waits for the worker's response. Databases limit simultaneous requests. Gateways support token bucket and sliding-window rate limiting, plus a request timeout.",
  ],
  [
    "Load balancing and autoscaling",
    "Round robin, least outstanding connections, capacity-weighted round robin and seeded random routing are supported. The balancer skips failed servers. Weights come from each server's capacity multiplied by its instance count. Autoscaling checks offered requests each simulated second and adjusts effective server capacity by one instance within the configured bounds. The target is request utilization, not CPU. Startup time, replica warmup, cloud cost and real deployment are not modeled.",
  ],
  [
    "Failures and metrics",
    "Open Experiment tools to fail or recover a component or link while running or paused. HTTP 429 means client concurrency or gateway limiting; 503 means unavailable service, exhausted capacity or a full queue; 504 means timeout; 499 marks work canceled by Stop. Latency percentiles use successful responses. Availability is successful / completed responses, not uptime. Throughput is all completed responses in the most recent rolling second, including failed responses. Pending is generated minus completed. Component counts include traversals and are not additive across services.",
  ],
  [
    "Reports and repeatability",
    "Choose the same seed, graph and settings for reproducible automatic runs. Manual failure timing changes results. Reports export the run's original graph, seed, final snapshot, sampled history and last 300 log entries. The baseline button keeps one snapshot for comparison until you leave SystemLab. Histories are limited to 600 samples per component. Limits: 150 components, 300 links, 100,000 generated requests, 120 seconds simulated time.",
  ],
  [
    "DeployFlow",
    "Connect stages or select a stage and edit its dependency checkboxes. Ready stages execute concurrently. Each stage uses its duration and seeded failure probability; approval stages wait for the Approve button. Failed dependencies cause descendants to be skipped. Canary routes 10/25/50/100 percent, rolling 25/50/75/100 percent, and blue-green switches from zero to all candidate traffic. A failed deployment with automatic rollback restores stable traffic. These are conceptual rollout steps, not Kubernetes or CI execution. Export workflow YAML provides a starter GitHub Actions file; the deployment job deliberately exits until you supply a real deployment command.",
  ],
  [
    "Projects and privacy",
    "Save creates named projects in browser localStorage. Drafts auto-save after 500 ms. Import validates version, shape, size and references; runnable topology is checked when starting. Export JSON for backups and moving between devices. Project files are limited to 2 MB. Clearing browser data removes saved work. There is no signup, backend, analytics, cloud synchronization or account requirement. Browser storage can be unavailable or full; export a backup if an error appears.",
  ],
  [
    "ChallengeLab",
    "Each challenge loads an editable architecture and a fixed traffic target. Complete a 30-second run, then use Evaluate challenge under Experiment tools. Evaluation uses the graph captured when that run started. Challenges are learning exercises, not secure examinations; no leaderboard or account is needed.",
  ],
];
export default function DocumentationPage() {
  return (
    <div className="page max-w-4xl">
      <h1 className="text-3xl font-bold">Documentation</h1>
      <p className="mt-3 text-muted-foreground">
        Build, simulate, inspect and compare.
      </p>
      <nav className="my-6 flex flex-wrap gap-2">
        {sections.map(([title], i) => (
          <a className="tool text-xs" key={title} href={`#section-${i}`}>
            {title}
          </a>
        ))}
      </nav>
      {sections.map(([title, body], i) => (
        <section
          id={`section-${i}`}
          key={title}
          className="scroll-mt-20 border-t border-border py-6"
        >
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">{body}</p>
        </section>
      ))}
    </div>
  );
}
