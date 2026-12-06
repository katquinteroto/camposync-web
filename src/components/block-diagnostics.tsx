"use client";

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { isApiError } from "@/lib/api/errors";
import { readHealth, readReady, readRoles } from "@/lib/api/diagnostics";
import { publicEnv } from "@/lib/env";
import { useSession } from "@/providers";

function subscribeMounted() {
  return () => undefined;
}

export function BlockDiagnostics() {
  const mounted = useSyncExternalStore(subscribeMounted, () => true, () => false);
  const { session } = useSession();
  const canCheckSession = Boolean(session?.accessToken && session.farmId);

  const health = useQuery({
    queryKey: ["block1", "health"],
    queryFn: ({ signal }) => readHealth(signal),
    enabled: mounted,
  });
  const ready = useQuery({
    queryKey: ["block1", "ready"],
    queryFn: ({ signal }) => readReady(signal),
    enabled: mounted && health.isSuccess,
  });
  const roles = useQuery({
    queryKey: ["block1", "roles", session?.farmId ?? ""],
    queryFn: ({ signal }) => readRoles(signal),
    enabled: mounted && canCheckSession,
  });

  return (
    <section className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Bloque 1</h1>
        <p className="mt-2 text-base">
          Base, sesión y finca activa. El menú no descarga los módulos hasta que los abres.
        </p>
      </header>
      <dl
        className="grid gap-2 rounded-lg border border-stone-300 bg-white p-3 text-sm"
        role="status"
        aria-live="polite"
      >
        <div>
          <dt className="font-semibold">Entorno</dt>
          <dd>{publicEnv.appEnv}</dd>
        </div>
        <div>
          <dt className="font-semibold">API</dt>
          <dd className="break-all">{publicEnv.apiBaseUrl}</dd>
        </div>
        <div>
          <dt className="font-semibold">Salud</dt>
          <dd>{describeQuery(health, (data) => `GET /health respondió ${data.status}.`)}</dd>
        </div>
        <div>
          <dt className="font-semibold">Disponibilidad</dt>
          <dd>
            {health.isSuccess
              ? describeQuery(
                  ready,
                  (data) =>
                    `GET /ready: ${data.status}. Postgres ${data.postgres}. Redis ${data.redis}.`,
                )
              : "En espera de /health."}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Sesión</dt>
          <dd>
            {canCheckSession
              ? describeQuery(
                  roles,
                  (data) =>
                    `GET /governance/roles aceptó la finca. Catálogo ${data.catalog}. Asignaciones ${data.assignments}.`,
                )
              : "Falta el token o la finca para consultar gobernanza."}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={() => {
          void health.refetch();
          void ready.refetch();
          if (canCheckSession) void roles.refetch();
        }}
        className="w-fit rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
      >
        Reintentar diagnóstico
      </button>
    </section>
  );
}

function describeQuery<T>(
  query: {
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    data: T | undefined;
  },
  success: (data: T) => string,
): string {
  if (query.isLoading) return "Consultando…";
  if (query.isError) return errorText(query.error);
  if (query.data === undefined) return "Sin respuesta.";
  return success(query.data);
}

function errorText(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 401) return `401. ${error.detail}`;
    if (error.status === 403) return `403. ${error.detail}`;
    if (error.status === 409) return `409. ${error.detail}`;
    if (error.timedOut) return error.detail;
    if (error.kind === "network") return error.detail;
    return error.status > 0 ? `${error.status}. ${error.detail}` : error.detail;
  }
  if (error instanceof Error) return error.message;
  return "No se pudo leer la respuesta del API.";
}
