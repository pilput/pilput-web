import { useState } from "react";
import { Users } from "lucide-react";
import { getUrlImage } from "@/utils/getImage";
import { cn } from "cn";

interface GuildAvatarProps {
  name: string;
  avatarUrl?: string | null;
  className?: string;
  iconClassName?: string;
}

/**
 * Square guild badge. Falls back to the initials of the guild name (also when
 * the image fails to load), and then to a generic icon when the name has no
 * usable letters.
 */
export function GuildAvatar({
  name,
  avatarUrl,
  className,
  iconClassName,
}: GuildAvatarProps) {
  const src = avatarUrl ? getUrlImage(avatarUrl) : null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src !== null && src !== failedSrc;

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={cn(
        "shrink-0 overflow-hidden rounded-xl border border-border bg-muted flex items-center justify-center font-bold text-muted-foreground",
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="w-full h-full object-cover"
          onError={() => setFailedSrc(src)}
          ref={(el) => {
            if (el?.complete && el.naturalWidth === 0) setFailedSrc(src);
          }}
        />
      ) : initials ? (
        <span>{initials}</span>
      ) : (
        <Users className={cn("w-1/2 h-1/2", iconClassName)} />
      )}
    </div>
  );
}
