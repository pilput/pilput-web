import { getCookie, setCookie, deleteCookie } from "cookies-next";
import { Config } from "./getConfig";

// The refresh token is NOT here: the API keeps it in an HttpOnly cookie on its
// own host, out of reach of page scripts (see `/api/auth/web/*`). This site
// only holds the short-lived access JWT and a marker without any secret.
//
// `__Host-` makes browsers insist on Secure, Path=/ and no Domain, so other
// pilput.net subdomains can neither read nor overwrite these cookies.
export const ACCESS_TOKEN_COOKIE = "__Host-token";
/** "A refresh cookie probably exists." For UI and redirects only, never access control. */
export const SESSION_COOKIE = "__Host-session";

// Mirrors the backend's REFRESH_TOKEN_EXPIRY (default 72h). That window is
// *sliding*: the server moves its deadline forward on every rotation, and
// because setAccessToken() runs on each one, these cookies slide with it. Keep
// this in step with the backend — a marker that outlives the session leaves the
// UI claiming the user is logged in until the first API call proves otherwise.
//
// The access JWT itself is valid 15m (enforced by the backend). Its cookie is
// kept for the whole window too, so an expired JWT still triggers a
// transparent refresh on the next API call.
const SESSION_MAX_AGE_MS = 72 * 60 * 60 * 1000; // 72 hours
// Not mirrored here: the backend also caps a login at REFRESH_TOKEN_ABSOLUTE_EXPIRY
// (default 30d) regardless of activity. A sliding cookie cannot express that,
// so a very long-lived session ends with a 401 rather than a vanished cookie.

const COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax" as const,
  secure: true,
};

// Older releases kept both tokens, readable by scripts, in cookies shared with
// every subdomain. Delete them on load; those users sign in once more.
function clearLegacyCookies() {
  for (const name of ["token", "refresh_token"]) {
    deleteCookie(name, {
      path: "/",
      domain: `.${Config.maindomain}`,
      sameSite: "none",
      secure: true,
    });
  }
}
if (typeof document !== "undefined") {
  clearLegacyCookies();
}

// Browser only (undefined during SSR): server code reads `cookies()` from
// "next/headers" with ACCESS_TOKEN_COOKIE instead.
export function getToken() {
  return getCookie(ACCESS_TOKEN_COOKIE) as string | undefined;
}

/** Whether a refresh is worth trying: the refresh cookie itself is unreadable. */
export function hasSessionMarker(): boolean {
  return Boolean(getCookie(SESSION_COOKIE));
}

/**
 * Whether an access JWT is still within its `exp`. The signature is NOT
 * checked (the backend does that) — this only tells expired tokens apart.
 */
export function isAccessTokenFresh(
  token: string | undefined,
): token is string {
  const payload = token?.split(".")[1];
  if (!payload) {
    return false;
  }
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json) as { exp?: number };
    // No `exp` claim: let the backend decide.
    return exp === undefined || exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/**
 * Whether the visitor looks logged in. The access JWT expires after 15m but is
 * renewed transparently while the session marker exists. Without the marker,
 * the session lasts only as long as the access JWT.
 * Takes raw values so the proxy can pass request cookies.
 */
export function hasSessionCookies(
  accessToken: string | undefined,
  sessionMarker: string | undefined,
): boolean {
  return Boolean(sessionMarker) || isAccessTokenFresh(accessToken);
}

export function hasSession(): boolean {
  return hasSessionCookies(
    getToken(),
    getCookie(SESSION_COOKIE) as string | undefined,
  );
}

// Cookies emit no change events, so token writes notify subscribers directly
// (e.g. useIsLoggedIn re-renders when a failed refresh clears the session).
const authListeners = new Set<() => void>();

export function subscribeAuth(listener: () => void) {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}

function notifyAuthChange() {
  authListeners.forEach((listener) => listener());
}

/**
 * Persist the access token returned by the `/api/auth/web/*` endpoints, which
 * set the matching refresh cookie themselves.
 */
export function setAccessToken(accessToken: string) {
  const options = {
    ...COOKIE_OPTIONS,
    expires: new Date(Date.now() + SESSION_MAX_AGE_MS),
  };
  setCookie(ACCESS_TOKEN_COOKIE, accessToken, options);
  setCookie(SESSION_COOKIE, "1", options);
  notifyAuthChange();
}

/**
 * Forget the session on this site. Scripts cannot delete the HttpOnly refresh
 * cookie: to really log out, use `logoutUser()`.
 */
export function clearTokens() {
  if (typeof document === "undefined") {
    return;
  }
  deleteCookie(ACCESS_TOKEN_COOKIE, COOKIE_OPTIONS);
  deleteCookie(SESSION_COOKIE, COOKIE_OPTIONS);
  notifyAuthChange();
}

export function logOut() {
  clearTokens();
}

export function RemoveToken() {
  clearTokens();
}
