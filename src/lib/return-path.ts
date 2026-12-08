const PAGES = new Set([
  "/",
  "/governance",
  "/inventory",
  "/operations",
  "/finance",
  "/sync",
  "/intelligence",
]);

const SECTION = /^[a-z0-9-]{1,32}$/;
const STORAGE_KEY = "camposync.return";

type ReturnStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function safeReturnPath(pathname: string, search = ""): string | null {
  const path = pathname.split("?")[0] ?? "";
  if (!PAGES.has(path)) return null;
  if (!search) return path;
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const section = params.get("seccion");
  const keys = [...params.keys()];
  if (keys.length !== 1 || !section || !SECTION.test(section)) return path;
  return `${path}?seccion=${section}`;
}

export function readReturn(raw: string | null): string | null {
  if (!raw || raw.length > 80 || raw.includes("://") || raw.startsWith("//")) return null;
  const queryIndex = raw.indexOf("?");
  const path = queryIndex === -1 ? raw : raw.slice(0, queryIndex);
  const search = queryIndex === -1 ? "" : raw.slice(queryIndex);
  const safe = safeReturnPath(path, search);
  return safe === raw ? safe : null;
}

export function rememberReturn(
  pathname: string,
  search = "",
  storage: ReturnStore | null = browserStore(),
): void {
  const safe = safeReturnPath(pathname, search);
  if (!safe || !storage) return;
  try {
    storage.setItem(STORAGE_KEY, safe);
  } catch {
    // El regreso es una ayuda: si el almacenamiento falla, el inicio sigue disponible.
  }
}

export function storedReturn(storage: ReturnStore | null = browserStore()): string | null {
  if (!storage) return null;
  try {
    return readReturn(storage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function browserStore(): ReturnStore | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage;
}
