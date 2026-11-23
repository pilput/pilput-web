import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Paper plane from the FigCraft design, drawn in currentColor for the green band. */
function PlaneMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 110" fill="none" aria-hidden="true" focusable="false" className={className}>
      <path
        d="M6 96C70 100 120 40 170 70S220 80 236 52"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={2}
        strokeDasharray="5 7"
        strokeLinecap="round"
      />
      <path d="M232 46L292 12L262 78L250 58Z" fill="currentColor" />
      <path d="M232 46L292 12L250 58Z" fill="currentColor" fillOpacity={0.85} />
      <path d="M250 58L292 12L256 70Z" fill="currentColor" fillOpacity={0.55} />
      <circle cx="140" cy="30" r="3" fill="currentColor" fillOpacity={0.5} />
      <path d="M196 20l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="currentColor" fillOpacity={0.8} />
    </svg>
  );
}

const JoinCta = () => {
  return (
    <section className="py-20 sm:py-24">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-linear-to-br from-primary to-primary/85 px-6 py-12 text-primary-foreground sm:px-12 lg:px-16 lg:py-16 landing-reveal">
          <div aria-hidden="true" className="absolute -top-40 -right-20 h-[520px] w-[520px] rounded-full bg-primary-foreground/6" />
          <div aria-hidden="true" className="absolute -bottom-48 -left-28 h-[360px] w-[360px] rounded-full bg-primary-foreground/5" />
          <PlaneMark className="pointer-events-none absolute top-8 right-16 hidden h-auto w-72 lg:block" />

          <div className="relative grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/75">
                Join our journey
              </p>
              <h2 className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Your next story
                <span className="block">starts here.</span>
              </h2>
              <p className="mt-4 leading-relaxed text-primary-foreground/80">
                Whether you&apos;re a writer, storyteller, or simply someone who believes in the power of
                shared ideas, there&apos;s a place for you here.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/register" />}
                className="h-12 rounded-xl bg-primary-foreground px-6 text-sm font-bold text-primary hover:bg-primary-foreground/90"
              >
                <Users className="mr-2 h-4 w-4" aria-hidden="true" />
                Become a Creator
              </Button>
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href="/blog" />}
                className="group h-12 rounded-xl border-primary-foreground/35 bg-primary-foreground/10 px-6 text-sm font-bold text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
              >
                Explore
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default JoinCta;
