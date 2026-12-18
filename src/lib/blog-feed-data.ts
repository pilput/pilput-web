/** Shared page size for blog listing and home feed (client-fetched). */
export const postsPerPage = 10;

/** `page` query is 1-based in the URL; returns 0-based index for API offset math. */
export function parseBlogPageQueryParam(raw: string | null): number {
  if (raw == null || raw === "") return 0;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return 0;
  return Math.max(0, n - 1);
}

export type PageSearch = { page?: number };
export type BlogSearch = PageSearch & { q?: string };

/** `page` is 1-based in the URL; page 1 is omitted to keep URLs canonical. */
function parsePage(raw: unknown): number | undefined {
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? ""), 10);
  return Number.isInteger(n) && n > 1 ? n : undefined;
}

/** Parses `?page=`. */
export function validatePageSearch(search: Record<string, unknown>): PageSearch {
  const page = parsePage(search.page);
  return page ? { page } : {};
}

/** Parses the query for the blog (`?page=&q=`). */
export function validateBlogSearch(search: Record<string, unknown>): BlogSearch {
  const q = search.q == null ? "" : String(search.q).trim();
  return { ...validatePageSearch(search), ...(q ? { q } : {}) };
}

function parseQueryString(raw: unknown): string | undefined {
  if (raw == null) return undefined;
  const q = String(raw).trim();
  return q ? q : undefined;
}

export type DashboardPostsSearch = PageSearch & {
  q?: string;
  status?: "published" | "draft" | "hidden";
};

/** Parses the query for dashboard posts (`?page=&q=&status=`). */
export function validateDashboardPostsSearch(
  search: Record<string, unknown>
): DashboardPostsSearch {
  const q = parseQueryString(search.q);
  const status =
    search.status === "published" || search.status === "draft" || search.status === "hidden"
      ? search.status
      : undefined;
  return { ...validatePageSearch(search), ...(q ? { q } : {}), ...(status ? { status } : {}) };
}

export type DashboardUsersSearch = PageSearch & {
  q?: string;
  role?: "admin" | "user";
  status?: "true" | "all";
  sort?: string;
};

/** Parses the query for dashboard users (`?page=&q=&role=&status=&sort=`). */
export function validateDashboardUsersSearch(
  search: Record<string, unknown>
): DashboardUsersSearch {
  const q = parseQueryString(search.q);
  const role = search.role === "admin" || search.role === "user" ? search.role : undefined;
  const status = search.status === "true" || search.status === "all" ? search.status : undefined;
  const sort = parseQueryString(search.sort);
  return {
    ...validatePageSearch(search),
    ...(q ? { q } : {}),
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
    ...(sort ? { sort } : {}),
  };
}

/** 0-based page index (API offset math) from the 1-based `page` search param. */
export function pageIndexFromSearch(page: number | undefined): number {
  return page ? page - 1 : 0;
}

/** Inverse of `pageIndexFromSearch`, omitting page 1. */
export function pageSearchFromIndex(index: number): number | undefined {
  return index > 0 ? index + 1 : undefined;
}

export type DashboardCommentsSearch = PageSearch & {
  q?: string;
  status?: "hidden" | "reported" | "spam";
  /** Post slug (per-post view). */
  post?: string;
};

/** Parses the query for dashboard comments (`?page=&q=&status=&post=`). */
export function validateDashboardCommentsSearch(
  search: Record<string, unknown>
): DashboardCommentsSearch {
  const q = parseQueryString(search.q);
  const post = parseQueryString(search.post);
  const status =
    search.status === "hidden" || search.status === "reported" || search.status === "spam"
      ? search.status
      : undefined;
  return {
    ...validatePageSearch(search),
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(post ? { post } : {}),
  };
}

/** `pathname` plus the defined search values, for `router.replace/push`. */
export function searchHref(
  pathname: string,
  search: Record<string, string | number | undefined>
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}
