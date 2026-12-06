import { publicEnv } from "@/lib/env";
import { ApiError, networkError, readErrorDetail } from "./errors";
import { buildApiHeaders } from "./headers";
import { clearSession, readSession } from "./session";

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequest = {
  path: string;
  method?: ApiMethod;
  body?: unknown;
  accessToken?: string;
  farmId?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
};

export async function apiRequest<T>(request: ApiRequest): Promise<T> {
  const session = readSession();
  const headers = buildApiHeaders({
    accessToken: request.accessToken ?? session?.accessToken,
    farmId: request.farmId ?? session?.farmId,
    idempotencyKey: request.idempotencyKey,
    hasBody: request.body !== undefined,
  });

  let response: Response;
  try {
    response = await fetch(resolveApiUrl(request.path), {
      method: request.method ?? "GET",
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: request.signal,
      cache: "no-store",
      credentials: "omit",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw networkError();
  }

  if (response.status === 401) {
    clearSession();
    throw new ApiError(401, await readErrorDetail(response));
  }

  if (response.status === 403 || response.status === 409) {
    throw new ApiError(response.status, await readErrorDetail(response));
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorDetail(response));
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function resolveApiUrl(path: string): string {
  if (/^[a-z][a-z\d+\-.]*:/i.test(path) || path.startsWith("//")) {
    throw new Error("La ruta del API debe ser relativa");
  }
  const normalized = path.replace(/^\/+/, "");
  if (!normalized || normalized.split("/").includes("..")) {
    throw new Error("La ruta del API no es válida");
  }
  return new URL(normalized, `${publicEnv.apiBaseUrl}/`).toString();
}
