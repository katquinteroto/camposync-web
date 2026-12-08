import { SYNC_ACTIONS, type SyncAction, type SyncChangeBody, type SyncPushBody, type UploadUrlBody } from "@/lib/api/sync";
import { fieldLabel, validation } from "@/lib/copy/validation";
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
    device_id: requireText(input.deviceId, fieldLabel.device, 128),
    last_sync_timestamp: requireInstant(input.cursor, fieldLabel.cursor),
    changes: changeStarted ? [readChange(input)] : [],
  };
}

export function readPullCursor(value: string): string {
  return requireInstant(value, fieldLabel.cursor);
}

export function readUploadUrl(input: {
  fileName: string;
  mimeType: string;
  entityType: string;
  entityId: string;
}): UploadUrlBody {
  return {
    file_name: requireSegment(input.fileName, fieldLabel.fileName, 255),
    mime_type: requireText(input.mimeType, fieldLabel.fileType, 255),
    entity_type: requireSegment(input.entityType, fieldLabel.entityType, 128),
    entity_id: requireSegment(input.entityId, fieldLabel.entityId, 64),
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
    entity_name: requireText(input.entityName, fieldLabel.entity, 128),
    action: requireAction(input.action),
    client_id: requireUuid(input.clientId, fieldLabel.clientId),
    payload: readPayload(input.payload),
    client_timestamp: requireInstant(input.clientTimestamp, fieldLabel.changeDate),
  };
}

function requireAction(value: string): SyncAction {
  if ((SYNC_ACTIONS as readonly string[]).includes(value)) return value as SyncAction;
  throw new Error(validation.syncAction);
}

function requireInstant(value: string, emptyMessage: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(emptyMessage);
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) throw new Error(validation.instantInvalid);
  return date.toISOString();
}

function readPayload(value: string): Record<string, unknown> {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(validation.payloadRequired);
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(validation.payloadObject);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(validation.payloadObject);
  }
  return parsed as Record<string, unknown>;
}

function requireSegment(value: string, label: string, max: number): string {
  if (!value || value !== value.trim() || value.length > max) {
    throw new Error(validation.notValid(label));
  }
  if (value.includes("/") || value.includes("\\") || value === "." || value === "..") {
    throw new Error(validation.notValid(label));
  }
  return value;
}
