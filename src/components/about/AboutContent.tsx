import Link from "next/link";
import { BookOpen, Code, Globe, Heart, PenSquare, Shield, Users, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReachIllustration, WritingIllustration } from "@/components/landing/Illustrations";
import { cn } from "cn";

const reasons = [
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Optimized for speed and performance, so readers stay in the story.",
  },
  {
    icon: PenSquare,
    title: "Simple Editor",
    description: "An intuitive, distraction-free markdown-first writing experience.",
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    description: "Your content is safe with us — creator rights and privacy come first.",
  },
  {
    icon: Code,
    title: "Open Source",
    description: "Transparent, community-driven, and accessible to everyone, everywhere.",
  },
];

const formatCount = (n: number) => new Intl.NumberFormat("en").format(n);

interface AboutContentProps {
  /** Total published stories; 0 when unknown (the stat is then hidden). */
  totalStories: number;
}

const AboutContent = ({ totalStories }: AboutContentProps) => {
  const stats = [
    ...(totalStories > 0
      ? [{ value: formatCount(totalStories), label: "Stories published", highlight: true }]
      : []),
    { value: "Free", label: "To start — no credit card" },
    { value: "Open source", label: "Transparent & community-driven" },
    { value: "Markdown", label: "First editor, zero clutter" },
  ];

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(128,128,128,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(128,128,128,0.06)_1px,transparent_1px)] bg-size-[32px_32px] mask-[radial-gradient(ellipse_at_60%_30%,black,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-[640px] w-[900px] max-w-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--primary)_12%,transparent),transparent)]"
        />

        <div className="container relative z-10 mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_minmax(0,560px)] lg:gap-16">
            <div className="landing-reveal">
              <Badge
                variant="outline"
                className="h-8 rounded-full border-primary/20 bg-primary/5 px-3.5 text-xs font-semibold text-primary"
              >
                Independent &amp; Open Source
              </Badge>
              <h1 className="mt-6 text-4xl font-black leading-[1.05] tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl">
                Writing deserves
                <span className="block pb-1 text-primary">a calmer home.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-pretty text-muted-foreground sm:text-lg">
                pilput is a free, open publishing platform for writers and creators worldwide —
                clean, fast, and secure, so you can share your stories, connect with readers, and
                grow your audience.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<Link href="/blog" />}
                  className="h-12 rounded-xl px-6 text-sm font-semibold"
                >
                  <Globe className="mr-2 h-4 w-4" aria-hidden="true" />
                  Explore Stories
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  nativeButton={false}
                  render={<Link href="/register" />}
                  className="h-12 rounded-xl border-border/80 bg-background px-6 text-sm font-semibold hover:border-primary/30 hover:bg-muted/40"
                >
                  <Users className="mr-2 h-4 w-4" aria-hidden="true" />
                  Get Started
                </Button>
              </div>
              <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
                <Heart className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Built with passion for writers worldwide
              </p>
            </div>

            <div aria-hidden="true" className="landing-reveal landing-delay-1 hidden sm:block">
              <div className="relative mx-auto aspect-568/480 w-full max-w-[568px] overflow-hidden rounded-4xl border border-border/60 bg-primary/5">
                <div className="absolute left-1/2 top-1/2 aspect-square w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-dashed border-primary/25" />
                <WritingIllustration className="absolute left-[4%] top-[15%] h-auto w-[53%]" />
                <ReachIllustration className="absolute right-[3%] top-[10%] h-auto w-[53%]" />
                {totalStories > 0 && (
                  <div className="absolute bottom-[5%] left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border/70 bg-card py-2 pr-5 pl-2 shadow-lg shadow-foreground/5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <span className="leading-tight">
                      <span className="block text-sm font-bold text-foreground">
                        {formatCount(totalStories)} stories
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        published on pilput
                      </span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <dl
            className={cn(
              "mt-16 grid gap-px overflow-hidden rounded-2xl border border-border/60 bg-border/60 landing-reveal landing-delay-2",
              stats.length === 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-1 sm:grid-cols-3"
            )}
          >
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse items-center bg-card px-4 py-7 text-center">
                <dt className="mt-1.5 text-xs text-muted-foreground sm:text-sm">{stat.label}</dt>
                <dd
                  className={cn(
                    "text-xl font-black tracking-tight sm:text-3xl",
                    stat.highlight ? "text-primary" : "text-foreground"
                  )}
                >
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-border/40 py-20 sm:py-24 lg:py-28">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between landing-reveal">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Why pilput</p>
              <h2 className="mt-3 text-3xl font-black leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Built for focus,
                <span className="block">not for noise.</span>
              </h2>
            </div>
            <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              We&apos;re on a mission to simplify publishing and empower creators worldwide to share
              their stories without barriers — intuitive tools, elegant design, and an effortless
              creative experience.
            </p>
          </div>

          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {reasons.map((reason) => (
              <div key={reason.title} className="relative border-t border-border pt-8 landing-reveal">
                <span aria-hidden="true" className="absolute -top-px left-0 h-0.5 w-12 rounded-full bg-primary" />
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                  <reason.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">{reason.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{reason.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default AboutContent;
