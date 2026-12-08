import type { Metadata } from "next";
import { Suspense } from "react";
import { SyncPanel } from "@/components/sync/sync-panel";

export const metadata: Metadata = {
  title: "Sincronización",
};

export default function SyncPage() {
  return (
    <Suspense fallback={<p>Preparando sincronización.</p>}>
      <SyncPanel />
    </Suspense>
  );
}
