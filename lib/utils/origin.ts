const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function configuredAppOrigin(): string | null {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) return null;
  try { return new URL(appUrl).origin; } catch { return null; }
}

export function isAllowedMutationOrigin(request: Request): boolean {
  const value = request.headers.get("origin");
  if (!value) return false;
  try {
    const origin = new URL(value);
    if (origin.origin === configuredAppOrigin()) return true;
    return process.env.NODE_ENV !== "production" && LOCAL_HOSTS.has(origin.hostname);
  } catch {
    return false;
  }
}
