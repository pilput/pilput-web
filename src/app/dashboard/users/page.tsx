"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format, startOfMonth } from "date-fns";
import { Search, Users, UserSearch, ArrowUpDown, ArrowUp, ArrowDown, ShieldCheck, X, Activity, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { User } from "@/types/user";
import type { UserReport } from "@/types/report";
import { StatCard } from "@/components/dashboard/StatCard";
import UserActionComponent from "@/components/user/action";
import { Paginate } from "@/components/common/Paginate";
import { authStore } from "@/stores/userStore";
import { getToken, RemoveToken } from "@/utils/Auth";
import { apiClient, isHttpError } from "@/utils/fetch";
import { getProfilePicture } from "@/utils/getImage";
import { AddUserDialog } from "@/components/dashboard/users/AddUserDialog";
import { RevokeAllSessionsDialog } from "@/components/dashboard/users/RevokeAllSessionsDialog";
import {
  pageIndexFromSearch,
  pageSearchFromIndex,
  searchHref,
  validateDashboardUsersSearch,
} from "@/lib/blog-feed-data";

function SortHeader({
  column,
  label,
  orderBy,
  orderDirection,
  onToggle,
}: {
  column: string;
  label: string;
  orderBy: string;
  orderDirection: string;
  onToggle: (column: string) => void;
}) {
  const active = orderBy === column;
  return (
    <button
      aria-pressed={active}
      type="button"
      onClick={() => onToggle(column)}
      className="-mx-1 inline-flex cursor-pointer items-center gap-1 rounded px-1 py-1 font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      aria-label={`Sort by ${label} ${active && orderDirection === "desc" ? "ascending" : "descending"}`}
    >
      {label}
      {active ? (
        orderDirection === "desc" ? (
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-40" aria-hidden="true" />
      )}
    </button>
  );
}

type UserStats = Pick<
  UserReport,
  "totalUsers" | "newUsersThisPeriod" | "newUsersToday" | "activeUsersThisWeek" | "adminUsers"
>;

export default function ManageUserPage() {
  return (
    <Suspense fallback={<div className="w-full animate-pulse" />}>
      <ManageUser />
    </Suspense>
  );
}

function ManageUser() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = validateDashboardUsersSearch(Object.fromEntries(useSearchParams()));
  const urlPage = pageIndexFromSearch(searchParams.page);
  const urlQ = searchParams.q ?? "";
  const urlRole = searchParams.role ?? "all";
  const urlStatusFilter = searchParams.status ?? "false";
  const urlSort = searchParams.sort ?? "last_logged_at:desc";
  const skipUrlSyncFromRouter = useRef(false);
  const auth = authStore((state) => state.data);
  const fetchAuth = authStore((state) => state.fetch);
  const [users, setusers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState(() => urlQ);
  const [roleFilter, setRoleFilter] = useState<string>(() => urlRole);
  const [deletedFilter, setDeletedFilter] = useState<string>(() => urlStatusFilter);
  // Single sort key "column:direction" so the UI reads as one clear choice
  // (e.g. "Last active") instead of two separate dropdowns.
  const [sortKey, setSortKey] = useState<string>(() => urlSort);
  const [orderBy, orderDirection] = useMemo(() => {
    const [col, dir] = sortKey.split(":");
    return [col ?? "created_at", dir === "asc" ? "asc" : "desc"];
  }, [sortKey]);
  const limit = 15;
  const [offset, setOffset] = useState(() => urlPage * limit);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const currentPageIndex = Math.floor(offset / limit);

  const replaceUsersQuery = useCallback(
    (pageIndex: number, q: string, role: string, statusFilter: string, sort: string) => {
      router.replace(searchHref(pathname, {
          page: pageSearchFromIndex(pageIndex),
          q: q.trim() || undefined,
          role: role === "admin" || role === "user" ? role : undefined,
          status: statusFilter === "true" || statusFilter === "all" ? statusFilter : undefined,
          sort: sort !== "last_logged_at:desc" ? sort : undefined,
        }), { scroll: false });
    },
    [pathname, router]
  );

  useLayoutEffect(() => {
    if (skipUrlSyncFromRouter.current) {
      skipUrlSyncFromRouter.current = false;
      return;
    }
    setOffset(urlPage * limit);
    setSearch(urlQ);
    setRoleFilter(urlRole);
    setDeletedFilter(urlStatusFilter);
    setSortKey(urlSort);
  }, [urlPage, urlQ, urlRole, urlStatusFilter, urlSort, limit]);

  useEffect(() => {
    const sq = search.trim();
    if (
      urlPage === currentPageIndex &&
      urlQ.trim() === sq &&
      urlRole === roleFilter &&
      urlStatusFilter === deletedFilter &&
      urlSort === sortKey
    )
      return;
    skipUrlSyncFromRouter.current = true;
    replaceUsersQuery(currentPageIndex, search, roleFilter, deletedFilter, sortKey);
  }, [currentPageIndex, search, roleFilter, deletedFilter, sortKey, replaceUsersQuery, urlPage, urlQ, urlRole, urlStatusFilter, urlSort]);

  const getPageHref = useCallback(
    (pageIndex: number) => {
      const params = new URLSearchParams();
      if (pageIndex > 0) params.set("page", String(pageIndex + 1));
      const sq = search.trim();
      if (sq) params.set("q", sq);
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (deletedFilter !== "false") params.set("status", deletedFilter);
      if (sortKey !== "last_logged_at:desc") params.set("sort", sortKey);
      const qs = params.toString();
      return qs ? `?${qs}` : pathname;
    },
    [search, roleFilter, deletedFilter, sortKey, pathname]
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setOffset(0);
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        !search ||
        user.username.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase());
      const matchesRole =
        roleFilter === "all" ||
        (roleFilter === "admin" && user.is_super_admin) ||
        (roleFilter === "user" && !user.is_super_admin);
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const handleAuthError = useCallback((error: unknown): boolean => {
    if (isHttpError(error)) {
      if (error.response?.status === 401) {
        RemoveToken();
        router.push("/login");
        return true;
      }
      if (error.response?.status === 403) {
        router.push("/forbidden");
        return true;
      }
    }
    return false;
  }, [router]);

  const refetchUsers = useCallback(
    async (fetchOffset: number = 0) => {
      setIsLoading(true);
      try {
        const { data } = await apiClient.get("/api/users", {
          params: {
            limit: limit,
            offset: fetchOffset,
            deleted: deletedFilter,
            order_by: orderBy,
            order_direction: orderDirection,
            orderBy,
            orderDirection,
          },
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        });
        const response = data as {
          success: boolean;
          data: User[];
          message?: string;
          meta?: {
            total_items: number;
            offset: number;
            limit: number;
            total_pages: number;
          };
        };
        if (response.success && Array.isArray(response.data)) {
          setusers(response.data);
          setTotal(response.meta?.total_items ?? response.data.length);
          setLoadError(false);
        } else {
          setLoadError(true);
          toast.error("Cannot connect to server");
        }
      } catch (error) {
        if (handleAuthError(error)) return;
        setLoadError(true);
        toast.error("Cannot connect to server");
      } finally {
        setIsLoading(false);
      }
    },
    [limit, deletedFilter, orderBy, orderDirection, handleAuthError]
  );

  // KPI row; bumped after a user is created. limit=1: only the counts are used.
  const [statsKey, setStatsKey] = useState(0);
  useEffect(() => {
    let ignore = false;
    async function loadStats() {
      try {
        const now = new Date();
        const { data } = await apiClient.get<{ success: boolean; data?: UserStats }>("/api/users/stats", {
          params: {
            startDate: format(startOfMonth(now), "yyyy-MM-dd"),
            endDate: format(now, "yyyy-MM-dd"),
            limit: 1,
          },
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        if (!ignore && data?.data) setStats(data.data);
      } catch (error) {
        // The table reports load failures; the KPI row just stays empty.
        if (!ignore) handleAuthError(error);
      } finally {
        if (!ignore) setStatsLoading(false);
      }
    }
    loadStats();
    return () => {
      ignore = true;
    };
  }, [statsKey, handleAuthError]);

  useEffect(() => {
    fetchAuth();
    let ignore = false;

    async function loadUsers() {
      try {
        const { data } = await apiClient.get("/api/users", {
          params: {
            limit,
            offset,
            deleted: deletedFilter,
            order_by: orderBy,
            order_direction: orderDirection,
            orderBy,
            orderDirection,
          },
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        });
        if (ignore) return;
        const response = data as {
          success: boolean;
          data: User[];
          message?: string;
          meta?: {
            total_items: number;
            offset: number;
            limit: number;
            total_pages: number;
          };
        };
        if (response.success && Array.isArray(response.data)) {
          setusers(response.data);
          setTotal(response.meta?.total_items ?? response.data.length);
          setLoadError(false);
        } else {
          setLoadError(true);
          toast.error("Cannot connect to server");
        }
      } catch (error) {
        if (!ignore) {
          if (!handleAuthError(error)) {
            setLoadError(true);
            toast.error("Cannot connect to server");
          }
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      ignore = true;
    };
  }, [fetchAuth, offset, deletedFilter, limit, orderBy, orderDirection, handleAuthError]);

  function changeOffset(newOffset: number) {
    if (newOffset >= 0 && newOffset < total) {
      setIsLoading(true);
      setOffset(newOffset);
    }
  }

  function toggleSort(column: string) {
    setSortKey((prev) => {
      const [col, dir] = prev.split(":");
      const nextDir = col === column && dir === "desc" ? "asc" : "desc";
      return `${column}:${nextDir}`;
    });
    setOffset(0);
  }

  const currentPage = Math.floor(offset / limit) + 1;

  const hasActiveFilters =
    search.trim() !== "" || roleFilter !== "all" || deletedFilter !== "false";

  function clearFilters() {
    setSearch("");
    setRoleFilter("all");
    setDeletedFilter("false");
    setOffset(0);
  }

  const rangeStart = total === 0 ? 0 : offset + 1;
  const rangeEnd = Math.min(offset + limit, total);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Page header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Users</h1>
          <p className="text-sm text-muted-foreground">
            Manage accounts, administrators, and sessions across the platform.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <RevokeAllSessionsDialog />
          <AddUserDialog
            onCreated={() => {
              void refetchUsers(offset);
              setStatsKey((k) => k + 1);
            }}
            onAuthError={handleAuthError}
          />
        </div>
      </header>

      <section aria-labelledby="users-kpi-heading">
        <h2 id="users-kpi-heading" className="sr-only">
          User metrics
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatCard
            title="Total users"
            value={(stats?.totalUsers ?? 0).toLocaleString()}
            helper="Excludes deleted accounts"
            icon={Users}
            iconClassName="bg-primary/10 text-primary"
            isLoading={statsLoading}
          />
          <StatCard
            title="Active this week"
            value={(stats?.activeUsersThisWeek ?? 0).toLocaleString()}
            helper="Read a post in the last 7 days"
            icon={Activity}
            iconClassName="bg-chart-3/10 text-chart-3"
            isLoading={statsLoading}
          />
          <StatCard
            title="New this month"
            value={(stats?.newUsersThisPeriod ?? 0).toLocaleString()}
            helper={`${(stats?.newUsersToday ?? 0).toLocaleString()} joined today`}
            icon={UserPlus}
            iconClassName="bg-chart-5/10 text-chart-5"
            isLoading={statsLoading}
          />
          <StatCard
            title="Admins"
            value={stats?.adminUsers !== undefined ? stats.adminUsers.toLocaleString() : "—"}
            helper="Full console access"
            icon={ShieldCheck}
            iconClassName="bg-chart-4/10 text-chart-4"
            isLoading={statsLoading}
          />
        </div>
      </section>

      <Card className="gap-0 rounded-xl py-0">
        <CardHeader className="flex flex-col gap-1 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Users className="size-4 text-primary" aria-hidden />
              All users
            </CardTitle>
            <CardDescription className="text-sm" aria-live="polite">
              {isLoading ? "Loading users…" : `${total.toLocaleString()} ${total === 1 ? "user" : "users"}`}
            </CardDescription>
          </div>
        </CardHeader>

        {/* Filters */}
        <div
          role="search"
          className="grid grid-cols-1 gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_160px_160px_210px_auto] lg:items-end"
        >
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
            <Label htmlFor="users-search" className="text-xs text-muted-foreground">
              Search
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="users-search"
                type="search"
                placeholder="Username or email on this page"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="h-10 pl-9"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="users-role" className="text-xs text-muted-foreground">
              Role
            </Label>
            <Select
              value={roleFilter}
              onValueChange={(value) => {
                if (value === null) return;
                setRoleFilter(value);
                setOffset(0);
              }}
              items={[{ value: "all", label: "All roles" }, { value: "admin", label: "Admin" }, { value: "user", label: "User" }]}
            >
              <SelectTrigger id="users-role" className="h-10 w-full cursor-pointer">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="cursor-pointer">All roles</SelectItem>
                <SelectItem value="admin" className="cursor-pointer">Admin</SelectItem>
                <SelectItem value="user" className="cursor-pointer">User</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="users-status" className="text-xs text-muted-foreground">
              Status
            </Label>
            <Select
              value={deletedFilter}
              onValueChange={(val) => {
                if (val === null) return;
                setDeletedFilter(val);
                setOffset(0);
              }}
              items={[{ value: "false", label: "Active only" }, { value: "true", label: "Deleted only" }, { value: "all", label: "All users" }]}
            >
              <SelectTrigger id="users-status" className="h-10 w-full cursor-pointer">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="false" className="cursor-pointer">Active only</SelectItem>
                <SelectItem value="true" className="cursor-pointer">Deleted only</SelectItem>
                <SelectItem value="all" className="cursor-pointer">All users</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="users-sort" className="text-xs text-muted-foreground">
              Sort by
            </Label>
            <Select
              value={sortKey}
              onValueChange={(val) => {
                if (val === null) return;
                setSortKey(val);
                setOffset(0);
              }}
              items={[{ value: "last_logged_at:desc", label: "Last active" }, { value: "created_at:desc", label: "Newest members" }, { value: "created_at:asc", label: "Oldest members" }, { value: "last_logged_at:asc", label: "Least recently active" }, { value: "username:asc", label: "Username A–Z" }, { value: "username:desc", label: "Username Z–A" }, { value: "email:asc", label: "Email A–Z" }]}
            >
              <SelectTrigger id="users-sort" className="h-10 w-full cursor-pointer">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="last_logged_at:desc" className="cursor-pointer">Last active</SelectItem>
                <SelectItem value="created_at:desc" className="cursor-pointer">Newest members</SelectItem>
                <SelectItem value="created_at:asc" className="cursor-pointer">Oldest members</SelectItem>
                <SelectItem value="last_logged_at:asc" className="cursor-pointer">Least recently active</SelectItem>
                <SelectItem value="username:asc" className="cursor-pointer">Username A–Z</SelectItem>
                <SelectItem value="username:desc" className="cursor-pointer">Username Z–A</SelectItem>
                <SelectItem value="email:asc" className="cursor-pointer">Email A–Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" onClick={clearFilters} className="h-10 cursor-pointer justify-self-start">
              <X className="size-4" aria-hidden />
              Clear
            </Button>
          )}
        </div>

        <CardContent className="px-0 py-0">
          {loadError && !isLoading && (
            <div role="alert" className="m-4 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-foreground">We couldn&apos;t load users. Check your connection and try again.</p>
              <Button variant="outline" size="sm" className="cursor-pointer self-start sm:self-auto" onClick={() => refetchUsers(offset)}>
                Retry
              </Button>
            </div>
          )}
              <Table className="min-w-[640px]">
                <TableCaption className="sr-only">
                  {`Users, page ${currentPage}. ${total} total.`}
                </TableCaption>
                <TableHeader className="bg-muted/40">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-12 pl-4">#</TableHead>
                    <TableHead className="min-w-[200px]">User</TableHead>
                    <TableHead className="hidden md:table-cell">
                      <SortHeader column="username" label="Username" orderBy={orderBy} orderDirection={orderDirection} onToggle={toggleSort} />
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      <SortHeader column="email" label="Email" orderBy={orderBy} orderDirection={orderDirection} onToggle={toggleSort} />
                    </TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="hidden lg:table-cell">
                      <SortHeader column="created_at" label="Joined" orderBy={orderBy} orderDirection={orderDirection} onToggle={toggleSort} />
                    </TableHead>
                    <TableHead className="hidden xl:table-cell">
                      <SortHeader column="last_logged_at" label="Last active" orderBy={orderBy} orderDirection={orderDirection} onToggle={toggleSort} />
                    </TableHead>
                    <TableHead className="pr-4 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading
                    ? Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i} className="hover:bg-transparent">
                          <TableCell className="pl-4 text-muted-foreground">
                            <Skeleton className="h-4 w-6" />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                              <Skeleton className="h-4 w-[120px]" />
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <Skeleton className="h-4 w-[100px]" />
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            <Skeleton className="h-4 w-[180px]" />
                          </TableCell>
                          <TableCell>
                            <Skeleton className="h-6 w-20" />
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            <Skeleton className="h-4 w-24" />
                          </TableCell>
                          <TableCell className="hidden xl:table-cell">
                            <Skeleton className="h-4 w-24" />
                          </TableCell>
                          <TableCell className="pr-4 text-right">
                            <Skeleton className="ml-auto h-8 w-8" />
                          </TableCell>
                        </TableRow>
                      ))
                    : filteredUsers.length === 0
                      ? (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={8}>
                            <EmptyState
                              icon={UserSearch}
                              title={
                                users.length === 0
                                  ? "No users yet"
                                  : "No users match your search or filter"
                              }
                              description={
                                users.length === 0
                                  ? "Newly registered users will appear here."
                                  : "Try a different keyword, role, or status filter."
                              }
                              actions={
                                users.length === 0
                                  ? []
                                  : [{ label: "Clear filters", variant: "outline", onClick: clearFilters }]
                              }
                            />
                          </TableCell>
                        </TableRow>
                        )
                      : filteredUsers.map((user, index) => (
                          <TableRow key={user.id} className="hover:bg-muted/50">
                            <TableCell className="pl-4 text-muted-foreground tabular-nums">
                              {index + 1 + offset}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9 shrink-0">
                                  <AvatarImage
                                    src={getProfilePicture(user.image ?? "")}
                                    alt={user.username}
                                    className="object-cover"
                                  />
                                  <AvatarFallback className="bg-muted text-muted-foreground text-xs font-medium">
                                    {user.username.substring(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className="flex min-w-0 items-center gap-2">
                                    <span className="truncate font-medium text-foreground">
                                      {`${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.username}
                                    </span>
                                    {user.deleted_at && (
                                      <Badge variant="outline" className="shrink-0 border-destructive/30 bg-destructive/10 text-destructive">
                                        Deleted
                                      </Badge>
                                    )}
                                  </p>
                                  <p className="truncate text-xs text-muted-foreground lg:hidden">{user.email}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground hidden md:table-cell">
                              {user.username}
                            </TableCell>
                            <TableCell className="text-muted-foreground hidden lg:table-cell">
                              {user.email}
                            </TableCell>
                            <TableCell>
                              {user.is_super_admin ? (
                                <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/10 text-primary">
                                  <ShieldCheck className="size-3" aria-hidden />
                                  Admin
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">
                                  User
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-muted-foreground whitespace-nowrap text-sm hidden lg:table-cell">
                              {format(user.created_at, "MMM dd, yyyy")}
                            </TableCell>
                            <TableCell className="text-muted-foreground whitespace-nowrap text-sm hidden xl:table-cell">
                              {user.last_logged_at
                                ? format(user.last_logged_at, "MMM dd, yyyy HH:mm")
                                : "—"}
                            </TableCell>
                            <TableCell className="pr-4 text-right">
                              <UserActionComponent
                                user={user}
                                auth={auth}
                                refetchUsers={refetchUsers}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                </TableBody>
              </Table>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row">
            <p className="text-sm text-muted-foreground tabular-nums">
              {total === 0 ? "No users" : `Showing ${rangeStart}–${rangeEnd} of ${total.toLocaleString()}`}
            </p>
            <div>
              <Paginate
                prev={() => changeOffset(offset - limit)}
                next={() => changeOffset(offset + limit)}
                goToPage={(page: number) => changeOffset(page * limit)}
                limit={limit}
                offset={offset}
                total={total}
                length={users.length}
                currentPage={currentPage - 1}
                getPageHref={getPageHref}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

