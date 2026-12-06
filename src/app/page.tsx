import { Suspense } from "react";
import { PanelSummary } from "@/components/panel-summary";

export default function HomePage() {
  return (
    <Suspense fallback={<p>Preparando el panel.</p>}>
      <PanelSummary />
    </Suspense>
  );
}
