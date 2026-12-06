export type Session = {
  accessToken: string;
  farmId: string;
};

const STORAGE_KEY = "camposync.session";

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

export function saveSession(session: Session): void {
  const next = normalizeSession(session);
  if (!next) {
    throw new Error("La sesión necesita un token y una finca");
  }
  current = next;
  loaded = true;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    listenForStorage();
  }
  emit();
}

export function clearSession(): void {
  current = null;
  loaded = true;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  emit();
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  listenForStorage();
  return () => {
    listeners.delete(listener);
  };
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
    return normalizeSession(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

function normalizeSession(value: unknown): Session | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.accessToken !== "string" || typeof record.farmId !== "string") {
    return null;
  }
  const accessToken = record.accessToken.trim();
  const farmId = record.farmId.trim();
  if (!accessToken || !farmId) return null;
  if (accessToken.length > 4096 || farmId.length > 128) return null;
  return { accessToken, farmId };
}
