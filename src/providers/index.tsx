"use client";

import type { ReactNode } from "react";
import { QueryProvider, SessionQueryCache } from "./query-provider";
import { SessionProvider } from "./session-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <SessionProvider>
        <SessionQueryCache>{children}</SessionQueryCache>
      </SessionProvider>
    </QueryProvider>
  );
}

export { useSession } from "./session-provider";
