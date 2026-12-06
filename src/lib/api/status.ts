import type { ApiErrorKind } from "./errors";

export type ApiActivity =
  | { state: "idle" }
  | { state: "pending" }
  | { state: "ok"; status: number }
  | { state: "error"; status: number; kind: ApiErrorKind; detail: string };

const listeners = new Set<() => void>();
let current: ApiActivity = { state: "idle" };

export function readApiActivity(): ApiActivity {
  return current;
}

export function reportApiActivity(next: ApiActivity): void {
  current = next;
  for (const listener of listeners) listener();
}

export function subscribeApiActivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
