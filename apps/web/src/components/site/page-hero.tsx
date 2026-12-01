import Image from "next/image";
import { cn } from "@/lib/utils";

export function PageHero({
  title,
  intro,
  image,
  className,
  children,
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  image?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={cn("relative isolate overflow-hidden border-b border-white/10", className)}>
      {image && (
        <>
          <Image src={image} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/85 to-background/55" />
        </>
      )}
      <div className="mx-auto max-w-6xl px-4 pt-14 pb-10 sm:px-6 sm:pt-20 sm:pb-14">
        <h1 className="enter max-w-3xl text-5xl font-bold sm:text-6xl lg:text-7xl">{title}</h1>
        {intro && (
          <p className="enter mt-4 max-w-2xl text-lg text-foreground/80" style={{ "--d": "90ms" } as React.CSSProperties}>
            {intro}
          </p>
        )}
        {children && (
          <div className="enter" style={{ "--d": "180ms" } as React.CSSProperties}>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

export function SectionHeading({
  title,
  intro,
  className,
}: {
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <h2 className="text-4xl font-bold sm:text-5xl">{title}</h2>
      {intro && <p className="mt-3 text-foreground/75">{intro}</p>}
    </div>
  );
}
