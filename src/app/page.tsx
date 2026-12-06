import { Suspense } from "react";
import { BlockDiagnostics } from "@/components/block-diagnostics";

export default function HomePage() {
  return (
    <Suspense fallback={<p>Preparando el diagnóstico.</p>}>
      <BlockDiagnostics />
    </Suspense>
  );
}
