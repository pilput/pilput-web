import Navigation from "@/components/header/Navbar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Metadata } from "next";
import { apiClient } from "@/utils/fetch";
import { getUrlImage } from "@/utils/getImage";
import { notFound } from "next/navigation";
import { Config } from "@/utils/getConfig";
import { AtSign } from "lucide-react";
import WriterProfileClient from "./WriterProfileClient";
import ProfileFollowActions from "@/components/writer/ProfileFollowActions";
import ProfileStats from "@/components/writer/ProfileStats";
import MutualFollows from "@/components/writer/MutualFollows";
import type { Writer } from "@/types/writer";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, isAccessTokenFresh } from "@/utils/Auth";
import Footer from "@/components/footer/Footer";
import { toSafeJsonLd } from "@/utils/sanitize";

interface SuccessResponse {
  data: Writer;
  message: string;
  success: boolean;
}

const getWriter = async (username: string): Promise<Writer> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
    const { data } = await apiClient.get(`/api/users/username/${encodeURIComponent(username)}`, {
      // An expired token can't be refreshed during SSR; a 401 would be a 404 page.
      ...(isAccessTokenFresh(token) && {
        headers: { Authorization: `Bearer ${token}` },
      }),
    });
    const result = data as SuccessResponse;
    return result.data;
  } catch {
    throw notFound();
  }
};

const getWebsiteLabel = (website?: string | null) => {
  if (!website) {
    return null;
  }

  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return website.replace(/^https?:\/\//, "").replace(/^www\./, "");
  }
};

export default async function page(props: {
  params: Promise<{ username: string }>;
}) {
  const params = await props.params;
  const writer = await getWriter(params.username);
  const redirectPath = `/${params.username}`;

  const baseUrl = Config.mainbaseurl;
  const profileUrl = `${baseUrl}/${params.username}`;
  const fullName = `${writer.first_name} ${writer.last_name}`.trim();
  const initials =
    `${writer.first_name?.[0] ?? ""}${writer.last_name?.[0] ?? ""}` ||
    writer.username?.[0]?.toUpperCase() ||
    "P";
  const joinedDate = new Date(writer.created_at).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const websiteLabel = getWebsiteLabel(writer.profile?.website);
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: fullName || writer.username,
    url: profileUrl,
    image: writer.image ? getUrlImage(writer.image) : `${baseUrl}/pilput.png`,
    description: writer.profile?.bio || `Writer and creator on pilput`,
    memberOf: {
      "@type": "Organization",
      name: "pilput",
      url: baseUrl,
    },
    ...(writer.profile?.website && { sameAs: [writer.profile.website] }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toSafeJsonLd(personJsonLd) }}
      />
      <Navigation />
      <main className="min-h-screen bg-background">
        {/* Hero */}
        <header className="border-b border-border/60 bg-card">
          <div
            className="relative h-36 overflow-hidden bg-linear-to-r from-primary/20 via-chart-2/15 to-chart-4/20 sm:h-52"
            aria-hidden
          >
            <div className="absolute -right-10 top-6 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute left-1/3 -top-10 h-32 w-32 rounded-full bg-chart-2/20 blur-2xl" />
          </div>

          <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
            <div className="-mt-16 flex flex-col gap-5 sm:-mt-20 sm:flex-row sm:items-end sm:justify-between">
              <Avatar className="h-28 w-28 shrink-0 border-4 border-card bg-card shadow-lg sm:h-36 sm:w-36">
                <AvatarImage
                  src={
                    writer.image
                      ? getUrlImage(writer.image)
                      : undefined
                  }
                  alt={fullName || writer.username}
                />
                <AvatarFallback className="bg-primary/10 text-3xl font-bold text-primary sm:text-4xl">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="flex flex-wrap items-center gap-3">
                <ProfileFollowActions
                  writerId={writer.id}
                  profileUsername={writer.username}
                  initialIsFollowing={Boolean(writer.is_following)}
                  redirectPath={redirectPath}
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  {fullName || writer.username}
                </h1>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-primary">
                  <AtSign className="h-3.5 w-3.5" aria-hidden />
                  {writer.username}
                </p>
              </div>

              <ProfileStats
                writerId={writer.id}
                followersCount={writer.followers_count ?? 0}
                followingCount={writer.following_count ?? 0}
                postsCount={writer.posts_count ?? 0}
              />
            </div>

            <div className="mt-4">
              <MutualFollows
                profileUserId={writer.id}
                profileUsername={writer.username}
                profileDisplayName={fullName || writer.username}
              />
            </div>
          </div>
        </header>

        {/* Body */}
        <WriterProfileClient
          username={params.username}
          displayName={fullName || writer.username}
          bio={writer.profile?.bio}
          website={writer.profile?.website}
          websiteLabel={websiteLabel}
          joinedDate={joinedDate}
        />
      </main>
      <Footer />
    </>
  );
}

export async function generateMetadata(props: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const baseUrl = Config.mainbaseurl;

  try {
    const writer = await getWriter(params.username);
    const fullName = `${writer.first_name} ${writer.last_name}`.trim();
    const title = fullName
      ? `${fullName} (@${writer.username})`
      : `@${writer.username}`;
    const description =
      writer.profile?.bio ||
      `Read posts and updates from @${writer.username} on pilput.`;
    const profileImage = writer.image
      ? getUrlImage(writer.image)
      : `${baseUrl}/pilput.png`;
    const canonicalUrl = `/${params.username}`;

    return {
      title,
      description,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        type: "profile",
        url: `${baseUrl}${canonicalUrl}`,
        title,
        description,
        images: [
          {
            url: profileImage,
            alt: title,
            width: 400,
            height: 400,
          },
        ],
      },
      twitter: {
        // Square avatar → compact card (large-image cards need 1200x630).
        card: "summary",
        title,
        description,
        images: [profileImage],
      },
    };
  } catch {
    return {
      title: "Profile Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }
}
