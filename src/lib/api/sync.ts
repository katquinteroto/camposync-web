import { apiRequest, type ApiRequest } from "./client";
import { ApiError } from "./errors";

export const SYNC_PAGE_SIZE = 20;

export const SYNC_ACTIONS = ["INSERT", "UPDATE", "DELETE"] as const;
export const PUSH_STATUSES = ["ok", "partial"] as const;

export type SyncAction = (typeof SYNC_ACTIONS)[number];
export type PushStatus = (typeof PUSH_STATUSES)[number];

export const SYNC_ACTION_LABELS: Record<SyncAction, string> = {
  INSERT: "Alta",
  UPDATE: "Cambio",
  DELETE: "Baja",
};

export const PUSH_STATUS_LABELS: Record<PushStatus, string> = {
  ok: "Completo",
  partial: "Parcial",
};

export type SyncChangeBody = {
  entity_name: string;
  action: SyncAction;
  client_id: string;
  payload: Record<string, unknown>;
  client_timestamp: string;
};

export type SyncPushBody = {
  device_id: string;
  last_sync_timestamp: string;
  changes: SyncChangeBody[];
};

export type SyncPushResult = {
  status: PushStatus;
  processed_count: number;
  conflicts_count: number;
  server_timestamp: string;
};

export type SyncRecord = {
  client_id: string;
  action: SyncAction;
  payload: Record<string, unknown>;
  client_timestamp: string;
  server_updated_at: string;
  version: number;
  deleted: boolean;
};

export type SyncPull = {
  server_timestamp: string;
  entities: Record<string, SyncRecord[]>;
  limit: number;
  offset: number;
  has_more: boolean;
};

export type UploadUrlBody = {
  file_name: string;
  mime_type: string;
  entity_type: string;
  entity_id: string;
};

export type UploadUrl = {
  upload_url: string;
  file_key: string;
  expires_in: number;
};

export function pushSync(body: SyncPushBody, idempotencyKey: string): Promise<SyncPushResult> {
  return write("/sync/push", "POST", body, idempotencyKey).then(parsePush);
}

export function pullSync(input: {
  lastSyncTimestamp: string;
  farmId: string;
  limit: number;
  offset: number;
  until?: string;
  signal?: AbortSignal;
}): Promise<SyncPull> {
  const farmId = input.farmId.trim();
  if (farmId.length > 64) {
    return Promise.reject(new ApiError(0, "La finca de la consulta admite hasta 64 caracteres", "http"));
  }
  const path = withQuery("/sync/pull", {
    last_sync_timestamp: input.lastSyncTimestamp,
    farm_id: farmId,
    limit: input.limit,
    offset: input.offset,
    until: input.until,
  });
  return read(path, input.signal).then(parsePull);
}

export function createUploadUrl(body: UploadUrlBody, idempotencyKey: string): Promise<UploadUrl> {
  return write("/sync/media/upload-url", "POST", body, idempotencyKey).then(parseUpload);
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

function flag(row: Record<string, unknown>, key: string, route: string): boolean {
  if (typeof row[key] !== "boolean") throw contract(route);
  return row[key] as boolean;
}

function whole(row: Record<string, unknown>, key: string, route: string): number {
  const value = row[key];
  if (typeof value !== "number" || !Number.isInteger(value)) throw contract(route);
  return value;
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

function parsePush(value: unknown): SyncPushResult {
  const route = "/sync/push";
  const row = rec(value, route);
  return {
    status: oneOf(row.status, PUSH_STATUSES, route),
    processed_count: whole(row, "processed_count", route),
    conflicts_count: whole(row, "conflicts_count", route),
    server_timestamp: text(row, "server_timestamp", route),
  };
}

function parseRecord(value: unknown): SyncRecord {
  const route = "/sync/pull";
  const row = rec(value, route);
  return {
    client_id: text(row, "client_id", route),
    action: oneOf(row.action, SYNC_ACTIONS, route),
    payload: objectField(row, "payload", route),
    client_timestamp: text(row, "client_timestamp", route),
    server_updated_at: text(row, "server_updated_at", route),
    version: whole(row, "version", route),
    deleted: flag(row, "deleted", route),
  };
}

function parsePull(value: unknown): SyncPull {
  const route = "/sync/pull";
  const row = rec(value, route);
  const entities = objectField(row, "entities", route);
  const parsed: Record<string, SyncRecord[]> = {};
  for (const [name, items] of Object.entries(entities)) {
    if (!name.trim()) throw contract(route);
    if (!Array.isArray(items)) throw contract(route);
    parsed[name] = items.map(parseRecord);
  }
  return {
    server_timestamp: text(row, "server_timestamp", route),
    entities: parsed,
    limit: whole(row, "limit", route),
    offset: whole(row, "offset", route),
    has_more: flag(row, "has_more", route),
  };
}

function parseUpload(value: unknown): UploadUrl {
  const route = "/sync/media/upload-url";
  const row = rec(value, route);
  return {
    upload_url: text(row, "upload_url", route),
    file_key: text(row, "file_key", route),
    expires_in: whole(row, "expires_in", route),
  };
}
