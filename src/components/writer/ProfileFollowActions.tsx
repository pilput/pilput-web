"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { followUser, unfollowUser } from "@/utils/fetch";
import { hasSession } from "@/utils/Auth";
import { authStore } from "@/stores/userStore";
import { ErrorHandlerAPI } from "@/utils/ErrorHandler";
import { toast } from "sonner";
import {
  Edit2,
  Flag,
  Loader2,
  MoreHorizontal,
  Share2,
  UserPlus,
  Users,
} from "lucide-react";

interface ProfileFollowActionsProps {
  writerId: string;
  profileUsername: string;
  initialIsFollowing: boolean;
  redirectPath: string;
}

export default function ProfileFollowActions({
  writerId,
  profileUsername,
  initialIsFollowing,
  redirectPath,
}: ProfileFollowActionsProps) {
  const router = useRouter();
  const fetchAuth = authStore((s) => s.fetch);
  const me = authStore((s) => s.data);

  const [authChecked, setAuthChecked] = useState(false);
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [prevInitialIsFollowing, setPrevInitialIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);

  if (initialIsFollowing !== prevInitialIsFollowing) {
    setPrevInitialIsFollowing(initialIsFollowing);
    setIsFollowing(initialIsFollowing);
  }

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
    authChecked &&
    me.username !== "loading..." &&
    me.username === profileUsername;

  const onToggleFollow = async () => {
    if (!hasSession()) {
      toast.error("Please sign in to follow.");
      return;
    }
    setLoading(true);
    try {
      if (isFollowing) {
        await unfollowUser(writerId);
        toast.success("Unfollowed");
        setIsFollowing(false);
      } else {
        await followUser(writerId);
        toast.success("Now following");
        setIsFollowing(true);
      }
      router.refresh();
    } catch (error) {
      ErrorHandlerAPI(error);
    } finally {
      setLoading(false);
    }
  };

  const onShare = async () => {
    const url = window.location.origin + redirectPath;
    try {
      if (navigator.share) {
        await navigator.share({ title: `@${profileUsername} on pilput`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Profile link copied");
    } catch (error) {
      // The user closing the native share sheet is not an error.
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Could not share this profile");
    }
  };

  const loginHref = `/login?redirect=${encodeURIComponent(redirectPath)}`;

  return (
    <div className="flex items-center gap-2">
      {authChecked && isOwnProfile ? (
        <Button
          variant="outline"
          size="sm"
          render={<Link href="/account" />}
          nativeButton={false}
        >
          <Edit2 className="w-4 h-4 mr-2" />
          Edit Profile
        </Button>
      ) : authChecked && !isOwnProfile ? (
        hasSession() ? (
          <Button
            variant={isFollowing ? "outline" : "default"}
            size="sm"
            disabled={loading}
            onClick={() => void onToggleFollow()}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : isFollowing ? (
              <Users className="w-4 h-4 mr-2" />
            ) : (
              <UserPlus className="w-4 h-4 mr-2" />
            )}
            {isFollowing ? "Following" : "Follow"}
          </Button>
        ) : (
          <Button
            variant="default"
            size="sm"
            render={<Link href={loginHref} />}
            nativeButton={false}
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Follow
          </Button>
        )
      ) : (
        <Button variant="outline" size="sm" disabled className="min-w-[120px]">
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />…
        </Button>
      )}

      <Button
        variant="outline"
        size="icon"
        aria-label="Share profile"
        title="Share profile"
        onClick={() => void onShare()}
      >
        <Share2 className="h-4 w-4" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="icon" aria-label="More actions">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem className="cursor-pointer text-red-600">
            <Flag className="w-4 h-4 mr-2" />
            Report
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
