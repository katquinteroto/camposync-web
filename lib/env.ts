const APP_ENVIRONMENTS = ["demo", "piloto", "production"] as const;

export type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

export type PublicEnv = {
  appEnv: AppEnvironment;
  apiBaseUrl: string;
};

function isAppEnvironment(value: string): value is AppEnvironment {
  return (APP_ENVIRONMENTS as readonly string[]).includes(value);
}

export function readPublicEnv(): PublicEnv {
  const appEnv = process.env.NEXT_PUBLIC_APP_ENV;
  if (!appEnv || !isAppEnvironment(appEnv)) {
    throw new Error("NEXT_PUBLIC_APP_ENV must be demo, piloto, or production");
  }

  const rawUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!rawUrl) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is required");
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must be an absolute URL");
  }

  if (url.username || url.password) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must not include credentials");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must use http or https");
  }

  const pathname = url.pathname.replace(/\/$/, "") || "/";
  if (pathname !== "/api/v1") {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must use the /api/v1 base path");
  }

  if (url.search || url.hash) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL must not include a query or hash",
    );
  }

  return {
    appEnv,
    apiBaseUrl: `${url.origin}${pathname}`,
  };
}

export const publicEnv = readPublicEnv();
