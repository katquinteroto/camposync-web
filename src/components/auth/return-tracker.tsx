"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { rememberReturn } from "@/lib/return-path";

export function ReturnTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    rememberReturn(pathname, search ? `?${search}` : "");
  }, [pathname, search]);

  return null;
}
