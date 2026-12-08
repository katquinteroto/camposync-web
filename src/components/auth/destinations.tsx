"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { authCopy } from "@/lib/copy/auth";
import { storedReturn } from "@/lib/return-path";

function subscribeReturn(onStoreChange: () => void) {
  window.addEventListener("focus", onStoreChange);
  return () => window.removeEventListener("focus", onStoreChange);
}

export function AuthDestinations() {
  const back = useSyncExternalStore(subscribeReturn, storedReturn, () => null);

  return (
    <p className="flex flex-wrap gap-3">
      <Link href="/" prefetch={false} scroll={false} className="underline">
        {authCopy.goHome}
      </Link>
      {back && back !== "/" ? (
        <Link href={back} prefetch={false} scroll={false} className="underline break-all">
          {authCopy.goBack}
        </Link>
      ) : null}
    </p>
  );
}
