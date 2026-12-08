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

export function requireChoice<T extends string>(
  value: string,
  allowed: readonly T[],
  message: string,
): T {
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new Error(message);
}
