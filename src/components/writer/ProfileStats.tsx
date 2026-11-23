"use client";

import { useState } from "react";
import FollowListDialog, {
  type FollowListType,
} from "@/components/writer/FollowListDialog";

interface ProfileStatsProps {
  writerId: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
}

export default function ProfileStats({
  writerId,
  followersCount,
  followingCount,
  postsCount,
}: ProfileStatsProps) {
  const [openList, setOpenList] = useState<FollowListType | null>(null);

  const stats: Array<{
    label: string;
    value: number;
    type: FollowListType | null;
  }> = [
    { label: "Followers", value: followersCount, type: "followers" },
    { label: "Following", value: followingCount, type: "following" },
    { label: "Posts", value: postsCount, type: null },
  ];

  return (
    <>
      <dl className="grid w-full grid-cols-3 divide-x divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-muted/40 sm:w-auto sm:min-w-105">
        {stats.map((stat) => {
          const clickable = stat.type !== null && stat.value > 0;

          const content = (
            <>
              {/* dt comes first for screen readers; flex-col-reverse shows the number on top. */}
              <dt className="text-xs font-medium text-muted-foreground">
                {stat.label}
              </dt>
              <dd className="text-xl font-extrabold tabular-nums tracking-tight text-foreground sm:text-2xl">
                {stat.value.toLocaleString()}
              </dd>
            </>
          );

          const cellClass =
            "flex flex-col-reverse items-center justify-center gap-0.5 px-4 py-3 text-center";

          return clickable ? (
            <button
              key={stat.label}
              type="button"
              onClick={() => setOpenList(stat.type)}
              className={`${cellClass} cursor-pointer transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none`}
            >
              {content}
            </button>
          ) : (
            <div key={stat.label} className={cellClass}>
              {content}
            </div>
          );
        })}
      </dl>

      {openList && (
        <FollowListDialog
          open={openList !== null}
          onOpenChange={(open) => setOpenList(open ? openList : null)}
          userId={writerId}
          type={openList}
        />
      )}
    </>
  );
}
