"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { shellCopy } from "@/lib/copy/shell";
import {
  clearSession,
  readSession,
  subscribeSession,
  updateSession,
  type Session,
} from "@/lib/api/session";

type SessionContextValue = {
  session: Session | null;
  setAccessToken: (token: string) => void;
  setFarmId: (farmId: string) => void;
  clearSession: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribeSession, readSession, () => null);
  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      setAccessToken: (token) => {
        updateSession({ accessToken: token });
      },
      setFarmId: (farmId) => {
        updateSession({ farmId });
      },
      clearSession,
    }),
    [session],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error(shellCopy.sessionOutsideProvider);
  return value;
}
