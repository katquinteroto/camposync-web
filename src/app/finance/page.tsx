import type { Metadata } from "next";
import { Suspense } from "react";
import { FinancePanel } from "@/components/finance/finance-panel";

export const metadata: Metadata = {
  title: "Finanzas",
};

export default function FinancePage() {
  return (
    <Suspense fallback={<p>Preparando finanzas.</p>}>
      <FinancePanel />
    </Suspense>
  );
}
