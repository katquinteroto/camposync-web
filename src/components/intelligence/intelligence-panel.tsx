"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { AlertsSection } from "./alerts-section";
import { RulesSection } from "./rules-section";
import { TasksSection } from "./tasks-section";

const SECTIONS = [
  { id: "alertas", label: "Alertas" },
  { id: "tareas", label: "Tareas" },
  { id: "reglas", label: "Reglas" },
] as const;

export function IntelligencePanel() {
  return (
    <WorkspacePanel
      title="Inteligencia"
      description="Alertas ya registradas, tareas de campo y configuración de reglas. Esta pantalla no calcula las reglas. Cada sección consulta solo cuando la abres."
      sessionId="intelligence-session"
      navLabel="Secciones de inteligencia"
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
