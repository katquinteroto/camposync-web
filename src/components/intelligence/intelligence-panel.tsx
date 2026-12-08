"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { shellCopy } from "@/lib/copy/shell";
import { AlertsSection } from "./alerts-section";
import { RulesSection } from "./rules-section";
import { TasksSection } from "./tasks-section";

const SECTIONS = [
  { id: "alertas", label: shellCopy.alerts },
  { id: "tareas", label: shellCopy.tasks },
  { id: "reglas", label: shellCopy.rules },
] as const;

export function IntelligencePanel() {
  return (
    <WorkspacePanel
      title={shellCopy.intelligence}
      description={shellCopy.intelligenceDescription}
      sessionId="intelligence-session"
      navLabel={shellCopy.intelligenceNav}
      basePath="/intelligence"
      sections={SECTIONS}
      renderSection={(section, ready, farmId) => (
        <>
          {section === "alertas" ? <AlertsSection ready={ready} farmId={farmId} /> : null}
          {section === "tareas" ? <TasksSection ready={ready} farmId={farmId} /> : null}
          {section === "reglas" ? <RulesSection ready={ready} farmId={farmId} /> : null}
        </>
      )}
    />
  );
}
