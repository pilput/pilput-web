"use client";

import { useEffect, useState } from "react";
import { authStore } from "@/stores/userStore";
import { apiClient } from "@/utils/fetch";
import { getToken, hasSession } from "@/utils/Auth";

interface MutualFollowUser {
  id: string;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  name?: string;
}

interface MutualFollowsProps {
  profileUserId: string;
  profileUsername: string;
  profileDisplayName: string;
}

function displayName(user: MutualFollowUser): string {
  const name = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();
  return name || user.name || user.username || "someone";
}

export default function MutualFollows({
  profileUserId,
  profileUsername,
  profileDisplayName,
}: MutualFollowsProps) {
  const fetchAuth = authStore((s) => s.fetch);
  const me = authStore((s) => s.data);
  const [authChecked, setAuthChecked] = useState(false);
  const [mutuals, setMutuals] = useState<MutualFollowUser[]>([]);

  useEffect(() => {
    const run = async () => {
      if (!hasSession()) {
        setAuthChecked(true);
        return;
      }
      await fetchAuth();
      setAuthChecked(true);
    };
    void run();
  }, [fetchAuth]);

  const isOwnProfile =
    authChecked && me.username !== "loading..." && me.username === profileUsername;

  useEffect(() => {
    if (!authChecked || isOwnProfile) {
      return;
    }
    const token = getToken();
    if (!token) {
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const { data } = await apiClient.get<{
          success: boolean;
          data: MutualFollowUser[];
        }>(`/api/users/${profileUserId}/mutual-follows`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled && data?.success && Array.isArray(data.data)) {
          setMutuals(data.data);
        }
      } catch {
        // Silently ignore — this is a small enhancement, not critical UX.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authChecked, isOwnProfile, profileUserId]);

  if (!authChecked || isOwnProfile || mutuals.length === 0) {
    return null;
  }

  const names = mutuals.map(displayName);
  const remaining = names.length - 2;

  return (
    <div
      className="flex items-center gap-3"
      title={`You and ${profileDisplayName} both follow ${names.join(", ")}`}
    >
      <div className="flex shrink-0 -space-x-2" aria-hidden>
        {mutuals.slice(0, 3).map((user, i) => (
          <span
            key={user.id}
            className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold text-white ring-2 ring-card ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}
          >
            {initialsOf(user)}
          </span>
        ))}
      </div>
      <p className="text-sm leading-snug text-muted-foreground">
        You both follow{" "}
        <span className="font-semibold text-foreground">{names[0]}</span>
        {names.length >= 2 && (
          <>
            {names.length === 2 ? " and " : ", "}
            <span className="font-semibold text-foreground">{names[1]}</span>
          </>
        )}
        {remaining > 0 && (
          <>
            {" "}
            and {remaining} other{remaining === 1 ? "" : "s"}
          </>
        )}
      </p>
    </div>
  );
}

const AVATAR_COLORS = ["bg-chart-2", "bg-chart-4", "bg-primary"];

function initialsOf(user: MutualFollowUser): string {
  const first = user.first_name?.[0] ?? "";
  const last = user.last_name?.[0] ?? "";
  return (first + last || user.username?.[0] || "?").toUpperCase();
}
