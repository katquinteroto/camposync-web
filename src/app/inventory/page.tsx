import type { Metadata } from "next";
import { Suspense } from "react";
import { InventoryPanel } from "@/components/inventory/inventory-panel";
import { shellCopy } from "@/lib/copy/shell";

export const metadata: Metadata = {
  title: shellCopy.inventory,
};

export default function InventoryPage() {
  return (
    <Suspense fallback={<p>{shellCopy.preparingInventory}</p>}>
      <InventoryPanel />
    </Suspense>
  );
}
