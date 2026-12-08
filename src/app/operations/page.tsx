import type { Metadata } from "next";
import { Suspense } from "react";
import { OperationsPanel } from "@/components/operations/operations-panel";
import { shellCopy } from "@/lib/copy/shell";

export const metadata: Metadata = {
  title: shellCopy.operations,
};

export default function OperationsPage() {
  return (
    <Suspense fallback={<p>{shellCopy.preparingOperations}</p>}>
      <OperationsPanel />
    </Suspense>
  );
}
