"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { readApiActivity, subscribeApiActivity, type ApiActivity } from "@/lib/api/status";
import { Navigation } from "./navigation";
import { SessionControls } from "./session-controls";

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

const idleActivity: ApiActivity = { state: "idle" };

function readActivityOnServer(): ApiActivity {
  return idleActivity;
}

export function AppShell({ children }: { children: ReactNode }) {
  const online = useSyncExternalStore(subscribeOnline, readOnline, readOnlineOnServer);
  const activity = useSyncExternalStore(subscribeApiActivity, readApiActivity, readActivityOnServer);

  return (
    <div className="min-h-dvh bg-stone-50 text-stone-900">
      <div className="mx-auto grid max-w-5xl gap-4 p-4 md:grid-cols-[16rem_1fr]">
        <Navigation />
        <div className="min-w-0">
          <ConnectionNotice online={online} />
          <ApiNotice activity={activity} />
          <div className="mt-3">
            <SessionControls />
          </div>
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
        ? "Con conexión. Los módulos se piden al abrirlos."
        : "Sin conexión. El menú sigue disponible. Los datos esperan a la red.";

  return (
    <p role="status" className="rounded-lg border border-stone-300 bg-white px-3 py-3 text-sm">
      {message}
    </p>
  );
}

function ApiNotice({ activity }: { activity: ApiActivity }) {
  const message = describeActivity(activity);
  return (
    <p
      className="mt-3 rounded-lg border border-stone-300 bg-white px-3 py-3 text-sm"
      role="status"
      aria-live="polite"
    >
      {message}
    </p>
  );
}

function describeActivity(activity: ApiActivity): string {
  if (activity.state === "idle") return "API: sin consultas en esta pantalla.";
  if (activity.state === "pending") return "API: consultando…";
  if (activity.state === "ok") return `API: respondió ${activity.status}.`;
  const label =
    activity.kind === "unauthorized"
      ? "401"
      : activity.kind === "forbidden"
        ? "403"
        : activity.kind === "conflict"
          ? "409"
          : activity.status > 0
            ? String(activity.status)
            : "red";
  return `API ${label}: ${activity.detail}`;
}
