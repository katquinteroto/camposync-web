import type { Metadata } from "next";
import { Suspense } from "react";
import { GovernancePanel } from "@/components/governance/governance-panel";
import { shellCopy } from "@/lib/copy/shell";

export const metadata: Metadata = {
  title: shellCopy.governance,
};

export default function GovernancePage() {
  return (
    <Suspense fallback={<p>{shellCopy.preparingGovernance}</p>}>
      <GovernancePanel />
    </Suspense>
  );
}
