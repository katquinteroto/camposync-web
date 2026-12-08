import type { Metadata } from "next";
import { Suspense } from "react";
import { FinancePanel } from "@/components/finance/finance-panel";
import { shellCopy } from "@/lib/copy/shell";

export const metadata: Metadata = {
  title: shellCopy.finance,
};

export default function FinancePage() {
  return (
    <Suspense fallback={<p>{shellCopy.preparingFinance}</p>}>
      <FinancePanel />
    </Suspense>
  );
}
