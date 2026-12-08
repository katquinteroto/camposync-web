"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { AllocationsSection } from "./allocations-section";
import { AnimalsSection } from "./animals-section";
import { CatalogsSection } from "./catalogs-section";
import { EventsSection } from "./events-section";
import { UnitsSection } from "./units-section";

const SECTIONS = [
  { id: "catalogos", label: "Catálogos" },
  { id: "unidades", label: "Unidades" },
  { id: "animales", label: "Animales" },
  { id: "eventos", label: "Eventos" },
  { id: "costos", label: "Prorrateo" },
] as const;

export function OperationsPanel() {
  return (
    <WorkspacePanel
      title="Operaciones"
      description="Catálogos, unidades, animales, eventos y prorrateo de la finca activa. Cada sección consulta solo cuando la abres."
      sessionId="operations-session"
      navLabel="Secciones de operaciones"
      basePath="/operations"
      sections={SECTIONS}
      renderSection={(section, ready, farmId) => (
        <>
          {section === "catalogos" ? <CatalogsSection ready={ready} farmId={farmId} /> : null}
          {section === "unidades" ? <UnitsSection ready={ready} farmId={farmId} /> : null}
          {section === "animales" ? <AnimalsSection ready={ready} farmId={farmId} /> : null}
          {section === "eventos" ? <EventsSection ready={ready} farmId={farmId} /> : null}
          {section === "costos" ? <AllocationsSection ready={ready} farmId={farmId} /> : null}
        </>
      )}
    />
  );
}
