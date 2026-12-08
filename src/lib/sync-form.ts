import { SYNC_ACTIONS, type SyncAction, type SyncChangeBody, type SyncPushBody, type UploadUrlBody } from "@/lib/api/sync";
import { requireText, requireUuid } from "@/lib/fields";

export function readSyncPush(input: {
  deviceId: string;
  cursor: string;
  entityName: string;
  action: string;
  clientId: string;
  payload: string;
  clientTimestamp: string;
}): SyncPushBody {
  const changeStarted = [input.entityName, input.clientId, input.payload, input.clientTimestamp, input.action].some(
    (value) => value.trim() !== "",
  );
  return {
    device_id: requireText(input.deviceId, "Falta el dispositivo", 128),
    last_sync_timestamp: requireInstant(input.cursor, "Falta el cursor"),
    changes: changeStarted ? [readChange(input)] : [],
  };
}

export function readPullCursor(value: string): string {
  return requireInstant(value, "Falta el cursor");
}

export function readUploadUrl(input: {
  fileName: string;
  mimeType: string;
  entityType: string;
  entityId: string;
}): UploadUrlBody {
  return {
    file_name: requireSegment(input.fileName, "El nombre del archivo", 255),
    mime_type: requireText(input.mimeType, "Falta el tipo de archivo", 255),
    entity_type: requireSegment(input.entityType, "El tipo de entidad", 128),
    entity_id: requireSegment(input.entityId, "El id de la entidad", 64),
  };
}

function readChange(input: {
  entityName: string;
  action: string;
  clientId: string;
  payload: string;
  clientTimestamp: string;
}): SyncChangeBody {
  return {
    entity_name: requireText(input.entityName, "Falta la entidad", 128),
    action: requireAction(input.action),
    client_id: requireUuid(input.clientId, "El id de cliente"),
    payload: readPayload(input.payload),
    client_timestamp: requireInstant(input.clientTimestamp, "Falta la fecha del cambio"),
  };
}

function requireAction(value: string): SyncAction {
  if ((SYNC_ACTIONS as readonly string[]).includes(value)) return value as SyncAction;
  throw new Error("La acción debe ser alta, cambio o baja");
}

function requireInstant(value: string, emptyMessage: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(emptyMessage);
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) throw new Error("La fecha no es válida");
  return date.toISOString();
}

function readPayload(value: string): Record<string, unknown> {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("La carga es obligatoria");
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error("La carga debe ser un objeto JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("La carga debe ser un objeto JSON");
  }
  return parsed as Record<string, unknown>;
}

function requireSegment(value: string, label: string, max: number): string {
  if (!value || value !== value.trim() || value.length > max) {
    throw new Error(`${label} no es válido`);
  }
  if (value.includes("/") || value.includes("\\") || value === "." || value === "..") {
    throw new Error(`${label} no es válido`);
  }
  return value;
}
