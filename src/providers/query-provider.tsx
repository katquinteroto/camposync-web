"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { shouldRetryApiError } from "@/lib/api/errors";

function retryRead(failureCount: number, error: unknown): boolean {
  return shouldRetryApiError(error) && failureCount < 2;
}

function readRetryDelay(attempt: number): number {
  return Math.min(1000 * 2 ** attempt, 8000);
}

// Lecturas en red lenta: dos reintentos como máximo, solo si falló la red y no fue un timeout.
// El primero espera 1s y el segundo 2s. Los datos siguen válidos un minuto y se conservan media hora.
// Al volver la red se revalidan; cambiar de ventana no dispara otra consulta.
export const slowReadOptions = {
  staleTime: 60_000,
  gcTime: 30 * 60_000,
  retry: retryRead,
  retryDelay: readRetryDelay,
  refetchOnWindowFocus: false,
  refetchOnReconnect: true,
  networkMode: "offlineFirst" as const,
};

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: slowReadOptions,
      mutations: {
        retry: false,
        networkMode: "online",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return createQueryClient();
  browserQueryClient ??= createQueryClient();
  return browserQueryClient;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
