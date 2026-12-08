import type { Metadata } from "next";
import { Suspense } from "react";
import { InventoryPanel } from "@/components/inventory/inventory-panel";

export const metadata: Metadata = {
  title: "Inventario",
};

export default function InventoryPage() {
  return (
    <Suspense fallback={<p>Preparando inventario.</p>}>
      <InventoryPanel />
    </Suspense>
  );
}
