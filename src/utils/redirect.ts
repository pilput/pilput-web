/**
 * Only same-origin paths: never bounce to another site after signing in.
 * Browsers treat a leading `/\` like `//`, so both are rejected.
 */
export function safeRedirectPath(raw: string | null | undefined): string | null {
  return raw && raw.startsWith("/") && !/^\/[\\/]/.test(raw) ? raw : null;
}
