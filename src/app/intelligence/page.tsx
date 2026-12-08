import type { Metadata } from "next";
import { Suspense } from "react";
import { IntelligencePanel } from "@/components/intelligence/intelligence-panel";

export const metadata: Metadata = {
  title: "Inteligencia",
};

export default function IntelligencePage() {
  return (
    <Suspense fallback={<p>Preparando inteligencia.</p>}>
      <IntelligencePanel />
    </Suspense>
  );
}
