import Navbar from "@/components/header/Navbar";
import AboutContent from "@/components/about/AboutContent";
import AboutMe from "@/components/about/AboutMe";
import MissionSection from "@/components/about/Mission";
import JoinCta from "@/components/about/JoinCta";
import Footer from "@/components/footer/Footer";
import LandingMotionObserver from "@/components/landing/LandingMotionObserver";
import { publicPageMetadata } from "@/lib/public-metadata";
import { apiClient } from "@/utils/fetch";

export const metadata = publicPageMetadata({
  title: "About pilput",
  description:
    "Learn more about pilput, our mission, and how we help creators publish and grow their audience.",
  canonicalPath: "/about",
  keywords: [
    "about pilput",
    "mission",
    "publishing platform",
    "content creators",
    "team",
  ],
  openGraphTitle: "About pilput - Our Mission & Story",
});

/** Total published stories for the stats strip; 0 (stat hidden) if the API is unreachable. */
async function getTotalStories(): Promise<number> {
  try {
    const res = await apiClient.get<{ meta?: { total_items?: number }; total?: number }>("/api/posts", {
      params: { limit: 1, offset: 0 },
    });
    return res.data?.meta?.total_items ?? res.data?.total ?? 0;
  } catch {
    return 0;
  }
}

export default async function AboutPage() {
  const totalStories = await getTotalStories();

  return (
    <>
      <Navbar />
      <main>
        <LandingMotionObserver />
        <AboutContent totalStories={totalStories} />
        <MissionSection />
        <AboutMe />
        <JoinCta />
      </main>
      <Footer />
    </>
  );
}
