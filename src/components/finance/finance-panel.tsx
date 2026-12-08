"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { shellCopy } from "@/lib/copy/shell";
import { AccountsSection } from "./accounts-section";
import { DisbursementsSection } from "./disbursements-section";
import { MovementsSection } from "./movements-section";
import { TransfersSection } from "./transfers-section";

const SECTIONS = [
  { id: "cuentas", label: shellCopy.accounts },
  { id: "movimientos", label: shellCopy.movements },
  { id: "transferencias", label: shellCopy.transfers },
  { id: "desembolsos", label: shellCopy.disbursements },
] as const;

export function FinancePanel() {
  return (
    <WorkspacePanel
      title={shellCopy.finance}
      description={shellCopy.financeDescription}
      sessionId="finance-session"
      navLabel={shellCopy.financeNav}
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
