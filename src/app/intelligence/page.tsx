import type { Metadata } from "next";
import { Suspense } from "react";
import { IntelligencePanel } from "@/components/intelligence/intelligence-panel";
import { shellCopy } from "@/lib/copy/shell";

export const metadata: Metadata = {
  title: shellCopy.intelligence,
};

export default function IntelligencePage() {
  return (
    <Suspense fallback={<p>{shellCopy.preparingIntelligence}</p>}>
      <IntelligencePanel />
    </Suspense>
  );
}
