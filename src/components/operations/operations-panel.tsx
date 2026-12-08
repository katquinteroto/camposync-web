"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { shellCopy } from "@/lib/copy/shell";
import { AllocationsSection } from "./allocations-section";
import { AnimalsSection } from "./animals-section";
import { CatalogsSection } from "./catalogs-section";
import { EventsSection } from "./events-section";
import { UnitsSection } from "./units-section";

const SECTIONS = [
  { id: "catalogos", label: shellCopy.catalogs },
  { id: "unidades", label: shellCopy.units },
  { id: "animales", label: shellCopy.animals },
  { id: "eventos", label: shellCopy.fieldEvents },
  { id: "costos", label: shellCopy.allocations },
] as const;

export function OperationsPanel() {
  return (
    <WorkspacePanel
      title={shellCopy.operations}
      description={shellCopy.operationsDescription}
      sessionId="operations-session"
      navLabel={shellCopy.operationsNav}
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
