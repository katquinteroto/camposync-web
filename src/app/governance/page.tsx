import type { Metadata } from "next";
import { Suspense } from "react";
import { GovernancePanel } from "@/components/governance/governance-panel";

export const metadata: Metadata = {
  title: "Gobernanza",
};

export default function GovernancePage() {
  return (
    <Suspense fallback={<p>Preparando gobernanza.</p>}>
      <GovernancePanel />
    </Suspense>
  );
}
