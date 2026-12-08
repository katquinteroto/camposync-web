"use client";

import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, type ReactNode } from "react";
import { shouldRetryApiError } from "@/lib/api/errors";
import { useSession } from "@/providers/session-provider";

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

// Al cerrar sesión, cambiar el token o cambiar la finca se descartan las lecturas en caché.
// Cada consulta sigue aislada por farmId en su clave. El token no entra en esa clave ni en la pantalla.
export function SessionQueryCache({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useSession().session;
  const token = session?.accessToken ?? null;
  const farmId = session?.farmId ?? "";
  const seen = useRef<{ token: string; farmId: string } | null>(null);

  useEffect(() => {
    const next = { token: tokenMark(token), farmId };
    const previous = seen.current;
    seen.current = next;
    if (!previous) return;
    if (previous.token === next.token && previous.farmId === next.farmId) return;
    queryClient.removeQueries();
  }, [token, farmId, queryClient]);

  return children;
}

function tokenMark(token: string | null): string {
  if (!token) return "";
  let hash = 2166136261;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${token.length}:${hash >>> 0}`;
}
