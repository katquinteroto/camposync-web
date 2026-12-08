"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { AccountsSection } from "./accounts-section";
import { DisbursementsSection } from "./disbursements-section";
import { MovementsSection } from "./movements-section";
import { TransfersSection } from "./transfers-section";

const SECTIONS = [
  { id: "cuentas", label: "Cuentas" },
  { id: "movimientos", label: "Movimientos" },
  { id: "transferencias", label: "Transferencias" },
  { id: "desembolsos", label: "Desembolsos" },
] as const;

export function FinancePanel() {
  return (
    <WorkspacePanel
      title="Finanzas"
      description="Cuentas, movimientos, transferencias y desembolsos de la finca activa. Cada sección consulta solo cuando la abres."
      sessionId="finance-session"
      navLabel="Secciones de finanzas"
      basePath="/finance"
      sections={SECTIONS}
      renderSection={(section, ready, farmId) => (
        <>
          {section === "cuentas" ? <AccountsSection ready={ready} farmId={farmId} /> : null}
          {section === "movimientos" ? <MovementsSection ready={ready} farmId={farmId} /> : null}
          {section === "transferencias" ? <TransfersSection ready={ready} farmId={farmId} /> : null}
          {section === "desembolsos" ? <DisbursementsSection ready={ready} farmId={farmId} /> : null}
        </>
      )}
    />
  );
}
