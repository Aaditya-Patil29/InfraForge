import ProjectBar from "./ProjectBar";
import SimulationTools from "./SimulationTools";
import { useEffect, useRef, useState } from "react";

import {
  PanelLeft,
  PanelRight,
  PanelBottom,
  GripHorizontal,
  GripVertical,
  Maximize,
  Minimize,
} from "lucide-react";

import SystemCanvas from "../canvas/SystemCanvas";

import ComponentPanel from "../panels/ComponentPanel";
import PropertiesPanel from "../panels/PropertiesPanel";
import SimulationConsole from "../panels/SimulationConsole";
import SimulationMetrics from "../panels/SimulationMetrics";

import WorkspaceToolbar from "./WorkspaceToolbar";
import SimulationProgress from "./SimulationProgress";

import { useSimulationStore } from "../stores/simulation.store";

// Workspace configuration

const STORAGE_KEY = "infraforge-systemlab-workspace-v1";

const COMPACT_BREAKPOINT = 900;

const MIN_CANVAS_WIDTH = 320;

const MIN_LEFT_WIDTH = 180;
const MAX_LEFT_WIDTH = 420;
const DEFAULT_LEFT_WIDTH = 256;

const MIN_RIGHT_WIDTH = 220;
const MAX_RIGHT_WIDTH = 500;
const DEFAULT_RIGHT_WIDTH = 288;

const MIN_CONSOLE_HEIGHT = 100;
const MAX_CONSOLE_HEIGHT = 400;
const DEFAULT_CONSOLE_HEIGHT = 176;

// Workspace preferences

interface WorkspacePreferences {
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  consoleOpen: boolean;

  leftWidth: number;
  rightWidth: number;
  consoleHeight: number;
}

const defaultPreferences: WorkspacePreferences = {
  leftPanelOpen: true,
  rightPanelOpen: true,
  consoleOpen: true,

  leftWidth: DEFAULT_LEFT_WIDTH,
  rightWidth: DEFAULT_RIGHT_WIDTH,
  consoleHeight: DEFAULT_CONSOLE_HEIGHT,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// Restore workspace preferences

function loadPreferences(): WorkspacePreferences {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return { ...defaultPreferences };
    }

    const data = JSON.parse(saved) as Partial<WorkspacePreferences> | null;

    if (!data) {
      return { ...defaultPreferences };
    }

    return {
      leftPanelOpen:
        typeof data.leftPanelOpen === "boolean" ? data.leftPanelOpen : true,

      rightPanelOpen:
        typeof data.rightPanelOpen === "boolean" ? data.rightPanelOpen : true,

      consoleOpen:
        typeof data.consoleOpen === "boolean" ? data.consoleOpen : true,

      leftWidth:
        typeof data.leftWidth === "number" && Number.isFinite(data.leftWidth)
          ? clamp(data.leftWidth, MIN_LEFT_WIDTH, MAX_LEFT_WIDTH)
          : DEFAULT_LEFT_WIDTH,

      rightWidth:
        typeof data.rightWidth === "number" && Number.isFinite(data.rightWidth)
          ? clamp(data.rightWidth, MIN_RIGHT_WIDTH, MAX_RIGHT_WIDTH)
          : DEFAULT_RIGHT_WIDTH,

      consoleHeight:
        typeof data.consoleHeight === "number" &&
        Number.isFinite(data.consoleHeight)
          ? clamp(data.consoleHeight, MIN_CONSOLE_HEIGHT, MAX_CONSOLE_HEIGHT)
          : DEFAULT_CONSOLE_HEIGHT,
    };
  } catch {
    return { ...defaultPreferences };
  }
}

const panelButtonClass =
  "flex size-9 shrink-0 items-center justify-center " +
  "rounded-md border border-border transition-colors " +
  "hover:bg-muted focus-visible:outline-2 " +
  "focus-visible:outline-primary " +
  "disabled:cursor-not-allowed disabled:opacity-40";

function panelButtonStyle(active: boolean) {
  return `${panelButtonClass} ${
    active ? "bg-primary/10 text-primary" : "text-muted-foreground"
  }`;
}

// Reusable resize handle

interface ResizeHandleProps {
  direction: "left" | "right" | "bottom";

  size: number;

  min: number;
  max: number;

  defaultSize: number;

  label: string;

  onResize: (size: number) => void;
}

function ResizeHandle({
  direction,
  size,
  min,
  max,
  defaultSize,
  label,
  onResize,
}: ResizeHandleProps) {
  const dragRef = useRef<{
    pointerId: number;
    startPosition: number;
    startSize: number;
  } | null>(null);

  const horizontal = direction === "bottom";

  const Icon = horizontal ? GripHorizontal : GripVertical;

  const resize = (value: number) => {
    onResize(Math.round(clamp(value, min, max)));
  };

  return (
    <div
      role="separator"
      aria-label={label}
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={size}
      aria-valuetext={`${size} pixels`}
      tabIndex={0}
      title={`${label}. Drag or use arrow keys. Double-click to reset.`}

      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) {
          return;
        }

        event.preventDefault();

        dragRef.current = {
          pointerId: event.pointerId,

          startPosition: horizontal ? event.clientY : event.clientX,

          startSize: size,
        };

        event.currentTarget.setPointerCapture(event.pointerId);
      }}

      onPointerMove={(event) => {
        const drag = dragRef.current;

        if (!drag || drag.pointerId !== event.pointerId) {
          return;
        }

        const position = horizontal ? event.clientY : event.clientX;

        const difference = position - drag.startPosition;

        const multiplier = direction === "left" ? 1 : -1;

        resize(drag.startSize + difference * multiplier);
      }}

      onPointerUp={() => {
        dragRef.current = null;
      }}

      onPointerCancel={() => {
        dragRef.current = null;
      }}

      onLostPointerCapture={() => {
        dragRef.current = null;
      }}

      onDoubleClick={() => {
        resize(defaultSize);
      }}

      onKeyDown={(event) => {
        const step = event.shiftKey ? 50 : 10;

        if (event.key === "Home") {
          event.preventDefault();
          resize(min);
          return;
        }

        if (event.key === "End") {
          event.preventDefault();
          resize(max);
          return;
        }

        if (horizontal) {
          if (event.key === "ArrowUp") {
            event.preventDefault();
            resize(size + step);
          }

          if (event.key === "ArrowDown") {
            event.preventDefault();
            resize(size - step);
          }

          return;
        }

        if (event.key === "ArrowRight") {
          event.preventDefault();

          resize(size + (direction === "left" ? step : -step));
        }

        if (event.key === "ArrowLeft") {
          event.preventDefault();

          resize(size + (direction === "left" ? -step : step));
        }
      }}

      className={`group flex shrink-0 touch-none select-none items-center justify-center bg-card transition-colors hover:bg-primary/20 focus-visible:bg-primary/20 ${
        horizontal
          ? "h-2 cursor-row-resize border-t border-border"
          : "w-1.5 cursor-col-resize"
      }`}
    >
      <Icon className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
    </div>
  );
}

// Main SystemLab workspace

export default function SystemLabWorkspace() {
  const workspaceRef = useRef<HTMLDivElement>(null);

  const [preferences, setPreferences] =
    useState<WorkspacePreferences>(loadPreferences);

  const [focusMode, setFocusMode] = useState(false);

  const [compactPanel, setCompactPanel] = useState<"left" | "right" | null>(
    null,
  );

  const [bounds, setBounds] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1200,

    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }));

  // Simulation state

  const reset = useSimulationStore((state) => state.reset);

  const status = useSimulationStore(
    (state) => state.snapshot?.state.status ?? "idle",
  );

  const starting = useSimulationStore((state) => state.starting);
  const active = starting || status === "running" || status === "paused";

  // Clean up simulation when leaving workspace

  useEffect(() => {
    return () => {
      reset();
    };
  }, [reset]);

  // Observe actual workspace dimensions

  useEffect(() => {
    const element = workspaceRef.current;

    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];

      if (!entry) return;

      const width = Math.floor(entry.contentRect.width);

      const height = Math.floor(entry.contentRect.height);

      setBounds((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height },
      );
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Automatically save workspace preferences

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Continue normally if storage is unavailable.
    }
  }, [preferences]);

  // Escape exits focus mode or closes a compact panel

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (focusMode) {
        setFocusMode(false);
      } else {
        setCompactPanel(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [focusMode]);

  const compact = bounds.width < COMPACT_BREAKPOINT;

  // Determine visible panels

  const leftPanelOpen =
    !focusMode &&
    (compact ? compactPanel === "left" : preferences.leftPanelOpen);

  const rightPanelOpen =
    !focusMode &&
    (compact ? compactPanel === "right" : preferences.rightPanelOpen);

  const consoleOpen = !focusMode && preferences.consoleOpen;

  // Maintain minimum canvas width

  const panelBudget = Math.max(0, bounds.width - MIN_CANVAS_WIDTH - 12);

  let leftWidth = preferences.leftWidth;
  let rightWidth = preferences.rightWidth;

  if (!compact) {
    if (leftPanelOpen && rightPanelOpen) {
      rightWidth = Math.min(
        preferences.rightWidth,
        panelBudget - MIN_LEFT_WIDTH,
      );

      leftWidth = Math.min(preferences.leftWidth, panelBudget - rightWidth);
    } else if (leftPanelOpen) {
      leftWidth = Math.min(preferences.leftWidth, panelBudget);
    } else if (rightPanelOpen) {
      rightWidth = Math.min(preferences.rightWidth, panelBudget);
    }
  }

  const maxLeftWidth = Math.max(
    MIN_LEFT_WIDTH,

    Math.min(MAX_LEFT_WIDTH, panelBudget - (rightPanelOpen ? rightWidth : 0)),
  );

  const maxRightWidth = Math.max(
    MIN_RIGHT_WIDTH,

    Math.min(MAX_RIGHT_WIDTH, panelBudget - (leftPanelOpen ? leftWidth : 0)),
  );

  const maxConsoleHeight = Math.max(
    MIN_CONSOLE_HEIGHT,

    Math.min(MAX_CONSOLE_HEIGHT, Math.floor(bounds.height * 0.4)),
  );

  const consoleHeight = clamp(
    preferences.consoleHeight,
    MIN_CONSOLE_HEIGHT,
    maxConsoleHeight,
  );

  // Panel controls

  const toggleLeftPanel = () => {
    if (compact) {
      setCompactPanel((current) => (current === "left" ? null : "left"));

      return;
    }

    setPreferences((current) => ({
      ...current,
      leftPanelOpen: !current.leftPanelOpen,
    }));
  };

  const toggleRightPanel = () => {
    if (compact) {
      setCompactPanel((current) => (current === "right" ? null : "right"));

      return;
    }

    setPreferences((current) => ({
      ...current,
      rightPanelOpen: !current.rightPanelOpen,
    }));
  };

  const toggleConsole = () => {
    setPreferences((current) => ({
      ...current,
      consoleOpen: !current.consoleOpen,
    }));
  };

  return (
    <div
      ref={workspaceRef}
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background text-foreground"
    >
      {/* Workspace header */}

      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">
        <h1 className="text-lg font-semibold">SystemLab</h1>

        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <WorkspaceToolbar />

          {/* Panel controls */}

          <div className="flex items-center gap-1 border-l border-border pl-3">
            <button
              type="button"
              title={leftPanelOpen ? "Hide components" : "Show components"}
              aria-label="Toggle component panel"
              aria-pressed={leftPanelOpen}
              disabled={focusMode}
              onClick={toggleLeftPanel}
              className={panelButtonStyle(leftPanelOpen)}
            >
              <PanelLeft className="size-4" />
            </button>

            <button
              type="button"
              title={rightPanelOpen ? "Hide properties" : "Show properties"}
              aria-label="Toggle properties panel"
              aria-pressed={rightPanelOpen}
              disabled={focusMode}
              onClick={toggleRightPanel}
              className={panelButtonStyle(rightPanelOpen)}
            >
              <PanelRight className="size-4" />
            </button>

            <button
              type="button"
              title={consoleOpen ? "Hide console" : "Show console"}
              aria-label="Toggle simulation console"
              aria-pressed={consoleOpen}
              disabled={focusMode}
              onClick={toggleConsole}
              className={panelButtonStyle(consoleOpen)}
            >
              <PanelBottom className="size-4" />
            </button>

            {/* Focus mode */}

            <button
              type="button"
              title={focusMode ? "Exit focus mode (Esc)" : "Enter focus mode"}
              aria-label="Toggle canvas focus mode"
              aria-pressed={focusMode}
              onClick={() => setFocusMode((current) => !current)}
              className={panelButtonStyle(focusMode)}
            >
              {focusMode ? (
                <Minimize className="size-4" />
              ) : (
                <Maximize className="size-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Simulation progress remains visible */}

      <ProjectBar />
      <SimulationTools />
      <SimulationProgress />

      {/* Live metrics */}

      <div hidden={focusMode} className="shrink-0">
        <SimulationMetrics />
      </div>

      {/* Main workspace */}

      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {/* Component panel */}

        <aside
          hidden={!leftPanelOpen}
          inert={active}
          aria-label="Infrastructure components"
          style={{
            width: compact
              ? Math.min(preferences.leftWidth, bounds.width * 0.85)
              : leftWidth,
          }}
          className={`min-h-0 shrink-0 overflow-y-auto border-r border-border bg-card ${
            compact ? "absolute inset-y-0 left-0 z-20 shadow-xl" : ""
          }`}
        >
          <ComponentPanel />
        </aside>

        {/* Left resize handle */}

        {!compact && leftPanelOpen && (
          <ResizeHandle
            direction="left"
            size={leftWidth}
            min={MIN_LEFT_WIDTH}
            max={maxLeftWidth}
            defaultSize={DEFAULT_LEFT_WIDTH}
            label="Resize component panel"
            onResize={(width) =>
              setPreferences((current) => ({
                ...current,
                leftWidth: width,
              }))
            }
          />
        )}

        {/* Interactive infrastructure canvas */}

        <section className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
          <SystemCanvas />

          {focusMode && (
            <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-md border border-border bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm">
              Focus mode · Press Esc to exit
            </div>
          )}
        </section>

        {/* Right resize handle */}

        {!compact && rightPanelOpen && (
          <ResizeHandle
            direction="right"
            size={rightWidth}
            min={MIN_RIGHT_WIDTH}
            max={maxRightWidth}
            defaultSize={DEFAULT_RIGHT_WIDTH}
            label="Resize properties panel"
            onResize={(width) =>
              setPreferences((current) => ({
                ...current,
                rightWidth: width,
              }))
            }
          />
        )}

        {/* Properties panel */}

        <aside
          hidden={!rightPanelOpen}
          aria-label="Component properties"
          style={{
            width: compact
              ? Math.min(preferences.rightWidth, bounds.width * 0.85)
              : rightWidth,
          }}
          className={`min-h-0 shrink-0 overflow-y-auto border-l border-border bg-card ${
            compact ? "absolute inset-y-0 right-0 z-20 shadow-xl" : ""
          }`}
        >
          <PropertiesPanel />
        </aside>
      </div>

      {/* Simulation notice */}

      {active && !focusMode && (
        <div className="shrink-0 border-t border-border bg-muted/50 px-4 py-1.5 text-xs text-muted-foreground">
          Simulation active. You can zoom, pan and inspect live metrics. Stop or
          reset to edit components.
        </div>
      )}

      {/* Console resize handle */}

      {consoleOpen && (
        <ResizeHandle
          direction="bottom"
          size={consoleHeight}
          min={MIN_CONSOLE_HEIGHT}
          max={maxConsoleHeight}
          defaultSize={DEFAULT_CONSOLE_HEIGHT}
          label="Resize simulation console"
          onResize={(height) =>
            setPreferences((current) => ({
              ...current,
              consoleHeight: height,
            }))
          }
        />
      )}

      {/* Simulation console */}

      <section
        hidden={!consoleOpen}
        aria-label="Simulation console"
        style={{
          height: consoleHeight,
          maxHeight: "40%",
        }}
        className="min-h-0 shrink-0 overflow-hidden border-t border-border bg-card"
      >
        <SimulationConsole />
      </section>
    </div>
  );
}
