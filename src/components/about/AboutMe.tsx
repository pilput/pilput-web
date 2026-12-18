import type { ComponentType, SVGProps } from "react";
import { ArrowUpRight, BriefcaseBusiness, Mail, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GitHubIcon } from "@/components/icons/GitHubIcon";
import { XIcon } from "@/components/icons/XIcon";

const techStack = ["TypeScript", "Go", "React", "Next.js", "PHP", "Node.js"];

const links: {
  name: string;
  description: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}[] = [
  { name: "GitHub", description: "Open source projects", href: "https://github.com/cecep31", icon: GitHubIcon },
  { name: "X", description: "Tech updates", href: "https://x.com/cecep_januardi", icon: XIcon },
  {
    name: "LinkedIn",
    description: "Professional profile",
    href: "https://linkedin.com/in/cecep31",
    icon: BriefcaseBusiness,
  },
  { name: "Email", description: "Drop me a message", href: "mailto:cecepjanuardi@proton.me", icon: Mail },
];

const AboutMe = () => {
  return (
    <section className="border-y border-border/40 bg-linear-to-b from-muted/60 to-background py-20 sm:py-24">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center landing-reveal">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Meet the creator</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-foreground sm:text-4xl">
            The person behind pilput
          </h2>
        </div>

        <div className="mt-12 grid gap-10 rounded-3xl border border-border/60 bg-card p-6 sm:p-10 lg:grid-cols-[280px_1fr_minmax(0,312px)] landing-reveal landing-delay-1">
          <div className="mx-auto w-full max-w-[280px] rounded-2xl bg-primary/10 p-3">
            <img
              src="https://avatars.githubusercontent.com/u/48351693?v=4"
              alt="Cecep Januardi"
              width={460}
              height={460}
              className="aspect-square w-full rounded-xl object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div>
            <h3 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Cecep Januardi</h3>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-semibold text-primary">Full Stack Developer</span>
              <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                Indonesia
              </span>
            </p>
            <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">
              I build scalable web applications with the JavaScript ecosystem and Go, and love creating
              open-source tools and platforms that help developers and creators.
            </p>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground dark:text-muted-foreground/70">
              Tech stack
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {techStack.map((tech) => (
                <li key={tech}>
                  <Badge variant="secondary" className="px-3 py-1">
                    {tech}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:border-l lg:border-border/60 lg:pl-10">
            <h3 className="font-bold text-foreground">Let&apos;s connect</h3>
            <ul className="mt-4 space-y-2.5">
              {links.map((link) => {
                const external = !link.href.startsWith("mailto:");
                return (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noopener noreferrer" : undefined}
                      className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background px-4 py-2.5 transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <link.icon className="h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
                      <span className="flex-1 leading-tight">
                        <span className="block text-sm font-semibold text-foreground">{link.name}</span>
                        <span className="block text-xs text-muted-foreground">{link.description}</span>
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutMe;
