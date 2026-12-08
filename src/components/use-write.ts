"use client";

import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { useRef } from "react";
import { createIdempotencyKey } from "@/lib/api/headers";
import {
  emptyWriteMemory,
  finishWrite,
  rememberWrite,
  startFlight,
  writeMutationOptions,
} from "@/lib/write-session";

export function useWrite<TBody, TData>(
  run: (body: TBody, idempotencyKey: string) => Promise<TData>,
): UseMutationResult<TData, Error, TBody> {
  const memoryRef = useRef(emptyWriteMemory());
  const flightRef = useRef<Promise<TData> | null>(null);

  const mutation = useMutation<TData, Error, TBody>({
    ...writeMutationOptions,
    mutationFn: (body) => {
      const next = rememberWrite(memoryRef.current, body, createIdempotencyKey);
      memoryRef.current = next.memory;
      return run(body, next.key);
    },
    onSuccess: () => {
      memoryRef.current = finishWrite();
    },
    onSettled: () => {
      flightRef.current = null;
    },
  });

  const mutateAsync: typeof mutation.mutateAsync = (...args) => {
    const claimed = startFlight(flightRef.current, () => {
      const body = args[0] as TBody;
      const options = args[1];
      const next = rememberWrite(memoryRef.current, body, createIdempotencyKey);
      memoryRef.current = next.memory;
      return mutation.mutateAsync(body, {
        ...options,
        onSettled: (data, error, variables, onMutateResult, context) => {
          options?.onSettled?.(data, error, variables, onMutateResult, context);
        },
      });
    });
    flightRef.current = claimed.flight;
    return claimed.flight;
  };

  const mutate: typeof mutation.mutate = (...args) => {
    void mutateAsync(...args).catch(() => undefined);
  };

  return { ...mutation, mutate, mutateAsync };
}
