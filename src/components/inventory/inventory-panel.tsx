"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { shellCopy } from "@/lib/copy/shell";
import { CatalogSection } from "./catalog-section";
import { KardexSection } from "./kardex-section";
import { PurchasesSection } from "./purchases-section";
import { StockSection } from "./stock-section";

const SECTIONS = [
  { id: "catalogos", label: shellCopy.catalogs },
  { id: "existencias", label: shellCopy.stock },
  { id: "compras", label: shellCopy.purchases },
  { id: "kardex", label: shellCopy.kardex },
] as const;

export function InventoryPanel() {
  return (
    <WorkspacePanel
      title={shellCopy.inventory}
      description={shellCopy.inventoryDescription}
      sessionId="inventory-session"
      navLabel={shellCopy.inventoryNav}
      basePath="/inventory"
      sections={SECTIONS}
      renderSection={(section, ready, farmId) => (
        <>
          {section === "catalogos" ? <CatalogSection ready={ready} /> : null}
          {section === "existencias" ? <StockSection ready={ready} farmId={farmId} /> : null}
          {section === "compras" ? <PurchasesSection ready={ready} farmId={farmId} /> : null}
          {section === "kardex" ? <KardexSection ready={ready} farmId={farmId} /> : null}
        </>
      )}
    />
  );
}
