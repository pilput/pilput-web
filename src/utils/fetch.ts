import { toast } from "sonner";
import {
  getToken,
  hasSessionMarker,
  isAccessTokenFresh,
  setAccessToken,
  clearTokens,
} from "./Auth";
import { ErrorHandlerAPI } from "./ErrorHandler";
import { Config } from "./getConfig";

export class HttpError extends Error {
  readonly response: {
    status: number;
    data: unknown;
    statusText: string;
  };

  constructor(message: string, response: HttpError["response"]) {
    super(message);
    this.name = "HttpError";
    this.response = response;
  }
}

export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError;
}

export type RequestConfig = {
  /** Query string parameters (any JSON-serializable values are stringified). */
  params?: Record<string, unknown>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  cache?: RequestCache;
  /** Next.js fetch cache options (e.g. `{ revalidate: 300 }`). */
  next?: NextFetchRequestConfig;
  /** "include" only for `/api/auth/web/*`, which use the HttpOnly refresh cookie. */
  credentials?: RequestCredentials;
};

export type HttpResponse<T = unknown> = {
  data: T;
  status: number;
  statusText: string;
};

function joinBaseUrl(baseURL: string, path: string): string {
  const base = baseURL.endsWith("/") ? baseURL.slice(0, -1) : baseURL;
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

function buildUrl(
  baseURL: string,
  path: string,
  params?: RequestConfig["params"],
): string {
  const url = joinBaseUrl(baseURL, path);
  if (!params || Object.keys(params).length === 0) {
    return url;
  }
  const u = new URL(url);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      u.searchParams.set(key, String(value as string | number | boolean));
    }
  }
  return u.toString();
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return undefined;
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function createClient(baseURL: string) {
  // A single in-flight refresh shared across concurrent requests so we never
  // fire multiple refresh calls (which would break token rotation). Browser
  // only: on the server this module is shared by every visitor's request, so
  // sharing a refresh there would hand one visitor's token to another.
  let refreshPromise: Promise<string | null> | null = null;

  async function doRefresh(): Promise<string | null> {
    if (!hasSessionMarker()) {
      return null;
    }
    try {
      const res = await fetch(joinBaseUrl(baseURL, "/api/auth/web/refresh"), {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        // Only a 401 means the session is over; a 429 or 5xx is temporary.
        if (res.status === 401) {
          clearTokens();
        }
        return null;
      }
      const json = (await parseBody(res)) as {
        data?: { access_token?: string };
      };
      const accessToken = json?.data?.access_token;
      if (!accessToken) {
        clearTokens();
        return null;
      }
      setAccessToken(accessToken);
      return accessToken;
    } catch {
      return null;
    }
  }

  function refreshAccessToken(): Promise<string | null> {
    if (typeof window === "undefined") {
      return Promise.resolve(null);
    }
    if (!refreshPromise) {
      refreshPromise = doRefresh().finally(() => {
        refreshPromise = null;
      });
    }
    return refreshPromise;
  }

  async function request<T = unknown>(
    method: string,
    path: string,
    body: unknown | undefined,
    config: RequestConfig = {},
    isRetry = false,
  ): Promise<HttpResponse<T>> {
    const url = buildUrl(baseURL, path, config.params);
    const headers: Record<string, string> = { ...(config.headers ?? {}) };

    let requestBody: BodyInit | undefined;
    if (body === undefined || body === null) {
      requestBody = undefined;
    } else if (body instanceof FormData) {
      requestBody = body;
    } else if (typeof body === "string") {
      requestBody = body;
      if (!headers["Content-Type"]) {
        headers["Content-Type"] = "text/plain;charset=UTF-8";
      }
    } else {
      requestBody = JSON.stringify(body);
      if (!headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers:
          Object.keys(headers).length > 0 ? headers : undefined,
        body:
          method === "GET" || method === "HEAD"
            ? undefined
            : requestBody,
        signal: config.signal,
        // `no-store` opts the route out of static rendering, so only default
        // to it when the caller hasn't asked for Next.js revalidation.
        cache: config.cache ?? (config.next ? undefined : "no-store"),
        next: config.next,
        credentials: config.credentials,
      });
    } catch (e) {
      throw e;
    }

    // Transparently refresh an expired access token once, then retry the
    // original request with the rotated token. Only for authenticated calls.
    if (
      response.status === 401 &&
      !isRetry &&
      headers["Authorization"] &&
      hasSessionMarker()
    ) {
      const newAccessToken = await refreshAccessToken();
      if (newAccessToken) {
        return request<T>(
          method,
          path,
          body,
          {
            ...config,
            headers: {
              ...headers,
              Authorization: `Bearer ${newAccessToken}`,
            },
          },
          true,
        );
      }
    }

    const data = (await parseBody(response)) as T;

    if (!response.ok) {
      throw new HttpError(`Request failed with status ${response.status}`, {
        status: response.status,
        statusText: response.statusText,
        data,
      });
    }

    return {
      data,
      status: response.status,
      statusText: response.statusText,
    };
  }

  return {
    get: <T = any>(path: string, config?: RequestConfig) =>
      request<T>("GET", path, undefined, config),

    post: <T = any>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>("POST", path, body, config),

    put: <T = any>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>("PUT", path, body, config),

    patch: <T = any>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>("PATCH", path, body, config),

    delete: <T = any>(path: string, config?: RequestConfig) =>
      request<T>("DELETE", path, undefined, config),

    /**
     * Rotate the access token (shared in-flight refresh). For raw `fetch`
     * callers such as SSE readers that cannot go through `request`.
     */
    refreshAccessToken,

    /** Resolves once any in-flight refresh is done, without starting one. */
    refreshSettled: () => refreshPromise ?? Promise.resolve(null),
  };
}

/** API client (`NEXT_PUBLIC_API_URL`). */
export const apiClient = createClient(Config.apibaseurl);

/**
 * An unexpired access token, refreshing first when the JWT is missing or
 * expired but a session exists. Null when there is no session.
 */
export async function getValidAccessToken(): Promise<string | null> {
  const token = getToken();
  return isAccessTokenFresh(token) ? token : apiClient.refreshAccessToken();
}

export async function getDataExternal(
  url: string,
  params: Record<string, unknown>,
) {
  try {
    const u = new URL(url);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) {
        u.searchParams.set(k, String(v));
      }
    }
    const response = await fetch(u.toString(), { cache: "no-store" });
    const data = await parseBody(response);
    if (!response.ok) {
      throw new HttpError(`Request failed with status ${response.status}`, {
        status: response.status,
        statusText: response.statusText,
        data,
      });
    }
    return data;
  } catch (error) {
    return ErrorHandlerAPI(error);
  }
}

/**
 * Log out: the backend revokes the session and deletes the HttpOnly refresh
 * cookie, then this site's cookies are cleared. If the backend can't be
 * reached that cookie survives, so the user is told instead of assuming
 * they're fully logged out (it matters on shared computers).
 */
export async function logoutUser() {
  try {
    // A refresh finishing after the logout would set a new refresh cookie.
    await apiClient.refreshSettled();
    await apiClient.post("/api/auth/web/logout", undefined, {
      credentials: "include",
    });
  } catch {
    toast.error(
      "We couldn't reach the server, so your session may still be active on this device. Sign in and log out again to end it.",
      { duration: 10000 },
    );
  } finally {
    clearTokens();
  }
}

export async function forgotPassword(email: string) {
  try {
    const response = await apiClient.post("/api/auth/forgot-password", {
      email,
    });
    return response.data;
  } catch (error) {
    return ErrorHandlerAPI(error);
  }
}

export async function resetPassword(token: string, password: string) {
  try {
    const response = await apiClient.post("/api/auth/reset-password", {
      token,
      password,
    });
    return response.data;
  } catch (error) {
    return ErrorHandlerAPI(error);
  }
}

export function followUser(userId: string) {
  return apiClient.post(
    `/api/users/${userId}/follow`,
    {},
    {
      headers: { Authorization: `Bearer ${getToken()}` },
    },
  );
}

export function unfollowUser(userId: string) {
  return apiClient.delete(`/api/users/${userId}/follow`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
}

/**
 * Records a view of a post for any reader. Anonymous readers are counted
 * too, so a session is optional; the backend deduplicates repeat views and
 * ignores bots.
 *
 * The token is refreshed up front because the endpoint treats an expired
 * token as anonymous instead of answering 401, so `apiClient`'s
 * refresh-on-401 never kicks in.
 */
export async function recordPostView(postId: string): Promise<void> {
  const token = await getValidAccessToken().catch(() => null);
  await apiClient.post(
    `/api/posts/${postId}/view`,
    null,
    token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  );
}

export type PostLikeRecord = {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
};

export async function togglePostLike(postId: string, wasLiked?: boolean): Promise<{
  liked: boolean;
  record: PostLikeRecord | undefined;
}> {
  const token = getToken();
  if (!token) {
    throw new Error("AUTH_REQUIRED");
  }

  let shouldUnlike = wasLiked;
  if (shouldUnlike === undefined) {
    const { data } = await apiClient.get<{
      data?: { has_liked: boolean };
    }>(`/api/posts/${postId}/liked`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    shouldUnlike = data?.data?.has_liked ?? false;
  }

  if (shouldUnlike) {
    await apiClient.delete(`/api/posts/${postId}/like`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { liked: false, record: undefined };
  } else {
    const { data } = await apiClient.post<{
      data?: PostLikeRecord;
    }>(
      `/api/posts/${postId}/like`,
      undefined,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const record = data?.data ?? undefined;
    return { liked: true, record };
  }
}

/** List likes for a post (no auth required per API). */
export async function getPostLikes(postId: string) {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const { data } = await apiClient.get<{
    data?: {
      likes: Array<{
        id: string;
        created_at: string;
        user_id?: string;
        user?: { id: string; username: string; image?: string | null };
      }>;
    };
  }>(`/api/posts/${postId}/likes`, {
    headers: Object.keys(headers).length > 0 ? headers : undefined,
  });
  return data?.data?.likes ?? [];
}


