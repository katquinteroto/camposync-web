import type { Metadata } from "next";
import { Suspense } from "react";
import { SyncPanel } from "@/components/sync/sync-panel";
import { shellCopy } from "@/lib/copy/shell";

export const metadata: Metadata = {
  title: shellCopy.sync,
};

export default function SyncPage() {
  return (
    <Suspense fallback={<p>{shellCopy.preparingSync}</p>}>
      <SyncPanel />
    </Suspense>
  );
}
