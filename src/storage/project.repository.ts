import { parseProject } from "./storage.types";
import type { ProjectDocument } from "./storage.types";
const PREFIX = "infraforge-project-v1:";
export function saveProject(project: ProjectDocument): void {
  const text = JSON.stringify(project);
  parseProject(text, project.kind);
  localStorage.setItem(PREFIX + project.kind + ":" + project.name, text);
}
export function listProjects(kind: ProjectDocument["kind"]): string[] {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX + kind + ":"))
    .map((k) => k.slice((PREFIX + kind + ":").length))
    .sort();
}
export function loadProject(
  kind: ProjectDocument["kind"],
  name: string,
): ProjectDocument {
  const text = localStorage.getItem(PREFIX + kind + ":" + name);
  if (!text) throw new Error("Saved project was not found.");
  return parseProject(text, kind);
}
export function deleteProject(
  kind: ProjectDocument["kind"],
  name: string,
): void {
  localStorage.removeItem(PREFIX + kind + ":" + name);
}
export function saveDraft(project: ProjectDocument): void {
  localStorage.setItem(
    "infraforge-draft-" + project.kind,
    JSON.stringify(project),
  );
}
export function loadDraft(
  kind: ProjectDocument["kind"],
): ProjectDocument | null {
  try {
    const text = localStorage.getItem("infraforge-draft-" + kind);
    return text ? parseProject(text, kind) : null;
  } catch {
    return null;
  }
}
export function download(
  content: string,
  name: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
