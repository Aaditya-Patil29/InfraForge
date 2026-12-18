import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Terminal,
    Search,
    Copy,
    Download,
    Trash2,
    ArrowDownToLine,
    RotateCcw,
    X,
} from "lucide-react";

import { useSimulationStore } from "../stores/simulation.store";

import type {
    SimulationLog,
    SimulationLogLevel,
} from "../../../engine";

type LogFilter = "all" | SimulationLogLevel;

const EMPTY_LOGS: SimulationLog[] = [];

// Severity colors

const logColors: Record<
    SimulationLogLevel,
    string
> = {
    info: "text-blue-500",
    success: "text-green-500",
    warning: "text-yellow-500",
    error: "text-red-500",
};

// Available filters

const filters: {
    value: LogFilter;
    label: string;
}[] = [
        { value: "all", label: "All" },
        { value: "info", label: "Info" },
        { value: "success", label: "Success" },
        { value: "warning", label: "Warning" },
        { value: "error", label: "Error" },
    ];

const actionButtonClass =
    "inline-flex h-7 shrink-0 items-center justify-center " +
    "gap-1.5 rounded-md border border-border px-2 " +
    "text-xs text-muted-foreground transition-colors " +
    "hover:bg-muted hover:text-foreground " +
    "disabled:cursor-not-allowed disabled:opacity-40 " +
    "focus-visible:outline-2 focus-visible:outline-primary";

function formatTimestamp(timestamp: number): string {
    return `${(timestamp / 1000).toFixed(3)}s`;
}

function formatLog(log: SimulationLog): string {
    return (
        `[${formatTimestamp(log.timestamp)}] ` +
        `${log.level.toUpperCase()} ` +
        log.message
    );
}

// Browser file download

function downloadFile(
    content: string,
    filename: string,
    mimeType: string
): void {
    const blob = new Blob([content], {
        type: mimeType,
    });

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = filename;

    document.body.appendChild(anchor);

    anchor.click();
    anchor.remove();

    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

export default function SimulationConsole() {
    // Simulation store

    const snapshot = useSimulationStore(
        (state) => state.snapshot
    );

    const error = useSimulationStore(
        (state) => state.error
    );

    const runId = useSimulationStore(
        (state) => state.runId
    );

    const logs = snapshot?.logs ?? EMPTY_LOGS;

    // Console state

    const [search, setSearch] = useState("");

    const [filter, setFilter] =
        useState<LogFilter>("all");

    const [autoScroll, setAutoScroll] =
        useState(true);

    const [clearedUntil, setClearedUntil] =
        useState<{
            runId: number;
            logId: number;
        } | null>(null);

    const [feedback, setFeedback] =
        useState("");

    const [exportFormat, setExportFormat] =
        useState<"txt" | "json">("txt");

    const containerRef =
        useRef<HTMLDivElement>(null);

    // Current simulation run clear marker

    const latestLogId =
        logs[logs.length - 1]?.id ?? 0;

    const effectiveClearMarker =
        clearedUntil?.runId === runId
            ? clearedUntil.logId
            : null;

    // Dismiss feedback automatically

    useEffect(() => {
        if (!feedback) return;

        const timeout = window.setTimeout(() => {
            setFeedback("");
        }, 2500);

        return () => {
            window.clearTimeout(timeout);
        };
    }, [feedback]);

    // Determine visible logs

    const visibleLogs = useMemo(() => {
        if (effectiveClearMarker === null) {
            return logs;
        }

        return logs.filter(
            (log) => log.id > effectiveClearMarker
        );
    }, [logs, effectiveClearMarker]);

    // Severity counters

    const counts = useMemo(() => {
        const result: Record<LogFilter, number> = {
            all: visibleLogs.length,
            info: 0,
            success: 0,
            warning: 0,
            error: 0,
        };

        for (const log of visibleLogs) {
            result[log.level]++;
        }

        return result;
    }, [visibleLogs]);

    // Search and filter logs

    const filteredLogs = useMemo(() => {
        const query = search.trim().toLowerCase();

        return visibleLogs.filter((log) => {
            const matchesLevel =
                filter === "all" ||
                log.level === filter;

            const matchesSearch =
                query.length === 0 ||
                formatLog(log)
                    .toLowerCase()
                    .includes(query);

            return matchesLevel && matchesSearch;
        });
    }, [visibleLogs, filter, search]);

    // Scroll to latest log when log output changes

    useEffect(() => {
        if (!autoScroll) return;

        const container = containerRef.current;

        if (container) {
            container.scrollTop =
                container.scrollHeight;
        }
    }, [filteredLogs, autoScroll, error]);

    // Maintain scroll position when console is resized

    useEffect(() => {
        if (!autoScroll) return;

        const container = containerRef.current;

        if (!container) return;

        const observer = new ResizeObserver(() => {
            container.scrollTop =
                container.scrollHeight;
        });

        observer.observe(container);

        return () => {
            observer.disconnect();
        };
    }, [autoScroll]);

    // Copy filtered logs

    const handleCopy = async () => {
        if (filteredLogs.length === 0) return;

        try {
            const content = filteredLogs
                .map(formatLog)
                .join("\n");

            await navigator.clipboard.writeText(
                content
            );

            setFeedback(
                `Copied ${filteredLogs.length} logs`
            );
        } catch {
            setFeedback("Unable to copy logs");
        }
    };

    // Export filtered logs

    const handleExport = () => {
        if (filteredLogs.length === 0) return;

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, "-");

        const filename =
            `infraforge-logs-${timestamp}`;

        try {
            if (exportFormat === "json") {
                downloadFile(
                    JSON.stringify(
                        filteredLogs,
                        null,
                        2
                    ),
                    `${filename}.json`,
                    "application/json"
                );
            } else {
                downloadFile(
                    filteredLogs
                        .map(formatLog)
                        .join("\n"),

                    `${filename}.txt`,

                    "text/plain;charset=utf-8"
                );
            }

            setFeedback(
                `Exported ${filteredLogs.length} logs`
            );
        } catch {
            setFeedback("Unable to export logs");
        }
    };

    // Clear console view

    const handleClear = () => {
        if (logs.length === 0) return;

        setClearedUntil({
            runId,
            logId: latestLogId,
        });

        setFeedback("Console view cleared");
    };

    // Restore retained logs

    const handleRestore = () => {
        setClearedUntil(null);

        setFeedback("Available logs restored");
    };

    return (
        <div className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden">

            {/* Compact console header */}

            <header className="flex shrink-0 items-center gap-3 overflow-x-auto border-b border-border bg-card px-2.5 py-1 [scrollbar-width:thin]">

                {/* Console title and count */}

                <div className="flex shrink-0 items-center gap-2">

                    <Terminal className="size-3.5 text-muted-foreground" />

                    <h2 className="whitespace-nowrap text-xs font-semibold">

                        <span className="hidden sm:inline">
                            Simulation
                        </span>

                        {" "}Console

                    </h2>

                    <span className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">

                        {filteredLogs.length}/
                        {visibleLogs.length}

                    </span>

                </div>

                <div className="min-w-2 flex-1" />

                {/* Console action controls */}

                <div className="flex shrink-0 items-center gap-1.5">

                    {/* Auto-scroll */}

                    <button
                        type="button"

                        title={
                            autoScroll
                                ? "Disable auto-scroll"
                                : "Enable auto-scroll"
                        }

                        aria-label="Toggle auto-scroll"

                        aria-pressed={autoScroll}

                        onClick={() =>
                            setAutoScroll(
                                (current) => !current
                            )
                        }

                        className={`${actionButtonClass} ${autoScroll
                                ? "border-primary/30 bg-primary/10 text-primary"
                                : ""
                            }`}
                    >
                        <ArrowDownToLine className="size-3.5" />

                        <span className="hidden lg:inline">
                            Auto-scroll
                        </span>

                    </button>

                    {/* Copy logs */}

                    <button
                        type="button"
                        title="Copy filtered logs"
                        aria-label="Copy filtered logs"
                        disabled={filteredLogs.length === 0}
                        onClick={handleCopy}
                        className={actionButtonClass}
                    >
                        <Copy className="size-3.5" />

                        <span className="hidden xl:inline">
                            Copy
                        </span>

                    </button>

                    {/* Export format */}

                    <select
                        aria-label="Log export format"
                        title="Log export format"
                        value={exportFormat}

                        onChange={(event) =>
                            setExportFormat(
                                event.target.value === "json"
                                    ? "json"
                                    : "txt"
                            )
                        }

                        className="h-7 shrink-0 rounded-md border border-border bg-background px-1.5 text-xs text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary"
                    >
                        <option value="txt">
                            TXT
                        </option>

                        <option value="json">
                            JSON
                        </option>
                    </select>

                    {/* Export logs */}

                    <button
                        type="button"
                        title="Export filtered logs"
                        aria-label="Export filtered logs"
                        disabled={filteredLogs.length === 0}
                        onClick={handleExport}
                        className={actionButtonClass}
                    >
                        <Download className="size-3.5" />

                        <span className="hidden xl:inline">
                            Export
                        </span>

                    </button>

                    {/* Restore logs */}

                    {effectiveClearMarker !== null && (
                        <button
                            type="button"
                            title="Restore retained logs"
                            aria-label="Restore retained logs"
                            onClick={handleRestore}
                            className={actionButtonClass}
                        >
                            <RotateCcw className="size-3.5" />

                            <span className="hidden xl:inline">
                                Restore
                            </span>

                        </button>
                    )}

                    {/* Clear logs */}

                    <button
                        type="button"
                        title="Clear console view"
                        aria-label="Clear console view"
                        disabled={visibleLogs.length === 0}
                        onClick={handleClear}

                        className={`${actionButtonClass} hover:text-red-500`}
                    >
                        <Trash2 className="size-3.5" />

                        <span className="hidden xl:inline">
                            Clear
                        </span>

                    </button>

                </div>

            </header>

            {/* Compact search and filters */}

            <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-border bg-card px-2.5 py-1 [scrollbar-width:thin]">

                {/* Search input */}

                <div className="relative min-w-32 max-w-60 flex-1">

                    <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />

                    <input
                        type="text"
                        aria-label="Search simulation logs"
                        placeholder="Search logs..."
                        value={search}

                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }

                        className="h-7 w-full rounded-md border border-border bg-background pl-7 pr-7 text-xs outline-none placeholder:text-muted-foreground focus:border-primary"
                    />

                    {search && (
                        <button
                            type="button"
                            title="Clear search"
                            aria-label="Clear search"
                            onClick={() => setSearch("")}

                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}

                </div>

                {/* Severity filters */}

                <div className="flex shrink-0 items-center gap-1">

                    {filters.map((item) => (
                        <button
                            key={item.value}
                            type="button"

                            aria-pressed={
                                filter === item.value
                            }

                            onClick={() =>
                                setFilter(item.value)
                            }

                            className={`flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-primary ${filter === item.value
                                    ? "border-primary/40 bg-primary/10"
                                    : "border-transparent hover:bg-muted"
                                } ${item.value === "all"
                                    ? "text-foreground"
                                    : logColors[item.value]
                                }`}
                        >
                            {item.label}

                            <span className="font-mono text-[10px] tabular-nums opacity-70">
                                {counts[item.value]}
                            </span>

                        </button>
                    ))}

                </div>

            </div>

            {/* Scrollable log output */}

            <div
                ref={containerRef}
                role="region"
                aria-label="Simulation log output"
                tabIndex={0}

                className="min-h-0 min-w-0 flex-1 overflow-auto bg-background/50 px-2.5 py-1 font-mono text-[11px] leading-relaxed focus-visible:outline-1 focus-visible:outline-primary"
            >

                {/* Simulation errors */}

                {error && (
                    <div
                        role="alert"
                        className="mb-1 rounded-md border border-red-500/20 bg-red-500/5 p-2 text-red-500"
                    >
                        [ERROR] {error}
                    </div>
                )}

                {/* Empty state */}

                {filteredLogs.length === 0 && (
                    <div className="px-2 py-2.5 text-muted-foreground">

                        {!snapshot && !error
                            ? "Waiting for simulation..."
                            : visibleLogs.length === 0
                                ? effectiveClearMarker !== null
                                    ? "Console cleared. Waiting for new logs..."
                                    : "No simulation logs available."
                                : "No logs match your search or filter."}

                    </div>
                )}

                {/* Console logs */}

                {filteredLogs.map((log) => (
                    <div
                        key={log.id}

                        className="flex min-w-0 items-start gap-2 rounded-sm px-1 py-0.5 hover:bg-muted/40"
                    >

                        {/* Timestamp */}

                        <span className="w-[72px] shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">

                            [{formatTimestamp(log.timestamp)}]

                        </span>

                        {/* Severity */}

                        <span
                            className={`w-14 shrink-0 uppercase ${logColors[log.level]}`}
                        >
                            {log.level}
                        </span>

                        {/* Message */}

                        <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-foreground [overflow-wrap:anywhere]">

                            {log.message}

                        </span>

                    </div>
                ))}

            </div>

            {/* Action feedback */}

            {feedback && (
                <div
                    role="status"
                    className="pointer-events-none absolute bottom-2 right-4 z-10 max-w-[80%] rounded-md border border-border bg-card px-3 py-1.5 text-xs text-foreground shadow-md"
                >
                    {feedback}
                </div>
            )}

        </div>
    );
}