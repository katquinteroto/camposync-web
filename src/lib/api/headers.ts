export const FARM_HEADER = "X-Farm-ID";
export const IDEMPOTENCY_HEADER = "X-Idempotency-Key";

// Las llamadas de dominio bajo /api/v1 exigen X-Farm-ID.
// /health y /ready son públicas: no llevan Authorization ni X-Farm-ID.
// Una escritura idempotente usa una sola X-Idempotency-Key (1–128, [A-Za-z0-9._:-]).
// Esa clave se conserva mientras la operación está pendiente, pausada o pendiente de un reintento manual.
import { validation } from "@/lib/copy/validation";

const IDEMPOTENCY_KEY = /^[A-Za-z0-9._:-]{1,128}$/;

export type ApiHeaderInput = {
  accessToken?: string;
  farmId?: string;
  idempotencyKey?: string;
  hasBody: boolean;
};

export function assertIdempotencyKey(key: string): string {
  const value = key.trim();
  if (!IDEMPOTENCY_KEY.test(value)) {
    throw new Error(validation.idempotencyKey);
  }
  return value;
}

export function createIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function buildApiHeaders(input: ApiHeaderInput): Headers {
  const headers = new Headers();
  headers.set("Accept", "application/json");
  if (input.hasBody) headers.set("Content-Type", "application/json");

  const accessToken = input.accessToken?.trim();
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const farmId = input.farmId?.trim();
  if (farmId) headers.set(FARM_HEADER, farmId);

  if (input.idempotencyKey !== undefined) {
    headers.set(IDEMPOTENCY_HEADER, assertIdempotencyKey(input.idempotencyKey));
  }

  return headers;
}
