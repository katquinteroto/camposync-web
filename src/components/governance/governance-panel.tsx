"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { ControlSection } from "./control-section";
import { ContractsSection } from "./contracts-section";
import { FarmsSection } from "./farms-section";
import { RolesSection } from "./roles-section";

const SECTIONS = [
  { id: "fincas", label: "Fincas" },
  { id: "roles", label: "Roles y permisos" },
  { id: "contratos", label: "Contratos y tarifas" },
  { id: "control", label: "Aprobación, auditoría y conflictos" },
] as const;

export function GovernancePanel() {
  return (
    <WorkspacePanel
      title="Gobernanza"
      description="Fincas, roles, contratos, aprobación y conflictos de la finca activa. Cada sección consulta solo cuando la abres."
      sessionId="governance-session"
      navLabel="Secciones de gobernanza"
      basePath="/governance"
      sections={SECTIONS}
      renderSection={(section, ready, farmId) => (
        <>
          {section === "fincas" ? <FarmsSection ready={ready} farmId={farmId} /> : null}
          {section === "roles" ? <RolesSection ready={ready} farmId={farmId} /> : null}
          {section === "contratos" ? <ContractsSection ready={ready} farmId={farmId} /> : null}
          {section === "control" ? <ControlSection ready={ready} farmId={farmId} /> : null}
        </>
      )}
    />
  );
}
