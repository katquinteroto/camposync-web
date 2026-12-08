import { validation } from "@/lib/copy/validation";

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const UUID_TEXT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_TEXT.test(value.trim());
}

export function requireText(value: string, emptyMessage: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(emptyMessage);
  if (trimmed.length > max) throw new Error(validation.textTooLong);
  return trimmed;
}

export function optionalText(value: string, max: number): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > max) throw new Error(validation.textTooLong);
  return trimmed;
}

export function requireUuid(value: string, label: string): string {
  const trimmed = value.trim();
  if (!isUuid(trimmed)) throw new Error(validation.uuid(label));
  return trimmed.toLowerCase();
}

export function optionalUuid(value: string, label: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return requireUuid(trimmed, label);
}

export function requireDate(value: string, label: string): string {
  const trimmed = value.trim();
  const match = DATE.exec(trimmed);
  if (!match) throw new Error(validation.dateShape(label));
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(validation.dateInvalid(label));
  }
  return trimmed;
}

const PASSWORD_MIN = 4;
const PASSWORD_MAX = 72;

export function requireUsername(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 64) throw new Error(validation.username);
  return trimmed;
}

export function requirePassword(value: string): string {
  if (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) {
    throw new Error(validation.passwordLength);
  }
  if (new TextEncoder().encode(value).length > PASSWORD_MAX) {
    throw new Error(validation.passwordBytes);
  }
  return value;
}

export function requireEmail(value: string): string {
  const normalized = value.trim().toLowerCase();
  const parts = normalized.split("@");
  const local = parts[0] ?? "";
  const domain = parts[1] ?? "";
  if (
    normalized.length < 3 ||
    normalized.length > 255 ||
    normalized.includes(" ") ||
    parts.length !== 2 ||
    !local ||
    !domain.includes(".")
  ) {
    throw new Error(validation.email);
  }
  return normalized;
}

export function requireFullName(value: string): string {
  return requireText(value, validation.fullNameRequired, 200);
}

export function optionalPhone(value: string): string | undefined {
  return optionalText(value, 32);
}

export function requireChoice<T extends string>(
  value: string,
  allowed: readonly T[],
  message: string,
): T {
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new Error(message);
}
