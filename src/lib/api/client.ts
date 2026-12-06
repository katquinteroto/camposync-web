import { publicEnv } from "@/lib/env";
import { ApiError, networkError, readErrorDetail } from "./errors";
import { buildApiHeaders, createIdempotencyKey } from "./headers";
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
  idempotencyKey?: string;
  requireIdempotency?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  target?: "v1" | "root";
};

const WRITE_METHODS = new Set<ApiMethod>(["POST", "PUT", "PATCH", "DELETE"]);

export async function apiRequest<T>(request: ApiRequest): Promise<T> {
  const method = request.method ?? "GET";
  const session = readSession();
  const idempotencyKey = resolveIdempotencyKey(method, request);
  const headers = buildApiHeaders({
    accessToken: request.accessToken ?? session?.accessToken ?? undefined,
    farmId: request.farmId ?? session?.farmId ?? undefined,
    idempotencyKey,
    hasBody: request.body !== undefined,
  });
  const timeout = linkTimeout(request.signal, request.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  reportApiActivity({ state: "pending" });
  try {
    const response = await fetch(resolveApiUrl(request.path, request.target ?? "v1"), {
      method,
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: timeout.signal,
      cache: "no-store",
      credentials: "omit",
    });
    return await readResponse<T>(response);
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

async function readResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    clearAccessToken();
    throw fail(new ApiError(401, await readErrorDetail(response)));
  }
  if (response.status === 403 || response.status === 409) {
    throw fail(new ApiError(response.status, await readErrorDetail(response)));
  }
  if (!response.ok) {
    throw fail(new ApiError(response.status, await readErrorDetail(response)));
  }

  reportApiActivity({ state: "ok", status: response.status });
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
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
  if (request.idempotencyKey !== undefined) return request.idempotencyKey;
  if (request.requireIdempotency && WRITE_METHODS.has(method)) return createIdempotencyKey();
  return undefined;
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
