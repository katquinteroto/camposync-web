export const writeMutationOptions = {
  retry: false,
  networkMode: "online",
} as const;

export type WriteMemory = {
  key: string | null;
  fingerprint: string | null;
};

export function emptyWriteMemory(): WriteMemory {
  return { key: null, fingerprint: null };
}

export function operationFingerprint(value: unknown): string {
  const json = JSON.stringify(value, (_key, nested) => {
    if (!nested || typeof nested !== "object" || Array.isArray(nested)) return nested;
    const record = nested as Record<string, unknown>;
    return Object.keys(record)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        if (record[key] !== undefined) acc[key] = record[key];
        return acc;
      }, {});
  });
  return json ?? "null";
}

// Misma clave mientras el cuerpo no cambia: cubre el envío en curso, la pausa y el reintento manual.
// Un cuerpo distinto, o una escritura ya confirmada, pide otra clave.
export function rememberWrite(
  memory: WriteMemory,
  body: unknown,
  mint: () => string,
): { memory: WriteMemory; key: string } {
  const fingerprint = operationFingerprint(body);
  if (memory.key && memory.fingerprint === fingerprint) {
    return { memory, key: memory.key };
  }
  const key = mint();
  return { memory: { key, fingerprint }, key };
}

export function finishWrite(): WriteMemory {
  return emptyWriteMemory();
}

export function startFlight<T>(
  current: Promise<T> | null,
  start: () => Promise<T>,
): { flight: Promise<T>; reused: boolean } {
  if (current) return { flight: current, reused: true };
  return { flight: start(), reused: false };
}
