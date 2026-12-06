import { apiRequest } from "./client";

export type HealthReport = {
  status: "ok";
};

export type ReadyReport = {
  status: "ready" | "not_ready";
  postgres: "ok" | "error";
  redis: "ok" | "error";
};

export type RolesReport = {
  catalog: number;
  assignments: number;
};

export async function readHealth(signal?: AbortSignal): Promise<HealthReport> {
  const body = await apiRequest<unknown>({
    path: "/health",
    target: "root",
    signal,
  });
  if (!isHealthReport(body)) {
    throw new Error("La respuesta de /health no coincide con el contrato");
  }
  return body;
}

export async function readReady(signal?: AbortSignal): Promise<ReadyReport> {
  const body = await apiRequest<unknown>({
    path: "/ready",
    target: "root",
    signal,
  });
  if (!isReadyReport(body)) {
    throw new Error("La respuesta de /ready no coincide con el contrato");
  }
  return body;
}

export async function readRoles(signal?: AbortSignal): Promise<RolesReport> {
  const body = await apiRequest<unknown>({
    path: "/governance/roles",
    signal,
  });
  if (!isRolesOverview(body)) {
    throw new Error("La respuesta de /governance/roles no coincide con el contrato");
  }
  return { catalog: body.catalog.length, assignments: body.assignments.length };
}

function isHealthReport(value: unknown): value is HealthReport {
  return isRecord(value) && value.status === "ok";
}

function isReadyReport(value: unknown): value is ReadyReport {
  return (
    isRecord(value) &&
    (value.status === "ready" || value.status === "not_ready") &&
    (value.postgres === "ok" || value.postgres === "error") &&
    (value.redis === "ok" || value.redis === "error")
  );
}

function isRolesOverview(value: unknown): value is { catalog: unknown[]; assignments: unknown[] } {
  return isRecord(value) && Array.isArray(value.catalog) && Array.isArray(value.assignments);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}
