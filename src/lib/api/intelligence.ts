import { apiRequest, type ApiRequest } from "./client";
import { ApiError } from "./errors";

export const INTELLIGENCE_PAGE_SIZE = 20;

export const RULE_CODES = ["CAIDA_PRODUCCION", "RETIRO_SANITARIO", "TAREA_PROXIMA"] as const;
export const TASK_STATUSES = ["PENDIENTE", "HECHA", "CANCELADA"] as const;
export const ALERT_SEVERITIES = ["INFO", "MEDIA", "ALTA"] as const;
export const CONFIDENCE_MODES = ["DETERMINISTIC", "STATISTICAL_FALLBACK"] as const;

export type RuleCode = (typeof RULE_CODES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];
export type ConfidenceMode = (typeof CONFIDENCE_MODES)[number];

export const RULE_LABELS: Record<RuleCode, string> = {
  CAIDA_PRODUCCION: "Caída de producción",
  RETIRO_SANITARIO: "Retiro sanitario",
  TAREA_PROXIMA: "Tarea próxima",
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  PENDIENTE: "Pendiente",
  HECHA: "Hecha",
  CANCELADA: "Cancelada",
};

export const SEVERITY_LABELS: Record<AlertSeverity, string> = {
  INFO: "Información",
  MEDIA: "Media",
  ALTA: "Alta",
};

export const CONFIDENCE_LABELS: Record<ConfidenceMode, string> = {
  DETERMINISTIC: "Determinista",
  STATISTICAL_FALLBACK: "Respaldo estadístico",
};

export type FieldTask = {
  id: string;
  organization_id: string;
  farm_id: string;
  location: string;
  task_type: string;
  notes: string | null;
  due_on: string;
  status: TaskStatus;
  created_at: string;
};

export type TaskCreateBody = {
  location: string;
  task_type: string;
  notes?: string;
  due_on: string;
};

export type RuleConfig = {
  rule_code: RuleCode;
  enabled: boolean;
  parameters: Record<string, unknown>;
  stored: boolean;
};

export type RuleUpsertBody = {
  ruleCode: RuleCode;
  enabled: boolean;
  parameters: Record<string, string | number>;
};

export type Alert = {
  id: string;
  organization_id: string;
  farm_id: string;
  rule_code: RuleCode;
  dedup_key: string;
  severity: AlertSeverity;
  evidence_summary: string;
  recommended_action: string;
  confidence_mode: ConfidenceMode;
  evidence: Record<string, unknown>;
  created_at: string;
};

export function createTask(body: TaskCreateBody, idempotencyKey: string): Promise<FieldTask> {
  return write("/intelligence/tasks", "POST", body, idempotencyKey).then(parseTask);
}

export function readTasks(input: {
  limit: number;
  offset: number;
  status?: TaskStatus;
  signal?: AbortSignal;
}): Promise<FieldTask[]> {
  const path = withQuery("/intelligence/tasks", {
    limit: input.limit,
    offset: input.offset,
    status: input.status,
  });
  return read(path, input.signal).then((body) => parseList(body, "/intelligence/tasks", parseTask));
}

export function readRules(signal?: AbortSignal): Promise<RuleConfig[]> {
  return read("/intelligence/rules", signal).then((body) =>
    parseList(body, "/intelligence/rules", parseRule),
  );
}

export function saveRule(body: RuleUpsertBody, idempotencyKey: string): Promise<RuleConfig> {
  return write(
    `/intelligence/rules/${encodeURIComponent(body.ruleCode)}`,
    "PUT",
    { enabled: body.enabled, parameters: body.parameters },
    idempotencyKey,
  ).then(parseRule);
}

export function readAlerts(input: {
  limit: number;
  offset: number;
  signal?: AbortSignal;
}): Promise<Alert[]> {
  const path = withQuery("/intelligence/alerts", { limit: input.limit, offset: input.offset });
  return read(path, input.signal).then((body) => parseList(body, "/intelligence/alerts", parseAlert));
}

function read(path: string, signal?: AbortSignal): Promise<unknown> {
  return domain({ path, signal });
}

function write(
  path: string,
  method: "POST" | "PUT",
  body: unknown,
  idempotencyKey: string,
): Promise<unknown> {
  return domain({
    path,
    method,
    body,
    idempotencyKey,
    requireIdempotency: true,
  });
}

function domain(request: ApiRequest): Promise<unknown> {
  return apiRequest({ includeAuth: true, includeFarmId: true, ...request });
}

function withQuery(path: string, params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

function contract(route: string): ApiError {
  return new ApiError(0, `La respuesta de ${route} no coincide con el contrato`, "http");
}

function rec(value: unknown, route: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw contract(route);
  return value as Record<string, unknown>;
}

function text(row: Record<string, unknown>, key: string, route: string): string {
  const value = row[key];
  if (typeof value !== "string" || !value.trim()) throw contract(route);
  return value;
}

function str(row: Record<string, unknown>, key: string, route: string): string {
  const value = row[key];
  if (typeof value !== "string") throw contract(route);
  return value;
}

function optStr(row: Record<string, unknown>, key: string, route: string): string | null {
  const value = row[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw contract(route);
  return value;
}

function flag(row: Record<string, unknown>, key: string, route: string): boolean {
  if (typeof row[key] !== "boolean") throw contract(route);
  return row[key] as boolean;
}

function objectField(row: Record<string, unknown>, key: string, route: string): Record<string, unknown> {
  const value = row[key];
  if (!value || typeof value !== "object" || Array.isArray(value)) throw contract(route);
  return value as Record<string, unknown>;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], route: string): T {
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  throw contract(route);
}

function parseList<T>(value: unknown, route: string, parseItem: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw contract(route);
  return value.map(parseItem);
}

function parseTask(value: unknown): FieldTask {
  const route = "/intelligence/tasks";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    farm_id: text(row, "farm_id", route),
    location: text(row, "location", route),
    task_type: text(row, "task_type", route),
    notes: optStr(row, "notes", route),
    due_on: text(row, "due_on", route),
    status: oneOf(row.status, TASK_STATUSES, route),
    created_at: text(row, "created_at", route),
  };
}

function parseRule(value: unknown): RuleConfig {
  const route = "/intelligence/rules";
  const row = rec(value, route);
  return {
    rule_code: oneOf(row.rule_code, RULE_CODES, route),
    enabled: flag(row, "enabled", route),
    parameters: objectField(row, "parameters", route),
    stored: flag(row, "stored", route),
  };
}

function parseAlert(value: unknown): Alert {
  const route = "/intelligence/alerts";
  const row = rec(value, route);
  return {
    id: text(row, "id", route),
    organization_id: text(row, "organization_id", route),
    farm_id: text(row, "farm_id", route),
    rule_code: oneOf(row.rule_code, RULE_CODES, route),
    dedup_key: text(row, "dedup_key", route),
    severity: oneOf(row.severity, ALERT_SEVERITIES, route),
    evidence_summary: str(row, "evidence_summary", route),
    recommended_action: str(row, "recommended_action", route),
    confidence_mode: oneOf(row.confidence_mode, CONFIDENCE_MODES, route),
    evidence: objectField(row, "evidence", route),
    created_at: text(row, "created_at", route),
  };
}
