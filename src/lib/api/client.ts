import { publicEnv } from "@/lib/env";
import { ApiError, networkError, readErrorDetail } from "./errors";
import { buildApiHeaders } from "./headers";
import { clearAccessToken, readSession } from "./session";
import { reportApiActivity } from "./status";

export const DEFAULT_TIMEOUT_MS = 20_000;

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiRequest = {
  path: string;
  method?: ApiMethod;
  body?: unknown;
  accessToken?: string;
  farmId?: string;
  includeAuth?: boolean;
  includeFarmId?: boolean;
  idempotencyKey?: string;
  requireIdempotency?: boolean;
  acceptStatuses?: number[];
  timeoutMs?: number;
  signal?: AbortSignal;
  target?: "v1" | "root";
};

const WRITE_METHODS = new Set<ApiMethod>(["POST", "PUT", "PATCH", "DELETE"]);

export async function apiRequest<T>(request: ApiRequest): Promise<T> {
  const method = request.method ?? "GET";
  const target = request.target ?? "v1";
  const publicHealth = isPublicHealthRoute(request.path, target);
  const includeAuth = request.includeAuth ?? !publicHealth;
  const includeFarmId = request.includeFarmId ?? !publicHealth;
  const session = includeAuth || includeFarmId ? readSession() : null;
  const idempotencyKey = resolveIdempotencyKey(method, request);
  const accessToken = includeAuth
    ? (request.accessToken ?? session?.accessToken ?? undefined)
    : undefined;
  const farmId = includeFarmId ? (request.farmId ?? session?.farmId ?? undefined) : undefined;
  if (includeAuth && !accessToken?.trim()) {
    throw fail(new ApiError(0, "Falta el token (Authorization)", "http"));
  }
  if (includeFarmId && !farmId?.trim()) {
    throw fail(new ApiError(0, "Falta la finca activa (X-Farm-ID)", "http"));
  }
  const headers = buildApiHeaders({
    accessToken,
    farmId,
    idempotencyKey,
    hasBody: request.body !== undefined,
  });
  const timeout = linkTimeout(request.signal, request.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  reportApiActivity({ state: "pending" });
  try {
    const response = await fetch(resolveApiUrl(request.path, target), {
      method,
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: timeout.signal,
      cache: "no-store",
      credentials: "omit",
    });
    return await readResponse<T>(response, includeAuth, request.acceptStatuses);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (timeout.timedOut()) {
      throw fail(networkError("El API no respondió a tiempo", true));
    }
    if (isAbortError(error)) {
      reportApiActivity({ state: "idle" });
      throw error;
    }
    throw fail(networkError());
  } finally {
    timeout.cancel();
  }
}

async function readResponse<T>(
  response: Response,
  includeAuth: boolean,
  acceptStatuses: number[] | undefined,
): Promise<T> {
  const accepted = acceptStatuses?.includes(response.status) ?? false;
  if (response.status === 401) {
    if (includeAuth) clearAccessToken();
    throw fail(new ApiError(401, await readErrorDetail(response)));
  }
  if (response.status === 403 || response.status === 409) {
    throw fail(new ApiError(response.status, await readErrorDetail(response)));
  }
  if (!response.ok && !accepted) {
    throw fail(new ApiError(response.status, await readErrorDetail(response)));
  }

  reportApiActivity({ state: "ok", status: response.status });
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch {
    throw fail(new ApiError(response.status, "La respuesta del API no es JSON", "http"));
  }
}

function fail(error: ApiError): ApiError {
  reportApiActivity({
    state: "error",
    status: error.status,
    kind: error.kind,
    detail: error.detail,
  });
  return error;
}

function resolveIdempotencyKey(method: ApiMethod, request: ApiRequest): string | undefined {
  if (!WRITE_METHODS.has(method)) return undefined;
  if (request.idempotencyKey !== undefined) return request.idempotencyKey;
  if (request.requireIdempotency) {
    throw new Error(
      "Pasa la misma X-Idempotency-Key en cada reintento de esta escritura",
    );
  }
  return undefined;
}

function isPublicHealthRoute(path: string, target: "v1" | "root"): boolean {
  if (target !== "root") return false;
  const normalized = path.replace(/^\/+/, "");
  return normalized === "health" || normalized === "ready";
}

function resolveApiUrl(path: string, target: "v1" | "root"): string {
  if (/^[a-z][a-z\d+\-.]*:/i.test(path) || path.startsWith("//")) {
    throw new Error("La ruta del API debe ser relativa");
  }
  const normalized = path.replace(/^\/+/, "");
  if (!normalized || normalized.split("/").includes("..")) {
    throw new Error("La ruta del API no es válida");
  }
  const base = target === "root" ? new URL(publicEnv.apiBaseUrl).origin : publicEnv.apiBaseUrl;
  return new URL(normalized, `${base}/`).toString();
}

function linkTimeout(parent: AbortSignal | undefined, timeoutMs: number): {
  signal: AbortSignal;
  cancel: () => void;
  timedOut: () => boolean;
} {
  const controller = new AbortController();
  let didTimeOut = false;
  const timer = setTimeout(() => {
    didTimeOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromParent = () => controller.abort();
  if (parent?.aborted) controller.abort();
  else parent?.addEventListener("abort", abortFromParent, { once: true });
  return {
    signal: controller.signal,
    timedOut: () => didTimeOut,
    cancel: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", abortFromParent);
    },
  };
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
