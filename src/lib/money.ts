import { validation } from "@/lib/copy/validation";

const AMOUNT = /^\d+(\.\d+)?$/;

export function requireScaled(
  value: string,
  scale: number,
  label: string,
  allowZero: boolean,
): string {
  const trimmed = value.trim();
  if (!AMOUNT.test(trimmed)) throw new Error(validation.number(label));
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > scale) throw new Error(validation.scale(label));
  const scaled = toScaled(`${whole}.${fraction}`, scale);
  const zero = scaled === BigInt(0);
  if (zero && !allowZero) throw new Error(validation.positive(label));
  if (!zero && scaled <= BigInt(0)) throw new Error(validation.roundsToZero(label));
  return formatScaled(scaled, scale);
}

export function centsOf(scaled: string): bigint {
  return toScaled(scaled, 2);
}

export function formatCents(cents: bigint): string {
  return formatScaled(cents, 2);
}

export function splitEqualCents(totalCents: bigint, count: number): bigint[] {
  if (count < 1) throw new Error(validation.splitNeedsTarget);
  const size = BigInt(count);
  const base = totalCents / size;
  const leftover = totalCents % size;
  return Array.from({ length: count }, (_, index) =>
    base + (BigInt(index) < leftover ? BigInt(1) : BigInt(0)),
  );
}

function toScaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function formatScaled(value: bigint, scale: number): string {
  const base = BigInt(10) ** BigInt(scale);
  const whole = value / base;
  const fraction = (value % base).toString().padStart(scale, "0");
  return `${whole}.${fraction}`;
}
