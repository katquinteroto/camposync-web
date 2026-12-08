"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { shellCopy } from "@/lib/copy/shell";
import { ControlSection } from "./control-section";
import { ContractsSection } from "./contracts-section";
import { FarmsSection } from "./farms-section";
import { RolesSection } from "./roles-section";

const SECTIONS = [
  { id: "fincas", label: shellCopy.farms },
  { id: "roles", label: shellCopy.roles },
  { id: "contratos", label: shellCopy.contracts },
  { id: "control", label: shellCopy.control },
] as const;

export function GovernancePanel() {
  return (
    <WorkspacePanel
      title={shellCopy.governance}
      description={shellCopy.governanceDescription}
      sessionId="governance-session"
      navLabel={shellCopy.governanceNav}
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
