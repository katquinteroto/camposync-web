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

  constructor(status: number, detail: string, kind?: ApiErrorKind) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.kind = kind ?? kindForStatus(status);
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function networkError(): ApiError {
  return new ApiError(0, "No hay conexión con el API", "network");
}

export async function readErrorDetail(response: Response): Promise<string> {
  const fallback = fallbackDetail(response.status);
  try {
    const body: unknown = await response.json();
    const detail = detailFromBody(body);
    return detail ?? fallback;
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
  if (!body || typeof body !== "object" || !("detail" in body)) return null;
  const detail = body.detail;
  if (typeof detail === "string" && detail.trim()) return detail.trim();
  return null;
}
