import { Coffee, Quote } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const pillars = [
  {
    index: "01",
    title: "Our Vision",
    description:
      "A world where every voice can be heard, and creators have the tools to reach global audiences easily.",
  },
  {
    index: "02",
    title: "Our Commitment",
    description:
      "A sustainable, community-first platform that puts creator rights, privacy, and meaningful connections first.",
  },
];

const MissionSection = () => {
  return (
    <section className="pb-24 sm:pb-28 lg:pb-32">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-16">
          <div className="relative landing-reveal">
            <div className="aspect-56/54 overflow-hidden rounded-3xl border border-border/60 bg-muted">
              <img
                src="https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1000&q=80"
                alt="A fountain pen writing on paper"
                width={1000}
                height={964}
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
            <figure className="absolute -bottom-10 right-4 max-w-[300px] rounded-2xl border border-border/70 bg-card p-6 shadow-xl shadow-foreground/5 sm:-right-6">
              <Quote className="h-5 w-5 text-primary" aria-hidden="true" />
              <blockquote className="mt-3 text-[15px] font-semibold leading-relaxed text-foreground">
                The best writing happens in a space that feels comfortable and inspiring.
              </blockquote>
              <figcaption className="mt-3 text-xs text-muted-foreground">— The pilput team</figcaption>
            </figure>
          </div>

          <div className="landing-reveal landing-delay-1">
            <Badge
              variant="outline"
              className="h-7 rounded-full border-primary/20 bg-primary/5 px-3 text-xs font-semibold text-primary"
            >
              <Coffee className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              The Writing Experience
            </Badge>
            <h2 className="mt-5 text-3xl font-black leading-tight tracking-tight text-balance text-foreground sm:text-4xl">
              Where ideas flow and stories come to life.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Our platform is designed to recreate that cozy corner café atmosphere where creativity
              flourishes and words flow effortlessly.
            </p>

            <ul className="mt-8">
              {pillars.map((pillar) => (
                <li key={pillar.index} className="flex gap-5 border-t border-border py-6">
                  <span className="pt-0.5 text-sm font-bold tracking-widest text-primary">{pillar.index}</span>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">{pillar.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{pillar.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MissionSection;
