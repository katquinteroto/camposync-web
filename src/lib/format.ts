import { validation } from "@/lib/copy/validation";

export function formatDate(value: string | null): string {
  if (!value) return validation.noDate;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function yesNo(value: boolean): string {
  return value ? validation.yes : validation.no;
}
