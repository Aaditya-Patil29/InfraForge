import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  saveProject,
  loadProject,
  listProjects,
  deleteProject,
  saveDraft,
  download,
} from "../../storage/project.repository";
import { parseProject } from "../../storage/storage.types";
import type { ProjectDocument } from "../../storage/storage.types";
interface Props {
  document: ProjectDocument;
  onLoad: (project: ProjectDocument) => void;
  disabled?: boolean;
}
export default function ProjectControls({
  document,
  onLoad,
  disabled = false,
}: Props) {
  const [name, setName] = useState(document.name);
  const [selected, setSelected] = useState("");
  const [names, setNames] = useState(() => {
    try {
      return listProjects(document.kind);
    } catch {
      return [];
    }
  });
  const locked = useRef(disabled);
  useEffect(() => {
    locked.current = disabled;
  }, [disabled]);
  const input = useRef<HTMLInputElement>(null);
  const errorShown = useRef(false);
  const current = { ...document, name: name.trim() || "Untitled" };
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        saveDraft({ ...document, name: name.trim() || "Untitled" });
        errorShown.current = false;
      } catch {
        if (!errorShown.current)
          toast.error("Auto-save failed. Export your project to keep a copy.");
        errorShown.current = true;
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [document, name]);
  function action(callback: () => void) {
    try {
      callback();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Storage is unavailable.",
      );
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <input
        aria-label="Project name"
        maxLength={80}
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="field w-36"
      />
      <button
        className="tool"
        onClick={() =>
          action(() => {
            saveProject(current);
            setNames(listProjects(document.kind));
            toast.success("Project saved in this browser");
          })
        }
      >
        Save
      </button>
      <select
        aria-label="Saved projects"
        className="field max-w-36"
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
      >
        <option value="">Saved projects</option>
        {names.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      <button
        className="tool"
        disabled={disabled || !selected}
        onClick={() =>
          action(() => {
            const value = loadProject(document.kind, selected);
            onLoad(value);
            setName(value.name);
          })
        }
      >
        Load
      </button>
      <button
        className="tool"
        disabled={!selected}
        onClick={() =>
          action(() => {
            if (!confirm(`Delete saved project "${selected}"?`)) return;
            deleteProject(document.kind, selected);
            setSelected("");
            setNames(listProjects(document.kind));
          })
        }
      >
        Delete saved
      </button>
      <button
        className="tool"
        onClick={() =>
          download(
            JSON.stringify(current, null, 2),
            `${current.name.replace(/[^a-z0-9_-]/gi, "-")}.json`,
          )
        }
      >
        Export
      </button>
      <button
        className="tool"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        Import
      </button>
      <input
        type="file"
        ref={input}
        accept=".json,application/json"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            if (file.size > 2000000) throw new Error("File exceeds 2 MB.");
            const value = parseProject(await file.text(), document.kind);
            if (locked.current)
              throw new Error("Stop the simulation before importing.");
            onLoad(value);
            setName(value.name);
            toast.success("Project imported");
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Invalid project file",
            );
          }
        }}
      />
    </div>
  );
}
