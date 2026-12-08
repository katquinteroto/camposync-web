export type ApiErrorKind =
  | "unauthorized"
  | "forbidden"
  | "conflict"
  | "network"
  | "http";

const FALLBACK_DETAIL: Record<401 | 403 | 409, string> = {
  401: "La sesión no es válida",
  403: "No tienes permiso para esta finca",
  409: "La operación entra en conflicto con el estado actual",
};

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  readonly detail: string;
  readonly timedOut: boolean;

  constructor(
    status: number,
    detail: string,
    kind?: ApiErrorKind,
    timedOut = false,
  ) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.kind = kind ?? kindForStatus(status);
    this.timedOut = timedOut;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function networkError(detail = "No hay conexión con el API", timedOut = false): ApiError {
  return new ApiError(0, detail, "network", timedOut);
}

export function shouldRetryApiError(error: unknown): boolean {
  return isApiError(error) && error.kind === "network" && !error.timedOut;
}

export function describeApiError(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 401) return `401. ${error.detail}`;
    if (error.status === 403) return `403. ${error.detail}`;
    if (error.status === 409) return `409. ${error.detail}`;
    if (error.timedOut) return error.detail;
    if (error.kind === "network") return error.detail;
    return error.status > 0 ? `${error.status}. ${error.detail}` : error.detail;
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return "No se pudo leer la respuesta del API.";
}

export async function readErrorDetail(response: Response): Promise<string> {
  const fallback = fallbackDetail(response.status);
  try {
    const body: unknown = await response.json();
    return detailFromBody(body) ?? fallback;
  } catch {
    return fallback;
  }
}

function kindForStatus(status: number): ApiErrorKind {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 409) return "conflict";
  return "http";
}

function fallbackDetail(status: number): string {
  if (status === 401 || status === 403 || status === 409) {
    return FALLBACK_DETAIL[status];
  }
  return "El API no pudo completar la solicitud";
}

function detailFromBody(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (typeof record.detail === "string" && record.detail.trim()) {
    return record.detail.trim();
  }
  if (Array.isArray(record.detail)) {
    const parts = record.detail
      .map(formatValidationItem)
      .filter((part): part is string => Boolean(part));
    if (parts.length > 0) return parts.join(". ");
  }
  if (
    typeof record.status === "string" &&
    (typeof record.postgres === "string" || typeof record.redis === "string")
  ) {
    const postgres = typeof record.postgres === "string" ? record.postgres : "desconocido";
    const redis = typeof record.redis === "string" ? record.redis : "desconocido";
    return `Estado ${record.status}. Postgres ${postgres}. Redis ${redis}.`;
  }
  return null;
}

function formatValidationItem(item: unknown): string | null {
  if (!item || typeof item !== "object") return null;
  const record = item as Record<string, unknown>;
  if (typeof record.msg !== "string" || !record.msg.trim()) return null;
  const loc = Array.isArray(record.loc)
    ? record.loc.filter((part): part is string => typeof part === "string").join(".")
    : "";
  if (record.msg === "Field required" && loc.includes("X-Farm-ID")) {
    return "Falta la finca activa (X-Farm-ID)";
  }
  if (record.msg === "Field required" && loc.includes("Authorization")) {
    return "Falta el token";
  }
  return loc ? `${loc}: ${record.msg}` : record.msg;
}
