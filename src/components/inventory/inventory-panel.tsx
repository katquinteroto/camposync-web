"use client";

import { WorkspacePanel } from "@/components/workspace-panel";
import { CatalogSection } from "./catalog-section";
import { KardexSection } from "./kardex-section";
import { PurchasesSection } from "./purchases-section";
import { StockSection } from "./stock-section";

const SECTIONS = [
  { id: "catalogos", label: "Catálogos" },
  { id: "existencias", label: "Existencias" },
  { id: "compras", label: "Compras y abonos" },
  { id: "kardex", label: "Egresos y kárdex" },
] as const;

export function InventoryPanel() {
  return (
    <WorkspacePanel
      title="Inventario"
      description="Bodega, existencias, compras y kárdex de la finca activa. Cada sección consulta solo cuando la abres y hace falta un dato."
      sessionId="inventory-session"
      navLabel="Secciones de inventario"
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
