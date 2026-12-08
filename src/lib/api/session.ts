import { validation } from "@/lib/copy/validation";

export type Session = {
  accessToken: string | null;
  farmId: string | null;
};

const STORAGE_KEY = "camposync.session";
const TOKEN_MAX = 4096;
const FARM_MAX = 128;

const listeners = new Set<() => void>();
let current: Session | null = null;
let loaded = false;
let listening = false;

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  listenForStorage();
  if (!loaded) {
    current = readStoredSession();
    loaded = true;
  }
  return current;
}

export function updateSession(patch: Partial<Session>): Session | null {
  const previous = readSession();
  const accessToken = normalizePatch(
    patch.accessToken,
    previous?.accessToken ?? null,
    TOKEN_MAX,
    validation.tokenTooLong,
  );
  const farmId = normalizePatch(
    patch.farmId,
    previous?.farmId ?? null,
    FARM_MAX,
    validation.farmInvalid,
  );
  const next = sessionFrom(accessToken, farmId);
  persist(next);
  return next;
}

export function clearAccessToken(): void {
  const previous = readSession();
  persist(sessionFrom(null, previous?.farmId ?? null));
}

export function clearSession(): void {
  persist(null);
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  listenForStorage();
  return () => {
    listeners.delete(listener);
  };
}

function persist(next: Session | null): void {
  current = next;
  loaded = true;
  if (typeof window !== "undefined") {
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Cuota, modo privado o almacenamiento bloqueado: la sesión en memoria sigue vigente.
    }
    listenForStorage();
  }
  emit();
}

function emit(): void {
  for (const listener of listeners) listener();
}

function listenForStorage(): void {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    current = parseSession(event.newValue);
    loaded = true;
    emit();
  });
}

function readStoredSession(): Session | null {
  try {
    return parseSession(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    return sessionFrom(
      optionalField(record.accessToken, TOKEN_MAX),
      optionalField(record.farmId, FARM_MAX),
    );
  } catch {
    return null;
  }
}

function normalizePatch(
  patch: string | null | undefined,
  previous: string | null,
  max: number,
  invalidMessage: string,
): string | null {
  if (patch === undefined) return previous;
  if (patch === null) return null;
  const value = patch.trim();
  if (!value) return null;
  if (value.length > max) throw new Error(invalidMessage);
  return value;
}

function optionalField(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

function sessionFrom(accessToken: string | null, farmId: string | null): Session | null {
  if (!accessToken && !farmId) return null;
  return { accessToken, farmId };
}
