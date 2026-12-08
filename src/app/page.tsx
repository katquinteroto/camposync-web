import { Suspense } from "react";
import { PanelSummary } from "@/components/panel-summary";
import { shellCopy } from "@/lib/copy/shell";

export default function HomePage() {
  return (
    <Suspense fallback={<p>{shellCopy.preparingHome}</p>}>
      <PanelSummary />
    </Suspense>
  );
}
