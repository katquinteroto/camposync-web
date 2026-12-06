"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { readSession, subscribeSession, type Session } from "@/lib/api/session";
import { Navigation } from "./navigation";

function subscribeOnline(onStoreChange: () => void) {
  window.addEventListener("online", onStoreChange);
  window.addEventListener("offline", onStoreChange);
  return () => {
    window.removeEventListener("online", onStoreChange);
    window.removeEventListener("offline", onStoreChange);
  };
}

function readOnline(): boolean | null {
  return navigator.onLine;
}

function readOnlineOnServer(): boolean | null {
  return null;
}

function readSessionOnServer(): Session | null {
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const online = useSyncExternalStore(subscribeOnline, readOnline, readOnlineOnServer);
  const session = useSyncExternalStore(subscribeSession, readSession, readSessionOnServer);

  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900">
      <div className="mx-auto grid max-w-5xl gap-4 p-4 md:grid-cols-[16rem_1fr]">
        <Navigation />
        <div className="min-w-0">
          <ConnectionNotice online={online} />
          <SessionNotice session={session} />
          <main className="mt-4">{children}</main>
        </div>
      </div>
    </div>
  );
}

function ConnectionNotice({ online }: { online: boolean | null }) {
  const message =
    online === null
      ? "Comprobando la conexión."
      : online
        ? "Con conexión. Cada módulo pide datos solo cuando lo abres."
        : "Sin conexión. El menú sigue disponible. Los datos esperan a la red.";

  return (
    <p
      role="status"
      className="rounded-lg border border-stone-300 bg-white px-3 py-3 text-sm"
    >
      {message}
    </p>
  );
}

function SessionNotice({ session }: { session: Session | null }) {
  return (
    <p className="mt-3 rounded-lg border border-stone-300 bg-white px-3 py-3 text-sm">
      {session
        ? `Sesión activa. Finca ${session.farmId}.`
        : "Sin sesión. Entra cuando haya conexión para trabajar en la finca."}
    </p>
  );
}
