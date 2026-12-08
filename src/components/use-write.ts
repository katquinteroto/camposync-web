"use client";

import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { useRef } from "react";
import { createIdempotencyKey } from "@/lib/api/headers";

function operationFingerprint(value: unknown): string {
  const json = JSON.stringify(value, (_key, nested) => {
    if (!nested || typeof nested !== "object" || Array.isArray(nested)) return nested;
    const record = nested as Record<string, unknown>;
    return Object.keys(record)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        if (record[key] !== undefined) acc[key] = record[key];
        return acc;
      }, {});
  });
  return json ?? "null";
}

export function useWrite<TBody, TData>(
  run: (body: TBody, idempotencyKey: string) => Promise<TData>,
): UseMutationResult<TData, Error, TBody> {
  const keyRef = useRef<string | null>(null);
  const bodyRef = useRef<string | null>(null);
  const flightRef = useRef<Promise<TData> | null>(null);

  const mutation = useMutation<TData, Error, TBody>({
    retry: false,
    networkMode: "online",
    mutationFn: (body) => {
      keyRef.current ??= createIdempotencyKey();
      bodyRef.current ??= operationFingerprint(body);
      return run(body, keyRef.current);
    },
    onSuccess: () => {
      keyRef.current = null;
      bodyRef.current = null;
    },
  });

  const mutateAsync: typeof mutation.mutateAsync = (...args) => {
    const current = flightRef.current;
    if (current) return current;

    const body = args[0] as TBody;
    const options = args[1];
    const nextBody = operationFingerprint(body);
    if (!keyRef.current || bodyRef.current !== nextBody) {
      keyRef.current = createIdempotencyKey();
      bodyRef.current = nextBody;
    }

    const flight = mutation.mutateAsync(body, {
      ...options,
      onSettled: (data, error, variables, onMutateResult, context) => {
        flightRef.current = null;
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
    });
    flightRef.current = flight;
    return flight;
  };

  const mutate: typeof mutation.mutate = (...args) => {
    void mutateAsync(...args).catch(() => undefined);
  };

  return { ...mutation, mutate, mutateAsync };
}
