"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { readApiActivity, subscribeApiActivity, type ApiActivity } from "@/lib/api/status";
import { shellCopy } from "@/lib/copy/shell";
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
    <div className="min-h-dvh bg-cs-bg-main text-cs-text-primary">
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
      ? shellCopy.checkingConnection
      : online
        ? shellCopy.online
        : shellCopy.offline;

  return (
    <p
      role="status"
      className={`rounded-lg border bg-cs-bg-surface px-3 py-3 text-sm ${
        online === null
          ? "border-cs-text-primary/20"
          : online
            ? "border-cs-accent"
            : "border-cs-secondary"
      }`}
    >
      {message}
    </p>
  );
}

function ApiNotice({ activity }: { activity: ApiActivity }) {
  const message = describeActivity(activity);
  return (
    <p
      className={`mt-3 rounded-lg border bg-cs-bg-surface px-3 py-3 text-sm ${
        activity.state === "ok"
          ? "border-cs-primary"
          : activity.state === "error"
            ? "border-cs-secondary"
            : activity.state === "pending"
              ? "border-cs-accent"
              : "border-cs-text-primary/20"
      }`}
      role="status"
      aria-live="polite"
    >
      {message}
    </p>
  );
}

function describeActivity(activity: ApiActivity): string {
  if (activity.state === "idle") return shellCopy.apiIdle;
  if (activity.state === "pending") return shellCopy.apiPending;
  if (activity.state === "ok") return shellCopy.apiOk(activity.status);
  const label =
    activity.kind === "unauthorized"
      ? "401"
      : activity.kind === "forbidden"
        ? "403"
        : activity.kind === "conflict"
          ? "409"
          : activity.status > 0
            ? String(activity.status)
            : shellCopy.networkLabel;
  return shellCopy.apiError(label, activity.detail);
}
