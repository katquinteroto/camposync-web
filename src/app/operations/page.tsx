import type { Metadata } from "next";
import { Suspense } from "react";
import { OperationsPanel } from "@/components/operations/operations-panel";

export const metadata: Metadata = {
  title: "Operaciones",
};

export default function OperationsPage() {
  return (
    <Suspense fallback={<p>Preparando operaciones.</p>}>
      <OperationsPanel />
    </Suspense>
  );
}
