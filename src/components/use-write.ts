"use client";

import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { useRef } from "react";
import { createIdempotencyKey } from "@/lib/api/headers";

export function useWrite<TBody, TData>(
  run: (body: TBody, idempotencyKey: string) => Promise<TData>,
): UseMutationResult<TData, Error, TBody> {
  const keyRef = useRef<string | null>(null);
  return useMutation({
    mutationFn: (body: TBody) => {
      // Una sola clave por envío. Los reintentos de red reutilizan esta misma clave.
      keyRef.current ??= createIdempotencyKey();
      return run(body, keyRef.current);
    },
    onSettled: () => {
      keyRef.current = null;
    },
  });
}
