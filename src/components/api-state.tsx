"use client";

import type { ReactNode } from "react";
import { describeApiError } from "@/lib/api/errors";
import { shellCopy } from "@/lib/copy/shell";
import { validation } from "@/lib/copy/validation";

export const inputClass =
  "w-full rounded-md border border-cs-text-primary/20 bg-cs-bg-main px-3 py-2 text-base text-cs-text-primary";
export const primaryButtonClass =
  "w-fit rounded-md bg-cs-primary px-3 py-3 text-sm text-cs-text-primary disabled:opacity-60";
export const secondaryButtonClass =
  "w-fit rounded-md border border-cs-secondary bg-cs-bg-surface px-3 py-3 text-sm text-cs-text-primary disabled:opacity-60";
export const cardClass = "grid gap-2 rounded-lg border border-cs-text-primary/15 bg-cs-bg-surface p-3";

type QueryView = {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  fetchStatus: "fetching" | "paused" | "idle";
  data: unknown;
};

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      {children}
    </label>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="text-sm text-red-800" role="alert">
      {message}
    </p>
  );
}

export function MutationNotice({
  pending,
  paused,
  error,
  success,
}: {
  pending: boolean;
  paused: boolean;
  error: unknown;
  success: string | null;
}) {
  if (paused) {
    return <p role="status">{shellCopy.sendWaiting}</p>;
  }
  if (pending) return <p role="status">{shellCopy.sending}</p>;
  if (error) {
    return (
      <p className="text-sm text-red-800" role="alert">
        {describeApiError(error)}
      </p>
    );
  }
  if (success) return <p role="status">{success}</p>;
  return null;
}

export function QueryState({
  enabled,
  query,
  empty,
  emptyMessage,
  children,
}: {
  enabled: boolean;
  query: QueryView;
  empty: boolean;
  emptyMessage: string;
  children: ReactNode;
}) {
  if (!enabled && !query.isError) {
    return <p role="status">{shellCopy.missingSession}</p>;
  }
  if (query.fetchStatus === "paused" && query.data === undefined) {
    return <p role="status">{shellCopy.readWaiting}</p>;
  }
  if (query.isLoading) return <p role="status">{shellCopy.loading}</p>;
  if (query.isError && query.data === undefined) {
    return (
      <p className="text-sm text-red-800" role="alert">
        {describeApiError(query.error)}
      </p>
    );
  }
  return (
    <>
      {query.isError ? (
        <p className="text-sm text-red-800" role="alert">
          {describeApiError(query.error)}
        </p>
      ) : null}
      {empty ? <p role="status">{emptyMessage}</p> : children}
    </>
  );
}

export function formMessage(error: unknown): string {
  return error instanceof Error ? error.message : validation.formReview;
}
